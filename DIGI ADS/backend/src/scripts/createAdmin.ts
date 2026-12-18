import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../prisma/client.js';

const adminInputSchema = z.object({
  email: z.string().email().transform((email) => email.trim().toLowerCase()),
  password: z.string().min(12),
  name: z.string().trim().min(1).default('Admin'),
});

async function createAdmin(): Promise<void> {
  const parsed = adminInputSchema.safeParse({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_INITIAL_PASSWORD,
    name: process.env.ADMIN_NAME || 'Admin',
  });

  if (!parsed.success) {
    const invalidFields = parsed.error.issues.map(({ path }) => path.join('.'));
    console.error(
      `Invalid admin provisioning settings. Check these environment variables: ${invalidFields.join(', ')}.`,
    );
    process.exitCode = 1;
    return;
  }

  try {
    const existing = await prisma.adminUser.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });

    if (existing) {
      console.error('An admin account with this email already exists; no changes were made.');
      process.exitCode = 1;
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await prisma.adminUser.create({
      data: {
        email: parsed.data.email,
        name: parsed.data.name,
        passwordHash,
        role: 'super_admin',
      },
    });

    console.info(`Created super_admin account for ${parsed.data.email}.`);
  } catch (error: unknown) {
    const errorType = error instanceof Error ? error.name : 'UnknownError';
    console.error(
      `Admin provisioning failed (${errorType}); raw error details were not logged.`,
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
}

await createAdmin();
