# PRODUCT BACKLOG

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Đã chốt kế hoạch sprint, story point, ưu tiên F-19 và cách xử lý US-15. Story point chưa thống nhất với nhóm phát triển.

**Đầu vào:** [To-Be](../../process-models/to-be-process.md), [Decision Table](../business-rules/loan-decision-table.md), [Business Rules Catalog](../business-rules/business-rules-catalog.md), [API spec](../integration/api-spec.md), danh sách chức năng F-01 đến F-20 trong [Mục tiêu, KPI, phạm vi](../../discovery/business-goals-kpis-and-scope.md)

---

## 1. Quy ước

- **Mẫu story:** Là [vai trò], tôi muốn [hành động] để [giá trị].
- **AC** viết theo Given/When/Then, mã `US-xx.AC-n` để dùng trong RTM và UAT. Cột Quy tắc tham chiếu mã rule, quyết định hoặc ca kiểm thử TC-xx của decision table; không chép lại ngưỡng.
- **Story point** tương đối (1, 2, 3, 5, 8) do BA đề xuất, chưa thống nhất với nhóm phát triển.
- **Definition of Ready:** story có mã F-xx và bước T-xx; AC kiểm chứng được; câu hỏi mở liên quan đã có giả định.
- **Definition of Done:** mọi AC đạt khi kiểm thử; quyết định và thao tác ghi đủ nhật ký theo BR-GEN-02; tài liệu bị ảnh hưởng (rule, API spec) đã cập nhật.

**Dữ liệu ví dụ:**

| Người | Vai trò | Ghi chú |
| --- | --- | --- |
| Nguyễn Văn An | Khách hàng | 30 tuổi, thu nhập 15 triệu, đề nghị 30 triệu trong 24 tháng, CIC nhóm 1, điểm 740 (TC-01) |
| Phạm Thu Hà | Thẩm định viên | |
| Đỗ Quang Huy | Thẩm định viên | Người phê duyệt thứ hai |
| Võ Thanh Tùng | Vận hành giải ngân | |
| Hoàng Thị Lan | Quản lý Rủi ro tín dụng | Chủ sở hữu bộ rule |
| Lê Minh Khoa | Nhân viên bán hàng | Mã giới thiệu `KHOA01` |

## 2. Epic

| Mã | Epic | Bước To-Be | Chức năng |
| --- | --- | --- | --- |
| EP-01 | Nộp hồ sơ và đồng ý | T-01, T-02 | F-01, F-02 |
| EP-02 | Định danh điện tử | T-03, T-04 | F-03 |
| EP-03 | Quyết định tín dụng tự động | T-05 đến T-09 | F-04, F-05, F-06, F-17 |
| EP-04 | Thẩm định thủ công | T-10 | F-07 |
| EP-05 | Đề nghị và ký hợp đồng | T-11 đến T-15 | F-08, F-09, F-10, F-19 |
| EP-06 | Giải ngân | T-16 đến T-18 | F-11, F-12 |
| EP-07 | Thông báo, nhật ký và quản trị | Toàn luồng | F-13, F-14, F-16, F-18 |
| EP-08 | Dashboard KPI | – | F-15 |

F-20 (bổ sung giấy tờ trực tuyến, Could) chưa có story.

## 3. Tổng hợp story

