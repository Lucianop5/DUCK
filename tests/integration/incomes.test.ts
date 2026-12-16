import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/prisma";
import { getMonthAnalytics, getSummary } from "@/lib/services/analytics";
import { upsertBudget } from "@/lib/services/budgets";
import { createDefaultCategories } from "@/lib/services/categories";
import { createExpense } from "@/lib/services/expenses";
import {
  createIncome,
  deleteIncome,
  getIncome,
  listIncomes,
  sumIncomes,
  updateIncome,
} from "@/lib/services/incomes";
import { monthRange } from "@/lib/validators/common";

const enabled = process.env.RUN_INTEGRATION === "1";
const tag = `inc-${Date.now()}`;
const user = { timezone: "America/Santiago" };

describe.skipIf(!enabled)("ingresos extra", () => {
  let userA: { id: string };
  let userB: { id: string };
  let incomeA: { id: string };
  let incomeB: { id: string };
  let incomePreviousMonth: { id: string };
  let categoryA: { id: string };

  beforeAll(async () => {
    userA = await prisma.user.create({
      data: { name: "Ingresos A", email: `${tag}-a@example.com` },
    });
    userB = await prisma.user.create({
      data: { name: "Ingresos B", email: `${tag}-b@example.com` },
    });

    await createDefaultCategories(userA.id);
    await createDefaultCategories(userB.id);

    categoryA = await prisma.category.findFirstOrThrow({
      where: { userId: userA.id },
      orderBy: { name: "asc" },
      select: { id: true },
    });

    incomeA = await createIncome(userA.id, {
      amount: 80000,
      description: "Venta de televisor",
      date: "2026-10-20",
    });
    await createIncome(userA.id, {
      amount: 20000,
      date: "2026-10-05",
    });
    incomePreviousMonth = await createIncome(userA.id, {
      amount: 5000,
      date: "2026-09-30",
    });
    incomeB = await createIncome(userB.id, {
      amount: 99999,
      description: "Ingreso de B",
      date: "2026-10-15",
    });

    await createExpense(userA.id, {
      amount: 120000,
      description: "Gasto de A",
      date: "2026-10-10",
      categoryId: categoryA.id,
      paymentMethod: "CASH",
    });
    await upsertBudget(userA.id, {
      year: 2026,
      month: 10,
      categoryId: null,
      amount: 300000,
    });
  });

  afterAll(async () => {
    const userIds = [userA.id, userB.id];
    await prisma.income.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.expense.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.budget.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.category.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  });

  it("suma los ingresos extra del mes y deja fuera otros períodos", async () => {
    const summary = await sumIncomes(userA.id, monthRange(2026, 10));

    expect(summary).toEqual({ total: 100000, count: 2 });

    const { items } = await listIncomes(userA.id, {
      page: 1,
      perPage: 100,
      from: "2026-10-01",
      to: "2026-10-31",
    });
    expect(items.map((item) => item.id)).toEqual([incomeA.id, expect.any(String)]);
    expect(items.map((item) => item.id)).not.toContain(incomePreviousMonth.id);
  });

  it("aumenta el disponible sin cambiar el presupuesto inicial", async () => {
    const analytics = await getMonthAnalytics(userA.id, user, {
      year: 2026,
      month: 10,
    });

    expect(analytics.total).toBe(120000);
    expect(analytics.extraIncome).toBe(100000);
    expect(analytics.available).toBe(280000);
    expect(analytics.generalBudget).toMatchObject({
      amount: 300000,
      spent: 120000,
      remaining: 180000,
      percentage: 40,
    });
  });

  it("expone las mismas cifras en el resumen estable", async () => {
    const summary = await getSummary(userA.id, user, { year: 2026, month: 10 });

    expect(summary.totalSpent).toBe(120000);
    expect(summary.extraIncome).toBe(100000);
    expect(summary.available).toBe(280000);
    expect(summary.budget).toMatchObject({ amount: 300000, remaining: 180000 });
  });

  it("no convierte los ingresos en presupuesto cuando no hay uno definido", async () => {
    const analytics = await getMonthAnalytics(userB.id, user, {
      year: 2026,
      month: 10,
    });
    const summary = await getSummary(userB.id, user, { year: 2026, month: 10 });

    expect(analytics.extraIncome).toBe(99999);
    expect(analytics.generalBudget).toBeNull();
    expect(analytics.available).toBeNull();
    expect(summary.extraIncome).toBe(99999);
    expect(summary.budget).toBeNull();
    expect(summary.available).toBeNull();
  });

  it("no mezcla ingresos entre usuarios", async () => {
    await expect(getIncome(userA.id, incomeB.id)).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      updateIncome(userA.id, incomeB.id, { amount: 1 }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(deleteIncome(userA.id, incomeB.id)).rejects.toMatchObject({
      status: 404,
    });

    const { items } = await listIncomes(userA.id, { page: 1, perPage: 100 });
    expect(items.map((item) => item.id)).toContain(incomeA.id);
    expect(items.map((item) => item.id)).not.toContain(incomeB.id);
  });

  it("actualiza y elimina solo el ingreso propio", async () => {
    const updated = await updateIncome(userA.id, incomeA.id, {
      amount: 85000,
      description: "",
    });

    expect(Number(updated.amount)).toBe(85000);
    expect(updated.description).toBeNull();

    await deleteIncome(userA.id, incomeA.id);
    await expect(getIncome(userA.id, incomeA.id)).rejects.toMatchObject({
      status: 404,
    });
  });
});
