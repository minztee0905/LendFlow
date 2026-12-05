# BỐI CẢNH PHÁP LÝ (REGULATORY CONTEXT)

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

**Trạng thái:** Rà soát sơ bộ cho giai đoạn khảo sát, cập nhật đến 12/2026. Chưa được bộ phận Pháp chế xác nhận.

---

## 1. Mục đích

Tài liệu liệt kê các văn bản pháp luật chi phối luồng khởi tạo khoản vay. Mục tiêu ở giai đoạn này là biết **văn bản nào ảnh hưởng đến bước nào** để đưa đúng người (Pháp chế, Tuân thủ, An toàn thông tin) vào khảo sát và không bỏ sót ràng buộc khi thiết kế To-Be. Nội dung điều khoản chi tiết sẽ được đối chiếu ở giai đoạn xây dựng business rule.

Cột **Độ tin cậy** cho biết nguồn đã dùng:

- **Văn bản gốc:** đã xem văn bản trên cổng chính thức.
- **Nguồn thứ cấp:** mới đọc qua bài phân tích hoặc tin tức; phải đối chiếu văn bản gốc trước khi viết rule.

## 2. Danh mục văn bản

| Mã | Văn bản | Hiệu lực | Ảnh hưởng đến LendFlow | Độ tin cậy |
| --- | --- | --- | --- | --- |
| REG-01 | Luật Các tổ chức tín dụng số 32/2024/QH15 | 01/07/2024 | Công ty tài chính chuyên ngành là tổ chức tín dụng phi ngân hàng được cấp tín dụng tiêu dùng; phải thẩm định mục đích sử dụng vốn và khả năng tài chính của khách hàng trước khi cho vay | Nguồn thứ cấp |
| REG-02 | Thông tư 39/2016/TT-NHNN về hoạt động cho vay, sửa đổi bởi Thông tư 06/2023/TT-NHNN và Thông tư 29/2026/TT-NHNN | Bản sửa đổi gần nhất: 15/08/2026 | Khung chung cho vay: hồ sơ, thẩm định, hợp đồng, cho vay bằng phương tiện điện tử. Thông tư 29/2026 nâng ngưỡng khoản vay giá trị nhỏ lên 400 triệu đồng và bãi bỏ Điều 32c, 32h do Thông tư 06/2023 bổ sung | Nguồn thứ cấp |
| REG-03 | Thông tư 43/2016/TT-NHNN về cho vay tiêu dùng của công ty tài chính, sửa đổi bởi Thông tư 18/2019/TT-NHNN | 01/01/2020 (bản sửa đổi) | Quy định riêng cho công ty tài chính: tổng dư nợ cho vay tiêu dùng của một khách hàng không vượt quá 100 triệu đồng (trừ vay mua ô tô) theo văn bản hợp nhất 2019; nghĩa vụ công khai thông tin khoản vay. Chưa xác nhận giới hạn này có thay đổi sau Thông tư 29/2026 hay không (Q-01) | Nguồn thứ cấp |
| REG-04 | Thông tư 15/2023/TT-NHNN về hoạt động thông tin tín dụng của NHNN, sửa đổi bởi Thông tư 46/2026/TT-NHNN | 01/01/2025; sửa đổi 09/2026 | Tra cứu và báo cáo dữ liệu cho CIC; trách nhiệm bảo mật thông tin tín dụng; vi phạm có thể bị tạm dừng khai thác CIC | Nguồn thứ cấp |
| REG-05 | Luật Giao dịch điện tử số 20/2023/QH15 (đã được sửa đổi bởi các luật năm 2024–2025) | 01/07/2024 | Giá trị pháp lý của hợp đồng tín dụng điện tử và chữ ký điện tử; yêu cầu lưu trữ thông điệp dữ liệu | Nguồn thứ cấp |
| REG-06 | Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP | 01/01/2026 | Sự đồng ý xử lý dữ liệu cá nhân (bao gồm dữ liệu sinh trắc học, dữ liệu tín dụng); Điều 27 về trách nhiệm trong lĩnh vực tài chính, ngân hàng, thông tin tín dụng | Nguồn thứ cấp |
| REG-07 | Luật Phòng, chống rửa tiền số 14/2022/QH15 | 01/03/2023 | Nhận biết khách hàng, kiểm tra danh sách đen và danh sách cảnh báo trước khi thiết lập quan hệ | Nguồn thứ cấp |

## 3. Ràng buộc rút ra cho thiết kế

Các ràng buộc dưới đây được giữ ở mức nguyên tắc. Mỗi ràng buộc sẽ trở thành business rule có mã sau khi đối chiếu văn bản gốc.