| Mã | Story | Vai trò | Epic | Chức năng | Ưu tiên | Điểm | Sprint |
| --- | --- | --- | --- | --- | --- | --- | --- |
| US-01 | Nhập khoản vay và thông tin cá nhân | Khách hàng | EP-01 | F-01 | Must | 3 | 1 |
| US-02 | Lưu nháp và tiếp tục sau | Khách hàng | EP-01 | F-01 | Must | 2 | 3 |
| US-03 | Đồng ý xử lý dữ liệu và sinh trắc học | Khách hàng | EP-01 | F-02 | Must | 2 | 1 |
| US-04 | Xác thực eKYC | Khách hàng | EP-02 | F-03 | Must | 8 | 1 |
| US-05 | Thử lại khi eKYC không đạt | Khách hàng | EP-02 | F-03 | Must | 3 | 3 |
| US-06 | Kiểm tra loại trừ trước khi tra CIC | Hệ thống | EP-03 | F-05, F-06 | Must | 5 | 1 |
| US-07 | Gắn cờ trùng số điện thoại, thiết bị | Hệ thống | EP-03 | F-17 | Should | 3 | 4 |
| US-08 | Đồng ý tra CIC | Khách hàng | EP-03 | F-02 | Must | 2 | 1 |
| US-09 | Tra CIC tự động | Hệ thống | EP-03 | F-04 | Must | 5 | 1 |
| US-10 | Chấm điểm tín dụng | Hệ thống | EP-03 | F-05 | Must | 3 | 1 |
| US-11 | Phân luồng ba nhánh | Hệ thống | EP-03 | F-05, F-06 | Must | 8 | 1 |
| US-12 | Hàng đợi thẩm định | Thẩm định viên | EP-04 | F-07 | Must | 5 | 3 |
| US-13 | Duyệt hoặc từ chối trong thẩm quyền | Thẩm định viên | EP-04 | F-07 | Must | 5 | 3 |
| US-14 | Phê duyệt thứ hai cho hồ sơ trùng lặp | Thẩm định viên | EP-04 | F-07, F-17 | Should | 3 | 4 |
| US-15 | Chạy lại CIC và chấm điểm | Thẩm định viên | EP-04 | F-07 | Must | 3 | 3 |
| US-16 | Xem đề nghị khoản vay | Khách hàng | EP-05 | F-08, F-19 | Must | 5 | 2 |
| US-17 | Chọn số tiền và kỳ hạn | Khách hàng | EP-05 | F-08, F-19 | Must | 3 | 2 |
| US-18 | Xác minh tài khoản nhận tiền | Khách hàng | EP-05 | F-09 | Must | 5 | 2 |
| US-19 | Ký hợp đồng bằng OTP | Khách hàng | EP-05 | F-10 | Must | 8 | 2 |
| US-20 | Đề nghị hết hạn | Hệ thống | EP-05 | F-08 | Must | 2 | 3 |
| US-21 | Tạo khoản vay và giải ngân | Khách hàng | EP-06 | F-11 | Must | 8 | 2 |
| US-22 | Tự xử lý lệnh chi lỗi | Hệ thống | EP-06 | F-12 | Must | 5 | 3 |
| US-23 | Vận hành xử lý giải ngân lỗi | Vận hành | EP-06 | F-12 | Must | 5 | 3 |
| US-24 | Thông báo trạng thái | Khách hàng | EP-07 | F-13 | Must | 3 | 2 |
| US-25 | Xem nhật ký kiểm toán | Pháp chế và Tuân thủ | EP-07 | F-14 | Must | 3 | 3 |
| US-26 | Thay đổi bộ rule có phê duyệt | Quản lý Rủi ro | EP-07 | F-16 | Should | 5 | 4 |
| US-27 | Theo dõi hồ sơ mình giới thiệu | Nhân viên bán hàng | EP-07 | F-18 | Should | 2 | 4 |
| US-28 | Xem dashboard KPI | Sponsor | EP-08 | F-15 | Should | 5 | 4 |

Tổng: 28 story, 119 điểm (Must 101, Should 18), 110 AC.

F-19 (Could) được đưa vào US-16 và US-17 ở mức Must, vì BR-OF-04 đã chốt ở giai đoạn 3 cho khách chọn số tiền không vượt số được duyệt.

## 4. Kế hoạch sprint

Giả định sprint 2 tuần, năng lực khoảng 35 điểm mỗi sprint (A-32). Mỗi sprint kết thúc bằng một phần chạy được, có thể demo.

| Sprint | Mục tiêu | Story | Điểm | Demo được |
| --- | --- | --- | --- | --- |
| 1 | Khách nộp hồ sơ và có quyết định tự động | US-01, 03, 04, 06, 08, 09, 10, 11 | 36 | An nộp hồ sơ, qua eKYC, nhận Tự động duyệt hoặc Tự động từ chối trong vài phút. Hồ sơ chuyển thẩm định tạm nằm ở danh sách chờ |
| 2 | Từ đề nghị đến giải ngân | US-16, 17, 18, 19, 21, 24 | 32 | Luồng chính SD-01 chạy hết: An ký OTP và nhận tiền |
| 3 | Thẩm định thủ công và ngoại lệ | US-02, 05, 12, 13, 15, 20, 22, 23, 25 | 33 | Hà xử lý hồ sơ chuyển thẩm định; Tùng xử lý giải ngân lỗi; đủ điều kiện phát hành MVP |
| 4 | Các story Should | US-07, 14, 26, 27, 28 | 18 | Cờ trùng lặp, quản trị rule, dashboard |

Sau sprint 3 có MVP: toàn bộ story Must. Prototype ở giai đoạn 7 dựng phạm vi sprint 1 và 2, cộng US-12 và US-13.

---

## 5. Chi tiết

### EP-01 Nộp hồ sơ và đồng ý

#### US-01 – Nhập khoản vay và thông tin cá nhân

**Là** khách hàng, **tôi muốn** nhập khoản vay và thông tin của mình trên điện thoại **để** không phải gặp nhân viên hay gửi giấy tờ qua Zalo.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | An mở ứng dụng | An nhập 30 triệu, 24 tháng, thu nhập 15 triệu và bấm Tiếp tục | Hồ sơ được tạo ở trạng thái Nháp; An sang bước đồng ý | T-01 |
| AC-2 | An đang ở bước nhập khoản vay | An nhập 5 triệu hoặc 120 triệu | Không cho tiếp tục; báo số tiền phải từ 10 đến 100 triệu | BR-EL-01 |
| AC-3 | An đang ở bước nhập khoản vay | An chọn kỳ hạn 48 tháng | Không có lựa chọn này; kỳ hạn chỉ từ 6 đến 36 tháng | BR-EL-01 |
| AC-4 | An để trống thu nhập | An bấm Tiếp tục | Không cho tiếp tục; trường thu nhập được chỉ ra | – |

