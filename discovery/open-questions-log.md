# NHẬT KÝ CÂU HỎI MỞ VÀ GIẢ ĐỊNH (OPEN QUESTIONS & ASSUMPTIONS LOG)

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

## 1. Quy ước

- Mọi giả định có mã `A-xx`, mọi câu hỏi chưa có lời giải có mã `Q-xx`. Tài liệu khác chỉ tham chiếu mã, không tự lập danh sách riêng.
- Trạng thái câu hỏi: **Mở** (chưa có câu trả lời), **Có giả định** (đang dùng một phương án tạm, ghi mã A-xx), **Đã xác nhận** (stakeholder có thẩm quyền đã xác nhận), **Đóng** (không còn cần thiết).

Vì toàn bộ stakeholder là giả lập, chưa có mục nào ở trạng thái Đã xác nhận.

## 2. Giả định

| Mã | Giả định | Nguồn | Dùng ở |
| --- | --- | --- | --- |
| A-01 | Lumen nhận khoảng 9.000 hồ sơ vay tiền mặt mỗi tháng | Giả lập, Sponsor | Baseline phễu, dữ liệu giả |
| A-02 | Trung vị từ nộp đủ hồ sơ đến giải ngân là 3,5 ngày làm việc | SP-Q01 | KPI-01 |
| A-03 | 38% hồ sơ bỏ ngang trước quyết định; 12% hồ sơ được duyệt không ký hợp đồng | SP-Q01, SL-Q01 | KPI-03, KPI-04 |
| A-04 | Tỷ lệ duyệt trên hồ sơ có quyết định là 45% | Giả lập, Rủi ro | Chỉ số theo dõi |
| A-05 | 30% hồ sơ phải bổ sung giấy tờ ít nhất một lần, mỗi lần chờ 1–2 ngày | UW-Q01 | Pain point, KPI-01 |
| A-06 | Thẩm định thủ công tốn khoảng 40 phút công mỗi hồ sơ | UW-Q01 | KPI-06 |
| A-07 | Tiền vay chỉ được giải ngân vào tài khoản ngân hàng đứng tên người vay | Thực tiễn phổ biến, cần Pháp chế xác nhận | C-07, F-09 |
| A-08 | 2% lệnh giải ngân lỗi ở lần gửi đầu, chủ yếu do sai số tài khoản hoặc tên không khớp | OP-Q01 | KPI-08 |
| A-09 | FPD30 hiện tại là 4,5% | Giả lập, Rủi ro | KPI-07 |
| A-10 | Rule loại trừ: tuổi từ 20 đến 60 tại ngày đáo hạn, thu nhập từ 5 triệu đồng/tháng, không có nợ nhóm 3 trở lên trên CIC, không có nợ quá hạn tại Lumen | RK-Q02 | Decision table |
| A-11 | Lumen chưa chọn nhà cung cấp eKYC và chữ ký điện tử; đặc tả tích hợp trung lập với nhà cung cấp | IT-Q02 | API spec |
| A-12 | Sản phẩm trong phạm vi: vay tiền mặt tín chấp 10–100 triệu đồng, kỳ hạn 6–36 tháng, trả góp hằng tháng | Quyết định phạm vi, xem Q-01 | Phạm vi MVP, decision table |
| A-13 | Mô hình chấm điểm tín dụng đã có, do Rủi ro sở hữu, trả về điểm và nhóm điểm qua API nội bộ | Charter | API spec, decision table |
| A-14 | Khoản vay trên 50 triệu đồng luôn chuyển thẩm định thủ công | RK-Q06 | Decision table |
| A-15 | Lumen có 25 thẩm định viên. Cách tính: 5.580 hồ sơ có quyết định/tháng × 40 phút ≈ 3.720 giờ ≈ 23 FTE (160 giờ/FTE/tháng); làm tròn lên 25 người để có dư cho nghỉ phép và hồ sơ phải xử lý lại | Suy ra từ A-01, A-03, A-06 | Quy đổi KPI-05, KPI-06 ra nhân lực |
| A-16 | Trung vị từ nộp đủ hồ sơ đến có quyết định là khoảng 2 ngày làm việc; 1,5 ngày còn lại của A-02 nằm ở khâu hẹn ký hợp đồng và chờ giải ngân theo lô | Suy ra từ A-02, A-05, UW-Q01, SL-Q01, OP-Q01; cần đối chiếu dữ liệu thật (Q-19) | Baseline KPI-02 |

## 3. Câu hỏi mở

### 3.1. Pháp lý

