// INT-04 Xác minh tài khoản giả lập: POST /account-verification/v1/inquiries
import { problem, switchValue } from "@/lib/sandbox/http";
import { BANKS, PERSONAS, SPECIAL_ACCOUNTS } from "@/lib/sandbox/personas";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.bankCode || !b?.accountNumber) return problem(400, "INVALID_REQUEST", "Thiếu mã ngân hàng hoặc số tài khoản");
  if ((await switchValue("account-verification")) === "UNAVAILABLE") return problem(503, "SERVICE_UNAVAILABLE", "Dịch vụ xác minh tài khoản không phản hồi", true);
  if (!BANKS.some((x) => x.code === b.bankCode)) return problem(422, "BANK_NOT_SUPPORTED", "Ngân hàng chưa được hỗ trợ");
  const special = SPECIAL_ACCOUNTS[b.accountNumber];
  if (special) return Response.json({ bankCode: b.bankCode, accountNumber: b.accountNumber, ...special });
  // Số tài khoản mẫu của khách mở được ở mọi ngân hàng hỗ trợ, để Vận hành thử nhập tài khoản mới (US-23 AC-2).
  const owner = PERSONAS.find((p) => p.account.accountNumber === b.accountNumber);
  if (!owner) return Response.json({ bankCode: b.bankCode, accountNumber: b.accountNumber, accountStatus: "NOT_FOUND", accountName: null });
  return Response.json({ bankCode: b.bankCode, accountNumber: b.accountNumber, accountStatus: "ACTIVE", accountName: owner.chip.fullName });
}
