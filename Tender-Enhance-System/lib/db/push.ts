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

  // Drop all existing tables for a fresh start
  console.log("Dropping existing tables...");
  await pool.query(`
    DROP TABLE IF EXISTS "document_status_history" CASCADE;
    DROP TABLE IF EXISTS "evaluation_reports" CASCADE;
    DROP TABLE IF EXISTS "criterion_evaluations" CASCADE;
    DROP TABLE IF EXISTS "bidder_evaluations" CASCADE;
    DROP TABLE IF EXISTS "audit_logs" CASCADE;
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
      "weight" REAL NOT NULL DEFAULT 1,
      "type" TEXT NOT NULL DEFAULT 'eligibility',
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create documents table (extended for multi-format support)
  await pool.query(`
    CREATE TABLE "documents" (
      "id" SERIAL PRIMARY KEY,
      "bidder_id" INTEGER NOT NULL REFERENCES "bidders"("id") ON DELETE CASCADE,
      "filename" TEXT NOT NULL,
      "original_name" TEXT,
      "file_path" TEXT,
      "file_type" TEXT NOT NULL DEFAULT 'pdf',
      "mime_type" TEXT,
      "file_size" INTEGER,
      "ocr_status" TEXT NOT NULL DEFAULT 'pending',
      "ocr_method" TEXT,
      "pages_processed" INTEGER,
      "extracted_text" TEXT,
      "extraction_confidence" REAL,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "status_reason" TEXT,
      "uploaded_by" INTEGER REFERENCES "users"("id"),
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create bidder_evaluations table
  await pool.query(`
    CREATE TABLE "bidder_evaluations" (
      "id" SERIAL PRIMARY KEY,
      "bidder_id" INTEGER NOT NULL REFERENCES "bidders"("id") ON DELETE CASCADE,
      "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id") ON DELETE CASCADE,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "overall_score" REAL NOT NULL DEFAULT 0,
      "eligibility_score" REAL NOT NULL DEFAULT 0,
      "experience_score" REAL NOT NULL DEFAULT 0,
      "financial_score" REAL NOT NULL DEFAULT 0,
      "technical_score" REAL NOT NULL DEFAULT 0,
      "compliance_score" REAL NOT NULL DEFAULT 0,
      "confidence" REAL NOT NULL DEFAULT 0,
      "rank" INTEGER,
      "ai_summary" TEXT,
      "overall_verdict" TEXT,
      "review_reason" TEXT,
      "reviewed_at" TIMESTAMP WITH TIME ZONE,
      "reviewed_by" TEXT,
      "report_path" TEXT,
      "report_version" INTEGER NOT NULL DEFAULT 0,
      "evaluated_by" INTEGER,
      "evaluated_at" TIMESTAMP WITH TIME ZONE,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create criterion_evaluations table
  await pool.query(`
    CREATE TABLE "criterion_evaluations" (
      "id" SERIAL PRIMARY KEY,
      "bidder_id" INTEGER NOT NULL REFERENCES "bidders"("id") ON DELETE CASCADE,
      "criterion_id" INTEGER NOT NULL REFERENCES "criteria"("id") ON DELETE CASCADE,
      "status" TEXT NOT NULL DEFAULT 'missing',
      "extracted_value" TEXT,
      "evidence" TEXT,
      "source_document" TEXT,
      "page_number" INTEGER,
      "confidence" REAL NOT NULL DEFAULT 0,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create evaluation_reports table
  await pool.query(`
    CREATE TABLE "evaluation_reports" (
      "id" SERIAL PRIMARY KEY,
      "evaluation_id" INTEGER NOT NULL REFERENCES "bidder_evaluations"("id") ON DELETE CASCADE,
      "bidder_id" INTEGER NOT NULL REFERENCES "bidders"("id") ON DELETE CASCADE,
      "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id") ON DELETE CASCADE,
      "report_path" TEXT NOT NULL,
      "version" INTEGER NOT NULL DEFAULT 1,
      "generated_by" TEXT,
      "generated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create document_status_history table
  await pool.query(`
    CREATE TABLE "document_status_history" (
      "id" SERIAL PRIMARY KEY,
      "document_id" INTEGER NOT NULL REFERENCES "documents"("id") ON DELETE CASCADE,
      "from_status" TEXT,
      "to_status" TEXT NOT NULL,
      "reason" TEXT,
      "changed_by" TEXT,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  // Create audit_logs table
  await pool.query(`
    CREATE TABLE "audit_logs" (
      "id" SERIAL PRIMARY KEY,
      "user_id" TEXT,
      "user_email" TEXT,
      "action" TEXT NOT NULL,
      "entity_type" TEXT NOT NULL,
      "entity_id" INTEGER,
      "details" TEXT,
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
