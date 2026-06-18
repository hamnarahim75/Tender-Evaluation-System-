import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import fs from "fs";
import { db, bidderEvaluationsTable, evaluationReportsTable, biddersTable, tendersTable } from "@workspace/db";
import { authMiddleware, type AuthRequest } from "../lib/auth";
import { generateEvaluationReport } from "../lib/report-generator";
import { logAudit } from "../lib/audit";

const router: IRouter = Router();

// POST /reports/generate/:evaluationId - Generate PDF report for an evaluation
router.post("/reports/generate/:evaluationId", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  try {
    const evaluationId = parseInt(req.params.evaluationId, 10);
    if (isNaN(evaluationId)) {
      res.status(400).json({ error: "Invalid evaluation ID" });
      return;
    }

    const [evaluation] = await db.select().from(bidderEvaluationsTable)
      .where(eq(bidderEvaluationsTable.id, evaluationId));

    if (!evaluation) {
      res.status(404).json({ error: "Evaluation not found" });
      return;
    }

    const generatedBy = req.user?.email || "system";
    const reportPath = await generateEvaluationReport(evaluationId, generatedBy);

    await logAudit({
      action: "Report Generated",
      entityType: "report",
      entityId: evaluationId,
      userId: req.user?.id.toString(),
      userEmail: req.user?.email,
      details: `PDF report generated for evaluation #${evaluationId}`,
    });

    res.json({
      message: "Report generated successfully",
      reportPath,
      evaluationId,
    });
  } catch (error: any) {
    console.error("Report generation error:", error);
    res.status(500).json({ error: "Report generation failed", details: error.message });
  }
});

// GET /reports/download/:evaluationId - Download the latest PDF report
router.get("/reports/download/:evaluationId", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  try {
    const evaluationId = parseInt(req.params.evaluationId, 10);
    if (isNaN(evaluationId)) {
      res.status(400).json({ error: "Invalid evaluation ID" });
      return;
    }

    // Find the latest report for this evaluation
    const reports = await db.select().from(evaluationReportsTable)
      .where(eq(evaluationReportsTable.evaluationId, evaluationId))
      .orderBy(desc(evaluationReportsTable.version));

    if (reports.length === 0) {
      // Auto-generate if not yet generated
      const generatedBy = req.user?.email || "system";
      const reportPath = await generateEvaluationReport(evaluationId, generatedBy);
      if (fs.existsSync(reportPath)) {
        res.download(reportPath, `evaluation-report-${evaluationId}.pdf`);
        return;
      }
      res.status(404).json({ error: "Report file not found" });
      return;
    }

    const latestReport = reports[0];
    if (!latestReport.reportPath || !fs.existsSync(latestReport.reportPath)) {
      // Regenerate if file was lost
      const generatedBy = req.user?.email || "system";
      const reportPath = await generateEvaluationReport(evaluationId, generatedBy);
      res.download(reportPath, `evaluation-report-${evaluationId}-v${latestReport.version}.pdf`);
      return;
    }

    res.download(latestReport.reportPath, `evaluation-report-${evaluationId}-v${latestReport.version}.pdf`);
  } catch (error: any) {
    console.error("Report download error:", error);
    res.status(500).json({ error: "Report download failed", details: error.message });
  }
});

// GET /reports/:evaluationId - Get report info (metadata, version history)
router.get("/reports/:evaluationId", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const evaluationId = parseInt(req.params.evaluationId, 10);
  if (isNaN(evaluationId)) { res.status(400).json({ error: "Invalid evaluation ID" }); return; }

  const reports = await db.select().from(evaluationReportsTable)
    .where(eq(evaluationReportsTable.evaluationId, evaluationId))
    .orderBy(desc(evaluationReportsTable.version));

  const [evaluation] = await db.select().from(bidderEvaluationsTable)
    .where(eq(bidderEvaluationsTable.id, evaluationId));

  if (!evaluation) { res.status(404).json({ error: "Evaluation not found" }); return; }

  const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, evaluation.bidderId));
  const [tender] = await db.select().from(tendersTable).where(eq(tendersTable.id, evaluation.tenderId));

  res.json({
    evaluationId,
    bidderName: bidder?.name,
    tenderTitle: tender?.title,
    latestVersion: evaluation.reportVersion,
    reports: reports.map(r => ({
      id: r.id,
      version: r.version,
      generatedBy: r.generatedBy,
      generatedAt: r.generatedAt.toISOString(),
    })),
  });
});

export default router;
