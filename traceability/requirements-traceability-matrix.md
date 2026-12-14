# MA TRẬN TRUY VẾT YÊU CẦU (RTM)

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

## 1. Chuỗi truy vết

```
Vấn đề (BP) → Mục tiêu (BG) → KPI → Yêu cầu phỏng vấn (REQ) và chức năng (F) → User story (US) và AC
           → Quy tắc (BR, D-xx, decision table) → Bước To-Be (T-xx) → Màn hình (SCR) và tích hợp (INT)
           → Mã prototype → Kiểm chứng (TC, UAT)
```

| Mã | Nguồn |
| --- | --- |
| BP, BG, KPI, F | [Project Charter](../project-management/project-charter.md), [Mục tiêu, KPI, phạm vi](../discovery/business-goals-kpis-and-scope.md) |
| REQ | [Biên bản phỏng vấn](../discovery/interview-notes.md) |
| US, AC | [Product Backlog](../requirements/user-stories/product-backlog.md) |
| BR, D-xx, KO/RJ/RF | [Business Rules Catalog](../requirements/business-rules/business-rules-catalog.md), [Decision Table](../requirements/business-rules/loan-decision-table.md) |
| T-xx, EX-xx | [BPMN To-Be](../process-models/to-be-process.md) |
| SCR | [Đặc tả màn hình](../ui-ux/screen-specifications.md) |
| INT, SD | [Tổng quan tích hợp](../requirements/integration/integration-overview.md), [Sequence diagram](../requirements/integration/sequence-diagrams.md) |
| TC | Decision Table mục 12, [engine.test.ts](../implementation/src/lib/decision/engine.test.ts) |
| UAT | [Kế hoạch và kịch bản UAT](../validation/uat-plan.md) |

Trạng thái: **Đã kiểm chứng** là có trên prototype và kịch bản TC hoặc UAT đạt. **Một phần** là chỉ một số AC có trên prototype. **Chưa dựng** là chưa có trên prototype, mới có tài liệu.

## 2. Ma trận theo user story

