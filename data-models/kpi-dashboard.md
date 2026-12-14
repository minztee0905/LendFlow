# DASHBOARD KPI VÀ PHÂN TÍCH DỮ LIỆU GIẢ

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

## 1. Mục đích

Kiểm tra rằng mọi KPI ở [Mục tiêu, KPI, phạm vi](../discovery/business-goals-kpis-and-scope.md) tính được từ schema của LendFlow, và đọc thử dashboard như Sponsor sẽ đọc sau 6 tháng vận hành. Dashboard đáp ứng US-28: phễu, tỷ lệ duyệt, TAT, lọc theo tháng và kênh, có thời điểm cập nhật.

| Thành phần | Vị trí |
| --- | --- |
| Câu SQL tính KPI | [kpi-queries.sql](kpi-queries.sql) |
| Script sinh dữ liệu giả | [implementation/scripts/seed-history.ts](../implementation/scripts/seed-history.ts) |
| Màn hình dashboard | `/noi-bo/dashboard` trong prototype; đăng nhập Trần Quốc Bảo (Sponsor), Ngô Thị Mai Anh (Kinh doanh) hoặc Hoàng Thị Lan (Rủi ro) |

Chạy: `npm run db:setup`, rồi `npm run db:history` trong thư mục `implementation`.

![Dashboard KPI](kpi-dashboard.png)

## 2. Dữ liệu giả (A-45)

56.200 hồ sơ bắt đầu từ 01/06 đến 30/11/2026, tức 6 tháng đầu sau go-live. Script không gán sẵn kết quả. Nó tạo hồ sơ khách (tuổi, thu nhập, dư nợ, CIC, điểm), rồi cho mỗi hồ sơ đi qua đúng engine D1–D5 của prototype. Vì vậy mọi quyết định khớp decision table, và tỷ lệ KO, RJ, RF, AP là kết quả của engine. Hồ sơ hành xử theo các tham số dưới đây.

| Tham số | Tháng 6 → tháng 11 | Lý do |
| --- | --- | --- |
| Hồ sơ bắt đầu mỗi tháng | 8.800 → 9.900 | Gần baseline 9.000 (A-01) |
| Bỏ trước khi làm eKYC | 21% → 17% | Khách quen dần với luồng mới |
| Đạt eKYC mỗi lần thử | 76% → 86% | Hướng dẫn chụp được cải thiện |
| Không xác nhận OTP đồng ý tra CIC | 8% → 4,5% | |
| Hồ sơ có mã giới thiệu của bán hàng | 30% | Kênh này bỏ ngang ít hơn |
| Chờ trong hàng đợi thẩm định (trung bình, phút làm việc) | 360 → 90 | Đội thẩm định làm quen với hàng đợi |
| Thời gian thẩm định một hồ sơ (trung vị) | 24 → 13 phút | Màn hình SCR-11 có sẵn lý do chuyển và hạn mức |
| Được duyệt nhưng không ký | 11% → 8% | Baseline 12% (A-03) |
| Lệnh chi lỗi lần đầu | 0,6% → 0,3% | Tên chủ tài khoản đã được xác minh trước (F-09) |
| FPD30 theo nhóm điểm A, B, C, D | 2,5%, 4,5%, 7%, 10% | Hồ sơ rủi ro hơn trễ hạn nhiều hơn |

Hồ sơ không thao tác 30 ngày bị đóng (A-33). Script không ghi sự kiện nào sau thời điểm chạy, nên hồ sơ bắt đầu cuối tháng 11 có thể còn mở. Kỳ trả nợ đầu được trích từ core lúc 01/12/2026, vào bảng `sandbox.core_installment`.

Kết quả của engine trên dữ liệu này: 19% loại ở D1, 15% bị từ chối, 41% chuyển thẩm định, 25% tự động duyệt. Các tỷ lệ này sát giả định ở decision table mục 11 (20%, 14%, 40%, 26%).

## 3. Cách tính

`kpi.application_fact` là materialized view, mỗi hồ sơ một dòng. View gom mốc thời gian từ `application`, `credit_decision`, `audit_log`, `payout` và bản trích từ core. Dashboard chỉ gọi các hàm `kpi.summary`, `kpi.trend`, `kpi.funnel`, `kpi.dropoff` và `kpi.refer_reasons`. Hàm `kpi.refresh()` làm mới view. Trong vận hành thật, hàm này chạy theo lịch mỗi ngày (US-28 AC-3); trên prototype có nút "Làm mới dữ liệu".

