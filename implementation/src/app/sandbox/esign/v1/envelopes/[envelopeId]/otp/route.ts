// INT-05 Ký điện tử giả lập: POST /esign/v1/envelopes/{envelopeId}/otp
import { pool } from "@/lib/db";
import { DEMO_OTP, getEnvelope, maskPhone, OTP_MAX_PER_CONTRACT } from "@/lib/sandbox/esign";
import { problem, rid, switchValue } from "@/lib/sandbox/http";

export async function POST(_req: Request, { params }: { params: Promise<{ envelopeId: string }> }) {
  if ((await switchValue("esign")) === "UNAVAILABLE") return problem(503, "ESIGN_UNAVAILABLE", "Nhà cung cấp ký điện tử không phản hồi", true);
  const e = await getEnvelope((await params).envelopeId);
  if (!e) return problem(404, "ENVELOPE_NOT_FOUND", "Không có hợp đồng");
  if (e.status === "SIGNED") return problem(422, "ALREADY_SIGNED", "Hợp đồng đã ký");
  if (e.status === "LOCKED" || e.otp_count >= OTP_MAX_PER_CONTRACT) {
    await pool.query("UPDATE sandbox.esign_envelope SET status = 'LOCKED' WHERE envelope_id = $1", [e.envelope_id]);
    return problem(423, "OTP_LIMIT_REACHED", "Đã dùng hết số lần lấy OTP, hợp đồng bị khóa 24 giờ (D-10)");
  }
  const tx = rid("otp");
  await pool.query(
    `UPDATE sandbox.esign_envelope SET otp_code = $2, otp_transaction_id = $3, otp_sent_at = now(),
       otp_attempts = 0, otp_count = otp_count + 1 WHERE envelope_id = $1`,
    [e.envelope_id, DEMO_OTP, tx],
  );
  return Response.json({ otpTransactionId: tx, sentTo: maskPhone(e.signer.phone), otpRequestsLeft: OTP_MAX_PER_CONTRACT - e.otp_count - 1 });
}
