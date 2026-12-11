# DECISION TABLE DUYỆT VAY

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Chủ sở hữu rule:** Quản lý Rủi ro tín dụng (ST-03)

**Trạng thái:** Đã chốt ngưỡng cho thiết kế. Các ngưỡng vẫn là giả định (A-23 đến A-31) vì stakeholder là giả lập.

---

## 1. Mục đích và phạm vi

Tài liệu đặc tả logic quyết định cho ba bước To-Be: T-05 (kiểm tra loại trừ), T-09 (phân luồng ba nhánh) và T-11 (tính hạn mức, lãi suất). Đây là nguồn duy nhất của các ngưỡng; [Business Rules Catalog](business-rules-catalog.md) chỉ tham chiếu mã bảng và mã dòng, không chép lại số.

Bản máy đọc được: [loan-decision.dmn](loan-decision.dmn), mở bằng Camunda Modeler.

Tài liệu trả lời Q-08, Q-09, Q-10, Q-13, Q-14 bằng giả định (xem [nhật ký câu hỏi mở](../../discovery/open-questions-log.md)).

## 2. Mô hình quyết định

```mermaid
flowchart BT
  I1([Hồ sơ: tuổi, thu nhập, số tiền, kỳ hạn])
  I2([Dữ liệu Lumen: dư nợ, kỳ trả, quá hạn, lần từ chối gần nhất])
  I3([Cờ trùng lặp SĐT, thiết bị])
  I4([Kết quả CIC])
  I5([Điểm tín dụng])
  D1[D1 Kiểm tra loại trừ]
  D2[D2 Phân loại CIC]
  D3[D3 Nhóm điểm]
  D4[D4 Hạn mức và lãi suất]
  D5[D5 Quyết định cuối]
  I1 --> D1
  I2 --> D1
  I4 --> D2
  I5 --> D3
  I1 --> D4
  I2 --> D4
  I4 --> D4
  D3 --> D4
  D2 --> D5
  D3 --> D5
  D4 --> D5
  I3 --> D5
```

D1 chạy ở T-05, trước khi khách đồng ý tra CIC, nên chỉ dùng dữ liệu khách khai và dữ liệu nội bộ Lumen. Điều kiện "không có nợ nhóm 3 trở lên" của A-10 cần CIC nên được chuyển sang D2. Hồ sơ không qua D1 thì không xin đồng ý, không tra CIC và không chấm điểm, tránh tốn phí tra cứu.

## 3. Dữ liệu đầu vào

| Đầu vào | Nguồn | Có ở bước |
| --- | --- | --- |
| Ngày sinh | Chip CCCD qua eKYC | T-04 |
| Thu nhập hằng tháng | Khách tự khai (A-26) | T-01 |
| Số tiền, kỳ hạn đề nghị | Khách nhập, trong khoảng 10–100 triệu, 6–36 tháng (A-12) | T-01 |
| Dư nợ, kỳ trả hằng tháng, số ngày quá hạn tại Lumen | Core banking | T-05 |
| Ngày bị từ chối gần nhất | LendFlow | T-05 |
| Cờ trùng lặp | LendFlow: SĐT hoặc thiết bị đã gắn với hồ sơ của số CCCD khác | T-05 |
| Nhóm nợ, số tổ chức tín dụng đang có dư nợ, tổng dư nợ, lịch sử 36 tháng | CIC | T-07 |
| Điểm tín dụng (thang 300–850) | Dịch vụ chấm điểm (A-13) | T-08 |

Số tiền tính bằng triệu đồng.

## 4. D1 Kiểm tra loại trừ

**Hit policy:** COLLECT. Ghi lại mọi dòng khớp (REQ-02); có ít nhất một dòng khớp thì tự động từ chối.

| Mã | Điều kiện | Nguồn |
| --- | --- | --- |
| KO-01 | Tuổi tại ngày nộp < 20, hoặc tuổi tại ngày đáo hạn > 60 | A-10 |
| KO-02 | Thu nhập < 5 | A-10 |
| KO-03 | Đang có khoản quá hạn tại Lumen | A-10 |
| KO-04 | 100 − dư nợ tại Lumen < 10 (không còn đủ room cho khoản vay nhỏ nhất) | C-04, A-12 |
| KO-05 | Bị từ chối (tự động hoặc bởi thẩm định viên) trong 30 ngày gần nhất | A-30 |

