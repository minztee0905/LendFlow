# BUSINESS GOALS, KPI VÀ PHẠM VI

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Đề xuất, chưa được Sponsor xác nhận

---

## 1. Baseline hiện trạng

Số liệu dưới đây là giả định, xây dựng từ [biên bản phỏng vấn](interview-notes.md), để có điểm xuất phát đo KPI. Chúng sẽ được dùng lại khi tạo dữ liệu giả cho dashboard. Mỗi con số tham chiếu một giả định A-xx trong [Nhật ký câu hỏi mở](open-questions-log.md).

**Phễu một tháng điển hình (A-01, A-03, A-04):**

| Bước | Số hồ sơ | Tỷ lệ qua bước |
| --- | --- | --- |
| Bắt đầu hồ sơ | 9.000 | – |
| Có quyết định tín dụng | 5.580 | 62% (38% bỏ ngang trước quyết định) |
| Được duyệt | 2.511 | 45% trên hồ sơ có quyết định |
| Ký hợp đồng | 2.210 | 88% trên hồ sơ được duyệt |
| Giải ngân thành công | 2.188 | 99% trên hợp đồng đã ký (2% lệnh lỗi ở lần gửi đầu, khoảng một nửa được xử lý lại thành công) |

Tỷ lệ chuyển đổi toàn phễu: khoảng **24%**.

**Thời gian và công sức (A-02, A-05, A-06):**

- Trung vị từ lúc nộp đủ hồ sơ đến lúc giải ngân: 3,5 ngày làm việc.
- 30% hồ sơ phải bổ sung giấy tờ ít nhất một lần, mỗi lần chờ 1–2 ngày.
- Một hồ sơ thẩm định thủ công tốn khoảng 40 phút công.
- 100% hồ sơ đi qua thẩm định thủ công, kể cả hồ sơ bị loại ngay từ rule cơ bản.
- Bộ phận thẩm định có 25 người; khối lượng hiện tại cần khoảng 23 FTE (A-15).

**Rủi ro (A-09):** tỷ lệ khoản vay quá hạn trên 30 ngày ở kỳ trả nợ đầu tiên (FPD30) là 4,5%.

## 2. Business Goals

| Mã | Mục tiêu | Vấn đề giải quyết (Charter) |
| --- | --- | --- |
| BG-01 | Rút ngắn thời gian từ nộp hồ sơ đến giải ngân | BP-01 |
| BG-02 | Giảm tỷ lệ bỏ ngang trong phễu | BP-02 |
| BG-03 | Tự động hóa quyết định tín dụng theo chính sách hiện hành mà không làm tăng rủi ro | BP-03, BP-04 |
| BG-04 | Mọi khoản giải ngân đều đủ điều kiện tuân thủ và có bằng chứng | BP-04, BP-05 |
| BG-05 | Theo dõi được phễu, tỷ lệ duyệt và thời gian xử lý | BP-06 |

## 3. KPI

| Mã | Chỉ số | Baseline | Mục tiêu sau 6 tháng vận hành | Business Goal |
| --- | --- | --- | --- | --- |
| KPI-01 | TAT đầu-cuối: trung vị từ nộp đủ hồ sơ đến giải ngân thành công | 3,5 ngày làm việc | ≤ 1 ngày làm việc | BG-01 |
| KPI-02 | Thời gian ra quyết định: trung vị từ lúc khách đồng ý tra CIC đến có quyết định (A-49) | Khoảng 2 ngày làm việc (A-16) | Tự động: ≤ 5 phút; thủ công: ≤ 4 giờ làm việc | BG-01 |
| KPI-03 | Tỷ lệ bỏ ngang trước quyết định | 38% | ≤ 25% | BG-02 |
| KPI-04 | Tỷ lệ chuyển đổi toàn phễu (bắt đầu → giải ngân) | 24% | ≥ 30% (A-46) | BG-02 |
| KPI-05 | Tỷ lệ quyết định tự động (không cần người thẩm định) | 0% | ≥ 60% | BG-03 |
| KPI-06 | Thời gian thẩm định thủ công trung bình mỗi hồ sơ | 40 phút | ≤ 15 phút | BG-03 |
| KPI-07 | FPD30 | 4,5% | ≤ 4,5% (không xấu đi) | BG-03 |
| KPI-08 | Tỷ lệ giải ngân lỗi lần đầu | 2% | ≤ 0,5% | BG-01, BG-04 |
| KPI-09 | Tỷ lệ khoản giải ngân có đủ bằng chứng tuân thủ | Chưa đo được | 100% | BG-04 |

