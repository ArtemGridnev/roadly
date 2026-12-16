import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { seedDemo } from './seed-demo';

export const handler = async () => {
  const slug = process.env.SEED_WORKSPACE_SLUG;
  if (!slug) throw new Error('Set SEED_WORKSPACE_SLUG');

  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 30_000,
    }),
  });

  try {
    const result = await seedDemo(prisma, slug);
    console.log(JSON.stringify(result));
    return result;
  } finally {
    await prisma.$disconnect();
  }
};
