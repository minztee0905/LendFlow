// INT-05 Ký điện tử giả lập: GET /esign/v1/envelopes/{envelopeId}
import { envelopeView, getEnvelope } from "@/lib/sandbox/esign";
import { problem } from "@/lib/sandbox/http";

export async function GET(_req: Request, { params }: { params: Promise<{ envelopeId: string }> }) {
  const e = await getEnvelope((await params).envelopeId);
  if (!e) return problem(404, "ENVELOPE_NOT_FOUND", "Không có hợp đồng");
  return Response.json(envelopeView(e));
}
