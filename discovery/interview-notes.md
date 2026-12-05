# BIÊN BẢN PHỎNG VẤN GIẢ LẬP (INTERVIEW NOTES)

**Dự án:** LendFlow

**Lưu ý:** Toàn bộ câu trả lời là giả lập để phục vụ phân tích. Con số trong câu trả lời được ghi thành giả định có mã (A-xx) trong [Nhật ký câu hỏi mở](open-questions-log.md).

Mỗi câu hỏi gồm: câu trả lời giả lập, nhận định của BA, và yêu cầu sơ bộ (REQ) nếu có. REQ ở đây là ghi nhận ban đầu, sẽ được viết lại thành user story ở giai đoạn backlog.

---

## 1. Sponsor – Giám đốc Khối Bán lẻ

**SP-Q01:** Vấn đề lớn nhất hiện nay là gì?

**Trả lời:** Chậm. Khách nộp hồ sơ hôm nay thì trung bình gần 4 ngày sau mới nhận tiền. Trong lúc đó các ứng dụng của đối thủ báo kết quả trong ngày, nên khách đã được duyệt ở chỗ chúng tôi vẫn bỏ đi.

**Nhận định BA:** Thời gian xử lý là vấn đề số một và gắn trực tiếp với tỷ lệ bỏ ngang. Cần đo TAT theo từng bước để biết thời gian mất ở đâu, không chỉ đo tổng.

**REQ-01:** Hệ thống ghi nhận thời điểm vào và ra của từng trạng thái hồ sơ để tính TAT theo từng bước.

---

**SP-Q03:** Có chấp nhận đánh đổi tỷ lệ duyệt lấy nợ xấu tăng không?

**Trả lời:** Không muốn nợ xấu tăng. Tôi muốn duyệt nhanh hơn cho những khách mà hiện nay chúng tôi vẫn duyệt, chứ không phải nới chính sách. Tỷ lệ quá hạn sớm phải giữ ở mức hiện tại.

**Nhận định BA:** Mục tiêu là tự động hóa chính sách hiện có, không thay đổi khẩu vị rủi ro. Cần một KPI rủi ro làm "hàng rào" bên cạnh KPI tốc độ (KPI-07).

---

## 2. Quản lý Rủi ro tín dụng

**RK-Q02:** Những trường hợp nào chắc chắn từ chối?

**Trả lời:** Khách dưới 20 tuổi hoặc quá 60 tuổi khi khoản vay đáo hạn, thu nhập dưới 5 triệu đồng/tháng, đang có nợ nhóm 3 trở lên trên CIC, hoặc đang có nợ quá hạn tại Lumen. Những hồ sơ này thẩm định viên vẫn phải mở ra xem, mất thời gian vô ích.

**Nhận định BA:** Có một nhóm rule loại trừ (knock-out) rõ ràng, có thể tự động hóa hoàn toàn. Các ngưỡng cụ thể sẽ được đưa vào decision table và cần Rủi ro xác nhận (A-10).

**REQ-02:** Hệ thống tự động từ chối hồ sơ vi phạm rule loại trừ và lưu rule nào đã dẫn tới từ chối.

---

**RK-Q06:** Hồ sơ nào bắt buộc phải có người thẩm định?

**Trả lời:** Hồ sơ có điểm nằm ở vùng giữa, hồ sơ có dấu hiệu bất thường như số điện thoại đã dùng cho người khác, hoặc khoản vay trên 50 triệu. Điểm cao và khoản nhỏ thì nên cho máy duyệt.

**Nhận định BA:** Quyết định có ba nhánh: tự động duyệt, tự động từ chối, chuyển thẩm định. Ngưỡng điểm và ngưỡng số tiền phải cấu hình được vì sẽ thay đổi theo kết quả theo dõi rủi ro.

**REQ-03:** Hệ thống phân luồng hồ sơ thành ba nhánh theo rule và ngưỡng do Rủi ro cấu hình; mỗi hồ sơ chuyển thẩm định phải ghi rõ lý do chuyển.

---

**RK-Q07:** Ai được thay đổi rule?

**Trả lời:** Chỉ phòng Rủi ro, và mỗi lần đổi phải có trưởng phòng duyệt. Khi xem lại một khoản vay cũ, chúng tôi cần biết lúc đó áp dụng phiên bản chính sách nào.

**Nhận định BA:** Rule cần có phiên bản và ngày hiệu lực; mỗi quyết định phải lưu phiên bản rule đã dùng.

**REQ-04:** Mỗi quyết định tín dụng lưu phiên bản bộ rule và điểm tín dụng tại thời điểm quyết định.

---

## 3. Thẩm định viên

**UW-Q01:** Các bước xử lý một hồ sơ và thời gian mỗi bước?

**Trả lời:** Mở hồ sơ, xem ảnh giấy tờ khoảng 5 phút; tra CIC trên cổng riêng rồi chép kết quả vào hồ sơ khoảng 10 phút; gọi điện cho khách và nơi làm việc khoảng 15 phút nếu gọi được ngay; ghi đề xuất khoảng 10 phút. Tổng khoảng 40 phút cho một hồ sơ suôn sẻ. Nhưng 3 trên 10 hồ sơ phải yêu cầu khách bổ sung, nên phải chờ thêm 1–2 ngày.

**Nhận định BA:** Tra CIC và chép kết quả là việc thuần thủ công, tự động hóa được ngay. Bổ sung giấy tờ là điểm chờ lớn nhất (A-05, A-06).

