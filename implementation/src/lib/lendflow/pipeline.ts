// Các bước hệ thống tự chạy sau khi trả lời khách (T-05, T-09, T-15 đến T-17 trong BPMN To-Be).
import { createHmac, timingSafeEqual } from "node:crypto";
import { many, one, pool, tx, type Db } from "../db";
import { decide, preCheck, type CicReport, type LumenExposure } from "../decision/engine";
import { RS_1_0 } from "../decision/ruleset";
import { cic, core, IntegrationError, payouts, scoring, type CicResponse, type PayoutStatus } from "../integrations";
import { activeRulesetId, addDays, notify } from "./common";
import { audit, transition, type Actor } from "./status";

const SYSTEM: Actor = { type: "SYSTEM" };
/** D-08, BR-DB-04: lệnh đầu cộng tối đa 2 lần gửi lại. */
const MAX_PAYOUT_ATTEMPTS = 3;

export interface AppRow {
  id: string;
  customer_id: number | null;
  phone: string;
  device_id: string;
  requested_amount: number;
  term_months: number;
  monthly_income: number;
  status: string;
  submitted_at: Date | null;
  created_at: Date;
  updated_at: Date;
  id_number: string | null;
  full_name: string | null;
  date_of_birth: Date | null;
}

export async function loadApp(db: Db, id: string): Promise<AppRow | null> {
  return one<AppRow>(
    db,
    `SELECT a.*, c.id_number, c.full_name, c.date_of_birth
       FROM application a LEFT JOIN customer c ON c.id = a.customer_id WHERE a.id = $1`,
    [id],
  );
}

const toApplication = (a: AppRow) => ({
  applicationDate: a.submitted_at ?? new Date(),
  dateOfBirth: a.date_of_birth!,
  monthlyIncome: a.monthly_income,
  requestedAmount: a.requested_amount,
  termMonths: a.term_months,
});

async function saveHits(db: Db, decisionId: number, codes: string[]) {
  for (const code of [...new Set(codes)]) {
    await db.query("INSERT INTO decision_rule_hit (decision_id, rule_code) VALUES ($1,$2)", [decisionId, code]);
  }
}

// ---------- T-05: sàng lọc (bảng D1)

export async function runScreening(id: string) {
  const a = await loadApp(pool, id);
  if (!a || a.status !== "SCREENING") return;

  let exposure: { outstandingBalance: number; monthlyInstallment: number; maxDaysPastDue: number };
  try {
    exposure = await core.exposure(a.id_number!);
  } catch (e) {
    // D-09: core không phản hồi thì hồ sơ chờ, không từ chối và không bỏ qua KO-03, KO-04.
    await tx((c) => transition(c, id, "ON_HOLD", SYSTEM, "CORE_EXPOSURE_FAILED", { code: (e as IntegrationError).code }));
    return;
  }

  await tx(async (c) => {
    const snap = await one<{ id: number }>(
      c,
      `INSERT INTO exposure_snapshot (application_id, outstanding_balance, monthly_installment, max_days_past_due)
       VALUES ($1,$2,$3,$4) RETURNING id`,
      [id, exposure.outstandingBalance, exposure.monthlyInstallment, exposure.maxDaysPastDue],
    );

    // BR-EL-05: cùng số điện thoại hoặc thiết bị với hồ sơ của số CCCD khác.
    const matches = await many<{ id: string; phone: string; device_id: string }>(
      c,
      `SELECT o.id, o.phone, o.device_id FROM application o JOIN customer oc ON oc.id = o.customer_id
        WHERE o.id <> $1 AND oc.id_number <> $2 AND (o.phone = $3 OR o.device_id = $4)`,
      [id, a.id_number, a.phone, a.device_id],
    );
    for (const m of matches) {
      if (m.phone === a.phone)
        await c.query("INSERT INTO duplicate_flag (application_id, flag_type, matched_application_id) VALUES ($1,'PHONE',$2)", [id, m.id]);
      if (m.device_id === a.device_id)
        await c.query("INSERT INTO duplicate_flag (application_id, flag_type, matched_application_id) VALUES ($1,'DEVICE',$2)", [id, m.id]);
    }

    // BR-EL-04: lần bị từ chối gần nhất của cùng khách hàng.
    const last = await one<{ at: Date | null }>(
      c,
      "SELECT max(updated_at) AS at FROM application WHERE customer_id = $1 AND id <> $2 AND status = 'REJECTED'",
      [a.customer_id, id],
    );

    const lumen: LumenExposure = { ...exposure, lastRejectedAt: last?.at ?? null };
    const pre = preCheck(toApplication(a), lumen, RS_1_0);
    const decision = await one<{ id: number }>(
      c,
      `INSERT INTO credit_decision (application_id, ruleset_version_id, stage, outcome, exposure_snapshot_id)
       VALUES ($1,$2,'SCREENING',$3,$4) RETURNING id`,
      [id, await activeRulesetId(c), pre.passed ? "PASSED_SCREENING" : "AUTO_REJECTED", snap!.id],
    );
    await saveHits(c, decision!.id, pre.knockouts);

    if (pre.passed) {
      await transition(c, id, "AWAITING_CIC_CONSENT", SYSTEM, "SCREENING_PASSED");
      await notify(c, id, "TB-02");
    } else {
      await transition(c, id, "REJECTED", SYSTEM, "SCREENING_REJECTED", { rules: pre.knockouts });
      await notify(c, id, "TB-03");
    }
  });
}

