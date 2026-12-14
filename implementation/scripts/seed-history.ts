// Sinh dữ liệu giả 6 tháng sau go-live (hồ sơ bắt đầu từ 01/06 đến 30/11/2026) cho dashboard KPI.
// Mỗi hồ sơ đi qua đúng engine quyết định của prototype (D1–D5), nên quyết định luôn khớp decision table.
// Tham số và lý do chọn: data-models/kpi-dashboard.md mục 2 (A-44, A-45).
// Chạy sau db:setup:  npm run db:history        Chỉ in phân bổ, không ghi:  npm run db:history -- --dry
import pg from "pg";
import { preCheck, decide, type CicReport, type LumenExposure } from "../src/lib/decision/engine";
import { RS_1_0 } from "../src/lib/decision/ruleset";
import { monthlyInstallment } from "../src/lib/decision/finance";

const DRY = process.argv.includes("--dry");
const M = 1_000_000;
const MIN = 60_000, H = 60 * MIN, DAY = 24 * H, TZ = 7 * H; // giờ Việt Nam
const AS_OF = Date.now(); // sự kiện sau thời điểm chạy không được ghi
const EXTRACTED_AT = Date.UTC(2026, 11, 1) - TZ; // core trích kỳ trả nợ lúc 00:00 ngày 01/12/2026

// ---------- Tham số theo tháng (0 = tháng 6 ... 5 = tháng 11)
const P = {
  started: [8800, 9050, 9300, 9450, 9700, 9900],
  referral: 0.3, // hồ sơ có mã giới thiệu của bán hàng
  draftDrop: [0.21, 0.2, 0.19, 0.18, 0.175, 0.17], // bỏ trước khi làm eKYC
  ekycPass: [0.76, 0.79, 0.82, 0.84, 0.85, 0.86], // đạt ở mỗi lần thử
  ekycRetry: 0.7, // thử lại sau khi trượt
  cicDrop: [0.08, 0.072, 0.065, 0.055, 0.05, 0.045], // không xác nhận OTP đồng ý tra CIC
  queueMean: [360, 240, 160, 120, 100, 90], // phút làm việc từ lúc chuyển đến lúc được nhận
  reviewMedian: [24, 20, 17, 15, 14, 13], // phút thẩm định một hồ sơ (KPI-06)
  noSign: [0.11, 0.1, 0.095, 0.09, 0.085, 0.08], // được duyệt nhưng không ký
  payoutFail: [0.006, 0.005, 0.004, 0.004, 0.003, 0.003], // lệnh lỗi ở lần gửi đầu (KPI-08)
};
const FPD30_BY_BAND: Record<string, number> = { A: 0.025, B: 0.045, C: 0.07, D: 0.1 };
const MANUAL_APPROVE: Record<string, number> = { "RF-01": 0.62, "RF-02": 0.43, "RF-03": 0.56, "RF-04": 0.38, "RF-05": 0.46, "RF-06": 0.62 };

// ---------- Ngẫu nhiên có seed để chạy lại ra cùng dữ liệu
let seed = 20260601;
function rand() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const chance = (p: number) => rand() < p;
const between = (a: number, b: number) => a + rand() * (b - a);
const int = (a: number, b: number) => Math.floor(between(a, b + 1));
const pickOne = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
function weighted<T>(xs: readonly T[], w: readonly number[]) {
  let r = rand() * w.reduce((s, x) => s + x, 0);
  for (let i = 0; i < xs.length; i++) if ((r -= w[i]) < 0) return xs[i];
  return xs[xs.length - 1];
}
const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
const lognormal = (median: number, sigma: number) => median * Math.exp(sigma * normal());
const expo = (mean: number) => -mean * Math.log(1 - rand());

// ---------- Giờ làm việc: thứ Hai–thứ Sáu, 8:00–12:00 và 13:00–17:00 (A-44)
const SLOTS = [[8, 12], [13, 17]];
function parts(t: number) {
  const d = new Date(t + TZ);
  return { dow: d.getUTCDay(), h: (t + TZ) % DAY / H, dayStart: t - ((t + TZ) % DAY) };
}
function nextWorking(t: number): number {
  for (;;) {
    const { dow, h, dayStart } = parts(t);
    if (dow >= 1 && dow <= 5)
      for (const [a, b] of SLOTS) {
        if (h < a) return dayStart + a * H;
        if (h < b) return t;
      }
    t = dayStart + DAY;
  }
}
function addWorking(t: number, minutes: number) {
  t = nextWorking(t);
  let left = minutes * MIN;
  for (;;) {
    const { h, dayStart } = parts(t);
    const end = dayStart + (h < 12 ? 12 : 17) * H;
    if (t + left <= end) return t + left;
    left -= end - t;
    t = nextWorking(end);
  }
}

