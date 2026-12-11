# LendFlow – Prototype

Prototype chạy được cho luồng MVP, dựng từ bộ tài liệu của dự án để kiểm chứng tài liệu. Điểm nào code không làm được vì spec thiếu hoặc mâu thuẫn được ghi ở [findings.md](findings.md).

Công nghệ: Next.js (TypeScript), PostgreSQL 16, Vitest.

## Chạy

```bash
cd implementation
npm install
npm test        # chạy TC-01 đến TC-15 của decision table
npm run dev     # mở http://localhost:3000
```

## Đối chiếu với tài liệu

| Thành phần | Mã nguồn | Tài liệu gốc |
| --- | --- | --- |
| Engine quyết định D1–D5 | [src/lib/decision/engine.ts](src/lib/decision/engine.ts) | [Decision Table](../requirements/business-rules/loan-decision-table.md) |
| Ngưỡng bộ rule RS-1.0 | [src/lib/decision/ruleset.ts](src/lib/decision/ruleset.ts) | Decision Table mục 4–8 |
| Ca kiểm thử | [src/lib/decision/engine.test.ts](src/lib/decision/engine.test.ts) | Decision Table mục 12 |
