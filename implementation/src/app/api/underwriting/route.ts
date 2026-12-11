// GET /api/underwriting?filter=: hàng đợi thẩm định (SCR-10)
import { handle, staffFrom } from "@/lib/lendflow/http";
import { queue, type QueueFilter } from "@/lib/lendflow/underwriting";

export async function GET(req: Request) {
  const filter = (new URL(req.url).searchParams.get("filter") ?? "all") as QueueFilter;
  return handle(async () => queue(await staffFrom(req, "UNDERWRITER", "RISK_MANAGER"), filter));
}
