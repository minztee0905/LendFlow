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
| A-17 | Vận hành mất khoảng 10 phút công cho mỗi khoản giải ngân (kiểm tra hợp đồng, tạo khoản vay, lập lệnh) | Giả lập, OP-Q01 | Phân bổ thời gian As-Is |
| A-18 | Phân bổ 3,5 ngày của hồ sơ điển hình: chờ hàng đợi 1,0 ngày; thẩm định đến quyết định 1,0 ngày; hẹn ký 1,0 ngày; ký đến giải ngân 0,5 ngày. Ngày làm việc 8 giờ | Suy ra từ A-02, A-16, UW-Q01, SL-Q01, OP-Q01 | Pain point PP-01, PP-02, PP-04 |
| A-19 | Phân rã bỏ ngang mỗi tháng: 1.350 hồ sơ bỏ trước khi nộp đủ; 2.295 hồ sơ (30% của 7.650 hồ sơ nộp đủ) phải bổ sung, 1.150 trong số đó bỏ; 920 hồ sơ rút trong lúc chờ quyết định; 22 khoản hủy sau giải ngân lỗi | Suy ra từ A-03, A-05, A-08 | Phễu As-Is, dữ liệu giả |
| A-20 | Khoản vay bình quân 45 triệu đồng | Giả lập | Quy đổi pain point ra giá trị giải ngân |
| A-21 | 20% hồ sơ có quyết định vi phạm rule loại trừ (khoảng 1.116 hồ sơ/tháng) | Giả lập, RK-Q02 | PP-06, decision table |
| A-22 | Thời hạn và số lần thử: As-Is hủy hồ sơ nếu quá 5 ngày không bổ sung; To-Be cho thử lại eKYC 3 lần, đề nghị hết hạn sau 7 ngày, CIC hoặc chấm điểm quá thời gian chờ thì chuyển thẩm định, hệ thống tự gửi lại lệnh giải ngân 2 lần | Quyết định D-01 đến D-04 trong To-Be | BPMN, API spec |
| A-23 | Điểm tín dụng thang 300–850, chia nhóm A ≥ 720, B 660–719, C 600–659, D 540–599, E < 540 | Giả lập, Rủi ro | Decision table D3 |
| A-24 | Lãi suất năm cố định theo nhóm điểm: A 24%, B 30%, C 36%, D 42%, tính trên dư nợ giảm dần; chưa đối chiếu quy định về lãi suất | Giả lập, Rủi ro | Decision table D3, D4 |
| A-25 | Hạn mức là mức nhỏ nhất giữa: số tiền giữ DTI sau vay ≤ 50%; hệ số thu nhập (A 10, B 8, C 6, D 4); room 100 triệu. Nghĩa vụ ở tổ chức tín dụng khác ước bằng 5% dư nợ CIC | Giả lập, Rủi ro | Decision table D4 |
| A-26 | Thu nhập do khách tự khai, không yêu cầu chứng từ với hồ sơ tự động duyệt; thẩm định viên xác minh thu nhập ở hồ sơ chuyển thẩm định | Giả lập, Rủi ro | Decision table, F-01 |
| A-27 | CIC Cảnh báo khi có nợ nhóm 2 hiện tại, hoặc dư nợ tại từ 4 tổ chức tín dụng, hoặc từng có nợ nhóm 3–5 trong 36 tháng | Giả lập, Rủi ro | Decision table D2 |
| A-28 | Tự động duyệt chỉ khi DTI sau vay ≤ 40%; từ 40% đến 50% chuyển thẩm định | Giả lập, Rủi ro | Decision table D5 |
| A-29 | Quản lý Rủi ro quyết định cuối cùng về rule và ngưỡng; Kinh doanh được đề xuất và tham vấn | Thực tiễn quản trị rủi ro phổ biến, xem Q-10 | BR-GEN-04 |
| A-30 | Khách bị từ chối được nộp lại sau 30 ngày | Giả lập, Rủi ro | BR-EL-04, D1 |
| A-31 | Phân bổ 5.580 hồ sơ có quyết định: 20% KO, 14% RJ, 40% chuyển thẩm định, 26% tự động duyệt; thẩm định viên duyệt 47,5% hồ sơ được chuyển | Suy ra từ A-04, A-21, KPI-05 | Decision table mục 11, dữ liệu giả |
| A-32 | Sprint 2 tuần, năng lực nhóm phát triển khoảng 35 story point mỗi sprint | Giả lập, PO | Kế hoạch sprint trong Product Backlog |
| A-33 | Hồ sơ nháp hoặc chờ đồng ý tra CIC không có thao tác trong 30 ngày thì chuyển sang Bỏ ngang; hồ sơ vẫn được giữ để tính phễu, dữ liệu cá nhân xóa theo Q-06 | Giả lập | US-02, US-08, SRS mục 3 |
| A-34 | Nhóm CIC là Thiếu (RF-07) thì không tính hạn mức D4; thẩm định viên chỉ duyệt được sau khi chạy lại tra CIC | Prototype, PF-01 | Decision table D4, SCR-11 |
| A-35 | Khách bị từ chối được nộp lại từ ngày thứ 30 kể từ lần từ chối | Prototype, PF-02 | Decision table D1, KO-05 |
| A-36 | Tuổi tại ngày nộp và tại ngày đáo hạn tính theo tuổi tròn | Prototype, PF-03 | Decision table D1, KO-01 |
| A-37 | Có cổng SMS (INT-08) gửi OTP đồng ý tra CIC và thông báo SMS; OTP ký hợp đồng do nhà cung cấp ký điện tử gửi | Prototype, PF-04 | Tổng quan tích hợp, US-08 |
| A-38 | Thông báo gửi khách dùng 9 mẫu TB-01 đến TB-09 | Prototype, PF-05 | Đặc tả màn hình mục 3, BR-GEN-03 |
| A-39 | Hồ sơ thứ hai của cùng khách, phát hiện sau eKYC, chuyển Bỏ ngang và không tính là bị từ chối | Prototype, PF-06 | US-04 AC-3, BR-EL-02, BR-EL-04 |
| A-40 | Danh mục mã lý do quyết định thủ công gồm MA-01 đến MA-04 (duyệt) và MR-01 đến MR-04 (từ chối), do Rủi ro quản lý | Prototype, PF-07 | Decision table mục 9, BR-CR-09 |
| A-41 | Khách được báo bằng mẫu TB-10 khi Vận hành hủy khoản vay không giải ngân được | Prototype, PF-08 | Đặc tả màn hình mục 3, US-23 AC-3 |
| A-42 | Lệnh chi do Vận hành gửi lại được đánh số tiếp; từ lệnh thứ 3 trở đi, lỗi nào cũng chuyển Vận hành | Prototype, PF-09 | BR-DB-04, D-08 |
| A-43 | Số tiền thẩm định viên duyệt không vượt hạn mức D4 và không vượt số khách đề nghị | Prototype, PF-10 | BR-CR-07, decision table mục 9 |
| A-44 | Giờ làm việc dùng để tính KPI: thứ Hai đến thứ Sáu, 8:00–12:00 và 13:00–17:00 giờ Việt Nam, chưa trừ ngày lễ; một ngày làm việc là 8 giờ | Dashboard, Q-11 | KPI-01, KPI-02, KPI-06, kpi-queries.sql |
| A-45 | Dữ liệu dashboard là dữ liệu giả của 6 tháng sau go-live (hồ sơ bắt đầu 01/06–30/11/2026), sinh qua engine D1–D5 với tham số ở kpi-dashboard.md mục 2 | Dashboard | kpi-dashboard.md, US-28 |
| A-46 | Mục tiêu KPI-04 là ≥ 30%, suy ra từ KPI-03 ≤ 25%, tỷ lệ duyệt giữ 45% và tỷ lệ ký khoảng 90% | Dashboard, DF-01 | KPI-04 |
| A-47 | Mẫu số KPI-08 là số khoản có lệnh gửi lần đầu, không phải tổng số lệnh (lệnh gửi lại không làm giảm tỷ lệ) | Dashboard, DF-02 | KPI-08 |
| A-48 | KPI-03 không tính hồ sơ trượt eKYC đủ 3 lần; số KPI-03, KPI-04 của một tháng chốt sau cuối tháng 37 ngày (30 ngày đóng hồ sơ không thao tác, 7 ngày hạn đề nghị) | Dashboard, DF-03 | KPI-03, KPI-04 |
| A-49 | KPI-02 tính từ lúc khách đồng ý tra CIC, khớp NFR-01 và US-11 AC-6; thời gian khách chờ trước đó theo dõi riêng | Dashboard, DF-04 | KPI-02, SRS mục 3 |

