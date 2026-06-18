import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, criteriaTable } from "@workspace/db";
import {
  CreateCriterionBody,
  UpdateCriterionBody,
  UpdateCriterionParams,
  DeleteCriterionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/criteria", async (req, res): Promise<void> => {
  const parsed = CreateCriterionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [criterion] = await db.insert(criteriaTable).values(parsed.data).returning();
  res.status(201).json(criterion);
});

router.patch("/criteria/:id", async (req, res): Promise<void> => {
  const params = UpdateCriterionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateCriterionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [criterion] = await db.update(criteriaTable).set(parsed.data).where(eq(criteriaTable.id, params.data.id)).returning();
  if (!criterion) { res.status(404).json({ error: "Criterion not found" }); return; }
  res.json(criterion);
});

router.delete("/criteria/:id", async (req, res): Promise<void> => {
  const params = DeleteCriterionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [criterion] = await db.delete(criteriaTable).where(eq(criteriaTable.id, params.data.id)).returning();
  if (!criterion) { res.status(404).json({ error: "Criterion not found" }); return; }
  res.sendStatus(204);
});

export default router;
