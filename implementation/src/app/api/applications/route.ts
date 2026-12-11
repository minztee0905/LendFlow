// POST /api/applications: tạo hồ sơ từ SCR-01
import { createApplication } from "@/lib/lendflow/applications";
import { handle } from "@/lib/lendflow/http";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const deviceId = req.headers.get("x-device-id") ?? "";
  return handle(async () => ({
    id: await createApplication({
      amount: Number(b.amount), term: Number(b.term), income: Number(b.income),
      phone: String(b.phone ?? ""), deviceId, referralCode: b.referralCode,
    }),
  }));
}
