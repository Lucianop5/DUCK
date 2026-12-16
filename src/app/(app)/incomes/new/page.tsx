import { IncomeForm } from "@/components/incomes/income-form";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth/session";
import { todayInTimeZone } from "@/lib/date";

export const metadata = { title: "Anotar ingreso extra" };

export default async function NewIncomePage() {
  const user = await requireUser();

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="INGRESO EXTRA"
        title="Anota un ingreso."
        description="Un monto que entró aparte, como una venta. Suma al disponible; el presupuesto sigue igual."
      />
      <IncomeForm today={todayInTimeZone(user.timezone)} />
    </div>
  );
}
