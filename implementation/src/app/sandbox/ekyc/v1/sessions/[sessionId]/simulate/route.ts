// Mô phỏng SDK trên điện thoại gửi ảnh và dữ liệu chip thẳng cho nhà cung cấp eKYC.
// Không thuộc API spec: trong thực tế đây là giao tiếp giữa SDK và nhà cung cấp, không qua LendFlow.
import { one, pool } from "@/lib/db";
import { problem, rid } from "@/lib/sandbox/http";
import { personaById } from "@/lib/sandbox/personas";

const OUTCOMES = ["PASSED", "FACE_MISMATCH", "LIVENESS_FAILED", "CHIP_NOT_AUTHENTIC"];

export async function POST(req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const { sdkToken, personaId, outcome } = await req.json();
  const s = await one<{ sdk_token: string }>(pool, "SELECT sdk_token FROM sandbox.ekyc_session WHERE session_id = $1", [sessionId]);
  if (!s || s.sdk_token !== sdkToken) return problem(404, "SESSION_NOT_FOUND", "Không có phiên eKYC");
  if (!personaById(personaId) || !OUTCOMES.includes(outcome)) return problem(400, "INVALID_REQUEST", "Khách mẫu hoặc kết quả không hợp lệ");
  await pool.query(
    `UPDATE sandbox.ekyc_session SET persona_id = $2, outcome = $3, status = $4, evidence_id = $5, completed_at = now()
     WHERE session_id = $1`,
    [sessionId, personaId, outcome, outcome === "PASSED" ? "PASSED" : "FAILED", rid("evd")],
  );
  return Response.json({ sessionId, completed: true });
}
