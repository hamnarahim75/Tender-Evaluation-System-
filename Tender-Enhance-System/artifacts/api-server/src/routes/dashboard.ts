import { Router, type IRouter } from "express";
import { sql, desc, eq } from "drizzle-orm";
import { db, tendersTable, biddersTable, bidderEvaluationsTable, auditLogsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard", async (_req, res): Promise<void> => {
  const [{ totalTenders }] = await db.select({ totalTenders: sql<number>`count(*)::int` }).from(tendersTable);
  const [{ activeTenders }] = await db.select({ activeTenders: sql<number>`count(*)::int` }).from(tendersTable).where(eq(tendersTable.status, "open"));
  const [{ totalBidders }] = await db.select({ totalBidders: sql<number>`count(*)::int` }).from(biddersTable);
  const [{ pendingReviews }] = await db.select({ pendingReviews: sql<number>`count(*)::int` }).from(bidderEvaluationsTable).where(eq(bidderEvaluationsTable.status, "needs_review"));
  const [{ completedEvaluations }] = await db.select({ completedEvaluations: sql<number>`count(*)::int` }).from(bidderEvaluationsTable).where(eq(bidderEvaluationsTable.status, "completed"));
  const [{ avgConf }] = await db.select({ avgConf: sql<number>`coalesce(avg(confidence), 0)::float` }).from(bidderEvaluationsTable);
  const recentLogs = await db.select().from(auditLogsTable).orderBy(desc(auditLogsTable.createdAt)).limit(10);

  res.json({
    totalTenders: totalTenders ?? 0,
    activeTenders: activeTenders ?? 0,
    totalBidders: totalBidders ?? 0,
    pendingReviews: pendingReviews ?? 0,
    completedEvaluations: completedEvaluations ?? 0,
    avgConfidence: Math.round((avgConf ?? 0) * 10) / 10,
    recentActivity: recentLogs.map(l => ({ ...l, createdAt: l.createdAt.toISOString() })),
  });
});

export default router;
