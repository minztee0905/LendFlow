// POST /api/kpi/refresh: làm mới bảng sự kiện KPI (US-28 AC-3; vận hành thật chạy theo lịch mỗi ngày)
import { handle, staffFrom } from "@/lib/lendflow/http";
import { refresh } from "@/lib/lendflow/kpi";

export async function POST(req: Request) {
  return handle(async () => {
    await staffFrom(req, "RISK_MANAGER", "BUSINESS", "SPONSOR");
    return refresh();
  });
}