Các quy ước dùng khi tính:

- **Định nghĩa KPI đã chốt ở giai đoạn này:** A-46 đến A-49, xem mục 6.
- **Giờ làm việc (A-44):** thứ Hai đến thứ Sáu, 8:00–12:00 và 13:00–17:00 giờ Việt Nam, chưa trừ ngày lễ. Hàm `kpi.working_hours` cài quy ước này; một ngày làm việc tính là 8 giờ.
- **Mỗi KPI lọc theo tháng của chính sự kiện nó đo:**
  - KPI-03, KPI-04: tháng bắt đầu hồ sơ.
  - KPI-02, KPI-05, KPI-06 và tỷ lệ duyệt: tháng có quyết định.
  - KPI-01, KPI-07, KPI-09: tháng giải ngân.
  - KPI-08: tháng gửi lệnh đầu.
- **Tháng chưa chốt:** một tháng bắt đầu hồ sơ chỉ chốt số sau cuối tháng 37 ngày, gồm 30 ngày để đóng hồ sơ không thao tác và 7 ngày hạn đề nghị. Trước đó KPI-03 thấp giả vì hồ sơ bỏ ngang chưa bị đóng. Ô tổng hợp chỉ tính các tháng đã chốt; trên biểu đồ, tháng chưa chốt là điểm rỗng.

## 4. Kết quả sau 6 tháng

KPI-03, KPI-04 tính cho hồ sơ bắt đầu từ tháng 6 đến tháng 10; KPI-07 tính cho khoản giải ngân từ tháng 6 đến tháng 9 (đã qua kỳ đầu 30 ngày); các KPI còn lại tính từ tháng 6 đến tháng 11.

| KPI | Baseline | Mục tiêu | Kết quả | Tháng đầu → tháng cuối | Đánh giá |
| --- | --- | --- | --- | --- | --- |
| KPI-01 TAT đầu-cuối (trung vị) | 3,5 ngày LV | ≤ 1 | 0,19 ngày LV | 0,20 → 0,13 | Đạt |
| KPI-02 Ra quyết định tự động (trung vị) | – | ≤ 5 phút | 9 giây | 9 → 9 giây | Đạt; 90% hồ sơ dưới 30 giây |
| KPI-02 Ra quyết định thủ công (trung vị) | ~16 giờ LV | ≤ 4 giờ LV | 2,0 giờ LV | 4,5 → 1,3 | Đạt từ tháng 7 |
| KPI-03 Bỏ ngang trước quyết định | 38% | ≤ 25% | 27,6% | 31,1% → 23,9% | Chưa đạt; tháng 10 đã đạt |
| KPI-04 Chuyển đổi toàn phễu | 24% | ≥ 30% (A-46) | 29,2% | 27,1% → 31,2% | Chưa đạt; đạt từ tháng 9 |
| KPI-05 Quyết định tự động | 0% | ≥ 60% | 59,2% | 61,1% → 59,4% | Sát ngưỡng |
| KPI-06 Thẩm định mỗi hồ sơ (trung bình) | 40 phút | ≤ 15 phút | 18,8 phút | 26,5 → 14,6 | Đạt ở tháng 11 |
| KPI-07 FPD30 | 4,5% | ≤ 4,5% | 3,8% | 3,1% → 3,9% | Đạt, hàng rào giữ được |
| KPI-08 Giải ngân lỗi lần đầu | 2% | ≤ 0,5% | 0,37% | 0,5% → 0,3% | Đạt |
| KPI-09 Đủ bằng chứng tuân thủ | Chưa đo | 100% | 100% | 100% → 100% | Đạt |
| Khách chờ trước khi đồng ý tra CIC (theo dõi) | – | – | 2,0 phút | 2,1 → 2,0 | |
| Tỷ lệ duyệt (theo dõi) | 45% | – | 44,7% | 44,3% → 45,3% | Không đổi |

## 5. Nhận xét

