// Thao tác của khách hàng trên SCR-01 đến SCR-09. Mỗi hàm kiểm tra trạng thái hồ sơ trước khi làm.
import { createHash } from "node:crypto";
import { after } from "next/server";
import { many, one, pool, tx } from "../db";
import { computeLimit, scoreBand, type CicReport } from "../decision/engine";
import { addMonths, ageAt, monthlyInstallment } from "../decision/finance";
import { RS_1_0 } from "../decision/ruleset";
import { accountVerification, ekyc, esign, IntegrationError } from "../integrations";
import { addDays, M, maskPhone, newId, normalizeName, notify, UserError } from "./common";
import {
  latestExposure, loadApp, reconcilePayouts, retryOnHold, runDecision, runDisbursement, runScreening, type AppRow,
} from "./pipeline";
import { audit, CUSTOMER_LABEL, transition, type Actor, type Status } from "./status";

export const CONSENT_VERSION = { PERSONAL_DATA: "DLCN-2026.1", BIOMETRIC: "STH-2026.1", CIC: "CIC-2026.1" };
export const CONTRACT_TEMPLATE = "HDTD-TC-2026.1";
export const DEMO_OTP = "123456";
const MAX_EKYC_ATTEMPTS = 3; // D-01
const CIC_OTP_MAX_ATTEMPTS = 3;

const customer = (a: { phone: string }): Actor => ({ type: "CUSTOMER", id: a.phone });

async function mustLoad(id: string, ...statuses: Status[]): Promise<AppRow> {
  const a = await loadApp(pool, id);
  if (!a) throw new UserError("Không tìm thấy hồ sơ");
  if (statuses.length && !statuses.includes(a.status as Status)) throw new UserError("Hồ sơ không ở bước này nữa, hãy tải lại trang");
  return a;
}

// ---------- SCR-01 (US-01)

export async function createApplication(input: {
  amount: number; term: number; income: number; phone: string; deviceId: string; referralCode?: string;
}) {
  const { amount, term, income, phone, deviceId } = input;
  if (!Number.isInteger(amount) || amount < 10 * M || amount > 100 * M) throw new UserError("Số tiền vay từ 10 đến 100 triệu đồng", "amount");
  if (!Number.isInteger(term) || term < 6 || term > 36) throw new UserError("Kỳ hạn từ 6 đến 36 tháng", "term");
  if (!Number.isInteger(income) || income <= 0) throw new UserError("Nhập thu nhập hằng tháng", "income");
  if (!/^0\d{9}$/.test(phone ?? "")) throw new UserError("Số điện thoại không hợp lệ", "phone");
  const referral = input.referralCode?.trim().toUpperCase() || null;
  if (referral && !(await one(pool, "SELECT 1 FROM staff_user WHERE referral_code = $1 AND active", [referral])))
    throw new UserError("Mã giới thiệu không đúng", "referralCode");

  return tx(async (c) => {
    const r = await one<{ id: string }>(
      c,
      `INSERT INTO application (id, phone, device_id, requested_amount, term_months, monthly_income, referral_code)
       VALUES ('APP-' || lpad(nextval('application_no')::text, 6, '0'), $1,$2,$3,$4,$5,$6) RETURNING id`,
      [phone, deviceId, amount, term, income, referral],
    );
    await audit(c, r!.id, { type: "CUSTOMER", id: phone }, "APPLICATION_CREATED", { amount, term, income, referral }, undefined, "DRAFT");
    return r!.id;
  });
}

// ---------- SCR-02 (US-03)

export async function giveConsents(id: string, deviceId: string) {
  const a = await mustLoad(id, "DRAFT");
  await tx(async (c) => {
    for (const type of ["PERSONAL_DATA", "BIOMETRIC"] as const) {
      await c.query(
        "INSERT INTO consent (application_id, consent_type, content_version, device_id) VALUES ($1,$2,$3,$4)",
        [id, type, CONSENT_VERSION[type], deviceId],
      );
    }
    await audit(c, id, customer(a), "CONSENTS_GIVEN", { types: ["PERSONAL_DATA", "BIOMETRIC"] });
  });
}

