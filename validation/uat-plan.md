# KẾ HOẠCH VÀ KỊCH BẢN UAT

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

## 1. Mục tiêu và phạm vi

UAT xác nhận rằng luồng MVP đáp ứng acceptance criteria của [Product Backlog](../requirements/user-stories/product-backlog.md), trên các tình huống người dùng nghiệp vụ sẽ gặp: luồng chính, ba nhánh quyết định, thẩm định thủ công và tám ngoại lệ EX-01 đến EX-08 của [BPMN To-Be](../process-models/to-be-process.md).

| Mục | Nội dung |
| --- | --- |
| Môi trường | Prototype ở `implementation/`, gọi bảy hệ thống giả lập dưới `/sandbox` |
| Người thực hiện | Khách hàng (khách mẫu), thẩm định viên (Phạm Thu Hà, Đỗ Quang Huy), Vận hành (Võ Thanh Tùng), Sponsor (Trần Quốc Bảo) |
| Dữ liệu | Khách mẫu theo ca kiểm thử TC-xx của decision table; lỗi tích hợp tạo bằng công tắc ở trang `/gia-lap`; dashboard dùng dữ liệu giả 6 tháng (A-45) |
| Ngoài phạm vi | US-25 (xem nhật ký kiểm toán), US-26 (thay đổi bộ rule), US-27 (bán hàng theo dõi hồ sơ) chưa có trên prototype. NFR hiệu năng, tải, bảo mật kiểm bằng kiểm thử kỹ thuật, không qua UAT |

**Tiêu chí bắt đầu:** 15 ca kiểm thử TC-01 đến TC-15 của engine đạt; build và lint đạt; database được tạo lại sạch.

**Tiêu chí kết thúc:** mọi kịch bản đạt; lỗi nào còn lại thì không ở mức Cao và đã có người xử lý, có hạn.

## 2. Kịch bản