#### US-02 – Lưu nháp và tiếp tục sau

**Là** khách hàng, **tôi muốn** tiếp tục hồ sơ đang làm dở **để** không phải nhập lại khi bị gián đoạn.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | An đã qua bước đồng ý rồi thoát ứng dụng | An mở lại ứng dụng bằng cùng số điện thoại | An tiếp tục ở bước đang dở với dữ liệu đã nhập | F-01 |
| AC-2 | Hồ sơ nháp của An không có thao tác trong 30 ngày | Hệ thống chạy kiểm tra hằng ngày | Hồ sơ chuyển sang Bỏ ngang và vẫn được tính trong phễu; lần sau An bắt đầu hồ sơ mới | A-33, KPI-03 |

#### US-03 – Đồng ý xử lý dữ liệu và sinh trắc học

**Là** khách hàng, **tôi muốn** biết dữ liệu của mình được dùng vào việc gì trước khi đồng ý **để** yên tâm cung cấp.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | An ở bước đồng ý | An xem màn hình | Có hai mục đồng ý tách riêng: xử lý dữ liệu cá nhân, và xử lý dữ liệu sinh trắc học | C-02, Q-20 |
| AC-2 | An chưa chọn đủ hai mục | An bấm Tiếp tục | Không cho tiếp tục sang eKYC | C-02 |
| AC-3 | An chọn đủ hai mục | An bấm Tiếp tục | LendFlow lưu mỗi lần đồng ý với phiên bản nội dung, thời điểm, mã thiết bị | C-02, BR-GEN-02 |

### EP-02 Định danh điện tử

#### US-04 – Xác thực eKYC

**Là** khách hàng, **tôi muốn** định danh bằng cách đọc chip CCCD và chụp khuôn mặt **để** không phải chụp gửi giấy tờ nhiều lần.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | An đã đồng ý ở US-03 | An đọc chip và chụp khuôn mặt hợp lệ | LendFlow lấy kết quả từ server nhà cung cấp, không dùng kết quả do ứng dụng gửi; trạng thái PASSED | INT-01, D-06 |
| AC-2 | eKYC của An PASSED | Hồ sơ được cập nhật | Họ tên, ngày sinh, số CCCD lấy từ chip, An không sửa được; mã bằng chứng eKYC được lưu | C-01, C-08 |
| AC-3 | Số CCCD đọc từ chip đã có một hồ sơ đang xử lý | eKYC PASSED | Hồ sơ mới chuyển Bỏ ngang, không tính là bị từ chối; An thấy "Bạn đang có hồ sơ khác" và được dẫn đến hồ sơ hiện có | BR-EL-02, A-39 |
| AC-4 | CCCD của An đã hết hạn | eKYC hoàn tất | Kết quả FAILED với lý do `ID_EXPIRED`; An được hướng dẫn dùng CCCD còn hạn | INT-01 |
| AC-5 | Nhà cung cấp eKYC không phản hồi sau 2 lần thử lại | LendFlow lấy kết quả | An được báo thử lại sau; lần này không tính là một lần không đạt | D-07 |

#### US-05 – Thử lại khi eKYC không đạt

**Là** khách hàng, **tôi muốn** biết vì sao eKYC không đạt và được thử lại **để** không bị dừng hồ sơ vì một lần chụp tối.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Lần eKYC đầu của An có lý do `FACE_MISMATCH` | Kết quả hiển thị | An thấy hướng dẫn chụp lại và biết còn 2 lần thử | D-01 |
| AC-2 | An đã không đạt 2 lần | Lần thứ 3 cũng không đạt | Hồ sơ dừng ở trạng thái Không định danh được; An nhận thông báo | D-01, EX-01 |
| AC-3 | Hồ sơ của An dừng vì eKYC | An nộp hồ sơ mới | Hồ sơ mới được nhận; eKYC không đạt không tính là bị từ chối | BR-EL-04 |

### EP-03 Quyết định tín dụng tự động

#### US-06 – Kiểm tra loại trừ trước khi tra CIC

