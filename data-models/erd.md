# ERD

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

## 1. Phạm vi

Mô hình dữ liệu của LendFlow cho luồng To-Be, ở mức thực thể và trường chính. Bản đầy đủ có kiểu dữ liệu và ràng buộc là [lendflow-schema.sql](lendflow-schema.sql) (PostgreSQL 16). File này đã được nạp vào một database thử, kèm 15 thao tác vi phạm quy tắc; cả 15 đều bị chặn.

Dữ liệu của khoản vay sau giải ngân (lịch trả nợ, thu nợ) thuộc core banking, không lưu ở đây. Số tiền tính bằng đồng.

## 2. Hồ sơ và quyết định tín dụng

```mermaid
erDiagram
  customer ||--o{ application : "nộp"
  staff_user |o--o{ application : "giới thiệu"
  application ||--o{ consent : "có"
  application ||--o{ ekyc_attempt : "có"
  application ||--o{ duplicate_flag : "có"
  application ||--o{ exposure_snapshot : "có"
  application ||--o{ cic_report : "có"
  consent ||--o{ cic_report : "cho phép"
  application ||--o{ credit_score : "có"
  application ||--o{ credit_decision : "có"
  ruleset_version ||--o{ credit_decision : "áp dụng"
  exposure_snapshot |o--o{ credit_decision : "đầu vào"
  cic_report |o--o{ credit_decision : "đầu vào"
  credit_score |o--o{ credit_decision : "đầu vào"
  credit_decision ||--|{ decision_rule_hit : "khớp"
  staff_user |o--o{ credit_decision : "quyết định"
  application ||--o| underwriting_task : "có"
  staff_user |o--o{ underwriting_task : "xử lý"

  customer {
    serial id PK
    char id_number UK "số CCCD"
    text full_name
    date date_of_birth
  }
  application {
    text id PK "APP-000123"
    int customer_id FK
    bigint requested_amount
    int term_months
    bigint monthly_income
    text status
    timestamptz submitted_at
  }
  consent {
    serial id PK
    text consent_type "PERSONAL_DATA, BIOMETRIC, CIC"
    text content_version
    timestamptz consented_at
  }
  ekyc_attempt {
    serial id PK
    int attempt_no "1 đến 3"
    text status
    text evidence_id
  }
  cic_report {
    serial id PK
    text report_id UK
    int consent_id FK
    bool has_record
    smallint worst_current_debt_group
    bigint total_outstanding
  }
  credit_score {
    serial id PK
    smallint score
    text model_version
  }
  credit_decision {
    serial id PK
    int ruleset_version_id FK
    text stage
    text outcome
    bigint credit_limit
    bigint approved_amount
    int decided_by FK "trống nếu hệ thống"
    text reason_code
  }
  decision_rule_hit {
    int decision_id PK
    text rule_code PK "KO, RJ, RF, AP"
  }
  ruleset_version {
    serial id PK
    text version UK "RS-1.0"
    text status
    int approved_by FK
  }
  underwriting_task {
    serial id PK
    int assignee_id FK
    int first_approver_id FK
    int second_approver_id FK
  }
```

## 3. Đề nghị, hợp đồng và giải ngân

```mermaid
erDiagram
  application ||--o{ offer : "có"
  credit_decision ||--o{ offer : "tạo"
  application ||--o{ disbursement_account : "khai báo"
  application ||--o| contract : "có"
  offer ||--o| contract : "thành"
  disbursement_account ||--o{ contract : "nhận tiền"
  contract ||--o| loan : "tạo trên core"
  contract ||--o{ payout : "chi"
  application ||--o{ notification : "gửi"
  application ||--o{ audit_log : "ghi"

  offer {
    serial id PK
    bigint approved_amount
    int approved_term
    numeric annual_rate
    bigint chosen_amount
    timestamptz expires_at
    text status
  }
  disbursement_account {
    serial id PK
    text bank_code
    text account_number
    text account_name
    text status
  }
  contract {
    text id PK "HD-000123"
    bigint principal
    text template_version
    text document_hash
    timestamptz signed_at
    text otp_transaction_id
    text status
  }
  loan {
    serial id PK
    text contract_id UK
    text core_loan_id UK
    text status
  }
  payout {
    text id PK "HD-000123-1"
    int attempt_no
    bigint amount
    text status
    text failure_code
  }
  notification {
    serial id PK
    text channel
    text template_code
  }
  audit_log {
    bigserial id PK
    text actor_type
    text action
    text from_status
    text to_status
    uuid request_id
  }
  webhook_event {
    text event_id PK
    text source
    jsonb payload
  }
```

