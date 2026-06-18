import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db, documentsTable, documentStatusHistoryTable } from "@workspace/db";
import { logAudit } from "../lib/audit";
import { extractTextFromFile } from "../lib/text-extractor";
import { authMiddleware, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

// Ensure uploads directory exists
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve(process.cwd(), "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Allowed MIME types for multi-format support
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/rtf": "rtf",
  "text/rtf": "rtf",
  "text/plain": "txt",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "text/csv": "csv",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/tiff": "tif",
};

const ALLOWED_EXTENSIONS = new Set([
  ".pdf", ".doc", ".docx", ".rtf", ".txt",
  ".xls", ".xlsx", ".csv",
  ".jpg", ".jpeg", ".png", ".tif", ".tiff",
]);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB max
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = ALLOWED_MIME_TYPES[file.mimetype];
    const extOk = ALLOWED_EXTENSIONS.has(ext);
    if (mimeOk || extOk) {
      cb(null, true);
    } else {
      cb(new Error(`File type not supported: ${file.mimetype || ext}. Supported: PDF, DOC, DOCX, RTF, TXT, XLS, XLSX, CSV, JPG, PNG, TIFF`));
    }
  },
});

// POST /documents/upload - Actual file upload with multer
router.post("/documents/upload", authMiddleware, upload.single("file"), async (req: AuthRequest, res): Promise<void> => {
  try {
    const file = req.file;
    const bidderId = parseInt(req.body.bidderId, 10);

    if (!file) {
      res.status(400).json({ error: "No file uploaded. Please select a file." });
      return;
    }

    if (!bidderId || isNaN(bidderId)) {
      // Clean up uploaded file
      fs.unlinkSync(file.path);
      res.status(400).json({ error: "bidderId is required" });
      return;
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const fileType = ext.replace(".", "") || ALLOWED_MIME_TYPES[file.mimetype] || "pdf";

    const [doc] = await db.insert(documentsTable).values({
      bidderId,
      filename: file.filename,
      originalName: file.originalname,
      filePath: file.path,
      fileType,
      mimeType: file.mimetype,
      fileSize: file.size,
      ocrStatus: "pending",
      status: "pending",
      uploadedBy: req.user?.id,
    }).returning();

    await logAudit({
      action: "Document Uploaded",
      entityType: "document",
      entityId: doc.id,
      userId: req.user?.id.toString(),
      userEmail: req.user?.email,
      details: `File: ${file.originalname}, Type: ${fileType}, Size: ${file.size} bytes`,
    });

    // Automatically trigger text extraction
    processDocumentAsync(doc.id, file.path, fileType, file.originalname);

    res.status(201).json({
      ...doc,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "Upload failed", details: error.message });
  }
});

// POST /documents - JSON-based document creation (for backward compatibility / API use)
router.post("/documents", async (req, res): Promise<void> => {
  const { bidderId, filename, fileType, extractedText } = req.body;
  if (!bidderId || !filename) {
    res.status(400).json({ error: "bidderId and filename are required" });
    return;
  }

  const [doc] = await db.insert(documentsTable).values({
    bidderId,
    filename,
    fileType: fileType || "pdf",
    ocrStatus: "pending",
    status: "pending",
    extractedText: extractedText || null,
  }).returning();

  await logAudit({ action: "Document Created", entityType: "document", entityId: doc.id, details: doc.filename });

  res.status(201).json({
    ...doc,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  });
});

// GET /documents/:id
router.get("/documents/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid document ID" }); return; }
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }
  res.json({
    ...doc,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  });
});

// GET /documents/:id/download - Download original file
router.get("/documents/:id/download", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid document ID" }); return; }
  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }
  if (!doc.filePath || !fs.existsSync(doc.filePath)) {
    res.status(404).json({ error: "File not found on disk" });
    return;
  }
  res.download(doc.filePath, doc.originalName || doc.filename);
});

// POST /documents/:id/process - Trigger OCR / text extraction
router.post("/documents/:id/process", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid document ID" }); return; }

  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }

  // Update status to processing
  await db.update(documentsTable).set({ ocrStatus: "processing" }).where(eq(documentsTable.id, id));

  // Log status change
  await db.insert(documentStatusHistoryTable).values({
    documentId: id,
    fromStatus: doc.ocrStatus,
    toStatus: "processing",
    reason: "Manual trigger for text extraction",
    changedBy: "system",
  });

  res.json({ ...doc, ocrStatus: "processing" });

  // Process asynchronously
  processDocumentAsync(id, doc.filePath, doc.fileType, doc.originalName || doc.filename);
});

