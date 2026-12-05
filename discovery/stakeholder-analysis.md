# STAKEHOLDER ANALYSIS

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Giả lập, chưa xác nhận với stakeholder thực tế

---

## 1. Mục đích

Xác định ai bị ảnh hưởng hoặc có quyền quyết định đối với luồng khởi tạo khoản vay, họ cần gì, và nên đưa họ vào dự án theo cách nào. Kết quả là đầu vào cho [kế hoạch thu thập yêu cầu](requirement-elicitation.md).

Khác với một hệ thống nội bộ thuần túy, LendFlow có **khách hàng bên ngoài** là người dùng chính, có **đối tác tích hợp** quyết định một phần trải nghiệm, và có **cơ quan quản lý** đặt ra ràng buộc không thể thương lượng.

## 2. Stakeholder Register

| ID | Stakeholder | Nhóm | Vai trò trong dự án |
| --- | --- | --- | --- |
| ST-01 | Giám đốc Khối Bán lẻ | Nội bộ – quản lý | Sponsor: phê duyệt phạm vi, ngân sách, chịu trách nhiệm doanh số giải ngân |
| ST-02 | Product Owner – Digital Lending | Nội bộ – quản lý | Sở hữu backlog, quyết định ưu tiên, nghiệm thu sprint |
| ST-03 | Quản lý Rủi ro tín dụng | Nội bộ – kiểm soát | Sở hữu chính sách tín dụng, rule duyệt vay, ngưỡng điểm, thẩm quyền phê duyệt |
| ST-04 | Thẩm định viên (Underwriter) | Nội bộ – vận hành | Xử lý hồ sơ được chuyển thẩm định thủ công |
| ST-05 | Pháp chế và Tuân thủ | Nội bộ – kiểm soát | Xác nhận yêu cầu pháp lý, mẫu hợp đồng, nội dung đồng ý của khách hàng |
| ST-06 | Vận hành giải ngân | Nội bộ – vận hành | Theo dõi, đối soát và xử lý giải ngân lỗi |
| ST-07 | Nhân viên bán hàng (Sales/DSA) | Nội bộ – vận hành | Hướng dẫn khách hàng nộp hồ sơ; hưởng hoa hồng theo khoản giải ngân |
| ST-08 | Chăm sóc khách hàng | Nội bộ – vận hành | Trả lời khách hàng về trạng thái hồ sơ |
| ST-09 | CNTT và An toàn thông tin | Nội bộ – kỹ thuật | Tích hợp hệ thống, bảo mật, vận hành nền tảng |
| ST-10 | Khách hàng vay | Bên ngoài | Người dùng cuối của luồng số |
| ST-11 | Đối tác tích hợp: nhà cung cấp eKYC, CIC, ngân hàng đối tác/cổng giải ngân, nhà cung cấp chữ ký số | Bên ngoài | Cung cấp API, quy định định dạng dữ liệu, phí và SLA |
| ST-12 | Ngân hàng Nhà nước Việt Nam | Bên ngoài – quản lý | Ban hành quy định; không tham gia dự án nhưng mọi thiết kế phải tuân thủ |
| ST-13 | Business Analyst | Dự án | Khai thác, phân tích, đặc tả và xác thực yêu cầu |

## 3. Nhu cầu và mối quan tâm

| ID | Mối quan tâm chính | Pain point hiện tại | Nhu cầu với LendFlow |
| --- | --- | --- | --- |
| ST-01 | Tăng giải ngân, giữ nợ xấu trong khẩu vị rủi ro | Mất khách vì duyệt chậm; không nhìn được phễu | Dashboard phễu, TAT, tỷ lệ duyệt theo ngày và kênh |
| ST-02 | Ra sản phẩm nhanh, đo được hiệu quả từng tính năng | Yêu cầu đến từ nhiều phòng ban, không có thứ tự ưu tiên chung | Backlog rõ ràng gắn với KPI |
| ST-03 | Quyết định nhất quán, kiểm soát được rủi ro | Mỗi thẩm định viên áp dụng chính sách khác nhau; thay đổi chính sách phải gửi email phổ biến | Rule và ngưỡng điểm cấu hình được, có phiên bản; biết rule nào dẫn tới quyết định |
| ST-04 | Đủ thông tin để quyết định nhanh | Phải tự gom giấy tờ, gọi điện xác minh, tra CIC trên một cổng riêng | Một màn hình hồ sơ có sẵn kết quả eKYC, CIC, điểm và lý do chuyển thẩm định |
| ST-05 | Không vi phạm quy định, có bằng chứng khi bị thanh tra | Bằng chứng đồng ý và hợp đồng nằm trên giấy, khó truy xuất | Lưu vết đồng ý, phiên bản hợp đồng, thời điểm ký; chặn giải ngân khi thiếu điều kiện |
| ST-06 | Giải ngân đúng người, đúng số tiền, không trùng | Lập lệnh chuyển khoản thủ công, đối soát bằng Excel | Lệnh giải ngân tự động, trạng thái rõ ràng, hàng đợi xử lý lỗi |
| ST-07 | Hồ sơ được duyệt nhanh để nhận hoa hồng | Không biết hồ sơ đang ở đâu; khách hỏi liên tục | Theo dõi trạng thái hồ sơ mình phụ trách |
| ST-08 | Trả lời khách nhanh, đúng | Phải hỏi lại thẩm định viên | Xem trạng thái và lý do (ở mức được phép công bố) |
| ST-09 | Tích hợp ổn định, an toàn dữ liệu | Mỗi đối tác kết nối một kiểu; dữ liệu cá nhân lưu ở nhiều nơi | Đặc tả API rõ ràng, xử lý lỗi và retry thống nhất, phân quyền truy cập dữ liệu |
| ST-10 | Vay nhanh, ít giấy tờ, biết rõ chi phí | Phải gặp nhân viên, chụp gửi giấy tờ nhiều lần, chờ nhiều ngày | Nộp hồ sơ trên điện thoại, biết kết quả sớm, ký và nhận tiền không cần đến văn phòng |
| ST-11 | Gọi API đúng hợp đồng, kiểm soát chi phí mỗi lượt gọi | Không áp dụng (quan hệ mới) | Đặc tả tích hợp, quy tắc gọi lại khi lỗi, không gọi thừa |

