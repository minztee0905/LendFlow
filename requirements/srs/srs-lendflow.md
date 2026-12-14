# ĐẶC TẢ YÊU CẦU PHẦN MỀM (SRS)

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Đã duyệt, gồm chỉ tiêu phi chức năng ở mục 5.

---

## 1. Giới thiệu

SRS này gom những yêu cầu chưa nằm ở tài liệu khác: vai trò và phân quyền, mô hình trạng thái, yêu cầu phi chức năng. Yêu cầu chức năng không viết lại ở đây; mỗi user story là một yêu cầu chức năng.

| Nội dung | Nguồn duy nhất |
| --- | --- |
| Quy trình | [To-Be](../../process-models/to-be-process.md) |
| Yêu cầu chức năng và AC | [Product Backlog](../user-stories/product-backlog.md) |
| Quy tắc nghiệp vụ, ngưỡng | [Business Rules Catalog](../business-rules/business-rules-catalog.md), [Decision Table](../business-rules/loan-decision-table.md) |
| Giao tiếp bên ngoài | [Tổng quan tích hợp](../integration/integration-overview.md), [API spec](../integration/api-spec.md) |
| Dữ liệu | [ERD](../../data-models/erd.md) |
| Màn hình | [Đặc tả màn hình](../../ui-ux/screen-specifications.md) |
| Ràng buộc pháp lý | C-01 đến C-09 trong [Bối cảnh pháp lý](../../discovery/regulatory-context.md) |

## 2. Vai trò và phân quyền

| Vai trò | Kênh | Mô tả |
| --- | --- | --- |
| Khách hàng | Ứng dụng di động | Người vay, chỉ thấy hồ sơ của mình |
| Thẩm định viên | Web nội bộ | Xử lý hồ sơ chuyển thẩm định |
| Vận hành giải ngân | Web nội bộ | Xử lý khoản tạo trên core lỗi và giải ngân lỗi |
| Quản lý Rủi ro | Web nội bộ | Sở hữu và phê duyệt bộ rule |
| Kinh doanh | Web nội bộ | Đề xuất thay đổi rule; xem dashboard |
| Pháp chế và Tuân thủ | Web nội bộ | Xem nhật ký kiểm toán |
| Nhân viên bán hàng | Web nội bộ | Theo dõi hồ sơ mình giới thiệu |
| Sponsor | Web nội bộ | Xem dashboard |
| Quản trị hệ thống | Web nội bộ | Quản lý tài khoản nhân viên, cấu hình kỹ thuật; không thao tác trên hồ sơ |

Ma trận phân quyền. X: được; Đ: chỉ đọc; trống: không được.

| Chức năng | Khách hàng | Thẩm định viên | Vận hành | Rủi ro | Kinh doanh | Pháp chế | Bán hàng | Sponsor |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nộp hồ sơ, ký hợp đồng của mình | X | | | | | | | |
| Xem hàng đợi và hồ sơ chuyển thẩm định | | X | | Đ | | | | |
| Duyệt, từ chối hồ sơ chuyển thẩm định | | X | | | | | | |
| Xem, xử lý danh sách giải ngân lỗi | | | X | | | | | |
| Đề xuất thay đổi bộ rule | | | | X | X | | | |
| Phê duyệt bộ rule | | | | X | | | | |
| Xem nhật ký kiểm toán đầy đủ | | | | Đ | | Đ | | |
| Xem trạng thái hồ sơ mình giới thiệu | | | | | | | Đ | |
| Xem dashboard KPI | | | | Đ | Đ | | | Đ |

Không ai xem được kết quả CIC, điểm hay mã rule ngoài Thẩm định viên, Rủi ro và Pháp chế (BR-GEN-03).

## 3. Mô hình trạng thái hồ sơ