**REQ-05:** Hệ thống tự động tra CIC và hiển thị kết quả trong hồ sơ, không yêu cầu nhập lại.

---

**UW-Q04:** Dấu hiệu nghi ngờ gian lận?

**Trả lời:** Ảnh CCCD bị chỉnh sửa, ảnh chân dung không khớp, cùng một số điện thoại hoặc tài khoản ngân hàng dùng cho nhiều hồ sơ khác tên. Hiện chúng tôi chỉ nhìn bằng mắt.

**Nhận định BA:** eKYC với đối chiếu chip CCCD và sinh trắc học giải quyết phần giấy tờ giả. Phần trùng số điện thoại hoặc tài khoản cần rule kiểm tra trùng lặp nội bộ.

**REQ-06:** Hệ thống cảnh báo khi số điện thoại, số tài khoản nhận tiền hoặc thiết bị đã gắn với hồ sơ của người khác.

---

## 4. Pháp chế và Tuân thủ

**LG-Q01:** Bước nào bắt buộc phải có sự đồng ý của khách hàng?

**Trả lời:** Ít nhất ba lần: đồng ý xử lý dữ liệu cá nhân, bao gồm dữ liệu sinh trắc học, trước eKYC; đồng ý cho tra cứu thông tin tín dụng trước khi tra CIC; và chấp thuận điều khoản hợp đồng khi ký. Mỗi lần phải lưu được nội dung khách đã đồng ý và thời điểm đồng ý.

**Nhận định BA:** Đồng ý là dữ liệu có cấu trúc, gắn với phiên bản văn bản. Thứ tự bước trong luồng bị ràng buộc bởi các lần đồng ý này (C-02).

**REQ-07:** Hệ thống lưu từng lần đồng ý của khách hàng gồm loại đồng ý, phiên bản nội dung, thời điểm và kênh; không thực hiện bước phía sau nếu chưa có đồng ý tương ứng.

---

**LG-Q06:** Khi từ chối, được nói gì với khách hàng?

**Trả lời:** Thông báo kết quả từ chối, không tiết lộ chi tiết điểm tín dụng hay nội dung CIC qua kênh trực tuyến. Khách có thể tự tra thông tin tín dụng của mình qua kênh của CIC. Cần Pháp chế duyệt mẫu thông báo.

**Nhận định BA:** Cần tách lý do từ chối nội bộ (chi tiết) và thông điệp cho khách hàng (chuẩn hóa). Quy định cụ thể cần xác nhận (Q-05).

---

## 5. Vận hành giải ngân

**OP-Q01:** Hiện giải ngân thế nào?

**Trả lời:** Sau khi hợp đồng ký xong, hồ sơ về bộ phận vận hành. Chúng tôi lập lệnh chuyển khoản theo lô hai lần mỗi ngày, lúc 10 giờ và 15 giờ. Khoảng 2% lệnh bị lỗi do sai số tài khoản hoặc tên chủ tài khoản không khớp, phải gọi khách để sửa.

**Nhận định BA:** Hai mốc giải ngân theo lô làm TAT tăng thêm tới nửa ngày. Lỗi sai tài khoản có thể chặn từ đầu bằng cách kiểm tra tên chủ tài khoản trước khi ký hợp đồng (A-08).

**REQ-08:** Hệ thống xác minh tên chủ tài khoản nhận tiền trùng với tên đã định danh trước khi cho phép ký hợp đồng.

**REQ-09:** Hệ thống gửi lệnh giải ngân ngay khi hợp đồng có hiệu lực và quản lý trạng thái giải ngân (chờ, thành công, lỗi, đã xử lý lại) với hàng đợi cho lệnh lỗi.

---

## 6. Sales

**SL-Q01:** Khách hay bỏ ngang ở đâu?

**Trả lời:** Hai chỗ. Thứ nhất là lúc phải chụp gửi lại giấy tờ vì ảnh mờ hoặc thiếu sao kê lương. Thứ hai là sau khi được duyệt nhưng phải hẹn ngày ký hợp đồng; nhiều khách lúc đó đã vay được ở chỗ khác.

**Nhận định BA:** Hai điểm bỏ ngang khớp với hai điểm chờ lớn nhất. Ký hợp đồng điện tử ngay sau khi duyệt loại bỏ được điểm thứ hai (A-03).

**REQ-10:** Khách hàng nhận kết quả và ký hợp đồng điện tử ngay trên ứng dụng mà không cần hẹn gặp.

---

## 7. CNTT và An toàn thông tin

**IT-Q02:** Lumen đã có đối tác tích hợp nào chưa?

**Trả lời:** Đã kết nối CIC qua cổng của CIC nhưng thẩm định viên tra thủ công. Core banking có API tạo khoản vay. Chưa có nhà cung cấp eKYC và chữ ký điện tử; đang so sánh hai nhà cung cấp. Giải ngân đi qua một ngân hàng đối tác có API chuyển tiền.

**Nhận định BA:** API spec cần viết theo hướng trung lập với nhà cung cấp eKYC và chữ ký điện tử (A-11). Cần quy tắc thống nhất cho timeout, retry và chống gọi trùng ở mọi tích hợp.

**REQ-11:** Mọi tích hợp ra bên ngoài phải ghi log yêu cầu và phản hồi (đã che dữ liệu nhạy cảm) và chống xử lý trùng khi gọi lại.
