import { PrismaClient } from "@/generated/prisma/client";

import { PrismaLibSql } from "@prisma/adapter-libsql";

// Hardcoded Turso connection — bypasses all Next.js / Turbopack env variable issues
const DB_URL =
  "libsql://crypto-levi90.aws-ap-south-1.turso.io";
const DB_TOKEN =
  "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJleHAiOjE3ODU0NTMzMjAsImlhdCI6MTc4MDI2OTMyMCwiaWQiOiIwMTllODA0Ny03NTAxLTdlNjEtYWQxOS02NDVlYTIxYWI4OTYiLCJyaWQiOiJmMzc0NjAwNS03NWMzLTQ0YTEtYTg2Zi00ZGY2MjdhMTc1YTIifQ.E7FRYpWXUUHrD273Do3XC_ALrATxmcOOTh0Vk3smhZG-wZRnxQrXu1MrUEvxwpkWX8R1KzVkKxdefgZao93HAA";

function makePrismaClient(): PrismaClient {
  console.log("[db] Initialising PrismaClient →", DB_URL);
  const adapter = new PrismaLibSql({ url: DB_URL, authToken: DB_TOKEN });
  return new PrismaClient({ adapter } as any);
}

// Use a module-safe global key so the singleton survives HMR restarts
// but is always initialised with the correct hardcoded credentials.
const g = global as typeof globalThis & { __apexPrisma__?: PrismaClient };
if (!g.__apexPrisma__) {
  g.__apexPrisma__ = makePrismaClient();
}

export const db: PrismaClient = g.__apexPrisma__;
