# BUSINESS RULES CATALOG

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Đề xuất. Chưa được stakeholder thực tế xác nhận.

---

## 1. Mục đích và phạm vi

Catalog là nguồn duy nhất cho phát biểu quy tắc nghiệp vụ của luồng To-Be ([to-be-process.md](../../process-models/to-be-process.md)). User story, acceptance criteria và kịch bản UAT tham chiếu quy tắc bằng mã. Ngưỡng định lượng của quyết định tín dụng nằm ở [Decision Table](loan-decision-table.md); catalog chỉ tham chiếu mã bảng.

Catalog không chứa cơ chế kỹ thuật như timeout, idempotency key hay định dạng lỗi; các nội dung đó nằm trong API spec.

## 2. Quy ước

**Mã quy tắc:** `BR-<nhóm>-<số>`. Mã đã cấp không đổi và không dùng lại.

| Nhóm | Phạm vi | Bước To-Be |
| --- | --- | --- |
| BR-GEN | Dùng chung | Mọi bước |
| BR-EL | Điều kiện vay và kiểm tra loại trừ | T-01, T-05 |
| BR-CR | Quyết định tín dụng | T-06 đến T-10 |
| BR-OF | Đề nghị khoản vay | T-11, T-12 |
| BR-SG | Xác minh tài khoản và ký hợp đồng | T-13 đến T-15 |
| BR-DB | Tạo khoản vay và giải ngân | T-16, T-17 |

**Loại quy tắc:** Ràng buộc (điều phải đúng), Điều kiện kích hoạt (khi X thì phải làm Y), Suy diễn (giá trị tính từ dữ liệu khác), Định nghĩa (nghĩa thống nhất của thuật ngữ), Phân quyền (ai được làm gì).

## 3. BR-GEN – Dùng chung

| Mã | Quy tắc | Loại | Nguồn |
| --- | --- | --- | --- |
| BR-GEN-01 | Quyết định tín dụng có năm giá trị: Tự động duyệt, Tự động từ chối, Chuyển thẩm định, Thẩm định viên duyệt, Thẩm định viên từ chối. | Định nghĩa | F-06 |
| BR-GEN-02 | Mỗi quyết định lưu phiên bản bộ rule, toàn bộ đầu vào, điểm, các mã rule khớp, thời điểm và người quyết định (nếu là quyết định thủ công). | Ràng buộc | REQ-04, C-09 |
| BR-GEN-03 | Thông báo từ chối gửi khách dùng mẫu đã duyệt, không nêu điểm, nội dung CIC hay mã rule. | Ràng buộc | Q-05 |
| BR-GEN-04 | Chỉ Quản lý Rủi ro được phê duyệt thay đổi ngưỡng hoặc dòng của decision table. Mỗi thay đổi tạo phiên bản mới; phiên bản đã dùng không được sửa. Hồ sơ đang xử lý dùng phiên bản có hiệu lực tại thời điểm ra quyết định. | Phân quyền | A-29, F-16 |
| BR-GEN-05 | Số tiền hạn mức làm tròn xuống đến 1 triệu đồng. | Suy diễn | Decision Table D4 |

## 4. BR-EL – Điều kiện vay và kiểm tra loại trừ

| Mã | Quy tắc | Loại | Nguồn |
| --- | --- | --- | --- |
| BR-EL-01 | Số tiền đề nghị từ 10 đến 100 triệu đồng, kỳ hạn từ 6 đến 36 tháng; ứng dụng không cho nhập ngoài khoảng này. | Ràng buộc | A-12 |
| BR-EL-02 | Mỗi số CCCD chỉ có một hồ sơ đang xử lý tại một thời điểm. | Ràng buộc | C-04 |
| BR-EL-03 | Hồ sơ khớp bất kỳ dòng nào của bảng D1 bị tự động từ chối trước khi xin đồng ý tra CIC; mọi mã KO khớp đều được lưu. | Điều kiện kích hoạt | REQ-02, Decision Table D1 |
| BR-EL-04 | Khách hàng bị từ chối không được nộp hồ sơ mới trong 30 ngày. Bỏ ngang, đề nghị hết hạn hoặc eKYC không đạt không tính là bị từ chối. | Ràng buộc | A-30, Q-14 |
| BR-EL-05 | Số điện thoại hoặc thiết bị đã gắn với hồ sơ của số CCCD khác thì hồ sơ được gắn cờ trùng lặp. Cờ không tự từ chối hồ sơ mà chuyển thẩm định (RF-01). | Điều kiện kích hoạt | REQ-06 |

## 5. BR-CR – Quyết định tín dụng