| Mã | Kịch bản | Story, AC | Ngoại lệ | Chuẩn bị | Bước chính | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| UAT-01 | Luồng chính: tự động duyệt đến giải ngân | US-01 AC-1, US-04 AC-2, US-06 AC-1, US-08 AC-1, US-11 AC-1, US-16 AC-1, US-18 AC-1, US-19 AC-2, US-21 AC-1, AC-2 | – | Khách An (TC-01), 30 triệu, 24 tháng | Nộp hồ sơ, eKYC, đồng ý tra CIC, nhận đề nghị, xác minh tài khoản, ký OTP | Tự động duyệt; ký xong được giải ngân; nhận TB-04, TB-06, TB-07 |
| UAT-02 | Bị loại ở kiểm tra loại trừ | US-06 AC-2, US-24 AC-2 | EX-02 | Khách 19 tuổi (TC-02) | Nộp hồ sơ, eKYC | Tự động từ chối trước khi tra CIC; khách thấy "Chưa thể cấp khoản vay", không thấy mã rule |
| UAT-03 | Tự động từ chối vì nợ xấu | US-11 AC-2, US-24 AC-2 | – | Khách CIC nhóm 3 (TC-04) | Đi đến bước quyết định | Tự động từ chối; thông báo TB-03 không nêu lý do |
| UAT-04 | eKYC không đạt đủ 3 lần | US-05 AC-2 | EX-01 | Khách An | Làm eKYC ba lần đều không đạt | Sau lần 1 hồ sơ vẫn ở bước eKYC; sau lần 3 hồ sơ dừng ở Không định danh được |
| UAT-05 | eKYC không đạt lần 1, đạt lần 2 | US-05 AC-1 | EX-01 | Khách An | Lần 1 không đạt, lần 2 đạt | Hồ sơ sang bước đồng ý tra CIC; ghi nhận 2 lần thử |
| UAT-06 | Nhà cung cấp eKYC không phản hồi | US-04 AC-5 | – | Công tắc eKYC: Không phản hồi | Làm eKYC; tắt công tắc; làm lại | Khách được báo thử lại sau; không bị trừ lượt; lần sau đạt bình thường |
| UAT-07 | Nhập sai OTP đồng ý tra CIC | US-08, BR-CR-01 | – | Khách An | Nhập OTP sai | Báo sai, còn 2 lần; chưa tra CIC |
| UAT-08 | Thẩm định viên duyệt hồ sơ chuyển thẩm định | US-11 AC-3, US-12 AC-2, US-13 AC-1 | – | Khách Bình (TC-05), 60 triệu | Hà mở hồ sơ trên SCR-11, duyệt 60 triệu | Hồ sơ chuyển thẩm định với RF-06, hạn mức 98 triệu; sau khi duyệt khách có đề nghị |
| UAT-09 | Duyệt vượt hạn mức hoặc vượt số đề nghị | US-13 AC-2, A-43 | – | Như UAT-08 | Hà nhập 100 triệu, rồi 70 triệu | Cả hai lần bị chặn, có thông báo lý do; hồ sơ vẫn chờ thẩm định |
| UAT-10 | Thẩm định viên từ chối | US-13 AC-5, AC-6, US-24 AC-2 | EX-04 | Khách Quân (TC-14) | Hà từ chối không chọn mã lý do, rồi chọn MR-03 | Lần đầu bị chặn; lần sau hồ sơ bị từ chối, khách không thấy mã lý do |
| UAT-11 | Hồ sơ trùng thiết bị cần người thứ hai phê duyệt | US-07 AC-2, US-14 AC-1 đến AC-3 | – | Khách An và khách Mai nộp trên cùng một điện thoại | Hà duyệt hồ sơ của Mai; Hà thử phê duyệt lần hai; Huy phê duyệt | Hồ sơ chờ phê duyệt thứ hai; Hà bị chặn; Huy phê duyệt xong thì có đề nghị |
| UAT-12 | CIC không phản hồi, chạy lại khi CIC phục hồi | US-09 AC-4, US-15 AC-1 | EX-03 | Khách Hoa (TC-12); công tắc CIC: Đã phục hồi sau bước 2 | Hà thử duyệt; bật CIC phục hồi; Hà chạy lại CIC và chấm điểm | Chuyển thẩm định với RF-07; chưa duyệt được khi chưa có hạn mức; chạy lại thì có quyết định mới |
| UAT-13 | Khách chọn số tiền thấp hơn và kỳ hạn ngắn hơn | US-17 AC-1, AC-2 | – | Khách An được duyệt 30 triệu | Chọn 20 triệu, 12 tháng; thử chọn 40 triệu | Kỳ trả tính lại ngay; 40 triệu bị chặn; hợp đồng ghi 20 triệu, 12 tháng |
| UAT-14 | Tên chủ tài khoản không khớp | US-18 AC-2, US-19 AC-7 | EX-05 | Khách An, nhập tài khoản của người khác | Xác minh tài khoản, rồi tạo hợp đồng | Báo tên không khớp; không tạo được hợp đồng |
| UAT-15 | Ký hợp đồng với OTP sai rồi đúng | US-19 AC-1, AC-3, AC-2 | – | Khách An | Lấy OTP khi chưa xác nhận đã đọc; nhập OTP sai; nhập OTP đúng | Chưa lấy được OTP trước khi xác nhận; OTP sai báo còn 2 lần; OTP đúng thì hợp đồng đã ký |
| UAT-16 | Đề nghị hết hạn | US-20 AC-1 | EX-06 | Khách An có đề nghị; dùng "Tua thời gian" ở `/gia-lap` | Cho đề nghị quá 7 ngày | Hồ sơ chuyển Đề nghị hết hạn |
| UAT-17 | Lệnh chi lỗi tạm thời, hệ thống tự gửi lại | US-22 AC-2 | EX-08 | Công tắc cổng giải ngân: Ngân hàng nhận không phản hồi, tắt sau lệnh đầu | Khách ký hợp đồng | Lệnh 1 lỗi, lệnh 2 thành công; khách được giải ngân |
| UAT-18 | Lệnh chi lỗi vĩnh viễn, Vận hành gửi tới tài khoản mới | US-22 AC-4, US-23 AC-1, AC-2 | EX-08 | Công tắc cổng giải ngân: Tài khoản đã đóng | Khách ký; Tùng mở SCR-12, nhập tài khoản của người khác, rồi tài khoản đúng | Khoản lỗi có trên SCR-12; tài khoản người khác bị chặn; tài khoản đúng thì giải ngân thành công |
| UAT-19 | Tạo khoản vay trên core lỗi, Vận hành thử lại | US-23 AC-5, US-21 AC-4 | EX-07 | Công tắc core: Tạo khoản vay không phản hồi | Khách ký; tắt công tắc; Tùng bấm Thử lại | Giải ngân thành công; trên core chỉ có một khoản vay |
| UAT-20 | Vận hành hủy khoản vay không giải ngân được | US-23 AC-3 | EX-08 | Như UAT-18 | Tùng bấm Hủy | Hồ sơ và khoản vay ở trạng thái Đã hủy; khách nhận TB-10 |
| UAT-21 | Cổng giải ngân gửi webhook trùng | US-22 AC-5 | – | Công tắc webhook: Gửi trùng | Khách ký hợp đồng | Chỉ một lệnh thành công; khách chỉ nhận TB-07 một lần |
| UAT-22 | Sponsor xem dashboard KPI | US-28 AC-1 đến AC-3 | – | Dữ liệu giả 6 tháng | Bảo mở dashboard, lọc kênh Bán hàng giới thiệu | Thấy phễu, tỷ lệ duyệt, KPI-01, 02, 05, 08 và thời điểm cập nhật; chỉ số tính lại theo kênh |
| UAT-23 | Phân quyền web nội bộ | SRS mục 2 | – | – | Thẩm định viên mở dashboard; Sponsor mở hàng đợi thẩm định | Cả hai bị chặn; Sponsor mở được dashboard |

