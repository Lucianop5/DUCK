import { assertSameOrigin, created, handle, ok, readJson } from "@/lib/api/http";
import { requireUser } from "@/lib/auth/session";
import { createIncome, listIncomes } from "@/lib/services/incomes";
import { incomeInputSchema, incomeQuerySchema } from "@/lib/validators/income";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const url = new URL(request.url);
    const query = incomeQuerySchema.parse(Object.fromEntries(url.searchParams));
    return ok(await listIncomes(user.id, query));
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = incomeInputSchema.parse(await readJson(request));
    return created(await createIncome(user.id, input));
  });
}
