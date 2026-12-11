// Tua thời gian cho demo EX-06: GET liệt kê đề nghị còn hiệu lực; POST {applicationId} đẩy hạn ký về quá khứ.
// LendFlow tự chuyển đề nghị sang Hết hạn ở lần đọc kế tiếp (BR-OF-05).
import { many, pool } from "@/lib/db";

export async function GET() {
  return Response.json(
    await many(
      pool,
      `SELECT a.id, c.full_name AS "fullName", o.expires_at AS "expiresAt"
         FROM offer o JOIN application a ON a.id = o.application_id JOIN customer c ON c.id = a.customer_id
        WHERE a.status = 'OFFERED' AND o.status IN ('ACTIVE','ACCEPTED') ORDER BY a.id`,
    ),
  );
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const r = await pool.query(
    `UPDATE offer SET expires_at = now() - interval '1 second'
      WHERE application_id = $1 AND status IN ('ACTIVE','ACCEPTED')
        AND application_id IN (SELECT id FROM application WHERE status = 'OFFERED')`,
    [String(b?.applicationId ?? "")],
  );
  if (!r.rowCount) return Response.json({ error: "Hồ sơ không có đề nghị còn hiệu lực" }, { status: 400 });
  return Response.json({ ok: true });
}
