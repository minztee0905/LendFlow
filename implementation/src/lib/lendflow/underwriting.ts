// Web nội bộ cho Thẩm định viên: SCR-10 hàng đợi, SCR-11 thẩm định hồ sơ (US-12 đến US-15).
import { many, one, pool, tx, type Db } from "../db";
import { classifyCic, computeLimit, scoreBand, type CicReport, type LumenExposure } from "../decision/engine";
import { addMonths, ageAt, monthlyInstallment } from "../decision/finance";
import { RS_1_0 } from "../decision/ruleset";
import { addDays, activeRulesetId, last4, maskPhone, notify, UserError } from "./common";
import type { Staff } from "./http";
import { ekyc } from "../integrations";
import { loadApp, rerunDecision, type AppRow } from "./pipeline";
import { APPROVE_REASONS, REFER_REASONS, REJECT_REASONS } from "./reasons";
import { audit, transition, type Actor } from "./status";

const actorOf = (s: Staff): Actor => ({ type: "STAFF", id: s.id });

interface TaskRow {
  id: number;
  application_id: string;
  assignee_id: number | null;
  status: "OPEN" | "IN_PROGRESS" | "PENDING_SECOND_APPROVAL" | "CLOSED";
  first_approver_id: number | null;
  second_approver_id: number | null;
  created_at: Date;
}

// ---------- SCR-10 (US-12 AC-1)

export type QueueFilter = "all" | "unassigned" | "mine" | "second";

export async function queue(staff: Staff, filter: QueueFilter) {
  const rows = await many<{
    id: string; full_name: string; requested_amount: number; term_months: number; status: string;
    task_status: string; assignee: string | null; assignee_id: number | null; first_approver_id: number | null;
    created_at: Date; rules: string[];
  }>(
    pool,
    `SELECT a.id, c.full_name, a.requested_amount, a.term_months, a.status,
            t.status AS task_status, u.full_name AS assignee, t.assignee_id, t.first_approver_id, t.created_at,
            (SELECT array_agg(h.rule_code ORDER BY h.rule_code) FROM decision_rule_hit h
              WHERE h.decision_id = (SELECT max(d.id) FROM credit_decision d WHERE d.application_id = a.id AND d.stage = 'AUTOMATED' AND d.outcome = 'REFERRED')
                AND h.rule_code LIKE 'RF-%') AS rules
       FROM underwriting_task t
       JOIN application a ON a.id = t.application_id
       JOIN customer c ON c.id = a.customer_id
       LEFT JOIN staff_user u ON u.id = t.assignee_id
      WHERE t.status <> 'CLOSED'
      ORDER BY t.created_at`,
  );
  const counts = {
    all: rows.length,
    unassigned: rows.filter((r) => r.task_status === "OPEN").length,
    mine: rows.filter((r) => r.assignee_id === staff.id).length,
    second: rows.filter((r) => r.task_status === "PENDING_SECOND_APPROVAL").length,
  };
  const shown = rows.filter((r) =>
    filter === "unassigned" ? r.task_status === "OPEN"
    : filter === "mine" ? r.assignee_id === staff.id
    : filter === "second" ? r.task_status === "PENDING_SECOND_APPROVAL"
    : true);
  return {
    counts,
    items: shown.map((r) => ({
      id: r.id, fullName: r.full_name, amount: r.requested_amount, term: r.term_months,
      taskStatus: r.task_status, assignee: r.assignee, waitingSince: r.created_at,
      rules: (r.rules ?? []).map((code) => ({ code, text: REFER_REASONS[code] })),
    })),
  };
}

// ---------- Dữ liệu nền cho thẩm định: lần quyết định tự động gần nhất