| Story | Chức năng | REQ | KPI | Quy tắc chính | Bước To-Be | Màn hình | Tích hợp | Mã prototype | Kiểm chứng | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| US-01 Nhập khoản vay | F-01 | – | KPI-03 | BR-EL-01 | T-01 | SCR-01 | – | applications.ts | UAT-01 | Đã kiểm chứng |
| US-02 Lưu nháp, tiếp tục sau | F-01 | – | KPI-03 | A-33 | T-01 | SCR-01 | – | Tiếp tục trên cùng thiết bị; việc đóng hồ sơ sau 30 ngày chỉ có trong dữ liệu giả | – | Một phần |
| US-03 Đồng ý xử lý dữ liệu | F-02 | REQ-07 | KPI-09 | BR-GEN-02, C-02 | T-02 | SCR-02 | – | applications.ts | UAT-01 | Đã kiểm chứng |
| US-04 Xác thực eKYC | F-03 | – | KPI-01 | BR-EL-02, D-06, D-07 | T-03, T-04 | SCR-03 | INT-01 | applications.ts | UAT-01, UAT-06 | Đã kiểm chứng |
| US-05 Thử lại eKYC | F-03 | – | KPI-03 | BR-EL-04, D-01 | T-03, T-04 | SCR-03 | INT-01 | applications.ts | UAT-04, UAT-05 | Đã kiểm chứng |
| US-06 Kiểm tra loại trừ | F-05, F-06 | REQ-02 | KPI-05 | BR-EL-03, BR-EL-04, D-09, D1 | T-05 | – | INT-06 | engine.ts, pipeline.ts | TC-02, TC-03, TC-10, UAT-02 | Đã kiểm chứng |
| US-07 Cờ trùng lặp | F-17 | REQ-06 | – | BR-EL-05 | T-05 | SCR-11 | – | pipeline.ts | TC-09, UAT-11 | Đã kiểm chứng |
| US-08 Đồng ý tra CIC | F-02 | REQ-07 | KPI-09 | BR-CR-01 | T-06 | SCR-04 | INT-08 | applications.ts | UAT-07 | Đã kiểm chứng |
| US-09 Tra CIC | F-04 | REQ-05 | KPI-02 | BR-CR-01, BR-CR-05, D-03, D2 | T-07 | SCR-11 | INT-02 | pipeline.ts | TC-06, TC-12, UAT-12 | Đã kiểm chứng |
| US-10 Chấm điểm | F-05 | REQ-04 | KPI-05 | BR-GEN-02, D-03, D3 | T-08 | – | INT-03 | pipeline.ts | TC-07, UAT-01 | Đã kiểm chứng |
| US-11 Phân luồng ba nhánh | F-05, F-06 | REQ-03, REQ-04 | KPI-02, KPI-05 | BR-CR-03, BR-GEN-03, D4, D5 | T-09 | SCR-05 | – | engine.ts | TC-01 đến TC-15, UAT-01, UAT-03, UAT-08 | Đã kiểm chứng |
| US-12 Hàng đợi thẩm định | F-07 | REQ-03, REQ-05 | KPI-02, KPI-06 | BR-CR-03, BR-CR-06 | T-10 | SCR-10, SCR-11 | – | underwriting.ts | UAT-08 | Đã kiểm chứng |
| US-13 Duyệt, từ chối thủ công | F-07 | – | KPI-06 | BR-CR-07, BR-CR-09, A-40, A-43 | T-10 | SCR-11 | – | underwriting.ts | UAT-08, UAT-09, UAT-10 | Đã kiểm chứng |
| US-14 Phê duyệt thứ hai | F-07, F-17 | REQ-06 | – | BR-CR-08 | T-10 | SCR-11 | – | underwriting.ts | UAT-11 | Đã kiểm chứng |
| US-15 Chạy lại CIC, chấm điểm | F-07 | – | KPI-05 | BR-CR-04, D-07, A-34 | T-07 đến T-09 | SCR-11 | INT-02, INT-03 | underwriting.ts, pipeline.ts | UAT-12 | Đã kiểm chứng |
| US-16 Xem đề nghị | F-08, F-19 | REQ-10 | KPI-04 | BR-OF-01 đến BR-OF-03, BR-OF-05 | T-11 | SCR-06 | – | applications.ts | UAT-01 | Đã kiểm chứng |
| US-17 Chọn số tiền, kỳ hạn | F-08, F-19 | – | KPI-04 | BR-OF-04 | T-12 | SCR-06 | – | applications.ts | UAT-13 | Đã kiểm chứng |
| US-18 Xác minh tài khoản | F-09 | REQ-06, REQ-08 | KPI-08 | BR-SG-01 đến BR-SG-03 | T-12, T-13 | SCR-07 | INT-04 | applications.ts | UAT-14, UAT-18 | Đã kiểm chứng |
| US-19 Ký hợp đồng OTP | F-10 | REQ-10 | KPI-01, KPI-04 | BR-SG-03, BR-SG-04, D-10, C-05, C-06 | T-14, T-15 | SCR-08 | INT-05 | applications.ts | UAT-15 | Đã kiểm chứng |
| US-20 Đề nghị hết hạn | F-08 | – | KPI-04 | BR-OF-05 | – | – | – | applications.ts | UAT-16 | Đã kiểm chứng |
| US-21 Tạo khoản vay, giải ngân | F-11 | REQ-09, REQ-11 | KPI-01 | BR-DB-01 đến BR-DB-03, D-11, D-12 | T-16 đến T-18 | SCR-09 | INT-06, INT-07 | pipeline.ts | UAT-01, UAT-19 | Đã kiểm chứng |
| US-22 Tự xử lý lệnh chi lỗi | F-12 | REQ-09, REQ-11 | KPI-08 | BR-DB-04, D-08, A-42 | T-17 | – | INT-07 | pipeline.ts | UAT-17, UAT-21 | Đã kiểm chứng |
| US-23 Vận hành xử lý giải ngân lỗi | F-12 | REQ-09 | KPI-08 | BR-DB-02, BR-SG-01, BR-SG-02, D-11, A-41 | – | SCR-12 | INT-06, INT-07 | operations.ts | UAT-18, UAT-19, UAT-20 | Đã kiểm chứng |
| US-24 Thông báo trạng thái | F-13 | REQ-10 | KPI-03 | BR-GEN-03 | T-18 | SCR-05, SCR-09 | INT-08 | templates.ts | UAT-01 đến UAT-03 | Một phần: thông báo trạng thái chỉ trong ứng dụng, SMS mới dùng cho OTP |
| US-25 Xem nhật ký kiểm toán | F-14 | REQ-01 | KPI-09 | BR-GEN-02, C-08, C-09 | – | – | – | Nhật ký chỉ ghi thêm (trigger ở schema); chưa có màn hình | – | Một phần |
| US-26 Thay đổi bộ rule có phê duyệt | F-16 | REQ-04 | KPI-05 | BR-GEN-04 | – | – | – | Ngưỡng RS-1.0 nằm trong mã | – | Chưa dựng |
| US-27 Bán hàng theo dõi hồ sơ | F-18 | – | – | BR-GEN-03 | – | – | – | Mã giới thiệu được lưu, chưa có màn hình | – | Chưa dựng |
| US-28 Dashboard KPI | F-15 | REQ-01 | KPI-01 đến KPI-09 | A-44 đến A-49 | – | Dashboard | – | noi-bo/dashboard, kpi.ts, kpi-queries.sql | UAT-22 | Đã kiểm chứng |