| Mã | Câu hỏi | Cần xác nhận | Ảnh hưởng | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Q-01 | Thông tư 43/2016 (giới hạn 100 triệu đồng dư nợ cho vay tiêu dùng mỗi khách hàng của công ty tài chính) có bị sửa đổi hoặc thay thế sau năm 2019 không? | Pháp chế | REG-03, C-04, A-12 | Có giả định | Giới hạn 100 triệu đã đối chiếu trong văn bản hợp nhất năm 2019. Ngưỡng 400 triệu của Thông tư 29/2026 không áp dụng vì Thông tư 39/2016 Điều 5 khoản 2 điểm g để cho vay tiêu dùng của công ty tài chính theo văn bản riêng. Giả định: giới hạn 100 triệu còn hiệu lực. |
| Q-02 | Sau khi Thông tư 29/2026 bãi bỏ Điều 32c và 32h, yêu cầu nào về cho vay bằng phương tiện điện tử và eKYC còn hiệu lực? | Pháp chế | REG-02, C-01, F-03 | Đóng | Đã trả lời bằng văn bản hợp nhất 86/VBHN-NHNN: còn Điều 32a, 32b, 32d, 32đ, 32e. Tóm tắt tại mục 3 Bối cảnh pháp lý. |
| Q-03 | Hình thức đồng ý dùng thông tin tín dụng để chấm điểm nào được chấp nhận trên kênh số (đánh dấu ô, OTP, chữ ký điện tử)? Kết quả tra CIC được dùng trong bao lâu? | Pháp chế | REG-04, REG-06, C-02, F-04 | Mở | Thông tư 15/2023 không đặt yêu cầu đồng ý riêng khi tổ chức tín dụng tra CIC; yêu cầu đồng ý đến từ Luật 91/2025 Điều 27. |
| Q-04 | Loại chữ ký điện tử dùng cho hợp đồng tín dụng: chữ ký số có chứng thư hay chữ ký điện tử dạng OTP? | Pháp chế, CNTT | REG-05, C-05, F-10 | Mở | Ảnh hưởng chi phí và trải nghiệm ký. |
| Q-05 | Khi từ chối, Lumen phải hoặc không được công bố gì về lý do? | Pháp chế | LG-Q06, F-13 | Có giả định | Giả định: chỉ thông báo kết quả bằng mẫu đã duyệt, không nêu điểm hay nội dung CIC. |
| Q-06 | Hồ sơ điện tử, dữ liệu sinh trắc học và hợp đồng phải lưu bao lâu? Hồ sơ bị từ chối hoặc bỏ ngang thì xóa sau bao lâu? | Pháp chế, ATTT | REG-05, REG-06, ERD | Mở | |
| Q-07 | Có phải kiểm tra danh sách cấm, danh sách cảnh báo về phòng, chống rửa tiền ở bước khởi tạo khoản vay không? | Tuân thủ | REG-07 | Mở | |
| Q-20 | Văn bản hướng dẫn Luật 91/2025 quy định gì về sự đồng ý khi xử lý dữ liệu sinh trắc học? | Pháp chế | REG-06, C-02, F-03 | Mở | Chưa xác minh được nghị định hướng dẫn. |

### 3.2. Chính sách tín dụng

| Mã | Câu hỏi | Cần xác nhận | Ảnh hưởng | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Q-08 | Ngưỡng điểm cụ thể cho ba nhánh tự động duyệt, chuyển thẩm định, tự động từ chối là bao nhiêu? | Rủi ro | F-06, KPI-05 | Mở | Sẽ đặt ngưỡng giả định khi làm decision table. |
| Q-09 | Hạn mức và lãi suất được tính từ điểm, thu nhập và nghĩa vụ nợ hiện có như thế nào? Có giới hạn tỷ lệ nợ trên thu nhập (DTI) không? | Rủi ro | F-08, decision table | Mở | |
| Q-10 | Khi Rủi ro và Kinh doanh bất đồng về thay đổi rule, ai là người quyết định cuối cùng? | Sponsor | RACI, F-16 | Mở | |
| Q-13 | Thẩm định viên có được duyệt khác với kết quả rule (override) không? Nếu có thì cần cấp nào phê duyệt và lưu lý do ra sao? | Rủi ro | F-07 | Mở | |
| Q-14 | Khách hàng bị từ chối được nộp lại sau bao lâu? | Rủi ro | F-01, decision table | Mở | |

### 3.3. Vận hành và tích hợp

| Mã | Câu hỏi | Cần xác nhận | Ảnh hưởng | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Q-15 | Lệnh giải ngân lỗi được xử lý lại tự động bao nhiêu lần trước khi chuyển Vận hành? | Vận hành | F-12, KPI-08 | Mở | |
| Q-16 | Có giải ngân ngoài giờ hành chính, cuối tuần không? | Vận hành, ngân hàng đối tác | F-11, KPI-01 | Mở | Quyết định cách tính ngày làm việc trong KPI-01. |
| Q-17 | Khi đã ký hợp đồng nhưng tạo khoản vay trên core banking thất bại thì xử lý thế nào? | Vận hành, CNTT | F-11 | Mở | Sẽ đặc tả trong sequence diagram. |
| Q-18 | Thời gian phản hồi tối đa chấp nhận được của từng đối tác (eKYC, CIC, chấm điểm) là bao lâu? | CNTT | API spec, KPI-02 | Mở | |

### 3.4. KPI và dữ liệu

| Mã | Câu hỏi | Cần xác nhận | Ảnh hưởng | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Q-11 | "Ngày làm việc" trong KPI-01 tính theo lịch nào: thứ Hai đến thứ Sáu, có trừ ngày lễ không? | PO, Vận hành | KPI-01, KPI-02 | Mở | Liên quan Q-16. |
| Q-12 | Hồ sơ dừng ở bước nào, sau bao lâu thì được coi là bỏ ngang (hết hạn)? | PO | KPI-03, KPI-04 | Có giả định | Giả định: không có thao tác trong 30 ngày thì hết hạn. |
| Q-19 | Dữ liệu lịch sử hồ sơ hiện có đủ thời điểm đổi trạng thái để tính baseline thật không? | CNTT | Baseline KPI | Mở | Nếu không, baseline giữ là giả định. |
