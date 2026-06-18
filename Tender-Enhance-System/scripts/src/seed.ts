import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { db, usersTable, tendersTable, biddersTable, criteriaTable } from "@workspace/db";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the project root (2 levels up from scripts/src)
config({ path: path.resolve(__dirname, "../..", ".env") });

async function seed() {
  console.log("Starting seed...");

  // Create admin user
  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const [admin] = await db.insert(usersTable).values({
    name: "Admin User",
    email: "admin@example.com",
    passwordHash: adminPasswordHash,
    role: "admin",
    status: "active",
  }).onConflictDoNothing().returning();

  if (admin) {
    console.log("✅ Admin user created: admin@example.com / admin123");
  } else {
    console.log("ℹ️ Admin user already exists");
  }

  // Create a test viewer user
  const viewerPasswordHash = await bcrypt.hash("viewer123", 10);
  const [viewer] = await db.insert(usersTable).values({
    name: "Test Viewer",
    email: "viewer@example.com",
    passwordHash: viewerPasswordHash,
    role: "viewer",
    status: "active",
  }).onConflictDoNothing().returning();

  if (viewer) {
    console.log("✅ Viewer user created: viewer@example.com / viewer123");
  } else {
    console.log("ℹ️ Viewer user already exists");
  }

  // Create a test evaluator user
  const evaluatorPasswordHash = await bcrypt.hash("evaluator123", 10);
  const [evaluator] = await db.insert(usersTable).values({
    name: "Test Evaluator",
    email: "evaluator@example.com",
    passwordHash: evaluatorPasswordHash,
    role: "evaluator",
    status: "active",
  }).onConflictDoNothing().returning();

  if (evaluator) {
    console.log("✅ Evaluator user created: evaluator@example.com / evaluator123");
  } else {
    console.log("ℹ️ Evaluator user already exists");
  }

  // Create sample tender 1
  const [tender1] = await db.insert(tendersTable).values({
    title: "Office Supply Procurement 2026",
    description: "Purchase of stationery, printer cartridges, and office furniture for all government offices in the state.",
    status: "open",
  }).onConflictDoNothing().returning();

  if (tender1) {
    console.log("✅ Tender created: Office Supply Procurement 2026");
    
    // Add criteria to tender 1
    await db.insert(criteriaTable).values([
      { tenderId: tender1.id, name: "Price Competitiveness", description: "Total cost must be within budget", weight: 40, type: "financial" },
      { tenderId: tender1.id, name: "Quality of Products", description: "Products must meet ISI standards", weight: 30, type: "eligibility" },
      { tenderId: tender1.id, name: "Delivery Time", description: "Ability to deliver within 7 days", weight: 20, type: "eligibility" },
      { tenderId: tender1.id, name: "After-Sales Support", description: "Warranty and customer service", weight: 10, type: "experience" },
    ]).onConflictDoNothing();
    console.log("  ✅ Evaluation criteria added to tender");

    // Add bidders to tender 1
    await db.insert(biddersTable).values([
      { tenderId: tender1.id, name: "A to Z Stationers Pvt. Ltd.", email: "contact@atozstationers.com", status: "pending" },
      { tenderId: tender1.id, name: "Office Mart India", email: "sales@officemart.in", status: "pending" },
      { tenderId: tender1.id, name: "National Supplies Co.", email: "info@nationalsupplies.com", status: "pending" },
    ]).onConflictDoNothing();
    console.log("  ✅ 3 bidders added to tender");
  } else {
    console.log("ℹ️ Tender already exists");
  }

  // Create sample tender 2
  const [tender2] = await db.insert(tendersTable).values({
    title: "IT Infrastructure Upgrade",
    description: "Supply and installation of new computers, servers, and networking equipment for the state data center.",
    status: "open",
  }).onConflictDoNothing().returning();

  if (tender2) {
    console.log("✅ Tender created: IT Infrastructure Upgrade");
    
    // Add criteria to tender 2
    await db.insert(criteriaTable).values([
      { tenderId: tender2.id, name: "Technical Specification Compliance", description: "Must meet all required specs", weight: 35, type: "eligibility" },
      { tenderId: tender2.id, name: "Price", description: "Total cost of ownership", weight: 30, type: "financial" },
      { tenderId: tender2.id, name: "Warranty Period", description: "Minimum 3 years warranty", weight: 20, type: "experience" },
      { tenderId: tender2.id, name: "Implementation Timeline", description: "Complete installation within 30 days", weight: 15, type: "eligibility" },
    ]).onConflictDoNothing();
    console.log("  ✅ Evaluation criteria added to tender");

    // Add bidders to tender 2
    await db.insert(biddersTable).values([
      { tenderId: tender2.id, name: "Tech Solutions India", email: "bids@techsolutions.in", status: "pending" },
      { tenderId: tender2.id, name: "CompuServe Systems", email: "tender@compuserve.com", status: "pending" },
      { tenderId: tender2.id, name: "Global IT Enterprises", email: "procurement@globalit.com", status: "pending" },
    ]).onConflictDoNothing();
    console.log("  ✅ 3 bidders added to tender");
  } else {
    console.log("ℹ️ Tender already exists");
  }

  console.log("\n✅ Seed complete!");
  console.log("\n📋 Sample Data Summary:");
  console.log("   • 2 sample tenders created");
  console.log("   • 8 evaluation criteria created");
  console.log("   • 6 bidders added to tenders");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Error seeding database:", err);
  process.exit(1);
});
