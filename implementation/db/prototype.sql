-- Phần chỉ dùng cho prototype, nạp sau data-models/lendflow-schema.sql.

-- Sinh mã hồ sơ APP-000123 và mã hợp đồng HD-000123
CREATE SEQUENCE application_no START 1;
CREATE SEQUENCE contract_no START 1;

-- OTP đồng ý tra CIC (US-08). Schema chính chỉ lưu otp_transaction_id; xem PF-04.
CREATE SCHEMA proto;
CREATE TABLE proto.otp_challenge (
  id             text PRIMARY KEY,          -- otp_transaction_id
  application_id text NOT NULL REFERENCES application(id),
  purpose        text NOT NULL CHECK (purpose IN ('CIC_CONSENT')),
  code           text NOT NULL,
  attempts       integer NOT NULL DEFAULT 0,
  sent_at        timestamptz NOT NULL DEFAULT now(),
  verified_at    timestamptz
);

-- Trạng thái của các hệ thống bên ngoài giả lập (eKYC, ký điện tử, core banking, cổng giải ngân).
CREATE SCHEMA sandbox;

CREATE TABLE sandbox.ekyc_session (
  session_id     text PRIMARY KEY,
  application_id text NOT NULL,
  sdk_token      text NOT NULL,
  persona_id     text,
  outcome        text,                       -- PASSED hoặc mã lỗi giả lập
  status         text NOT NULL DEFAULT 'PENDING',
  evidence_id    text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  completed_at   timestamptz
);

CREATE TABLE sandbox.esign_envelope (
  envelope_id          text PRIMARY KEY,
  contract_id          text NOT NULL,
  document_hash        text NOT NULL,
  template_version     text NOT NULL,
  signer               jsonb NOT NULL,
  status               text NOT NULL DEFAULT 'PENDING',
  otp_code             text,
  otp_transaction_id   text,
  otp_sent_at          timestamptz,
  otp_attempts         integer NOT NULL DEFAULT 0,
  otp_count            integer NOT NULL DEFAULT 0,
  signed_at            timestamptz,
  signed_document_hash text
);

CREATE TABLE sandbox.core_loan (
  loan_id          text PRIMARY KEY,
  idempotency_key  text NOT NULL UNIQUE,
  request          jsonb NOT NULL,
  status           text NOT NULL,
  installment      bigint NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sandbox.payout (
  payout_id      text PRIMARY KEY,
  loan_id        text NOT NULL,
  amount         bigint NOT NULL,
  beneficiary    jsonb NOT NULL,
  status         text NOT NULL,
  failure_code   text,
  retryable      boolean,
  bank_reference text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- Kỳ trả nợ đầu của khoản vay, trích từ core banking (chỉ đọc) để tính FPD30 (KPI-07).
-- LendFlow không quản lý trả nợ; prototype chỉ có dữ liệu giả của giai đoạn 8.
CREATE TABLE sandbox.core_installment (
  core_loan_id      text PRIMARY KEY,
  due_date          date NOT NULL,
  days_past_due     integer NOT NULL CHECK (days_past_due >= 0),  -- tính đến extracted_at
  extracted_at      timestamptz NOT NULL
);

-- Công tắc tạo lỗi cho các tình huống ngoại lệ (bước 4 của prototype)
CREATE TABLE sandbox.switch (
  key   text PRIMARY KEY,
  value text NOT NULL
);