## 3. Câu hỏi mở

### 3.1. Pháp lý

| Mã | Câu hỏi | Cần xác nhận | Ảnh hưởng | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Q-01 | Thông tư 43/2016 (giới hạn 100 triệu đồng dư nợ cho vay tiêu dùng mỗi khách hàng của công ty tài chính) có bị sửa đổi hoặc thay thế sau năm 2019 không? | Pháp chế | REG-03, C-04, A-12 | Có giả định | Giới hạn 100 triệu đã đối chiếu trong văn bản hợp nhất năm 2019. Ngưỡng 400 triệu của Thông tư 29/2026 không áp dụng vì Thông tư 39/2016 Điều 5 khoản 2 điểm g để cho vay tiêu dùng của công ty tài chính theo văn bản riêng. Giả định: giới hạn 100 triệu còn hiệu lực. |
| Q-02 | Sau khi Thông tư 29/2026 bãi bỏ Điều 32c và 32h, yêu cầu nào về cho vay bằng phương tiện điện tử và eKYC còn hiệu lực? | Pháp chế | REG-02, C-01, F-03 | Đóng | Đã trả lời bằng văn bản hợp nhất 86/VBHN-NHNN: còn Điều 32a, 32b, 32d, 32đ, 32e. Tóm tắt tại mục 3 Bối cảnh pháp lý. |
| Q-03 | Hình thức đồng ý dùng thông tin tín dụng để chấm điểm nào được chấp nhận trên kênh số (đánh dấu ô, OTP, chữ ký điện tử)? Kết quả tra CIC được dùng trong bao lâu? | Pháp chế | REG-04, REG-06, C-02, F-04 | Có giả định | Giả định: đánh dấu đồng ý kèm xác thực OTP; kết quả CIC dùng trong 7 ngày (cùng thời hạn đề nghị, A-22). Thông tư 15/2023 không đặt yêu cầu đồng ý riêng khi tổ chức tín dụng tra CIC; yêu cầu đồng ý đến từ Luật 91/2025 Điều 27. |
| Q-04 | Loại chữ ký điện tử dùng cho hợp đồng tín dụng: chữ ký số có chứng thư hay chữ ký điện tử dạng OTP? | Pháp chế, CNTT | REG-05, C-05, F-10 | Mở | Ảnh hưởng chi phí và trải nghiệm ký. |
| Q-05 | Khi từ chối, Lumen phải hoặc không được công bố gì về lý do? | Pháp chế | LG-Q06, F-13 | Có giả định | Giả định: chỉ thông báo kết quả bằng mẫu đã duyệt, không nêu điểm hay nội dung CIC. |
| Q-06 | Hồ sơ điện tử, dữ liệu sinh trắc học và hợp đồng phải lưu bao lâu? Hồ sơ bị từ chối hoặc bỏ ngang thì xóa sau bao lâu? | Pháp chế, ATTT | REG-05, REG-06, ERD | Mở | |
| Q-07 | Có phải kiểm tra danh sách cấm, danh sách cảnh báo về phòng, chống rửa tiền ở bước khởi tạo khoản vay không? | Tuân thủ | REG-07 | Mở | |
| Q-20 | Văn bản hướng dẫn Luật 91/2025 quy định gì về sự đồng ý khi xử lý dữ liệu sinh trắc học? | Pháp chế | REG-06, C-02, F-03 | Có giả định | Giả định: coi dữ liệu sinh trắc học là dữ liệu nhạy cảm, cần một lần đồng ý riêng, rõ ràng trước eKYC. |

