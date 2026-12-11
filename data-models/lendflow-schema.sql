-- LendFlow: schema PostgreSQL 16, sinh từ ERD (data-models/erd.md).
-- Số tiền: bigint, đơn vị đồng. Tỷ lệ: numeric, 0,24 nghĩa là 24%.

CREATE TABLE staff_user (
  id            serial PRIMARY KEY,
  full_name     text NOT NULL,
  role          text NOT NULL CHECK (role IN ('UNDERWRITER','OPERATIONS','RISK_MANAGER','BUSINESS','COMPLIANCE','SALES','SPONSOR','ADMIN')),
  referral_code text UNIQUE,
  active        boolean NOT NULL DEFAULT true,
  CHECK (referral_code IS NULL OR role = 'SALES')
);

CREATE TABLE customer (
  id            serial PRIMARY KEY,
  id_number     char(12) NOT NULL UNIQUE,          -- số CCCD, mã hóa khi lưu (NFR-07)
  full_name     text NOT NULL,
  date_of_birth date NOT NULL,
  phone         text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE application (
  id               text PRIMARY KEY,               -- APP-000123
  customer_id      integer REFERENCES customer(id), -- có sau khi eKYC đạt
  phone            text NOT NULL,
  device_id        text NOT NULL,
  requested_amount bigint NOT NULL CHECK (requested_amount BETWEEN 10000000 AND 100000000), -- BR-EL-01
  term_months      integer NOT NULL CHECK (term_months BETWEEN 6 AND 36),
  monthly_income   bigint NOT NULL CHECK (monthly_income > 0),
  referral_code    text REFERENCES staff_user(referral_code),
  status           text NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
                     'DRAFT','EKYC_FAILED','SCREENING','ON_HOLD','AWAITING_CIC_CONSENT','UNDER_DECISION',
                     'REFERRED','PENDING_SECOND_APPROVAL','REJECTED','OFFERED','EXPIRED','SIGNED',
                     'DISBURSING','DISBURSEMENT_EXCEPTION','DISBURSED','CANCELLED','ABANDONED')),
  submitted_at     timestamptz,                    -- lúc vào SCREENING, mốc của KPI-01, KPI-02
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
-- BR-EL-02: mỗi khách chỉ một hồ sơ chưa kết thúc
CREATE UNIQUE INDEX application_one_active_per_customer ON application (customer_id)
  WHERE status NOT IN ('EKYC_FAILED','REJECTED','EXPIRED','DISBURSED','CANCELLED','ABANDONED');

CREATE TABLE consent (
  id                 serial PRIMARY KEY,
  application_id     text NOT NULL REFERENCES application(id),
  consent_type       text NOT NULL CHECK (consent_type IN ('PERSONAL_DATA','BIOMETRIC','CIC')),
  content_version    text NOT NULL,
  device_id          text NOT NULL,
  otp_transaction_id text,
  consented_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (consent_type <> 'CIC' OR otp_transaction_id IS NOT NULL)  -- US-08: đồng ý tra CIC có OTP
);

CREATE TABLE ekyc_attempt (
  id              serial PRIMARY KEY,
  application_id  text NOT NULL REFERENCES application(id),
  attempt_no      integer NOT NULL CHECK (attempt_no BETWEEN 1 AND 3),  -- D-01
  session_id      text NOT NULL UNIQUE,
  status          text NOT NULL CHECK (status IN ('PENDING','PASSED','FAILED')),
  failure_reasons text[] NOT NULL DEFAULT '{}',
  evidence_id     text,
  completed_at    timestamptz,
  UNIQUE (application_id, attempt_no)
);

CREATE TABLE duplicate_flag (
  id                     serial PRIMARY KEY,
  application_id         text NOT NULL REFERENCES application(id),
  flag_type              text NOT NULL CHECK (flag_type IN ('PHONE','DEVICE')),  -- BR-EL-05
  matched_application_id text NOT NULL REFERENCES application(id),
  CHECK (matched_application_id <> application_id)
);

