# TỔNG QUAN TÍCH HỢP

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Đã chốt quyết định D-06 đến D-12 ở mục 6.

---

## 1. Phạm vi

LendFlow tích hợp với tám hệ thống: bảy pool ngoài trong [BPMN To-Be](../../process-models/to-be-process.md) và cổng SMS gửi OTP, thông báo (A-37). Tài liệu này nêu quy ước chung và chính sách xử lý lỗi. Endpoint và trường dữ liệu nằm ở [API spec](api-spec.md), luồng gọi ở [Sequence diagram](sequence-diagrams.md), schema đầy đủ ở [OpenAPI](lendflow-integrations.openapi.yaml).

```mermaid
flowchart LR
  App[Ứng dụng khách hàng<br/>có SDK eKYC]
  LF[LendFlow]
  UW[Màn hình thẩm định]
  App -->|SDK đọc chip, chụp mặt| EK[INT-01 eKYC]
  App <--> LF
  UW <--> LF
  LF --> EK
  LF --> CIC[INT-02 CIC]
  LF --> SC[INT-03 Chấm điểm<br/>nội bộ, Rủi ro]
  LF --> AV[INT-04 Xác minh tài khoản]
  LF <--> ES[INT-05 Ký điện tử]
  LF --> CB[INT-06 Core banking]
  LF <--> PG[INT-07 Cổng giải ngân]
  LF --> SMS[INT-08 Cổng SMS]
```

| Mã | Hệ thống | Bước To-Be | Kiểu gọi | Dữ liệu cá nhân gửi đi |
| --- | --- | --- | --- | --- |
| INT-01 | Nhà cung cấp eKYC | T-03, T-04 | App gọi qua SDK; LendFlow lấy kết quả từ server | Ảnh khuôn mặt, dữ liệu chip CCCD (qua SDK) |
| INT-02 | CIC | T-07 | Đồng bộ | Số CCCD, họ tên, ngày sinh, mã đồng ý |
| INT-03 | Dịch vụ chấm điểm | T-08 | Đồng bộ | Không gửi định danh; chỉ mã hồ sơ và biến đầu vào |
| INT-04 | Dịch vụ xác minh tài khoản | T-13 | Đồng bộ | Mã ngân hàng, số tài khoản |
| INT-05 | Nhà cung cấp ký điện tử | T-14, T-15 | Đồng bộ, kèm webhook | Hợp đồng, họ tên, số CCCD, số điện thoại |
| INT-06 | Core banking | T-05, T-16, sau T-17 | Đồng bộ | Số CCCD, thông tin khoản vay, tài khoản nhận tiền |
| INT-07 | Cổng giải ngân | T-17 | Bất đồng bộ, webhook | Tên, số tài khoản người nhận, số tiền |
| INT-08 | Cổng SMS | US-08, BR-GEN-03 | Bất đồng bộ | Số điện thoại, nội dung theo mẫu TB-01 đến TB-09 |

INT-08 gửi OTP đồng ý tra CIC và thông báo SMS; OTP ký hợp đồng do INT-05 tự gửi. INT-06 được gọi ở T-05 để lấy dư nợ, kỳ trả và số ngày quá hạn tại Lumen (KO-03, KO-04 trong [Decision Table](../business-rules/loan-decision-table.md)).

## 2. Nguyên tắc thiết kế

1. **Trung lập với nhà cung cấp.** LendFlow gọi một lớp adapter với hợp đồng trong tài liệu này; adapter chuyển đổi sang API thật của nhà cung cấp khi Lumen chọn xong (A-11). Đổi nhà cung cấp chỉ phải viết lại adapter.
2. **Không tin kết quả từ thiết bị.** Kết quả eKYC và ký điện tử luôn được LendFlow lấy lại từ server của nhà cung cấp, không dùng kết quả do ứng dụng gửi lên.
3. **Không gọi khi chưa cần.** CIC tính phí mỗi lượt tra, nên chỉ tra sau khi hồ sơ qua D1 và khách đã đồng ý (BR-CR-01). Báo cáo CIC được dùng lại trong 7 ngày (BR-CR-05).
4. **Tối thiểu dữ liệu.** Mỗi hệ thống chỉ nhận trường cần cho việc của nó. Dịch vụ chấm điểm không nhận họ tên hay số CCCD.
5. **Không giải ngân hai lần.** Mọi lời gọi tạo khoản vay hoặc lệnh chi đều có khóa idempotency. Nếu không rõ kết quả thì tra trạng thái, không gửi lệnh mới (BR-DB-02).

## 3. Quy ước chung

| Chủ đề | Quy ước |
| --- | --- |
| Bảo mật kênh | TLS 1.2 trở lên, xác thực hai chiều (mTLS) với hệ thống bên ngoài |
| Xác thực | OAuth 2.0 client credentials; token sống 15 phút |
| Mã truy vết | Header `X-Request-Id` (UUID) do LendFlow sinh, gửi kèm mọi lời gọi và ghi vào nhật ký |
| Idempotency | Header `Idempotency-Key` cho mọi lệnh POST tạo đối tượng. Cùng khóa và cùng nội dung thì trả lại kết quả cũ; cùng khóa nhưng khác nội dung thì trả `409` |
| Số tiền | Số nguyên, đơn vị đồng (VND). Decision table dùng triệu đồng, adapter quy đổi |
| Thời gian | ISO 8601 có múi giờ, ví dụ `2026-12-10T09:30:00+07:00` |
| Định dạng lỗi | `application/problem+json` (RFC 9457), có thêm `code` và `retryable` |
| Webhook | Ký bằng HMAC-SHA256 trong header `X-Signature`, có `X-Timestamp`. Từ chối nếu sai chữ ký hoặc lệch quá 5 phút. Loại trùng theo `eventId`. Nhận webhook xong vẫn gọi GET để đối chiếu trạng thái |
| Nhật ký | Không ghi ảnh, dữ liệu sinh trắc học, OTP. Số CCCD và số tài khoản che, chỉ giữ 4 số cuối |