// ---------- Dữ liệu dựng sẵn
const HO = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý"];
const DEM = ["Văn", "Thị", "Minh", "Thanh", "Ngọc", "Quang", "Thu", "Hữu", "Đức", "Kim", "Gia", "Hoài", "Anh", "Bảo"];
const TEN = ["An", "Bình", "Châu", "Dũng", "Giang", "Hà", "Hải", "Hạnh", "Hiếu", "Hoa", "Hùng", "Hương", "Khánh", "Lan", "Linh", "Long", "Mai", "Nam", "Nga", "Phong", "Phúc", "Quân", "Sơn", "Tâm", "Thảo", "Trang", "Tuấn", "Vy", "Yến"];
const BANKS = ["970400", "970401", "970402", "970403", "970404"];
const EXTRA_UNDERWRITERS = ["Trịnh Bảo Ngọc", "Lâm Văn Đạt", "Châu Mỹ Linh", "Tạ Quốc Việt"];
const EXTRA_SALES: [string, string][] = [["Phan Thị Yến", "YEN02"], ["Bùi Đức Long", "LONG03"], ["Ngô Thanh Tâm", "TAM04"], ["Lý Hoài Nam", "NAM05"]];

// ---------- Bảng cần ghi: tên cột theo đúng thứ tự giá trị
const T = {
  customer: ["id", "id_number", "full_name", "date_of_birth", "phone", "created_at"],
  application: ["id", "customer_id", "phone", "device_id", "requested_amount", "term_months", "monthly_income", "referral_code", "status", "submitted_at", "created_at", "updated_at"],
  consent: ["id", "application_id", "consent_type", "content_version", "device_id", "otp_transaction_id", "consented_at"],
  ekyc_attempt: ["id", "application_id", "attempt_no", "session_id", "status", "failure_reasons", "evidence_id", "completed_at"],
  exposure_snapshot: ["id", "application_id", "outstanding_balance", "monthly_installment", "max_days_past_due", "queried_at"],
  cic_report: ["id", "application_id", "report_id", "consent_id", "has_record", "worst_current_debt_group", "active_lender_count", "had_bad_debt_36m", "total_outstanding", "queried_at"],
  credit_score: ["id", "application_id", "score", "model_version", "reason_codes", "scored_at"],
  credit_decision: ["id", "application_id", "ruleset_version_id", "stage", "outcome", "exposure_snapshot_id", "cic_report_id", "credit_score_id", "credit_limit", "approved_amount", "approved_term", "annual_rate", "dti_now", "dti_after", "decided_by", "reason_code", "decided_at"],
  decision_rule_hit: ["decision_id", "rule_code"],
  duplicate_flag: ["application_id", "flag_type", "matched_application_id"],
  underwriting_task: ["id", "application_id", "assignee_id", "status", "first_approver_id", "second_approver_id", "created_at", "closed_at"],
  offer: ["id", "application_id", "decision_id", "approved_amount", "approved_term", "annual_rate", "chosen_amount", "chosen_term", "status", "created_at", "expires_at"],
  disbursement_account: ["id", "application_id", "bank_code", "account_number", "account_name", "status", "rejection_reason", "verified_at"],
  contract: ["id", "application_id", "offer_id", "disbursement_account_id", "principal", "term_months", "annual_rate", "installment_amount", "template_version", "document_hash", "envelope_id", "status", "disclosure_ack_at", "signed_at", "signed_document_hash", "otp_transaction_id"],
  loan: ["id", "contract_id", "core_loan_id", "status", "created_at", "activated_at", "cancelled_at"],
  payout: ["id", "contract_id", "attempt_no", "amount", "disbursement_account_id", "status", "failure_code", "retryable", "bank_reference", "sent_at", "completed_at"],
  audit_log: ["application_id", "actor_type", "actor_id", "action", "from_status", "to_status", "details", "created_at"],
  "sandbox.core_installment": ["core_loan_id", "due_date", "days_past_due", "extracted_at"],
} as const;
type Table = keyof typeof T;
const rows: Record<Table, unknown[][]> = Object.fromEntries(Object.keys(T).map((k) => [k, []])) as never;
const put = (t: Table, ...v: unknown[]) => rows[t].push(v);
const ts = (t: number | null) => (t == null ? null : new Date(t));

// ---------- Hồ sơ
interface Ids { [k: string]: number }
let ids: Ids;
let rulesetId: number;
let underwriters: number[];
let salesCodes: string[];
let operations: number;
const stats: Record<string, number> = {};
const count = (k: string) => (stats[k] = (stats[k] ?? 0) + 1);

