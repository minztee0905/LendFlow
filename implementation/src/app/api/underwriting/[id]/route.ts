// GET /api/underwriting/{id}: mở hồ sơ thẩm định (SCR-11); thẩm định viên mở hồ sơ chưa ai nhận thì được gán
import { handle, staffFrom } from "@/lib/lendflow/http";
import { openCase } from "@/lib/lendflow/underwriting";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => openCase(id, await staffFrom(req, "UNDERWRITER", "RISK_MANAGER")));
}
