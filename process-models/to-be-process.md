# QUY TRÌNH TO-BE

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Đã chốt các quyết định thiết kế ở mục 7.

---

## 1. Nguyên tắc thiết kế

1. **Máy quyết định trước, người xử lý phần còn lại.** Hồ sơ đi qua rule loại trừ, CIC, chấm điểm và decision table; chỉ hồ sơ ở vùng giữa mới đến thẩm định viên.
2. **Đồng ý trước, dùng dữ liệu sau.** Mỗi lần đồng ý nằm ngay trước bước dùng dữ liệu tương ứng (C-02).
3. **Chặn lỗi sớm.** Kiểm tra chất lượng giấy tờ bằng eKYC ngay khi thu; xác minh tên chủ tài khoản trước khi ký.
4. **Không hẹn, không chờ lô.** Ký trên ứng dụng ngay khi có đề nghị; lệnh giải ngân gửi ngay khi hợp đồng có hiệu lực.
5. **Mỗi bước để lại bằng chứng.** Đồng ý, kết quả eKYC, kết quả CIC, phiên bản rule, hợp đồng và lệnh giải ngân đều lưu thành dữ liệu (C-05, C-08, C-09).

## 2. Quy trình To-Be

![BPMN To-Be](to-be/to-be-loan-origination.png)

File gốc: [to-be-loan-origination.bpmn](to-be/to-be-loan-origination.bpmn) (mở bằng Camunda Modeler).

| Bước | Thực hiện | Hoạt động | Tích hợp | Ràng buộc |
| --- | --- | --- | --- | --- |
| T-01 | Khách hàng | Nhập khoản vay và thông tin cá nhân | | C-04 (số tiền tối đa) |
| T-02 | Khách hàng | Đồng ý xử lý dữ liệu cá nhân và sinh trắc học | | C-02 |
| T-03 | Khách hàng | Đọc chip CCCD, chụp khuôn mặt | | |
| T-04 | LendFlow | Xác thực eKYC | Nhà cung cấp eKYC | C-01, C-08 |
| T-05 | LendFlow | Kiểm tra rule loại trừ và trùng lặp số điện thoại, tài khoản, thiết bị | Core banking (dư nợ, quá hạn tại Lumen) | C-09 |
| T-06 | Khách hàng | Đồng ý dùng thông tin tín dụng để chấm điểm | | C-02 |
| T-07 | LendFlow | Tra cứu CIC | CIC | |
| T-08 | LendFlow | Chấm điểm tín dụng | Dịch vụ chấm điểm | C-03 |
| T-09 | LendFlow | Áp dụng decision table: tự động duyệt, tự động từ chối, hoặc chuyển thẩm định | | C-03, C-04, C-09 |
| T-10 | Thẩm định viên | Thẩm định hồ sơ vùng giữa trên màn hình có sẵn kết quả eKYC, CIC, điểm và lý do chuyển | | C-09 |
| T-11 | LendFlow | Tạo đề nghị khoản vay: hạn mức, lãi suất, lịch trả nợ | | C-06 |
| T-12 | Khách hàng | Chọn số tiền, kỳ hạn, nhập tài khoản nhận tiền | | |
| T-13 | LendFlow | Xác minh tên chủ tài khoản | Dịch vụ xác minh tài khoản | C-07 |
| T-14 | Khách hàng | Đọc hợp đồng, xác nhận đã nhận đủ thông tin, ký bằng OTP | | C-05, C-06 |
| T-15 | LendFlow | Lưu hợp đồng đã ký và bằng chứng | Nhà cung cấp ký điện tử | C-05, C-08 |
| T-16 | LendFlow | Tạo khoản vay trên core banking | Core banking | |
| T-17 | LendFlow | Gửi lệnh giải ngân | Cổng giải ngân | C-01, C-07 |
| T-18 | LendFlow | Thông báo khách đã giải ngân | | |

Bảy tích hợp ở cột "Tích hợp" là phạm vi của API spec ở giai đoạn 4.

## 3. Ngoại lệ

| Mã | Tình huống | Xử lý | Trên BPMN |
| --- | --- | --- | --- |
| EX-01 | eKYC không đạt | Cho thử lại tối đa 3 lần; vẫn không đạt thì dừng hồ sơ (A-22) | Có |
| EX-02 | Vi phạm rule loại trừ | Từ chối, thông báo bằng mẫu đã duyệt, không nêu chi tiết lý do (Q-05) | Có |
| EX-03 | CIC hoặc dịch vụ chấm điểm không phản hồi | Hệ thống gửi lại; quá thời gian chờ thì chuyển hồ sơ sang thẩm định thủ công (A-22) | Không, đặc tả trong API spec |
| EX-04 | Thẩm định viên từ chối | Thông báo khách bằng mẫu đã duyệt | Có |
| EX-05 | Tên chủ tài khoản không khớp | Khách nhập lại tài khoản; chưa khớp thì không được ký | Có |
| EX-06 | Khách không ký trong 7 ngày | Đề nghị hết hạn; khách phải nộp hồ sơ mới (A-22) | Có |
| EX-07 | Tạo khoản vay trên core banking lỗi | Hệ thống gửi lại; vẫn lỗi thì chuyển Vận hành như EX-08 (Q-17) | Không, đặc tả trong API spec |
| EX-08 | Giải ngân lỗi | Hệ thống tự gửi lại 2 lần; vẫn lỗi thì Vận hành xử lý; không xử lý được thì hủy và thông báo khách (A-22) | Có |

