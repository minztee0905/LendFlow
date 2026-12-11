// POST /api/webhooks/payout: cổng giải ngân báo kết quả lệnh chi (INT-07)
import { handlePayoutEvent, verifySignature } from "@/lib/lendflow/pipeline";

export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-timestamp"), req.headers.get("x-signature")))
    return Response.json({ code: "INVALID_SIGNATURE" }, { status: 401 });
  const event = JSON.parse(raw);
  const fresh = await handlePayoutEvent(event);
  return Response.json({ received: true, duplicate: !fresh });
}