Tuổi tính theo tuổi tròn: 60 tuổi 11 tháng tại ngày đáo hạn vẫn đạt (A-36). KO-05 chặn khi chưa đủ 30 ngày kể từ lần từ chối; từ ngày thứ 30 khách được nộp lại (A-35).

## 5. D2 Phân loại CIC

**Hit policy:** FIRST, xét từ trên xuống.

| # | Phản hồi CIC | Nhóm nợ hiện tại cao nhất | Số tổ chức tín dụng đang có dư nợ | Từng có nợ nhóm 3–5 trong 36 tháng | Nhóm CIC |
| --- | --- | --- | --- | --- | --- |
| 1 | Lỗi hoặc quá thời gian chờ | – | – | – | Thiếu |
| 2 | Có bản ghi | 3, 4, 5 | – | – | Loại |
| 3 | Không có bản ghi | – | – | – | Không lịch sử |
| 4 | Có bản ghi | 2 | – | – | Cảnh báo |
| 5 | Có bản ghi | – | ≥ 4 | – | Cảnh báo |
| 6 | Có bản ghi | – | – | Có | Cảnh báo |
| 7 | Có bản ghi | 1 | < 4 | Không | Bình thường |

Tiêu chí dòng 4–6 là giả định A-27.

## 6. D3 Nhóm điểm

**Hit policy:** UNIQUE.

| Điểm | Nhóm | Lãi suất năm | Hệ số thu nhập |
| --- | --- | --- | --- |
| ≥ 720 | A | 24% | 10 |
| 660–719 | B | 30% | 8 |
| 600–659 | C | 36% | 6 |
| 540–599 | D | 42% | 4 |
| < 540 | E | – | – |
| Không có điểm (lỗi, quá thời gian chờ) | Thiếu | – | – |

Ngưỡng điểm (A-23), lãi suất (A-24) và hệ số (A-25) là giả định. Lãi suất chưa đối chiếu với quy định về lãi suất cho vay.

## 7. D4 Hạn mức và lãi suất

Tính cho nhóm điểm A–D khi đã có kết quả CIC. Nhóm CIC là Thiếu thì không tính D4, vì chưa biết dư nợ tại tổ chức khác; hạn mức được tính sau khi thẩm định viên chạy lại tra CIC (A-34). Lãi suất cố định, tính trên dư nợ giảm dần, trả góp đều hằng tháng.

| Đại lượng | Công thức |
| --- | --- |
| Nghĩa vụ hiện tại | Kỳ trả hằng tháng tại Lumen + 5% tổng dư nợ tại tổ chức tín dụng khác theo CIC |
| DTI hiện tại | Nghĩa vụ hiện tại ÷ thu nhập |
| Kỳ trả tối đa | 50% × thu nhập − nghĩa vụ hiện tại |
| Hạn mức theo DTI | Giá trị hiện tại của dòng kỳ trả tối đa: kỳ trả tối đa × (1 − (1 + r)^−n) ÷ r, với r = lãi suất năm ÷ 12, n = kỳ hạn |
| Hạn mức | min(hạn mức theo DTI; hệ số × thu nhập; 100 − dư nợ tại Lumen), làm tròn xuống đến 1 triệu |
| Số tiền xét duyệt | min(số tiền đề nghị; hạn mức) |
| DTI sau vay | (nghĩa vụ hiện tại + kỳ trả của số tiền xét duyệt) ÷ thu nhập |

CIC chỉ cho biết dư nợ, không cho biết kỳ trả, nên 5% dư nợ được dùng làm số thay thế (A-25). Trần DTI sau vay 50% bảo đảm mọi số tiền xét duyệt đều nằm trong khả năng trả nợ (C-03). Hệ quả: nếu số tiền đề nghị bị cắt về hạn mức theo DTI thì DTI sau vay chạm 50% và hồ sơ được chuyển thẩm định theo RF-05 (TC-13).

## 8. D5 Quyết định cuối

**Hit policy:** FIRST cho kết quả. Ngoài ra hệ thống ghi mọi dòng RF khớp làm lý do chuyển thẩm định (REQ-03), để thẩm định viên thấy đủ lý do chứ không chỉ lý do đầu tiên.

