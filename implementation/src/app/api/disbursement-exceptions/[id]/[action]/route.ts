// POST /api/disbursement-exceptions/{id}/{action}: Vận hành xử lý một khoản lỗi (US-23)
import { UserError } from "@/lib/lendflow/common";
import { handle, staffFrom } from "@/lib/lendflow/http";
import * as ops from "@/lib/lendflow/operations";

export async function POST(req: Request, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  const b = await req.json().catch(() => ({}));
  return handle(async () => {
    const staff = await staffFrom(req, "OPERATIONS");
    switch (action) {
      case "retry-loan": return ops.retryLoan(id, staff);
      case "resend": return ops.resendPayout(id, staff, String(b.bankCode ?? ""), String(b.accountNumber ?? ""));
      case "cancel": return ops.cancel(id, staff);
      default: throw new UserError("Thao tác không hợp lệ");
    }
  });
}
