// Ngưỡng của bộ rule RS-1.0, lấy nguyên từ requirements/business-rules/loan-decision-table.md.
// Mọi số tiền tính bằng đồng.

export const MILLION = 1_000_000;

export type ScoreBand = "A" | "B" | "C" | "D" | "E" | "MISSING";

export interface BandTerms {
  minScore: number;
  annualRate: number; // 0.24 = 24%/năm
  incomeMultiple: number;
}

export interface Ruleset {
  version: string;
  // D1
  minAgeAtApplication: number;
  maxAgeAtMaturity: number;
  minIncome: number;
  maxTotalExposureAtLumen: number;
  minLoanAmount: number;
  rejectionCooldownDays: number;
  // D2
  warningLenderCount: number;
  // D3
  bands: Record<"A" | "B" | "C" | "D", BandTerms>;
  // D4
  otherLenderInstallmentRatio: number; // 5% dư nợ tại tổ chức khác thay cho kỳ trả
  maxDtiAfter: number; // trần DTI sau vay khi tính hạn mức
  limitRounding: number;
  // D5
  rejectDtiNow: number;
  referDtiAfter: number;
  referAmountAbove: number;
}

export const RS_1_0: Ruleset = {
  version: "RS-1.0",
  minAgeAtApplication: 20,
  maxAgeAtMaturity: 60,
  minIncome: 5 * MILLION,
  maxTotalExposureAtLumen: 100 * MILLION,
  minLoanAmount: 10 * MILLION,
  rejectionCooldownDays: 30,
  warningLenderCount: 4,
  bands: {
    A: { minScore: 720, annualRate: 0.24, incomeMultiple: 10 },
    B: { minScore: 660, annualRate: 0.3, incomeMultiple: 8 },
    C: { minScore: 600, annualRate: 0.36, incomeMultiple: 6 },
    D: { minScore: 540, annualRate: 0.42, incomeMultiple: 4 },
  },
  otherLenderInstallmentRatio: 0.05,
  maxDtiAfter: 0.5,
  limitRounding: MILLION,
  rejectDtiNow: 0.5,
  referDtiAfter: 0.4,
  referAmountAbove: 50 * MILLION,
};
