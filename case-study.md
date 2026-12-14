# CASE STUDY: LENDFLOW

**Vai trò:** Business Analyst (dự án cá nhân) · **Domain:** cho vay tiêu dùng, có quy định pháp lý · **Công ty:** Lumen Finance, giả định

---

## 1. Bài toán

Lumen Finance duyệt vay tiền mặt hoàn toàn thủ công. Theo số liệu giả định dựng từ phỏng vấn:

- Từ lúc nộp đủ hồ sơ đến lúc nhận tiền mất trung vị 3,5 ngày làm việc.
- 38% hồ sơ bỏ ngang trước khi có quyết định.
- Mọi hồ sơ đều qua thẩm định viên, kể cả hồ sơ đáng lẽ bị loại ngay ở rule cơ bản. Việc này tốn khoảng 23 FTE.
- Quyết định phụ thuộc từng người, nên khó chứng minh tuân thủ khi bị thanh tra.

LendFlow số hóa một luồng: nộp hồ sơ → eKYC → tra CIC và chấm điểm → duyệt hoặc từ chối → ký hợp đồng điện tử → giải ngân.

## 2. Cách làm

Dự án đi qua 9 giai đoạn. Mỗi giai đoạn dùng kết quả của giai đoạn trước, và mọi điểm chưa chắc được ghi thành giả định có mã A-xx (cuối dự án có 49 giả định và 20 câu hỏi).

| Giai đoạn | Kết quả chính |
| --- | --- |
| 1–2. Khởi tạo, khảo sát | Charter; phỏng vấn 7 nhóm stakeholder, rút ra 11 yêu cầu (REQ-01 đến REQ-11); bối cảnh pháp lý; 9 KPI có baseline và công thức |
| 3. Quy trình | BPMN As-Is với 10 pain point có định lượng; BPMN To-Be với 8 ngoại lệ |
| 4. Quy tắc nghiệp vụ | Decision table 5 bảng (D1–D5) kèm DMN, 15 ca kiểm thử; catalog 38 quy tắc |
| 5. Tích hợp | Tổng quan 8 tích hợp, API spec và OpenAPI, 5 sequence diagram, bảng thời gian chờ và thử lại |
| 6. Backlog, SRS, ERD, UI | 28 user story, 110 AC dạng Given/When/Then, 4 sprint; SRS có mô hình trạng thái; ERD và schema SQL; 12 màn hình trên Figma |
| 7. Prototype | App chạy được (Next.js, PostgreSQL), dựng thẳng từ spec, có 7 hệ thống bên ngoài giả lập và công tắc tạo lỗi |
| 8. Dữ liệu và KPI | 56.200 hồ sơ giả qua đúng engine quyết định; SQL tính 9 KPI; dashboard |
| 9. Kiểm chứng | RTM từ mục tiêu đến kiểm thử; 23 kịch bản UAT, chạy thử đạt 23/23 |

## 3. Những quyết định đáng chú ý

**Phân ba nhánh thay vì tự động hóa toàn bộ.** Decision table chia hồ sơ thành tự động duyệt, tự động từ chối, và vùng giữa cho thẩm định viên. Trước khi chốt ngưỡng, tôi tính phân bổ trên khối lượng giả định: ngưỡng hiện tại cho đúng 60% quyết định tự động, vừa chạm mục tiêu KPI-05. Kết quả này được ghi rõ trong decision table là "không có dư địa", kèm đòn bẩy nên dùng nếu thiếu. Dữ liệu ở giai đoạn 8 cho 59,2%, đúng như dự báo.

**Dựng prototype để thử chính tài liệu.** Prototype làm theo spec từng dòng, không tự điền chỗ trống. Chỗ nào code không viết được vì spec thiếu hoặc mâu thuẫn thì ghi thành phát hiện. Có 10 phát hiện như vậy (PF-01 đến PF-10), mỗi cái được chốt thành giả định và sửa ngược vào tài liệu gốc. Ví dụ:

- Khi CIC lỗi thì chưa biết dư nợ ở tổ chức khác, nên không được tính hạn mức (A-34).
- Thẩm định viên không được duyệt vượt số tiền khách đề nghị (A-43).

**Đo KPI bằng SQL và đọc như Sponsor.** Viết SQL cho từng công thức KPI làm lộ ra 4 chỗ định nghĩa chưa chặt (DF-01 đến DF-04). Chỗ quan trọng nhất là mục tiêu tỷ lệ chuyển đổi ≥ 35% không thể đạt cùng các mục tiêu khác. Tỷ lệ chuyển đổi bằng tích của tỷ lệ không bỏ ngang, tỷ lệ duyệt và tỷ lệ ký. Khi tỷ lệ duyệt giữ 45% theo yêu cầu của Sponsor, con số này dừng ở khoảng 30%. Mục tiêu được sửa thành ≥ 30% (A-46).

**Thiết kế cho lỗi tích hợp.** Mọi lời gọi ra ngoài đều có thời gian chờ, số lần thử lại và nhánh xử lý khi vẫn lỗi. Tạo khoản vay và gửi lệnh chi dùng khóa idempotency, webhook được loại trùng theo `eventId`. Trang giả lập lỗi trên prototype tạo được cả 8 ngoại lệ, và đây cũng là dữ liệu cho kịch bản UAT.

## 4. Kết quả

Trên dữ liệu giả 6 tháng sau go-live, so với baseline:

| Chỉ số | Baseline | Mục tiêu | Sau 6 tháng |
| --- | --- | --- | --- |
| TAT đầu-cuối (trung vị) | 3,5 ngày LV | ≤ 1 ngày LV | 0,19 ngày LV |
| Quyết định tự động | 0% | ≥ 60% | 59,2% |
| Bỏ ngang trước quyết định | 38% | ≤ 25% | 27,6% (tháng gần nhất 23,9%) |
| Chuyển đổi toàn phễu | 24% | ≥ 30% | 29,2% (đạt từ tháng 9) |
| FPD30, chỉ số hàng rào | 4,5% | không tăng | 3,8% |
| Nhân lực thẩm định | ~23 FTE | – | ~4,7 FTE |

Dashboard còn cho thấy hai phần ba số hồ sơ bỏ ngang dừng ngay trước bước eKYC. Vì vậy cải thiện màn hình đầu đáng làm trước cải thiện eKYC. Chi tiết ở [Dashboard KPI và phân tích](data-models/kpi-dashboard.md).

Về kiểm chứng: 23 trên 28 story đã kiểm chứng trên prototype, 3 story mới có một phần, 2 story Should của sprint 4 chưa dựng. Kịch bản UAT phủ cả 8 ngoại lệ (xem [RTM](traceability/requirements-traceability-matrix.md)).

## 5. Bài học

- **Viết code là cách review spec tốt nhất.** Mười phát hiện ở giai đoạn 7 đều nằm trong tài liệu đã "xong" và đã đọc lại nhiều lần.
- **KPI cần được tính thử trước khi đặt mục tiêu.** Ba mục tiêu đặt riêng lẻ có thể mâu thuẫn nhau qua một công thức đơn giản.
- **Định nghĩa KPI phải nói rõ thời điểm bắt đầu đo.** KPI-02 lúc đầu tính cả thời gian khách chờ xác nhận OTP. Định nghĩa đó lệch với NFR-01 trong chính SRS mà không ai thấy, cho tới khi có dữ liệu.
- **Kịch bản UAT phải ghi dữ liệu chuẩn bị.** Lần chạy thử đầu có 10 kịch bản không đạt chỉ vì dùng lại một khách đang có hồ sơ mở. Hệ thống làm đúng, kịch bản thiếu.

## 6. Giới hạn

- Công ty, stakeholder và số liệu đều là giả định; không có buổi review với người thật.
- Quy định pháp lý có ghi nguồn, nhưng chưa được luật sư xác nhận.
- Kết quả KPI đến từ dữ liệu giả, nên chỉ chứng minh rằng các KPI tính được từ thiết kế, không chứng minh hiệu quả thật.