**Tổng hợp:** 23/28 story đã kiểm chứng, 3 story một phần, 2 story chưa dựng. Toàn bộ 23 story Must của MVP sau sprint 3 đều đã có trên prototype; chỉ US-02, US-24 và US-25 còn thiếu một số AC. Các story còn lại chưa dựng đều là story Should của sprint 4, hoặc phần màn hình của US-25.

## 3. Truy vết ngược

**Mục tiêu → KPI → chức năng.** Mỗi mục tiêu có ít nhất một KPI đo được trên dashboard.

| Mục tiêu | KPI | Chức năng | Kết quả trên dữ liệu giả |
| --- | --- | --- | --- |
| BG-01 Rút ngắn thời gian | KPI-01, KPI-02, KPI-08 | F-03 đến F-06, F-10, F-11 | Đạt |
| BG-02 Giảm bỏ ngang | KPI-03, KPI-04 | F-01, F-02, F-10, F-19 | Chưa đạt, đang tiến gần mục tiêu |
| BG-03 Tự động hóa không tăng rủi ro | KPI-05, KPI-06, KPI-07 | F-05 đến F-07, F-16 | KPI-07 đạt; KPI-05, KPI-06 sát mục tiêu |
| BG-04 Tuân thủ và bằng chứng | KPI-08, KPI-09 | F-02, F-09, F-14 | Đạt |
| BG-05 Theo dõi phễu, TAT | Mọi KPI | F-15 | Dashboard đã có |

**Yêu cầu phỏng vấn → story.** Cả 11 yêu cầu đều có story.

| REQ | Nội dung ngắn | Story |
| --- | --- | --- |
| REQ-01 | Ghi thời điểm vào, ra từng trạng thái | US-25, US-28 (BR-GEN-02) |
| REQ-02 | Tự động từ chối theo rule loại trừ, lưu rule | US-06 |
| REQ-03 | Phân ba nhánh, ghi lý do chuyển | US-11, US-12 |
| REQ-04 | Quyết định lưu phiên bản rule và điểm | US-10, US-11, US-26 |
| REQ-05 | Tra CIC tự động, hiện trong hồ sơ | US-09, US-12 |
| REQ-06 | Cảnh báo trùng số điện thoại, tài khoản, thiết bị | US-07, US-14, US-18 |
| REQ-07 | Lưu từng lần đồng ý | US-03, US-08 |
| REQ-08 | Xác minh tên chủ tài khoản trước khi ký | US-18 |
| REQ-09 | Giải ngân ngay, quản lý lệnh lỗi | US-21, US-22, US-23 |
| REQ-10 | Nhận kết quả, ký ngay trên ứng dụng | US-16, US-19, US-24 |
| REQ-11 | Log tích hợp, chống xử lý trùng | US-21, US-22, NFR-08, NFR-11 |

**Chức năng → story.** F-01 đến F-19 đều có story. F-20 (bổ sung giấy tờ trực tuyến, Could) chưa có story, đúng như backlog ghi.

**Ngoại lệ → kịch bản UAT.** Cả 8 ngoại lệ ở BPMN To-Be đều có kịch bản.