function profile() {
  const age = chance(0.015) ? int(18, 19) : Math.round(Math.min(62, Math.max(20, 33 + 8.5 * normal())));
  const income = Math.round(lognormal(14, 0.45) * 10) * 100_000;
  const requested = weighted([10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 100], [7, 10, 16, 9, 17, 12, 11, 6, 4, 4, 4]) * M;
  const term = weighted([6, 9, 12, 18, 24, 36], [5, 3, 20, 20, 32, 20]);
  let lumen: LumenExposure = { outstandingBalance: 0, monthlyInstallment: 0, maxDaysPastDue: 0 };
  if (chance(0.2)) {
    const out = Math.round(between(5, 95)) * M;
    lumen = { outstandingBalance: out, monthlyInstallment: Math.round(out / 15), maxDaysPastDue: chance(0.3) ? int(1, 60) : 0 };
  }
  const rejectedRecently = chance(0.1);
  let cic: CicReport;
  const r = rand();
  if (r < 0.12) cic = { status: "NO_RECORD" };
  else {
    const g = weighted([1, 2, 3, 4, 5], [81, 7, 7, 3, 2]);
    const lenders = weighted([1, 2, 3, 4, 5, 6], [52, 28, 12, 5, 2, 1]);
    cic = {
      status: "RECORD", worstCurrentDebtGroup: g, activeLenderCount: lenders, hadGroup3to5In36Months: g < 3 && chance(0.03),
      totalOutstanding: Math.round(lenders * (chance(0.07) ? between(60, 120) : between(4, 28))) * M,
    };
  }
  let score = 716 + 66 * normal();
  if (cic.status === "NO_RECORD") score -= 15;
  if (cic.status === "RECORD" && cic.worstCurrentDebtGroup >= 2) score -= 60;
  score = Math.round(Math.min(850, Math.max(300, score)));
  return { age, income, requested, term, lumen, rejectedRecently, cic, score, dup: chance(0.02), cicError: chance(0.008), scoreError: chance(0.003) };
}

type Status = string;
class App {
  status: Status = "DRAFT";
  updated = 0;
  submitted: number | null = null;
  customerId: number | null = null;
  birth = 0;
  constructor(public id: string, public t0: number) {}
  log(t: number, actor: [string, string | null], action: string, details: object = {}, from: Status | null = null, to: Status | null = null) {
    put("audit_log", this.id, actor[0], actor[1], action, from, to, details, ts(t));
    this.updated = Math.max(this.updated, t);
  }
  go(t: number, to: Status, actor: [string, string | null], action: string, details: object = {}) {
    if (to === "SCREENING" && this.submitted == null) this.submitted = t;
    this.log(t, actor, action, details, this.status, to);
    this.status = to;
  }
}
const SYSTEM: [string, null] = ["SYSTEM", null];
const staffActor = (id: number): [string, string] => ["STAFF", String(id)];