**Là** Quản lý Rủi ro, **tôi muốn** hồ sơ vi phạm điều kiện cơ bản bị từ chối ngay **để** không tốn phí tra CIC và công thẩm định.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Hồ sơ của An như TC-01 | eKYC PASSED | LendFlow tra dư nợ tại Lumen, chạy D1, không có mã KO; An sang bước đồng ý tra CIC | D1, INT-06 |
| AC-2 | Khách 19 tuổi (TC-02) | D1 chạy | Tự động từ chối với KO-01; không xin đồng ý, không tra CIC | BR-EL-03, KO-01 |
| AC-3 | Khách có dư nợ Lumen 95 triệu (TC-10) | D1 chạy | Tự động từ chối với KO-04 | BR-EL-03, KO-04 |
| AC-4 | Khách 19 tuổi và thu nhập 4 triệu | D1 chạy | Lưu cả KO-01 và KO-02 | BR-EL-03 |
| AC-5 | An bị từ chối 12 ngày trước | An nộp hồ sơ mới và qua eKYC | Tự động từ chối với KO-05 | BR-EL-04 |
| AC-6 | Core banking không phản hồi sau 2 lần thử lại | LendFlow tra dư nợ | Hồ sơ chờ, hệ thống thử lại mỗi 5 phút; quá 1 giờ thì báo CNTT. Hồ sơ không bị từ chối | D-09 |

#### US-07 – Gắn cờ trùng số điện thoại, thiết bị

**Là** Quản lý Rủi ro, **tôi muốn** hồ sơ dùng số điện thoại hoặc thiết bị của người khác được người xem xét **để** phát hiện gian lận mà không từ chối nhầm.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Số điện thoại của An đã gắn với hồ sơ của một số CCCD khác | Kiểm tra trùng lặp ở T-05 chạy | Hồ sơ gắn cờ trùng lặp, không bị từ chối | BR-EL-05 |
| AC-2 | Hồ sơ có cờ trùng lặp, các điều kiện khác như TC-01 | D5 chạy | Chuyển thẩm định với RF-01 (TC-09) | RF-01 |
| AC-3 | Thiết bị chỉ từng dùng cho hồ sơ cũ của chính An | Kiểm tra trùng lặp chạy | Không gắn cờ | BR-EL-05 |

#### US-08 – Đồng ý tra CIC

**Là** khách hàng, **tôi muốn** được hỏi trước khi Lumen tra lịch sử tín dụng của mình **để** kiểm soát việc dùng thông tin của mình.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | An qua D1 | An đồng ý và nhập đúng OTP | LendFlow lưu `consentId`, nội dung, thời điểm; bắt đầu tra CIC | C-02, BR-CR-01 |
| AC-2 | An qua D1 | An không đồng ý | Không tra CIC; An được báo hồ sơ không thể xét nếu không tra CIC; hồ sơ giữ ở trạng thái Chờ đồng ý tra CIC để An quay lại đồng ý sau; quá 30 ngày không thao tác thì chuyển Bỏ ngang (A-33) | BR-CR-01 |

#### US-09 – Tra CIC tự động

**Là** thẩm định viên, **tôi muốn** kết quả CIC có sẵn trong hồ sơ **để** không phải tra trên cổng riêng và chép tay.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Hồ sơ có `consentId` | LendFlow tra CIC | Báo cáo được lưu với `reportId`, thời điểm tra và các trường của D2 | INT-02 |
| AC-2 | Hồ sơ đã có báo cáo CIC tra 3 ngày trước | Cần kết quả CIC | Dùng lại báo cáo cũ, không gọi CIC | BR-CR-05 |
| AC-3 | Khách chưa từng vay (TC-06) | CIC trả `hasRecord: false` | Nhóm CIC là Không lịch sử; không coi là lỗi | D2 |
| AC-4 | CIC hết thời gian chờ cả 3 lần (TC-12) | LendFlow tra CIC | Nhóm CIC là Thiếu; hồ sơ chuyển thẩm định với RF-07 | D-03, D-07 |
| AC-5 | Hồ sơ chưa có `consentId` | Có yêu cầu tra CIC | LendFlow không gọi CIC | BR-CR-01 |

#### US-10 – Chấm điểm tín dụng

**Là** Quản lý Rủi ro, **tôi muốn** mỗi hồ sơ được chấm bằng mô hình hiện hành **để** quyết định dựa trên cùng một thước đo.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Hồ sơ có kết quả CIC | LendFlow gọi chấm điểm | Yêu cầu không chứa họ tên, số CCCD, số điện thoại | INT-03 |
| AC-2 | Dịch vụ trả điểm | Kết quả được lưu | Lưu `score`, `modelVersion`, `reasonCodes` | BR-GEN-02 |
| AC-3 | Dịch vụ chấm điểm không phản hồi sau 2 lần thử lại | LendFlow chấm điểm | Nhóm điểm là Thiếu; chuyển thẩm định với RF-07 | D-03 |

#### US-11 – Phân luồng ba nhánh

