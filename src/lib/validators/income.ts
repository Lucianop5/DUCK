import { z } from "zod";

import {
  amountSchema,
  isoDateSchema,
  paginationSchema,
} from "@/lib/validators/common";

export const incomeInputSchema = z.object({
  amount: amountSchema,
  description: z
    .string()
    .trim()
    .max(160, "La descripción admite hasta 160 caracteres")
    .optional(),
  date: isoDateSchema,
});

export const incomeUpdateSchema = incomeInputSchema
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Envia al menos un campo para actualizar",
  );

export const incomeQuerySchema = paginationSchema
  .extend({
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
  })
  .refine(
    (value) => !value.from || !value.to || value.from <= value.to,
    { message: "La fecha inicial no puede ser posterior a la final", path: ["from"] },
  );

export type IncomeInput = z.infer<typeof incomeInputSchema>;
export type IncomeUpdateInput = z.infer<typeof incomeUpdateSchema>;
export type IncomeQuery = z.infer<typeof incomeQuerySchema>;