| Ngoại lệ | Kịch bản |
| --- | --- |
| EX-01 eKYC không đạt | UAT-04, UAT-05 |
| EX-02 Vi phạm rule loại trừ | UAT-02 |
| EX-03 CIC không phản hồi | UAT-12 |
| EX-04 Thẩm định viên từ chối | UAT-10 |
| EX-05 Tên chủ tài khoản không khớp | UAT-14 |
| EX-06 Không ký trong 7 ngày | UAT-16 |
| EX-07 Tạo khoản vay lỗi | UAT-19 |
| EX-08 Giải ngân lỗi | UAT-17, UAT-18, UAT-20 |

## 4. Yêu cầu phi chức năng

| NFR | Nội dung ngắn | Cách kiểm chứng theo SRS | Trên prototype |
| --- | --- | --- | --- |
| NFR-01 | Quyết định tự động trong 5 phút từ lúc đồng ý tra CIC | Nhật ký trạng thái | Dữ liệu giả: trung vị 9 giây (KPI-02, A-49); cần đo lại trên môi trường thật |
| NFR-02 | Thao tác phản hồi trong 2 giây | Giám sát ứng dụng | Chưa đo |
| NFR-03 | Chịu gấp 3 khối lượng hiện tại | Kiểm thử tải | Chưa đo |
| NFR-04 | Sẵn sàng 99,5% | Giám sát | Ngoài phạm vi prototype |
| NFR-05 | RPO 15 phút, RTO 4 giờ | Diễn tập khôi phục | Ngoài phạm vi prototype |
| NFR-06 | An toàn thông tin cấp độ 3 | Đánh giá của ATTT | Ngoài phạm vi prototype |
| NFR-07 | Mã hóa khi truyền và khi lưu | Rà soát cấu hình | Chưa có: prototype lưu số CCCD, số tài khoản dạng thường |
| NFR-08 | Chỉ gửi trường cần thiết, che dữ liệu | Rà soát mã và nhật ký | Có: dịch vụ chấm điểm giả lập từ chối yêu cầu có định danh; nhật ký và màn hình nội bộ che số tài khoản |
| NFR-09 | Nhật ký chỉ ghi thêm | Kiểm thử | Có: trigger chặn sửa, xóa `audit_log` |
| NFR-10 | Thời hạn lưu trữ | – | Chờ Pháp chế (Q-06) |
| NFR-11 | `X-Request-Id` xuyên suốt | Kiểm thử | Có ở lớp gọi tích hợp |
| NFR-12 | Cảnh báo khi tích hợp lỗi nhiều | Giám sát | Chưa có |
| NFR-13 | Khách tự động duyệt đi hết luồng trong 15 phút | Kiểm thử khả dụng | Luồng UAT-01 chạy hết; chưa thử với người dùng thật |
| NFR-14 | Đổi ngưỡng không cần phát hành lại | Kiểm thử US-26 | Chưa có: ngưỡng nằm trong mã (US-26 chưa dựng) |

## 5. Khoảng trống còn lại

| Khoảng trống | Ảnh hưởng | Hướng xử lý |
| --- | --- | --- |
| US-25, US-26, US-27 chưa có màn hình | Pháp chế chưa xem được nhật ký trên giao diện; Rủi ro chưa tự đổi được ngưỡng (NFR-14) | Sprint 4 theo backlog |
| US-02 AC-2, việc đóng hồ sơ sau 30 ngày | Hồ sơ bỏ dở không tự chuyển Bỏ ngang trên prototype | Việc chạy theo lịch mỗi ngày, làm cùng lịch làm mới dashboard |
| Thông báo trạng thái qua SMS (US-24 AC-1) | Khách chỉ thấy thông báo trong ứng dụng | Gửi qua INT-08 khi có nhà cung cấp SMS |
| NFR-07 mã hóa dữ liệu nhạy cảm | Prototype không dùng dữ liệu thật nên chưa cần | Bắt buộc trước khi dùng dữ liệu thật |
| Câu hỏi mở còn lại | Q-06 (thời hạn lưu trữ) và các câu hỏi khác ở trạng thái Mở trong nhật ký | Hỏi stakeholder có thẩm quyền khi có người thật |
