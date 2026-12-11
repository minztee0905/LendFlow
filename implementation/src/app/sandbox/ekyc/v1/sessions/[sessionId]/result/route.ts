// INT-01 eKYC giả lập: GET /ekyc/v1/sessions/{sessionId}/result
import { one, pool } from "@/lib/db";
import { problem, switchValue } from "@/lib/sandbox/http";
import { personaById } from "@/lib/sandbox/personas";

interface Session {
  persona_id: string | null;
  outcome: string | null;
  status: string;
  evidence_id: string | null;
  completed_at: Date | null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  if ((await switchValue("ekyc")) === "UNAVAILABLE") return problem(503, "EKYC_UNAVAILABLE", "Nhà cung cấp eKYC không phản hồi", true);
  const s = await one<Session>(pool, "SELECT * FROM sandbox.ekyc_session WHERE session_id = $1", [sessionId]);
  if (!s) return problem(404, "SESSION_NOT_FOUND", "Không có phiên eKYC");
  if (s.status === "PENDING") return problem(409, "RESULT_NOT_READY", "Chưa có kết quả", true);
  const p = personaById(s.persona_id!)!;
  const passed = s.outcome === "PASSED";
  return Response.json({
    sessionId,
    status: passed ? "PASSED" : "FAILED",
    chip: { authentic: s.outcome !== "CHIP_NOT_AUTHENTIC", ...p.chip },
    liveness: { passed: s.outcome !== "LIVENESS_FAILED" },
    faceMatch: { score: s.outcome === "FACE_MISMATCH" ? 0.41 : 0.97, passed: s.outcome !== "FACE_MISMATCH" },
    failureReasons: passed ? [] : [s.outcome],
    evidenceId: s.evidence_id,
    completedAt: s.completed_at,
  });
}
