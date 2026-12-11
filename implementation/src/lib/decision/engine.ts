// Engine quyết định cài đúng D1–D5 của loan-decision-table.md.
// D1 chạy ở T-05 (preCheck), D2–D5 chạy ở T-09 (decide).

import { addMonths, ageAt, daysBetween, monthlyInstallment, presentValue } from "./finance";
import { RS_1_0, type Ruleset, type ScoreBand } from "./ruleset";

export type KoCode = "KO-01" | "KO-02" | "KO-03" | "KO-04" | "KO-05";
export type RjCode = "RJ-01" | "RJ-02" | "RJ-03" | "RJ-04";
export type RfCode = "RF-01" | "RF-02" | "RF-03" | "RF-04" | "RF-05" | "RF-06" | "RF-07";
export type CicClass = "MISSING" | "REJECT" | "NO_HISTORY" | "WARNING" | "NORMAL";
export type Outcome = "AUTO_APPROVE" | "AUTO_REJECT" | "REFER";

export interface Application {
  applicationDate: Date;
  dateOfBirth: Date;
  monthlyIncome: number;
  requestedAmount: number;
  termMonths: number;
}

/** Dữ liệu nội bộ Lumen lấy từ core banking ở T-05. */
export interface LumenExposure {
  outstandingBalance: number;
  monthlyInstallment: number;
  maxDaysPastDue: number;
  lastRejectedAt?: Date | null;
}

export type CicReport =
  | { status: "ERROR" }
  | { status: "NO_RECORD" }
  | {
      status: "RECORD";
      worstCurrentDebtGroup: number; // 1–5
      activeLenderCount: number;
      totalOutstanding: number; // dư nợ tại tổ chức khác
      hadGroup3to5In36Months: boolean;
    };

export interface DecisionInput {
  application: Application;
  lumen: LumenExposure;
  duplicateFlag: boolean;
  cic: CicReport;
  score: number | null; // null: dịch vụ chấm điểm lỗi hoặc quá thời gian chờ
}

// ---------- D1

export interface PreCheckResult {
  rulesetVersion: string;
  knockouts: KoCode[];
  passed: boolean;
}

export function preCheck(
  app: Application,
  lumen: LumenExposure,
  rs: Ruleset = RS_1_0,
): PreCheckResult {
  const ko: KoCode[] = [];
  // A-36 (PF-03): tuổi tính theo tuổi tròn. A-35 (PF-02): từ ngày thứ 30 sau lần từ chối được nộp lại.
  const ageNow = ageAt(app.dateOfBirth, app.applicationDate);
  const ageAtMaturity = ageAt(app.dateOfBirth, addMonths(app.applicationDate, app.termMonths));
  if (ageNow < rs.minAgeAtApplication || ageAtMaturity > rs.maxAgeAtMaturity) ko.push("KO-01");
  if (app.monthlyIncome < rs.minIncome) ko.push("KO-02");
  if (lumen.maxDaysPastDue > 0) ko.push("KO-03");
  if (rs.maxTotalExposureAtLumen - lumen.outstandingBalance < rs.minLoanAmount) ko.push("KO-04");
  if (
    lumen.lastRejectedAt &&
    daysBetween(lumen.lastRejectedAt, app.applicationDate) < rs.rejectionCooldownDays
  )
    ko.push("KO-05");
  return { rulesetVersion: rs.version, knockouts: ko, passed: ko.length === 0 };
}

// ---------- D2

export function classifyCic(cic: CicReport, rs: Ruleset = RS_1_0): CicClass {
  if (cic.status === "ERROR") return "MISSING";
  if (cic.status === "RECORD" && cic.worstCurrentDebtGroup >= 3) return "REJECT";
  if (cic.status === "NO_RECORD") return "NO_HISTORY";
  if (cic.worstCurrentDebtGroup === 2) return "WARNING";
  if (cic.activeLenderCount >= rs.warningLenderCount) return "WARNING";
  if (cic.hadGroup3to5In36Months) return "WARNING";
  return "NORMAL";
}

// ---------- D3

export function scoreBand(score: number | null, rs: Ruleset = RS_1_0): ScoreBand {
  if (score === null) return "MISSING";
  for (const band of ["A", "B", "C", "D"] as const) {
    if (score >= rs.bands[band].minScore) return band;
  }
  return "E";
}

// ---------- D4

export interface LimitResult {
  annualRate: number;
  obligationNow: number;
  dtiNow: number;
  maxInstallment: number;
  limitByDti: number;
  limitByIncome: number;
  room: number;
  creditLimit: number;
  approvedAmount: number;
  installment: number;
  dtiAfter: number;
}