### 3.2. Chính sách tín dụng

| Mã | Câu hỏi | Cần xác nhận | Ảnh hưởng | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Q-08 | Ngưỡng điểm cụ thể cho ba nhánh tự động duyệt, chuyển thẩm định, tự động từ chối là bao nhiêu? | Rủi ro | F-06, KPI-05 | Có giả định | A-23, A-28; bảng D3, D5 trong Decision Table. |
| Q-09 | Hạn mức và lãi suất được tính từ điểm, thu nhập và nghĩa vụ nợ hiện có như thế nào? Có giới hạn tỷ lệ nợ trên thu nhập (DTI) không? | Rủi ro | F-08, decision table | Có giả định | A-24, A-25; bảng D4. Trần DTI sau vay 50%. |
| Q-10 | Khi Rủi ro và Kinh doanh bất đồng về thay đổi rule, ai là người quyết định cuối cùng? | Sponsor | RACI, F-16 | Có giả định | A-29. |
| Q-13 | Thẩm định viên có được duyệt khác với kết quả rule (override) không? Nếu có thì cần cấp nào phê duyệt và lưu lý do ra sao? | Rủi ro | F-07 | Có giả định | Được duyệt hoặc từ chối hồ sơ chuyển thẩm định trong hạn mức, không đảo hồ sơ tự động từ chối, bắt buộc mã lý do; hồ sơ trùng lặp cần người thứ hai (BR-CR-06 đến BR-CR-09). |
| Q-14 | Khách hàng bị từ chối được nộp lại sau bao lâu? | Rủi ro | F-01, decision table | Có giả định | A-30. |

