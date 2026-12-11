// POST /api/applications/{id}/{action}: các thao tác của khách trên SCR-02 đến SCR-08
import * as app from "@/lib/lendflow/applications";
import { UserError } from "@/lib/lendflow/common";
import { handle, ownApplication } from "@/lib/lendflow/http";

export async function POST(req: Request, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  const b = await req.json().catch(() => ({}));
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "127.0.0.1";
  return handle(async () => {
    const deviceId = await ownApplication(req, id);
    switch (action) {
      case "consents": return app.giveConsents(id, deviceId);
      case "ekyc-start": return app.startEkyc(id);
      case "ekyc-complete": return app.completeEkyc(id, String(b.sessionId));
      case "cic-otp": return app.requestCicOtp(id);
      case "cic-consent": return app.confirmCicConsent(id, String(b.otp ?? ""), deviceId);
      case "quote": return app.quote(id, Number(b.amount), Number(b.term));
      case "offer": return app.acceptOffer(id, Number(b.amount), Number(b.term));
      case "account": return app.verifyAccount(id, String(b.bankCode ?? ""), String(b.accountNumber ?? ""));
      case "contract": return { contractId: await app.prepareContract(id) };
      case "sign-otp": return app.requestSignOtp(id, b.disclosureAcknowledged === true);
      case "sign": return app.signContract(id, String(b.otp ?? ""), deviceId, ip);
      default: throw new UserError("Thao tác không hợp lệ");
    }
  });
}
