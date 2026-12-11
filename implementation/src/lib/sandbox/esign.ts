import { one, pool } from "../db";

export interface Envelope {
  envelope_id: string;
  contract_id: string;
  document_hash: string;
  template_version: string;
  signer: { fullName: string; idNumber: string; phone: string };
  status: "PENDING" | "SIGNED" | "LOCKED";
  otp_code: string | null;
  otp_transaction_id: string | null;
  otp_sent_at: Date | null;
  otp_attempts: number;
  otp_count: number;
  signed_at: Date | null;
  signed_document_hash: string | null;
}

export const getEnvelope = (id: string) => one<Envelope>(pool, "SELECT * FROM sandbox.esign_envelope WHERE envelope_id = $1", [id]);

/** Mã OTP cố định để thử trên prototype; nhà cung cấp thật gửi SMS. */
export const DEMO_OTP = "123456";

// D-10: OTP hiệu lực 5 phút; sai 3 lần thì phải lấy OTP mới; tối đa 5 OTP mỗi hợp đồng.
export const OTP_TTL_MS = 5 * 60_000;
export const OTP_MAX_ATTEMPTS = 3;
export const OTP_MAX_PER_CONTRACT = 5;

export function maskPhone(phone: string) {
  return phone.slice(0, 2) + "xxxx" + phone.slice(-4);
}

export function envelopeView(e: Envelope) {
  return {
    envelopeId: e.envelope_id,
    status: e.status,
    signedAt: e.signed_at,
    templateVersion: e.template_version,
    documentHash: e.document_hash,
    signedDocumentHash: e.signed_document_hash,
    evidence: e.status === "SIGNED" ? { otpTransactionId: e.otp_transaction_id, phone: maskPhone(e.signer.phone) } : null,
  };
}
