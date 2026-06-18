import { pgTable, serial, text, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const criterionEvaluationsTable = pgTable("criterion_evaluations", {
  id: serial("id").primaryKey(),
  bidderId: integer("bidder_id").notNull(),
  criterionId: integer("criterion_id").notNull(),
  status: text("status").notNull().default("missing"),
  extractedValue: text("extracted_value"),
  evidence: text("evidence"),
  sourceDocument: text("source_document"),
  pageNumber: integer("page_number"),
  confidence: real("confidence").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const bidderEvaluationsTable = pgTable("bidder_evaluations", {
  id: serial("id").primaryKey(),
  bidderId: integer("bidder_id").notNull(),
  tenderId: integer("tender_id").notNull(),
  status: text("status").notNull().default("pending"),
  overallScore: real("overall_score").notNull().default(0),
  eligibilityScore: real("eligibility_score").notNull().default(0),
  experienceScore: real("experience_score").notNull().default(0),
  financialScore: real("financial_score").notNull().default(0),
  technicalScore: real("technical_score").notNull().default(0),
  complianceScore: real("compliance_score").notNull().default(0),
  confidence: real("confidence").notNull().default(0),
  rank: integer("rank"),
  aiSummary: text("ai_summary"),
  overallVerdict: text("overall_verdict"),
  reviewReason: text("review_reason"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  reviewedBy: text("reviewed_by"),
  reportPath: text("report_path"),
  reportVersion: integer("report_version").notNull().default(0),
  evaluatedBy: integer("evaluated_by"),
  evaluatedAt: timestamp("evaluated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCriterionEvaluationSchema = createInsertSchema(criterionEvaluationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCriterionEvaluation = z.infer<typeof insertCriterionEvaluationSchema>;
export type CriterionEvaluation = typeof criterionEvaluationsTable.$inferSelect;

export const insertBidderEvaluationSchema = createInsertSchema(bidderEvaluationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBidderEvaluation = z.infer<typeof insertBidderEvaluationSchema>;
export type BidderEvaluation = typeof bidderEvaluationsTable.$inferSelect;

export const evaluationReportsTable = pgTable("evaluation_reports", {
  id: serial("id").primaryKey(),
  evaluationId: integer("evaluation_id").notNull(),
  bidderId: integer("bidder_id").notNull(),
  tenderId: integer("tender_id").notNull(),
  reportPath: text("report_path").notNull(),
  version: integer("version").notNull().default(1),
  generatedBy: text("generated_by"),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const documentStatusHistoryTable = pgTable("document_status_history", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").notNull(),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  reason: text("reason"),
  changedBy: text("changed_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertEvaluationReportSchema = createInsertSchema(evaluationReportsTable).omit({ id: true, generatedAt: true });
export type InsertEvaluationReport = z.infer<typeof insertEvaluationReportSchema>;
export type EvaluationReport = typeof evaluationReportsTable.$inferSelect;

export const insertDocumentStatusHistorySchema = createInsertSchema(documentStatusHistoryTable).omit({ id: true, createdAt: true });
export type InsertDocumentStatusHistory = z.infer<typeof insertDocumentStatusHistorySchema>;
export type DocumentStatusHistory = typeof documentStatusHistoryTable.$inferSelect;
