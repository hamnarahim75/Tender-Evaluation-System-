import { Router, type IRouter } from "express";
import { eq, lt } from "drizzle-orm";
import { db, bidderEvaluationsTable, biddersTable, tendersTable } from "@workspace/db";
import {
  SubmitReviewBody,
  SubmitReviewParams,
} from "@workspace/api-zod";
import { logAudit } from "../lib/audit";

const router: IRouter = Router();

router.get("/reviews", async (_req, res): Promise<void> => {
  // Return evaluations with low confidence or needs_review status
  const evals = await db.select().from(bidderEvaluationsTable).where(
    eq(bidderEvaluationsTable.status, "needs_review")
  );
  const result = await Promise.all(evals.map(async (ev) => {
    const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, ev.bidderId));
    const [tender] = await db.select().from(tendersTable).where(eq(tendersTable.id, ev.tenderId));
    return {
      id: ev.id,
      bidderId: ev.bidderId,
      bidderName: bidder?.name ?? "Unknown",
      tenderId: ev.tenderId,
      tenderTitle: tender?.title ?? "Unknown",
      confidence: ev.confidence,
      status: ev.status,
      reason: ev.reviewReason ?? "Low confidence — manual review required",
      createdAt: ev.createdAt.toISOString(),
    };
  }));
  res.json(result);
});

router.patch("/reviews/:id", async (req, res): Promise<void> => {
  const params = SubmitReviewParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = SubmitReviewBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const newStatus = parsed.data.action === "approve" ? "approved" : parsed.data.action === "reject" ? "rejected" : "needs_review";
  const [ev] = await db.update(bidderEvaluationsTable).set({
    status: newStatus,
    reviewReason: parsed.data.reason ?? null,
    reviewedBy: parsed.data.reviewedBy ?? "System",
    reviewedAt: new Date(),
  }).where(eq(bidderEvaluationsTable.id, params.data.id)).returning();
  if (!ev) { res.status(404).json({ error: "Evaluation not found" }); return; }

  await logAudit({ action: `Evaluation ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`, entityType: "evaluation", entityId: ev.id, details: `Action: ${parsed.data.action}` });

  const [bidder] = await db.select().from(biddersTable).where(eq(biddersTable.id, ev.bidderId));
  const [tender] = await db.select().from(tendersTable).where(eq(tendersTable.id, ev.tenderId));
  res.json({ ...ev, bidderName: bidder?.name ?? "", tenderTitle: tender?.title ?? "", criteriaTotal: 0, criteriaMet: 0, reviewedAt: ev.reviewedAt?.toISOString() ?? null });
});

export default router;
