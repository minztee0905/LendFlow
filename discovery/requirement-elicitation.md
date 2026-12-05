# KẾ HOẠCH THU THẬP YÊU CẦU (REQUIREMENT ELICITATION)

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

## 1. Mục tiêu

Ở giai đoạn khảo sát cần làm rõ:

1. Luồng xử lý hồ sơ vay hiện tại và thời gian ở từng bước (đầu vào cho BPMN As-Is và pain point định lượng).
2. Chính sách tín dụng và cách đưa ra quyết định (đầu vào cho decision table).
3. Ràng buộc pháp lý được Pháp chế diễn giải ra sao (đầu vào cho business rule).
4. Hệ thống và đối tác hiện có (đầu vào cho API spec).
5. Dữ liệu đã có để đo KPI.

## 2. Phương pháp

| Phương pháp | Áp dụng cho | Kết quả mong đợi |
| --- | --- | --- |
| Phỏng vấn | Sponsor, Rủi ro, Pháp chế, Vận hành, Thẩm định | Mục tiêu, chính sách, ràng buộc, pain point |
| Quan sát công việc | Thẩm định viên | Thời gian thực tế của từng thao tác thủ công |
| Phân tích tài liệu | Chính sách tín dụng, mẫu hợp đồng, file đối soát giải ngân, văn bản pháp luật | Rule hiện hành, trường dữ liệu bắt buộc |
| Phân tích dữ liệu | Xuất dữ liệu hồ sơ 6 tháng gần nhất từ hệ thống quản lý hồ sơ | Baseline phễu, TAT, tỷ lệ duyệt |
| Focus group | Sales | Lý do khách hàng bỏ ngang |
| Khảo sát | Khách hàng đã nộp hồ sơ | Kỳ vọng thời gian, điểm khó chịu |
| Workshop | Rủi ro + Thẩm định + PO | Thống nhất rule và ngưỡng chuyển thẩm định thủ công |

Trong dự án cá nhân, các hoạt động trên được mô phỏng. Câu trả lời giả lập được ghi trong [Biên bản phỏng vấn](interview-notes.md); điểm nào chưa chắc được ghi thành giả định có mã trong [Nhật ký câu hỏi mở](open-questions-log.md).

## 3. Bộ câu hỏi

### 3.1. Sponsor – Giám đốc Khối Bán lẻ

- **SP-Q01:** Vấn đề lớn nhất của kênh cho vay tiền mặt hiện nay là gì? Nếu chỉ giải quyết được một vấn đề thì là vấn đề nào?
- **SP-Q02:** Dự án được coi là thành công khi chỉ số nào đạt mức nào, sau bao lâu?
- **SP-Q03:** Có chấp nhận đánh đổi tỷ lệ duyệt cao hơn lấy nợ xấu tăng không? Giới hạn là bao nhiêu?
- **SP-Q04:** Đối thủ đang duyệt và giải ngân trong bao lâu?
- **SP-Q05:** Có kênh hoặc sản phẩm nào chắc chắn không làm trong đợt này?

### 3.2. Quản lý Rủi ro tín dụng

- **RK-Q01:** Điều kiện tối thiểu để một hồ sơ được xem xét (tuổi, thu nhập, nơi cư trú, công việc) là gì?
- **RK-Q02:** Những trường hợp nào chắc chắn từ chối, không cần thẩm định?
- **RK-Q03:** Mô hình chấm điểm hiện có dùng những đầu vào nào? Điểm được chia thành các nhóm như thế nào?
- **RK-Q04:** Kết quả CIC được dùng ra sao: nhóm nợ, số khoản vay đang có, số lần tra cứu gần đây?
- **RK-Q05:** Hạn mức và lãi suất được xác định theo điểm như thế nào?
- **RK-Q06:** Hồ sơ nào bắt buộc phải có người thẩm định, kể cả khi điểm cao?
- **RK-Q07:** Ai được thay đổi rule và ngưỡng điểm? Thay đổi có cần phê duyệt không?
- **RK-Q08:** Chỉ số rủi ro nào được theo dõi để biết quyết định tự động có đang tốt không?

### 3.3. Thẩm định viên

- **UW-Q01:** Mô tả các bước từ khi nhận hồ sơ đến khi đề xuất quyết định. Mỗi bước mất bao lâu?
- **UW-Q02:** Lý do phổ biến nhất khiến hồ sơ phải yêu cầu bổ sung là gì?
- **UW-Q03:** Bạn xác minh thu nhập và nơi làm việc bằng cách nào?
- **UW-Q04:** Dấu hiệu nào khiến bạn nghi ngờ gian lận?
- **UW-Q05:** Bạn tự quyết được đến mức nào, khi nào phải trình cấp trên?