## 3. Kết quả chạy thử

Ngày 14/12/2026, BA chạy thử cả 23 kịch bản trên prototype trước khi giao người dùng nghiệp vụ, bằng script [implementation/scripts/uat.mjs](../implementation/scripts/uat.mjs) (`npm run uat`). Script gọi đúng API mà màn hình gọi, mỗi kịch bản chạy trên database sạch. **Kết quả: 23/23 đạt.**

| Mã | Kết quả | Ghi nhận |
| --- | --- | --- |
| UAT-01 | Đạt | Đề nghị → giải ngân; thông báo TB-01, 02, 08, 04, 06, 07 |
| UAT-02 | Đạt | Từ chối ở D1; khách thấy "Chưa thể cấp khoản vay" |
| UAT-03 | Đạt | Từ chối; thông báo TB-03 |
| UAT-04 | Đạt | Sau lần 1 vẫn ở Nháp; sau lần 3 dừng ở Không định danh được |
| UAT-05 | Đạt | Sang Chờ đồng ý tra CIC; 2 lần thử |
| UAT-06 | Đạt | "Dịch vụ định danh đang bận, vui lòng thử lại sau"; không trừ lượt |
| UAT-07 | Đạt | "Mã OTP không đúng, còn 2 lần nhập" |
| UAT-08 | Đạt | Hạn mức 98 triệu; duyệt xong có đề nghị |
| UAT-09 | Đạt | "Vượt hạn mức 98.000.000 đ"; "Vượt số tiền khách đề nghị 60.000.000 đ" |
| UAT-10 | Đạt | "Chọn một mã lý do"; sau đó từ chối, khách không thấy mã |
| UAT-11 | Đạt | "Người phê duyệt thứ hai phải khác người duyệt lần một (BR-CR-08)" |
| UAT-12 | Đạt | Duyệt khi thiếu CIC bị chặn (A-34); chạy lại cho kết quả tự động duyệt (AP-01) |
| UAT-13 | Đạt | Kỳ trả 1.891.192 đ; "Số tiền từ 10.000.000 đ đến 30.000.000 đ" |
| UAT-14 | Đạt | "Tên chủ tài khoản không khớp họ tên trên CCCD"; hợp đồng không tạo được (BR-SG-03) |
| UAT-15 | Đạt | "Hãy xác nhận đã đọc hợp đồng trước (C-06)"; OTP sai còn 2 lần |
| UAT-16 | Đạt | Đề nghị hết hạn |
| UAT-17 | Đạt | Lệnh 1 lỗi, lệnh 2 thành công |
| UAT-18 | Đạt | Tài khoản người khác bị chặn; tài khoản đúng giải ngân thành công |
| UAT-19 | Đạt | Một khoản vay trên core, cùng khóa idempotency |
| UAT-20 | Đạt | Hồ sơ và khoản vay Đã hủy; TB-09, TB-10 |
| UAT-21 | Đạt | Một lệnh thành công, TB-07 một lần |
| UAT-22 | Đạt | KPI-04 tất cả 29,2%, kênh bán hàng 34,0% |
| UAT-23 | Đạt | "Vai trò của bạn không có quyền này" |

Lần chạy đầu có 13 kịch bản không đạt, nhưng không phải lỗi của prototype:

- **10 kịch bản dùng lại một khách mẫu** khi hồ sơ trước của khách đó còn mở. Hệ thống đóng hồ sơ mới theo BR-EL-02 (A-39), đúng như quy định. Script được sửa để mỗi kịch bản chạy trên database sạch.
- **3 kịch bản do lỗi trong chính script:**
  - UAT-06 kiểm tra sai bước: lỗi eKYC xảy ra khi lấy kết quả, không phải khi mở phiên.
  - UAT-12 gửi lệnh "chạy lại" sai phương thức HTTP.
  - UAT-17 có câu SQL kiểm tra viết sai.

Bài học: kịch bản UAT phải ghi rõ dữ liệu chuẩn bị, vì một khách không thể có hai hồ sơ cùng lúc.

Vì stakeholder là giả lập, chưa có biên bản ký xác nhận UAT. Khi có người dùng thật, họ chạy lại các kịch bản trên giao diện, theo cột "Bước chính".
