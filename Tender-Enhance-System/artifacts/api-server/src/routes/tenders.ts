import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, tendersTable, biddersTable, criteriaTable, bidderEvaluationsTable, documentsTable } from "@workspace/db";
import {
  CreateTenderBody,
  UpdateTenderBody,
  UpdateTenderParams,
  GetTenderParams,
  DeleteTenderParams,
  ListTenderBiddersParams,
  GetTenderRankingsParams,
  ListCriteriaParams,
} from "@workspace/api-zod";
import { logAudit } from "../lib/audit";

const router: IRouter = Router();

router.get("/tenders", async (_req, res): Promise<void> => {
  const tenders = await db.select().from(tendersTable).orderBy(tendersTable.createdAt);
  const result = await Promise.all(tenders.map(async (t) => {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(biddersTable).where(eq(biddersTable.tenderId, t.id));
    return { ...t, totalBidders: count ?? 0, createdAt: t.createdAt.toISOString(), updatedAt: t.updatedAt.toISOString() };
  }));
  res.json(result);
});

router.post("/tenders", async (req, res): Promise<void> => {
  const parsed = CreateTenderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [tender] = await db.insert(tendersTable).values(parsed.data).returning();
  await logAudit({ action: "Tender Created", entityType: "tender", entityId: tender.id, details: tender.title });
  res.status(201).json({ ...tender, totalBidders: 0, createdAt: tender.createdAt.toISOString(), updatedAt: tender.updatedAt.toISOString() });
});

router.get("/tenders/:id", async (req, res): Promise<void> => {
  const params = GetTenderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [tender] = await db.select().from(tendersTable).where(eq(tendersTable.id, params.data.id));
  if (!tender) { res.status(404).json({ error: "Tender not found" }); return; }
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(biddersTable).where(eq(biddersTable.tenderId, tender.id));
  res.json({ ...tender, totalBidders: count ?? 0, createdAt: tender.createdAt.toISOString(), updatedAt: tender.updatedAt.toISOString() });
});

router.patch("/tenders/:id", async (req, res): Promise<void> => {
  const params = UpdateTenderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateTenderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [tender] = await db.update(tendersTable).set(parsed.data).where(eq(tendersTable.id, params.data.id)).returning();
  if (!tender) { res.status(404).json({ error: "Tender not found" }); return; }
  await logAudit({ action: "Tender Updated", entityType: "tender", entityId: tender.id, details: tender.title });
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(biddersTable).where(eq(biddersTable.tenderId, tender.id));
  res.json({ ...tender, totalBidders: count ?? 0, createdAt: tender.createdAt.toISOString(), updatedAt: tender.updatedAt.toISOString() });
});

router.delete("/tenders/:id", async (req, res): Promise<void> => {
  const params = DeleteTenderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [tender] = await db.delete(tendersTable).where(eq(tendersTable.id, params.data.id)).returning();
  if (!tender) { res.status(404).json({ error: "Tender not found" }); return; }
  res.sendStatus(204);
});

router.get("/tenders/:id/bidders", async (req, res): Promise<void> => {
  const params = ListTenderBiddersParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const bidders = await db.select().from(biddersTable).where(eq(biddersTable.tenderId, params.data.id)).orderBy(biddersTable.createdAt);
  const result = await Promise.all(bidders.map(async (b) => {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(documentsTable).where(eq(documentsTable.bidderId, b.id));
    return { ...b, documentsCount: count ?? 0, createdAt: b.createdAt.toISOString() };
  }));
  res.json(result);
});

router.get("/tenders/:id/rankings", async (req, res): Promise<void> => {
  const params = GetTenderRankingsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const bidders = await db.select().from(biddersTable).where(eq(biddersTable.tenderId, params.data.id));
  const evals = await Promise.all(bidders.map(async (b) => {
    const [ev] = await db.select().from(bidderEvaluationsTable).where(eq(bidderEvaluationsTable.bidderId, b.id));
    if (!ev) return null;
    return { rank: 0, bidderId: b.id, bidderName: b.name, overallScore: ev.overallScore, eligibilityScore: ev.eligibilityScore, experienceScore: ev.experienceScore, financialScore: ev.financialScore, confidence: ev.confidence, status: ev.status };
  }));
  const ranked = evals.filter((e): e is NonNullable<typeof e> => e !== null)
    .sort((a, b) => b.overallScore - a.overallScore)
    .map((e, i) => ({ ...e, rank: i + 1 }));
  res.json(ranked);
});

router.get("/tenders/:id/criteria", async (req, res): Promise<void> => {
  const params = ListCriteriaParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const criteria = await db.select().from(criteriaTable).where(eq(criteriaTable.tenderId, params.data.id)).orderBy(criteriaTable.createdAt);
  res.json(criteria.map(c => ({ ...c, createdAt: c.createdAt.toISOString() })));
});

export default router;
