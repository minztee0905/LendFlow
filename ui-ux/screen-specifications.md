# ĐẶC TẢ MÀN HÌNH

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Thiết kế:** [Figma](https://www.figma.com/design/vq5zAk5GWPfWkkmtPhHbyw)

---

## 1. Phạm vi

Thiết kế cho phạm vi MVP: 9 màn hình ứng dụng khách hàng và 3 màn hình web nội bộ, dùng chung 8 component (Button, Input, App bar, Chip, Row, Checkbox, Note, Sidebar). File Figma có hai trang: Wireframes là bản phác thảo đen trắng, UI hoàn chỉnh là bản đã lên màu theo bảng màu ở mục 2. Dữ liệu trên màn hình lấy từ ca kiểm thử của [Decision Table](../requirements/business-rules/loan-decision-table.md): khách Nguyễn Văn An là TC-01, hồ sơ APP-000130 là TC-05.

Tài liệu chỉ ghi những gì bản thiết kế không tự thể hiện: story liên quan, điều kiện bật nút, trạng thái lỗi. AC đầy đủ nằm ở [Product Backlog](../requirements/user-stories/product-backlog.md).

Chưa vẽ: nhật ký kiểm toán (US-25), quản trị bộ rule (US-26), màn hình bán hàng (US-27), dashboard (US-28, dựng thẳng trên prototype ở giai đoạn 8, xem [Dashboard KPI](../data-models/kpi-dashboard.md)). Lưu nháp (US-02) và đề nghị hết hạn (US-20) không cần màn hình riêng.

## 2. Quy ước chung

- Ứng dụng khách hàng: khung 390 × 844, thanh tiêu đề có nút quay lại và bước hiện tại trên 6 bước; nút chính luôn ở đáy màn hình.
- Web nội bộ: khung 1440 × 900, menu trái theo vai trò (SRS mục 2).
- Số tiền hiển thị dạng `30.000.000 đ`; ngày `dd/mm/yyyy`.
- Bảng màu Lumen gồm 5 màu, lưu thành variable trong Figma: Ink `#14213D` (chữ, menu web), Lumen Blue `#3B5BDB` (hành động chính, mục đang chọn), Glow `#FFB020` (đang chờ, cần chú ý), Mint `#12B886` (đã duyệt, đã xác minh, đã giải ngân), Mist `#F1F4FB` (nền). Trạng thái dùng nền nhạt của màu tương ứng, chữ luôn là Ink. Font Be Vietnam Pro.
- Khách hàng chỉ thấy trạng thái theo cột "Khách hàng thấy" ở SRS mục 3; không bao giờ thấy điểm, CIC hay mã rule (BR-GEN-03).

## 3. Ứng dụng khách hàng

![Ứng dụng khách hàng](<Khách hàng (ứng dụng).png>)

| Mã | Màn hình | Story | Nút chính bật khi | Trạng thái và lỗi cần thể hiện |
| --- | --- | --- | --- | --- |
| SCR-01 | Nhập khoản vay | US-01 | Đủ số tiền, kỳ hạn, thu nhập hợp lệ | Số tiền ngoài 10–100 triệu: báo ngay dưới ô (BR-EL-01). Kỳ hạn chỉ chọn trong 6–36 tháng |
| SCR-02 | Đồng ý xử lý dữ liệu | US-03 | Chọn đủ hai mục | Nút ở trạng thái Disabled khi chưa đủ; "Xem chi tiết" mở nội dung đồng ý có phiên bản |
| SCR-03 | Định danh eKYC | US-04, US-05 | SDK báo hoàn tất | Wireframe vẽ trạng thái không đạt lần 1, còn 2 lần thử (D-01). Lần 3 không đạt: màn hình dừng hồ sơ. Lỗi kỹ thuật: "thử lại sau", không trừ lượt |
| SCR-04 | Đồng ý tra CIC | US-08 | Đã chọn đồng ý và nhập đủ 6 số OTP | Không đồng ý: hồ sơ ở Chờ đồng ý tra CIC, khách quay lại được (A-33) |
| SCR-05 | Đang xét duyệt | US-11, US-24 | – | Màn hình chung cho Đang kiểm tra, Đang xét, Chuyển thẩm định. Bị từ chối: màn hình theo mẫu thông báo đã duyệt, không nêu lý do |
| SCR-06 | Đề nghị khoản vay | US-16, US-17 | Số tiền chọn từ 10 triệu đến số được duyệt | Đổi số tiền hoặc kỳ hạn thì tính lại kỳ trả ngay; đổi kỳ hạn làm tuổi đáo hạn vượt 60 thì báo lỗi (BR-OF-04). Hiện hạn ký (BR-OF-05) |
| SCR-07 | Tài khoản nhận tiền | US-18 | Xác minh đạt | Chip "Đã xác minh" khi đạt. Tên không khớp, tài khoản đóng hoặc đã nhận tiền cho người khác: báo lỗi tại ô số tài khoản (EX-05, BR-SG-02) |
| SCR-08 | Ký hợp đồng | US-19 | Đã chọn ô xác nhận đọc hợp đồng; nút Ký bật khi nhập đủ OTP | Nút "Gửi mã OTP" chỉ bật sau ô xác nhận (C-06). Báo số lần nhập còn lại, OTP hết hạn, hợp đồng bị khóa 24 giờ (D-10) |
| SCR-09 | Đã giải ngân | US-21, US-24 | – | Trong lúc giải ngân hoặc lỗi giải ngân: dùng SCR-05 với chip "Đang giải ngân" |

### Mẫu thông báo

Khách chỉ nhận thông báo theo các mẫu dưới đây (BR-GEN-03, A-38, A-41), gửi qua ứng dụng và SMS (INT-08).

| Mã | Khi nào | Nội dung |
| --- | --- | --- |
| TB-01 | Nộp hồ sơ xong eKYC | Hồ sơ của bạn đã được nộp, Lumen đang xét duyệt. |
| TB-02 | Chờ đồng ý tra CIC | Vui lòng đồng ý cho Lumen tra cứu thông tin tín dụng để tiếp tục. |
| TB-03 | Bị từ chối | Rất tiếc, Lumen chưa thể cấp khoản vay cho bạn lúc này. |
| TB-04 | Được duyệt | Khoản vay của bạn đã được duyệt. Đề nghị có hiệu lực trong 7 ngày. |
| TB-05 | Chuyển thẩm định | Hồ sơ cần thêm thời gian xem xét, Lumen sẽ báo kết quả sớm. |
| TB-06 | Đã ký hợp đồng | Hợp đồng đã ký, Lumen đang chuyển tiền cho bạn. |
| TB-07 | Đã giải ngân | Tiền đã được chuyển vào tài khoản của bạn. |
| TB-08 | Gửi OTP đồng ý tra CIC | Mã OTP của bạn là {otp}. |
| TB-09 | Giải ngân chậm | Việc chuyển tiền đang chậm hơn dự kiến, Lumen đang xử lý. |
| TB-10 | Vận hành hủy khoản vay (US-23 AC-3) | Lumen chưa chuyển được tiền nên khoản vay đã được hủy, bạn không phải trả khoản nào. Lumen sẽ liên hệ bạn. |

## 4. Web nội bộ

![Web nội bộ](<Nội bộ (web).png>)

| Mã | Màn hình | Vai trò | Story | Ghi chú |
| --- | --- | --- | --- | --- |
| SCR-10 | Hàng đợi thẩm định | Thẩm định viên | US-12 | Bộ lọc: Tất cả, Chưa nhận, Của tôi, Chờ phê duyệt thứ hai. Cột Lý do chuyển hiện mọi mã RF. Mở hồ sơ thì hồ sơ được gán cho người mở |
| SCR-11 | Thẩm định hồ sơ | Thẩm định viên | US-12 đến US-15 | Lãi suất và nhóm điểm chỉ đọc. Số tiền duyệt vượt hạn mức thì nút Duyệt tắt. Từ chối bắt buộc chọn mã lý do. Nút "Chạy lại CIC và chấm điểm" chỉ hiện với RF-07. Hồ sơ RF-01 sau khi Duyệt chuyển sang Chờ phê duyệt thứ hai; người đã duyệt lần một không thấy nút phê duyệt lần hai |
| SCR-12 | Giải ngân lỗi | Vận hành | US-23 | Lỗi tạo khoản vay chỉ có nút Thử lại (cùng khóa idempotency). Lỗi lệnh chi có khung xử lý: nhập tài khoản mới (phải qua BR-SG-01, BR-SG-02) hoặc hủy. Số tiền không sửa được (BR-DB-02) |