function simulate(n: number, t0: number, m: number) {
  const appNo = ids.app + n;
  const id = `APP-${String(appNo).padStart(6, "0")}`;
  const a = new App(id, t0);
  const phone = "03" + String(10_000_000 + appNo).slice(-8);
  const device = `dev-h${appNo}`;
  const cust = { name: `${pickOne(HO)} ${pickOne(DEM)} ${pickOne(TEN)}`, ...profile() };
  const referral = chance(P.referral) ? pickOne(salesCodes) : null;
  const viaSales = referral != null;
  const custActor: [string, string] = ["CUSTOMER", phone];
  let t = t0;
  const after = (ms: number) => (t += ms);
  const done = (state: string) => {
    count(state);
    finish(a, cust, phone, device, referral);
  };
  const cut = () => t > AS_OF;

  a.log(t, custActor, "APPLICATION_CREATED", { amount: cust.requested / M, term: cust.term, income: cust.income / M, referral }, null, "DRAFT");

  // Hồ sơ bỏ ngang: hệ thống đóng sau 30 ngày không thao tác (A-33)
  const abandon = (stage: string) => {
    const at = a.updated + 30 * DAY;
    if (at <= AS_OF) a.go(at, "ABANDONED", SYSTEM, "INACTIVITY_TIMEOUT", { stage, days: 30 });
    return done(`drop:${stage}`);
  };

  // Đồng ý xử lý dữ liệu và sinh trắc học, rồi eKYC
  const draftDrop = P.draftDrop[m] * (viaSales ? 0.6 : 1.15);
  if (chance(draftDrop)) {
    if (chance(0.5)) after(between(1, 6) * MIN);
    return abandon("DRAFT");
  }
  after(between(1, 4) * MIN);
  for (const type of ["PERSONAL_DATA", "BIOMETRIC"])
    put("consent", ++ids.consent, id, type, type === "PERSONAL_DATA" ? "DLCN-2026.1" : "STH-2026.1", device, null, ts(t));
  a.log(t, custActor, "CONSENTS_GIVEN", { types: ["PERSONAL_DATA", "BIOMETRIC"] });

  let passed = false;
  for (let attempt = 1; attempt <= 3; attempt++) {
    after(between(1, 4) * MIN);
    const ok = chance(P.ekycPass[m]);
    const session = `ekyc_h${appNo}_${attempt}`;
    const reasons = ok ? [] : [weighted(["FACE_MISMATCH", "LIVENESS_FAILED", "CHIP_NOT_AUTHENTIC"], [45, 45, 10])];
    put("ekyc_attempt", ++ids.ekyc, id, attempt, session, ok ? "PASSED" : "FAILED", reasons, ok ? `ev_h${appNo}` : null, ts(t));
    if (ok) { passed = true; break; }
    if (attempt === 3) {
      a.go(t, "EKYC_FAILED", custActor, "EKYC_FAILED", { reasons });
      return done("ekyc-failed");
    }
    a.log(t, custActor, "EKYC_ATTEMPT_FAILED", { attemptNo: attempt, reasons });
    if (!chance(P.ekycRetry)) return abandon("EKYC");
  }
  if (!passed) return;
  a.customerId = ++ids.customer;
  a.go(t, "SCREENING", custActor, "EKYC_PASSED", { evidenceId: `ev_h${appNo}` });

  // D1 ở T-05
  after(between(2, 6) * 1000);
  const birth = t - cust.age * 365.25 * DAY - between(0, 360) * DAY;
  a.birth = birth;
  const application = { applicationDate: new Date(t), dateOfBirth: new Date(birth), monthlyIncome: cust.income, requestedAmount: cust.requested, termMonths: cust.term };
  const lumen = { ...cust.lumen, lastRejectedAt: cust.rejectedRecently ? new Date(t - between(3, 28) * DAY) : null };
  const snap = ++ids.snap;
  put("exposure_snapshot", snap, id, lumen.outstandingBalance, lumen.monthlyInstallment, lumen.maxDaysPastDue, ts(t));
  const pre = preCheck(application, lumen, RS_1_0);
  const screening = ++ids.decision;
  put("credit_decision", screening, id, rulesetId, "SCREENING", pre.passed ? "PASSED_SCREENING" : "AUTO_REJECTED", snap, null, null, null, null, null, null, null, null, null, null, ts(t));
  for (const k of pre.knockouts) put("decision_rule_hit", screening, k);
  if (!pre.passed) {
    a.go(t, "REJECTED", SYSTEM, "SCREENING_REJECTED", { rules: pre.knockouts });
    count(`rule:${pre.knockouts[0]}`);
    return done("decided:KO");
  }
  a.go(t, "AWAITING_CIC_CONSENT", SYSTEM, "SCREENING_PASSED");

  // Đồng ý tra CIC bằng OTP (US-08)
  if (chance(P.cicDrop[m] * (viaSales ? 0.6 : 1.15))) return abandon("CIC_CONSENT");
  after(chance(0.85) ? between(0.5, 3) * MIN : between(1, 30) * H);
  if (cut()) return done("open");
  const otp = `otp_h${appNo}`;
  const cicConsent = ++ids.consent;
  put("consent", cicConsent, id, "CIC", "CIC-2026.1", device, otp, ts(t));
  a.go(t, "UNDER_DECISION", custActor, "CIC_CONSENT_GIVEN", { otpTransactionId: otp });

  // D2–D5 ở T-09
  const evaluate = (cicFails: boolean, scoreFails: boolean, at: number) => {
    let cicRow: number | null = null;
    let scoreRow: number | null = null;
    const c = cust.cic;
    if (!cicFails) {
      cicRow = ++ids.cic;
      const rec = c.status === "RECORD";
      put("cic_report", cicRow, id, `CIC-H${appNo}-${cicRow}`, cicConsent, rec, rec ? c.worstCurrentDebtGroup : null, rec ? c.activeLenderCount : 0,
        rec ? c.hadGroup3to5In36Months : false, rec ? c.totalOutstanding : 0, ts(at));
    }
    if (!scoreFails) {
      scoreRow = ++ids.score;
      put("credit_score", scoreRow, id, cust.score, "PD-2026.2", [], ts(at));
    }
    const result = decide({ application, lumen, duplicateFlag: cust.dup, cic: cicFails ? { status: "ERROR" } : c, score: scoreFails ? null : cust.score }, RS_1_0);
    const L = result.limit;
    const d = ++ids.decision;
    const outcome = { AUTO_APPROVE: "AUTO_APPROVED", AUTO_REJECT: "AUTO_REJECTED", REFER: "REFERRED" }[result.outcome];
    put("credit_decision", d, id, rulesetId, "AUTOMATED", outcome, snap, cicRow, scoreRow, L?.creditLimit ?? null, L?.approvedAmount ?? null,
      L ? cust.term : null, L?.annualRate ?? null, round4(result.dtiNow), L ? round4(L.dtiAfter) : null, null, null, ts(at));
    for (const k of new Set([result.decisiveCode, ...result.referReasons])) put("decision_rule_hit", d, k);
    return { d, result, cicRow, scoreRow };
  };

  after(between(3, 25) * 1000);
  if (cust.dup) {
    put("duplicate_flag", id, "DEVICE", `APP-${String(Math.max(ids.app + 1, appNo - int(50, 5000))).padStart(6, "0")}`);
  }
  const ev = evaluate(cust.cicError, cust.scoreError, t);
  const r = ev.result;
  let approved: { amount: number; term: number; rate: number; decision: number } | null = null;
  let band = r.scoreBand;
  let referred = false;

  if (r.outcome === "AUTO_REJECT") {
    a.go(t, "REJECTED", SYSTEM, "AUTO_REJECTED", { rule: r.decisiveCode });
    count(`rule:${r.decisiveCode}`);
    return done("decided:RJ");
  }
  if (r.outcome === "AUTO_APPROVE") {
    approved = { amount: r.limit!.approvedAmount, term: cust.term, rate: r.limit!.annualRate, decision: ev.d };
    a.go(t, "OFFERED", SYSTEM, "AUTO_APPROVED", { rule: "AP-01" });
    count("decided:AP");
  } else {
    // Chuyển thẩm định
    for (const k of r.referReasons) count(`rule:${k}`);
    count("decided:RF");
    referred = true;
    const task = ++ids.task;
    const referredAt = t;
    a.go(t, "REFERRED", SYSTEM, "REFERRED", { rules: r.referReasons });
    const uw = pickOne(underwriters);
    t = addWorking(t, expo(P.queueMean[m]));
    a.log(t, staffActor(uw), "TASK_ASSIGNED", {});
    let review = Math.min(90, lognormal(P.reviewMedian[m], 0.45));
    let current = ev;
    if (r.referReasons.includes("RF-07")) {
      // US-15: thẩm định viên chạy lại tra CIC và chấm điểm
      t = addWorking(t, between(3, 8));
      current = evaluate(false, false, t);
      const rr = current.result;
      band = rr.scoreBand;
      if (rr.outcome !== "REFER") {
        const closed = t;
        put("underwriting_task", task, id, uw, "CLOSED", null, null, ts(referredAt), ts(closed));
        if (rr.outcome === "AUTO_REJECT") {
          a.go(t, "REJECTED", staffActor(uw), "AUTO_REJECTED", { rule: rr.decisiveCode });
          return done("closed:rerun-reject");
        }
        approved = { amount: rr.limit!.approvedAmount, term: cust.term, rate: rr.limit!.annualRate, decision: current.d };
        a.go(t, "OFFERED", staffActor(uw), "AUTO_APPROVED", { rule: "AP-01" });
      } else {
        a.log(t, staffActor(uw), "RERUN_REFERRED", { rules: rr.referReasons });
        review = Math.max(5, review - 5);
      }
    }
    if (!approved) {
      const rr = current.result;
      const main = rr.referReasons.find((k) => k !== "RF-07") ?? "RF-04";
      t = addWorking(t, review);
      if (cut()) return done("open");
      const L = rr.limit;
      const yes = L != null && L.creditLimit >= 10 * M && chance(MANUAL_APPROVE[main] ?? 0.45);
      const manual = (stage: string, outcome: string, by: number, reason: string, at: number, amount?: number) => {
        const d = ++ids.decision;
        const dtiAfter = amount ? round4((L!.obligationNow + monthlyInstallment(amount, L!.annualRate, cust.term)) / cust.income) : null;
        put("credit_decision", d, id, rulesetId, stage, outcome, snap, current.cicRow, current.scoreRow, amount ? L!.creditLimit : null, amount ?? null,
          amount ? cust.term : null, amount ? L!.annualRate : null, round4(rr.dtiNow), dtiAfter, by, reason, ts(at));
        return d;
      };
      if (!yes) {
        const reason = main === "RF-01" ? "MR-01" : main === "RF-02" || main === "RF-03" ? "MR-03" : "MR-02";
        manual("MANUAL", "MANUAL_REJECTED", uw, reason, t);
        put("underwriting_task", task, id, uw, "CLOSED", null, null, ts(referredAt), ts(t));
        a.go(t, "REJECTED", staffActor(uw), "MANUAL_REJECTED", { reason });
        count("manual:reject");
        return done("closed:manual-reject");
      }
      // BR-CR-07 / A-43: không vượt hạn mức, không vượt số đề nghị
      let amount = Math.min(cust.requested, L!.creditLimit);
      let reason = main === "RF-01" ? "MA-03" : main === "RF-02" || main === "RF-03" ? "MA-04" : "MA-01";
      if (amount < cust.requested) reason = "MA-02";
      else if (chance(0.15)) {
        amount = Math.max(10 * M, Math.round((amount * between(0.6, 0.85)) / M) * M);
        reason = "MA-02";
      }
      if (rr.referReasons.includes("RF-01")) {
        // BR-CR-08: người thứ hai phê duyệt
        manual("MANUAL", "PENDING_SECOND_APPROVAL", uw, reason, t, amount);
        a.go(t, "PENDING_SECOND_APPROVAL", staffActor(uw), "FIRST_APPROVAL", { amount: amount / M, term: cust.term, reason });
        const second = pickOne(underwriters.filter((u) => u !== uw));
        t = addWorking(t, expo(60) + between(3, 8));
        if (cut()) return done("open");
        if (chance(0.08)) {
          manual("SECOND_APPROVAL", "MANUAL_REJECTED", second, "MR-01", t);
          put("underwriting_task", task, id, uw, "CLOSED", uw, null, ts(referredAt), ts(t));
          a.go(t, "REJECTED", staffActor(second), "SECOND_REJECTION", { reason: "MR-01" });
          count("manual:reject");
          return done("closed:second-reject");
        }
        const d = manual("SECOND_APPROVAL", "MANUAL_APPROVED", second, reason, t, amount);
        put("underwriting_task", task, id, uw, "CLOSED", uw, second, ts(referredAt), ts(t));
        approved = { amount, term: cust.term, rate: L!.annualRate, decision: d };
        a.go(t, "OFFERED", staffActor(second), "SECOND_APPROVAL", { amount: amount / M, term: cust.term, reason });
      } else {
        const d = manual("MANUAL", "MANUAL_APPROVED", uw, reason, t, amount);
        put("underwriting_task", task, id, uw, "CLOSED", uw, null, ts(referredAt), ts(t));
        approved = { amount, term: cust.term, rate: L!.annualRate, decision: d };
        a.go(t, "OFFERED", staffActor(uw), "MANUAL_APPROVED", { amount: amount / M, term: cust.term, reason });
      }
      count("manual:approve");
    }
  }

  // Đề nghị, ký hợp đồng (US-17 đến US-20)
  const offer = ++ids.offer;
  const offeredAt = t;
  const expires = offeredAt + 7 * DAY;
  const autoPath = !referred;
  if (chance(P.noSign[m] * (viaSales ? 0.7 : 1.1))) {
    put("offer", offer, id, approved!.decision, approved!.amount, approved!.term, approved!.rate, null, null, expires <= AS_OF ? "EXPIRED" : "ACTIVE", ts(offeredAt), ts(expires));
    if (expires <= AS_OF) a.go(expires, "EXPIRED", SYSTEM, "OFFER_EXPIRED");
    return done(expires <= AS_OF ? "expired" : "open");
  }
  after(autoPath && chance(0.75) ? between(1, 10) * MIN : lognormal(3 * H, 1.2));
  t = Math.min(t, expires - 30 * MIN);
  if (cut()) {
    put("offer", offer, id, approved!.decision, approved!.amount, approved!.term, approved!.rate, null, null, "ACTIVE", ts(offeredAt), ts(expires));
    return done("open");
  }
  const chosen = chance(0.85) ? approved!.amount : Math.max(10 * M, Math.round((approved!.amount * between(0.6, 0.95)) / M) * M);
  put("offer", offer, id, approved!.decision, approved!.amount, approved!.term, approved!.rate, chosen, approved!.term, "ACCEPTED", ts(offeredAt), ts(expires));
  a.log(t, custActor, "OFFER_CHOSEN", { amount: chosen / M, term: approved!.term });

  const upper = cust.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toUpperCase();
  const bank = pickOne(BANKS);
  const accNo = String(1_000_000_000 + appNo * 7);
  after(between(1, 3) * MIN);
  if (chance(0.04)) {
    put("disbursement_account", ++ids.account, id, bank, accNo.replace(/.$/, "9"), "NGUYEN VAN KHAC", "REJECTED", "NAME_MISMATCH", ts(t));
    a.log(t, custActor, "ACCOUNT_REJECTED", { bankCode: bank, reason: "NAME_MISMATCH" });
    after(between(1, 4) * MIN);
  }
  const account = ++ids.account;
  put("disbursement_account", account, id, bank, accNo, upper, "VERIFIED", null, ts(t));
  a.log(t, custActor, "ACCOUNT_VERIFIED", { bankCode: bank, account: "••••" + accNo.slice(-4) });

  const contractNo = ++ids.contract;
  const contractId = `HD-${String(contractNo).padStart(6, "0")}`;
  const installment = monthlyInstallment(chosen, approved!.rate, approved!.term);
  after(between(1, 3) * MIN);
  const ack = t;
  after(between(1, 3) * MIN);
  const hash = `sha256-h${contractNo}`;
  put("contract", contractId, id, offer, account, chosen, approved!.term, approved!.rate, installment, "HDTD-TC-2026.1", hash, `env_h${contractNo}`, "SIGNED",
    ts(ack), ts(t), `${hash}-signed`, `sotp_h${contractNo}`);
  a.go(t, "SIGNED", custActor, "CONTRACT_SIGNED", { contractId, envelopeId: `env_h${contractNo}` });

  // Tạo khoản vay trên core và giải ngân (US-21 đến US-23)
  after(between(2, 8) * 1000);
  const loan = ++ids.loan;
  const coreLoanId = `CL-H${String(contractNo).padStart(7, "0")}`;
  const created = t;
  a.go(t, "DISBURSING", SYSTEM, "LOAN_CREATED", { coreLoanId });
  let attempt = 1;
  const payout = (accountId: number, ok: boolean, code: string | null, retryable: boolean | null, at: number, doneAt: number) => {
    put("payout", `${contractId}-${attempt}`, contractId, attempt, chosen, accountId, ok ? "SUCCEEDED" : "FAILED", code, retryable, ok ? `FT${contractNo}${attempt}` : null, ts(at), ts(doneAt));
    a.log(at, SYSTEM, "PAYOUT_SENT", { payoutId: `${contractId}-${attempt}`, amount: chosen / M });
  };
  after(between(2, 6) * 1000);
  let sent = t;
  if (chance(P.payoutFail[m])) {
    count("payout:first-fail");
    const retryable = chance(0.6);
    const code = retryable ? "BENEFICIARY_BANK_UNAVAILABLE" : "ACCOUNT_CLOSED";
    after(between(20, 90) * 1000);
    payout(account, false, code, retryable, sent, t);
    attempt++;
    if (retryable) {
      a.log(t, SYSTEM, "PAYOUT_RETRY", { payoutId: `${contractId}-1`, failureCode: code });
      after(between(1, 3) * MIN);
      sent = t;
      after(between(20, 90) * 1000);
      payout(account, true, null, null, sent, t);
    } else {
      a.go(t, "DISBURSEMENT_EXCEPTION", SYSTEM, "PAYOUT_FAILED", { payoutId: `${contractId}-1`, failureCode: code });
      const ops = operations;
      t = addWorking(t, between(10, 60));
      if (chance(0.2)) {
        put("loan", loan, contractId, coreLoanId, "CANCELLED", ts(created), null, ts(t));
        a.go(t, "CANCELLED", staffActor(ops), "OPS_CANCELLED", { coreLoanId });
        return done("cancelled");
      }
      const acc2 = ++ids.account;
      const accNo2 = String(2_000_000_000 + appNo * 7);
      put("disbursement_account", acc2, id, pickOne(BANKS), accNo2, upper, "VERIFIED", null, ts(t));
      a.go(t, "DISBURSING", staffActor(ops), "OPS_RESEND_PAYOUT", { payoutId: `${contractId}-2`, account: "••••" + accNo2.slice(-4) });
      sent = t;
      after(between(20, 90) * 1000);
      payout(acc2, true, null, null, sent, t);
    }
  } else {
    after(between(15, 90) * 1000);
    payout(account, true, null, null, sent, t);
  }
  put("loan", loan, contractId, coreLoanId, "ACTIVE", ts(created), ts(t), null);
  a.go(t, "DISBURSED", SYSTEM, "PAYOUT_SUCCEEDED", { payoutId: `${contractId}-${attempt}` });

  // Kỳ trả nợ đầu: một tháng sau giải ngân (KPI-07)
  const due = new Date(t + TZ);
  due.setUTCMonth(due.getUTCMonth() + 1);
  const dueMs = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  if (dueMs < EXTRACTED_AT) {
    const elapsed = Math.floor((EXTRACTED_AT - dueMs) / DAY);
    const late = chance(FPD30_BY_BAND[band] ?? 0.05) ? int(31, 90) : chance(0.08) ? int(1, 20) : 0;
    put("sandbox.core_installment", coreLoanId, due.toISOString().slice(0, 10), Math.min(late, elapsed), ts(EXTRACTED_AT));
  }
  return done("disbursed");
}