/** D-09: hồ sơ ON_HOLD được thử lại; gọi khi khách đang mở màn hình chờ. */
export async function retryOnHold(id: string) {
  const moved = await tx(async (c) => {
    const r = await one<{ status: string; updated_at: Date }>(c, "SELECT status, updated_at FROM application WHERE id = $1 FOR UPDATE", [id]);
    if (r?.status !== "ON_HOLD" || Date.now() - r.updated_at.getTime() < 15_000) return false;
    await transition(c, id, "SCREENING", SYSTEM, "CORE_EXPOSURE_RETRY");
    return true;
  });
  if (moved) await runScreening(id);
}

// ---------- T-09: quyết định tự động (bảng D2–D5)

function toCicReport(r: { has_record: boolean; worst_current_debt_group: number | null; active_lender_count: number; had_bad_debt_36m: boolean; total_outstanding: number } | null): CicReport {
  if (!r) return { status: "ERROR" };
  if (!r.has_record) return { status: "NO_RECORD" };
  return {
    status: "RECORD",
    worstCurrentDebtGroup: r.worst_current_debt_group ?? 1,
    activeLenderCount: r.active_lender_count,
    totalOutstanding: r.total_outstanding,
    hadGroup3to5In36Months: r.had_bad_debt_36m,
  };
}

export interface CicRow {
  id: number;
  has_record: boolean;
  worst_current_debt_group: number | null;
  active_lender_count: number;
  had_bad_debt_36m: boolean;
  total_outstanding: number;
}

