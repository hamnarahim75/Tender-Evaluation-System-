import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const biddersTable = pgTable("bidders", {
  id: serial("id").primaryKey(),
  tenderId: integer("tender_id").notNull(),
  name: text("name").notNull(),
  email: text("email"),
  company: text("company"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertBidderSchema = createInsertSchema(biddersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBidder = z.infer<typeof insertBidderSchema>;
export type Bidder = typeof biddersTable.$inferSelect;
