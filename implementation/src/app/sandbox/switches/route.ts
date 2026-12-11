// Công tắc của hệ thống giả lập. GET liệt kê; POST {key, value} bật, value rỗng thì tắt.
import { many, pool } from "@/lib/db";

export async function GET() {
  return Response.json(await many(pool, "SELECT key, value FROM sandbox.switch ORDER BY key"));
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.key) return Response.json({ error: "Thiếu key" }, { status: 400 });
  if (b.value) await pool.query("INSERT INTO sandbox.switch (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = $2", [b.key, String(b.value)]);
  else await pool.query("DELETE FROM sandbox.switch WHERE key = $1", [b.key]);
  return Response.json({ ok: true });
}