// ---------- SCR-03 (US-04, US-05)

export async function startEkyc(id: string) {
  const a = await mustLoad(id, "DRAFT");
  if (!(await one(pool, "SELECT 1 FROM consent WHERE application_id = $1 AND consent_type = 'BIOMETRIC'", [id])))
    throw new UserError("Cần đồng ý xử lý dữ liệu sinh trắc trước (C-02)");
  const pending = await one<{ session_id: string }>(pool, "SELECT session_id FROM ekyc_attempt WHERE application_id = $1 AND status = 'PENDING'", [id]);
  if (pending) await pool.query("UPDATE ekyc_attempt SET status = 'FAILED', failure_reasons = '{ABANDONED}', completed_at = now() WHERE session_id = $1", [pending.session_id]);
  const used = await one<{ n: number }>(pool, "SELECT count(*)::int AS n FROM ekyc_attempt WHERE application_id = $1", [id]);
  if (used!.n >= MAX_EKYC_ATTEMPTS) throw new UserError("Đã hết lượt định danh");

  let s;
  try {
    s = await ekyc.createSession(id);
  } catch {
    // Lỗi kỹ thuật không trừ lượt (SCR-03).
    throw new UserError("Dịch vụ định danh đang bận, vui lòng thử lại sau");
  }
  await pool.query(
    "INSERT INTO ekyc_attempt (application_id, attempt_no, session_id, status) VALUES ($1,$2,$3,'PENDING')",
    [id, used!.n + 1, s.sessionId],
  );
  await audit(pool, id, customer(a), "EKYC_STARTED", { attemptNo: used!.n + 1, sessionId: s.sessionId });
  return { sessionId: s.sessionId, sdkToken: s.sdkToken, attemptNo: used!.n + 1 };
}

export async function completeEkyc(id: string, sessionId: string) {
  const a = await mustLoad(id, "DRAFT");
  const att = await one<{ attempt_no: number; status: string }>(
    pool, "SELECT attempt_no, status FROM ekyc_attempt WHERE application_id = $1 AND session_id = $2", [id, sessionId]);
  if (!att || att.status !== "PENDING") throw new UserError("Phiên định danh không hợp lệ");

  let r;
  try {
    r = await ekyc.result(sessionId);
  } catch (e) {
    if (e instanceof IntegrationError && e.code === "RESULT_NOT_READY") throw new UserError("Chưa có kết quả định danh");
    throw new UserError("Dịch vụ định danh đang bận, vui lòng thử lại sau");
  }

  if (r.status !== "PASSED") {
    await tx(async (c) => {
      await c.query(
        "UPDATE ekyc_attempt SET status = 'FAILED', failure_reasons = $2, evidence_id = $3, completed_at = now() WHERE session_id = $1",
        [sessionId, r.failureReasons, r.evidenceId],
      );
      if (att.attempt_no >= MAX_EKYC_ATTEMPTS) await transition(c, id, "EKYC_FAILED", customer(a), "EKYC_FAILED", { reasons: r.failureReasons });
      else await audit(c, id, customer(a), "EKYC_ATTEMPT_FAILED", { attemptNo: att.attempt_no, reasons: r.failureReasons });
    });
    return { passed: false };
  }

  await tx(async (c) => {
    await c.query(
      "UPDATE ekyc_attempt SET status = 'PASSED', evidence_id = $2, completed_at = now() WHERE session_id = $1",
      [sessionId, r.evidenceId],
    );
    const cust = await one<{ id: number }>(
      c,
      `INSERT INTO customer (id_number, full_name, date_of_birth, phone) VALUES ($1,$2,$3,$4)
       ON CONFLICT (id_number) DO UPDATE SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone RETURNING id`,
      [r.chip.idNumber, r.chip.fullName, r.chip.dateOfBirth, a.phone],
    );
    // BR-EL-02: chỉ mục duy nhất chặn khách có hai hồ sơ chưa kết thúc.
    await c.query("SAVEPOINT link_customer");
    try {
      await c.query("UPDATE application SET customer_id = $2 WHERE id = $1", [id, cust!.id]);
    } catch (e) {
      if ((e as { code?: string }).code !== "23505") throw e;
      await c.query("ROLLBACK TO SAVEPOINT link_customer");
      await c.query("UPDATE ekyc_attempt SET status = 'FAILED', failure_reasons = '{HAS_OPEN_APPLICATION}' WHERE session_id = $1", [sessionId]);
      await transition(c, id, "ABANDONED", customer(a), "DUPLICATE_OPEN_APPLICATION", { rule: "BR-EL-02" });
      return;
    }
    await transition(c, id, "SCREENING", customer(a), "EKYC_PASSED", { evidenceId: r.evidenceId });
    await notify(c, id, "TB-01");
  });
  after(() => runScreening(id));
  return { passed: true };
}