Các nhu cầu trên là giả định, được dùng để định hướng câu hỏi phỏng vấn. Kết quả phỏng vấn giả lập nằm trong [Biên bản phỏng vấn](interview-notes.md).

## 4. Power–Interest Matrix

| Mức | Quan tâm cao | Quan tâm thấp |
| --- | --- | --- |
| **Ảnh hưởng cao** | **Quản lý chặt:** ST-01 Sponsor, ST-02 PO, ST-03 Rủi ro, ST-05 Pháp chế | **Giữ hài lòng:** ST-09 CNTT/ATTT, ST-11 Đối tác tích hợp, ST-12 NHNN (qua Pháp chế) |
| **Ảnh hưởng thấp** | **Cập nhật thường xuyên:** ST-04 Thẩm định, ST-06 Vận hành, ST-07 Sales, ST-10 Khách hàng (qua khảo sát và kiểm thử khả dụng) | **Theo dõi:** ST-08 Chăm sóc khách hàng |

Khách hàng có ảnh hưởng trực tiếp thấp đến quyết định dự án nhưng là người quyết định tỷ lệ bỏ ngang (BG-02), vì vậy cần đưa vào ở giai đoạn kiểm thử khả dụng wireframe.

## 5. RACI cho các quyết định chính

R: thực hiện, A: chịu trách nhiệm cuối cùng, C: tham vấn, I: thông báo.

| Quyết định / hoạt động | Sponsor | PO | Rủi ro | Pháp chế | Thẩm định | Vận hành | CNTT | BA |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Chốt phạm vi và KPI | A | R | C | C | I | I | C | R |
| Rule duyệt vay và ngưỡng điểm | I | C | A/R | C | C | I | I | R |
| Nội dung đồng ý và mẫu hợp đồng điện tử | I | C | I | A/R | I | I | C | C |
| Quyết định hồ sơ chuyển thẩm định thủ công | I | I | A | I | R | I | I | I |
| Thiết kế tích hợp với đối tác | I | A | I | C | I | C | R | R |
| Xử lý giải ngân lỗi | I | I | I | I | I | A/R | C | I |
| Ưu tiên backlog | C | A/R | C | C | I | I | C | R |

Đây là mô hình đề xuất; ai là người A cho rule duyệt vay khi Rủi ro và Kinh doanh bất đồng được theo dõi tại Q-10.

## 6. Kế hoạch tương tác

| Stakeholder | Hình thức | Tần suất trong dự án | Mục tiêu |
| --- | --- | --- | --- |
| ST-01 Sponsor | Phỏng vấn, demo cuối sprint | Đầu dự án, cuối mỗi sprint | Chốt mục tiêu, KPI, ngân sách đánh đổi |
| ST-02 PO | Làm việc trực tiếp | Hằng tuần | Ưu tiên backlog, làm rõ AC |
| ST-03 Rủi ro | Phỏng vấn chuyên sâu, workshop decision table | 2–3 buổi | Rule, ngưỡng điểm, thẩm quyền |
| ST-04 Thẩm định | Quan sát công việc (job shadowing), phỏng vấn | 1 buổi quan sát, 1 buổi phỏng vấn | Bước xác minh thủ công, lý do chuyển thẩm định |
| ST-05 Pháp chế | Phỏng vấn, rà soát tài liệu | 2 buổi và rà soát các tài liệu liên quan | Xác nhận REG-xx và ràng buộc C-xx |
| ST-06 Vận hành | Phỏng vấn, phân tích tài liệu đối soát | 1 buổi | Luồng giải ngân và xử lý lỗi |
| ST-07 Sales | Nhóm thảo luận (focus group) | 1 buổi | Điểm khách hàng bỏ ngang |
| ST-09 CNTT | Workshop kỹ thuật | 2 buổi | Hiện trạng hệ thống, ràng buộc tích hợp |
| ST-10 Khách hàng | Khảo sát, kiểm thử khả dụng | Khảo sát 1 lần, kiểm thử ở giai đoạn wireframe | Lý do bỏ ngang, kỳ vọng thời gian |
| ST-11 Đối tác | Rà soát tài liệu API | Khi viết API spec | Định dạng, mã lỗi, SLA, phí |
