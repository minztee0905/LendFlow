# SEQUENCE DIAGRAM

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

Sơ đồ dùng endpoint trong [API spec](api-spec.md) và chính sách thử lại trong [Tổng quan tích hợp](integration-overview.md). Header xác thực và `X-Request-Id` được lược bỏ cho gọn. Bản vẽ gốc là [lendflow-sequence.drawio](lendflow-sequence.drawio), mỗi sơ đồ một trang. Mũi tên liền đầu đặc là gọi đồng bộ, nét đứt là phản hồi, liền đầu rỗng là webhook.

| Mã | Tình huống | Bước, ngoại lệ |
| --- | --- | --- |
| SD-01 | Luồng chính: tự động duyệt đến giải ngân | T-01 đến T-18 |
| SD-02 | eKYC không đạt, khách thử lại | EX-01, D-01 |
| SD-03 | CIC không phản hồi, chuyển thẩm định | EX-03, D-03 |
| SD-04 | Tạo khoản vay trên core lỗi | EX-07, Q-17 |
| SD-05 | Giải ngân lỗi và thử lại | EX-08, D-08, D-11 |

## SD-01 Luồng chính

![SD-01](sd-01-luong-chinh.png)

## SD-02 eKYC không đạt

![SD-02](sd-02-ekyc-khong-dat.png)

## SD-03 CIC không phản hồi

![SD-03](sd-03-cic-khong-phan-hoi.png)

## SD-04 Tạo khoản vay trên core lỗi

![SD-04](sd-04-core-loi.png)

## SD-05 Giải ngân lỗi

![SD-05](sd-05-giai-ngan-loi.png)