async function basis(db: Db, id: string) {
  const d = await one<{ id: number; exposure_snapshot_id: number; cic_report_id: number | null; credit_score_id: number | null; dti_now: number }>(
    db, "SELECT * FROM credit_decision WHERE application_id = $1 AND stage = 'AUTOMATED' ORDER BY id DESC LIMIT 1", [id]);
  if (!d) throw new UserError("Hồ sơ chưa có kết quả tự động");
  const snap = (await one<{ outstanding_balance: number; monthly_installment: number; max_days_past_due: number; queried_at: Date }>(
    db, "SELECT * FROM exposure_snapshot WHERE id = $1", [d.exposure_snapshot_id]))!;
  const cicRow = d.cic_report_id
    ? await one<{ report_id: string; has_record: boolean; worst_current_debt_group: number | null; active_lender_count: number; had_bad_debt_36m: boolean; total_outstanding: number; queried_at: Date }>(
        db, "SELECT * FROM cic_report WHERE id = $1", [d.cic_report_id])
    : null;
  const score = d.credit_score_id
    ? await one<{ score: number; model_version: string; reason_codes: string[] }>(db, "SELECT * FROM credit_score WHERE id = $1", [d.credit_score_id])
    : null;
  // Lý do chuyển lấy từ lần chuyển thẩm định gần nhất; sau khi chạy lại mà tự động duyệt hay từ chối thì vẫn hiện lý do cũ.
  const rules = (await many<{ rule_code: string }>(
    db,
    `SELECT rule_code FROM decision_rule_hit WHERE rule_code LIKE 'RF-%' AND decision_id =
       (SELECT max(id) FROM credit_decision WHERE application_id = $1 AND stage = 'AUTOMATED' AND outcome = 'REFERRED') ORDER BY rule_code`,
    [id])).map((r) => r.rule_code);
  const lumen: LumenExposure = {
    outstandingBalance: snap.outstanding_balance, monthlyInstallment: snap.monthly_installment, maxDaysPastDue: snap.max_days_past_due,
  };
  const cic: CicReport = !cicRow ? { status: "ERROR" }
    : !cicRow.has_record ? { status: "NO_RECORD" }
    : { status: "RECORD", worstCurrentDebtGroup: cicRow.worst_current_debt_group ?? 1, activeLenderCount: cicRow.active_lender_count, totalOutstanding: cicRow.total_outstanding, hadGroup3to5In36Months: cicRow.had_bad_debt_36m };
  const band = scoreBand(score?.score ?? null, RS_1_0);
  return { decision: d, snap, cicRow, score, rules, lumen, cic, band, cicClass: classifyCic(cic, RS_1_0) };
}

type Basis = Awaited<ReturnType<typeof basis>>;

/** Hạn mức D4 cho kỳ hạn thẩm định viên chọn (BR-CR-07, US-13 AC-3). Thiếu CIC thì không tính (A-34). */
function limitFor(a: AppRow, b: Basis, term: number) {
  if (b.cicClass === "MISSING" || !["A", "B", "C", "D"].includes(b.band)) return null;
  return computeLimit(b.band as "A" | "B" | "C" | "D", a.monthly_income, a.requested_amount, term, b.lumen, b.cic, RS_1_0);
}

function checkTerm(a: AppRow, term: number) {
  if (!Number.isInteger(term) || term < 6 || term > a.term_months)
    throw new UserError(`Kỳ hạn từ 6 đến ${a.term_months} tháng (chỉ được rút ngắn)`, "term");
  if (ageAt(a.date_of_birth!, addMonths(new Date(), term)) > RS_1_0.maxAgeAtMaturity)
    throw new UserError("Kỳ hạn này làm tuổi khi trả xong vượt 60", "term");
}

/** Hạn mức và kỳ trả cho kỳ hạn, số tiền đang nhập trên SCR-11. */
export async function limitQuote(id: string, term: number, amount: number) {
  const a = (await loadApp(pool, id))!;
  checkTerm(a, term);
  const L = limitFor(a, await basis(pool, id), term);
  if (!L) throw new UserError("Chưa có hạn mức, cần chạy lại tra CIC và chấm điểm", "term");
  const error = amountError(a, L.creditLimit, amount);
  const installment = error ? null : monthlyInstallment(amount, L.annualRate, term);
  return {
    creditLimit: L.creditLimit, annualRate: L.annualRate, installment, error,
    dtiAfter: installment == null ? null : (L.obligationNow + installment) / a.monthly_income,
  };
}

/** BR-CR-07: không vượt hạn mức D4; PF-10: không vượt số khách đề nghị, như D4 lấy min(đề nghị, hạn mức). */
function amountError(a: AppRow, creditLimit: number, amount: number) {
  if (!Number.isInteger(amount) || amount < RS_1_0.minLoanAmount) return "Tối thiểu 10.000.000 đ";
  if (amount > creditLimit) return `Vượt hạn mức ${creditLimit.toLocaleString("vi-VN")} đ`;
  if (amount > a.requested_amount) return `Vượt số tiền khách đề nghị ${a.requested_amount.toLocaleString("vi-VN")} đ`;
  return null;
}