## 4. Gap analysis

| Pain point | As-Is | To-Be | Bước | KPI |
| --- | --- | --- | --- | --- |
| PP-01 | 97% thời gian là chờ | Hồ sơ tự động không qua tay người; các bước còn lại không chuyển tay qua bộ phận khác | Toàn luồng | KPI-01 |
| PP-02 | 100% hồ sơ xếp chung một hàng đợi | Chỉ hồ sơ vùng giữa đến thẩm định viên | T-09, T-10 | KPI-02, KPI-05 |
| PP-03 | Ảnh qua Zalo, 30% phải bổ sung | eKYC đọc chip CCCD, báo lỗi ảnh ngay lúc chụp | T-03, T-04 | KPI-03 |
| PP-04 | Hẹn ký giấy, 12% không ký | Ký OTP trên ứng dụng ngay khi có đề nghị | T-14 | KPI-01, KPI-04 |
| PP-05 | Tra CIC và chép tay | Tra tự động, kết quả nằm trong hồ sơ | T-07 | KPI-06 |
| PP-06 | Hồ sơ rõ ràng vẫn qua người | Rule loại trừ và decision table tự động | T-05, T-09 | KPI-05 |
| PP-07 | Kiểm tra giấy tờ bằng mắt | Đối chiếu chip CCCD và sinh trắc học | T-04 | KPI-09 |
| PP-08 | Giải ngân theo lô, 2% lỗi | Xác minh tên trước khi ký; gửi lệnh ngay | T-13, T-17 | KPI-08 |
| PP-09 | Bằng chứng trên giấy | Đồng ý, hợp đồng, nhật ký lưu thành dữ liệu | T-02, T-06, T-15 | KPI-09 |
| PP-10 | Không đo được phễu | Mọi bước chạy trên hệ thống, ghi thời điểm đổi trạng thái | Toàn luồng | Mọi KPI |

**Giới hạn của To-Be:** thu nhập vẫn do khách tự khai. Xác minh thu nhập (bổ sung sao kê trực tuyến, F-20) để ở mức Could, nên những hồ sơ cần chứng từ thu nhập sẽ được chuyển thẩm định thủ công.

## 5. TAT dự kiến

Ước tính theo thiết kế, dùng để kiểm tra mục tiêu KPI-01 có khả thi không, chưa phải số đo thật.

| Đoạn | As-Is | To-Be, hồ sơ tự động | To-Be, hồ sơ thẩm định |
| --- | --- | --- | --- |
| Nộp đủ → quyết định | 2,0 ngày | Dưới 5 phút | Dưới 4 giờ làm việc |
| Quyết định → ký | 1,0 ngày | Phụ thuộc khách; mục tiêu trong ngày | Như hồ sơ tự động |
| Ký → giải ngân | 0,5 ngày | Vài phút | Vài phút |
| **Tổng** | **3,5 ngày** | **Trong ngày** | **Dưới 1 ngày làm việc** |

Sau khi tự động hóa, phần chờ còn lại chủ yếu là thời gian của chính khách hàng, không còn là thời gian chờ nội bộ.

## 6. Ràng buộc pháp lý theo bước

| Ràng buộc | Bước |
| --- | --- |
| C-01 Định danh, đối chiếu sinh trắc học | T-04, T-17 |
| C-02 Đồng ý trước khi dùng dữ liệu | T-02, T-06 |
| C-03 Thẩm định mục đích và khả năng tài chính | T-08, T-09 |
| C-04 Dư nợ tối đa 100 triệu đồng | T-01, T-09 |
| C-05 Hợp đồng điện tử ghi nhận người ký, thời điểm, phiên bản | T-14, T-15 |
| C-06 Cung cấp đủ thông tin trước khi ký | T-11, T-14 |
| C-07 Giải ngân vào tài khoản chính chủ | T-13, T-17 |
| C-08 Lưu trữ dữ liệu sinh trắc học, nhật ký | T-04, T-15 |
| C-09 Quyết định truy được về rule và người chịu trách nhiệm | T-05, T-09, T-10 |

## 7. Quyết định thiết kế đã chốt

| Mã | Quyết định | Lý do |
| --- | --- | --- |
| D-01 | Thử lại eKYC tối đa 3 lần | Đủ cho lỗi do ánh sáng, góc chụp; hạn chế thử giả mạo nhiều lần |
| D-02 | Đề nghị khoản vay hết hạn sau 7 ngày | Kết quả CIC và điểm không còn mới sau một tuần |
| D-03 | CIC hoặc chấm điểm quá thời gian chờ thì chuyển thẩm định thủ công, không tự động từ chối | Không từ chối khách vì lỗi của hệ thống |
| D-04 | Hệ thống tự gửi lại lệnh giải ngân 2 lần trước khi chuyển Vận hành | Lỗi tạm thời của cổng giải ngân thường tự hết |
| D-05 | Khách hàng cũ vẫn đi luồng eKYC đầy đủ trong MVP | Thông tư 39/2016 Điều 32b khoản 2 cho phép rút gọn, nhưng sẽ thêm một nhánh; để sau MVP |
