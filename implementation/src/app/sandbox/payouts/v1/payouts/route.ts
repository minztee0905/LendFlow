// INT-07 Cổng giải ngân giả lập: POST /payouts/v1/payouts, trả 202 rồi báo kết quả qua webhook.
import { after } from "next/server";
import { one, pool } from "@/lib/db";
import { canonical, problem, rid, sign, sleep, switchValue } from "@/lib/sandbox/http";

const TRANSIENT = ["BENEFICIARY_BANK_UNAVAILABLE", "NETWORK_ERROR"];
const lendflowUrl = () => process.env.LENDFLOW_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;

export async function POST(req: Request) {
  const key = req.headers.get("idempotency-key");
  const b = await req.json().catch(() => null);
  if (!b?.payoutId || key !== b.payoutId) return problem(400, "INVALID_REQUEST", "payoutId phải trùng Idempotency-Key");
  const existing = await one<{ payout_id: string; status: string; request: unknown }>(
    pool, "SELECT payout_id, status, jsonb_build_object('loanId', loan_id, 'amount', amount, 'beneficiary', beneficiary) AS request FROM sandbox.payout WHERE payout_id = $1", [b.payoutId]);
  if (existing) {
    const same = canonical(existing.request) === canonical({ loanId: b.loanId, amount: b.amount, beneficiary: b.beneficiary });
    if (!same) return problem(409, "IDEMPOTENCY_CONFLICT", "Cùng khóa nhưng khác nội dung");
    return Response.json({ payoutId: b.payoutId, status: existing.status }, { status: 202 });
  }
  await pool.query(
    "INSERT INTO sandbox.payout (payout_id, loan_id, amount, beneficiary, status) VALUES ($1,$2,$3,$4,'PROCESSING')",
    [b.payoutId, b.loanId, b.amount, b.beneficiary],
  );
  const mode = await switchValue("payout");
  const webhook = await switchValue("payout-webhook");
  // TIMEOUT: lệnh vẫn chạy thành công nhưng LendFlow không nhận được phản hồi (D-08).
  const failure = mode === "TIMEOUT" ? null : mode;
  after(async () => {
    await sleep(2000);
    const failed = !!failure;
    await pool.query(
      "UPDATE sandbox.payout SET status = $2, failure_code = $3, retryable = $4, bank_reference = $5 WHERE payout_id = $1",
      [b.payoutId, failed ? "FAILED" : "SUCCEEDED", failed ? failure : null, failed ? TRANSIENT.includes(failure) : null, failed ? null : rid("FT").toUpperCase()],
    );
    const event = {
      eventId: rid("evt"),
      type: failed ? "payout.failed" : "payout.completed",
      payoutId: b.payoutId,
      status: failed ? "FAILED" : "SUCCEEDED",
      ...(failed ? { failureCode: failure, retryable: TRANSIENT.includes(failure) } : {}),
      occurredAt: new Date().toISOString(),
    };
    if (webhook === "NONE") return; // LendFlow tự tra lại bằng GET
    const body = JSON.stringify(event);
    for (let i = 0; i < (webhook === "DUPLICATE" ? 2 : 1); i++) {
      const ts = Math.floor(Date.now() / 1000).toString();
      await fetch(`${lendflowUrl()}/api/webhooks/payout`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-timestamp": ts, "x-signature": sign(body, ts) },
        body,
      }).catch(() => undefined); // không gửi được thì LendFlow tự tra lại bằng GET
    }
  });
  if (mode === "TIMEOUT") return problem(504, "GATEWAY_TIMEOUT", "Cổng giải ngân không phản hồi kịp", true);
  return Response.json({ payoutId: b.payoutId, status: "PROCESSING" }, { status: 202 });
}