async function obtainCic(a: AppRow): Promise<CicRow | null> {
  // BR-CR-05: dùng lại báo cáo của cùng khách hàng trong 7 ngày.
  const reuse = await one<CicRow>(
    pool,
    `SELECT r.* FROM cic_report r JOIN application x ON x.id = r.application_id
      WHERE x.customer_id = $1 AND r.queried_at > now() - interval '7 days' ORDER BY r.queried_at DESC LIMIT 1`,
    [a.customer_id],
  );
  if (reuse) {
    await audit(pool, a.id, SYSTEM, "CIC_REUSED", { cicReportId: reuse.id });
    return reuse;
  }
  const consent = await one<{ id: number; consented_at: Date }>(
    pool,
    "SELECT id, consented_at FROM consent WHERE application_id = $1 AND consent_type = 'CIC' ORDER BY id DESC LIMIT 1",
    [a.id],
  );
  if (!consent) throw new Error("Chưa có đồng ý tra CIC (BR-CR-01)");
  let r: CicResponse;
  try {
    r = await cic.report({
      applicationId: a.id,
      idNumber: a.id_number!,
      fullName: a.full_name!,
      dateOfBirth: a.date_of_birth!.toISOString().slice(0, 10),
      consentId: String(consent.id),
      consentAt: consent.consented_at.toISOString(),
    });
  } catch (e) {
    // D-03: CIC lỗi thì chuyển thẩm định (RF-07), không từ chối.
    await audit(pool, a.id, SYSTEM, "CIC_FAILED", { code: (e as IntegrationError).code });
    return null;
  }
  return one<CicRow>(
    pool,
    `INSERT INTO cic_report (application_id, report_id, consent_id, has_record, worst_current_debt_group,
       active_lender_count, had_bad_debt_36m, total_outstanding, queried_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [a.id, r.reportId, consent.id, r.hasRecord, r.worstCurrentDebtGroup, r.activeLenderCount, r.hadBadDebtLast36Months, r.totalOutstanding, r.queriedAt],
  );
}

export async function latestExposure(db: Db, id: string) {
  return one<{ id: number; outstanding_balance: number; monthly_installment: number; max_days_past_due: number }>(
    db, "SELECT * FROM exposure_snapshot WHERE application_id = $1 ORDER BY id DESC LIMIT 1", [id]);
}

type Evaluation = Awaited<ReturnType<typeof evaluate>>;

/** D2 đến D5: tra CIC, chấm điểm, chạy decision table. Không ghi quyết định. */
async function evaluate(a: AppRow) {
  const id = a.id;
  const snap = (await latestExposure(pool, id))!;
  const lumen: LumenExposure = {
    outstandingBalance: snap.outstanding_balance,
    monthlyInstallment: snap.monthly_installment,
    maxDaysPastDue: snap.max_days_past_due,
  };
  const cicRow = await obtainCic(a);
  const cicReport = toCicReport(cicRow);

  // Nguyên tắc 4 của API spec: dịch vụ chấm điểm chỉ nhận biến, không nhận định danh.
  let scoreRow: { id: number; score: number } | null = null;
  try {
    const s = await scoring.score(id, {
      monthlyIncome: a.monthly_income,
      requestedAmount: a.requested_amount,
      termMonths: a.term_months,
      lumenOutstanding: lumen.outstandingBalance,
      lumenMaxDaysPastDue: lumen.maxDaysPastDue,
      cicHasRecord: cicRow ? cicRow.has_record : null,
      cicWorstDebtGroup: cicRow?.worst_current_debt_group ?? null,
      cicActiveLenderCount: cicRow?.active_lender_count ?? null,
    });
    scoreRow = await one(
      pool,
      "INSERT INTO credit_score (application_id, score, model_version, reason_codes) VALUES ($1,$2,$3,$4) RETURNING id, score",
      [id, s.score, s.modelVersion, s.reasonCodes],
    );
  } catch (e) {
    await audit(pool, id, SYSTEM, "SCORING_FAILED", { code: (e as IntegrationError).code });
  }

  const duplicate = await one(pool, "SELECT 1 FROM duplicate_flag WHERE application_id = $1 LIMIT 1", [id]);
  const result = decide({ application: toApplication(a), lumen, duplicateFlag: !!duplicate, cic: cicReport, score: scoreRow?.score ?? null }, RS_1_0);
  return { snap, cicRow, scoreRow, result };
}

/** Ghi quyết định tự động và chuyển trạng thái. Hồ sơ đang ở UNDER_DECISION, hoặc REFERRED khi thẩm định viên chạy lại (US-15). */
async function recordAutomated(c: Db, a: AppRow, ev: Evaluation, actor: Actor) {
  const { snap, cicRow, scoreRow, result } = ev;
  const id = a.id;
  const outcome = { AUTO_APPROVE: "AUTO_APPROVED", AUTO_REJECT: "AUTO_REJECTED", REFER: "REFERRED" }[result.outcome];
  const L = result.limit;
  const rerun = a.status === "REFERRED";
  const d = await one<{ id: number }>(
    c,
    `INSERT INTO credit_decision (application_id, ruleset_version_id, stage, outcome, exposure_snapshot_id, cic_report_id,
       credit_score_id, credit_limit, approved_amount, approved_term, annual_rate, dti_now, dti_after)
     VALUES ($1,$2,'AUTOMATED',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [id, await activeRulesetId(c), outcome, snap.id, cicRow?.id ?? null, scoreRow?.id ?? null,
     L?.creditLimit ?? null, L?.approvedAmount ?? null, L ? a.term_months : null, L?.annualRate ?? null,
     result.dtiNow, L?.dtiAfter ?? null],
  );
  await saveHits(c, d!.id, [result.decisiveCode, ...result.referReasons]);
  const closeTask = () => c.query("UPDATE underwriting_task SET status = 'CLOSED', closed_at = now() WHERE application_id = $1", [id]);

  if (result.outcome === "AUTO_APPROVE") {
    await c.query(
      `INSERT INTO offer (application_id, decision_id, approved_amount, approved_term, annual_rate, status, expires_at)
       VALUES ($1,$2,$3,$4,$5,'ACTIVE',$6)`,
      [id, d!.id, L!.approvedAmount, a.term_months, L!.annualRate, addDays(new Date(), 7)],
    );
    if (rerun) await closeTask();
    await transition(c, id, "OFFERED", actor, "AUTO_APPROVED", { rule: result.decisiveCode });
    await notify(c, id, "TB-04");
  } else if (result.outcome === "AUTO_REJECT") {
    if (rerun) await closeTask();
    await transition(c, id, "REJECTED", actor, "AUTO_REJECTED", { rule: result.decisiveCode });
    await notify(c, id, "TB-03");
  } else if (rerun) {
    // US-15 AC-1: vẫn chuyển thẩm định thì ở lại với thẩm định viên, kèm lý do mới.
    await audit(c, id, actor, "RERUN_REFERRED", { rules: result.referReasons });
  } else {
    await c.query("INSERT INTO underwriting_task (application_id, status) VALUES ($1,'OPEN')", [id]);
    await transition(c, id, "REFERRED", actor, "REFERRED", { rules: result.referReasons });
    await notify(c, id, "TB-05");
  }
}

export async function runDecision(id: string) {
  const a = await loadApp(pool, id);
  if (!a || a.status !== "UNDER_DECISION") return;
  const ev = await evaluate(a);
  await tx((c) => recordAutomated(c, a, ev, SYSTEM));
}

/** US-15: thẩm định viên chạy lại tra CIC và chấm điểm cho hồ sơ RF-07. Trả kết quả mới; vẫn thiếu dữ liệu thì trả null. */
export async function rerunDecision(a: AppRow, actor: Actor) {
  const ev = await evaluate(a);
  if (ev.result.referReasons.includes("RF-07")) {
    await audit(pool, a.id, actor, "RERUN_FAILED", { cic: !!ev.cicRow, score: !!ev.scoreRow });
    return null;
  }
  await tx((c) => recordAutomated(c, a, ev, actor));
  return ev.result;
}

// ---------- T-15 đến T-17: tạo khoản vay và giải ngân

interface ContractRow {
  id: string;
  application_id: string;
  principal: number;
  term_months: number;
  annual_rate: number;
  installment_amount: number;
  disbursement_account_id: number;
  bank_code: string;
  account_number: string;
  account_name: string;
}

const loadContract = (db: Db, id: string) =>
  one<ContractRow>(
    db,
    `SELECT k.*, d.bank_code, d.account_number, d.account_name
       FROM contract k JOIN disbursement_account d ON d.id = k.disbursement_account_id WHERE k.application_id = $1`,
    [id],
  );

async function toException(id: string, action: string, details: Record<string, unknown>) {
  await tx(async (c) => {
    await transition(c, id, "DISBURSEMENT_EXCEPTION", SYSTEM, action, details);
    await notify(c, id, "TB-09");
  });
}

export async function runDisbursement(id: string) {
  const a = await loadApp(pool, id);
  if (a?.status === "SIGNED") await createLoanAndPay(a);
}

/**
 * T-16 rồi T-17. Gọi sau khi ký (SIGNED) hoặc khi Vận hành bấm Thử lại (đã chuyển về DISBURSING, US-23 AC-5).
 * Khóa idempotency tạo khoản vay là mã hợp đồng, nên thử lại không tạo khoản vay thứ hai (Q-17).
 */
export async function createLoanAndPay(a: AppRow) {
  const id = a.id;
  const k = (await loadContract(pool, id))!;

  // BR-DB-03: kiểm tra lại tổng dư nợ ngay trước khi tạo khoản vay.
  try {
    const e = await core.exposure(a.id_number!);
    if (e.outstandingBalance + k.principal > RS_1_0.maxTotalExposureAtLumen)
      return toException(id, "EXPOSURE_RECHECK_FAILED", { outstanding: e.outstandingBalance, principal: k.principal });
  } catch (e) {
    return toException(id, "CORE_EXPOSURE_FAILED", { code: (e as IntegrationError).code });
  }

  let loanId: string;
  try {
    const loan = await core.createLoan(k.id, {
      contractId: k.id,
      customer: { idNumber: a.id_number, fullName: a.full_name },
      principal: k.principal,
      annualRate: k.annual_rate,
      termMonths: k.term_months,
      disbursementAccount: { bankCode: k.bank_code, accountNumber: k.account_number },
    });
    loanId = loan.loanId;
  } catch (e) {
    return toException(id, "CORE_LOAN_FAILED", { code: (e as IntegrationError).code });
  }

  await tx(async (c) => {
    await c.query(
      "INSERT INTO loan (contract_id, core_loan_id, status) VALUES ($1,$2,'PENDING_DISBURSEMENT') ON CONFLICT (contract_id) DO NOTHING",
      [k.id, loanId],
    );
    if (a.status === "SIGNED") await transition(c, id, "DISBURSING", SYSTEM, "LOAN_CREATED", { coreLoanId: loanId });
    else await audit(c, id, SYSTEM, "LOAN_CREATED", { coreLoanId: loanId });
  });
  await sendPayout(id, 1, k.disbursement_account_id);
}

/** Gửi lệnh chi số attemptNo tới tài khoản accountId (lệnh tự gửi lại dùng tài khoản của lệnh trước; Vận hành có thể đổi tài khoản). */
export async function sendPayout(id: string, attemptNo: number, accountId: number) {
  const k = (await loadContract(pool, id))!;
  const acc = (await one<{ bank_code: string; account_number: string; account_name: string }>(
    pool, "SELECT bank_code, account_number, account_name FROM disbursement_account WHERE id = $1", [accountId]))!;
  const loan = (await one<{ core_loan_id: string }>(pool, "SELECT core_loan_id FROM loan WHERE contract_id = $1", [k.id]))!;
  const payoutId = `${k.id}-${attemptNo}`;
  await pool.query(
    `INSERT INTO payout (id, contract_id, attempt_no, amount, disbursement_account_id, status)
     VALUES ($1,$2,$3,$4,$5,'PROCESSING') ON CONFLICT (id) DO NOTHING`,
    [payoutId, k.id, attemptNo, k.principal, accountId],
  );
  await audit(pool, id, SYSTEM, "PAYOUT_SENT", { payoutId, amount: k.principal, account: "••••" + acc.account_number.slice(-4) });
  try {
    await payouts.send({
      payoutId,
      loanId: loan.core_loan_id,
      amount: k.principal, // BR-DB-02
      beneficiary: { bankCode: acc.bank_code, accountNumber: acc.account_number, accountName: acc.account_name },
      narrative: `Giai ngan hop dong ${k.id}`,
    });
  } catch (e) {
    const err = e as IntegrationError;
    // D-08: hết thời gian chờ thì chưa rõ kết quả; giữ PROCESSING và tra lại bằng GET, không gửi lệnh mới.
    if (err.retryable) {
      await audit(pool, id, SYSTEM, "PAYOUT_UNKNOWN", { payoutId, code: err.code });
      return;
    }
    await applyPayoutResult({ payoutId, status: "FAILED", failureCode: err.code, retryable: false, bankReference: null });
  }
}

/** Ghi kết quả một lệnh chi; lệnh đã có kết quả cuối thì bỏ qua (webhook đến hai lần). */
export async function applyPayoutResult(p: PayoutStatus) {
  if (p.status === "PROCESSING") return;
  const row = await tx(async (c) => {
    const r = await one<{ contract_id: string; attempt_no: number; status: string; disbursement_account_id: number; application_id: string; core_loan_id: string }>(
      c,
      `SELECT p.contract_id, p.attempt_no, p.status, p.disbursement_account_id, k.application_id, l.core_loan_id
         FROM payout p JOIN contract k ON k.id = p.contract_id JOIN loan l ON l.contract_id = k.id
        WHERE p.id = $1 FOR UPDATE OF p`,
      [p.payoutId],
    );
    if (!r || r.status !== "PROCESSING") return null;
    await c.query(
      "UPDATE payout SET status = $2, failure_code = $3, retryable = $4, bank_reference = $5, completed_at = now() WHERE id = $1",
      [p.payoutId, p.status, p.failureCode, p.status === "FAILED" ? !!p.retryable : null, p.bankReference],
    );
    return r;
  });
  if (!row) return;
  const id = row.application_id;

  if (p.status === "SUCCEEDED") {
    // D-11: chỉ kích hoạt khoản vay trên core khi tiền đã đến tài khoản khách.
    await core.activate(row.core_loan_id).catch((e) => audit(pool, id, SYSTEM, "CORE_ACTIVATION_FAILED", { code: e.code }));
    await tx(async (c) => {
      await c.query("UPDATE loan SET status = 'ACTIVE', activated_at = now() WHERE contract_id = $1", [row.contract_id]);
      await transition(c, id, "DISBURSED", SYSTEM, "PAYOUT_SUCCEEDED", { payoutId: p.payoutId, bankReference: p.bankReference });
      await notify(c, id, "TB-07");
    });
    return;
  }

  // BR-DB-04: lỗi tạm thời thì tự gửi lại tối đa 2 lần, còn lại chuyển Vận hành.
  // Lệnh Vận hành gửi lại cũng đánh số tiếp, nên từ lệnh thứ 3 trở đi lỗi là quay về Vận hành.
  if (p.retryable && row.attempt_no < MAX_PAYOUT_ATTEMPTS) {
    await audit(pool, id, SYSTEM, "PAYOUT_RETRY", { payoutId: p.payoutId, failureCode: p.failureCode });
    await sendPayout(id, row.attempt_no + 1, row.disbursement_account_id);
  } else {
    await toException(id, "PAYOUT_FAILED", { payoutId: p.payoutId, failureCode: p.failureCode });
  }
}

/** Tra lại lệnh đang PROCESSING quá lâu (D-08), gọi khi khách đang mở màn hình chờ. */
export async function reconcilePayouts(id: string) {
  const stale = await many<{ id: string }>(
    pool,
    `SELECT p.id FROM payout p JOIN contract k ON k.id = p.contract_id
      WHERE k.application_id = $1 AND p.status = 'PROCESSING' AND p.sent_at < now() - interval '10 seconds'`,
    [id],
  );
  for (const s of stale) {
    const st = await payouts.get(s.id).catch(() => null);
    if (st) await applyPayoutResult(st);
  }
}

// ---------- Webhook cổng giải ngân

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET ?? "sandbox-webhook-secret";
const WEBHOOK_TOLERANCE_S = 300;

export function verifySignature(body: string, timestamp: string | null, signature: string | null) {
  if (!timestamp || !signature) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > WEBHOOK_TOLERANCE_S) return false;
  const expected = createHmac("sha256", WEBHOOK_SECRET).update(`${timestamp}.${body}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Trả false nếu sự kiện đã nhận trước đó. */
export async function handlePayoutEvent(event: { eventId: string; type: string; payoutId: string }) {
  const inserted = await pool.query(
    "INSERT INTO webhook_event (event_id, source, event_type, payload) VALUES ($1,'PAYOUT',$2,$3) ON CONFLICT DO NOTHING",
    [event.eventId, event.type, event],
  );
  if (inserted.rowCount === 0) return false;
  // Không tin nội dung webhook: tra lại trạng thái lệnh trước khi ghi nhận (api-spec INT-07).
  const st = await payouts.get(event.payoutId);
  await applyPayoutResult(st);
  await pool.query("UPDATE webhook_event SET processed_at = now() WHERE event_id = $1", [event.eventId]);
  return true;
}