// ---------- SCR-04 (US-08). Kênh gửi OTP chưa có trong danh sách tích hợp, xem PF-04.

export async function requestCicOtp(id: string) {
  const a = await mustLoad(id, "AWAITING_CIC_CONSENT");
  const otpId = newId("otp");
  await tx(async (c) => {
    await c.query("INSERT INTO proto.otp_challenge (id, application_id, purpose, code) VALUES ($1,$2,'CIC_CONSENT',$3)", [otpId, id, DEMO_OTP]);
    await notify(c, id, "TB-08", "SMS");
    await audit(c, id, customer(a), "CIC_OTP_SENT", { otpTransactionId: otpId });
  });
  return { sentTo: maskPhone(a.phone) };
}

export async function confirmCicConsent(id: string, otp: string, deviceId: string) {
  const a = await mustLoad(id, "AWAITING_CIC_CONSENT");
  const ch = await one<{ id: string; code: string; attempts: number; sent_at: Date }>(
    pool,
    "SELECT * FROM proto.otp_challenge WHERE application_id = $1 AND verified_at IS NULL ORDER BY sent_at DESC LIMIT 1",
    [id],
  );
  if (!ch || ch.attempts >= CIC_OTP_MAX_ATTEMPTS || Date.now() - ch.sent_at.getTime() > 5 * 60_000)
    throw new UserError("Mã OTP đã hết hiệu lực, hãy lấy mã mới", "otp");
  if (otp !== ch.code) {
    await pool.query("UPDATE proto.otp_challenge SET attempts = attempts + 1 WHERE id = $1", [ch.id]);
    const left = CIC_OTP_MAX_ATTEMPTS - ch.attempts - 1;
    throw new UserError(left > 0 ? `Mã OTP không đúng, còn ${left} lần nhập` : "Mã OTP không đúng, hãy lấy mã mới", "otp");
  }
  await tx(async (c) => {
    await c.query("UPDATE proto.otp_challenge SET verified_at = now() WHERE id = $1", [ch.id]);
    await c.query(
      "INSERT INTO consent (application_id, consent_type, content_version, device_id, otp_transaction_id) VALUES ($1,'CIC',$2,$3,$4)",
      [id, CONSENT_VERSION.CIC, deviceId, ch.id],
    );
    await transition(c, id, "UNDER_DECISION", customer(a), "CIC_CONSENT_GIVEN", { otpTransactionId: ch.id });
  });
  after(() => runDecision(id));
}

// ---------- SCR-06 (US-16, US-17)

interface OfferRow {
  id: number;
  decision_id: number;
  approved_amount: number;
  approved_term: number;
  annual_rate: number;
  chosen_amount: number | null;
  chosen_term: number | null;
  status: string;
  expires_at: Date;
}

const activeOffer = (id: string) =>
  one<OfferRow>(pool, "SELECT * FROM offer WHERE application_id = $1 AND status IN ('ACTIVE','ACCEPTED') ORDER BY id DESC LIMIT 1", [id]);

