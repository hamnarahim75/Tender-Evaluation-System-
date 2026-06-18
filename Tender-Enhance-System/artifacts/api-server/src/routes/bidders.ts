import { Router, type IRouter } from "express";
import { eq, sql, and } from "drizzle-orm";
import { db, biddersTable, bidderEvaluationsTable, criterionEvaluationsTable, criteriaTable, documentsTable, tendersTable } from "@workspace/db";
import { logAudit } from "../lib/audit";
import { authMiddleware, type AuthRequest } from "../lib/auth";
import { performAIEvaluation } from "../lib/ai-evaluator";

const router: IRouter = Router();

router.get("/bidders", async (_req, res): Promise<void> => {
  const bidders = await db.select().from(biddersTable).orderBy(biddersTable.createdAt);
  const result = await Promise.all(bidders.map(async (b) => {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(documentsTable).where(eq(documentsTable.bidderId, b.id));
    return { ...b, documentsCount: count ?? 0, createdAt: b.createdAt.toISOString() };
  }));
  res.json(result);
});

router.post("/bidders", async (req, res): Promise<void> => {
  const { tenderId, name, email, company } = req.body;
  if (!tenderId || !name) {
    res.status(400).json({ error: "tenderId and name are required" });
    return;
  }
  const [bidder] = await db.insert(biddersTable).values({ tenderId, name, email, company }).returning();
  await logAudit({ action: "Bidder Created", entityType: "bidder", entityId: bidder.id, details: bidder.name });
  res.status(201).json({ ...bidder, documentsCount: 0, createdAt: bidder.createdAt.toISOString() });
});

router.get("/bidders/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid bidder ID" }); return; }
  const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, id));
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(documentsTable).where(eq(documentsTable.bidderId, bidder.id));
  res.json({ ...bidder, documentsCount: count ?? 0, createdAt: bidder.createdAt.toISOString() });
});

router.patch("/bidders/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid bidder ID" }); return; }
  const { name, email, company, status } = req.body;
  const [bidder] = await db.update(biddersTable).set({ name, email, company, status }).where(eq(biddersTable.id, id)).returning();
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(documentsTable).where(eq(documentsTable.bidderId, bidder.id));
  res.json({ ...bidder, documentsCount: count ?? 0, createdAt: bidder.createdAt.toISOString() });
});

router.delete("/bidders/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid bidder ID" }); return; }
  const [bidder] = await db.delete(biddersTable).where(eq(biddersTable.id, id)).returning();
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }
  res.sendStatus(204);
});

// GET /bidders/:id/evaluation - Get existing evaluation from DB
router.get("/bidders/:id/evaluation", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid bidder ID" }); return; }

  const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, id));
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }

  const [tender] = await db.select().from(tendersTable).where(eq(tendersTable.id, bidder.tenderId));
  const criteria = await db.select().from(criteriaTable).where(eq(criteriaTable.tenderId, bidder.tenderId));

  // Try to get existing evaluation from DB
  const [existingEval] = await db.select().from(bidderEvaluationsTable)
    .where(eq(bidderEvaluationsTable.bidderId, id));

  if (existingEval) {
    // Get criterion evaluations
    const criterionEvals = await db.select().from(criterionEvaluationsTable)
      .where(eq(criterionEvaluationsTable.bidderId, id));
    const criteriaMet = criterionEvals.filter(ce => ce.status === "verified").length;

    res.json({
      ...existingEval,
      bidderName: bidder.name,
      tenderTitle: tender?.title ?? "",
      criteriaTotal: criteria.length,
      criteriaMet,
      createdAt: existingEval.createdAt.toISOString(),
      updatedAt: existingEval.updatedAt.toISOString(),
      reviewedAt: existingEval.reviewedAt?.toISOString() ?? null,
      evaluatedAt: existingEval.evaluatedAt?.toISOString() ?? null,
    });
    return;
  }

  // No evaluation exists yet
  res.json({
    id: null,
    bidderId: bidder.id,
    tenderId: bidder.tenderId,
    status: "pending",
    overallScore: 0,
    eligibilityScore: 0,
    experienceScore: 0,
    financialScore: 0,
    technicalScore: 0,
    complianceScore: 0,
    confidence: 0,
    rank: null,
    aiSummary: null,
    overallVerdict: null,
    reviewReason: null,
    reviewedAt: null,
    reviewedBy: null,
    bidderName: bidder.name,
    tenderTitle: tender?.title ?? "",
    criteriaTotal: criteria.length,
    criteriaMet: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
});

