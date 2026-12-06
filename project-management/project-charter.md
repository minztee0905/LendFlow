# PROJECT CHARTER

**Dự án:** LendFlow – Hệ thống khởi tạo khoản vay số (Digital Loan Origination System)

**Doanh nghiệp:** Công ty Tài chính Lumen (Lumen Finance, giả định)

**Loại dự án:** Phân tích nghiệp vụ và thiết kế giải pháp

---

## 1. Bối cảnh doanh nghiệp

Lumen Finance là một công ty tài chính tiêu dùng giả định, khoảng 600 nhân viên, hoạt động theo Luật Các tổ chức tín dụng 2024 dưới hình thức công ty tài chính chuyên ngành tín dụng tiêu dùng. Sản phẩm chủ lực là **vay tiền mặt tín chấp** cho người đi làm có thu nhập ổn định.

Hồ sơ vay hiện được tiếp nhận qua nhân viên bán hàng (tại điểm giới thiệu dịch vụ hoặc telesales) bằng mẫu giấy và ảnh chụp giấy tờ gửi qua Zalo. Nhân viên nhập lại vào hệ thống quản lý hồ sơ nội bộ. Bộ phận thẩm định gọi điện xác minh, tra CIC thủ công, đề xuất duyệt; hợp đồng được in và ký trực tiếp; bộ phận vận hành giải ngân bằng lệnh chuyển khoản lập tay.

Mỗi tháng Lumen nhận khoảng 9.000 hồ sơ vay tiền mặt (giả định A-01).

## 2. Vấn đề nghiệp vụ

| Mã | Vấn đề | Biểu hiện (giả định, xem [KPI và phạm vi](../discovery/business-goals-kpis-and-scope.md)) |
| --- | --- | --- |
| BP-01 | Thời gian từ nộp hồ sơ đến giải ngân dài | Trung vị 3,5 ngày làm việc; khách hàng chuyển sang đối thủ duyệt trong ngày |
| BP-02 | Tỷ lệ bỏ ngang cao | Khoảng 38% hồ sơ dừng trước khi có quyết định, chủ yếu ở bước bổ sung giấy tờ và chờ ký hợp đồng |
| BP-03 | Quyết định tín dụng thiếu nhất quán | Mỗi chuyên viên áp dụng chính sách theo cách hiểu riêng; không có điểm tín dụng tự động |
| BP-04 | Rủi ro gian lận định danh | Giấy tờ được chụp lại và gửi qua kênh chat, không đối chiếu sinh trắc học với CCCD gắn chip |
| BP-05 | Khó chứng minh tuân thủ | Bằng chứng đồng ý tra CIC, đồng ý xử lý dữ liệu cá nhân, phiên bản hợp đồng nằm rải rác ở giấy tờ và tin nhắn |
| BP-06 | Không đo được phễu chuyển đổi | Không biết hồ sơ rơi ở bước nào, mất bao lâu ở từng bước |

## 3. Mục tiêu nghiệp vụ

| Mã | Mục tiêu |
| --- | --- |
| BG-01 | Rút ngắn thời gian từ nộp hồ sơ đến giải ngân |
| BG-02 | Giảm tỷ lệ bỏ ngang trong phễu khởi tạo khoản vay |
| BG-03 | Chuẩn hóa và tự động hóa quyết định tín dụng mà không làm tăng rủi ro nợ xấu |
| BG-04 | Bảo đảm mọi khoản giải ngân đều đủ điều kiện tuân thủ và có bằng chứng lưu trữ |
| BG-05 | Có dữ liệu để theo dõi phễu, tỷ lệ duyệt và thời gian xử lý theo thời gian thực |

Chỉ số đo và mục tiêu cụ thể: [Business Goals, KPI và phạm vi](../discovery/business-goals-kpis-and-scope.md).

## 4. Phạm vi

**Trong phạm vi:** một luồng chính cho sản phẩm vay tiền mặt tín chấp qua kênh số (ứng dụng di động và web), có nhân viên bán hàng hỗ trợ khi cần:

