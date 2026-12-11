# LendFlow – Prototype

Prototype chạy được cho luồng MVP, dựng từ bộ tài liệu của dự án để kiểm chứng tài liệu. Điểm nào code không làm được vì spec thiếu hoặc mâu thuẫn được ghi ở [findings.md](findings.md).

Công nghệ: Next.js (TypeScript), PostgreSQL 16, Vitest.

## Chạy

Cần PostgreSQL 16 chạy ở máy (mặc định `postgres://localhost/lendflow`, đổi bằng biến `DATABASE_URL`).

```bash
cd implementation
npm install
npm run db:setup  # tạo lại database lendflow từ data-models/lendflow-schema.sql và db/prototype.sql
npm test          # chạy TC-01 đến TC-15 của decision table
npm run dev       # mở http://localhost:3000
```

Trang chủ liệt kê 10 khách mẫu, mỗi người ứng với một ca kiểm thử. Ở bước định danh (SCR-03) chọn khách mẫu và kết quả quét trong khung "Giả lập". Mã OTP thử là 123456.

## Hệ thống giả lập

Bảy hệ thống bên ngoài chạy ngay trong ứng dụng, dưới đường dẫn `/sandbox`, đúng đường dẫn và trường dữ liệu của API spec. LendFlow gọi chúng qua HTTP với thời gian chờ và số lần thử lại theo bảng D-07, nên lỗi và thử lại diễn ra như với hệ thống thật. Cổng giải ngân trả kết quả qua webhook có chữ ký HMAC.

## Đối chiếu với tài liệu

| Thành phần | Mã nguồn | Tài liệu gốc |
| --- | --- | --- |
| Engine quyết định D1–D5 | [src/lib/decision/engine.ts](src/lib/decision/engine.ts) | [Decision Table](../requirements/business-rules/loan-decision-table.md) |
| Ngưỡng bộ rule RS-1.0 | [src/lib/decision/ruleset.ts](src/lib/decision/ruleset.ts) | Decision Table mục 4–8 |
| Ca kiểm thử | [src/lib/decision/engine.test.ts](src/lib/decision/engine.test.ts) | Decision Table mục 12 |
| Database | [db/prototype.sql](db/prototype.sql), [scripts/db-setup.mjs](scripts/db-setup.mjs) | [ERD](../data-models/erd.md), [lendflow-schema.sql](../data-models/lendflow-schema.sql) |
| Mô hình trạng thái | [src/lib/lendflow/status.ts](src/lib/lendflow/status.ts) | [SRS](../requirements/srs/srs-lendflow.md) mục 3 |
| Thao tác của khách | [src/lib/lendflow/applications.ts](src/lib/lendflow/applications.ts) | US-01 đến US-24, Business Rules |
| Bước hệ thống tự chạy | [src/lib/lendflow/pipeline.ts](src/lib/lendflow/pipeline.ts) | BPMN To-Be T-05, T-09, T-15 đến T-17 |
| Gọi tích hợp | [src/lib/integrations/](src/lib/integrations/) | [API spec](../requirements/integration/api-spec.md), integration-overview mục 5 |
| Hệ thống giả lập | [src/app/sandbox/](src/app/sandbox/), [src/lib/sandbox/](src/lib/sandbox/) | API spec |
| Màn hình SCR-01 đến SCR-09 | [src/app/khach-hang/](src/app/khach-hang/) | [Đặc tả màn hình](../ui-ux/screen-specifications.md) |
