# ERD

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

## 1. Phạm vi

Mô hình dữ liệu của LendFlow cho luồng To-Be, ở mức thực thể và trường chính. Bản đầy đủ có kiểu dữ liệu và ràng buộc là [lendflow-schema.sql](lendflow-schema.sql) (PostgreSQL 16). File này đã được nạp vào một database thử, kèm 15 thao tác vi phạm quy tắc; cả 15 đều bị chặn.

Dữ liệu của khoản vay sau giải ngân (lịch trả nợ, thu nợ) thuộc core banking, không lưu ở đây. Số tiền tính bằng đồng.

Bản vẽ gốc là [lendflow-erd.drawio](lendflow-erd.drawio), mở bằng draw.io, gồm ba trang. Trên mỗi trang, bảng màu xanh thuộc nhóm đó, bảng màu xám thuộc nhóm khác và chỉ hiện khóa chính. Quan hệ tới staff_user chỉ vẽ ở trang 3 để hai trang đầu đỡ rối.

## 2. Hồ sơ và quyết định tín dụng

![ERD hồ sơ và quyết định tín dụng](lendflow-erd-1-ho-so-quyet-dinh.png)

## 3. Đề nghị, hợp đồng và giải ngân

![ERD đề nghị, hợp đồng và giải ngân](lendflow-erd-2-de-nghi-hop-dong-giai-ngan.png)

## 4. Dùng chung

Người dùng nội bộ, audit log, thông báo và webhook.

![ERD dùng chung](lendflow-erd-3-dung-chung.png)

## 5. Thực thể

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

## 6. Quy tắc được ràng buộc ở mức dữ liệu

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
