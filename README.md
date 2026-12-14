# LendFlow – Digital Loan Origination System

Dự án phân tích nghiệp vụ cá nhân: số hóa luồng khởi tạo khoản vay tiêu dùng cho Lumen Finance, một công ty tài chính giả định. Luồng trong phạm vi: nộp hồ sơ → eKYC → tra cứu CIC và chấm điểm → duyệt hoặc từ chối → ký hợp đồng điện tử → giải ngân.

**Đọc nhanh:** [Case study](case-study.md) tóm tắt bài toán, cách làm, quyết định chính và bài học trong một trang.

## Bài toán

Lumen duyệt vay thủ công. Trung vị từ lúc nộp hồ sơ đến lúc giải ngân là 3,5 ngày, và 38% hồ sơ bỏ ngang trước khi có quyết định. Quyết định phụ thuộc từng thẩm định viên, nên khó chứng minh tuân thủ khi bị thanh tra. Các số liệu này là giả định.

## Kết quả

- Decision table chia hồ sơ thành ba nhánh: tự động duyệt, tự động từ chối, và chuyển thẩm định viên.
- API spec cho các tích hợp eKYC, CIC, core banking và cổng giải ngân.
- Backlog 28 user story với 110 AC.
- Prototype chạy được, dựng thẳng từ spec. Khi dựng, prototype tìm ra 10 chỗ tài liệu còn thiếu, và cả 10 đã được sửa vào tài liệu.
- Dashboard KPI chạy trên 56.200 hồ sơ giả: TAT giảm từ 3,5 xuống 0,19 ngày làm việc, 59% quyết định được tự động hóa, FPD30 không tăng.
- 23 kịch bản UAT, chạy thử đạt 23/23.

![Dashboard KPI](data-models/kpi-dashboard.png)

## Tài liệu

| Giai đoạn | Tài liệu |
| --- | --- |
| Khởi tạo | [Project Charter](project-management/project-charter.md) |
| Khảo sát | [Stakeholder Analysis](discovery/stakeholder-analysis.md) · [Bối cảnh pháp lý](discovery/regulatory-context.md) · [Kế hoạch thu thập yêu cầu](discovery/requirement-elicitation.md) · [Biên bản phỏng vấn](discovery/interview-notes.md) · [Mục tiêu, KPI, phạm vi](discovery/business-goals-kpis-and-scope.md) · [Câu hỏi mở và giả định](discovery/open-questions-log.md) |
| Quy trình | [As-Is và pain point](process-models/as-is-and-pain-point-analysis.md) · [To-Be](process-models/to-be-process.md) · [BPMN As-Is](process-models/as-is/) · [BPMN To-Be](process-models/to-be/) |
| Quy tắc nghiệp vụ | [Decision Table duyệt vay](requirements/business-rules/loan-decision-table.md) · [Business Rules Catalog](requirements/business-rules/business-rules-catalog.md) · [DMN](requirements/business-rules/loan-decision.dmn) |
| Tích hợp | [Tổng quan tích hợp](requirements/integration/integration-overview.md) · [API spec](requirements/integration/api-spec.md) · [Sequence diagram](requirements/integration/sequence-diagrams.md) · [OpenAPI](requirements/integration/lendflow-integrations.openapi.yaml) |
| Backlog | [Product Backlog](requirements/user-stories/product-backlog.md) |
| Đặc tả và dữ liệu | [SRS](requirements/srs/srs-lendflow.md) · [ERD](data-models/erd.md) · [Schema SQL](data-models/lendflow-schema.sql) · [Đặc tả màn hình và UI](ui-ux/screen-specifications.md) |
| Prototype | [Prototype chạy được](implementation/README.md): luồng khách hàng SCR-01..09, màn hình thẩm định và vận hành SCR-10..12, trang giả lập lỗi tích hợp · [Phát hiện khi dựng prototype](implementation/findings.md) |
| Dữ liệu và KPI | [Dashboard KPI và phân tích](data-models/kpi-dashboard.md) · [SQL tính KPI](data-models/kpi-queries.sql) |
| Kiểm chứng | [Ma trận truy vết (RTM)](traceability/requirements-traceability-matrix.md) · [Kế hoạch và kịch bản UAT](validation/uat-plan.md) |
| Tổng kết | [Case study](case-study.md) |

## Chạy prototype

Cần Node.js và PostgreSQL 16.

```bash
cd implementation
npm install
npm run db:setup     # tạo database
npm run db:history   # thêm 6 tháng dữ liệu giả cho dashboard
npm run dev          # mở http://localhost:3000
```

Trang chủ có khách mẫu cho từng ca kiểm thử. Web nội bộ ở `/noi-bo` và trang giả lập lỗi ở `/gia-lap`. Chi tiết ở [README của prototype](implementation/README.md).

Công ty, stakeholder và dữ liệu trong dự án đều là giả định. Điểm nào chưa chắc được ghi thành giả định có mã trong [nhật ký câu hỏi mở](discovery/open-questions-log.md).
