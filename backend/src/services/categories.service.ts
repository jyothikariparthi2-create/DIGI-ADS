import { prisma } from '../prisma/client.js';
import type { CategoryNameInput } from '../validators/categories.validator.js';

const defaultCategoryNames = [
  'Software Development',
  'IT Support',
  'Data Analytics',
  'Artificial Intelligence',
  'Digital Marketing',
  'Human Resources',
  'Finance',
  'Customer Support',
  'Engineering',
  'Business Development',
];

export class CategoryConflictError extends Error {}
export class CategoryInUseError extends Error {}
export class CategoryNotFoundError extends Error {}

export async function listCategories() {
  let categories = await prisma.jobCategory.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  });

  if (categories.length === 0) {
    // Preserve the category choices already defined by the frontend on a fresh database.
    await prisma.jobCategory.createMany({
      data: defaultCategoryNames.map((name) => ({ name })),
      skipDuplicates: true,
    });
    categories = await prisma.jobCategory.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    });
  }

  return categories;
}

export async function createCategory(input: CategoryNameInput) {
  const existing = await prisma.jobCategory.findFirst({
    where: { name: { equals: input.name, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existing) throw new CategoryConflictError('A category with this name already exists.');

  try {
    return await prisma.jobCategory.create({
      data: { name: input.name },
      select: { id: true, name: true },
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new CategoryConflictError('A category with this name already exists.');
    }
    throw error;
  }
}

export async function updateCategory(id: string, input: CategoryNameInput) {
  const category = await prisma.jobCategory.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!category) throw new CategoryNotFoundError('Category not found.');

  const duplicate = await prisma.jobCategory.findFirst({
    where: {
      id: { not: id },
      name: { equals: input.name, mode: 'insensitive' },
    },
    select: { id: true },
  });
  if (duplicate) throw new CategoryConflictError('A category with this name already exists.');

  try {
    return await prisma.jobCategory.update({
      where: { id },
      data: { name: input.name },
      select: { id: true, name: true },
    });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2002')) {
      throw new CategoryConflictError('A category with this name already exists.');
    }
    throw error;
  }
}

export async function deleteCategory(id: string): Promise<void> {
  const category = await prisma.jobCategory.findUnique({
    where: { id },
    select: {
      id: true,
      _count: { select: { jobs: true, internships: true, walkIns: true, campaigns: true } },
    },
  });
  if (!category) throw new CategoryNotFoundError('Category not found.');

  const references = Object.values(category._count).reduce((total, count) => total + count, 0);
  if (references > 0) {
    throw new CategoryInUseError('This category is used by existing listings and cannot be deleted.');
  }

  try {
    await prisma.jobCategory.delete({ where: { id } });
  } catch (error: unknown) {
    if (isPrismaCode(error, 'P2003')) {
      throw new CategoryInUseError('This category is used by existing listings and cannot be deleted.');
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
