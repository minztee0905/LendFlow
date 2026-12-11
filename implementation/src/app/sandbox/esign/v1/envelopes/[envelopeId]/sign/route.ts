// INT-05 Ký điện tử giả lập: POST /esign/v1/envelopes/{envelopeId}/sign
import { createHash } from "node:crypto";
import { pool } from "@/lib/db";
import { envelopeView, getEnvelope, OTP_MAX_ATTEMPTS, OTP_TTL_MS } from "@/lib/sandbox/esign";
import { problem } from "@/lib/sandbox/http";

export async function POST(req: Request, { params }: { params: Promise<{ envelopeId: string }> }) {
  const e = await getEnvelope((await params).envelopeId);
  if (!e) return problem(404, "ENVELOPE_NOT_FOUND", "Không có hợp đồng");
  const b = await req.json().catch(() => null);
  if (!b?.disclosureAcknowledgedAt) return problem(400, "DISCLOSURE_REQUIRED", "Thiếu thời điểm khách xác nhận đã nhận đủ thông tin (C-06)");
  if (e.status === "LOCKED") return problem(423, "OTP_LIMIT_REACHED", "Hợp đồng đang bị khóa 24 giờ (D-10)");
  if (e.status === "SIGNED") return Response.json(envelopeView(e));
  if (!e.otp_code || e.otp_attempts >= OTP_MAX_ATTEMPTS) return problem(410, "OTP_EXPIRED", "Cần lấy OTP mới");
  if (Date.now() - new Date(e.otp_sent_at!).getTime() > OTP_TTL_MS) return problem(410, "OTP_EXPIRED", "OTP đã hết hạn, hãy lấy OTP mới");
  if (b.otp !== e.otp_code) {
    await pool.query("UPDATE sandbox.esign_envelope SET otp_attempts = otp_attempts + 1 WHERE envelope_id = $1", [e.envelope_id]);
    return problem(422, "OTP_INVALID", "Mã OTP không đúng", false, { attemptsLeft: OTP_MAX_ATTEMPTS - e.otp_attempts - 1 });
  }
  const signedHash = createHash("sha256").update(`${e.document_hash}|signed|${e.otp_transaction_id}`).digest("hex");
  await pool.query(
    "UPDATE sandbox.esign_envelope SET status = 'SIGNED', signed_at = now(), signed_document_hash = $2, otp_code = NULL WHERE envelope_id = $1",
    [e.envelope_id, signedHash],
  );
  return Response.json(envelopeView((await getEnvelope(e.envelope_id))!));
}
