// GET /api/applications/{id}: màn hình khách cần thấy
import { getView } from "@/lib/lendflow/applications";
import { handle, ownApplication } from "@/lib/lendflow/http";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async () => {
    await ownApplication(req, id);
    return getView(id);
  });
}
