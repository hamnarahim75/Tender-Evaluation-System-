import { pgTable, serial, text, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const criteriaTable = pgTable("criteria", {
  id: serial("id").primaryKey(),
  tenderId: integer("tender_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  weight: real("weight").notNull().default(1),
  type: text("type").notNull().default("eligibility"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCriterionSchema = createInsertSchema(criteriaTable).omit({ id: true, createdAt: true });
export type InsertCriterion = z.infer<typeof insertCriterionSchema>;
export type Criterion = typeof criteriaTable.$inferSelect;
