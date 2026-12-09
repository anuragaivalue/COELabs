import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

// Recreate cached dev client automatically if an older global instance lacks newer models/fields
const cached = globalForPrisma.prisma;
const isCachedStale =
  cached &&
  (!cached.role || !cached.rolePageAccess || !cached.userlist?.fields?.roleId);

if (isCachedStale) {
  try {
    cached.$disconnect?.();
  } catch {}
}

/**
 * Global singleton PrismaClient instance to avoid exhausting connection pools
 * in Next.js development hot-reloading.
 */
export const prisma = !isCachedStale && cached ? cached : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
