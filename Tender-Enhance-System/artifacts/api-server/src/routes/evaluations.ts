import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, criterionEvaluationsTable, criteriaTable } from "@workspace/db";
import {
  UpdateCriterionEvaluationBody,
  UpdateCriterionEvaluationParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.patch("/criterion-evaluations/:id", async (req, res): Promise<void> => {
  const params = UpdateCriterionEvaluationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateCriterionEvaluationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [ev] = await db.update(criterionEvaluationsTable).set(parsed.data).where(eq(criterionEvaluationsTable.id, params.data.id)).returning();
  if (!ev) { res.status(404).json({ error: "Evaluation not found" }); return; }
  const [criterion] = await db.select().from(criteriaTable).where(eq(criteriaTable.id, ev.criterionId));
  res.json({ ...ev, criterionName: criterion?.name ?? "Unknown", criterionType: criterion?.type ?? "eligibility" });
});

export default router;