**Là** Quản lý Rủi ro, **tôi muốn** hồ sơ được tự động duyệt, tự động từ chối hoặc chuyển thẩm định theo decision table **để** quyết định nhất quán và thẩm định viên chỉ xử lý hồ sơ vùng giữa.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Hồ sơ của An như TC-01 | D2 đến D5 chạy | Tự động duyệt với AP-01, số tiền xét duyệt 30 triệu | TC-01 |
| AC-2 | Khách có nợ nhóm 3 (TC-04) | D5 chạy | Tự động từ chối với RJ-01 | TC-04, BR-GEN-03 |
| AC-3 | Khách điểm 680, đề nghị 60 triệu (TC-05) | D5 chạy | Chuyển thẩm định với RF-06; hạn mức 98 triệu | TC-05 |
| AC-4 | Khách điểm 630, đề nghị 60 triệu | D5 chạy | Chuyển thẩm định; lý do chuyển gồm cả RF-04 và RF-06 | BR-CR-03 |
| AC-5 | Bất kỳ hồ sơ nào | Có quyết định | Lưu phiên bản bộ rule, toàn bộ đầu vào, điểm, mọi mã rule khớp, thời điểm | BR-GEN-02, C-09 |
| AC-6 | CIC và chấm điểm phản hồi bình thường | Khách đồng ý tra CIC | Có quyết định trong 5 phút | KPI-02 |

### EP-04 Thẩm định thủ công

#### US-12 – Hàng đợi thẩm định

**Là** thẩm định viên, **tôi muốn** thấy hồ sơ chuyển thẩm định với đủ kết quả và lý do chuyển **để** quyết định nhanh mà không phải gom thông tin.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Có hồ sơ ở cả ba nhánh | Hà mở hàng đợi | Chỉ thấy hồ sơ Chuyển thẩm định, cũ nhất trước, kèm thời gian đã chờ | BR-CR-06, KPI-02 |
| AC-2 | Hà mở hồ sơ TC-05 | Màn hình hồ sơ hiển thị | Có kết quả eKYC, báo cáo CIC, điểm và `reasonCodes`, hạn mức D4, mọi mã RF | BR-CR-03 |
| AC-3 | Hà đã mở một hồ sơ | Huy mở cùng hồ sơ | Huy chỉ xem được, không thao tác; hồ sơ đang do Hà xử lý | – |

#### US-13 – Duyệt hoặc từ chối trong thẩm quyền

**Là** thẩm định viên, **tôi muốn** duyệt hoặc từ chối trong giới hạn rõ ràng **để** quyết định đúng chính sách và truy được trách nhiệm.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Hà mở hồ sơ TC-05, hạn mức 98 triệu | Hà duyệt 60 triệu, 24 tháng | Hồ sơ là Thẩm định viên duyệt; hệ thống tạo đề nghị | BR-CR-07 |
| AC-2 | Như AC-1 | Hà nhập 100 triệu | Không cho lưu; báo vượt hạn mức | BR-CR-07 |
| AC-3 | Như AC-1 | Hà rút kỳ hạn còn 18 tháng | Hạn mức tính lại là 78 triệu; nhập trên 78 triệu thì không cho lưu | BR-CR-07, D4 |
| AC-4 | Hà đang duyệt | Hà xem lãi suất | Lãi suất và nhóm điểm chỉ đọc | BR-CR-07 |
| AC-5 | Hà chọn Từ chối | Hà lưu mà chưa chọn mã lý do | Không cho lưu | BR-CR-09 |
| AC-6 | Hà từ chối với một mã lý do | Hà lưu | Hồ sơ là Thẩm định viên từ chối; An nhận thông báo theo mẫu; An không nộp lại được trong 30 ngày | BR-GEN-03, BR-EL-04 |

#### US-14 – Phê duyệt thứ hai cho hồ sơ trùng lặp

**Là** Quản lý Rủi ro, **tôi muốn** hồ sơ có dấu hiệu gian lận phải qua hai người **để** một người không tự duyệt được.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Hồ sơ có RF-01 | Hà duyệt | Hồ sơ chờ phê duyệt thứ hai; chưa tạo đề nghị | BR-CR-08 |
| AC-2 | Hồ sơ chờ phê duyệt thứ hai | Hà mở lại để phê duyệt | Không cho; người phê duyệt thứ hai phải khác Hà | BR-CR-08 |
| AC-3 | Hồ sơ chờ phê duyệt thứ hai | Huy phê duyệt | Hệ thống tạo đề nghị; nhật ký ghi cả Hà và Huy | BR-CR-08, BR-GEN-02 |
| AC-4 | Hồ sơ chờ phê duyệt thứ hai | Huy từ chối với mã lý do | Hồ sơ là Thẩm định viên từ chối | BR-CR-09 |

#### US-15 – Chạy lại CIC và chấm điểm