// ---------- SCR-11 (US-12 AC-2, AC-3)

async function loadTask(db: Db, id: string, lock = false) {
  return one<TaskRow>(db, `SELECT * FROM underwriting_task WHERE application_id = $1${lock ? " FOR UPDATE" : ""}`, [id]);
}

export async function openCase(id: string, staff: Staff) {
  // BR-CR-06: chỉ hồ sơ đã chuyển thẩm định mới có trên web thẩm định.
  let t = await loadTask(pool, id);
  if (!t) throw new UserError("Không tìm thấy hồ sơ trong hàng đợi thẩm định");

  // Mở hồ sơ chưa ai nhận thì hồ sơ được gán cho người mở (SCR-10). Rủi ro chỉ xem.
  if (t.status === "OPEN" && staff.role === "UNDERWRITER") {
    await tx(async (c) => {
      const r = await c.query(
        "UPDATE underwriting_task SET assignee_id = $2, status = 'IN_PROGRESS' WHERE application_id = $1 AND status = 'OPEN'",
        [id, staff.id]);
      if (r.rowCount) await audit(c, id, actorOf(staff), "TASK_ASSIGNED", { assignee: staff.full_name });
    });
    t = (await loadTask(pool, id))!;
  }

  const a = (await loadApp(pool, id))!;
  const b = await basis(pool, id);
  const L = limitFor(a, b, a.term_months);
  const ekycRow = await one<{ session_id: string; evidence_id: string; completed_at: Date }>(
    pool, "SELECT * FROM ekyc_attempt WHERE application_id = $1 AND status = 'PASSED' ORDER BY id DESC LIMIT 1", [id]);
  // Chi tiết chip, khuôn mặt, người thật lấy lại từ server nhà cung cấp (nguyên tắc 2 của tổng quan tích hợp).
  const ekycResult = ekycRow ? await ekyc.result(ekycRow.session_id).catch(() => null) : null;
  const ruleset = (await one<{ version: string }>(
    pool, "SELECT r.version FROM credit_decision d JOIN ruleset_version r ON r.id = d.ruleset_version_id WHERE d.id = $1", [b.decision.id]))!.version;
  const ekycAttempts = (await one<{ n: number }>(pool, "SELECT count(*)::int AS n FROM ekyc_attempt WHERE application_id = $1", [id]))!.n;
  const duplicates = await many<{ flag_type: string; matched_application_id: string; matched_status: string }>(
    pool,
    `SELECT f.flag_type, f.matched_application_id, m.status AS matched_status
       FROM duplicate_flag f JOIN application m ON m.id = f.matched_application_id WHERE f.application_id = $1`,
    [id]);
  const staffNames = new Map((await many<{ id: number; full_name: string }>(pool, "SELECT id, full_name FROM staff_user")).map((s) => [s.id, s.full_name]));
  const pending = await one<{ approved_amount: number; approved_term: number; annual_rate: number; credit_limit: number; reason_code: string; decided_by: number; decided_at: Date }>(
    pool, "SELECT * FROM credit_decision WHERE application_id = $1 AND outcome = 'PENDING_SECOND_APPROVAL' ORDER BY id DESC LIMIT 1", [id]);
  const final = await one<{ outcome: string; stage: string; approved_amount: number | null; approved_term: number | null; reason_code: string | null; decided_by: number | null; decided_at: Date }>(
    pool,
    `SELECT * FROM credit_decision WHERE application_id = $1 AND outcome IN ('MANUAL_APPROVED','MANUAL_REJECTED','AUTO_APPROVED','AUTO_REJECTED')
       AND id > (SELECT min(id) FROM credit_decision WHERE application_id = $1 AND outcome = 'REFERRED') ORDER BY id DESC LIMIT 1`,
    [id]);
  const history = await many<{ action: string; actor_type: string; actor_id: string | null; to_status: string | null; details: Record<string, unknown>; created_at: Date }>(
    pool, "SELECT action, actor_type, actor_id, to_status, details, created_at FROM audit_log WHERE application_id = $1 ORDER BY id", [id]);

  const isUw = staff.role === "UNDERWRITER";
  const mine = t.assignee_id === staff.id;
  return {
    id,
    status: a.status,
    task: {
      status: t.status,
      createdAt: t.created_at,
      assignee: t.assignee_id ? staffNames.get(t.assignee_id) : null,
      firstApprover: t.first_approver_id ? staffNames.get(t.first_approver_id) : null,
      secondApprover: t.second_approver_id ? staffNames.get(t.second_approver_id) : null,
    },
    can: {
      // US-12 AC-3: người khác chỉ xem.
      decide: isUw && mine && t.status === "IN_PROGRESS" && a.status === "REFERRED",
      rerun: isUw && mine && t.status === "IN_PROGRESS" && a.status === "REFERRED" && b.rules.includes("RF-07"),
      // US-14 AC-2: người duyệt lần một không phê duyệt lần hai.
      second: isUw && t.status === "PENDING_SECOND_APPROVAL" && t.first_approver_id !== staff.id,
    },
    readOnlyReason:
      staff.role === "RISK_MANAGER" ? "Quản lý Rủi ro chỉ xem hồ sơ thẩm định"
      : t.status === "IN_PROGRESS" && !mine ? `Hồ sơ đang do ${staffNames.get(t.assignee_id!)} xử lý`
      : t.status === "PENDING_SECOND_APPROVAL" && t.first_approver_id === staff.id ? "Bạn đã duyệt lần một; cần một thẩm định viên khác phê duyệt (BR-CR-08)"
      : null,
    customer: {
      fullName: a.full_name, idLast4: last4(a.id_number!), dateOfBirth: a.date_of_birth, age: ageAt(a.date_of_birth!, new Date()),
      phone: maskPhone(a.phone), ageAtMaturity: ageAt(a.date_of_birth!, addMonths(new Date(), a.term_months)),
    },
    request: { amount: a.requested_amount, term: a.term_months, income: a.monthly_income, submittedAt: a.submitted_at },
    dtiAfterRequested: L ? (L.obligationNow + monthlyInstallment(Math.min(a.requested_amount, L.creditLimit), L.annualRate, a.term_months)) / a.monthly_income : null,
    ekyc: ekycRow ? {
      attempts: ekycAttempts, evidenceId: ekycRow.evidence_id, completedAt: ekycRow.completed_at,
      chipAuthentic: ekycResult?.chip.authentic ?? null, faceScore: ekycResult?.faceMatch.score ?? null, liveness: ekycResult?.liveness.passed ?? null,
    } : null,
    ruleset,
    exposure: { ...b.lumen, queriedAt: b.snap.queried_at },
    cic: b.cicRow
      ? { reportId: b.cicRow.report_id, hasRecord: b.cicRow.has_record, worstGroup: b.cicRow.worst_current_debt_group, lenders: b.cicRow.active_lender_count,
          badDebt36m: b.cicRow.had_bad_debt_36m, outstanding: b.cicRow.total_outstanding, queriedAt: b.cicRow.queried_at }
      : null,
    cicClass: b.cicClass,
    score: b.score ? { score: b.score.score, band: b.band, model: b.score.model_version, reasonCodes: b.score.reason_codes } : null,
    limit: L ? { ...L, term: a.term_months } : null,
    dtiNow: b.decision.dti_now,
    rules: b.rules.map((code) => ({ code, text: REFER_REASONS[code] })),
    duplicates: duplicates.map((d) => ({ type: d.flag_type, applicationId: d.matched_application_id, status: d.matched_status })),
    pending: pending && {
      amount: pending.approved_amount, term: pending.approved_term, annualRate: pending.annual_rate, creditLimit: pending.credit_limit,
      reason: `${pending.reason_code} ${APPROVE_REASONS[pending.reason_code] ?? ""}`, by: staffNames.get(pending.decided_by), at: pending.decided_at,
    },
    final: final && {
      outcome: final.outcome, amount: final.approved_amount, term: final.approved_term,
      reason: final.reason_code ? `${final.reason_code} ${APPROVE_REASONS[final.reason_code] ?? REJECT_REASONS[final.reason_code] ?? ""}` : null,
      by: final.decided_by ? staffNames.get(final.decided_by) : "Hệ thống", at: final.decided_at,
    },
    history: history.map((h) => ({
      action: h.action, toStatus: h.to_status, at: h.created_at, details: h.details,
      actor: h.actor_type === "STAFF" ? staffNames.get(Number(h.actor_id)) : h.actor_type === "CUSTOMER" ? "Khách hàng" : "Hệ thống",
    })),
    reasons: { approve: APPROVE_REASONS, reject: REJECT_REASONS },
  };
}

