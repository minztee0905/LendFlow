-- KPI của LendFlow, theo công thức ở discovery/business-goals-kpis-and-scope.md mục 4. PostgreSQL 16.
-- Nạp sau lendflow-schema.sql và implementation/db/prototype.sql (KPI-07 đọc bản trích kỳ trả nợ từ core).
-- Dashboard (US-28) chỉ gọi các hàm ở mục 3; mọi chỉ số đều tính lại được bằng tay từ bảng gốc.

CREATE SCHEMA kpi;

-- ---------------------------------------------------------------------------------------------
-- 1. Giờ làm việc (A-44): thứ Hai–thứ Sáu, 8:00–12:00 và 13:00–17:00 giờ Việt Nam, chưa trừ ngày lễ.
--    Một ngày làm việc = 8 giờ, như A-18.

CREATE FUNCTION kpi.working_hours(t1 timestamptz, t2 timestamptz) RETURNS numeric
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(sum(EXTRACT(epoch FROM LEAST(t2, s.close_at) - GREATEST(t1, s.open_at)) / 3600), 0)::numeric
    FROM generate_series((t1 AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, (t2 AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, interval '1 day') AS d(day)
   CROSS JOIN (VALUES (8, 12), (13, 17)) AS w(h_open, h_close)
   CROSS JOIN LATERAL (
     SELECT (d.day + make_interval(hours => w.h_open))  AT TIME ZONE 'Asia/Ho_Chi_Minh' AS open_at,
            (d.day + make_interval(hours => w.h_close)) AT TIME ZONE 'Asia/Ho_Chi_Minh' AS close_at) s
   WHERE EXTRACT(isodow FROM d.day) <= 5
     AND LEAST(t2, s.close_at) > GREATEST(t1, s.open_at)
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. Bảng sự kiện: một dòng mỗi hồ sơ, gom mốc thời gian từ các bảng gốc.
--    Materialized view, làm mới mỗi ngày (US-28 AC-3) bằng kpi.refresh().

CREATE MATERIALIZED VIEW kpi.application_fact AS
WITH final_decision AS (          -- quyết định cuối: tự động hoặc thủ công, không tính bước chờ phê duyệt lần hai
  SELECT DISTINCT ON (application_id) application_id, outcome, decided_at, cic_report_id, credit_score_id
    FROM credit_decision
   WHERE outcome IN ('AUTO_APPROVED', 'AUTO_REJECTED', 'MANUAL_APPROVED', 'MANUAL_REJECTED')
   ORDER BY application_id, decided_at DESC, id DESC
), first_manual AS (              -- quyết định đầu tiên của thẩm định viên nhận hồ sơ (KPI-06)
  SELECT DISTINCT ON (application_id) application_id, decided_at
    FROM credit_decision
   WHERE stage = 'MANUAL'
   ORDER BY application_id, decided_at, id
), assigned AS (
  SELECT application_id, min(created_at) AS at FROM audit_log WHERE action = 'TASK_ASSIGNED' GROUP BY 1
), abandoned AS (
  SELECT application_id, COALESCE(details->>'stage', from_status) AS stage FROM audit_log WHERE to_status = 'ABANDONED'
), consents AS (
  SELECT application_id,
         bool_or(consent_type = 'PERSONAL_DATA') AS personal_data,
         bool_or(consent_type = 'CIC') AS cic,
         min(consented_at) FILTER (WHERE consent_type = 'CIC') AS cic_consented_at
    FROM consent GROUP BY 1
), ekyc AS (
  SELECT application_id, bool_or(status = 'PASSED') AS passed FROM ekyc_attempt GROUP BY 1
), payouts AS (
  SELECT p.contract_id,
         min(p.sent_at) FILTER (WHERE p.attempt_no = 1) AS first_sent_at,
         bool_or(p.attempt_no = 1 AND p.status = 'FAILED') AS first_failed,
         min(p.completed_at) FILTER (WHERE p.status = 'SUCCEEDED') AS succeeded_at
    FROM payout p GROUP BY 1
), base AS (
  SELECT a.id,
         CASE WHEN a.referral_code IS NULL THEN 'DIRECT' ELSE 'SALES' END AS channel,
         a.status,
         a.created_at                    AS started_at,
         a.submitted_at,
         c.cic_consented_at,
         fd.decided_at,
         fd.outcome                      AS decision_outcome,
         fd.outcome IN ('AUTO_APPROVED', 'MANUAL_APPROVED') AS approved,
         t.id IS NOT NULL                AS manual_path,      -- đã qua thẩm định viên
         asg.at                          AS assigned_at,
         fm.decided_at                   AS manual_decided_at,
         ab.stage                        AS abandoned_stage,
         k.signed_at,
         po.first_sent_at,
         po.first_failed,
         CASE WHEN a.status = 'DISBURSED' THEN po.succeeded_at END AS disbursed_at,
         sc.score,
         ci.due_date                     AS first_due_date,
         ci.days_past_due                AS first_dpd,
         ci.extracted_at                 AS core_extracted_at,
         -- KPI-09: đủ bằng chứng tuân thủ
         COALESCE(e.passed, false) AND COALESCE(c.personal_data, false) AND COALESCE(c.cic, false)
           AND fd.cic_report_id IS NOT NULL AND k.signed_at IS NOT NULL AS evidence_complete
    FROM application a
    LEFT JOIN final_decision fd ON fd.application_id = a.id
    LEFT JOIN credit_score sc ON sc.id = fd.credit_score_id
    LEFT JOIN underwriting_task t ON t.application_id = a.id
    LEFT JOIN assigned asg ON asg.application_id = a.id
    LEFT JOIN first_manual fm ON fm.application_id = a.id
    LEFT JOIN abandoned ab ON ab.application_id = a.id
    LEFT JOIN consents c ON c.application_id = a.id
    LEFT JOIN ekyc e ON e.application_id = a.id
    LEFT JOIN contract k ON k.application_id = a.id
    LEFT JOIN payouts po ON po.contract_id = k.id
    LEFT JOIN loan l ON l.contract_id = k.id
    LEFT JOIN sandbox.core_installment ci ON ci.core_loan_id = l.core_loan_id
)
SELECT b.*,
       date_trunc('month', b.started_at   AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS cohort_month,
       date_trunc('month', b.decided_at   AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS decision_month,
       date_trunc('month', b.disbursed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS disbursed_month,
       date_trunc('month', b.first_sent_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS payout_month,
       kpi.working_hours(b.submitted_at, b.disbursed_at) / 8          AS tat_days,          -- KPI-01
       -- KPI-02 tính từ lúc khách đồng ý tra CIC (A-49); hồ sơ loại ở D1 chưa tới bước đó nên tính từ lúc nộp đủ
       EXTRACT(epoch FROM b.decided_at - COALESCE(b.cic_consented_at, b.submitted_at)) / 60 AS decision_minutes,    -- nhánh tự động
       kpi.working_hours(COALESCE(b.cic_consented_at, b.submitted_at), b.decided_at)       AS decision_work_hours, -- nhánh thủ công
       EXTRACT(epoch FROM b.cic_consented_at - b.submitted_at) / 60  AS cic_wait_minutes,  -- thời gian khách chờ, theo dõi riêng
       kpi.working_hours(b.assigned_at, b.manual_decided_at) * 60     AS review_minutes,    -- KPI-06
       CASE WHEN b.first_due_date + 30 < (b.core_extracted_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
            THEN b.first_dpd > 30 END                                 AS fpd30              -- KPI-07, chỉ khoản đã đủ 30 ngày sau kỳ đầu
  FROM base b;

CREATE UNIQUE INDEX ON kpi.application_fact (id);

CREATE TABLE kpi.refresh_log (refreshed_at timestamptz PRIMARY KEY DEFAULT now());

CREATE FUNCTION kpi.refresh() RETURNS timestamptz LANGUAGE sql AS $$
  REFRESH MATERIALIZED VIEW kpi.application_fact;
  INSERT INTO kpi.refresh_log DEFAULT VALUES RETURNING refreshed_at;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Truy vấn của dashboard. p_from, p_to: ngày đầu tháng; p_channel: NULL, 'DIRECT' hoặc 'SALES' (US-28 AC-2).
--    Mỗi KPI lọc theo tháng của chính sự kiện nó đo: KPI-03, KPI-04 theo tháng bắt đầu hồ sơ;
--    KPI-02, KPI-05, KPI-06 và tỷ lệ duyệt theo tháng quyết định; KPI-01, KPI-07, KPI-09 theo tháng giải ngân;
--    KPI-08 theo tháng gửi lệnh đầu.

CREATE FUNCTION kpi.summary(p_from date, p_to date, p_channel text DEFAULT NULL)
RETURNS TABLE (code text, value numeric, sample bigint)
LANGUAGE sql STABLE AS $$
  WITH f AS (SELECT * FROM kpi.application_fact WHERE p_channel IS NULL OR channel = p_channel)
  -- KPI-01: trung vị ngày làm việc từ nộp đủ đến giải ngân
  SELECT 'KPI-01', percentile_cont(0.5) WITHIN GROUP (ORDER BY tat_days)::numeric, count(*)
    FROM f WHERE disbursed_month BETWEEN p_from AND p_to
  UNION ALL  -- KPI-02 nhánh tự động: trung vị phút
  SELECT 'KPI-02-AUTO', percentile_cont(0.5) WITHIN GROUP (ORDER BY decision_minutes)::numeric, count(*)
    FROM f WHERE decision_month BETWEEN p_from AND p_to AND NOT manual_path
  UNION ALL  -- KPI-02 nhánh thủ công: trung vị giờ làm việc
  SELECT 'KPI-02-MANUAL', percentile_cont(0.5) WITHIN GROUP (ORDER BY decision_work_hours)::numeric, count(*)
    FROM f WHERE decision_month BETWEEN p_from AND p_to AND manual_path
  UNION ALL  -- Theo dõi: trung vị phút khách chờ từ lúc nộp đủ đến lúc đồng ý tra CIC (A-49)
  SELECT 'CIC-WAIT', percentile_cont(0.5) WITHIN GROUP (ORDER BY cic_wait_minutes)::numeric, count(*)
    FROM f WHERE decision_month BETWEEN p_from AND p_to AND cic_wait_minutes IS NOT NULL
  UNION ALL  -- KPI-03: bỏ ngang trước quyết định / đã bắt đầu; trượt eKYC 3 lần không tính (A-48)
  SELECT 'KPI-03', avg((status = 'ABANDONED')::int)::numeric, count(*)
    FROM f WHERE cohort_month BETWEEN p_from AND p_to
  UNION ALL  -- KPI-04: giải ngân / đã bắt đầu
  SELECT 'KPI-04', avg((status = 'DISBURSED')::int)::numeric, count(*)
    FROM f WHERE cohort_month BETWEEN p_from AND p_to
  UNION ALL  -- KPI-05: quyết định không cần thẩm định viên / tổng quyết định
  SELECT 'KPI-05', avg((NOT manual_path)::int)::numeric, count(*)
    FROM f WHERE decision_month BETWEEN p_from AND p_to
  UNION ALL  -- KPI-06: trung bình phút từ lúc nhận hồ sơ đến lúc ra quyết định
  SELECT 'KPI-06', avg(review_minutes)::numeric, count(*)
    FROM f WHERE decision_month BETWEEN p_from AND p_to AND manual_decided_at IS NOT NULL
  UNION ALL  -- KPI-07: FPD30 trên khoản đã đủ thời gian quan sát
  SELECT 'KPI-07', avg(fpd30::int)::numeric, count(*)
    FROM f WHERE disbursed_month BETWEEN p_from AND p_to AND fpd30 IS NOT NULL
  UNION ALL  -- KPI-08: khoản có lệnh gửi lần đầu bị lỗi / khoản có lệnh gửi lần đầu (A-47)
  SELECT 'KPI-08', avg(first_failed::int)::numeric, count(*)
    FROM f WHERE payout_month BETWEEN p_from AND p_to
  UNION ALL  -- KPI-09: khoản giải ngân đủ bằng chứng / khoản giải ngân
  SELECT 'KPI-09', avg(evidence_complete::int)::numeric, count(*)
    FROM f WHERE disbursed_month BETWEEN p_from AND p_to
  UNION ALL  -- Chỉ số theo dõi: tỷ lệ duyệt trên hồ sơ có quyết định
  SELECT 'APPROVAL', avg(approved::int)::numeric, count(*)
    FROM f WHERE decision_month BETWEEN p_from AND p_to
$$;

-- Xu hướng theo tháng: chạy summary cho từng tháng
CREATE FUNCTION kpi.trend(p_from date, p_to date, p_channel text DEFAULT NULL)
RETURNS TABLE (month date, code text, value numeric, sample bigint)
LANGUAGE sql STABLE AS $$
  SELECT m::date, s.code, s.value, s.sample
    FROM generate_series(p_from, p_to, interval '1 month') AS m
   CROSS JOIN LATERAL kpi.summary(m::date, m::date, p_channel) s
$$;

-- Phễu theo tháng bắt đầu hồ sơ (KPI-03, KPI-04)
CREATE FUNCTION kpi.funnel(p_from date, p_to date, p_channel text DEFAULT NULL)
RETURNS TABLE (step int, label text, applications bigint)
LANGUAGE sql STABLE AS $$
  WITH f AS (
    SELECT * FROM kpi.application_fact
     WHERE cohort_month BETWEEN p_from AND p_to AND (p_channel IS NULL OR channel = p_channel))
  SELECT * FROM (VALUES
    (1, 'Bắt đầu hồ sơ',      (SELECT count(*) FROM f)),
    (2, 'Nộp đủ (đạt eKYC)',  (SELECT count(*) FROM f WHERE submitted_at IS NOT NULL)),
    (3, 'Có quyết định',      (SELECT count(*) FROM f WHERE decided_at IS NOT NULL)),
    (4, 'Được duyệt',         (SELECT count(*) FROM f WHERE approved)),
    (5, 'Ký hợp đồng',        (SELECT count(*) FROM f WHERE signed_at IS NOT NULL)),
    (6, 'Giải ngân',          (SELECT count(*) FROM f WHERE status = 'DISBURSED'))
  ) AS v(step, label, applications)
$$;

-- Hồ sơ dừng trước quyết định, theo bước dừng
CREATE FUNCTION kpi.dropoff(p_from date, p_to date, p_channel text DEFAULT NULL)
RETURNS TABLE (stage text, applications bigint)
LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN status = 'EKYC_FAILED' THEN 'EKYC_FAILED' ELSE abandoned_stage END, count(*)
    FROM kpi.application_fact
   WHERE cohort_month BETWEEN p_from AND p_to AND (p_channel IS NULL OR channel = p_channel)
     AND (status = 'ABANDONED' OR status = 'EKYC_FAILED')
   GROUP BY 1
   ORDER BY 2 DESC
$$;

-- Lý do chuyển thẩm định: mọi dòng RF khớp ở quyết định tự động (giải thích KPI-05)
CREATE FUNCTION kpi.refer_reasons(p_from date, p_to date, p_channel text DEFAULT NULL)
RETURNS TABLE (rule_code text, applications bigint, share numeric)
LANGUAGE sql STABLE AS $$
  WITH referred AS (
    SELECT DISTINCT ON (d.application_id) d.id, d.application_id
      FROM credit_decision d
      JOIN kpi.application_fact f ON f.id = d.application_id
     WHERE d.stage = 'AUTOMATED' AND d.outcome = 'REFERRED'
       AND f.decision_month BETWEEN p_from AND p_to AND (p_channel IS NULL OR f.channel = p_channel)
     ORDER BY d.application_id, d.decided_at)
  SELECT h.rule_code, count(*), count(*)::numeric / (SELECT count(*) FROM referred)
    FROM referred r JOIN decision_rule_hit h ON h.decision_id = r.id
   WHERE h.rule_code LIKE 'RF-%'
   GROUP BY 1
   ORDER BY 1
$$;