**Là** thẩm định viên, **tôi muốn** chạy lại tra CIC và chấm điểm khi lần đầu bị lỗi **để** không phải quyết định khi thiếu dữ liệu.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Hồ sơ có RF-07 | Hà bấm Chạy lại và CIC phản hồi | D2 đến D5 tính lại. Kết quả RJ thì hồ sơ tự động từ chối; AP thì tự động duyệt; RF thì ở lại với Hà kèm lý do mới | BR-CR-04, SD-03 |
| AC-2 | Hồ sơ có RF-07 | Hà bấm Chạy lại và CIC vẫn lỗi | Hà được báo lỗi; hồ sơ giữ RF-07 | D-07 |

### EP-05 Đề nghị và ký hợp đồng

#### US-16 – Xem đề nghị khoản vay

**Là** khách hàng, **tôi muốn** biết rõ chi phí trước khi ký **để** quyết định có vay hay không.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Hồ sơ của An được tự động duyệt (TC-01) | An mở đề nghị | Thấy 30 triệu, 24 tháng, lãi 24%/năm dư nợ giảm dần, trả 1.586.133 đồng/tháng, tổng phải trả 38.067.192 đồng, lịch trả nợ từng kỳ | BR-OF-02, BR-OF-03 |
| AC-2 | Khách đề nghị 80 triệu, được xét duyệt 37 triệu (TC-13) | Khách mở đề nghị | Thấy cả số đề nghị và số được duyệt, kèm giải thích ngắn rằng số tiền đã được điều chỉnh theo khả năng trả nợ | BR-OF-01, F-19 |
| AC-3 | Đề nghị được tạo ngày 10/12/2026 | An mở đề nghị | Thấy hạn ký đến ngày 17/12/2026 | BR-OF-05 |

#### US-17 – Chọn số tiền và kỳ hạn

**Là** khách hàng, **tôi muốn** vay ít hơn hoặc đổi kỳ hạn **để** khoản trả hằng tháng hợp với mình.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | An được duyệt 30 triệu | An chọn 20 triệu | Lịch trả nợ tính lại ngay | BR-OF-04 |
| AC-2 | An được duyệt 30 triệu | An chọn 8 triệu hoặc 35 triệu | Không cho; số tiền phải từ 10 triệu đến 30 triệu | BR-OF-04 |
| AC-3 | An được duyệt 30 triệu trong 24 tháng | An đổi sang 36 tháng | D4 tính lại với cùng nhóm điểm và báo cáo CIC; số tối đa là số nhỏ hơn giữa 30 triệu và hạn mức mới | BR-OF-04 |
| AC-4 | Khách 58 tuổi được duyệt kỳ hạn 12 tháng | Khách đổi sang 36 tháng | Không cho, vì tuổi tại ngày đáo hạn vượt 60 | BR-OF-04, KO-01 |

#### US-18 – Xác minh tài khoản nhận tiền

**Là** khách hàng, **tôi muốn** biết ngay tài khoản nhập có hợp lệ không **để** tiền không bị chuyển lỗi.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Họ tên trên chip là Nguyễn Văn An | An nhập tài khoản có tên chủ NGUYEN VAN AN | Xác minh đạt; An sang bước ký | BR-SG-01 |
| AC-2 | Như AC-1 | An nhập tài khoản tên NGUYEN THI BICH | Báo phải dùng tài khoản đứng tên mình; chưa cho ký | BR-SG-01, EX-05 |
| AC-3 | Như AC-1 | Tài khoản có trạng thái CLOSED | Báo nhập tài khoản khác | INT-04, EX-05 |
| AC-4 | Tài khoản đã nhận giải ngân cho khách hàng khác | An nhập tài khoản đó | Không chấp nhận; báo nhập tài khoản khác | BR-SG-02 |
| AC-5 | Dịch vụ xác minh lỗi sau 1 lần thử lại | An nhập tài khoản | Báo thử lại sau; chưa cho ký | BR-SG-03, D-07 |

#### US-19 – Ký hợp đồng bằng OTP

**Là** khách hàng, **tôi muốn** ký hợp đồng ngay trên điện thoại **để** không phải hẹn gặp ký giấy.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | An mở hợp đồng | An chưa xác nhận đã đọc và nhận đủ thông tin | Nút lấy OTP chưa bật | C-06 |
| AC-2 | An đã xác nhận và lấy OTP | An nhập đúng OTP | Hợp đồng SIGNED; lưu người ký, thời điểm, phiên bản mẫu, hash tài liệu, bằng chứng OTP | BR-SG-04, C-05 |
| AC-3 | An đã lấy OTP | An nhập sai lần đầu | Báo sai, còn 2 lần | D-10 |
| AC-4 | An đã nhập sai 3 lần | An nhập tiếp | Phải lấy OTP mới | D-10 |
| AC-5 | OTP được gửi quá 5 phút | An nhập OTP | Báo OTP hết hạn | D-10 |
| AC-6 | An đã lấy 5 OTP cho hợp đồng này | An lấy OTP lần thứ 6 | Hợp đồng bị khóa 24 giờ | D-10 |
| AC-7 | Đề nghị đã hết hạn, hoặc tài khoản chưa xác minh đạt | An mở bước ký | Không cho ký | BR-SG-03 |

