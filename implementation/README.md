# LendFlow – Prototype

Prototype chạy được cho luồng MVP, dựng từ bộ tài liệu của dự án để kiểm chứng tài liệu. Điểm nào code không làm được vì spec thiếu hoặc mâu thuẫn được ghi ở [findings.md](findings.md).

Công nghệ: Next.js (TypeScript), PostgreSQL 16, Vitest.

## Chạy

Cần PostgreSQL 16 chạy ở máy (mặc định `postgres://localhost/lendflow`, đổi bằng biến `DATABASE_URL`).

```bash
cd implementation
npm install
npm run db:setup    # tạo lại database lendflow từ data-models/lendflow-schema.sql, db/prototype.sql và data-models/kpi-queries.sql
npm run db:history  # thêm 6 tháng dữ liệu giả cho dashboard KPI (không bắt buộc)
npm test          # chạy TC-01 đến TC-15 của decision table
npm run uat       # chạy 23 kịch bản UAT trên trình duyệt (cần dev server đang chạy; tạo lại database)
npm run dev       # mở http://localhost:3000
```

Trang chủ liệt kê 10 khách mẫu, mỗi người ứng với một ca kiểm thử. Ở bước định danh (SCR-03) chọn khách mẫu và kết quả quét trong khung "Giả lập". Mã OTP thử là 123456.

Web nội bộ ở `/noi-bo`: chọn một nhân viên mẫu để đăng nhập.

| Nhân viên | Vai trò | Thử gì |
| --- | --- | --- |
| Phạm Thu Hà | Thẩm định viên | Nhận hồ sơ, duyệt trong hạn mức, từ chối, chạy lại CIC cho hồ sơ RF-07 |
| Đỗ Quang Huy | Thẩm định viên | Mở hồ sơ Hà đang giữ (chỉ xem); phê duyệt thứ hai cho hồ sơ RF-01 |
| Võ Thanh Tùng | Vận hành giải ngân | Thử lại tạo khoản vay, gửi lệnh chi tới tài khoản mới, hủy khoản vay |
| Hoàng Thị Lan | Quản lý Rủi ro | Xem hàng đợi, hồ sơ và dashboard KPI, không thao tác |
| Ngô Thị Mai Anh, Trần Quốc Bảo | Kinh doanh, Sponsor | Xem dashboard KPI, lọc theo tháng và kênh |

Hồ sơ RF-01: nộp hai hồ sơ của hai khách khác nhau trên cùng một trình duyệt (cùng mã thiết bị). Khoản giải ngân lỗi: trên SCR-12 đặt công tắc "Cổng giải ngân" hoặc "Core banking" rồi cho một khách ký hợp đồng. Tài khoản mẫu của khách mở được ở mọi ngân hàng, nên Vận hành có thể nhập lại cùng số tài khoản ở ngân hàng khác.

## Hệ thống giả lập

Bảy hệ thống bên ngoài chạy ngay trong ứng dụng, dưới đường dẫn `/sandbox`, đúng đường dẫn và trường dữ liệu của API spec. LendFlow gọi chúng qua HTTP với thời gian chờ và số lần thử lại theo bảng D-07, nên lỗi và thử lại diễn ra như với hệ thống thật. Cổng giải ngân trả kết quả qua webhook có chữ ký HMAC.

Trang `/gia-lap` bật lỗi cho từng hệ thống (không phản hồi, hết thời gian chờ, lệnh chi lỗi tạm thời hoặc vĩnh viễn, webhook gửi trùng hoặc không gửi), tua thời gian để đề nghị hết hạn, và ghi cách tạo từng ngoại lệ EX-01 đến EX-08. Khoảng chờ giữa các lần thử lại được rút còn 1/10 (biến `RETRY_DELAY_SCALE`, đặt 1 để chạy như D-07); hồ sơ Chờ hệ thống được thử lại sau 15 giây thay vì 5 phút.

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
| Công tắc tạo lỗi | [src/lib/sandbox/switches.ts](src/lib/sandbox/switches.ts), [src/app/gia-lap/](src/app/gia-lap/) | BPMN To-Be EX-01 đến EX-08, integration-overview mục 5 |
| Thẩm định thủ công | [src/lib/lendflow/underwriting.ts](src/lib/lendflow/underwriting.ts) | US-12 đến US-15, BR-CR-06 đến BR-CR-09 |
| Xử lý giải ngân lỗi | [src/lib/lendflow/operations.ts](src/lib/lendflow/operations.ts) | US-23, D-08, D-11 |
| Màn hình SCR-01 đến SCR-09 | [src/app/khach-hang/](src/app/khach-hang/) | [Đặc tả màn hình](../ui-ux/screen-specifications.md) |
| Màn hình SCR-10 đến SCR-12 | [src/app/noi-bo/](src/app/noi-bo/) | Đặc tả màn hình mục 4 |
| Dashboard KPI | [src/app/noi-bo/dashboard/](src/app/noi-bo/dashboard/), [src/lib/lendflow/kpi.ts](src/lib/lendflow/kpi.ts), [scripts/seed-history.ts](scripts/seed-history.ts) | US-28, [kpi-queries.sql](../data-models/kpi-queries.sql), [kpi-dashboard.md](../data-models/kpi-dashboard.md) |