**Chỉ số theo dõi, không đặt mục tiêu:** tỷ lệ duyệt (baseline 45%). Theo Sponsor (SP-Q03), dự án không nhằm nới chính sách, nên tỷ lệ duyệt chỉ được theo dõi để phát hiện thay đổi bất thường sau khi tự động hóa.

KPI-07 là chỉ số "hàng rào": các KPI tốc độ chỉ được coi là đạt khi KPI-07 không xấu đi.

KPI-04 không đặt độc lập được: KPI-04 ≈ (1 − KPI-03) × tỷ lệ duyệt × tỷ lệ ký × tỷ lệ giải ngân thành công. Với KPI-03 = 25%, tỷ lệ duyệt 45% và tỷ lệ ký khoảng 90%, KPI-04 đạt khoảng 30% (A-46, phát hiện DF-01 ở [Dashboard KPI](../data-models/kpi-dashboard.md)).

**Quy đổi ra nhân lực thẩm định** (giữ nguyên 5.580 hồ sơ có quyết định/tháng, 160 giờ/FTE/tháng):

| Kịch bản | Hồ sơ thẩm định thủ công | Phút/hồ sơ | Giờ công/tháng | FTE cần |
| --- | --- | --- | --- | --- |
| Hiện tại | 5.580 | 40 | 3.720 | ~23 |
| Chỉ đạt KPI-05 (60% tự động) | 2.232 | 40 | 1.488 | ~9 |
| Đạt KPI-05 và KPI-06 | 2.232 | 15 | 558 | ~3,5 |

Đạt cả hai KPI giải phóng khoảng 19–20 FTE. Dùng phần nhân lực này để xử lý hồ sơ tăng thêm khi tỷ lệ bỏ ngang giảm (KPI-03), hay bố trí sang việc khác, là quyết định của Sponsor, không thuộc phạm vi dự án.

## 4. Định nghĩa và cách tính

| KPI | Công thức | Nguồn dữ liệu |
| --- | --- | --- |
| KPI-01 | Trung vị (thời điểm giải ngân thành công − thời điểm hồ sơ chuyển sang trạng thái "Đã nộp đủ"), tính theo ngày làm việc | Lịch sử trạng thái hồ sơ, kết quả giải ngân |
| KPI-02 | Trung vị (thời điểm quyết định cuối − thời điểm khách đồng ý tra CIC), tách theo nhánh tự động và nhánh qua thẩm định viên. Thời gian khách chờ trước khi đồng ý được theo dõi riêng (A-49) | Bảng đồng ý, bảng quyết định |
| KPI-03 | Số hồ sơ đã bắt đầu nhưng hủy hoặc hết hạn trước khi có quyết định ÷ số hồ sơ đã bắt đầu, theo tháng bắt đầu. Hồ sơ trượt eKYC đủ 3 lần không tính; số của một tháng chốt sau cuối tháng 37 ngày (A-48) | Lịch sử trạng thái |
| KPI-04 | Số hồ sơ giải ngân thành công ÷ số hồ sơ đã bắt đầu, theo tháng bắt đầu; chốt như KPI-03 | Lịch sử trạng thái |
| KPI-05 | Số quyết định tự động duyệt và tự động từ chối ÷ tổng số quyết định | Bảng quyết định |
| KPI-06 | Trung bình (thời điểm thẩm định viên ra quyết định − thời điểm nhận hồ sơ) | Nhật ký thao tác thẩm định |
| KPI-07 | Số khoản quá hạn trên 30 ngày ở kỳ đầu ÷ số khoản đã đến hạn kỳ đầu, theo tháng giải ngân | Core banking (chỉ đọc, LendFlow không quản lý trả nợ) |
| KPI-08 | Số khoản có lệnh gửi lần đầu bị lỗi ÷ số khoản có lệnh gửi lần đầu (A-47) | Bảng lệnh giải ngân |
| KPI-09 | Số khoản giải ngân có đủ: eKYC đạt, đồng ý xử lý dữ liệu, đồng ý tra CIC, kết quả CIC, hợp đồng đã ký ÷ tổng số khoản giải ngân | Bảng đồng ý, kết quả eKYC, CIC, hợp đồng |