#### US-20 – Đề nghị hết hạn

**Là** Quản lý Rủi ro, **tôi muốn** đề nghị không còn hiệu lực sau một thời gian **để** không giải ngân dựa trên kết quả CIC cũ.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Đề nghị tạo ngày 10/12/2026 chưa được ký | Hết ngày 17/12/2026 | Đề nghị hết hạn; An nhận thông báo | BR-OF-05, EX-06 |
| AC-2 | Đề nghị của An đã hết hạn | An nộp hồ sơ mới | Hồ sơ mới được nhận; hết hạn không tính là bị từ chối | BR-EL-04 |

### EP-06 Giải ngân

#### US-21 – Tạo khoản vay và giải ngân

**Là** khách hàng, **tôi muốn** nhận tiền ngay sau khi ký **để** không phải chờ giải ngân theo lô.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | An đã ký hợp đồng HD-000123 | LendFlow xử lý | Khoản vay được tạo trên core ở trạng thái chờ giải ngân, khóa idempotency là HD-000123; lệnh chi HD-000123-1 được gửi | BR-DB-01, D-11 |
| AC-2 | Cổng báo lệnh chi thành công | LendFlow nhận webhook và đối chiếu bằng GET | Khoản vay được kích hoạt; An nhận thông báo đã giải ngân | D-11, BR-DB-02 |
| AC-3 | Dư nợ Lumen của An cộng khoản vay vượt 100 triệu tại thời điểm tạo khoản vay | LendFlow tạo khoản vay | Không giải ngân; chuyển Vận hành | BR-DB-03 |
| AC-4 | Lời gọi tạo khoản vay hết thời gian chờ, core đã tạo ở lần đầu | LendFlow gửi lại với cùng khóa | Core trả lại khoản vay cũ; chỉ có một khoản vay | BR-DB-02, SD-04 |
| AC-5 | An ký lúc 22:00 Chủ nhật | LendFlow xử lý | Giải ngân ngay, không chờ ngày làm việc | D-12 |
| AC-6 | Một webhook có chữ ký sai | LendFlow nhận | Bỏ qua, không đổi trạng thái; ghi nhật ký cảnh báo | Tổng quan tích hợp mục 3 |

#### US-22 – Tự xử lý lệnh chi lỗi

**Là** Vận hành, **tôi muốn** hệ thống tự xử lý lỗi tạm thời và không bao giờ chi hai lần **để** tôi chỉ phải xử lý ca thực sự cần người.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Lệnh HD-000123-1 hết thời gian chờ khi gửi | LendFlow xử lý | Tra trạng thái HD-000123-1, không tạo lệnh mới | D-08 |
| AC-2 | Lệnh HD-000123-1 FAILED với `BENEFICIARY_BANK_UNAVAILABLE` | LendFlow xử lý | Gửi lệnh HD-000123-2 | D-08, BR-DB-04 |
| AC-3 | Lệnh -2 và -3 cũng FAILED với lỗi tạm thời | LendFlow xử lý | Không gửi thêm; chuyển Vận hành | BR-DB-04, EX-08 |
| AC-4 | Lệnh FAILED với `ACCOUNT_CLOSED` | LendFlow xử lý | Chuyển Vận hành ngay, không gửi lại | D-08 |
| AC-5 | Cổng gửi cùng một webhook hai lần | LendFlow nhận | Chỉ xử lý một lần theo `eventId` | Tổng quan tích hợp mục 3 |

#### US-23 – Vận hành xử lý giải ngân lỗi

**Là** nhân viên Vận hành, **tôi muốn** một danh sách các khoản không giải ngân được kèm lý do **để** xử lý hoặc hủy đúng quy trình.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Có khoản tạo trên core lỗi và lệnh chi lỗi | Tùng mở danh sách | Thấy từng khoản với mã lỗi, số lần đã gửi, thời gian chờ | EX-07, EX-08 |
| AC-2 | Lệnh của An lỗi `ACCOUNT_CLOSED`, An đã cung cấp tài khoản mới | Tùng nhập tài khoản mới | Tài khoản phải qua BR-SG-01 và BR-SG-02; đạt thì gửi lệnh lần kế tiếp | SD-05 |
| AC-3 | Khoản của An không xử lý được | Tùng chọn Hủy | Khoản vay bị hủy trên core; An nhận thông báo | D-11, EX-08 |
| AC-4 | Tùng đang xử lý một khoản lỗi | Tùng sửa số tiền | Không cho; số tiền giải ngân phải bằng số trên hợp đồng | BR-DB-02 |
| AC-5 | Khoản bị lỗi khi tạo trên core, core đã phục hồi | Tùng bấm Thử lại | Gửi lại với cùng khóa idempotency | Q-17 |

### EP-07 Thông báo, nhật ký và quản trị