| Mã | Nhóm CIC | Nhóm điểm | DTI hiện tại | Hạn mức | Cờ trùng lặp | DTI sau vay | Số tiền xét duyệt | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RJ-01 | Loại | – | – | – | – | – | – | Tự động từ chối |
| RF-07 | Thiếu | – | – | – | – | – | – | Chuyển thẩm định |
| RF-07 | – | Thiếu | – | – | – | – | – | Chuyển thẩm định |
| RJ-02 | – | E | – | – | – | – | – | Tự động từ chối |
| RJ-03 | – | – | ≥ 50% | – | – | – | – | Tự động từ chối |
| RJ-04 | – | – | – | < 10 | – | – | – | Tự động từ chối |
| RF-01 | – | – | – | – | Có | – | – | Chuyển thẩm định |
| RF-02 | Cảnh báo | – | – | – | – | – | – | Chuyển thẩm định |
| RF-03 | Không lịch sử | – | – | – | – | – | – | Chuyển thẩm định |
| RF-04 | – | C, D | – | – | – | – | – | Chuyển thẩm định |
| RF-05 | – | – | – | – | – | > 40% | – | Chuyển thẩm định |
| RF-06 | – | – | – | – | – | – | > 50 | Chuyển thẩm định |
| AP-01 | – | – | – | – | – | – | – | Tự động duyệt |

AP-01 chỉ khớp khi mọi dòng trên không khớp, tức là: CIC Bình thường, nhóm điểm A hoặc B, hạn mức ≥ 10, không trùng lặp, DTI sau vay ≤ 40% (A-28), số tiền xét duyệt ≤ 50 (A-14).

Thứ tự có chủ ý:

- RJ-01 đứng trước RF-07: đã có kết quả CIC nợ nhóm 3–5 thì từ chối luôn, không cần chờ điểm.
- RF-07 đứng trước RJ-02 đến RJ-04: thiếu CIC thì chưa tính đúng nghĩa vụ hiện tại, nên chưa từ chối theo DTI hay hạn mức (D-03).
- Mọi dòng RJ đứng trước RF: không chuyển cho người những hồ sơ chắc chắn bị từ chối.

## 9. Thẩm quyền của thẩm định viên

| Được | Không được |
| --- | --- |
| Duyệt hoặc từ chối hồ sơ chuyển thẩm định | Xem hoặc đảo kết quả của hồ sơ KO, RJ |
| Duyệt số tiền nhỏ hơn hoặc bằng hạn mức D4 và số khách đề nghị, rút ngắn kỳ hạn | Duyệt vượt hạn mức, vượt số khách đề nghị (A-43) hoặc vượt giới hạn 100 triệu dư nợ |
| Ở RF-07, cho chạy lại tra CIC và chấm điểm | Thay đổi lãi suất hay nhóm điểm |

Mỗi quyết định thủ công phải chọn một mã lý do từ danh mục dưới đây (A-40). Duyệt hồ sơ có RF-01 cần thêm một thẩm định viên thứ hai phê duyệt, vì đây là dấu hiệu gian lận. Chi tiết tại BR-CR-06 đến BR-CR-09 trong catalog.

| Mã | Quyết định | Lý do |
| --- | --- | --- |
| MA-01 | Duyệt | Đã xem lý do chuyển, hồ sơ đủ điều kiện |
| MA-02 | Duyệt | Duyệt thấp hơn đề nghị để phù hợp khả năng trả nợ |
| MA-03 | Duyệt | Đã xác minh dấu hiệu trùng lặp là hợp lệ |
| MA-04 | Duyệt | Nợ cần chú ý hoặc thiếu lịch sử đã được giải thích hợp lý |
| MR-01 | Từ chối | Nghi ngờ gian lận hoặc mạo danh |
| MR-02 | Từ chối | Khả năng trả nợ không đủ |
| MR-03 | Từ chối | Lịch sử tín dụng chưa đủ tin cậy |
| MR-04 | Từ chối | Thông tin hồ sơ không nhất quán |

## 10. Quản trị bộ rule

- Mỗi lần thay đổi ngưỡng hoặc dòng bảng tạo một phiên bản mới (ví dụ `RS-1.0`, `RS-1.1`). Phiên bản đã dùng không được sửa.
- Quản lý Rủi ro phê duyệt thay đổi; Kinh doanh được đề xuất và tham vấn nhưng không có quyền quyết định (A-29, Q-10).
- Mỗi quyết định lưu phiên bản bộ rule, toàn bộ đầu vào, điểm, các mã KO, RJ, RF khớp và người quyết định nếu có (REQ-04, C-09).

