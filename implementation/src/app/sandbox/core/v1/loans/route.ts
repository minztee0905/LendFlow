// INT-06 Core banking giả lập: POST /core/v1/loans, có Idempotency-Key là mã hợp đồng.
import { one, pool } from "@/lib/db";
import { monthlyInstallment } from "@/lib/decision/finance";
import { canonical, problem, rid, switchValue } from "@/lib/sandbox/http";
import { personaByIdNumber } from "@/lib/sandbox/personas";

interface CoreLoan { loan_id: string; request: unknown; status: string; installment: number }

export async function POST(req: Request) {
  const key = req.headers.get("idempotency-key");
  const b = await req.json().catch(() => null);
  if (!key || !b?.contractId) return problem(400, "INVALID_REQUEST", "Thiếu Idempotency-Key hoặc contractId");
  if ((await switchValue("core-loan")) === "UNAVAILABLE") return problem(503, "CORE_UNAVAILABLE", "Core banking không phản hồi", true);

  const existing = await one<CoreLoan>(pool, "SELECT * FROM sandbox.core_loan WHERE idempotency_key = $1", [key]);
  if (existing) {
    if (canonical(existing.request) !== canonical(b)) return problem(409, "IDEMPOTENCY_CONFLICT", "Cùng khóa nhưng khác nội dung");
    return Response.json({ loanId: existing.loan_id, status: existing.status, installmentAmount: existing.installment }, { status: 201 });
  }
  const lumen = personaByIdNumber(b.customer?.idNumber)?.lumen.outstandingBalance ?? 0;
  if (lumen + b.principal > 100_000_000) return problem(422, "EXPOSURE_LIMIT_EXCEEDED", "Tổng dư nợ vượt 100 triệu (BR-DB-03)");

  const installment = monthlyInstallment(b.principal, b.annualRate, b.termMonths);
  const loanId = rid("LN").toUpperCase();
  await pool.query(
    "INSERT INTO sandbox.core_loan (loan_id, idempotency_key, request, status, installment) VALUES ($1,$2,$3,'PENDING_DISBURSEMENT',$4)",
    [loanId, key, b, installment],
  );
  return Response.json({ loanId, status: "PENDING_DISBURSEMENT", installmentAmount: installment }, { status: 201 });
}