### 3.4. Pháp chế và Tuân thủ

- **LG-Q01:** Những bước nào trong luồng bắt buộc phải có sự đồng ý của khách hàng? Hình thức đồng ý nào được chấp nhận?
- **LG-Q02:** Yêu cầu eKYC đối với khoản vay giải ngân hoàn toàn trực tuyến hiện nay là gì?
- **LG-Q03:** Loại chữ ký điện tử nào được dùng cho hợp đồng tín dụng?
- **LG-Q04:** Những thông tin nào phải công khai cho khách hàng trước khi ký?
- **LG-Q05:** Hồ sơ điện tử và hợp đồng phải lưu trong bao lâu, ở dạng nào?
- **LG-Q06:** Khi từ chối, Lumen được và không được nói gì với khách hàng về lý do?

### 3.5. Vận hành giải ngân

- **OP-Q01:** Hiện giải ngân bằng cách nào, theo lô hay từng lệnh, vào giờ nào?
- **OP-Q02:** Những lỗi giải ngân thường gặp là gì và xử lý ra sao?
- **OP-Q03:** Đối soát với ngân hàng đối tác như thế nào, bao lâu một lần?
- **OP-Q04:** Làm sao bảo đảm không giải ngân trùng hoặc giải ngân sai tài khoản?

### 3.6. Sales

- **SL-Q01:** Khách hàng thường bỏ ngang ở bước nào và họ nói lý do gì?
- **SL-Q02:** Giấy tờ nào khách hàng hay thiếu hoặc ngại cung cấp?
- **SL-Q03:** Khách hàng hỏi nhiều nhất điều gì trong lúc chờ kết quả?

### 3.7. CNTT và An toàn thông tin

- **IT-Q01:** Hệ thống quản lý hồ sơ và core banking hiện có những giao diện tích hợp nào?
- **IT-Q02:** Lumen đã có hợp đồng với nhà cung cấp eKYC, chữ ký số và cổng giải ngân nào chưa?
- **IT-Q03:** Dữ liệu sinh trắc học và ảnh giấy tờ được lưu ở đâu, ai được xem?
- **IT-Q04:** Yêu cầu về thời gian phản hồi và tính sẵn sàng của luồng trực tuyến là gì?

### 3.8. Khảo sát khách hàng

- **KH-Q01:** Bạn đã dừng lại ở bước nào khi nộp hồ sơ, vì sao?
- **KH-Q02:** Bạn chấp nhận chờ kết quả tối đa bao lâu?
- **KH-Q03:** Bạn có sẵn sàng chụp khuôn mặt và quét chip CCCD trên điện thoại không?
- **KH-Q04:** Thông tin nào về khoản vay bạn muốn biết trước khi ký?

## 4. Dữ liệu cần thu thập

| Dữ liệu | Nguồn | Dùng cho |
| --- | --- | --- |
| Danh sách hồ sơ 6 tháng: ngày giờ nộp, mỗi lần đổi trạng thái, kết quả, số tiền | Hệ thống quản lý hồ sơ | Baseline phễu, TAT, tỷ lệ duyệt |
| Lý do từ chối và lý do yêu cầu bổ sung | Hệ thống quản lý hồ sơ, ghi chú thẩm định | Pain point, decision table |
| File đối soát giải ngân | Vận hành | Tỷ lệ giải ngân lỗi |
| Tỷ lệ quá hạn sau giải ngân theo tháng giải ngân | Rủi ro | Baseline KPI rủi ro |
| Chính sách tín dụng hiện hành | Rủi ro | Decision table |
| Mẫu hợp đồng, mẫu đồng ý | Pháp chế | Business rule, màn hình ký |

## 5. Tiêu chí hoàn thành khảo sát

- Mỗi stakeholder ở nhóm "Quản lý chặt" đã được phỏng vấn ít nhất một lần.
- Có baseline (dù là giả định) cho mọi KPI trong [Business Goals, KPI và phạm vi](business-goals-kpis-and-scope.md).
- Mọi câu hỏi chặn thiết kế BPMN To-Be đều có câu trả lời hoặc giả định.
- Sponsor đã đồng ý với phạm vi MVP.
