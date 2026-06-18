import { pgTable, serial, text, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const documentFileTypeEnum = [
  "pdf", "doc", "docx", "rtf", "txt",
  "xls", "xlsx", "csv",
  "jpg", "jpeg", "png", "tif", "tiff",
] as const;

export const documentOcrStatusEnum = [
  "pending", "processing", "completed", "failed", "needs_review",
] as const;

export const documentsTable = pgTable("documents", {
  id: serial("id").primaryKey(),
  bidderId: integer("bidder_id").notNull(),
  filename: text("filename").notNull(),
  originalName: text("original_name"),
  filePath: text("file_path"),
  fileType: text("file_type").notNull().default("pdf"),
  mimeType: text("mime_type"),
  fileSize: integer("file_size"),
  ocrStatus: text("ocr_status").notNull().default("pending"),
  ocrMethod: text("ocr_method"),
  pagesProcessed: integer("pages_processed"),
  extractedText: text("extracted_text"),
  extractionConfidence: real("extraction_confidence"),
  status: text("status").notNull().default("pending"),
  statusReason: text("status_reason"),
  uploadedBy: integer("uploaded_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertDocumentSchema = createInsertSchema(documentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documentsTable.$inferSelect;
