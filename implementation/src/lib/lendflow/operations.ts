// Web nội bộ cho Vận hành: SCR-12 giải ngân lỗi (US-23).
import { many, one, pool, tx } from "../db";
import { core } from "../integrations";
import { checkAccount } from "./applications";
import { last4, notify, UserError } from "./common";
import type { Staff } from "./http";
import { createLoanAndPay, loadApp, reconcilePayouts, sendPayout } from "./pipeline";
import { transition, type Actor } from "./status";

const actorOf = (s: Staff): Actor => ({ type: "STAFF", id: s.id });

const ERROR_TEXT: Record<string, string> = {
  CORE_LOAN_FAILED: "Tạo khoản vay trên core banking lỗi (EX-07)",
  CORE_EXPOSURE_FAILED: "Core banking không phản hồi khi kiểm tra lại dư nợ",
  EXPOSURE_RECHECK_FAILED: "Tổng dư nợ tại Lumen vượt 100 triệu khi kiểm tra lại (BR-DB-03)",
  PAYOUT_FAILED: "Lệnh chi lỗi (EX-08)",
};

/** US-23 AC-1: mọi khoản không giải ngân được, kèm mã lỗi, số lần đã gửi, thời gian chờ. */
export async function exceptions() {
  // Lệnh chi chưa rõ kết quả quá lâu thì tra lại trước khi lập danh sách (D-08).
  for (const r of await many<{ id: string }>(pool, "SELECT id FROM application WHERE status = 'DISBURSING'")) await reconcilePayouts(r.id);

  const rows = await many<{
    id: string; full_name: string; contract_id: string; principal: number; updated_at: Date;
    bank_code: string; account_number: string; core_loan_id: string | null; loan_status: string | null;
  }>(
    pool,
    `SELECT a.id, c.full_name, k.id AS contract_id, k.principal, a.updated_at, d.bank_code, d.account_number,
            l.core_loan_id, l.status AS loan_status
       FROM application a JOIN customer c ON c.id = a.customer_id
       JOIN contract k ON k.application_id = a.id
       JOIN disbursement_account d ON d.id = k.disbursement_account_id
       LEFT JOIN loan l ON l.contract_id = k.id
      WHERE a.status = 'DISBURSEMENT_EXCEPTION'
      ORDER BY a.updated_at`,
  );
  const out = [];
  for (const r of rows) {
    const cause = (await one<{ action: string; details: Record<string, string> }>(
      pool,
      "SELECT action, details FROM audit_log WHERE application_id = $1 AND to_status = 'DISBURSEMENT_EXCEPTION' ORDER BY id DESC LIMIT 1",
      [r.id]))!;
    const payouts = await many<{ id: string; status: string; failure_code: string | null; retryable: boolean | null; bank_code: string; account_number: string; sent_at: Date }>(
      pool,
      `SELECT p.id, p.status, p.failure_code, p.retryable, d.bank_code, d.account_number, p.sent_at
         FROM payout p JOIN disbursement_account d ON d.id = p.disbursement_account_id WHERE p.contract_id = $1 ORDER BY p.attempt_no`,
      [r.contract_id]);
    const kind = r.core_loan_id ? "PAYOUT" : "CORE";
    out.push({
      id: r.id,
      fullName: r.full_name,
      contractId: r.contract_id,
      amount: r.principal, // BR-DB-02: chỉ đọc
      since: r.updated_at,
      kind,
      cause: ERROR_TEXT[cause.action] ?? cause.action,
      code: cause.details.failureCode ?? cause.details.code ?? null,
      coreLoanId: r.core_loan_id,
      loanStatus: r.loan_status,
      contractAccount: { bankCode: r.bank_code, last4: last4(r.account_number) },
      payouts: payouts.map((p) => ({
        id: p.id, status: p.status, failureCode: p.failure_code, retryable: p.retryable, sentAt: p.sent_at,
        bankCode: p.bank_code, last4: last4(p.account_number),
      })),
    });
  }
  return out;
}

export type ExceptionItem = Awaited<ReturnType<typeof exceptions>>[number];

async function mustException(id: string) {
  const a = await loadApp(pool, id);
  if (!a || a.status !== "DISBURSEMENT_EXCEPTION") throw new UserError("Khoản này không còn trong danh sách lỗi, hãy tải lại trang");
  const k = (await one<{ id: string }>(pool, "SELECT id FROM contract WHERE application_id = $1", [id]))!;
  const loan = await one<{ core_loan_id: string }>(pool, "SELECT core_loan_id FROM loan WHERE contract_id = $1", [k.id]);
  return { a, contractId: k.id, loan };
}

/** US-23 AC-5: tạo lại khoản vay trên core với cùng khóa idempotency (mã hợp đồng). */
export async function retryLoan(id: string, staff: Staff) {
  const { loan } = await mustException(id);
  if (loan) throw new UserError("Khoản vay đã có trên core; lỗi nằm ở lệnh chi");
  await tx((c) => transition(c, id, "DISBURSING", actorOf(staff), "OPS_RETRY_LOAN"));
  await createLoanAndPay((await loadApp(pool, id))!);
}

/** US-23 AC-2: gửi lệnh kế tiếp tới tài khoản mới, sau khi tài khoản qua BR-SG-01 và BR-SG-02. */
export async function resendPayout(id: string, staff: Staff, bankCode: string, accountNumber: string) {
  const { a, contractId, loan } = await mustException(id);
  if (!loan) throw new UserError("Chưa có khoản vay trên core; hãy bấm Thử lại tạo khoản vay");
  const acc = await checkAccount(a, bankCode, accountNumber, actorOf(staff));
  const next = (await one<{ n: number }>(pool, "SELECT coalesce(max(attempt_no), 0) + 1 AS n FROM payout WHERE contract_id = $1", [contractId]))!.n;
  await tx((c) => transition(c, id, "DISBURSING", actorOf(staff), "OPS_RESEND_PAYOUT", { payoutId: `${contractId}-${next}`, account: last4(accountNumber) }));
  await sendPayout(id, next, acc.accountId);
}

/** US-23 AC-3, D-11: hủy khoản vay trên core rồi đóng hồ sơ; khách nhận thông báo TB-10. */
export async function cancel(id: string, staff: Staff) {
  const { loan, contractId } = await mustException(id);
  if (loan) {
    try {
      await core.cancel(loan.core_loan_id);
    } catch {
      throw new UserError("Core banking chưa hủy được khoản vay, hãy thử lại");
    }
  }
  await tx(async (c) => {
    if (loan) await c.query("UPDATE loan SET status = 'CANCELLED', cancelled_at = now() WHERE contract_id = $1", [contractId]);
    await transition(c, id, "CANCELLED", actorOf(staff), "OPS_CANCELLED", { coreLoanId: loan?.core_loan_id ?? null });
    await notify(c, id, "TB-10");
  });
}
