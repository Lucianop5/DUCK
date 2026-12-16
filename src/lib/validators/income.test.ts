import { describe, expect, it } from "vitest";

import {
  incomeInputSchema,
  incomeQuerySchema,
  incomeUpdateSchema,
} from "@/lib/validators/income";

describe("incomeInputSchema", () => {
  it("acepta un ingreso con descripción", () => {
    const result = incomeInputSchema.parse({
      amount: 80000,
      description: "Venta de televisor",
      date: "2026-10-20",
    });

    expect(result.amount).toBe(80000);
    expect(result.description).toBe("Venta de televisor");
  });

  it("permite omitir la descripción", () => {
    const result = incomeInputSchema.parse({ amount: 15000, date: "2026-10-01" });

    expect(result.description).toBeUndefined();
  });

  it("recorta espacios de la descripción", () => {
    const result = incomeInputSchema.parse({
      amount: 15000,
      description: "  Venta de bicicleta  ",
      date: "2026-10-01",
    });

    expect(result.description).toBe("Venta de bicicleta");
  });

  it("rechaza montos no positivos", () => {
    expect(
      incomeInputSchema.safeParse({ amount: 0, date: "2026-10-01" }).success,
    ).toBe(false);
  });

  it("rechaza más de dos decimales", () => {
    expect(
      incomeInputSchema.safeParse({ amount: 10.999, date: "2026-10-01" }).success,
    ).toBe(false);
  });

  it("rechaza fechas inexistentes", () => {
    expect(
      incomeInputSchema.safeParse({ amount: 1000, date: "2026-02-30" }).success,
    ).toBe(false);
  });

  it("limita la descripción a 160 caracteres", () => {
    expect(
      incomeInputSchema.safeParse({
        amount: 1000,
        description: "x".repeat(161),
        date: "2026-10-01",
      }).success,
    ).toBe(false);
  });
});

describe("incomeUpdateSchema", () => {
  it("acepta un cambio parcial", () => {
    const result = incomeUpdateSchema.parse({ amount: 90000 });

    expect(result.amount).toBe(90000);
  });

  it("rechaza un cuerpo vacío", () => {
    expect(incomeUpdateSchema.safeParse({}).success).toBe(false);
  });
});

describe("incomeQuerySchema", () => {
  it("convierte la paginación desde la URL", () => {
    const result = incomeQuerySchema.parse({ page: "2", perPage: "50" });

    expect(result.page).toBe(2);
    expect(result.perPage).toBe(50);
  });

  it("rechaza un rango de fechas invertido", () => {
    expect(
      incomeQuerySchema.safeParse({ from: "2026-10-31", to: "2026-10-01" }).success,
    ).toBe(false);
  });
});
