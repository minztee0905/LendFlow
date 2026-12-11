// INT-06 Core banking giả lập: POST /core/v1/exposure-inquiries
import { problem, switchValue } from "@/lib/sandbox/http";
import { personaByIdNumber } from "@/lib/sandbox/personas";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.idNumber) return problem(400, "INVALID_REQUEST", "Thiếu số CCCD");
  if ((await switchValue("core-exposure")) === "UNAVAILABLE") return problem(503, "CORE_UNAVAILABLE", "Core banking không phản hồi", true);
  const p = personaByIdNumber(b.idNumber);
  // Khách mới trả về các giá trị 0.
  const e = p?.lumen ?? { outstandingBalance: 0, monthlyInstallment: 0, maxDaysPastDue: 0 };
  return Response.json({ idNumber: b.idNumber, ...e, queriedAt: new Date().toISOString() });
}
