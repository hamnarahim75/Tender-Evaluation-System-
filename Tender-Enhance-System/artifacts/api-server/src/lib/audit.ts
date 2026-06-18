import { db, auditLogsTable } from "@workspace/db";

interface AuditParams {
  userId?: string;
  userEmail?: string;
  action: string;
  entityType: "tender" | "bidder" | "document" | "evaluation" | "report" | "user";
  entityId?: number;
  details?: string;
}

export async function logAudit(params: AuditParams): Promise<void> {
  try {
    await db.insert(auditLogsTable).values({
      userId: params.userId ?? "system",
      userEmail: params.userEmail ?? "system@tender-eval.com",
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      details: params.details ?? null,
    });
  } catch {
    // Don't fail the main operation if audit logging fails
  }
}
