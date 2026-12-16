import {
  assertSameOrigin,
  handle,
  noContent,
  ok,
  readJson,
} from "@/lib/api/http";
import { requireUser } from "@/lib/auth/session";
import {
  deleteIncome,
  getIncome,
  updateIncome,
} from "@/lib/services/incomes";
import { uuidSchema } from "@/lib/validators/common";
import { incomeUpdateSchema } from "@/lib/validators/income";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    return ok(await getIncome(user.id, uuidSchema.parse(id)));
  });
}

export async function PATCH(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    const input = incomeUpdateSchema.parse(await readJson(request));
    return ok(await updateIncome(user.id, uuidSchema.parse(id), input));
  });
}

export async function DELETE(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    await deleteIncome(user.id, uuidSchema.parse(id));
    return noContent();
  });
}