#### US-24 – Thông báo trạng thái

**Là** khách hàng, **tôi muốn** được báo mỗi khi hồ sơ đổi trạng thái **để** không phải gọi hỏi.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Hồ sơ của An | Hồ sơ chuyển sang có quyết định, có đề nghị, đã ký, đã giải ngân hoặc bị hủy | An nhận thông báo trong ứng dụng và SMS | F-13 |
| AC-2 | Hồ sơ bị từ chối | Gửi thông báo | Dùng mẫu đã duyệt, không nêu điểm, nội dung CIC hay mã rule | BR-GEN-03 |
| AC-3 | Hồ sơ chuyển thẩm định | Gửi thông báo | An được báo hồ sơ đang được xem xét và có kết quả trong 4 giờ làm việc | KPI-02 |

#### US-25 – Xem nhật ký kiểm toán

**Là** Pháp chế và Tuân thủ, **tôi muốn** xem toàn bộ bằng chứng của một khoản vay ở một chỗ **để** trả lời thanh tra nhanh.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Khoản vay của An đã giải ngân | Người dùng Pháp chế mở hồ sơ | Thấy dòng thời gian: các lần đồng ý, eKYC, báo cáo CIC, điểm, quyết định (phiên bản rule, mã khớp, người quyết định), hợp đồng, giải ngân | BR-GEN-02, KPI-09 |
| AC-2 | Nhật ký đã ghi | Bất kỳ ai sửa hoặc xóa một mục | Không có chức năng này; mọi thay đổi trạng thái là mục mới | C-09 |
| AC-3 | Người dùng Pháp chế xem nhật ký | Màn hình hiển thị | Số CCCD và số tài khoản bị che, chỉ còn 4 số cuối; không hiển thị ảnh sinh trắc học | C-08 |

#### US-26 – Thay đổi bộ rule có phê duyệt

**Là** Quản lý Rủi ro, **tôi muốn** đổi ngưỡng qua một bước phê duyệt có lưu vết **để** không phải gửi email phổ biến chính sách và biết hồ sơ nào theo phiên bản nào.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Bộ rule đang là RS-1.0 | Kinh doanh đề xuất nâng ngưỡng RF-05 từ 40% lên 45% | Tạo bản nháp RS-1.1 chờ Lan phê duyệt; RS-1.0 vẫn áp dụng | BR-GEN-04 |
| AC-2 | RS-1.1 chờ phê duyệt | Người dùng Kinh doanh bấm phê duyệt | Không cho | BR-GEN-04 |
| AC-3 | RS-1.1 chờ phê duyệt | Lan phê duyệt | RS-1.1 có hiệu lực từ lúc phê duyệt; quyết định sau đó lưu RS-1.1 | BR-GEN-04, BR-GEN-02 |
| AC-4 | RS-1.1 đã có hiệu lực | Ai đó mở RS-1.0 | Chỉ xem được, không sửa | BR-GEN-04 |

#### US-27 – Theo dõi hồ sơ mình giới thiệu

**Là** nhân viên bán hàng, **tôi muốn** biết hồ sơ của khách mình giới thiệu đang ở đâu **để** trả lời khách mà không phải hỏi thẩm định viên.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | An nhập mã giới thiệu `KHOA01` ở bước nộp hồ sơ | Khoa mở danh sách | Thấy hồ sơ của An với trạng thái hiện tại | F-18 |
| AC-2 | Hồ sơ của An bị từ chối | Khoa xem hồ sơ | Chỉ thấy trạng thái Từ chối, không thấy điểm, CIC hay mã rule | BR-GEN-03 |
| AC-3 | Có hồ sơ của nhân viên bán hàng khác | Khoa mở danh sách | Không thấy hồ sơ đó | – |

### EP-08 Dashboard KPI

#### US-28 – Xem dashboard KPI

**Là** Sponsor, **tôi muốn** thấy phễu, tỷ lệ duyệt và thời gian xử lý hằng ngày **để** biết LendFlow có đạt mục tiêu không.

| AC | Given | When | Then | Quy tắc |
| --- | --- | --- | --- | --- |
| AC-1 | Có dữ liệu hồ sơ | Sponsor mở dashboard | Thấy phễu từ bắt đầu đến giải ngân, tỷ lệ duyệt, TAT trung vị (KPI-01, KPI-02), tỷ lệ quyết định tự động (KPI-05), tỷ lệ giải ngân lỗi lần đầu (KPI-08) | F-15 |
| AC-2 | Sponsor chọn khoảng thời gian và kênh | Dashboard lọc | Mọi chỉ số tính lại theo bộ lọc | F-15 |
| AC-3 | Dashboard hiển thị | Sponsor xem thời điểm cập nhật | Dữ liệu cập nhật ít nhất mỗi ngày một lần | – |

Định nghĩa chỉ số và câu SQL sẽ làm ở giai đoạn 8.
