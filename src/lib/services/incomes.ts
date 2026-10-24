import type { Prisma } from "@/generated/prisma/client";

import { ApiError } from "@/lib/api/http";
import { prisma } from "@/lib/prisma";
import {
  toDatabaseDate,
  type monthRange,
} from "@/lib/validators/common";
import type {
  IncomeInput,
  IncomeQuery,
  IncomeUpdateInput,
} from "@/lib/validators/income";

const INCOME_NOT_FOUND = "El ingreso no existe.";

/** La descripción es opcional: se guarda como NULL cuando queda vacía. */
function normalizeDescription(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function listIncomes(userId: string, query: IncomeQuery) {
  const where: Prisma.IncomeWhereInput = { userId };

  if (query.from || query.to) {
    where.date = {
      ...(query.from ? { gte: toDatabaseDate(query.from) } : {}),
      ...(query.to ? { lte: toDatabaseDate(query.to) } : {}),
    };
  }

  const skip = (query.page - 1) * query.perPage;

  const [items, total] = await prisma.$transaction([
    prisma.income.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip,
      take: query.perPage,
    }),
    prisma.income.count({ where }),
  ]);

  return {
    items,
    meta: {
      page: query.page,
      perPage: query.perPage,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.perPage)),
    },
  };
}

export async function getIncome(userId: string, id: string) {
  const income = await prisma.income.findFirst({ where: { id, userId } });

  if (!income) {
    throw new ApiError(404, "INCOME_NOT_FOUND", INCOME_NOT_FOUND);
  }

  return income;
}

export async function createIncome(userId: string, input: IncomeInput) {
  return prisma.income.create({
    data: {
      userId,
      amount: input.amount,
      description: normalizeDescription(input.description),
      date: toDatabaseDate(input.date),
    },
  });
}

export async function updateIncome(
  userId: string,
  id: string,
  input: IncomeUpdateInput,
) {
  await getIncome(userId, id);

  const data: Prisma.IncomeUncheckedUpdateManyInput = {};
  if (input.amount !== undefined) data.amount = input.amount;
  if (input.description !== undefined) {
    data.description = normalizeDescription(input.description);
  }
  if (input.date !== undefined) data.date = toDatabaseDate(input.date);

  await prisma.income.updateMany({ where: { id, userId }, data });

  return getIncome(userId, id);
}

export async function deleteIncome(userId: string, id: string) {
  const result = await prisma.income.deleteMany({ where: { id, userId } });

  if (result.count === 0) {
    throw new ApiError(404, "INCOME_NOT_FOUND", INCOME_NOT_FOUND);
  }
}

/** Suma de ingresos extra del usuario en un rango de fechas. */
export async function sumIncomes(
  userId: string,
  range: ReturnType<typeof monthRange>,
) {
  const result = await prisma.income.aggregate({
    where: { userId, date: { gte: range.from, lte: range.to } },
    _sum: { amount: true },
    _count: true,
  });

  return {
    total: Number(result._sum.amount ?? 0),
    count: result._count,
  };
}
