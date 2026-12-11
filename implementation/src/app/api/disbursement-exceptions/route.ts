// GET /api/disbursement-exceptions: danh sách giải ngân lỗi (SCR-12)
import { handle, staffFrom } from "@/lib/lendflow/http";
import { exceptions } from "@/lib/lendflow/operations";

export async function GET(req: Request) {
  return handle(async () => {
    await staffFrom(req, "OPERATIONS");
    return exceptions();
  });
}
