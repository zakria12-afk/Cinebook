import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createClient() {
  const url = process.env.DATABASE_URL?.trim() || "";
  if (!url || url.includes("YOUR_PROJECT") || url.includes("YOUR_PASSWORD")) {
    console.warn(
      "[DB] DATABASE_URL is not set to a real Supabase connection string. Add it in Vercel → Settings → Environment Variables.",
    );
  }
  // Strip accidental quotes pasted into Vercel env UI
  const cleaned = url.replace(/^["']|["']$/g, "");
  return new PrismaClient({
    datasources: cleaned
      ? { db: { url: cleaned } }
      : undefined,
    log:
      process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma || createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
