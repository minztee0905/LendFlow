# BỐI CẢNH PHÁP LÝ (REGULATORY CONTEXT)

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Đã đối chiếu với văn bản hợp nhất trên Cổng Thông tin điện tử Chính phủ và trang của NHNN, cập nhật đến 06/12/2026. Chưa được bộ phận Pháp chế xác nhận.

---

## 1. Mục đích

Tài liệu liệt kê các văn bản pháp luật chi phối luồng khởi tạo khoản vay, để biết **văn bản nào ảnh hưởng đến bước nào** và đưa các ràng buộc vào thiết kế To-Be và decision table.

Cột **Độ tin cậy**:

- **Văn bản gốc:** đã đọc nội dung trong văn bản hợp nhất hoặc trên trang chính thức của cơ quan ban hành.
- **Nguồn thứ cấp:** chỉ đọc được qua bài phân tích; cần đối chiếu thêm trước khi dùng làm business rule.

## 2. Danh mục văn bản

| Mã | Văn bản | Hiệu lực | Nội dung liên quan đến LendFlow | Độ tin cậy |
| --- | --- | --- | --- | --- |
| REG-01 | Luật Các tổ chức tín dụng số 32/2024/QH15, sửa đổi bởi các Luật số 43/2024/QH15, 96/2025/QH15, 142/2025/QH15 và 23/2026/QH16 | 01/07/2024 | Điều 102: tổ chức tín dụng phải có thông tin về mục đích sử dụng vốn và khả năng tài chính của khách hàng trước khi cấp tín dụng; khoản 2 Điều 102 là căn cứ của khái niệm "khoản cho vay có mức giá trị nhỏ" | Văn bản gốc cho danh sách luật sửa đổi; nguồn thứ cấp cho nội dung Điều 102 |
| REG-02 | Thông tư 39/2016/TT-NHNN về hoạt động cho vay, sửa đổi bởi Thông tư 06/2023, 10/2023, 12/2024, 52/2025 và 29/2026/TT-NHNN (ban hành 30/06/2026) | Bản sửa đổi gần nhất: 15/08/2026 | Xem mục 3 | Văn bản gốc (văn bản hợp nhất 86/VBHN-NHNN) |
| REG-03 | Thông tư 43/2016/TT-NHNN về cho vay tiêu dùng của công ty tài chính, sửa đổi bởi Thông tư 18/2019/TT-NHNN | 01/01/2020 (bản sửa đổi) | Điều 3 khoản 1: tổng dư nợ cho vay tiêu dùng của công ty tài chính đối với một khách hàng không vượt quá 100.000.000 đồng, trừ khoản vay mua ô tô dùng chính ô tô đó làm tài sản bảo đảm. Chưa xác nhận được thông tư này có bị sửa đổi sau năm 2019 hay không (Q-01) | Văn bản gốc (văn bản hợp nhất 39/VBHN-NHNN năm 2019) |
| REG-04 | Thông tư 15/2023/TT-NHNN về hoạt động thông tin tín dụng, sửa đổi bởi Thông tư 46/2026/TT-NHNN (ban hành 09/09/2026) | 01/01/2025; bản sửa đổi 01/11/2026 | Điều 12 khoản 3: tổ chức tín dụng được cung cấp dịch vụ thông tin tín dụng trên cơ sở hợp đồng với CIC. Điều 12 khoản 7: sự đồng ý của khách hàng vay là bắt buộc khi cung cấp thông tin cho tổ chức tự nguyện, tổ chức nước ngoài và tổ chức khác, phải thể hiện rõ ràng, cụ thể, in hoặc sao chép được, kể cả dạng điện tử. Thông tư không đặt yêu cầu đồng ý riêng khi tổ chức tín dụng tra cứu | Văn bản gốc (văn bản hợp nhất 104/VBHN-NHNN) |
| REG-05 | Luật Giao dịch điện tử số 20/2023/QH15, sửa đổi bởi Luật Dữ liệu số 60/2024/QH15, Luật An ninh mạng số 116/2025/QH15, Luật Chuyển đổi số số 148/2025/QH15 và Luật số 20/2026/QH16 (hiệu lực 01/03/2027) | 01/07/2024 | Hợp đồng điện tử là hợp đồng được thiết lập dưới dạng thông điệp dữ liệu; là căn cứ cho hợp đồng tín dụng điện tử (Thông tư 39, Điều 32e) | Văn bản gốc (văn bản hợp nhất năm 2026 của Văn phòng Quốc hội) |
| REG-06 | Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 | 01/01/2026 | Điều 27 khoản 1: không dùng thông tin tín dụng của chủ thể dữ liệu để chấm điểm, xếp hạng tín dụng khi chưa có sự đồng ý của họ; chỉ thu thập dữ liệu cần thiết; thông báo cho chủ thể dữ liệu khi thông tin bị lộ, mất. Văn bản hướng dẫn chi tiết chưa được xác minh (Q-20) | Văn bản gốc (trang NHNN) |
| REG-07 | Luật Phòng, chống rửa tiền số 14/2022/QH15, sửa đổi bởi Luật số 23/2026/QH16 (hiệu lực 01/12/2026) | 01/03/2023 | Điều 9: tổ chức tài chính phải nhận biết khách hàng khi khách hàng lần đầu thiết lập quan hệ; Điều 10: thông tin nhận biết khách hàng | Văn bản gốc (văn bản hợp nhất năm 2026 của Văn phòng Quốc hội) |

