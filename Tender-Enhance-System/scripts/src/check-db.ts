import { config } from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { db, usersTable, tendersTable, biddersTable, criteriaTable } from "@workspace/db";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

config({ path: path.resolve(__dirname, "../..", ".env") });

async function checkDb() {
  console.log("📊 Checking Database Contents...\n");

  const users = await db.select().from(usersTable);
  console.log(`👥 Users (${users.length}):`);
  users.forEach(u => console.log(`   - ${u.name} (${u.email} | role: ${u.role})`));

  const tenders = await db.select().from(tendersTable);
  console.log(`\n📋 Tenders (${tenders.length}):`);
  tenders.forEach(t => console.log(`   - ID ${t.id}: ${t.title} (status: ${t.status})`));

  const criteria = await db.select().from(criteriaTable);
  console.log(`\n📏 Criteria (${criteria.length}):`);
  criteria.forEach(c => console.log(`   - Tender ${c.tenderId}: ${c.name} (type: ${c.type})`));

  const bidders = await db.select().from(biddersTable);
  console.log(`\n🏢 Bidders (${bidders.length}):`);
  bidders.forEach(b => console.log(`   - ID ${b.id}: ${b.name} (tender: ${b.tenderId}, status: ${b.status})`));

  console.log("\n✅ Check complete!");
  process.exit(0);
}

checkDb().catch((err) => {
  console.error("❌ Error checking DB:", err);
  process.exit(1);
});
