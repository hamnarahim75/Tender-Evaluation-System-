import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import path from "path";
import { fileURLToPath } from "url";
import * as schema from "./src/schema/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

config({ path: path.resolve(__dirname, "../..", ".env") });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}

async function pushSchema() {
  console.log("Starting schema push...");

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  // First, drop all existing tables (for fresh start)
  console.log("Dropping existing tables...");
  await pool.query(`
    DROP TABLE IF EXISTS "audit_logs" CASCADE;
    DROP TABLE IF EXISTS "evaluations" CASCADE;
    DROP TABLE IF EXISTS "documents" CASCADE;
    DROP TABLE IF EXISTS "criteria" CASCADE;
    DROP TABLE IF EXISTS "bidders" CASCADE;
    DROP TABLE IF EXISTS "tenders" CASCADE;
    DROP TABLE IF EXISTS "users" CASCADE;
  `);

  console.log("Creating tables...");

  // Create users table
  await pool.query(`
    CREATE TABLE "users" (
      "id" SERIAL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT NOT NULL UNIQUE,
      "password_hash" TEXT,
      "role" TEXT NOT NULL DEFAULT 'viewer',
      "status" TEXT NOT NULL DEFAULT 'active',
      "last_login" TIMESTAMP WITH TIME ZONE,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create tenders table
  await pool.query(`
    CREATE TABLE "tenders" (
      "id" SERIAL PRIMARY KEY,
      "title" TEXT NOT NULL,
      "description" TEXT,
      "status" TEXT NOT NULL DEFAULT 'draft',
      "deadline" TEXT,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create bidders table
  await pool.query(`
    CREATE TABLE "bidders" (
      "id" SERIAL PRIMARY KEY,
      "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id") ON DELETE CASCADE,
      "name" TEXT NOT NULL,
      "email" TEXT,
      "company" TEXT,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create criteria table
  await pool.query(`
    CREATE TABLE "criteria" (
      "id" SERIAL PRIMARY KEY,
      "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id") ON DELETE CASCADE,
      "name" TEXT NOT NULL,
      "description" TEXT,
      "weight" DECIMAL NOT NULL DEFAULT 1,
      "type" TEXT NOT NULL DEFAULT 'pass_fail',
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create documents table
  await pool.query(`
    CREATE TABLE "documents" (
      "id" SERIAL PRIMARY KEY,
      "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id") ON DELETE CASCADE,
      "bidder_id" INTEGER REFERENCES "bidders"("id") ON DELETE CASCADE,
      "name" TEXT NOT NULL,
      "file_url" TEXT NOT NULL,
      "file_type" TEXT,
      "ocr_status" TEXT DEFAULT 'pending',
      "ocr_text" TEXT,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create evaluations table
  await pool.query(`
    CREATE TABLE "evaluations" (
      "id" SERIAL PRIMARY KEY,
      "bidder_id" INTEGER NOT NULL REFERENCES "bidders"("id") ON DELETE CASCADE,
      "criterion_id" INTEGER NOT NULL REFERENCES "criteria"("id") ON DELETE CASCADE,
      "score" DECIMAL,
      "notes" TEXT,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "evaluated_by" INTEGER REFERENCES "users"("id"),
      "evaluated_at" TIMESTAMP WITH TIME ZONE,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create audit_logs table
  await pool.query(`
    CREATE TABLE "audit_logs" (
      "id" SERIAL PRIMARY KEY,
      "user_id" INTEGER REFERENCES "users"("id"),
      "user_email" TEXT,
      "action" TEXT NOT NULL,
      "entity_type" TEXT NOT NULL,
      "entity_id" INTEGER,
      "details" TEXT,
      "ip_address" TEXT,
      "user_agent" TEXT,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  console.log("Schema created successfully!");
  await pool.end();
}

pushSchema().catch((err) => {
  console.error("Error pushing schema:", err);
  process.exit(1);
});