1. Nộp hồ sơ vay trực tuyến.
2. eKYC: đối chiếu CCCD gắn chip và sinh trắc học khuôn mặt.
3. Tra cứu CIC và chấm điểm tín dụng.
4. Ra quyết định: tự động duyệt, tự động từ chối, hoặc chuyển thẩm định thủ công.
5. Ký hợp đồng tín dụng điện tử.
6. Giải ngân vào tài khoản ngân hàng chính chủ.

Kèm theo: bảng điều khiển KPI cho quản lý và nhật ký kiểm toán cho các bước bắt buộc.

**Ngoài phạm vi:** thu hồi nợ, nghiệp vụ sau giải ngân (trả nợ, tất toán, cơ cấu nợ), kế toán, sản phẩm vay trả góp mua hàng và thẻ tín dụng, xây dựng mô hình chấm điểm (chỉ dùng điểm như một đầu vào).

## 5. Các bên liên quan chính

| Bên liên quan | Vai trò |
| --- | --- |
| Giám đốc Khối Bán lẻ (Sponsor) | Phê duyệt phạm vi, ngân sách, chịu trách nhiệm kết quả kinh doanh |
| Product Owner – Digital Lending | Sở hữu backlog, ưu tiên tính năng |
| Quản lý Rủi ro tín dụng | Sở hữu chính sách tín dụng, rule duyệt vay và ngưỡng điểm |
| Thẩm định viên (Underwriter) | Xử lý hồ sơ chuyển thẩm định thủ công |
| Pháp chế và Tuân thủ | Xác nhận yêu cầu pháp lý, mẫu hợp đồng, nội dung đồng ý |
| Vận hành giải ngân | Đối soát và xử lý giải ngân lỗi |
| CNTT, An toàn thông tin | Tích hợp hệ thống, bảo mật dữ liệu |
| Khách hàng vay | Người dùng cuối của luồng số |

Phân tích chi tiết: [Stakeholder Analysis](../discovery/stakeholder-analysis.md).

## 6. Sản phẩm bàn giao

| Giai đoạn | Sản phẩm | Mức |
| --- | --- | --- |
| Khởi tạo, khảo sát | Charter, Stakeholder Analysis, Bối cảnh pháp lý, Kế hoạch thu thập yêu cầu, Biên bản phỏng vấn, KPI và phạm vi, Nhật ký câu hỏi mở | Đầy đủ |
| Quy trình | BPMN As-Is và To-Be, Pain point analysis có định lượng | Đầy đủ |
| Quy tắc | Decision table duyệt vay, danh mục business rule | Đầy đủ |
| Tích hợp | API spec và sequence diagram cho eKYC, CIC, core banking, cổng giải ngân | Đầy đủ |
| Agile | Product backlog: epic, user story, AC Given/When/Then, kế hoạch sprint | Đầy đủ |
| Hệ thống | SRS, ERD, wireframe | Rút gọn |
| Dữ liệu | Bộ dữ liệu giả, câu SQL, dashboard KPI | Đầy đủ |
| Kiểm chứng | RTM, kịch bản UAT, case study | Rút gọn |

## 7. Giả định và ràng buộc

**Giả định**

- Lumen Finance, stakeholder và mọi con số là giả định để xây dựng bài toán. Danh sách giả định có mã nằm trong [Nhật ký câu hỏi mở](../discovery/open-questions-log.md).
- Mô hình chấm điểm tín dụng đã có sẵn và do Quản lý Rủi ro sở hữu; LendFlow chỉ gọi và sử dụng kết quả.
- Các đối tác eKYC, CIC, core banking và cổng giải ngân đều có API; hành vi chi tiết sẽ được giả định khi viết API spec.

**Ràng buộc**

- Dự án do một người thực hiện; tích hợp chỉ được đặc tả, không kết nối hệ thống thật.
- Luồng phải tuân thủ khung pháp lý về cho vay, eKYC, thông tin tín dụng, giao dịch điện tử và bảo vệ dữ liệu cá nhân. Tóm tắt và nguồn: [Bối cảnh pháp lý](../discovery/regulatory-context.md).
- Hạn mức sản phẩm được đặt ở 10–100 triệu đồng để nằm trong giới hạn 100 triệu đồng dư nợ mỗi khách hàng của công ty tài chính theo Thông tư 43/2016 (C-04, Q-01).
