// INT-03 Chấm điểm giả lập: POST /scoring/v1/scores
// Dịch vụ không nhận định danh (nguyên tắc 4). Mô hình giả lập biết khách qua mã hồ sơ đã eKYC ở hệ thống giả lập.
import { one, pool } from "@/lib/db";
import { problem, switchValue } from "@/lib/sandbox/http";
import { personaById } from "@/lib/sandbox/personas";

const PII = ["idNumber", "fullName", "phone", "dateOfBirth"];

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.applicationId || !b.features) return problem(422, "MISSING_FEATURE", "Thiếu mã hồ sơ hoặc biến đầu vào");
  const leaked = PII.filter((k) => k in b || k in b.features);
  if (leaked.length) return problem(422, "PII_NOT_ALLOWED", `Không được gửi ${leaked.join(", ")} cho dịch vụ chấm điểm`);
  if ((await switchValue("scoring")) === "UNAVAILABLE") return problem(503, "MODEL_UNAVAILABLE", "Mô hình chưa sẵn sàng", true);

  const s = await one<{ persona_id: string }>(
    pool,
    "SELECT persona_id FROM sandbox.ekyc_session WHERE application_id = $1 AND status = 'PASSED' ORDER BY completed_at DESC LIMIT 1",
    [b.applicationId],
  );
  const p = s ? personaById(s.persona_id) : undefined;
  const score = p?.score ?? 650;
  const f = b.features;
  const reasonCodes = [
    f.cicHasRecord === false ? "NO_CREDIT_HISTORY" : "LONG_CREDIT_HISTORY",
    f.cicWorstDebtGroup >= 2 ? "PAST_DUE_RECORD" : "CLEAN_REPAYMENT",
    f.monthlyIncome >= 15_000_000 ? "STABLE_INCOME" : "LOW_INCOME",
    score >= 660 ? "LOW_DTI" : "HIGH_UTILISATION",
  ];
  return Response.json({ applicationId: b.applicationId, score, modelVersion: "PD-2026.2", reasonCodes, scoredAt: new Date().toISOString() });
}
