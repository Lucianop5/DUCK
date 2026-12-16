"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { incomeInputSchema } from "@/lib/validators/income";

type InitialIncome = {
  id: string;
  amount: number;
  description: string;
  date: string;
};

export function IncomeForm({
  today,
  initial,
}: {
  today: string;
  initial?: InitialIncome;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const input = incomeInputSchema.safeParse({
      ...Object.fromEntries(fields),
      amount: Number(fields.get("amount")),
    });
    if (!input.success) {
      setError(input.error.issues.map((issue) => issue.message).join(". "));
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        initial ? `/api/v1/incomes/${initial.id}` : "/api/v1/incomes",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input.data),
        },
      );
      if (!response.ok) {
        const body = await response.json();
        setError(body.error?.message ?? "No pudimos guardar el ingreso.");
        return;
      }
      router.push("/incomes");
      router.refresh();
    } catch {
      setError("No pudimos conectar. Tus datos siguen aquí; intenta de nuevo.");
    } finally {
      setPending(false);
    }
  }

  const fieldClass =
    "mt-2 block min-h-11 w-full rounded border border-ink/40 bg-field px-3 py-2 text-base text-ink focus-visible:outline-2 focus-visible:outline-stamp";

  return (
    <form onSubmit={submit} className="paper-sheet mx-auto max-w-2xl space-y-6 p-6 sm:p-9">
      <label className="block text-sm font-semibold">
        Monto en CLP
        <input
          name="amount"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          required
          defaultValue={initial?.amount}
          className={fieldClass}
          placeholder="Ej. 80000"
        />
      </label>
      <label className="block text-sm font-semibold">
        Descripción <span className="font-normal text-ink/60">(opcional)</span>
        <input
          name="description"
          maxLength={160}
          defaultValue={initial?.description}
          className={fieldClass}
          placeholder="Ej. Venta de televisor"
        />
      </label>
      <label className="block text-sm font-semibold">
        Fecha
        <input
          name="date"
          type="date"
          required
          defaultValue={initial?.date ?? today}
          className={fieldClass}
        />
      </label>
      <p className="border-t border-dotted border-ink/30 pt-4 text-xs leading-[1.6] text-ink/70">
        Este monto aumenta el disponible del mes. Tu presupuesto inicial no cambia.
      </p>
      {error && <p role="alert" className="text-sm text-stamp">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="focus-ring min-h-12 w-full rounded bg-stamp px-5 py-3 text-tape disabled:opacity-50"
      >
        {pending ? "Guardando…" : initial ? "Guardar cambios" : "Anotar ingreso"}
      </button>
    </form>
  );
}
