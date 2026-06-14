/**
 * Seed script — creates the admin user.
 * Run with:  node prisma/seed.mjs
 *
 * Replicates the same DB connection used by the app (PrismaLibSql adapter).
 */
import { createRequire } from "module";
import bcrypt from "bcryptjs";
import { fileURLToPath } from "url";
import path from "path";

// ------------------------------------------------------------------
// 1. Load the generated Prisma client (CommonJS module) via require()
// ------------------------------------------------------------------
const require = createRequire(import.meta.url);
const { PrismaClient } = require("../src/generated/prisma/index.js");

// ------------------------------------------------------------------
// 2. Load the libsql adapter — same as src/lib/db.ts
// ------------------------------------------------------------------
const { PrismaLibSql } = require("@prisma/adapter-libsql");
const { createClient } = require("@libsql/client");

// ------------------------------------------------------------------
// 3. Build the client exactly as the app does
// ------------------------------------------------------------------
const DATABASE_URL = process.env.DATABASE_URL || "file:./dev.db";
const DATABASE_AUTH_TOKEN = process.env.DATABASE_AUTH_TOKEN;
const client = createClient({ url: DATABASE_URL, authToken: DATABASE_AUTH_TOKEN });
const adapter = new PrismaLibSql(client);
const prisma = new PrismaClient({ adapter });

// ------------------------------------------------------------------
// 4. Seed logic
// ------------------------------------------------------------------
async function main() {
  const adminEmail = "admin@example.com";
  const plainPassword = "AdminPass123!";

  // Check if admin already exists
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (existing) {
    console.log("✅ Admin user already exists — updating password to ensure it is correct.");
    const hashed = await bcrypt.hash(plainPassword, 10);
    await prisma.user.update({
      where: { email: adminEmail },
      data: { password: hashed, role: "ADMIN", verified: true },
    });
    console.log("✅ Password reset to AdminPass123!");
    return;
  }

  // Create new admin user
  const hashed = await bcrypt.hash(plainPassword, 10);
  await prisma.user.create({
    data: {
      email: adminEmail,
      password: hashed,
      role: "ADMIN",
      verified: true,
      demoBalance: 1000000,
    },
  });

  console.log(`✅ Created admin user: ${adminEmail}`);
  console.log(`   Password: ${plainPassword}`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