## 11. Đối chiếu với KPI-05

Giả định phân bổ 5.580 hồ sơ có quyết định mỗi tháng (A-21, A-31):

| Nhánh | Hồ sơ | Tỷ lệ | Duyệt |
| --- | --- | --- | --- |
| KO ở D1 | 1.116 | 20% | 0 |
| RJ ở D5 | 782 | 14% | 0 |
| RF, chuyển thẩm định | 2.232 | 40% | 1.061 (47,5%) |
| AP-01, tự động duyệt | 1.450 | 26% | 1.450 |
| **Tổng** | **5.580** | **100%** | **2.511 (45%)** |

Tỷ lệ quyết định tự động là 60%, đạt đúng mục tiêu KPI-05 nên không có dư địa. Tỷ lệ duyệt giữ 45% như hiện tại (A-04), tức là thay đổi nằm ở tốc độ và nhất quán, không nới chính sách. Nếu RF thực tế cao hơn 40%, nới RF-05 (40% → 45%) là đòn bẩy đầu tiên, sau khi Rủi ro theo dõi FPD30 (KPI-07).

## 12. Ca kiểm thử

Mặc định nếu không ghi khác: 30 tuổi, thu nhập 15, đề nghị 30 trong 24 tháng, không có khoản vay tại Lumen, CIC nhóm 1 với 1 tổ chức tín dụng và dư nợ 40, điểm 740, không trùng lặp. Kết quả do script mô phỏng logic trên tính ra; dùng lại trong UAT.

| Mã | Tình huống | Khác mặc định | Kết quả | Mã rule |
| --- | --- | --- | --- | --- |
| TC-01 | Hồ sơ tốt | – | Tự động duyệt 30; DTI sau vay 23,9% | AP-01 |
| TC-02 | Chưa đủ tuổi | 19 tuổi | Tự động từ chối | KO-01 |
| TC-03 | Quá tuổi tại đáo hạn | 59 tuổi, 24 tháng | Tự động từ chối | KO-01 |
| TC-04 | Nợ xấu | CIC nhóm 3 | Tự động từ chối | RJ-01 |
| TC-05 | Khoản lớn | Điểm 680 (B), đề nghị 60 | Chuyển thẩm định; hạn mức 98, DTI sau vay 35,7% | RF-06 |
| TC-06 | Chưa có lịch sử tín dụng | Điểm 700, CIC không có bản ghi | Chuyển thẩm định | RF-03 |
| TC-07 | Điểm thấp | Điểm 520 | Tự động từ chối | RJ-02 |
| TC-08 | Nợ nhiều | Dư nợ tổ chức khác 165 (DTI hiện tại 55%) | Tự động từ chối | RJ-03 |
| TC-09 | Trùng thiết bị | Cờ trùng lặp | Chuyển thẩm định | RF-01 |
| TC-10 | Hết room | Dư nợ Lumen 95 | Tự động từ chối | KO-04 |
| TC-11 | Hạn mức quá nhỏ | Thu nhập 6, 6 tháng, điểm 560, dư nợ khác 50 | Tự động từ chối; hạn mức 2 | RJ-04 |
| TC-12 | CIC không phản hồi | CIC quá thời gian chờ | Chuyển thẩm định | RF-07 |
| TC-13 | Đề nghị vượt hạn mức | Thu nhập 8, đề nghị 80, điểm 730 | Chuyển thẩm định; hạn mức 37, DTI sau vay 49,5% | RF-05 |
| TC-14 | Nợ cần chú ý | CIC nhóm 2 | Chuyển thẩm định | RF-02 |
| TC-15 | Điểm trung bình | Điểm 630 (C), đề nghị 20 | Chuyển thẩm định; hạn mức 90 | RF-04 |

Ví dụ tính TC-05: nghĩa vụ hiện tại = 5% × 40 = 2; kỳ trả tối đa = 7,5 − 2 = 5,5; với r = 2,5%/tháng, n = 24, hạn mức theo DTI ≈ 98,4; hệ số 8 × 15 = 120; room 100. Hạn mức = 98. Số tiền xét duyệt 60 > 50 nên khớp RF-06.