// GET /documents/:id/status-history - Get status change history
router.get("/documents/:id/status-history", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid document ID" }); return; }
  const history = await db.select().from(documentStatusHistoryTable)
    .where(eq(documentStatusHistoryTable.documentId, id));
  res.json(history.map(h => ({ ...h, createdAt: h.createdAt.toISOString() })));
});

// PATCH /documents/:id/status - Update document status manually
router.patch("/documents/:id/status", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const { status, reason } = req.body;
  if (isNaN(id)) { res.status(400).json({ error: "Invalid document ID" }); return; }
  if (!status) { res.status(400).json({ error: "status is required" }); return; }

  const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  if (!doc) { res.status(404).json({ error: "Document not found" }); return; }

  await db.update(documentsTable).set({
    status,
    statusReason: reason || null,
  }).where(eq(documentsTable.id, id));

  await db.insert(documentStatusHistoryTable).values({
    documentId: id,
    fromStatus: doc.status,
    toStatus: status,
    reason: reason || "Manual status change",
    changedBy: req.user?.email || "unknown",
  });

  const [updated] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  res.json({
    ...updated,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  });
});

/**
 * Async function to process a document: extract text, update status, flag needs_review
 */
async function processDocumentAsync(docId: number, filePath: string | null, fileType: string, originalName: string) {
  try {
    let extractedText = "";
    let confidence = 0;
    let ocrMethod = "none";
    let pagesProcessed = 0;

    if (filePath && fs.existsSync(filePath)) {
      const result = await extractTextFromFile(filePath, fileType);
      extractedText = result.text;
      confidence = result.confidence;
      ocrMethod = result.method;
      pagesProcessed = result.pagesProcessed;
    } else {
      // No file path - try to use any pre-existing extracted text
      const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, docId));
      if (doc?.extractedText) {
        extractedText = doc.extractedText;
        confidence = 50; // Lower confidence for pre-existing text
        ocrMethod = "pre_extracted";
      }
    }

    // Determine status based on confidence and extraction results
    let newStatus = "completed";
    let statusReason = "";
    let docStatus = "pending";

    if (confidence < 40) {
      newStatus = "failed";
      statusReason = `OCR confidence too low: ${confidence.toFixed(1)}%. File may be corrupted or unreadable.`;
      docStatus = "needs_review";
    } else if (confidence < 65) {
      newStatus = "completed";
      statusReason = `Low OCR confidence: ${confidence.toFixed(1)}%. Manual review recommended.`;
      docStatus = "needs_review";
    } else if (!extractedText || extractedText.trim().length < 20) {
      newStatus = "completed";
      statusReason = "Very little text extracted. File may be corrupted or contain only images with no text.";
      docStatus = "needs_review";
    }

    await db.update(documentsTable).set({
      ocrStatus: newStatus === "failed" ? "failed" : "completed",
      extractedText,
      extractionConfidence: confidence,
      ocrMethod,
      pagesProcessed,
      status: docStatus,
      statusReason: statusReason || null,
    }).where(eq(documentsTable.id, docId));

    // Log status change
    await db.insert(documentStatusHistoryTable).values({
      documentId: docId,
      fromStatus: "pending",
      toStatus: newStatus === "failed" ? "failed" : "completed",
      reason: statusReason || `Text extraction completed. Method: ${ocrMethod}, Confidence: ${confidence.toFixed(1)}%`,
      changedBy: "system",
    });
  } catch (error: any) {
    console.error(`Document processing error for doc ${docId}:`, error);
    await db.update(documentsTable).set({
      ocrStatus: "failed",
      status: "needs_review",
      statusReason: `Processing error: ${error.message}`,
    }).where(eq(documentsTable.id, docId));

    await db.insert(documentStatusHistoryTable).values({
      documentId: docId,
      fromStatus: "processing",
      toStatus: "failed",
      reason: `Error: ${error.message}`,
      changedBy: "system",
    });
  }
}

export default router;