1. **Tốc độ là phần cải thiện rõ nhất.** TAT đầu-cuối giảm từ 3,5 xuống 0,19 ngày làm việc. Trung vị nhỏ vì 59% hồ sơ có quyết định trong vài phút, và khách thường ký ngay sau đó. Hồ sơ chuyển thẩm định mới là phần làm TAT dài ra; tháng 6 chúng chờ trung bình 6 giờ làm việc mới có người nhận.
2. **Bỏ ngang giảm nhưng chưa tới 25%.** Hai phần ba số hồ sơ bỏ ngang dừng trước khi làm eKYC, nên cải thiện màn hình đầu và bước đồng ý (SCR-01, SCR-02) có tác động lớn hơn cải thiện eKYC. Kênh bán hàng chỉ bỏ ngang 19,9%, kênh khách tự nộp 30,9%.
3. **KPI-05 dừng ở mức 59%,** đúng như decision table mục 11 đã dự báo là "không có dư địa". Hai lý do chuyển thẩm định nhiều nhất là RF-05 (DTI sau vay trên 40%, 38% hồ sơ chuyển) và RF-04 (nhóm điểm C, D, 36%). FPD30 đang ở 3,8%, thấp hơn hàng rào 4,5%, nên Rủi ro có thể cân nhắc nới RF-05 như mục 11 đề xuất. Đây là quyết định của Rủi ro, không thuộc dashboard.
4. **Nhân lực thẩm định:** tháng 11 có 3.085 hồ sơ thủ công, mỗi hồ sơ 14,5 phút, tức khoảng 750 giờ, tương đương 4,7 FTE (baseline ~23 FTE, A-15). Mức này sát kịch bản "Đạt KPI-05 và KPI-06" ở tài liệu KPI mục 3.
5. **KPI-08 dao động theo tháng** (0,1% đến 0,6%) vì mỗi tháng chỉ có 4 đến 15 lệnh lỗi. Với số nhỏ như vậy, nên đọc KPI-08 theo quý hoặc lũy kế thay vì theo từng tháng.

## 6. Phát hiện

Cả bốn phát hiện đã được chốt thành A-46 đến A-49 và sửa vào [tài liệu KPI](../discovery/business-goals-kpis-and-scope.md). Số liệu ở mục 4 đã tính theo định nghĩa mới.

| Mã | Phát hiện | Đã chốt |
| --- | --- | --- |
| DF-01 | Mục tiêu KPI-04 (≥ 35%) không đạt được cùng các mục tiêu khác. KPI-04 xấp xỉ bằng (1 − bỏ ngang) × tỷ lệ duyệt × tỷ lệ ký × tỷ lệ giải ngân thành công. Với KPI-03 = 25%, tỷ lệ duyệt giữ 45% (SP-Q03) và tỷ lệ ký 91%, KPI-04 chỉ đạt khoảng 30%. Muốn đạt 35% thì bỏ ngang phải xuống khoảng 14%. | A-46: mục tiêu KPI-04 là ≥ 30%; công thức liên hệ giữa các KPI ghi ở tài liệu KPI mục 3 |
| DF-02 | Công thức KPI-08 chia cho "tổng số lệnh gửi". Lệnh gửi lại cũng nằm trong mẫu số, nên khoản lỗi càng phải gửi lại nhiều lần thì tỷ lệ càng thấp. | A-47: mẫu số là số khoản có lệnh gửi lần đầu |
| DF-03 | Định nghĩa KPI-03 không nói hồ sơ trượt eKYC đủ 3 lần có tính là bỏ ngang không, và không nói khi nào số của một tháng được coi là chốt | A-48: không tính trượt eKYC (đó là hệ thống từ chối); số của một tháng chốt sau cuối tháng 37 ngày |
| DF-04 | KPI-02 đo từ lúc nộp đủ hồ sơ, nên gồm cả thời gian khách chờ rồi mới xác nhận OTP đồng ý tra CIC. Theo định nghĩa cũ, nhánh tự động có trung vị 1,6 phút nhưng 10% hồ sơ mất trên 88 phút, phần lớn do khách chưa xác nhận. Định nghĩa này cũng lệch với NFR-01 và US-11 AC-6, vốn tính từ lúc đồng ý tra CIC | A-49: KPI-02 tính từ lúc khách đồng ý tra CIC, khớp NFR-01 và US-11 AC-6; thời gian khách chờ theo dõi riêng |
