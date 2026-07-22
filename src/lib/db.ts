import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createClient() {
  const url = process.env.DATABASE_URL || "";
  if (!url || url.includes("YOUR_PROJECT") || url.includes("YOUR_PASSWORD")) {
    console.warn(
      "[DB] DATABASE_URL is not set to a real Supabase connection string. Update .env (see README).",
    );
  }
  return new PrismaClient({
    log:
      process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma || createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