/** Lịch trả nợ đều, dư nợ giảm dần (BR-OF-02, BR-OF-03). */
export function schedule(principal: number, annualRate: number, months: number, start = new Date()) {
  const pay = monthlyInstallment(principal, annualRate, months);
  const r = annualRate / 12;
  let balance = principal;
  const rows = [];
  for (let k = 1; k <= months; k++) {
    const interest = Math.round(balance * r);
    const principalPart = k === months ? balance : pay - interest;
    balance -= principalPart;
    rows.push({ no: k, dueDate: addMonths(start, k).toISOString().slice(0, 10), payment: principalPart + interest, principal: principalPart, interest, balance });
  }
  return { installment: pay, totalPayable: rows.reduce((s, x) => s + x.payment, 0), rows };
}

/** Số tiền tối đa cho kỳ hạn khách chọn (BR-OF-04). */
async function maxAmountFor(a: AppRow, o: OfferRow, term: number) {
  if (term === o.approved_term) return o.approved_amount;
  const d = await one<{ score: number | null; cic_id: number | null; has_record: boolean; worst_current_debt_group: number; active_lender_count: number; had_bad_debt_36m: boolean; total_outstanding: number }>(
    pool,
    `SELECT s.score, r.has_record, r.worst_current_debt_group, r.active_lender_count, r.had_bad_debt_36m, r.total_outstanding, r.id AS cic_id
       FROM credit_decision d LEFT JOIN credit_score s ON s.id = d.credit_score_id LEFT JOIN cic_report r ON r.id = d.cic_report_id
      WHERE d.id = $1`,
    [o.decision_id],
  );
  const band = scoreBand(d?.score ?? null, RS_1_0);
  if (!d?.cic_id || !["A", "B", "C", "D"].includes(band)) return o.approved_amount;
  const cic: CicReport = d.has_record
    ? { status: "RECORD", worstCurrentDebtGroup: d.worst_current_debt_group, activeLenderCount: d.active_lender_count, totalOutstanding: d.total_outstanding, hadGroup3to5In36Months: d.had_bad_debt_36m }
    : { status: "NO_RECORD" };
  const snap = (await latestExposure(pool, a.id))!;
  const lumen = { outstandingBalance: snap.outstanding_balance, monthlyInstallment: snap.monthly_installment, maxDaysPastDue: snap.max_days_past_due };
  const L = computeLimit(band as "A" | "B" | "C" | "D", a.monthly_income, o.approved_amount, term, lumen, cic, RS_1_0);
  return Math.min(o.approved_amount, L.creditLimit);
}

export async function quote(id: string, amount: number, term: number) {
  const a = await mustLoad(id, "OFFERED");
  const o = await activeOffer(id);
  if (!o || o.expires_at < new Date()) throw new UserError("Đề nghị đã hết hạn");
  if (!Number.isInteger(term) || term < 6 || term > 36) throw new UserError("Kỳ hạn từ 6 đến 36 tháng", "term");
  if (ageAt(a.date_of_birth!, addMonths(new Date(), term)) > RS_1_0.maxAgeAtMaturity)
    throw new UserError("Kỳ hạn này làm tuổi khi trả xong vượt 60, hãy chọn kỳ hạn ngắn hơn", "term");
  const max = await maxAmountFor(a, o, term);
  if (max < RS_1_0.minLoanAmount) throw new UserError("Kỳ hạn này không đủ hạn mức tối thiểu 10 triệu, hãy chọn kỳ hạn dài hơn", "term", { maxAmount: max });
  if (!Number.isInteger(amount) || amount < RS_1_0.minLoanAmount || amount > max)
    throw new UserError(`Số tiền từ 10.000.000 đ đến ${max.toLocaleString("vi-VN")} đ`, "amount", { maxAmount: max });
  const s = schedule(amount, o.annual_rate, term);
  return { amount, term, maxAmount: max, annualRate: o.annual_rate, ...s, expiresAt: o.expires_at };
}

