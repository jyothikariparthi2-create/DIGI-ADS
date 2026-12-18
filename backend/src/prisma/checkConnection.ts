import { prisma } from './client.js';

try {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
  console.info('Supabase PostgreSQL connection verified.');
} catch (error: unknown) {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  console.error(
    `Supabase PostgreSQL connection check failed (${errorType}). ` +
      'Check the local connection settings and network access; raw error details were not logged.',
  );
  process.exitCode = 1;
} finally {
  try {
    await prisma.$disconnect();
  } catch {
    console.error('The database client could not be cleanly disconnected.');
    process.exitCode = 1;
  }
}
