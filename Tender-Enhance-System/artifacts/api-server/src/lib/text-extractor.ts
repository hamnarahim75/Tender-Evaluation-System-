import fs from "fs";
import path from "path";

export interface ExtractionResult {
  text: string;
  confidence: number;
  method: string;
  pagesProcessed: number;
}

/**
 * Extract text from a file based on its type.
 * Supports: PDF, DOC, DOCX, RTF, TXT, XLS, XLSX, CSV, JPG, JPEG, PNG, TIFF
 */
export async function extractTextFromFile(filePath: string, fileType: string): Promise<ExtractionResult> {
  const ext = fileType.toLowerCase().replace(".", "");

  switch (ext) {
    case "pdf":
      return extractFromPdf(filePath);
    case "doc":
    case "docx":
      return extractFromDocx(filePath, ext);
    case "rtf":
      return extractFromRtf(filePath);
    case "txt":
      return extractFromTxt(filePath);
    case "xls":
    case "xlsx":
      return extractFromExcel(filePath, ext);
    case "csv":
      return extractFromCsv(filePath);
    case "jpg":
    case "jpeg":
    case "png":
    case "tif":
    case "tiff":
      return extractFromImage(filePath, ext);
    default:
      throw new Error(`Unsupported file type: ${ext}`);
  }
}

/**
 * PDF extraction - uses pdf-parse for digital PDFs, falls back to describing scanned PDFs
 */
async function extractFromPdf(filePath: string): Promise<ExtractionResult> {
  try {
    const pdfParse = await import("pdf-parse");
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse.default(dataBuffer);

    const text = data.text || "";
    const confidence = text.trim().length > 50 ? 85 : 40;

    return {
      text,
      confidence,
      method: confidence > 50 ? "pdf-parse" : "pdf-parse-low-confidence",
      pagesProcessed: data.numpages || 1,
    };
  } catch (error: any) {
    // If pdf-parse fails, mark for manual review
    return {
      text: `[PDF extraction failed: ${error.message}]. This file may be scanned or encrypted and requires manual OCR processing.`,
      confidence: 20,
      method: "pdf-parse-failed",
      pagesProcessed: 1,
    };
  }
}

/**
 * DOC/DOCX extraction - uses mammoth for DOCX
 */
async function extractFromDocx(filePath: string, ext: string): Promise<ExtractionResult> {
  try {
    if (ext === "docx") {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ path: filePath });
      return {
        text: result.value || "",
        confidence: 90,
        method: "mammoth-docx",
        pagesProcessed: 1,
      };
    } else {
      // .doc format - attempt with mammoth, may not work perfectly
      try {
        const mammoth = await import("mammoth");
        const result = await mammoth.extractRawText({ path: filePath });
        return {
          text: result.value || "",
          confidence: 60,
          method: "mammoth-doc-attempt",
          pagesProcessed: 1,
        };
      } catch {
        return {
          text: `[DOC format extraction attempted but failed. This legacy .doc format requires manual conversion to .docx first.]`,
          confidence: 15,
          method: "doc-fallback",
          pagesProcessed: 1,
        };
      }
    }
  } catch (error: any) {
    return {
      text: `[DOC/DOCX extraction failed: ${error.message}]`,
      confidence: 15,
      method: "docx-failed",
      pagesProcessed: 1,
    };
  }
}

/**
 * RTF extraction - strip RTF control words
 */
async function extractFromRtf(filePath: string): Promise<ExtractionResult> {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    // Basic RTF stripping - remove control words and braces
    const text = content
      .replace(/\\[a-z]+\d* ?/gi, "")
      .replace(/[{}]/g, "")
      .replace(/\\\\/g, "\\")
      .replace(/\\par\s*/gi, "\n")
      .replace(/\\line\s*/gi, "\n")
      .replace(/\s+/g, " ")
      .trim();

    return {
      text,
      confidence: 75,
      method: "rtf-strip",
      pagesProcessed: 1,
    };
  } catch (error: any) {
    return {
      text: `[RTF extraction failed: ${error.message}]`,
      confidence: 15,
      method: "rtf-failed",
      pagesProcessed: 1,
    };
  }
}

/**
 * TXT extraction - direct read
 */
async function extractFromTxt(filePath: string): Promise<ExtractionResult> {
  try {
    const text = fs.readFileSync(filePath, "utf-8");
    return {
      text,
      confidence: 99,
      method: "direct-read",
      pagesProcessed: 1,
    };
  } catch (error: any) {
    return {
      text: `[TXT extraction failed: ${error.message}]`,
      confidence: 0,
      method: "txt-failed",
      pagesProcessed: 1,
    };
  }
}

/**
 * Excel extraction - uses xlsx library
 */
async function extractFromExcel(filePath: string, ext: string): Promise<ExtractionResult> {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.default.readFile(filePath);
    let allText = "";
    let totalRows = 0;

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const data = XLSX.default.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
      allText += `--- Sheet: ${sheetName} ---\n`;
      for (const row of data) {
        const values = Object.values(row).map(v => String(v)).join(" | ");
        allText += values + "\n";
        totalRows++;
      }
      allText += "\n";
    }

    return {
      text: allText || "[Empty spreadsheet]",
      confidence: 92,
      method: `xlsx-${ext}`,
      pagesProcessed: workbook.SheetNames.length,
    };
  } catch (error: any) {
    return {
      text: `[Excel extraction failed: ${error.message}]`,
      confidence: 15,
      method: "excel-failed",
      pagesProcessed: 1,
    };
  }
}

/**
 * CSV extraction - direct read and parse
 */
async function extractFromCsv(filePath: string): Promise<ExtractionResult> {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    return {
      text: content,
      confidence: 95,
      method: "csv-read",
      pagesProcessed: 1,
    };
  } catch (error: any) {
    return {
      text: `[CSV extraction failed: ${error.message}]`,
      confidence: 0,
      method: "csv-failed",
      pagesProcessed: 1,
    };
  }
}

/**
 * Image extraction - OCR placeholder
 * In production, integrate with Tesseract.js or an external OCR service
 */
async function extractFromImage(filePath: string, ext: string): Promise<ExtractionResult> {
  try {
    // Attempt Tesseract.js for OCR
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      const { data } = await worker.recognize(filePath);
      await worker.terminate();

      const text = data.text || "";
      const confidence = data.confidence || 30;

      return {
        text,
        confidence,
        method: `tesseract-ocr-${ext}`,
        pagesProcessed: 1,
      };
    } catch (tesseractError: any) {
      // Tesseract not available - mark for manual review
      return {
        text: `[Image OCR: Tesseract.js not available. Image file (${ext}) requires manual OCR processing. File: ${path.basename(filePath)}]`,
        confidence: 10,
        method: `image-no-ocr-${ext}`,
        pagesProcessed: 1,
      };
    }
  } catch (error: any) {
    return {
      text: `[Image extraction failed: ${error.message}]`,
      confidence: 0,
      method: "image-failed",
      pagesProcessed: 1,
    };
  }
}