| Mã | Quy tắc | Loại | Nguồn |
| --- | --- | --- | --- |
| BR-CR-01 | Chỉ tra CIC và chấm điểm sau khi khách đồng ý dùng thông tin tín dụng (T-06). | Ràng buộc | C-02 |
| BR-CR-02 | Nhóm CIC, nhóm điểm và kết quả quyết định được suy ra theo bảng D2, D3, D5. | Suy diễn | Decision Table |
| BR-CR-03 | Hồ sơ chuyển thẩm định mang theo mọi mã RF khớp làm lý do chuyển. | Ràng buộc | REQ-03 |
| BR-CR-04 | CIC hoặc dịch vụ chấm điểm không phản hồi trong thời gian chờ thì hồ sơ được chuyển thẩm định (RF-07), không tự động từ chối. | Điều kiện kích hoạt | D-03 |
| BR-CR-05 | Kết quả CIC dùng được trong 7 ngày kể từ lần tra. Quá hạn thì phải tra lại trước khi ra quyết định. | Ràng buộc | Q-03 |
| BR-CR-06 | Thẩm định viên chỉ nhận hồ sơ Chuyển thẩm định; không được xem để xử lý hay đảo kết quả của hồ sơ đã tự động từ chối. | Phân quyền | Q-13 |
| BR-CR-07 | Thẩm định viên được duyệt số tiền nhỏ hơn hoặc bằng hạn mức D4 và số khách đề nghị, được rút ngắn kỳ hạn; không được vượt hạn mức, không được đổi lãi suất hay nhóm điểm. | Phân quyền | Q-13, C-04, A-43 |
| BR-CR-08 | Duyệt hồ sơ có RF-01 cần thêm phê duyệt của một thẩm định viên khác. | Phân quyền | Q-13, REQ-06 |
| BR-CR-09 | Mỗi quyết định thủ công phải chọn một mã lý do trong danh mục do Rủi ro quản lý. | Ràng buộc | C-09 |

## 6. BR-OF – Đề nghị khoản vay

| Mã | Quy tắc | Loại | Nguồn |
| --- | --- | --- | --- |
| BR-OF-01 | Hạn mức, lãi suất và số tiền xét duyệt được tính theo bảng D3 và D4. | Suy diễn | Q-09, Decision Table |
| BR-OF-02 | Lãi suất cố định suốt kỳ hạn, tính trên dư nợ giảm dần, trả góp đều hằng tháng. | Định nghĩa | A-24 |
| BR-OF-03 | Trước khi ký, đề nghị phải hiển thị số tiền, kỳ hạn, lãi suất năm, số tiền trả hằng tháng, tổng số tiền phải trả và lịch trả nợ. | Ràng buộc | C-06 |
| BR-OF-04 | Khách được chọn số tiền từ 10 triệu đồng đến số tiền được duyệt. Khi khách đổi kỳ hạn, hệ thống tính lại D4 với cùng nhóm điểm và kết quả CIC, kiểm tra lại tuổi tại ngày đáo hạn, và số tiền tối đa là mức nhỏ hơn giữa số được duyệt và hạn mức mới. | Suy diễn | T-12 |
| BR-OF-05 | Đề nghị hết hạn sau 7 ngày nếu khách không ký. | Điều kiện kích hoạt | D-02 |

## 7. BR-SG – Xác minh tài khoản và ký hợp đồng

| Mã | Quy tắc | Loại | Nguồn |
| --- | --- | --- | --- |
| BR-SG-01 | Tên chủ tài khoản nhận tiền phải khớp họ tên trên CCCD sau khi bỏ dấu và viết hoa. | Ràng buộc | C-07, A-07 |
| BR-SG-02 | Tài khoản đã nhận giải ngân cho khách hàng khác thì không được dùng; khách phải nhập tài khoản khác. | Ràng buộc | REQ-06 |
| BR-SG-03 | Khách chỉ được ký khi BR-SG-01 và BR-SG-02 đạt và đề nghị còn hiệu lực. | Ràng buộc | EX-05, EX-06 |
| BR-SG-04 | Hợp đồng đã ký lưu người ký, thời điểm ký, phiên bản mẫu hợp đồng và bằng chứng xác thực OTP. | Ràng buộc | C-05 |

## 8. BR-DB – Tạo khoản vay và giải ngân

| Mã | Quy tắc | Loại | Nguồn |
| --- | --- | --- | --- |
| BR-DB-01 | Chỉ gửi lệnh giải ngân khi hợp đồng đã ký và khoản vay đã được tạo thành công trên core banking. | Ràng buộc | T-15, T-16 |
| BR-DB-02 | Số tiền giải ngân bằng số tiền trên hợp đồng; mỗi hợp đồng chỉ được giải ngân một lần. | Ràng buộc | KPI-08 |
| BR-DB-03 | Ngay trước khi tạo khoản vay, kiểm tra lại tổng dư nợ tại Lumen cộng số tiền vay không vượt 100 triệu đồng. | Ràng buộc | C-04 |
| BR-DB-04 | Lệnh giải ngân lỗi tạm thời được hệ thống tự gửi lại tối đa 2 lần; lỗi vĩnh viễn hoặc vẫn lỗi sau 2 lần thì chuyển Vận hành. Lệnh chưa rõ kết quả thì tra trạng thái, không gửi lệnh mới. Lệnh do Vận hành gửi lại được đánh số tiếp; từ lệnh thứ 3 trở đi, lỗi nào cũng chuyển Vận hành. | Điều kiện kích hoạt | D-04, D-08, A-42 |
