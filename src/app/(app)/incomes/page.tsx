import Link from "next/link";
import { Plus } from "lucide-react";

import { EmptyTape, PageHeader, PaperPanel, PanelHeader } from "@/components/layout/page-header";
import { PeriodSwitcher } from "@/components/layout/period-switcher";
import { requireUser } from "@/lib/auth/session";
import { currentPeriod, formatCLP, formatDateShort, monthLabel, toIsoDate } from "@/lib/date";
import { listIncomes, sumIncomes } from "@/lib/services/incomes";
import { analyticsQuerySchema } from "@/lib/validators/analytics";
import { monthRange } from "@/lib/validators/common";

export const metadata = { title: "Ingresos extra" };

export default async function IncomesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = analyticsQuerySchema.parse(await searchParams);
  const now = currentPeriod(user.timezone);
  const period = { year: query.year ?? now.year, month: query.month ?? now.month };
  const range = monthRange(period.year, period.month);
  const [data, summary] = await Promise.all([
    listIncomes(user.id, {
      page: 1,
      perPage: 100,
      from: toIsoDate(range.from),
      to: toIsoDate(range.to),
    }),
    sumIncomes(user.id, range),
  ]);

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="INGRESOS EXTRA"
        title="Lo que entró aparte."
        description="Ventas u otros ingresos que aumentan tu disponible sin cambiar el presupuesto inicial."
        actions={
          <>
            <PeriodSwitcher pathname="/incomes" {...period} />
            <Link
              href="/incomes/new"
              className="inline-flex min-h-10 items-center gap-2 rounded bg-stamp px-4 text-sm text-tape"
            >
              <Plus aria-hidden="true" className="size-4" />
              Anotar ingreso
            </Link>
          </>
        }
      />

      <PaperPanel className="tape-holes px-6 py-7 sm:px-9">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-ink/60 pb-3">
          <h2 className="text-xl font-bold first-letter:uppercase">{monthLabel(period.year, period.month)}</h2>
          <span className="print-label">
            {summary.count === 1 ? "1 ingreso extra" : `${summary.count} ingresos extra`}
          </span>
        </div>
        <dl className="grid gap-6 py-7 sm:grid-cols-2">
          <div>
            <dt className="print-label text-ink/70">Total de ingresos extra</dt>
            <dd className="print-number mt-2 text-4xl text-machine">{formatCLP(summary.total)}</dd>
          </div>
          <div>
            <dt className="print-label text-ink/70">Cómo se usa</dt>
            <dd className="mt-2 max-w-[46ch] text-sm leading-[1.6] text-ink/80">
              Suma al disponible del mes, junto al presupuesto inicial y los gastos.
              No modifica los límites de tus categorías.
            </dd>
          </div>
        </dl>
        <p className="double-rule pt-4 text-sm text-ink/75">
          Disponible = presupuesto inicial + ingresos extra − gastado.
        </p>
      </PaperPanel>

      {data.items.length === 0 ? (
        <EmptyTape
          title="Sin ingresos extra este mes."
          copy="Si vendiste algo o recibiste dinero fuera de tu presupuesto, anótalo aquí para verlo sumado al disponible."
          action={
            <Link
              href="/incomes/new"
              className="inline-flex items-center gap-2 rounded bg-stamp px-5 py-3 text-tape"
            >
              <Plus aria-hidden="true" className="size-4" />
              Anotar un ingreso
            </Link>
          }
        />
      ) : (
        <PaperPanel className="p-5 sm:p-7">
          <PanelHeader kicker="DETALLE" title="Ingresos del mes" />
          <ul className="mt-3 divide-y divide-dotted divide-ink/30">
            {data.items.map((income) => (
              <li key={income.id} className="flex flex-wrap items-center gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {income.description ?? "Ingreso extra"}
                  </p>
                  <p className="mt-1 text-xs text-ink/70">{formatDateShort(income.date)}</p>
                </div>
                <span className="print-number whitespace-nowrap text-sm">
                  {formatCLP(Number(income.amount))}
                </span>
                <Link
                  href={`/incomes/${income.id}/edit`}
                  className="link-print text-sm"
                  aria-label={`Editar ${income.description ?? "ingreso extra"}`}
                >
                  Editar
                </Link>
              </li>
            ))}
          </ul>
        </PaperPanel>
      )}
    </div>
  );
}
