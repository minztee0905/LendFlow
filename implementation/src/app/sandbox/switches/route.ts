// Công tắc của hệ thống giả lập. GET liệt kê; POST {key, value} bật, value rỗng thì tắt.
import { many, pool } from "@/lib/db";
import { ALLOWED_VALUES } from "@/lib/sandbox/switches";

export async function GET() {
  return Response.json(await many(pool, "SELECT key, value FROM sandbox.switch ORDER BY key"));
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.key) return Response.json({ error: "Thiếu key" }, { status: 400 });
  if (b.key === "all" && !b.value) {
    await pool.query("DELETE FROM sandbox.switch");
    return Response.json({ ok: true });
  }
  if (!ALLOWED_VALUES[b.key] || (b.value && !ALLOWED_VALUES[b.key].includes(String(b.value))))
    return Response.json({ error: "Công tắc hoặc giá trị không hợp lệ" }, { status: 400 });
  if (b.value) await pool.query("INSERT INTO sandbox.switch (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = $2", [b.key, String(b.value)]);
  else await pool.query("DELETE FROM sandbox.switch WHERE key = $1", [b.key]);
  return Response.json({ ok: true });
}
