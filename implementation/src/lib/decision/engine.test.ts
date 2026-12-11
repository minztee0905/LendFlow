// TC-01 đến TC-15 của loan-decision-table.md, mục 12.
import { describe, expect, it } from "vitest";
import { decide, preCheck, type CicReport, type DecisionInput } from "./engine";
import { MILLION } from "./ruleset";

const M = MILLION;
const APPLIED = new Date(2026, 11, 10);

function bornYearsAgo(years: number): Date {
  // Sinh nhật đã qua 3 tháng trước ngày nộp, để tuổi tròn đúng bằng `years`.
  return new Date(APPLIED.getFullYear() - years, APPLIED.getMonth() - 3, APPLIED.getDate());
}

interface Case {
  age?: number;
  income?: number;
  requested?: number;
  term?: number;
  lumenOutstanding?: number;
  cic?: CicReport;
  otherDebt?: number;
  debtGroup?: number;
  score?: number | null;
  duplicate?: boolean;
}

function run(c: Case = {}) {
  const cic: CicReport =
    c.cic ?? {
      status: "RECORD",
      worstCurrentDebtGroup: c.debtGroup ?? 1,
      activeLenderCount: 1,
      totalOutstanding: (c.otherDebt ?? 40) * M,
      hadGroup3to5In36Months: false,
    };
  const input: DecisionInput = {
    application: {
      applicationDate: APPLIED,
      dateOfBirth: bornYearsAgo(c.age ?? 30),
      monthlyIncome: (c.income ?? 15) * M,
      requestedAmount: (c.requested ?? 30) * M,
      termMonths: c.term ?? 24,
    },
    lumen: { outstandingBalance: (c.lumenOutstanding ?? 0) * M, monthlyInstallment: 0, maxDaysPastDue: 0 },
    duplicateFlag: c.duplicate ?? false,
    cic,
    score: c.score === undefined ? 740 : c.score,
  };
  const pre = preCheck(input.application, input.lumen);
  return { pre, result: pre.passed ? decide(input) : null };
}

const pct = (x: number) => Math.round(x * 1000) / 10;