// POST /bidders/:id/evaluate - Trigger real AI evaluation
router.post("/bidders/:id/evaluate", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid bidder ID" }); return; }

    const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, id));
    if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }

    const [tender] = await db.select().from(tendersTable).where(eq(tendersTable.id, bidder.tenderId));
    const criteria = await db.select().from(criteriaTable).where(eq(criteriaTable.tenderId, bidder.tenderId));

    if (criteria.length === 0) {
      res.status(400).json({ error: "No evaluation criteria found for this tender. Add criteria first." });
      return;
    }

    // Get all documents for this bidder
    const documents = await db.select().from(documentsTable).where(eq(documentsTable.bidderId, id));

    // Perform actual AI evaluation using extracted text
    const evaluationResult = await performAIEvaluation({
      bidderId: id,
      bidderName: bidder.name,
      tenderTitle: tender?.title ?? "",
      tenderDescription: tender?.description ?? "",
      criteria,
      documents,
    });

    // Delete any existing criterion evaluations for this bidder
    await db.delete(criterionEvaluationsTable).where(eq(criterionEvaluationsTable.bidderId, id));

    // Insert criterion evaluations
    for (const ce of evaluationResult.criterionEvaluations) {
      await db.insert(criterionEvaluationsTable).values({
        bidderId: id,
        criterionId: ce.criterionId,
        status: ce.status,
        extractedValue: ce.extractedValue,
        evidence: ce.evidence,
        sourceDocument: ce.sourceDocument,
        pageNumber: ce.pageNumber,
        confidence: ce.confidence,
      });
    }

    // Upsert bidder evaluation
    const [existingEval] = await db.select().from(bidderEvaluationsTable)
      .where(eq(bidderEvaluationsTable.bidderId, id));

    let savedEval;
    if (existingEval) {
      [savedEval] = await db.update(bidderEvaluationsTable).set({
        status: evaluationResult.status,
        overallScore: evaluationResult.overallScore,
        eligibilityScore: evaluationResult.eligibilityScore,
        experienceScore: evaluationResult.experienceScore,
        financialScore: evaluationResult.financialScore,
        technicalScore: evaluationResult.technicalScore,
        complianceScore: evaluationResult.complianceScore,
        confidence: evaluationResult.confidence,
        aiSummary: evaluationResult.aiSummary,
        overallVerdict: evaluationResult.overallVerdict,
        reviewReason: evaluationResult.reviewReason,
        evaluatedBy: req.user?.id,
        evaluatedAt: new Date(),
      }).where(eq(bidderEvaluationsTable.id, existingEval.id)).returning();
    } else {
      [savedEval] = await db.insert(bidderEvaluationsTable).values({
        bidderId: id,
        tenderId: bidder.tenderId,
        status: evaluationResult.status,
        overallScore: evaluationResult.overallScore,
        eligibilityScore: evaluationResult.eligibilityScore,
        experienceScore: evaluationResult.experienceScore,
        financialScore: evaluationResult.financialScore,
        technicalScore: evaluationResult.technicalScore,
        complianceScore: evaluationResult.complianceScore,
        confidence: evaluationResult.confidence,
        aiSummary: evaluationResult.aiSummary,
        overallVerdict: evaluationResult.overallVerdict,
        reviewReason: evaluationResult.reviewReason,
        evaluatedBy: req.user?.id,
        evaluatedAt: new Date(),
      }).returning();
    }

    // Update bidder status
    await db.update(biddersTable).set({ status: evaluationResult.status === "needs_review" ? "under_review" : evaluationResult.status })
      .where(eq(biddersTable.id, id));

    await logAudit({
      action: "AI Evaluation Completed",
      entityType: "evaluation",
      entityId: savedEval.id,
      userId: req.user?.id.toString(),
      userEmail: req.user?.email,
      details: `Bidder: ${bidder.name}, Score: ${evaluationResult.overallScore.toFixed(1)}, Verdict: ${evaluationResult.overallVerdict}`,
    });

    const criterionEvals = await db.select().from(criterionEvaluationsTable)
      .where(eq(criterionEvaluationsTable.bidderId, id));
    const criteriaMet = criterionEvals.filter(ce => ce.status === "verified").length;

    res.json({
      ...savedEval,
      bidderName: bidder.name,
      tenderTitle: tender?.title ?? "",
      criteriaTotal: criteria.length,
      criteriaMet,
      createdAt: savedEval.createdAt.toISOString(),
      updatedAt: savedEval.updatedAt.toISOString(),
      reviewedAt: savedEval.reviewedAt?.toISOString() ?? null,
      evaluatedAt: savedEval.evaluatedAt?.toISOString() ?? null,
    });
  } catch (error: any) {
    console.error("Evaluation error:", error);
    res.status(500).json({ error: "Evaluation failed", details: error.message });
  }
});

// GET /bidders/:id/criterion-evaluations
router.get("/bidders/:id/criterion-evaluations", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid bidder ID" }); return; }

  const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, id));
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }

  // First check if we have real criterion evaluations in DB
  const existingEvals = await db.select().from(criterionEvaluationsTable)
    .where(eq(criterionEvaluationsTable.bidderId, id));

  if (existingEvals.length > 0) {
    // Return real evaluations with criterion info
    const result = await Promise.all(existingEvals.map(async (ce) => {
      const [criterion] = await db.select().from(criteriaTable).where(eq(criteriaTable.id, ce.criterionId));
      return {
        ...ce,
        criterionName: criterion?.name ?? "Unknown",
        criterionType: criterion?.type ?? "eligibility",
        createdAt: ce.createdAt.toISOString(),
        updatedAt: ce.updatedAt.toISOString(),
      };
    }));
    res.json(result);
    return;
  }

  // No evaluations yet - return empty
  res.json([]);
});

// GET /bidders/:id/documents
router.get("/bidders/:id/documents", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid bidder ID" }); return; }
  const docs = await db.select().from(documentsTable).where(eq(documentsTable.bidderId, id)).orderBy(documentsTable.createdAt);
  res.json(docs.map(d => ({
    ...d,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt?.toISOString(),
  })));
});

export default router;
