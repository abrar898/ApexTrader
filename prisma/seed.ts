import pkg from "@prisma/client";
const { PrismaClient } = pkg;
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = "admin@example.com"; // change as needed
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (existing) {
    console.log("Admin user already exists.");
    return;
  }

  const password = "AdminPass123!"; // change to a strong password
  const hashed = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      email: adminEmail,
      password: hashed,
      role: "ADMIN",
      verified: true,
      demoBalance: 1000000, // optional large balance for admin testing
    },
  });
  console.log(`Created admin user: ${adminEmail} with password ${password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