describe("Decision table RS-1.0", () => {
  it("TC-01 hồ sơ tốt: tự động duyệt 30, DTI sau vay 23,9%", () => {
    const { result } = run();
    expect(result?.outcome).toBe("AUTO_APPROVE");
    expect(result?.decisiveCode).toBe("AP-01");
    expect(result?.limit?.approvedAmount).toBe(30 * M);
    expect(pct(result!.limit!.dtiAfter)).toBe(23.9);
    expect(result?.limit?.installment).toBe(1_586_133);
  });

  it("TC-02 chưa đủ tuổi: KO-01", () => {
    expect(run({ age: 19 }).pre.knockouts).toEqual(["KO-01"]);
  });

  it("TC-03 quá tuổi tại đáo hạn: KO-01", () => {
    expect(run({ age: 59, term: 24 }).pre.knockouts).toEqual(["KO-01"]);
  });

  it("TC-04 nợ xấu: RJ-01", () => {
    const { result } = run({ debtGroup: 3 });
    expect(result?.outcome).toBe("AUTO_REJECT");
    expect(result?.decisiveCode).toBe("RJ-01");
  });

  it("TC-05 khoản lớn: RF-06, hạn mức 98, DTI sau vay 35,7%", () => {
    const { result } = run({ score: 680, requested: 60 });
    expect(result?.outcome).toBe("REFER");
    expect(result?.referReasons).toEqual(["RF-06"]);
    expect(result?.limit?.creditLimit).toBe(98 * M);
    expect(pct(result!.limit!.dtiAfter)).toBe(35.7);
  });

  it("TC-06 chưa có lịch sử tín dụng: RF-03", () => {
    const { result } = run({ score: 700, cic: { status: "NO_RECORD" } });
    expect(result?.outcome).toBe("REFER");
    expect(result?.referReasons).toEqual(["RF-03"]);
  });

  it("TC-07 điểm thấp: RJ-02", () => {
    expect(run({ score: 520 }).result?.decisiveCode).toBe("RJ-02");
  });

  it("TC-08 nợ nhiều, DTI hiện tại 55%: RJ-03", () => {
    const { result } = run({ otherDebt: 165 });
    expect(pct(result!.dtiNow)).toBe(55);
    expect(result?.decisiveCode).toBe("RJ-03");
  });

  it("TC-09 trùng thiết bị: RF-01", () => {
    const { result } = run({ duplicate: true });
    expect(result?.outcome).toBe("REFER");
    expect(result?.referReasons).toEqual(["RF-01"]);
  });

  it("TC-10 hết room: KO-04", () => {
    expect(run({ lumenOutstanding: 95 }).pre.knockouts).toEqual(["KO-04"]);
  });

  it("TC-11 hạn mức quá nhỏ: RJ-04, hạn mức 2", () => {
    const { result } = run({ income: 6, term: 6, score: 560, otherDebt: 50 });
    expect(result?.decisiveCode).toBe("RJ-04");
    expect(result?.limit?.creditLimit).toBe(2 * M);
  });

  it("TC-12 CIC không phản hồi: RF-07", () => {
    const { result } = run({ cic: { status: "ERROR" } });
    expect(result?.outcome).toBe("REFER");
    expect(result?.decisiveCode).toBe("RF-07");
    expect(result?.limit).toBeNull(); // A-34
  });

  it("A-35 bị từ chối 29 ngày trước: KO-05; 30 ngày trước: được nộp", () => {
    const app = {
      applicationDate: APPLIED,
      dateOfBirth: bornYearsAgo(30),
      monthlyIncome: 15 * M,
      requestedAmount: 30 * M,
      termMonths: 24,
    };
    const lumen = (days: number) => ({
      outstandingBalance: 0,
      monthlyInstallment: 0,
      maxDaysPastDue: 0,
      lastRejectedAt: new Date(APPLIED.getTime() - days * 86_400_000),
    });
    expect(preCheck(app, lumen(29)).knockouts).toEqual(["KO-05"]);
    expect(preCheck(app, lumen(30)).passed).toBe(true);
  });

  it("A-36 tuổi tròn: 60 tuổi 11 tháng tại ngày đáo hạn vẫn đạt", () => {
    // Sinh ngày 11/01/1968: tại 10/12/2028 (đáo hạn 24 tháng) là 60 tuổi 11 tháng.
    const pre = preCheck(
      { applicationDate: APPLIED, dateOfBirth: new Date(1968, 0, 11), monthlyIncome: 15 * M, requestedAmount: 30 * M, termMonths: 24 },
      { outstandingBalance: 0, monthlyInstallment: 0, maxDaysPastDue: 0 },
    );
    expect(pre.passed).toBe(true);
  });

  it("TC-13 đề nghị vượt hạn mức: RF-05, hạn mức 37, DTI sau vay 49,5%", () => {
    const { result } = run({ income: 8, requested: 80, score: 730 });
    expect(result?.outcome).toBe("REFER");
    expect(result?.referReasons).toEqual(["RF-05"]);
    expect(result?.limit?.creditLimit).toBe(37 * M);
    expect(pct(result!.limit!.dtiAfter)).toBe(49.5);
  });

  it("TC-14 nợ cần chú ý: RF-02", () => {
    const { result } = run({ debtGroup: 2 });
    expect(result?.referReasons).toEqual(["RF-02"]);
  });

  it("TC-15 điểm trung bình: RF-04, hạn mức 90", () => {
    const { result } = run({ score: 630, requested: 20 });
    expect(result?.referReasons).toEqual(["RF-04"]);
    expect(result?.limit?.creditLimit).toBe(90 * M);
  });
});
