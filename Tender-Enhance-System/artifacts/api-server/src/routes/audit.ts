import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, auditLogsTable } from "@workspace/db";
import { ListAuditLogsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/audit-logs", async (req, res): Promise<void> => {
  const queryParams = ListAuditLogsQueryParams.safeParse(req.query);
  const logs = await db.select().from(auditLogsTable).orderBy(desc(auditLogsTable.createdAt)).limit(queryParams.success && queryParams.data.limit ? queryParams.data.limit : 100).offset(queryParams.success && queryParams.data.offset ? queryParams.data.offset : 0);
  const filtered = queryParams.success && queryParams.data.entityType
    ? logs.filter(l => l.entityType === queryParams.data.entityType)
    : logs;
  res.json(filtered.map(l => ({ ...l, createdAt: l.createdAt.toISOString() })));
});

export default router;