## 4. Thực thể

| Thực thể | Ý nghĩa | Nguồn dữ liệu |
| --- | --- | --- |
| `customer` | Người vay, định danh bằng số CCCD đọc từ chip | INT-01 |
| `application` | Hồ sơ vay; trạng thái theo [SRS mục 3](../requirements/srs/srs-lendflow.md) | Khách hàng |
| `consent` | Mỗi lần đồng ý, kèm phiên bản nội dung | US-03, US-08 |
| `ekyc_attempt` | Mỗi lần eKYC, tối đa 3 lần không đạt | INT-01 |
| `duplicate_flag` | Cờ trùng số điện thoại hoặc thiết bị với hồ sơ khác | BR-EL-05 |
| `exposure_snapshot` | Dư nợ, kỳ trả, quá hạn tại Lumen lúc kiểm tra loại trừ | INT-06 |
| `cic_report` | Báo cáo CIC, dùng lại trong 7 ngày | INT-02 |
| `credit_score` | Điểm và phiên bản mô hình | INT-03 |
| `ruleset_version` | Phiên bản bộ rule; tại một thời điểm chỉ một phiên bản có hiệu lực | BR-GEN-04 |
| `credit_decision` | Mỗi lần ra quyết định: kiểm tra loại trừ, tự động, thủ công, phê duyệt thứ hai | Decision table, thẩm định viên |
| `decision_rule_hit` | Các mã rule khớp của một quyết định | BR-EL-03, BR-CR-03 |
| `underwriting_task` | Việc thẩm định của một hồ sơ chuyển thẩm định | US-12 đến US-14 |
| `offer` | Đề nghị khoản vay và lựa chọn của khách | US-16, US-17 |
| `disbursement_account` | Mỗi tài khoản khách nhập và kết quả xác minh | INT-04 |
| `contract` | Hợp đồng và bằng chứng ký | INT-05 |
| `loan` | Tham chiếu khoản vay trên core | INT-06 |
| `payout` | Mỗi lệnh chi; một hợp đồng có thể có nhiều lệnh khi gửi lại | INT-07 |
| `webhook_event` | Webhook đã nhận, để loại trùng | Tổng quan tích hợp |
| `notification` | Thông báo đã gửi khách | US-24 |
| `audit_log` | Nhật ký kiểm toán, chỉ ghi thêm | NFR-09 |
| `staff_user` | Nhân viên Lumen và vai trò | SRS mục 2 |

## 5. Quy tắc được ràng buộc ở mức dữ liệu

| Quy tắc | Ràng buộc trong schema |
| --- | --- |
| BR-EL-01 | `application.requested_amount` từ 10 đến 100 triệu, `term_months` từ 6 đến 36 |
| BR-EL-02 | Chỉ mục unique một phần: mỗi `customer_id` một hồ sơ chưa kết thúc |
| BR-CR-01 | `cic_report.consent_id` bắt buộc; đồng ý tra CIC phải có OTP |
| BR-CR-07 | `approved_amount` không vượt `credit_limit` |
| BR-CR-08 | Người phê duyệt thứ hai khác người thứ nhất |
| BR-CR-09 | Quyết định thủ công phải có `decided_by` và `reason_code` |
| BR-GEN-04 | Chỉ một `ruleset_version` ở trạng thái ACTIVE |
| BR-OF-04 | `chosen_amount` từ 10 triệu đến `approved_amount` |
| BR-SG-04 | Hợp đồng SIGNED phải có thời điểm ký, xác nhận đã nhận thông tin, hash, mã giao dịch OTP |
| BR-DB-02 | Mỗi hợp đồng một `loan`; nhiều nhất một `payout` SUCCEEDED và một `payout` PROCESSING |
| NFR-09 | Trigger chặn UPDATE và DELETE trên `audit_log` |

Các quy tắc cần dữ liệu ngoài bảng hoặc tính toán (decision table, hạn 7 ngày, người phê duyệt rule phải thuộc Rủi ro) được kiểm ở tầng ứng dụng.
