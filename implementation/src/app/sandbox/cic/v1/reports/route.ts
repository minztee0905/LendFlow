// INT-02 CIC giả lập: POST /cic/v1/reports
import { problem, rid, switchValue } from "@/lib/sandbox/http";
import { personaByIdNumber } from "@/lib/sandbox/personas";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.consentId) return problem(400, "CONSENT_REQUIRED", "Thiếu mã đồng ý tra CIC (BR-CR-01)");
  if (!b.idNumber || !b.fullName || !b.dateOfBirth) return problem(400, "INVALID_REQUEST", "Thiếu thông tin định danh");
  const p = personaByIdNumber(b.idNumber);
  // Công tắc cic: TIMEOUT làm mọi lần tra lỗi; RECOVERED cho khách mẫu "CIC không phản hồi" có kết quả (thẩm định viên chạy lại, US-15).
  const sw = await switchValue("cic");
  if (sw === "TIMEOUT" || (p?.cic.kind === "TIMEOUT" && sw !== "RECOVERED")) return problem(504, "CIC_TIMEOUT", "CIC không phản hồi", true);
  if (p && p.chip.fullName !== b.fullName) return problem(422, "IDENTITY_MISMATCH", "Số CCCD và họ tên không khớp dữ liệu CIC");

  const base = { reportId: rid("cic"), queriedAt: new Date().toISOString() };
  if (!p || p.cic.kind === "NO_RECORD")
    return Response.json({ ...base, hasRecord: false, worstCurrentDebtGroup: null, activeLenderCount: 0, hadBadDebtLast36Months: false, totalOutstanding: 0 });
  const record = p.cic.kind === "RECORD" ? p.cic : { worstCurrentDebtGroup: 1, activeLenderCount: 1, hadBadDebtLast36Months: false, totalOutstanding: 40_000_000 };
  const { worstCurrentDebtGroup, activeLenderCount, hadBadDebtLast36Months, totalOutstanding } = record;
  return Response.json({ ...base, hasRecord: true, worstCurrentDebtGroup, activeLenderCount, hadBadDebtLast36Months, totalOutstanding });
}
