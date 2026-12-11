// INT-06 Core banking giả lập: POST /core/v1/loans/{loanId}/activation và /cancellation (D-11)
import { one, pool } from "@/lib/db";
import { problem } from "@/lib/sandbox/http";

export async function POST(_req: Request, { params }: { params: Promise<{ loanId: string; action: string }> }) {
  const { loanId, action } = await params;
  const loan = await one<{ status: string }>(pool, "SELECT status FROM sandbox.core_loan WHERE loan_id = $1", [loanId]);
  if (!loan) return problem(404, "LOAN_NOT_FOUND", "Không có khoản vay");
  const target = action === "activation" ? "ACTIVE" : action === "cancellation" ? "CANCELLED" : null;
  if (!target) return problem(404, "NOT_FOUND", "Không có thao tác này");
  if (loan.status !== "PENDING_DISBURSEMENT" && loan.status !== target)
    return problem(422, "INVALID_LOAN_STATE", `Khoản vay đang ở trạng thái ${loan.status}`);
  await pool.query("UPDATE sandbox.core_loan SET status = $2 WHERE loan_id = $1", [loanId, target]);
  return Response.json({ loanId, status: target, ...(target === "ACTIVE" ? { firstDueDate: nextMonth() } : {}) });
}

function nextMonth() {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}