## 3. Thông tư 39/2016 áp dụng cho LendFlow thế nào

**Quan hệ với Thông tư 43/2016.** Điều 5 khoản 2 điểm g Thông tư 39/2016 xếp "hoạt động cho vay tiêu dùng của công ty tài chính" vào nhóm thực hiện theo văn bản riêng, tức Thông tư 43/2016. Thông tư 39/2016 chỉ áp dụng cho những nội dung Thông tư 43/2016 không quy định hoặc dẫn chiếu sang. Vì vậy ngưỡng "khoản cho vay có mức giá trị nhỏ" 400 triệu đồng của Thông tư 29/2026 không thay thế giới hạn 100 triệu đồng trong Thông tư 43/2016.

**Cho vay bằng phương tiện điện tử (Mục 3).** Sau Thông tư 29/2026, các điều còn hiệu lực là 32a, 32b, 32d, 32đ, 32e; Điều 32c và 32h bị bãi bỏ bởi Điều 8 Thông tư 29/2026; Điều 32g đã bị bãi bỏ từ Thông tư 12/2024.

| Điều | Nội dung | Ảnh hưởng thiết kế |
| --- | --- | --- |
| 32a khoản 2–3 | Hệ thống cho vay điện tử đạt an toàn thông tin cấp độ 3 trở lên; lưu trữ, sao lưu dữ liệu để phục vụ tra soát, khiếu nại, cung cấp cho cơ quan quản lý | Yêu cầu phi chức năng, nhật ký kiểm toán |
| 32b khoản 1 | Nhận biết và xác minh khách hàng như khi mở tài khoản thanh toán theo quy định của NHNN; có biện pháp chống mạo danh và xác nhận khách hàng đã định danh đồng ý với thỏa thuận cho vay; lưu trữ dữ liệu sinh trắc học, hình ảnh, bản ghi, số điện thoại giao dịch và nhật ký giao dịch | eKYC, ký hợp đồng, lưu trữ |
| 32b khoản 2 | Khách hàng đã có quan hệ và đã được định danh thì tổ chức tín dụng tự chọn cách xác minh phù hợp với thông tin đã biết | Khách hàng cũ có thể đi luồng eKYC rút gọn |
| 32đ | Phân định trách nhiệm cá nhân, bộ phận xây dựng và vận hành hệ thống thẩm định, quyết định cho vay | Lưu phiên bản rule và người phê duyệt rule |
| 32e | Hợp đồng điện tử theo pháp luật giao dịch điện tử, tối thiểu có các nội dung tại Điều 23 | Mẫu hợp đồng |
| 23 khoản 4 điểm b | Khi dùng hợp đồng theo mẫu: cung cấp đầy đủ thông tin cho khách hàng trước khi giao kết và có xác nhận của khách hàng | Màn hình đề nghị khoản vay |

## 4. Ràng buộc rút ra cho thiết kế

