import { PrismaClient } from '@prisma/client';

// Shared Prisma client instance — import this in all services.
const prisma = new PrismaClient();

export default prisma;