Ví dụ lỗi:

```json
{
  "type": "https://lendflow.example/errors/upstream-timeout",
  "title": "CIC không phản hồi",
  "status": 504,
  "code": "CIC_TIMEOUT",
  "retryable": true,
  "requestId": "2b6f0c1e-4a7d-4c1a-9e55-0f2f6c3d9a11"
}
```

## 4. Phân loại lỗi

| Nhóm | HTTP | Ví dụ `code` | Xử lý |
| --- | --- | --- | --- |
| Tạm thời | 408, 429, 502, 503, 504, hết thời gian chờ | `CIC_TIMEOUT`, `RATE_LIMITED` | Thử lại theo mục 5, giữ nguyên `Idempotency-Key` |
| Dữ liệu sai | 400, 422 | `INVALID_ACCOUNT_NUMBER` | Không thử lại; báo khách nhập lại hoặc ghi lỗi |
| Xác thực | 401, 403 | `TOKEN_EXPIRED` | Lấy token mới một lần; vẫn lỗi thì báo CNTT |
| Trùng lặp | 409 | `IDEMPOTENCY_CONFLICT` | Không thử lại; báo CNTT vì là lỗi lập trình |
| Nghiệp vụ | 422 | `OTP_INVALID`, `EXPOSURE_LIMIT_EXCEEDED` | Theo từng API, xem API spec |

## 5. Thời gian chờ và thử lại

| Lời gọi | Thời gian chờ mỗi lần | Thử lại tự động | Hết lượt thử thì | Nguồn |
| --- | --- | --- | --- | --- |
| INT-01 lấy kết quả eKYC | 10 giây | 2 lần | Báo khách thử lại sau; không tính vào 3 lần eKYC không đạt | D-01 |
| INT-06 tra dư nợ (T-05) | 5 giây | 2 lần | Hồ sơ chờ, hệ thống thử lại mỗi 5 phút trong 1 giờ rồi báo CNTT | D-09 |
| INT-02 tra CIC | 30 giây | 2 lần, cách 10 và 30 giây | Chuyển thẩm định, RF-07 | D-03 |
| INT-03 chấm điểm | 5 giây | 2 lần | Chuyển thẩm định, RF-07 | D-03 |
| INT-04 xác minh tài khoản | 10 giây | 1 lần | Báo khách thử lại; chưa xác minh thì không được ký | BR-SG-03 |
| INT-05 tạo hợp đồng, gửi OTP, ký | 15 giây | 1 lần | Báo khách thử lại | |
| INT-06 tạo khoản vay (T-16) | 30 giây | 3 lần, cùng khóa | Chuyển Vận hành (EX-07) | Q-17 |
| INT-07 gửi lệnh chi | 30 giây | Xem D-08 | Chuyển Vận hành (EX-08) | D-04, D-08 |

Ngân sách thời gian cho quyết định tự động: tra dư nợ, CIC, chấm điểm và decision table cộng lại tối đa khoảng 3 phút nếu mọi lần thử đều hết thời gian chờ. Con số này nằm trong mục tiêu 5 phút của KPI-02.

## 6. Quyết định đã chốt

| Mã | Đề xuất | Lý do |
| --- | --- | --- |
| D-06 | Tích hợp qua lớp adapter trung lập; spec này là hợp đồng giữa LendFlow và adapter | Lumen chưa chọn nhà cung cấp (A-11) |
| D-07 | Thời gian chờ và số lần thử lại như mục 5 | Trả lời Q-18; giữ quyết định tự động trong 5 phút |
| D-08 | Lệnh chi hết thời gian chờ mà chưa rõ kết quả thì tra trạng thái, không gửi lệnh mới. Chỉ tạo lệnh mới khi lệnh cũ đã `FAILED` với mã lỗi tạm thời, tối đa 2 lần. Lỗi vĩnh viễn (tài khoản đóng, không tồn tại) chuyển Vận hành ngay | Làm rõ D-04: gửi lại lệnh khi chưa biết kết quả có thể giải ngân hai lần; gửi lại khi tài khoản đã đóng thì vô ích |
| D-09 | Core banking không phản hồi ở T-05 thì hồ sơ chờ và hệ thống tự thử lại, không từ chối, không bỏ qua kiểm tra | KO-03, KO-04 bắt buộc; không từ chối khách vì lỗi hệ thống (cùng tinh thần D-03) |
| D-10 | OTP ký có hiệu lực 5 phút; nhập sai 3 lần thì phải lấy OTP mới; tối đa 5 OTP cho mỗi hợp đồng, quá thì khóa hợp đồng 24 giờ | Hạn chế dò OTP mà không chặn khách nhập nhầm |
| D-11 | Khoản vay được tạo trên core ở trạng thái chờ giải ngân, chỉ kích hoạt khi giải ngân thành công; giải ngân thất bại hẳn thì hủy khoản vay trên core | Lãi chỉ tính từ ngày khách nhận tiền; không để khoản vay treo |
| D-12 | Cổng giải ngân chuyển tiền nhanh 24/7, nên giải ngân cả ngoài giờ hành chính | Trả lời Q-16; cần để đạt KPI-01 |