```mermaid
stateDiagram-v2
  state "Nháp" as Nhap
  state "Không định danh được" as KhongDinhDanh
  state "Đang kiểm tra" as DangKiemTra
  state "Chờ hệ thống" as ChoHeThong
  state "Chờ đồng ý tra CIC" as ChoDongYCIC
  state "Đang xét" as DangXet
  state "Chuyển thẩm định" as ChuyenThamDinh
  state "Chờ phê duyệt thứ hai" as ChoPheDuyet2
  state "Từ chối" as TuChoi
  state "Có đề nghị" as CoDeNghi
  state "Đề nghị hết hạn" as HetHan
  state "Đã ký" as DaKy
  state "Đang giải ngân" as DangGiaiNgan
  state "Lỗi giải ngân" as LoiGiaiNgan
  state "Đã giải ngân" as DaGiaiNgan
  state "Đã hủy" as DaHuy
  state "Bỏ ngang" as BoNgang
  [*] --> Nhap: T-01
  Nhap --> KhongDinhDanh: eKYC không đạt lần 3
  Nhap --> DangKiemTra: eKYC đạt
  Nhap --> BoNgang: 30 ngày không thao tác (A-33)
  Nhap --> BoNgang: eKYC đạt nhưng khách có hồ sơ khác (A-39)
  DangKiemTra --> ChoHeThong: Core banking không phản hồi (D-09)
  ChoHeThong --> DangKiemTra: Thử lại thành công
  DangKiemTra --> TuChoi: Có mã KO
  DangKiemTra --> ChoDongYCIC: Không có mã KO
  ChoDongYCIC --> DangXet: Khách đồng ý
  ChoDongYCIC --> BoNgang: 30 ngày không thao tác (A-33)
  DangXet --> TuChoi: RJ
  DangXet --> ChuyenThamDinh: RF
  DangXet --> CoDeNghi: AP-01
  ChuyenThamDinh --> TuChoi: Thẩm định viên từ chối
  ChuyenThamDinh --> ChoPheDuyet2: Duyệt hồ sơ RF-01
  ChuyenThamDinh --> CoDeNghi: Thẩm định viên duyệt
  ChoPheDuyet2 --> CoDeNghi: Người thứ hai duyệt
  ChoPheDuyet2 --> TuChoi: Người thứ hai từ chối
  CoDeNghi --> HetHan: Quá 7 ngày
  CoDeNghi --> DaKy: Ký OTP
  DaKy --> DangGiaiNgan: Tạo khoản vay trên core
  DaKy --> LoiGiaiNgan: Tạo khoản vay lỗi (EX-07)
  DangGiaiNgan --> DaGiaiNgan: Lệnh chi thành công
  DangGiaiNgan --> LoiGiaiNgan: Hết lượt gửi lại hoặc lỗi vĩnh viễn
  LoiGiaiNgan --> DangGiaiNgan: Vận hành gửi lại
  LoiGiaiNgan --> DaHuy: Vận hành hủy
  KhongDinhDanh --> [*]
  TuChoi --> [*]
  HetHan --> [*]
  DaGiaiNgan --> [*]
  DaHuy --> [*]
  BoNgang --> [*]
```

| Trạng thái | Mã | Khách hàng thấy | Kết thúc |
| --- | --- | --- | --- |
| Nháp | `DRAFT` | Đang nộp hồ sơ | |
| Không định danh được | `EKYC_FAILED` | Không định danh được | Có |
| Đang kiểm tra | `SCREENING` | Đang xét duyệt | |
| Chờ hệ thống | `ON_HOLD` | Đang xét duyệt | |
| Chờ đồng ý tra CIC | `AWAITING_CIC_CONSENT` | Cần bạn đồng ý | |
| Đang xét | `UNDER_DECISION` | Đang xét duyệt | |
| Chuyển thẩm định | `REFERRED` | Đang xét duyệt | |
| Chờ phê duyệt thứ hai | `PENDING_SECOND_APPROVAL` | Đang xét duyệt | |
| Từ chối | `REJECTED` | Chưa thể cấp khoản vay | Có |
| Có đề nghị | `OFFERED` | Đã duyệt, chờ ký | |
| Đề nghị hết hạn | `EXPIRED` | Đề nghị hết hạn | Có |
| Đã ký | `SIGNED` | Đang giải ngân | |
| Đang giải ngân | `DISBURSING` | Đang giải ngân | |
| Lỗi giải ngân | `DISBURSEMENT_EXCEPTION` | Đang giải ngân | |
| Đã giải ngân | `DISBURSED` | Đã nhận tiền | Có |
| Đã hủy | `CANCELLED` | Đã hủy giải ngân | Có |
| Bỏ ngang | `ABANDONED` | Hồ sơ đã đóng | Có |

- Trạng thái nội bộ chi tiết hơn trạng thái khách thấy, để khách không biết hồ sơ đang được người xét hay máy xét.
- **Thời điểm nộp đủ** của KPI-01 là lúc hồ sơ vào `SCREENING`. KPI-02 tính từ lúc khách đồng ý tra CIC, tức lúc hồ sơ vào `UNDER_DECISION` (A-49).
- Mọi chuyển trạng thái ghi một dòng nhật ký (BR-GEN-02). Chỉ chuyển theo các mũi tên trên; chuyển khác bị từ chối.