const round4 = (x: number) => Math.round(x * 10000) / 10000;

function finish(a: App, cust: ReturnType<typeof profile> & { name: string }, phone: string, device: string, referral: string | null) {
  if (a.customerId != null) {
    const dob = new Date(a.birth + TZ).toISOString().slice(0, 10);
    const prov = String(int(1, 96)).padStart(3, "0");
    const century = dob < "2000" ? 0 : 2;
    const idNumber = `${prov}${century}${dob.slice(2, 4)}${500_000 + a.customerId}`; // số thứ tự từ 500000, không trùng khách mẫu
    put("customer", a.customerId, idNumber, cust.name, dob, phone, ts(a.t0 + 5 * MIN));
  }
  put("application", a.id, a.customerId, phone, device, cust.requested, cust.term, cust.income, referral, a.status, ts(a.submitted), ts(a.t0), ts(a.updated));
}

// ---------- Thời điểm bắt đầu hồ sơ: ít hơn vào cuối tuần, cao điểm buổi sáng và buổi tối
const HOUR_W = [0.2, 0.1, 0.05, 0.05, 0.05, 0.1, 0.3, 0.6, 1, 1.2, 1.2, 1.1, 1, 1, 1.1, 1.1, 1, 1, 1.1, 1.4, 1.5, 1.4, 1, 0.5];
function startTimes(m: number): number[] {
  const year = 2026, month = 5 + m; // 5 = tháng 6
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const dayW = Array.from({ length: days }, (_, i) => ([0, 6].includes(new Date(Date.UTC(year, month, i + 1)).getUTCDay()) ? 0.7 : 1));
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const out: number[] = [];
  for (let i = 0; i < P.started[m]; i++) {
    const d = weighted(Array.from({ length: days }, (_, k) => k + 1), dayW);
    const h = weighted(hours, HOUR_W);
    out.push(Date.UTC(year, month, d, h, 0, 0) - TZ + rand() * H);
  }
  return out.sort((x, y) => x - y);
}

