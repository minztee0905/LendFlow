// Hợp đồng gọi 7 tích hợp, đúng đường dẫn và trường dữ liệu trong api-spec.md.
import { call, POLICY } from "./client";
export { IntegrationError } from "./client";

// INT-01 eKYC
export const ekyc = {
  createSession: (applicationId: string) =>
    call<{ sessionId: string; sdkToken: string; expiresAt: string }>("POST", "/ekyc/v1/sessions", { applicationId }, POLICY.once),
  result: (sessionId: string) =>
    call<{
      status: "PASSED" | "FAILED" | "PENDING";
      chip: { authentic: boolean; idNumber: string; fullName: string; dateOfBirth: string; expiryDate: string };
      liveness: { passed: boolean };
      faceMatch: { score: number; passed: boolean };
      failureReasons: string[];
      evidenceId: string;
      completedAt: string;
    }>("GET", `/ekyc/v1/sessions/${sessionId}/result`, undefined, POLICY.ekycResult),
};

// INT-02 CIC
export interface CicResponse {
  reportId: string;
  queriedAt: string;
  hasRecord: boolean;
  worstCurrentDebtGroup: number | null;
  activeLenderCount: number;
  hadBadDebtLast36Months: boolean;
  totalOutstanding: number;
}
export const cic = {
  report: (req: { applicationId: string; idNumber: string; fullName: string; dateOfBirth: string; consentId: string; consentAt: string }) =>
    call<CicResponse>("POST", "/cic/v1/reports", req, POLICY.cic),
};

// INT-03 Chấm điểm: không gửi định danh (nguyên tắc 4)
export const scoring = {
  score: (applicationId: string, features: Record<string, number | boolean | null>) =>
    call<{ score: number; modelVersion: string; reasonCodes: string[]; scoredAt: string }>(
      "POST", "/scoring/v1/scores", { applicationId, features }, POLICY.scoring),
};

// INT-04 Xác minh tài khoản
export const accountVerification = {
  inquire: (bankCode: string, accountNumber: string) =>
    call<{ accountStatus: "ACTIVE" | "CLOSED" | "NOT_FOUND"; accountName: string | null }>(
      "POST", "/account-verification/v1/inquiries", { bankCode, accountNumber }, POLICY.accountVerification),
};

// INT-05 Ký điện tử
export interface EnvelopeEvidence {
  envelopeId: string;
  status: string;
  signedAt: string | null;
  templateVersion: string;
  documentHash: string;
  signedDocumentHash: string | null;
  evidence: { otpTransactionId: string; phone: string } | null;
}
export const esign = {
  create: (req: { contractId: string; documentHash: string; templateVersion: string; signer: { fullName: string; idNumber: string; phone: string } }) =>
    call<{ envelopeId: string }>("POST", "/esign/v1/envelopes", req, POLICY.esign),
  sendOtp: (envelopeId: string) =>
    call<{ otpTransactionId: string; sentTo: string; otpRequestsLeft: number }>("POST", `/esign/v1/envelopes/${envelopeId}/otp`, {}, POLICY.esign),
  sign: (envelopeId: string, req: { otp: string; disclosureAcknowledgedAt: string; deviceId: string; ipAddress: string }) =>
    call<EnvelopeEvidence>("POST", `/esign/v1/envelopes/${envelopeId}/sign`, req, POLICY.esign),
  get: (envelopeId: string) => call<EnvelopeEvidence>("GET", `/esign/v1/envelopes/${envelopeId}`, undefined, POLICY.esign),
};

// INT-06 Core banking
export const core = {
  exposure: (idNumber: string) =>
    call<{ outstandingBalance: number; monthlyInstallment: number; maxDaysPastDue: number }>(
      "POST", "/core/v1/exposure-inquiries", { idNumber }, POLICY.coreExposure),
  createLoan: (contractId: string, req: Record<string, unknown>) =>
    call<{ loanId: string; status: string; installmentAmount: number }>("POST", "/core/v1/loans", req, POLICY.coreLoan, { idempotencyKey: contractId }),
  activate: (loanId: string) => call<{ status: string }>("POST", `/core/v1/loans/${loanId}/activation`, {}, POLICY.once),
  cancel: (loanId: string) => call<{ status: string }>("POST", `/core/v1/loans/${loanId}/cancellation`, {}, POLICY.once),
};

// INT-07 Cổng giải ngân
export interface PayoutStatus { payoutId: string; status: "PROCESSING" | "SUCCEEDED" | "FAILED"; failureCode: string | null; retryable: boolean | null; bankReference: string | null }
export const payouts = {
  send: (req: { payoutId: string; loanId: string; amount: number; beneficiary: { bankCode: string; accountNumber: string; accountName: string }; narrative: string }) =>
    call<{ payoutId: string; status: string }>("POST", "/payouts/v1/payouts", req, POLICY.payout, { idempotencyKey: req.payoutId }),
  get: (payoutId: string) => call<PayoutStatus>("GET", `/payouts/v1/payouts/${payoutId}`, undefined, POLICY.once),
};