export type CaseView = Awaited<ReturnType<typeof openCase>>;

// ---------- Quyết định (US-13, US-14)

async function mustOwn(c: Db, id: string, staff: Staff) {
  const t = await loadTask(c, id, true);
  const a = await loadApp(c, id);
  if (!t || !a) throw new UserError("Không tìm thấy hồ sơ");
  if (t.status !== "IN_PROGRESS" || t.assignee_id !== staff.id || a.status !== "REFERRED")
    throw new UserError("Bạn không xử lý hồ sơ này, hãy tải lại trang");
  return { t, a };
}

function checkReason(code: string, list: Record<string, string>) {
  // BR-CR-09
  if (!list[code]) throw new UserError("Chọn một mã lý do", "reason");
}

async function insertManual(
  c: Db, a: AppRow, b: Basis, staff: Staff, stage: "MANUAL" | "SECOND_APPROVAL", outcome: string, reason: string,
  approved?: { amount: number; term: number; limit: number; rate: number; dtiAfter: number },
) {
  const d = await one<{ id: number }>(
    c,
    `INSERT INTO credit_decision (application_id, ruleset_version_id, stage, outcome, exposure_snapshot_id, cic_report_id,
       credit_score_id, credit_limit, approved_amount, approved_term, annual_rate, dti_now, dti_after, decided_by, reason_code)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
    [a.id, await activeRulesetId(c), stage, outcome, b.decision.exposure_snapshot_id, b.decision.cic_report_id, b.decision.credit_score_id,
     approved?.limit ?? null, approved?.amount ?? null, approved?.term ?? null, approved?.rate ?? null, b.decision.dti_now,
     approved?.dtiAfter ?? null, staff.id, reason],
  );
  return d!.id;
}

async function makeOffer(c: Db, a: AppRow, decisionId: number, amount: number, term: number, rate: number, staff: Staff, action: string, extra: Record<string, string>) {
  await c.query(
    `INSERT INTO offer (application_id, decision_id, approved_amount, approved_term, annual_rate, status, expires_at)
     VALUES ($1,$2,$3,$4,$5,'ACTIVE',$6)`,
    [a.id, decisionId, amount, term, rate, addDays(new Date(), 7)],
  );
  await c.query("UPDATE underwriting_task SET status = 'CLOSED', closed_at = now() WHERE application_id = $1", [a.id]);
  await transition(c, a.id, "OFFERED", actorOf(staff), action, { amount, term, ...extra });
  await notify(c, a.id, "TB-04");
}

export async function approve(id: string, staff: Staff, amount: number, term: number, reason: string, note = "") {
  checkReason(reason, APPROVE_REASONS);
  return tx(async (c) => {
    const { a } = await mustOwn(c, id, staff);
    checkTerm(a, term);
    const b = await basis(c, id);
    const L = limitFor(a, b, term);
    if (!L) throw new UserError("Chưa có hạn mức, cần chạy lại tra CIC và chấm điểm trước khi duyệt (A-34)");
    // BR-CR-07: lãi suất và nhóm điểm giữ nguyên theo kết quả tự động.
    const error = amountError(a, L.creditLimit, amount);
    if (error) throw new UserError(error, "amount");
    const installment = monthlyInstallment(amount, L.annualRate, term);
    const approved = { amount, term, limit: L.creditLimit, rate: L.annualRate, dtiAfter: (L.obligationNow + installment) / a.monthly_income };

    // BR-CR-08: hồ sơ có RF-01 cần một thẩm định viên khác phê duyệt.
    if (b.rules.includes("RF-01")) {
      await insertManual(c, a, b, staff, "MANUAL", "PENDING_SECOND_APPROVAL", reason, approved);
      await c.query("UPDATE underwriting_task SET status = 'PENDING_SECOND_APPROVAL', first_approver_id = $2 WHERE application_id = $1", [id, staff.id]);
      await transition(c, id, "PENDING_SECOND_APPROVAL", actorOf(staff), "FIRST_APPROVAL", { amount, term, reason, note });
      return { status: "PENDING_SECOND_APPROVAL" };
    }
    const d = await insertManual(c, a, b, staff, "MANUAL", "MANUAL_APPROVED", reason, approved);
    await c.query("UPDATE underwriting_task SET first_approver_id = $2 WHERE application_id = $1", [id, staff.id]);
    await makeOffer(c, a, d, amount, term, L.annualRate, staff, "MANUAL_APPROVED", { reason, note });
    return { status: "OFFERED" };
  });
}

export async function reject(id: string, staff: Staff, reason: string, note = "") {
  checkReason(reason, REJECT_REASONS);
  return tx(async (c) => {
    const { a } = await mustOwn(c, id, staff);
    await insertManual(c, a, await basis(c, id), staff, "MANUAL", "MANUAL_REJECTED", reason);
    await closeRejected(c, id, staff, "MANUAL_REJECTED", reason, note);
    return { status: "REJECTED" };
  });
}

async function closeRejected(c: Db, id: string, staff: Staff, action: string, reason: string, note: string) {
  await c.query("UPDATE underwriting_task SET status = 'CLOSED', closed_at = now() WHERE application_id = $1", [id]);
  await transition(c, id, "REJECTED", actorOf(staff), action, { reason, note });
  await notify(c, id, "TB-03"); // BR-GEN-03: mẫu chung, không nêu lý do
}

async function mustSecond(c: Db, id: string, staff: Staff) {
  const t = await loadTask(c, id, true);
  const a = await loadApp(c, id);
  if (!t || !a || t.status !== "PENDING_SECOND_APPROVAL" || a.status !== "PENDING_SECOND_APPROVAL")
    throw new UserError("Hồ sơ không chờ phê duyệt thứ hai, hãy tải lại trang");
  if (t.first_approver_id === staff.id) throw new UserError("Người phê duyệt thứ hai phải khác người duyệt lần một (BR-CR-08)");
  return { t, a };
}

export async function secondApprove(id: string, staff: Staff, reason: string, note = "") {
  checkReason(reason, APPROVE_REASONS);
  return tx(async (c) => {
    const { a } = await mustSecond(c, id, staff);
    const p = (await one<{ approved_amount: number; approved_term: number; annual_rate: number; credit_limit: number; dti_after: number }>(
      c, "SELECT * FROM credit_decision WHERE application_id = $1 AND outcome = 'PENDING_SECOND_APPROVAL' ORDER BY id DESC LIMIT 1", [id]))!;
    const d = await insertManual(c, a, await basis(c, id), staff, "SECOND_APPROVAL", "MANUAL_APPROVED", reason, {
      amount: p.approved_amount, term: p.approved_term, limit: p.credit_limit, rate: p.annual_rate, dtiAfter: p.dti_after,
    });
    await c.query("UPDATE underwriting_task SET second_approver_id = $2 WHERE application_id = $1", [id, staff.id]);
    await makeOffer(c, a, d, p.approved_amount, p.approved_term, p.annual_rate, staff, "SECOND_APPROVAL", { reason, note });
    return { status: "OFFERED" };
  });
}

export async function secondReject(id: string, staff: Staff, reason: string, note = "") {
  checkReason(reason, REJECT_REASONS);
  return tx(async (c) => {
    const { a } = await mustSecond(c, id, staff);
    await insertManual(c, a, await basis(c, id), staff, "SECOND_APPROVAL", "MANUAL_REJECTED", reason);
    await c.query("UPDATE underwriting_task SET second_approver_id = $2 WHERE application_id = $1", [id, staff.id]);
    await closeRejected(c, id, staff, "SECOND_REJECTION", reason, note);
    return { status: "REJECTED" };
  });
}

// ---------- US-15

export async function rerun(id: string, staff: Staff) {
  const { a } = await tx((c) => mustOwn(c, id, staff));
  const b = await basis(pool, id);
  if (!b.rules.includes("RF-07")) throw new UserError("Chỉ chạy lại với hồ sơ RF-07");
  const r = await rerunDecision(a, actorOf(staff));
  if (!r) throw new UserError("CIC hoặc dịch vụ chấm điểm vẫn chưa phản hồi; hồ sơ giữ RF-07");
  const text = { AUTO_APPROVE: "Hồ sơ đạt và được tự động duyệt", AUTO_REJECT: "Hồ sơ bị tự động từ chối", REFER: "Hồ sơ vẫn cần thẩm định, lý do đã cập nhật" }[r.outcome];
  return { outcome: r.outcome, message: `${text} (${r.decisiveCode})` };
}