export async function acceptOffer(id: string, amount: number, term: number) {
  const a = await mustLoad(id, "OFFERED");
  const q = await quote(id, amount, term);
  await pool.query("UPDATE offer SET chosen_amount = $2, chosen_term = $3 WHERE application_id = $1 AND status = 'ACTIVE'", [id, amount, term]);
  await audit(pool, id, customer(a), "OFFER_CHOSEN", { amount, term, installment: q.installment });
}

// ---------- SCR-07 (US-18)

export async function verifyAccount(id: string, bankCode: string, accountNumber: string) {
  const a = await mustLoad(id, "OFFERED");
  const r = await checkAccount(a, bankCode, accountNumber, customer(a));
  return { accountName: r.accountName };
}

/** Xác minh tài khoản nhận tiền theo BR-SG-01, BR-SG-02 và lưu kết quả. Dùng ở SCR-07 và khi Vận hành đổi tài khoản (US-23 AC-2). */
export async function checkAccount(a: AppRow, bankCode: string, accountNumber: string, actor: Actor) {
  const id = a.id;
  if (!/^\d{6,19}$/.test(accountNumber ?? "")) throw new UserError("Số tài khoản không hợp lệ", "accountNumber");
  let r;
  try {
    r = await accountVerification.inquire(bankCode, accountNumber);
  } catch (e) {
    if (e instanceof IntegrationError && e.code === "BANK_NOT_SUPPORTED") throw new UserError("Ngân hàng chưa được hỗ trợ", "bankCode");
    throw new UserError("Chưa xác minh được tài khoản, vui lòng thử lại sau", "accountNumber");
  }
  let reason: string | null = null;
  if (r.accountStatus === "NOT_FOUND") reason = "ACCOUNT_NOT_FOUND";
  else if (r.accountStatus === "CLOSED") reason = "ACCOUNT_CLOSED";
  else if (normalizeName(r.accountName ?? "") !== normalizeName(a.full_name!)) reason = "NAME_MISMATCH"; // BR-SG-01
  else if (
    await one(
      pool,
      `SELECT 1 FROM payout p JOIN disbursement_account d ON d.id = p.disbursement_account_id
         JOIN application x ON x.id = d.application_id
        WHERE p.status = 'SUCCEEDED' AND d.bank_code = $1 AND d.account_number = $2 AND x.customer_id <> $3 LIMIT 1`,
      [bankCode, accountNumber, a.customer_id],
    )
  )
    reason = "USED_BY_OTHER_CUSTOMER"; // BR-SG-02

  const row = await one<{ id: number }>(
    pool,
    `INSERT INTO disbursement_account (application_id, bank_code, account_number, account_name, status, rejection_reason)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [id, bankCode, accountNumber, r.accountName, reason ? "REJECTED" : "VERIFIED", reason],
  );
  await audit(pool, id, actor, reason ? "ACCOUNT_REJECTED" : "ACCOUNT_VERIFIED", { bankCode, account: "••••" + accountNumber.slice(-4), reason });
  const messages: Record<string, string> = {
    ACCOUNT_NOT_FOUND: "Không tìm thấy tài khoản này",
    ACCOUNT_CLOSED: "Tài khoản đã đóng, hãy dùng tài khoản khác",
    NAME_MISMATCH: "Tên chủ tài khoản không khớp họ tên trên CCCD",
    USED_BY_OTHER_CUSTOMER: "Tài khoản này không dùng được, hãy nhập tài khoản khác",
  };
  if (reason) throw new UserError(messages[reason], "accountNumber");
  return { accountId: row!.id, accountName: r.accountName! };
}

// ---------- SCR-08 (US-19)

export async function prepareContract(id: string) {
  const a = await mustLoad(id, "OFFERED");
  const existing = await one<{ id: string }>(pool, "SELECT id FROM contract WHERE application_id = $1", [id]);
  if (existing) return existing.id;
  const o = await activeOffer(id);
  if (!o?.chosen_amount || !o.chosen_term) throw new UserError("Hãy chọn số tiền và kỳ hạn trước");
  const acc = await one<{ id: number; bank_code: string; account_number: string }>(
    pool, "SELECT * FROM disbursement_account WHERE application_id = $1 ORDER BY id DESC LIMIT 1", [id]);
  if (!acc || !(await one(pool, "SELECT 1 FROM disbursement_account WHERE id = $1 AND status = 'VERIFIED'", [acc.id])))
    throw new UserError("Hãy xác minh tài khoản nhận tiền trước (BR-SG-03)");

  const installment = monthlyInstallment(o.chosen_amount, o.annual_rate, o.chosen_term);
  const no = await one<{ n: string }>(pool, "SELECT 'HD-' || lpad(nextval('contract_no')::text, 6, '0') AS n");
  const contractId = no!.n;
  const content = {
    contractId, template: CONTRACT_TEMPLATE, borrower: { name: a.full_name, idNumber: a.id_number },
    principal: o.chosen_amount, termMonths: o.chosen_term, annualRate: o.annual_rate, installment,
    account: { bankCode: acc.bank_code, accountNumber: acc.account_number },
  };
  const documentHash = createHash("sha256").update(JSON.stringify(content)).digest("hex");
  const env = await esign
    .create({ contractId, documentHash, templateVersion: CONTRACT_TEMPLATE, signer: { fullName: a.full_name!, idNumber: a.id_number!, phone: a.phone } })
    .catch(() => {
      throw new UserError("Chưa tạo được hợp đồng, vui lòng thử lại sau");
    });
  await pool.query(
    `INSERT INTO contract (id, application_id, offer_id, disbursement_account_id, principal, term_months, annual_rate,
       installment_amount, template_version, document_hash, envelope_id, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'PENDING_SIGNATURE')`,
    [contractId, id, o.id, acc.id, o.chosen_amount, o.chosen_term, o.annual_rate, installment, CONTRACT_TEMPLATE, documentHash, env.envelopeId],
  );
  await audit(pool, id, customer(a), "CONTRACT_CREATED", { contractId, envelopeId: env.envelopeId });
  return contractId;
}

interface ContractRow { id: string; envelope_id: string; disclosure_ack_at: Date | null; status: string }
const contractOf = (id: string) => one<ContractRow>(pool, "SELECT * FROM contract WHERE application_id = $1", [id]);

function esignError(e: unknown): never {
  if (e instanceof IntegrationError) {
    const left = (e.body as { attemptsLeft?: number })?.attemptsLeft;
    if (e.code === "OTP_INVALID") throw new UserError(left ? `Mã OTP không đúng, còn ${left} lần nhập` : "Mã OTP không đúng, hãy lấy mã mới", "otp");
    if (e.code === "OTP_EXPIRED") throw new UserError("Mã OTP đã hết hiệu lực, hãy lấy mã mới", "otp");
    if (e.code === "OTP_LIMIT_REACHED") throw new UserError("Bạn đã lấy quá số lần OTP cho phép, hợp đồng tạm khóa 24 giờ", "otp");
  }
  throw new UserError("Dịch vụ ký đang bận, vui lòng thử lại sau");
}

export async function requestSignOtp(id: string, disclosureAcknowledged: boolean) {
  const a = await mustLoad(id, "OFFERED");
  if (!disclosureAcknowledged) throw new UserError("Hãy xác nhận đã đọc hợp đồng trước (C-06)");
  const k = await contractOf(id);
  if (!k) throw new UserError("Chưa có hợp đồng");
  if (!k.disclosure_ack_at) await pool.query("UPDATE contract SET disclosure_ack_at = now() WHERE id = $1", [k.id]);
  const r = await esign.sendOtp(k.envelope_id).catch(esignError);
  await audit(pool, id, customer(a), "SIGN_OTP_SENT", { otpTransactionId: r.otpTransactionId });
  return { sentTo: r.sentTo, otpRequestsLeft: r.otpRequestsLeft };
}

export async function signContract(id: string, otp: string, deviceId: string, ipAddress: string) {
  const a = await mustLoad(id, "OFFERED");
  const o = await activeOffer(id);
  if (!o || o.expires_at < new Date()) throw new UserError("Đề nghị đã hết hạn (BR-SG-03)");
  const k = await contractOf(id);
  if (!k?.disclosure_ack_at) throw new UserError("Hãy xác nhận đã đọc hợp đồng trước (C-06)");
  await esign.sign(k.envelope_id, { otp, disclosureAcknowledgedAt: k.disclosure_ack_at.toISOString(), deviceId, ipAddress }).catch(esignError);
  // Xác nhận lại với nhà cung cấp trước khi ghi nhận đã ký.
  const env = await esign.get(k.envelope_id);
  if (env.status !== "SIGNED" || !env.evidence) throw new UserError("Chưa xác nhận được chữ ký, vui lòng thử lại");
  await tx(async (c) => {
    await c.query(
      "UPDATE contract SET status = 'SIGNED', signed_at = $2, signed_document_hash = $3, otp_transaction_id = $4 WHERE id = $1",
      [k.id, env.signedAt, env.signedDocumentHash, env.evidence!.otpTransactionId],
    );
    await c.query("UPDATE offer SET status = 'ACCEPTED' WHERE id = $1", [o.id]);
    await transition(c, id, "SIGNED", customer(a), "CONTRACT_SIGNED", { contractId: k.id, envelopeId: k.envelope_id });
    await notify(c, id, "TB-06");
  });
  after(() => runDisbursement(id));
}

// ---------- Màn hình cần hiển thị

export type Screen = "SCR-02" | "SCR-03" | "SCR-04" | "SCR-05" | "SCR-06" | "SCR-07" | "SCR-08" | "SCR-09";

/** Trạng thái hồ sơ đổi thành màn hình. Không trả điểm, CIC hay mã rule cho khách (BR-GEN-03). */
export async function getView(id: string) {
  let a = await mustLoad(id);
  // BR-OF-05: đề nghị quá 7 ngày chưa ký thì hết hạn.
  if (a.status === "OFFERED") {
    const o = await activeOffer(id);
    if (o && o.expires_at < new Date()) {
      await tx(async (c) => {
        await c.query("UPDATE offer SET status = 'EXPIRED' WHERE id = $1", [o.id]);
        await transition(c, id, "EXPIRED", { type: "SYSTEM" }, "OFFER_EXPIRED");
      });
      a = await mustLoad(id);
    }
  }
  if (a.status === "ON_HOLD") after(() => retryOnHold(id));
  if (a.status === "DISBURSING") after(() => reconcilePayouts(id));

  const status = a.status as Status;
  const base = {
    id,
    status,
    label: CUSTOMER_LABEL[status],
    request: { amount: a.requested_amount, term: a.term_months, income: a.monthly_income },
    demoOtp: DEMO_OTP,
  };

  if (status === "DRAFT" || status === "EKYC_FAILED") {
    const consented = await one(pool, "SELECT 1 FROM consent WHERE application_id = $1 AND consent_type = 'BIOMETRIC'", [id]);
    if (!consented) return { ...base, screen: "SCR-02" as const, step: 1 };
    const attempts = await many<{ attempt_no: number; status: string; failure_reasons: string[] }>(
      pool, "SELECT attempt_no, status, failure_reasons FROM ekyc_attempt WHERE application_id = $1 ORDER BY attempt_no", [id]);
    const failed = attempts.filter((x) => x.status === "FAILED").length;
    return {
      ...base, screen: "SCR-03" as const, step: 2,
      ekyc: { failed, left: MAX_EKYC_ATTEMPTS - attempts.length, stopped: status === "EKYC_FAILED", lastReason: attempts.at(-1)?.failure_reasons[0] ?? null },
    };
  }
  if (status === "AWAITING_CIC_CONSENT") {
    const sent = await one(pool, "SELECT 1 FROM proto.otp_challenge WHERE application_id = $1 AND verified_at IS NULL", [id]);
    return { ...base, screen: "SCR-04" as const, step: 3, cic: { otpSent: !!sent, sentTo: maskPhone(a.phone) } };
  }
  if (status === "OFFERED") {
    const o = (await activeOffer(id))!;
    const offer = {
      approvedAmount: o.approved_amount, approvedTerm: o.approved_term, annualRate: o.annual_rate,
      chosenAmount: o.chosen_amount, chosenTerm: o.chosen_term, expiresAt: o.expires_at, fullName: a.full_name,
    };
    if (!o.chosen_amount) return { ...base, screen: "SCR-06" as const, step: 4, offer };
    const k = await one<{ id: string; principal: number; term_months: number; annual_rate: number; installment_amount: number; disclosure_ack_at: Date | null; bank_code: string; account_number: string }>(
      pool,
      `SELECT k.*, d.bank_code, d.account_number FROM contract k JOIN disbursement_account d ON d.id = k.disbursement_account_id
        WHERE k.application_id = $1`,
      [id],
    );
    if (!k) {
      const acc = await one<{ bank_code: string; account_number: string; account_name: string; status: string }>(
        pool, "SELECT * FROM disbursement_account WHERE application_id = $1 ORDER BY id DESC LIMIT 1", [id]);
      return {
        ...base, screen: "SCR-07" as const, step: 5, offer,
        account: acc?.status === "VERIFIED" ? { bankCode: acc.bank_code, last4: acc.account_number.slice(-4), accountName: acc.account_name } : null,
      };
    }
    const s = schedule(k.principal, k.annual_rate, k.term_months);
    return {
      ...base, screen: "SCR-08" as const, step: 6, offer,
      contract: {
        id: k.id, principal: k.principal, termMonths: k.term_months, annualRate: k.annual_rate, installment: k.installment_amount,
        totalPayable: s.totalPayable, template: CONTRACT_TEMPLATE, bankCode: k.bank_code, last4: k.account_number.slice(-4),
        acknowledged: !!k.disclosure_ack_at,
      },
    };
  }
  if (status === "DISBURSED") {
    const k = (await one<{ id: string; principal: number; term_months: number; installment_amount: number; bank_code: string; account_number: string; completed_at: Date }>(
      pool,
      `SELECT k.*, d.bank_code, d.account_number, p.completed_at FROM contract k
         JOIN disbursement_account d ON d.id = k.disbursement_account_id
         JOIN payout p ON p.contract_id = k.id AND p.status = 'SUCCEEDED' WHERE k.application_id = $1`,
      [id],
    ))!;
    return {
      ...base, screen: "SCR-09" as const, step: 6,
      disbursed: {
        contractId: k.id, amount: k.principal, termMonths: k.term_months, installment: k.installment_amount,
        bankCode: k.bank_code, last4: k.account_number.slice(-4), at: k.completed_at,
        firstDueDate: addMonths(k.completed_at, 1).toISOString().slice(0, 10),
      },
    };
  }
  // Màn hình chờ dùng chung (SCR-05): xét duyệt, từ chối, giải ngân, đã đóng.
  const kind: "rejected" | "expired" | "duplicate" | "closed" | "disbursing" | "reviewing" =
    status === "REJECTED" ? "rejected"
    : status === "EXPIRED" ? "expired"
    : status === "ABANDONED" && (await one(pool, "SELECT 1 FROM audit_log WHERE application_id = $1 AND action = 'DUPLICATE_OPEN_APPLICATION'", [id])) ? "duplicate"
    : status === "CANCELLED" || status === "ABANDONED" ? "closed"
    : ["SIGNED", "DISBURSING", "DISBURSEMENT_EXCEPTION"].includes(status) ? "disbursing"
    : "reviewing";
  const cooldownUntil = status === "REJECTED" ? addDays(a.updated_at, 30) : null;
  return { ...base, screen: "SCR-05" as const, step: 3, waiting: { kind, cooldownUntil } };
}

export type View = Awaited<ReturnType<typeof getView>>;
