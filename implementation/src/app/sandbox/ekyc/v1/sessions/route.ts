// INT-01 eKYC giả lập: POST /ekyc/v1/sessions
import { pool } from "@/lib/db";
import { problem, rid } from "@/lib/sandbox/http";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.applicationId) return problem(400, "INVALID_REQUEST", "Thiếu applicationId");
  const sessionId = rid("eks");
  const sdkToken = rid("sdk");
  await pool.query(
    "INSERT INTO sandbox.ekyc_session (session_id, application_id, sdk_token) VALUES ($1,$2,$3)",
    [sessionId, body.applicationId, sdkToken],
  );
  const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
  return Response.json({ sessionId, sdkToken, expiresAt }, { status: 201 });
}