Các định nghĩa này được cài thành SQL ở [kpi-queries.sql](../data-models/kpi-queries.sql). "Ngày làm việc" và thời điểm hồ sơ được coi là "hết hạn" cần xác nhận (Q-11, Q-12).

## 5. Phạm vi MVP (MoSCoW)

**Sản phẩm:** vay tiền mặt tín chấp, 10–100 triệu đồng, kỳ hạn 6–36 tháng, trả góp hằng tháng (A-12).

| Mã | Chức năng | Mức | Ghi chú |
| --- | --- | --- | --- |
| F-01 | Nộp hồ sơ vay trực tuyến, lưu nháp và tiếp tục sau | Must | |
| F-02 | Thu thập và lưu các lần đồng ý của khách hàng | Must | C-02 |
| F-03 | eKYC: đọc chip CCCD, chụp khuôn mặt, đối chiếu sinh trắc học | Must | C-01 |
| F-04 | Tra CIC tự động | Must | C-02, C-03 |
| F-05 | Gọi mô hình chấm điểm và áp dụng rule duyệt vay | Must | C-03, C-04 |
| F-06 | Phân luồng ba nhánh: tự động duyệt, tự động từ chối, chuyển thẩm định | Must | |
| F-07 | Hàng đợi và màn hình hồ sơ cho thẩm định viên | Must | |
| F-08 | Đề nghị khoản vay: số tiền, kỳ hạn, lãi suất, lịch trả nợ dự kiến | Must | C-06 |
| F-09 | Xác minh tên chủ tài khoản nhận tiền | Must | C-07 |
| F-10 | Ký hợp đồng điện tử | Must | C-05 |
| F-11 | Tạo khoản vay trên core banking và gửi lệnh giải ngân | Must | |
| F-12 | Theo dõi và xử lý lại giải ngân lỗi | Must | |
| F-13 | Thông báo trạng thái cho khách hàng (trong ứng dụng, SMS) | Must | |
| F-14 | Nhật ký kiểm toán cho các bước bắt buộc | Must | KPI-09 |
| F-15 | Dashboard KPI phễu, TAT, tỷ lệ duyệt | Should | BG-05 |
| F-16 | Cấu hình rule và ngưỡng điểm có phiên bản, có phê duyệt | Should | MVP có thể dùng cấu hình do CNTT cập nhật |
| F-17 | Cảnh báo trùng số điện thoại, tài khoản, thiết bị | Should | REQ-06 |
| F-18 | Sales theo dõi hồ sơ mình giới thiệu | Should | |
| F-19 | Khách hàng tự giảm số tiền vay khi được duyệt hạn mức thấp hơn đề nghị | Could | |
| F-20 | Yêu cầu bổ sung giấy tờ trực tuyến (ảnh sao kê, hợp đồng lao động) | Could | |

**Won't (đợt này):** thu hồi nợ, trả nợ và tất toán, cơ cấu nợ, kế toán, vay trả góp mua hàng, thẻ tín dụng, xây dựng mô hình chấm điểm, ứng dụng riêng cho sales.

## 6. Ràng buộc

- Pháp lý: các ràng buộc C-01 đến C-09 trong [Bối cảnh pháp lý](regulatory-context.md).
- Lumen chưa chọn nhà cung cấp eKYC và chữ ký điện tử; đặc tả tích hợp phải không phụ thuộc vào một nhà cung cấp cụ thể (A-11).
- KPI-07 chỉ đo được sau khi khoản vay đến hạn kỳ đầu, tức ít nhất một tháng sau giải ngân.

## 7. Tiêu chí hoàn thành giai đoạn khảo sát

- [x] Charter, stakeholder, bối cảnh pháp lý, kế hoạch khảo sát, biên bản phỏng vấn, KPI và phạm vi đã có bản đầu.
- [x] Mỗi KPI có baseline và công thức.
- [ ] Sponsor xác nhận phạm vi MVP và mục tiêu KPI.
- [ ] Pháp chế xác nhận danh mục REG-xx và ràng buộc C-xx.