| Mã | Ràng buộc | Văn bản | Bước bị ảnh hưởng |
| --- | --- | --- | --- |
| C-01 | Chỉ giải ngân khi khách hàng đã được định danh, có đối chiếu sinh trắc học với dữ liệu CCCD gắn chip | REG-02, REG-07 | eKYC, Giải ngân |
| C-02 | Phải có sự đồng ý rõ ràng, lưu được bằng chứng, trước khi tra CIC và trước khi xử lý dữ liệu sinh trắc học | REG-04, REG-06 | Nộp hồ sơ, eKYC, Tra CIC |
| C-03 | Phải thẩm định khả năng trả nợ trước khi quyết định cho vay, kể cả khi quyết định tự động | REG-01, REG-02 | Chấm điểm, Quyết định |
| C-04 | Tổng dư nợ vay tiêu dùng của một khách hàng tại Lumen không vượt giới hạn của công ty tài chính | REG-03 | Quyết định |
| C-05 | Hợp đồng điện tử phải ghi nhận được ai ký, ký lúc nào, phiên bản nội dung nào, và được lưu trữ | REG-05 | Ký hợp đồng |
| C-06 | Khách hàng phải được công khai lãi suất, chi phí và lịch trả nợ trước khi ký | REG-02, REG-03 | Ký hợp đồng |
| C-07 | Giải ngân vào tài khoản chính chủ của người vay | Giả định A-07, cần đối chiếu REG-02 | Giải ngân |

## 4. Việc cần làm ở các giai đoạn sau

- Đối chiếu văn bản gốc và văn bản hợp nhất mới nhất cho REG-02, REG-03, REG-04 trước khi viết decision table.
- Xác định những yêu cầu về cho vay bằng phương tiện điện tử còn hiệu lực sau Thông tư 29/2026 (Q-02).
- Câu hỏi pháp lý còn mở được theo dõi trong [Nhật ký câu hỏi mở](open-questions-log.md), nhóm 3.1.

## 5. Nguồn

- Luật Các tổ chức tín dụng 2024: [thuvienphapluat.vn](https://thuvienphapluat.vn/van-ban/Tien-te-Ngan-hang/Luat-Cac-to-chuc-tin-dung-32-2024-QH15-577203.aspx), [luatvietnam.vn – điểm mới](https://luatvietnam.vn/linh-vuc-khac/diem-moi-dang-chu-y-cua-luat-cac-to-chuc-tin-dung-2024-883-96694-article.html)
- Thông tư 29/2026/TT-NHNN: [Hiệp hội Ngân hàng Việt Nam](https://vnba.org.vn/vi/ngan-hang-nha-nuoc-ban-hanh-thong-tu-29-2026-tt-nhnn-quy-dinh-ve-hoat-dong-cho-vay-22478.htm), [VietnamPlus](https://www.vietnamplus.vn/khoan-vay-nho-duoc-nang-han-muc-len-400-trieu-dong-tu-ngay-158-post1121855.vnp), [văn bản hợp nhất 86/VBHN-NHNN](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/86-vbhn-nhnn.pdf)
- Thông tư 06/2023/TT-NHNN về cho vay bằng phương tiện điện tử: [NHNN giải đáp vướng mắc – thuvienphapluat.vn](https://thuvienphapluat.vn/chinh-sach-phap-luat-moi/vn/ho-tro-phap-luat/chinh-sach-moi/55758/nhnn-giai-dap-vuong-mac-ve-cho-vay-bang-phuong-thuc-dien-tu)
- Thông tư 43/2016 và 18/2019: [Thông tư 18/2019 – Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-18-2019-tt-nhnn-29996.htm), [Văn bản hợp nhất 39/VBHN-NHNN](https://luatvietnam.vn/tai-chinh/van-ban-hop-nhat-39-vbhn-nhnn-ngan-hang-nha-nuoc-viet-nam-179725-d5.html)
- Thông tư 15/2023/TT-NHNN: [luatvietnam.vn](https://luatvietnam.vn/tai-chinh/thong-tu-15-2023-tt-nhnn-ve-hoat-dong-thong-tin-tin-dung-cua-ngan-hang-nha-nuoc-281736-d1.html), [văn bản hợp nhất 104/VBHN-NHNN](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/9/104-vbhn-nhnn.signed.pdf)
- Luật Giao dịch điện tử 2023: [thuvienphapluat.vn](https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Luat-Giao-dich-dien-tu-2023-20-2023-QH15-513347.aspx), [văn bản hợp nhất 154/VBHN-VPQH](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/10/154-vbhn-vpqh.signed.pdf)
- Luật Phòng, chống rửa tiền 2022: [thuvienphapluat.vn](https://thuvienphapluat.vn/van-ban/Tien-te-Ngan-hang/Luat-Phong-chong-rua-tien-2022-519327.aspx), [văn bản hợp nhất 159/VBHN-VPQH](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/10/159-vbhn-vpqh.signed.pdf)
- Luật Bảo vệ dữ liệu cá nhân 2025: [thuvienphapluat.vn](https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Luat-Bao-ve-du-lieu-ca-nhan-2025-91-2025-QH15-625628.aspx), [NHNN – triển khai thi hành luật](https://sbv.gov.vn/en/w/tri%E1%BB%83n-khai-thi-h%C3%A0nh-lu%E1%BA%ADt-b%E1%BA%A3o-v%E1%BB%87-d%E1%BB%AF-li%E1%BB%87u-c%C3%A1-nh%C3%A2n-1)
