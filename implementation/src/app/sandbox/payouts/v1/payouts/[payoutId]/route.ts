// INT-07 Cổng giải ngân giả lập: GET /payouts/v1/payouts/{payoutId}
import { one, pool } from "@/lib/db";
import { problem } from "@/lib/sandbox/http";

interface Payout { payout_id: string; status: string; failure_code: string | null; retryable: boolean | null; bank_reference: string | null; amount: number }

export async function GET(_req: Request, { params }: { params: Promise<{ payoutId: string }> }) {
  const p = await one<Payout>(pool, "SELECT * FROM sandbox.payout WHERE payout_id = $1", [(await params).payoutId]);
  if (!p) return problem(404, "PAYOUT_NOT_FOUND", "Không có lệnh chi");
  return Response.json({
    payoutId: p.payout_id,
    status: p.status,
    amount: p.amount,
    failureCode: p.failure_code,
    retryable: p.retryable,
    bankReference: p.bank_reference,
  });
}
