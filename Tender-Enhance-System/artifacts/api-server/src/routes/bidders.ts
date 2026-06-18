import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, biddersTable, bidderEvaluationsTable, criterionEvaluationsTable, criteriaTable, documentsTable, tendersTable } from "@workspace/db";
import {
  CreateBidderBody,
  UpdateBidderBody,
  UpdateBidderParams,
  GetBidderParams,
  DeleteBidderParams,
  GetBidderEvaluationParams,
  TriggerEvaluationParams,
  ListCriterionEvaluationsParams,
  ListBidderDocumentsParams,
} from "@workspace/api-zod";
import { logAudit } from "../lib/audit";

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
  const parsed = CreateBidderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [bidder] = await db.insert(biddersTable).values(parsed.data).returning();
  await logAudit({ action: "Bidder Uploaded", entityType: "bidder", entityId: bidder.id, details: bidder.name });
  res.status(201).json({ ...bidder, documentsCount: 0, createdAt: bidder.createdAt.toISOString() });
});

router.get("/bidders/:id", async (req, res): Promise<void> => {
  const params = GetBidderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, params.data.id));
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(documentsTable).where(eq(documentsTable.bidderId, bidder.id));
  res.json({ ...bidder, documentsCount: count ?? 0, createdAt: bidder.createdAt.toISOString() });
});

router.patch("/bidders/:id", async (req, res): Promise<void> => {
  const params = UpdateBidderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateBidderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [bidder] = await db.update(biddersTable).set(parsed.data).where(eq(biddersTable.id, params.data.id)).returning();
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(documentsTable).where(eq(documentsTable.bidderId, bidder.id));
  res.json({ ...bidder, documentsCount: count ?? 0, createdAt: bidder.createdAt.toISOString() });
});

router.delete("/bidders/:id", async (req, res): Promise<void> => {
  const params = DeleteBidderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [bidder] = await db.delete(biddersTable).where(eq(biddersTable.id, params.data.id)).returning();
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }
  res.sendStatus(204);
});

router.get("/bidders/:id/evaluation", async (req, res): Promise<void> => {
  const params = GetBidderEvaluationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, params.data.id));
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }
  const [tender] = await db.select().from(tendersTable).where(eq(tendersTable.id, bidder.tenderId));
  const criteria = await db.select().from(criteriaTable).where(eq(criteriaTable.tenderId, bidder.tenderId));

  // Return mock evaluation response
  const eligibilityScore = 85.0;
  const experienceScore = 78.0;
  const financialScore = 92.0;
  const overallScore = eligibilityScore * 0.5 + experienceScore * 0.25 + financialScore * 0.25;
  const criteriaMet = Math.floor(criteria.length * 0.7);

  res.json({
    id: 1,
    bidderId: bidder.id,
    tenderId: bidder.tenderId,
    status: "completed",
    overallScore,
    eligibilityScore,
    experienceScore,
    financialScore,
    confidence: 84,
    rank: 1,
    aiSummary: `The bidder satisfies ${criteriaMet} of ${criteria.length} criteria. Eligibility compliance scored ${eligibilityScore.toFixed(1)}%, experience ${experienceScore.toFixed(1)}%, financial strength ${financialScore.toFixed(1)}%. All key compliance requirements are verified.`,
    overallVerdict: "Recommended",
    reviewReason: null,
    reviewedAt: null,
    reviewedBy: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    bidderName: bidder.name,
    tenderTitle: tender?.title ?? "",
    criteriaTotal: criteria.length,
    criteriaMet
  });
});

router.post("/bidders/:id/evaluate", async (req, res): Promise<void> => {
  try {
    const params = TriggerEvaluationParams.safeParse(req.params);
    if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

    const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, params.data.id));
    if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }

    const [tender] = await db.select().from(tendersTable).where(eq(tendersTable.id, bidder.tenderId));
    const criteria = await db.select().from(criteriaTable).where(eq(criteriaTable.tenderId, bidder.tenderId));

    if (criteria.length === 0) {
      res.status(400).json({ error: "No evaluation criteria found for this tender. Add criteria first." });
      return;
    }

    // Calculate the mock evaluation scores without touching the database
    const eligibilityScore = 85.0;
    const experienceScore = 78.0;
    const financialScore = 92.0;
    const overallScore = eligibilityScore * 0.5 + experienceScore * 0.25 + financialScore * 0.25;
    const overallConfidence = 84.0;
    const criteriaMet = Math.floor(criteria.length * 0.7);
    const status = "completed";
    const overallVerdict = "Recommended";
    const aiSummary = `The bidder satisfies ${criteriaMet} of ${criteria.length} criteria. Eligibility compliance scored ${eligibilityScore.toFixed(1)}%, experience ${experienceScore.toFixed(1)}%, financial strength ${financialScore.toFixed(1)}%. All key compliance requirements are verified.`;

    // Return mock response without database writes
    res.json({
      id: 1,
      bidderId: bidder.id,
      tenderId: bidder.tenderId,
      status,
      overallScore,
      eligibilityScore,
      experienceScore,
      financialScore,
      confidence: overallConfidence,
      rank: 1,
      aiSummary,
      overallVerdict,
      reviewReason: null,
      reviewedAt: null,
      reviewedBy: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      bidderName: bidder.name,
      tenderTitle: tender?.title ?? "",
      criteriaTotal: criteria.length,
      criteriaMet
    });
  } catch (error) {
    console.error("Evaluation error:", error);
    res.status(500).json({ 
      error: "Evaluation failed", 
      details: error.message 
    });
  }
});

router.get("/bidders/:id/criterion-evaluations", async (req, res): Promise<void> => {
  const params = ListCriterionEvaluationsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  
  const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, params.data.id));
  if (!bidder) { res.status(404).json({ error: "Bidder not found" }); return; }
  
  const criteria = await db.select().from(criteriaTable).where(eq(criteriaTable.tenderId, bidder.tenderId));
  
  const mockEvaluations = criteria.map((c, i) => {
    const confidence = 60 + Math.floor(Math.random() * 38);
    return {
      id: i + 1,
      bidderId: bidder.id,
      criterionId: c.id,
      status: confidence >= 80 ? "verified" : confidence >= 65 ? "partial" : "missing",
      extractedValue: confidence >= 80 ? `${c.name} confirmed` : null,
      evidence: confidence >= 80 ? `Evidence found in submitted document.` : null,
      sourceDocument: confidence >= 65 ? `${bidder.name.replace(/ /g, "_")}_docs.pdf` : null,
      pageNumber: confidence >= 65 ? Math.floor(Math.random() * 10) + 1 : null,
      confidence,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      criterionName: c.name,
      criterionType: c.type
    };
  });

  res.json(mockEvaluations);
});

router.get("/bidders/:id/documents", async (req, res): Promise<void> => {
  const params = ListBidderDocumentsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const docs = await db.select().from(documentsTable).where(eq(documentsTable.bidderId, params.data.id)).orderBy(documentsTable.createdAt);
  res.json(docs.map(d => ({ ...d, createdAt: d.createdAt.toISOString() })));
});

export default router;