CREATE TABLE exposure_snapshot (
  id                  serial PRIMARY KEY,
  application_id      text NOT NULL REFERENCES application(id),
  outstanding_balance bigint NOT NULL CHECK (outstanding_balance >= 0),
  monthly_installment bigint NOT NULL CHECK (monthly_installment >= 0),
  max_days_past_due   integer NOT NULL CHECK (max_days_past_due >= 0),
  queried_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE cic_report (
  id                       serial PRIMARY KEY,
  application_id           text NOT NULL REFERENCES application(id),
  report_id                text NOT NULL UNIQUE,
  consent_id               integer NOT NULL REFERENCES consent(id),   -- BR-CR-01
  has_record               boolean NOT NULL,
  worst_current_debt_group smallint CHECK (worst_current_debt_group BETWEEN 1 AND 5),
  active_lender_count      smallint NOT NULL DEFAULT 0,
  had_bad_debt_36m         boolean NOT NULL DEFAULT false,
  total_outstanding        bigint NOT NULL DEFAULT 0,
  queried_at               timestamptz NOT NULL DEFAULT now()        -- dùng lại trong 7 ngày (BR-CR-05)
);

CREATE TABLE credit_score (
  id             serial PRIMARY KEY,
  application_id text NOT NULL REFERENCES application(id),
  score          smallint NOT NULL CHECK (score BETWEEN 300 AND 850),
  model_version  text NOT NULL,
  reason_codes   text[] NOT NULL DEFAULT '{}',
  scored_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ruleset_version (
  id             serial PRIMARY KEY,
  version        text NOT NULL UNIQUE,              -- RS-1.0
  status         text NOT NULL CHECK (status IN ('DRAFT','ACTIVE','RETIRED')),
  definition     text NOT NULL,                     -- nội dung DMN
  proposed_by    integer NOT NULL REFERENCES staff_user(id),
  approved_by    integer REFERENCES staff_user(id), -- phải là RISK_MANAGER (BR-GEN-04), kiểm ở ứng dụng
  effective_from timestamptz,
  CHECK (status = 'DRAFT' OR (approved_by IS NOT NULL AND effective_from IS NOT NULL))
);
CREATE UNIQUE INDEX ruleset_one_active ON ruleset_version (status) WHERE status = 'ACTIVE';

CREATE TABLE credit_decision (
  id                   serial PRIMARY KEY,
  application_id       text NOT NULL REFERENCES application(id),
  ruleset_version_id   integer NOT NULL REFERENCES ruleset_version(id),  -- BR-GEN-02
  stage                text NOT NULL CHECK (stage IN ('SCREENING','AUTOMATED','MANUAL','SECOND_APPROVAL')),
  outcome              text NOT NULL CHECK (outcome IN ('PASSED_SCREENING','AUTO_APPROVED','AUTO_REJECTED','REFERRED',
                                                        'MANUAL_APPROVED','MANUAL_REJECTED','PENDING_SECOND_APPROVAL')),
  exposure_snapshot_id integer REFERENCES exposure_snapshot(id),
  cic_report_id        integer REFERENCES cic_report(id),   -- trống khi CIC lỗi (RF-07)
  credit_score_id      integer REFERENCES credit_score(id),
  credit_limit         bigint,
  approved_amount      bigint,
  approved_term        integer,
  annual_rate          numeric(5,4),
  dti_now              numeric(6,4),
  dti_after            numeric(6,4),
  decided_by           integer REFERENCES staff_user(id),   -- trống khi hệ thống quyết định
  reason_code          text,
  decided_at           timestamptz NOT NULL DEFAULT now(),
  CHECK ((stage IN ('MANUAL','SECOND_APPROVAL')) = (decided_by IS NOT NULL)),
  CHECK (stage NOT IN ('MANUAL','SECOND_APPROVAL') OR reason_code IS NOT NULL),       -- BR-CR-09
  CHECK (approved_amount IS NULL OR approved_amount <= credit_limit)                  -- BR-CR-07
);

CREATE TABLE decision_rule_hit (
  decision_id integer NOT NULL REFERENCES credit_decision(id),
  rule_code   text NOT NULL CHECK (rule_code ~ '^(KO|RJ|RF|AP)-[0-9]{2}$'),
  PRIMARY KEY (decision_id, rule_code)
);

CREATE TABLE underwriting_task (
  id                 serial PRIMARY KEY,
  application_id     text NOT NULL UNIQUE REFERENCES application(id),
  assignee_id        integer REFERENCES staff_user(id),
  status             text NOT NULL CHECK (status IN ('OPEN','IN_PROGRESS','PENDING_SECOND_APPROVAL','CLOSED')),
  first_approver_id  integer REFERENCES staff_user(id),
  second_approver_id integer REFERENCES staff_user(id),
  created_at         timestamptz NOT NULL DEFAULT now(),
  closed_at          timestamptz,
  CHECK (second_approver_id IS NULL OR second_approver_id <> first_approver_id)    -- BR-CR-08
);

CREATE TABLE offer (
  id              serial PRIMARY KEY,
  application_id  text NOT NULL REFERENCES application(id),
  decision_id     integer NOT NULL REFERENCES credit_decision(id),
  approved_amount bigint NOT NULL,
  approved_term   integer NOT NULL,
  annual_rate     numeric(5,4) NOT NULL,
  chosen_amount   bigint,
  chosen_term     integer CHECK (chosen_term BETWEEN 6 AND 36),
  status          text NOT NULL CHECK (status IN ('ACTIVE','ACCEPTED','EXPIRED')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL,                                          -- BR-OF-05
  CHECK (chosen_amount IS NULL OR chosen_amount BETWEEN 10000000 AND approved_amount)  -- BR-OF-04
);

CREATE TABLE disbursement_account (
  id               serial PRIMARY KEY,
  application_id   text NOT NULL REFERENCES application(id),
  bank_code        text NOT NULL,
  account_number   text NOT NULL,                   -- mã hóa khi lưu (NFR-07)
  account_name     text,
  status           text NOT NULL CHECK (status IN ('VERIFIED','REJECTED')),
  rejection_reason text CHECK (rejection_reason IN ('NAME_MISMATCH','ACCOUNT_CLOSED','ACCOUNT_NOT_FOUND','USED_BY_OTHER_CUSTOMER')),
  verified_at      timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'REJECTED') = (rejection_reason IS NOT NULL))
);

CREATE TABLE contract (
  id                      text PRIMARY KEY,         -- HD-000123, cũng là Idempotency-Key tạo khoản vay
  application_id          text NOT NULL UNIQUE REFERENCES application(id),
  offer_id                integer NOT NULL REFERENCES offer(id),
  disbursement_account_id integer NOT NULL REFERENCES disbursement_account(id),
  principal               bigint NOT NULL,
  term_months             integer NOT NULL,
  annual_rate             numeric(5,4) NOT NULL,
  installment_amount      bigint NOT NULL,
  template_version        text NOT NULL,
  document_hash           text NOT NULL,
  envelope_id             text NOT NULL UNIQUE,
  status                  text NOT NULL CHECK (status IN ('PENDING_SIGNATURE','SIGNED','LOCKED','EXPIRED')),
  disclosure_ack_at       timestamptz,              -- C-06
  signed_at               timestamptz,
  signed_document_hash    text,
  otp_transaction_id      text,
  CHECK (status <> 'SIGNED' OR (signed_at IS NOT NULL AND disclosure_ack_at IS NOT NULL
                                AND signed_document_hash IS NOT NULL AND otp_transaction_id IS NOT NULL))  -- BR-SG-04
);

CREATE TABLE loan (
  id           serial PRIMARY KEY,
  contract_id  text NOT NULL UNIQUE REFERENCES contract(id),   -- một hợp đồng, một khoản vay
  core_loan_id text NOT NULL UNIQUE,
  status       text NOT NULL CHECK (status IN ('PENDING_DISBURSEMENT','ACTIVE','CANCELLED')),  -- D-11
  created_at   timestamptz NOT NULL DEFAULT now(),
  activated_at timestamptz,
  cancelled_at timestamptz
);

CREATE TABLE payout (
  id                      text PRIMARY KEY,         -- HD-000123-1, cũng là Idempotency-Key
  contract_id             text NOT NULL REFERENCES contract(id),
  attempt_no              integer NOT NULL CHECK (attempt_no >= 1),
  amount                  bigint NOT NULL,
  disbursement_account_id integer NOT NULL REFERENCES disbursement_account(id),
  status                  text NOT NULL CHECK (status IN ('PROCESSING','SUCCEEDED','FAILED')),
  failure_code            text,
  retryable               boolean,
  bank_reference          text,
  sent_at                 timestamptz NOT NULL DEFAULT now(),
  completed_at            timestamptz,
  UNIQUE (contract_id, attempt_no),
  CHECK ((status = 'FAILED') = (failure_code IS NOT NULL))
);
-- BR-DB-02: mỗi hợp đồng giải ngân thành công nhiều nhất một lần, và không có hai lệnh cùng đang xử lý
CREATE UNIQUE INDEX payout_one_success_per_contract ON payout (contract_id) WHERE status = 'SUCCEEDED';
CREATE UNIQUE INDEX payout_one_in_flight_per_contract ON payout (contract_id) WHERE status = 'PROCESSING';

CREATE TABLE webhook_event (
  event_id     text PRIMARY KEY,                    -- loại trùng theo eventId
  source       text NOT NULL CHECK (source IN ('ESIGN','PAYOUT')),
  event_type   text NOT NULL,
  payload      jsonb NOT NULL,
  received_at  timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

CREATE TABLE notification (
  id             serial PRIMARY KEY,
  application_id text NOT NULL REFERENCES application(id),
  channel        text NOT NULL CHECK (channel IN ('IN_APP','SMS')),
  template_code  text NOT NULL,                      -- mẫu đã duyệt (BR-GEN-03)
  sent_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
  id             bigserial PRIMARY KEY,
  application_id text REFERENCES application(id),
  actor_type     text NOT NULL CHECK (actor_type IN ('CUSTOMER','STAFF','SYSTEM')),
  actor_id       text,
  action         text NOT NULL,
  from_status    text,
  to_status      text,
  details        jsonb NOT NULL DEFAULT '{}',        -- đã che số CCCD, số tài khoản (NFR-08)
  request_id     uuid,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- NFR-09: nhật ký chỉ ghi thêm
CREATE FUNCTION audit_log_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only';
END $$;
CREATE TRIGGER audit_log_no_update_delete BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION audit_log_append_only();