export function otherLenderOutstanding(cic: CicReport): number {
  return cic.status === "RECORD" ? cic.totalOutstanding : 0;
}

export function obligationNow(lumen: LumenExposure, cic: CicReport, rs: Ruleset = RS_1_0): number {
  return lumen.monthlyInstallment + rs.otherLenderInstallmentRatio * otherLenderOutstanding(cic);
}

export function computeLimit(
  band: "A" | "B" | "C" | "D",
  income: number,
  requestedAmount: number,
  termMonths: number,
  lumen: LumenExposure,
  cic: CicReport,
  rs: Ruleset = RS_1_0,
): LimitResult {
  const { annualRate, incomeMultiple } = rs.bands[band];
  const obligation = obligationNow(lumen, cic, rs);
  const maxInstallment = rs.maxDtiAfter * income - obligation;
  const limitByDti = presentValue(maxInstallment, annualRate, termMonths);
  const limitByIncome = incomeMultiple * income;
  const room = rs.maxTotalExposureAtLumen - lumen.outstandingBalance;
  const raw = Math.max(0, Math.min(limitByDti, limitByIncome, room));
  const creditLimit = Math.floor(raw / rs.limitRounding) * rs.limitRounding;
  const approvedAmount = Math.min(requestedAmount, creditLimit);
  const installment = approvedAmount > 0 ? monthlyInstallment(approvedAmount, annualRate, termMonths) : 0;
  return {
    annualRate,
    obligationNow: obligation,
    dtiNow: obligation / income,
    maxInstallment,
    limitByDti,
    limitByIncome,
    room,
    creditLimit,
    approvedAmount,
    installment,
    dtiAfter: (obligation + installment) / income,
  };
}

// ---------- D5

export interface DecisionResult {
  rulesetVersion: string;
  cicClass: CicClass;
  scoreBand: ScoreBand;
  limit: LimitResult | null;
  dtiNow: number;
  outcome: Outcome;
  /** Dòng D5 quyết định kết quả (hit policy FIRST). */
  decisiveCode: RjCode | RfCode | "AP-01";
  /** Mọi dòng RF khớp, làm lý do chuyển thẩm định (REQ-03, BR-CR-03). */
  referReasons: RfCode[];
}

export function decide(input: DecisionInput, rs: Ruleset = RS_1_0): DecisionResult {
  const { application: app, lumen, cic } = input;
  const cicClass = classifyCic(cic, rs);
  const band = scoreBand(input.score, rs);
  const dtiNow = obligationNow(lumen, cic, rs) / app.monthlyIncome;
  // A-34 (PF-01): thiếu CIC thì chưa biết dư nợ tại tổ chức khác, nên không tính D4.
  const limit =
    cicClass !== "MISSING" && (band === "A" || band === "B" || band === "C" || band === "D")
      ? computeLimit(band, app.monthlyIncome, app.requestedAmount, app.termMonths, lumen, cic, rs)
      : null;

  const rf: RfCode[] = [];
  if (cicClass === "MISSING" || band === "MISSING") rf.push("RF-07");
  if (input.duplicateFlag) rf.push("RF-01");
  if (cicClass === "WARNING") rf.push("RF-02");
  if (cicClass === "NO_HISTORY") rf.push("RF-03");
  if (band === "C" || band === "D") rf.push("RF-04");
  if (limit && limit.dtiAfter > rs.referDtiAfter) rf.push("RF-05");
  if (limit && limit.approvedAmount > rs.referAmountAbove) rf.push("RF-06");

  const base = { rulesetVersion: rs.version, cicClass, scoreBand: band, limit, dtiNow };
  const reject = (code: RjCode): DecisionResult => ({ ...base, outcome: "AUTO_REJECT", decisiveCode: code, referReasons: [] });
  const refer = (): DecisionResult => ({ ...base, outcome: "REFER", decisiveCode: rf[0], referReasons: rf });

  // Thứ tự dòng đúng như bảng D5.
  if (cicClass === "REJECT") return reject("RJ-01");
  if (cicClass === "MISSING" || band === "MISSING") return refer();
  if (band === "E") return reject("RJ-02");
  if (dtiNow >= rs.rejectDtiNow) return reject("RJ-03");
  if (limit && limit.creditLimit < rs.minLoanAmount) return reject("RJ-04");
  if (rf.length > 0) return refer();
  return { ...base, outcome: "AUTO_APPROVE", decisiveCode: "AP-01", referReasons: [] };
}
