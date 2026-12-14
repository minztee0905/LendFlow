# LendFlow – Digital Loan Origination System

Dự án phân tích nghiệp vụ cá nhân: số hóa luồng khởi tạo khoản vay tiêu dùng cho Lumen Finance, một công ty tài chính giả định. Luồng trong phạm vi: nộp hồ sơ → eKYC → tra cứu CIC và chấm điểm → duyệt hoặc từ chối → ký hợp đồng điện tử → giải ngân.

## Bài toán

Lumen duyệt vay thủ công: trung vị 3,5 ngày từ nộp hồ sơ đến giải ngân, 38% hồ sơ bỏ ngang trước khi có quyết định, quyết định phụ thuộc từng thẩm định viên và khó chứng minh tuân thủ khi bị thanh tra (số liệu giả định).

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
| Dữ liệu và KPI | [Dashboard KPI và phân tích](data-models/kpi-dashboard.md) · [SQL tính KPI](data-models/kpi-queries.sql) |
| Prototype | [Prototype chạy được](implementation/README.md): luồng khách hàng SCR-01..09, màn hình thẩm định và vận hành SCR-10..12, trang giả lập lỗi tích hợp · [Phát hiện khi dựng prototype](implementation/findings.md) |
