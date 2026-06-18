import { config } from "dotenv";
import app from "./app";
import { logger } from "./lib/logger";
import { pool } from "@workspace/db";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the project root (3 levels up from artifacts/api-server/src)
config({ path: path.resolve(__dirname, "../../..", ".env") });

const rawPort = process.env["PORT"] || "8080";
const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function runMigrations() {
  logger.info("Running database migrations...");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "users" (
      "id" SERIAL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT NOT NULL UNIQUE,
      "password_hash" TEXT,
      "role" TEXT NOT NULL DEFAULT 'viewer',
      "status" TEXT NOT NULL DEFAULT 'active',
      "last_login" TIMESTAMP WITH TIME ZONE,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "tenders" (
      "id" SERIAL PRIMARY KEY,
      "title" TEXT NOT NULL,
      "description" TEXT,
      "status" TEXT NOT NULL DEFAULT 'draft',
      "deadline" TEXT,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "bidders" (
      "id" SERIAL PRIMARY KEY,
      "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id"),
      "name" TEXT NOT NULL,
      "email" TEXT,
      "company" TEXT,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "criteria" (
      "id" SERIAL PRIMARY KEY,
      "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id"),
      "name" TEXT NOT NULL,
      "description" TEXT,
      "weight" REAL NOT NULL DEFAULT 1,
      "type" TEXT NOT NULL DEFAULT 'eligibility',
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "documents" (
      "id" SERIAL PRIMARY KEY,
      "bidder_id" INTEGER NOT NULL REFERENCES "bidders"("id"),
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
      "uploaded_by" INTEGER,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "evaluations" (
      "id" SERIAL PRIMARY KEY,
      "bidder_id" INTEGER NOT NULL REFERENCES "bidders"("id"),
      "criterion_id" INTEGER NOT NULL REFERENCES "criteria"("id"),
      "score" DECIMAL,
      "notes" TEXT,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "evaluated_by" INTEGER REFERENCES "users"("id"),
      "evaluated_at" TIMESTAMP WITH TIME ZONE,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "criterion_evaluations" (
      "id" SERIAL PRIMARY KEY,
      "bidder_id" INTEGER NOT NULL,
      "criterion_id" INTEGER NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'missing',
      "extracted_value" TEXT,
      "evidence" TEXT,
      "source_document" TEXT,
      "page_number" INTEGER,
      "confidence" REAL NOT NULL DEFAULT 0,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "bidder_evaluations" (
      "id" SERIAL PRIMARY KEY,
      "bidder_id" INTEGER NOT NULL,
      "tender_id" INTEGER NOT NULL,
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
    );

    CREATE TABLE IF NOT EXISTS "evaluation_reports" (
      "id" SERIAL PRIMARY KEY,
      "evaluation_id" INTEGER NOT NULL,
      "bidder_id" INTEGER NOT NULL,
      "tender_id" INTEGER NOT NULL,
      "report_path" TEXT NOT NULL,
      "version" INTEGER NOT NULL DEFAULT 1,
      "generated_by" TEXT,
      "generated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "document_status_history" (
      "id" SERIAL PRIMARY KEY,
      "document_id" INTEGER NOT NULL,
      "from_status" TEXT,
      "to_status" TEXT NOT NULL,
      "reason" TEXT,
      "changed_by" TEXT,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "audit_logs" (
      "id" SERIAL PRIMARY KEY,
      "user_id" TEXT,
      "user_email" TEXT,
      "action" TEXT NOT NULL,
      "entity_type" TEXT NOT NULL,
      "entity_id" INTEGER,
      "details" TEXT,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );
  `);
  logger.info("Migrations completed successfully!");
}

async function start() {
  try {
    await runMigrations();
  } catch (err) {
    logger.error({ err }, "Migration failed, but continuing server startup...");
  }

  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");
  });
}

start();
