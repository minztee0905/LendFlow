// INT-05 Ký điện tử giả lập: POST /esign/v1/envelopes
import { pool } from "@/lib/db";
import { problem, rid } from "@/lib/sandbox/http";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.contractId || !b?.documentHash || !b?.templateVersion || !b?.signer?.phone)
    return problem(400, "INVALID_REQUEST", "Thiếu hợp đồng, hash, phiên bản mẫu hoặc người ký");
  const envelopeId = rid("env");
  await pool.query(
    "INSERT INTO sandbox.esign_envelope (envelope_id, contract_id, document_hash, template_version, signer) VALUES ($1,$2,$3,$4,$5)",
    [envelopeId, b.contractId, b.documentHash, b.templateVersion, b.signer],
  );
  return Response.json({ envelopeId, status: "PENDING" }, { status: 201 });
}