| Mã | Ràng buộc | Căn cứ | Bước bị ảnh hưởng |
| --- | --- | --- | --- |
| C-01 | Chỉ giải ngân cho khách hàng đã được nhận biết và xác minh theo quy định mở tài khoản thanh toán, có đối chiếu sinh trắc học | REG-02 Điều 32b; REG-07 Điều 9 | eKYC, Giải ngân |
| C-02 | Phải có sự đồng ý rõ ràng, lưu được bằng chứng, trước khi dùng thông tin tín dụng để chấm điểm và trước khi xử lý dữ liệu sinh trắc học | REG-06 Điều 27; yêu cầu với dữ liệu sinh trắc học chưa đối chiếu (Q-20) | Nộp hồ sơ, eKYC, Tra CIC |
| C-03 | Phải có thông tin về mục đích vay và khả năng tài chính trước khi quyết định, kể cả khi quyết định tự động | REG-01 Điều 102 | Chấm điểm, Quyết định |
| C-04 | Tổng dư nợ vay tiêu dùng của một khách hàng tại Lumen không vượt 100 triệu đồng | REG-03 Điều 3 khoản 1 | Quyết định |
| C-05 | Hợp đồng điện tử ghi nhận được ai ký, ký lúc nào, phiên bản nội dung nào, và xác nhận khách hàng đã định danh đồng ý | REG-02 Điều 32b, 32e; REG-05 | Ký hợp đồng |
| C-06 | Khách hàng được cung cấp đầy đủ thông tin hợp đồng mẫu trước khi ký và xác nhận đã nhận đủ thông tin | REG-02 Điều 23 khoản 4 | Ký hợp đồng |
| C-07 | Giải ngân vào tài khoản chính chủ của người vay | Giả định A-07, chưa có căn cứ | Giải ngân |
| C-08 | Lưu trữ dữ liệu sinh trắc học, bản ghi, nhật ký giao dịch; hệ thống đạt an toàn thông tin cấp độ 3 | REG-02 Điều 32a, 32b | Toàn luồng |
| C-09 | Mỗi quyết định tự động truy được về rule và người chịu trách nhiệm về rule đó | REG-02 Điều 32đ | Quyết định |

## 5. Nguồn

Văn bản gốc:

- Văn bản hợp nhất Thông tư 39/2016 (86/VBHN-NHNN, 2026): [datafiles.chinhphu.vn](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/86-vbhn-nhnn.pdf)
- Văn bản hợp nhất Thông tư 43/2016 (39/VBHN-NHNN, 2019): [luatvietnam.vn](https://luatvietnam.vn/tai-chinh/van-ban-hop-nhat-39-vbhn-nhnn-ngan-hang-nha-nuoc-viet-nam-179725-d5.html); Thông tư 18/2019: [Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-18-2019-tt-nhnn-29996.htm)
- Văn bản hợp nhất Thông tư 15/2023 (104/VBHN-NHNN, 2026): [datafiles.chinhphu.vn](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/9/104-vbhn-nhnn.signed.pdf)
- Văn bản hợp nhất Luật Giao dịch điện tử (2026): [datafiles.chinhphu.vn](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/10/154-vbhn-vpqh.signed.pdf)
- Văn bản hợp nhất Luật Phòng, chống rửa tiền (2026): [datafiles.chinhphu.vn](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/10/159-vbhn-vpqh.signed.pdf)
- Luật Bảo vệ dữ liệu cá nhân 2025: [NHNN – triển khai thi hành luật](https://sbv.gov.vn/en/w/tri%E1%BB%83n-khai-thi-h%C3%A0nh-lu%E1%BA%ADt-b%E1%BA%A3o-v%E1%BB%87-d%E1%BB%AF-li%E1%BB%87u-c%C3%A1-nh%C3%A2n-1)

Nguồn thứ cấp:

- Điều 102 Luật Các tổ chức tín dụng 2024: [luatvietnam.vn – điểm mới](https://luatvietnam.vn/linh-vuc-khac/diem-moi-dang-chu-y-cua-luat-cac-to-chuc-tin-dung-2024-883-96694-article.html)
- Thông tư 29/2026 (tóm tắt nội dung): [Hiệp hội Ngân hàng Việt Nam](https://vnba.org.vn/vi/ngan-hang-nha-nuoc-ban-hanh-thong-tu-29-2026-tt-nhnn-quy-dinh-ve-hoat-dong-cho-vay-22478.htm)
