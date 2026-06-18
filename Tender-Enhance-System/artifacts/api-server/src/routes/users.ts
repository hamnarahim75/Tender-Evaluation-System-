import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, usersTable, tendersTable, biddersTable, bidderEvaluationsTable } from "@workspace/db";
import {
  CreateUserBody,
  UpdateUserBody,
  UpdateUserParams,
  DeleteUserParams,
} from "@workspace/api-zod";
import { logAudit } from "../lib/audit";

const router: IRouter = Router();

router.get("/users", async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable).orderBy(usersTable.createdAt);
  res.json(users.map(u => ({ ...u, createdAt: u.createdAt.toISOString() })));
});

router.post("/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [user] = await db.insert(usersTable).values(parsed.data).returning();
  await logAudit({ action: "User Created", entityType: "user", entityId: user.id, details: user.email });
  res.status(201).json({ ...user, createdAt: user.createdAt.toISOString() });
});

router.patch("/users/:id", async (req, res): Promise<void> => {
  const params = UpdateUserParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [user] = await db.update(usersTable).set(parsed.data).where(eq(usersTable.id, params.data.id)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({ ...user, createdAt: user.createdAt.toISOString() });
});

router.delete("/users/:id", async (req, res): Promise<void> => {
  const params = DeleteUserParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [user] = await db.delete(usersTable).where(eq(usersTable.id, params.data.id)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.sendStatus(204);
});

router.get("/admin/stats", async (_req, res): Promise<void> => {
  const [{ totalUsers }] = await db.select({ totalUsers: sql<number>`count(*)::int` }).from(usersTable);
  const [{ totalTenders }] = await db.select({ totalTenders: sql<number>`count(*)::int` }).from(tendersTable);
  const [{ totalBidders }] = await db.select({ totalBidders: sql<number>`count(*)::int` }).from(biddersTable);
  const [{ totalEvaluations }] = await db.select({ totalEvaluations: sql<number>`count(*)::int` }).from(bidderEvaluationsTable);
  const [{ pendingReviews }] = await db.select({ pendingReviews: sql<number>`count(*)::int` }).from(bidderEvaluationsTable).where(eq(bidderEvaluationsTable.status, "needs_review"));
  const uptimeMs = process.uptime() * 1000;
  const hours = Math.floor(uptimeMs / 3600000);
  const mins = Math.floor((uptimeMs % 3600000) / 60000);

  res.json({
    totalUsers: totalUsers ?? 0,
    totalTenders: totalTenders ?? 0,
    totalBidders: totalBidders ?? 0,
    totalEvaluations: totalEvaluations ?? 0,
    pendingReviews: pendingReviews ?? 0,
    systemUptime: `${hours}h ${mins}m`,
  });
});

export default router;
