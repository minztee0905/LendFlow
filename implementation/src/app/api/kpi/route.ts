// GET /api/kpi?from=2026-06&to=2026-11&channel=ALL: số liệu dashboard KPI (US-28)
import { handle, staffFrom } from "@/lib/lendflow/http";
import { dashboard } from "@/lib/lendflow/kpi";

export async function GET(req: Request) {
  return handle(async () => {
    await staffFrom(req, "RISK_MANAGER", "BUSINESS", "SPONSOR");
    const q = new URL(req.url).searchParams;
    return dashboard(q.get("from"), q.get("to"), q.get("channel") ?? "ALL");
  });
}
