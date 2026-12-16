import { notFound } from "next/navigation";

import { DeleteIncome } from "@/components/incomes/delete-income";
import { IncomeForm } from "@/components/incomes/income-form";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/lib/api/http";
import { requireUser } from "@/lib/auth/session";
import { toIsoDate, todayInTimeZone } from "@/lib/date";
import { getIncome } from "@/lib/services/incomes";

export const metadata = { title: "Editar ingreso extra" };

export default async function EditIncomePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const income = await getIncome(user.id, id).catch((error) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });

  return (
    <div className="space-y-7">
      <PageHeader kicker="INGRESO EXTRA" title="Corrige este ingreso." />
      <IncomeForm
        today={todayInTimeZone(user.timezone)}
        initial={{
          id: income.id,
          amount: Number(income.amount),
          description: income.description ?? "",
          date: toIsoDate(income.date),
        }}
      />
      <DeleteIncome id={income.id} />
    </div>
  );
}
