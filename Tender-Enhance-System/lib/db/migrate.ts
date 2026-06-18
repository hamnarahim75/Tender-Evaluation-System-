import { config } from "dotenv";
import { Pool } from "pg";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

config({ path: path.resolve(__dirname, "../..", ".env") });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}

async function migrate() {
  console.log("Starting database migration...");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    // Create tables only if they don't exist (idempotent)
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
        "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id") ON DELETE CASCADE,
        "name" TEXT NOT NULL,
        "email" TEXT,
        "company" TEXT,
        "status" TEXT NOT NULL DEFAULT 'pending',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS "criteria" (
        "id" SERIAL PRIMARY KEY,
        "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id") ON DELETE CASCADE,
        "name" TEXT NOT NULL,
        "description" TEXT,
        "weight" DECIMAL NOT NULL DEFAULT 1,
        "type" TEXT NOT NULL DEFAULT 'pass_fail',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS "documents" (
        "id" SERIAL PRIMARY KEY,
        "tender_id" INTEGER NOT NULL REFERENCES "tenders"("id") ON DELETE CASCADE,
        "bidder_id" INTEGER REFERENCES "bidders"("id") ON DELETE CASCADE,
        "name" TEXT NOT NULL,
        "file_url" TEXT NOT NULL,
        "file_type" TEXT,
        "ocr_status" TEXT DEFAULT 'pending',
        "ocr_text" TEXT,
        "ocr_confidence" DECIMAL,
        "ocr_method" TEXT,
        "doc_status" TEXT DEFAULT 'pending',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS "evaluations" (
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
      );

      CREATE TABLE IF NOT EXISTS "audit_logs" (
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
      );
    `);

    console.log("Migration completed successfully!");
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
