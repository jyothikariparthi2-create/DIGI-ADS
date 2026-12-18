import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../prisma/client.js';
import type { AdminIdentity } from '../types/auth.js';
import type { UpdateAdminProfileInput } from '../validators/auth.validator.js';

export class AdminEmailConflictError extends Error {}

const publicAdminSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  avatarUrl: true,
} as const;

export async function loginAdmin(
  email: string,
  password: string,
): Promise<{ accessToken: string; user: AdminIdentity } | null> {
  const admin = await prisma.adminUser.findUnique({
    where: { email },
    select: { ...publicAdminSelect, passwordHash: true },
  });

  if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
    return null;
  }

  const { passwordHash: _passwordHash, ...user } = admin;
  const accessToken = jwt.sign({}, env.JWT_ACCESS_TOKEN_SECRET, {
    subject: user.id,
    expiresIn: '8h',
  });

  return { accessToken, user };
}

export async function findAdminById(id: string): Promise<AdminIdentity | null> {
  return prisma.adminUser.findUnique({
    where: { id },
    select: publicAdminSelect,
  });
}

export async function updateAdminProfile(
  id: string,
  input: UpdateAdminProfileInput,
): Promise<AdminIdentity> {
  try {
    return await prisma.adminUser.update({
      where: { id },
      data: input,
      select: publicAdminSelect,
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new AdminEmailConflictError('An admin account with this email already exists.');
    }
    throw error;
  }
}

function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === code;
}
