# PHÂN TÍCH QUY TRÌNH AS-IS VÀ PAIN POINT

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Quy trình và số liệu giả lập, xây dựng từ [biên bản phỏng vấn](../discovery/interview-notes.md) và các giả định A-xx trong [Nhật ký câu hỏi mở](../discovery/open-questions-log.md).

---

## 1. Kết luận chính

- Trong 3,5 ngày từ lúc nộp đủ hồ sơ đến khi giải ngân, thời gian làm việc thực tế chỉ khoảng 50 phút. **Khoảng 97% là thời gian chờ.**
- Mỗi tháng có 3.743 hồ sơ (42% số hồ sơ bắt đầu) bị mất vì những lý do **không thuộc chính sách tín dụng**: bỏ ngang khi bổ sung giấy tờ, rút hồ sơ khi chờ, không đến ký hợp đồng. Con số này lớn hơn số hồ sơ bị từ chối theo chính sách (3.069).
- Thẩm định viên dành khoảng 10,5 FTE mỗi tháng cho hai việc có thể tự động hóa: tra và chép CIC, và xem những hồ sơ đáng lẽ bị loại ngay bằng rule.

## 2. Quy trình As-Is

![BPMN As-Is](as-is/as-is-loan-origination.png)

File gốc: [as-is-loan-origination.bpmn](as-is/as-is-loan-origination.bpmn) (mở bằng Camunda Modeler).

| Thuộc tính | Nội dung |
| --- | --- |
| Sự kiện bắt đầu | Khách hàng có nhu cầu vay tiền mặt và liên hệ nhân viên bán hàng |
| Kết quả | Khoản vay được giải ngân, hoặc hồ sơ bị từ chối hoặc bỏ ngang |
| Process owner | Giám đốc Khối Bán lẻ |
| Bộ phận tham gia | Khách hàng, Nhân viên bán hàng, Thẩm định viên, Vận hành giải ngân |
| Công cụ | Đơn giấy, Zalo, hệ thống quản lý hồ sơ nội bộ, cổng tra cứu CIC, internet banking của ngân hàng đối tác |

**Luồng chính:**

| Bước | Thực hiện | Hoạt động | Công cụ |
| --- | --- | --- | --- |
| 1 | Khách hàng | Liên hệ nhân viên bán hàng | Điện thoại, tại điểm giới thiệu |
| 2 | Nhân viên bán hàng | Tư vấn, điền đơn vay giấy cùng khách | Đơn giấy |
| 3 | Nhân viên bán hàng | Nhận ảnh CCCD, sao kê lương | Zalo |
| 4 | Nhân viên bán hàng | Nhập hồ sơ vào hệ thống; hồ sơ chuyển sang trạng thái "Đã nộp đủ" | Hệ thống quản lý hồ sơ |
| 5 | Thẩm định viên | Nhận hồ sơ từ hàng đợi, kiểm tra ảnh giấy tờ | Hệ thống quản lý hồ sơ |
| 6 | Thẩm định viên | Tra CIC trên cổng của CIC, chép kết quả vào hồ sơ | Cổng CIC |
| 7 | Thẩm định viên | Gọi điện xác minh khách hàng và nơi làm việc | Điện thoại |
| 8 | Thẩm định viên | Đánh giá theo chính sách, ra quyết định | Chính sách tín dụng dạng văn bản |
| 9 | Nhân viên bán hàng | Hẹn lịch ký hợp đồng | Điện thoại |
| 10 | Khách hàng | Ký hợp đồng giấy tại điểm giao dịch | Hợp đồng giấy |
| 11 | Nhân viên bán hàng | Chuyển hợp đồng đã ký về Vận hành | Chuyển phát, bản scan |
| 12 | Vận hành | Kiểm tra hợp đồng, tạo khoản vay trên core banking | Core banking |
| 13 | Vận hành | Lập lệnh chuyển khoản theo lô lúc 10:00 và 15:00 | Internet banking |

**Nhánh ngoại lệ:**

| Tình huống | Xử lý hiện tại |
| --- | --- |
| Giấy tờ mờ hoặc thiếu | Nhân viên bán hàng báo khách gửi lại qua Zalo; hồ sơ quay lại hàng đợi. Quá 5 ngày không gửi thì hủy (A-22) |
| Bị từ chối | Nhân viên bán hàng gọi báo khách |
| Khách không đến ký | Hồ sơ hủy |
| Chuyển khoản lỗi | Vận hành gọi khách xác nhận lại số tài khoản rồi lập lại lệnh |

## 3. Thời gian: 3,5 ngày đi đâu

Hồ sơ điển hình, không phải bổ sung giấy tờ. Ngày làm việc 8 giờ (A-18).

| Đoạn | Thời gian | Thời gian làm việc thực tế | Vì sao chờ |
| --- | --- | --- | --- |
| Nộp đủ → thẩm định viên mở hồ sơ | 1,0 ngày | 0 | Hàng đợi chung, xử lý theo thứ tự |
| Thẩm định → có quyết định | 1,0 ngày | 40 phút | Chờ gọi được khách và nơi làm việc; tra CIC thủ công |
| Quyết định → ký hợp đồng | 1,0 ngày | 0 | Phải hẹn lịch đến điểm giao dịch |
| Ký → giải ngân | 0,5 ngày | 10 phút | Chuyển hợp đồng giấy; chờ lô chuyển khoản |
| **Tổng** | **3,5 ngày (28 giờ)** | **50 phút (khoảng 3%)** | |