## 4. Yêu cầu chức năng

28 user story trong [Product Backlog](../user-stories/product-backlog.md) là yêu cầu chức năng, mã US-01 đến US-28, kiểm chứng bằng 110 AC.

## 5. Yêu cầu phi chức năng

| Mã | Nhóm | Yêu cầu | Đo bằng | Nguồn |
| --- | --- | --- | --- | --- |
| NFR-01 | Hiệu năng | 95% hồ sơ không bị lỗi tích hợp có quyết định tự động trong 5 phút kể từ khi khách đồng ý tra CIC | Nhật ký trạng thái | KPI-02 |
| NFR-02 | Hiệu năng | 95% thao tác trên ứng dụng và web nội bộ phản hồi trong 2 giây, không tính thời gian chờ hệ thống ngoài | Giám sát ứng dụng | – |
| NFR-03 | Tải | Chịu được gấp 3 khối lượng hiện tại (27.000 hồ sơ mỗi tháng) và 30 hồ sơ nộp trong cùng một phút | Kiểm thử tải | A-01 |
| NFR-04 | Sẵn sàng | Luồng khách hàng và giải ngân sẵn sàng 99,5% mỗi tháng, 24/7; bảo trì có kế hoạch trong khung 0:00–5:00 và báo trước | Giám sát | D-12 |
| NFR-05 | Khôi phục | Mất tối đa 15 phút dữ liệu (RPO); khôi phục dịch vụ trong 4 giờ (RTO) | Diễn tập khôi phục hằng năm | – |
| NFR-06 | Bảo mật | Hệ thống đạt an toàn thông tin cấp độ 3 | Đánh giá của ATTT | C-08 |
| NFR-07 | Bảo mật | Mã hóa khi truyền (TLS 1.2 trở lên) và khi lưu với số CCCD, số tài khoản, dữ liệu sinh trắc học; nhân viên đăng nhập có xác thực hai lớp | Rà soát cấu hình | C-08 |
| NFR-08 | Quyền riêng tư | Mỗi hệ thống ngoài chỉ nhận trường cần thiết; nhật ký và màn hình che số CCCD, số tài khoản; không ghi ảnh, sinh trắc học, OTP vào nhật ký | Rà soát mã và nhật ký | C-02, D-06 |
| NFR-09 | Lưu vết | Nhật ký kiểm toán chỉ ghi thêm, không sửa, không xóa; thời gian đồng bộ với nguồn thời gian chuẩn | Kiểm thử | C-09, KPI-09 |
| NFR-10 | Lưu trữ | Thời hạn lưu hồ sơ, sinh trắc học, hợp đồng theo quyết định của Pháp chế | – | Q-06 |
| NFR-11 | Truy vết kỹ thuật | Mỗi yêu cầu mang một `X-Request-Id` xuyên suốt ứng dụng, LendFlow và hệ thống ngoài | Kiểm thử | Tổng quan tích hợp |
| NFR-12 | Giám sát | Cảnh báo CNTT khi một tích hợp lỗi quá 5% số lời gọi trong 15 phút, hoặc khi tỷ lệ hồ sơ RF-07 trong ngày vượt 5% | Giám sát | D-03 |
| NFR-13 | Khả dụng | Khách được tự động duyệt đi hết từ bắt đầu đến ký trong 15 phút; giao diện tiếng Việt, chạy trên hai phiên bản Android và iOS gần nhất | Kiểm thử khả dụng | KPI-03 |
| NFR-14 | Cấu hình | Thay đổi ngưỡng trong decision table không cần phát hành lại phần mềm | Kiểm thử US-26 | F-16 |

## 6. Truy vết

| Ràng buộc | Story | NFR |
| --- | --- | --- |
| C-01 Định danh, sinh trắc học | US-04, US-05 | |
| C-02 Đồng ý | US-03, US-08 | NFR-08 |
| C-03 Khả năng tài chính | US-06, US-11 | |
| C-04 Giới hạn 100 triệu | US-06, US-13, US-21 | |
| C-05 Hợp đồng điện tử | US-19 | |
| C-06 Thông tin trước khi ký | US-16, US-19 | |
| C-07 Tài khoản chính chủ | US-18, US-23 | |
| C-08 Lưu trữ, an toàn thông tin | US-04, US-25 | NFR-06, NFR-07, NFR-10 |
| C-09 Truy được quyết định | US-11, US-13, US-25, US-26 | NFR-09 |

RTM đầy đủ từ mục tiêu đến ca UAT làm ở giai đoạn 9.
