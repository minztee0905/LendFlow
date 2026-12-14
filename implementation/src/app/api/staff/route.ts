// GET /api/staff: danh sách nhân viên để đăng nhập giả lập vào web nội bộ
import { many, pool } from "@/lib/db";

export async function GET() {
  const rows = await many(pool, "SELECT id, full_name AS \"fullName\", role FROM staff_user WHERE role IN ('UNDERWRITER','OPERATIONS','RISK_MANAGER','BUSINESS','SPONSOR') AND active ORDER BY id");
  return Response.json(rows);
}