Hồ sơ phải bổ sung giấy tờ (30%) chờ thêm 1–2 ngày, tức 4,5–5,5 ngày.

## 4. Phễu: hồ sơ rơi ở đâu

Một tháng điển hình (A-01, A-03, A-04, A-19):

| Bước | Hồ sơ còn lại | Rơi ở bước này | Lý do rơi |
| --- | --- | --- | --- |
| Bắt đầu hồ sơ | 9.000 | | |
| Nộp đủ hồ sơ | 7.650 | 1.350 | Bỏ ở bước tư vấn và thu giấy tờ |
| Có quyết định | 5.580 | 1.150 | Bỏ khi được yêu cầu bổ sung giấy tờ (trong 2.295 hồ sơ phải bổ sung) |
| | | 920 | Rút hồ sơ trong lúc chờ, phần lớn đã vay nơi khác |
| Được duyệt | 2.511 | 3.069 | Từ chối theo chính sách |
| Ký hợp đồng | 2.210 | 301 | Không đến ký |
| Giải ngân | 2.188 | 22 | Hủy sau khi giải ngân lỗi |

Chỉ có 3.069 hồ sơ bị loại vì chính sách. **3.743 hồ sơ còn lại bị mất do quy trình.** Với khoản vay bình quân 45 triệu đồng (A-20), riêng 301 khoản được duyệt nhưng không ký đã tương đương khoảng 13,5 tỷ đồng giải ngân mỗi tháng.

## 5. Pain point

| Mã | Pain point | Ở bước | Số liệu | Nguyên nhân gốc | Vấn đề / KPI |
| --- | --- | --- | --- | --- | --- |
| PP-01 | Thời gian chờ chiếm gần hết TAT | Toàn luồng | 97% của 3,5 ngày | Xử lý tuần tự qua nhiều người, mỗi lần chuyển tay là một lần xếp hàng | BP-01, KPI-01 |
| PP-02 | Hàng đợi thẩm định | 5 | Khoảng 1 ngày chờ; 100% hồ sơ phải qua người | Không có phân luồng: hồ sơ rõ ràng và hồ sơ khó đi chung một hàng | BP-01, KPI-02 |
| PP-03 | Bổ sung giấy tờ | 3, 5 | 2.295 hồ sơ/tháng phải bổ sung; 1.150 bỏ ngang; mỗi lần chờ 1–2 ngày | Ảnh chụp qua Zalo, không kiểm tra chất lượng lúc thu | BP-02, KPI-03 |
| PP-04 | Hẹn ký hợp đồng giấy | 9, 10 | Chờ khoảng 1 ngày; 301 khoản/tháng không ký (khoảng 13,5 tỷ đồng) | Hợp đồng chỉ ký trực tiếp | BP-01, BP-02, KPI-04 |
| PP-05 | Tra CIC và chép tay | 6 | 10 phút × 5.580 hồ sơ = 930 giờ/tháng, khoảng 5,8 FTE | Có kết nối CIC nhưng không tích hợp vào hồ sơ | BP-03, KPI-06 |
| PP-06 | Hồ sơ rõ ràng vẫn qua người | 8 | 1.116 hồ sơ/tháng vi phạm rule loại trừ (A-21) × 40 phút = 744 giờ, khoảng 4,7 FTE | Chính sách nằm trong văn bản, không có rule tự động | BP-03, KPI-05 |
| PP-07 | Không đối chiếu sinh trắc học | 3, 5 | Không đo được: không có dữ liệu về giả mạo | Kiểm tra ảnh giấy tờ bằng mắt | BP-04, C-01 |
| PP-08 | Giải ngân theo lô, lỗi tài khoản | 13 | Thêm tới nửa ngày chờ lô; 2% lệnh lỗi, khoảng 44 lệnh/tháng; 22 khoản bị hủy | Số tài khoản nhập tay, không xác minh tên chủ tài khoản trước | BP-01, KPI-08 |
| PP-09 | Bằng chứng tuân thủ trên giấy và Zalo | 3, 10 | KPI-09 không đo được | Đồng ý và hợp đồng không lưu dạng dữ liệu | BP-05, C-02, C-05, C-08 |
| PP-10 | Không đo được phễu theo bước | Toàn luồng | Các số liệu trong tài liệu này đều là giả định | Hệ thống không lưu thời điểm đổi trạng thái (Q-19) | BP-06, BG-05 |

PP-05 và PP-06 cộng lại chiếm khoảng 10,5 trong 23 FTE thẩm định hiện tại (A-15).

## 6. Ưu tiên cải tiến

| Ưu tiên | Pain point | Lý do |
| --- | --- | --- |
| 1 | PP-03, PP-04 | Gây mất khách nhiều nhất: 1.451 hồ sơ/tháng |
| 2 | PP-02, PP-05, PP-06 | Quyết định chậm và tốn nhân lực nhất |
| 3 | PP-08 | Ít hồ sơ nhưng mỗi lỗi ảnh hưởng trực tiếp đến tiền của khách |
| 4 | PP-07, PP-09 | Bắt buộc về pháp lý (C-01, C-02, C-05, C-08), không thể bỏ qua |
| 5 | PP-10 | Giải quyết được khi mọi bước đều chạy trên hệ thống |

Cách To-Be xử lý từng pain point: [To-Be](to-be-process.md).
