// POST /api/underwriting/{id}/{action}: thao tác của thẩm định viên trên SCR-11
import { UserError } from "@/lib/lendflow/common";
import { handle, staffFrom } from "@/lib/lendflow/http";
import * as uw from "@/lib/lendflow/underwriting";

export async function POST(req: Request, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  const b = await req.json().catch(() => ({}));
  const note = String(b.note ?? "").slice(0, 500);
  return handle(async () => {
    const staff = await staffFrom(req, "UNDERWRITER");
    switch (action) {
      case "limit": return uw.limitQuote(id, Number(b.term), Number(b.amount));
      case "approve": return uw.approve(id, staff, Number(b.amount), Number(b.term), String(b.reason ?? ""), note);
      case "reject": return uw.reject(id, staff, String(b.reason ?? ""), note);
      case "second-approve": return uw.secondApprove(id, staff, String(b.reason ?? ""), note);
      case "second-reject": return uw.secondReject(id, staff, String(b.reason ?? ""), note);
      case "rerun": return uw.rerun(id, staff);
      default: throw new UserError("Thao tác không hợp lệ");
    }
  });
}
