import { prisma } from './client.js';

type PublicTable = { table_name: string };

try {
  const tables = await prisma.$queryRaw<PublicTable[]>`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `;

  console.info('Existing public tables:', tables.map(({ table_name }) => table_name));
} catch (error: unknown) {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  console.error(
    `Read-only table inspection failed (${errorType}); raw error details were not logged.`,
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