// ---------- Ghi
async function insert(db: pg.Client, table: Table, cols: readonly string[], data: unknown[][]) {
  const per = Math.floor(30000 / cols.length);
  for (let i = 0; i < data.length; i += per) {
    const chunk = data.slice(i, i + per);
    const params: unknown[] = [];
    const values = chunk.map((r) => `(${r.map((v) => (params.push(v), `$${params.length}`)).join(",")})`).join(",");
    await db.query(`INSERT INTO ${table} (${cols.join(",")}) VALUES ${values}`, params);
  }
}

async function main() {
  const db = new pg.Client({ database: process.env.PGDATABASE ?? "lendflow" });
  await db.connect();
  const old = await db.query("SELECT 1 FROM application WHERE created_at < '2026-12-01' LIMIT 1");
  if (old.rowCount && !DRY) throw new Error("Database đã có dữ liệu lịch sử. Chạy npm run db:setup trước để tạo lại.");
  rulesetId = (await db.query("SELECT id FROM ruleset_version WHERE status = 'ACTIVE'")).rows[0].id;

  if (!DRY) {
    for (const name of EXTRA_UNDERWRITERS) await db.query("INSERT INTO staff_user (full_name, role) VALUES ($1,'UNDERWRITER')", [name]);
    for (const [name, code] of EXTRA_SALES) await db.query("INSERT INTO staff_user (full_name, role, referral_code) VALUES ($1,'SALES',$2)", [name, code]);
  }
  underwriters = (await db.query("SELECT id FROM staff_user WHERE role = 'UNDERWRITER' ORDER BY id")).rows.map((r) => r.id);
  if (DRY) underwriters.push(901, 902, 903, 904);
  operations = (await db.query("SELECT id FROM staff_user WHERE role = 'OPERATIONS' ORDER BY id LIMIT 1")).rows[0]?.id ?? 3;
  salesCodes = (await db.query("SELECT referral_code FROM staff_user WHERE role = 'SALES'")).rows.map((r) => r.referral_code);
  if (DRY) salesCodes.push("YEN02", "LONG03", "TAM04", "NAM05");

  const max = async (sql: string) => Number((await db.query(sql)).rows[0].n ?? 0);
  ids = {
    app: await max("SELECT max(substr(id, 5)::int) AS n FROM application"),
    contract: await max("SELECT max(substr(id, 4)::int) AS n FROM contract"),
    customer: await max("SELECT max(id) AS n FROM customer"),
    consent: await max("SELECT max(id) AS n FROM consent"),
    ekyc: await max("SELECT max(id) AS n FROM ekyc_attempt"),
    snap: await max("SELECT max(id) AS n FROM exposure_snapshot"),
    cic: await max("SELECT max(id) AS n FROM cic_report"),
    score: await max("SELECT max(id) AS n FROM credit_score"),
    decision: await max("SELECT max(id) AS n FROM credit_decision"),
    task: await max("SELECT max(id) AS n FROM underwriting_task"),
    offer: await max("SELECT max(id) AS n FROM offer"),
    account: await max("SELECT max(id) AS n FROM disbursement_account"),
    loan: await max("SELECT max(id) AS n FROM loan"),
  };

  let n = 0;
  for (let m = 0; m < 6; m++) for (const t0 of startTimes(m)) simulate(++n, t0, m);
  ids.app += n;

  const decided = ["KO", "RJ", "AP", "RF"].reduce((s, k) => s + (stats[`decided:${k}`] ?? 0), 0);
  console.log(`Hồ sơ: ${n}. Có quyết định: ${decided} (${((decided / n) * 100).toFixed(1)}%)`);
  for (const k of ["KO", "RJ", "RF", "AP"]) console.log(`  ${k}: ${(((stats[`decided:${k}`] ?? 0) / decided) * 100).toFixed(1)}%`);
  console.log(Object.entries(stats).sort().map(([k, v]) => `${k}=${v}`).join("  "));
  if (DRY) return db.end();

  await db.query("BEGIN");
  for (const [table, cols] of Object.entries(T) as [Table, readonly string[]][]) {
    if (table === "application") continue;
    if (table === "customer") {
      await insert(db, "customer", cols, rows.customer);
      await insert(db, "application", T.application, rows.application);
      continue;
    }
    await insert(db, table, cols, rows[table]);
  }
  for (const t of ["customer", "consent", "ekyc_attempt", "exposure_snapshot", "cic_report", "credit_score", "credit_decision", "duplicate_flag",
    "underwriting_task", "offer", "disbursement_account", "loan", "audit_log"])
    await db.query(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), GREATEST((SELECT max(id) FROM ${t}), 1))`);
  await db.query(`SELECT setval('application_no', ${ids.app}), setval('contract_no', GREATEST(${ids.contract}, 1))`);
  await db.query("COMMIT");
  const refreshed = await db.query("SELECT to_regclass('kpi.application_fact') AS v");
  if (refreshed.rows[0].v) await db.query("SELECT kpi.refresh()");
  await db.end();
  console.log("Đã ghi dữ liệu lịch sử.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