### 3.3. Vận hành và tích hợp

| Mã | Câu hỏi | Cần xác nhận | Ảnh hưởng | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Q-15 | Lệnh giải ngân lỗi được xử lý lại tự động bao nhiêu lần trước khi chuyển Vận hành? | Vận hành | F-12, KPI-08 | Có giả định | A-22: tự gửi lại 2 lần. |
| Q-16 | Có giải ngân ngoài giờ hành chính, cuối tuần không? | Vận hành, ngân hàng đối tác | F-11, KPI-01 | Có giả định | D-12: cổng giải ngân chạy 24/7, giải ngân cả ngoài giờ hành chính. |
| Q-17 | Khi đã ký hợp đồng nhưng tạo khoản vay trên core banking thất bại thì xử lý thế nào? | Vận hành, CNTT | F-11 | Có giả định | Hệ thống gửi lại; vẫn lỗi thì chuyển Vận hành (EX-07 trong To-Be). Chi tiết trong API spec. |
| Q-18 | Thời gian phản hồi tối đa chấp nhận được của từng đối tác (eKYC, CIC, chấm điểm) là bao lâu? | CNTT | API spec, KPI-02 | Có giả định | D-07: thời gian chờ và số lần thử lại trong Tổng quan tích hợp mục 5. |

### 3.4. KPI và dữ liệu

| Mã | Câu hỏi | Cần xác nhận | Ảnh hưởng | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Q-11 | "Ngày làm việc" trong KPI-01 tính theo lịch nào: thứ Hai đến thứ Sáu, có trừ ngày lễ không? | PO, Vận hành | KPI-01, KPI-02 | Có giả định | Liên quan Q-16. Giả định A-44: thứ Hai đến thứ Sáu, chưa trừ ngày lễ. |
| Q-12 | Hồ sơ dừng ở bước nào, sau bao lâu thì được coi là bỏ ngang (hết hạn)? | PO | KPI-03, KPI-04 | Có giả định | Giả định: không có thao tác trong 30 ngày thì hết hạn. |
| Q-19 | Dữ liệu lịch sử hồ sơ hiện có đủ thời điểm đổi trạng thái để tính baseline thật không? | CNTT | Baseline KPI | Mở | Nếu không, baseline giữ là giả định. |
