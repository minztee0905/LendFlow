# PHÁT HIỆN KHI DỰNG PROTOTYPE

Những điểm tài liệu chưa nói rõ, lộ ra khi viết code. Mỗi điểm có đề xuất xử lý; điểm nào đã chốt thì ghi vào tài liệu gốc và nhật ký câu hỏi mở.

| Mã | Phần | Phát hiện | Đề xuất | Trạng thái |
| --- | --- | --- | --- | --- |
| PF-01 | D4 | Khi CIC lỗi (RF-07), D4 không biết dư nợ tại tổ chức khác. Nếu vẫn tính thì hạn mức hiện cho thẩm định viên cao hơn thực tế. | Không tính D4 khi nhóm CIC là Thiếu. SCR-11 hiện "Chưa tính, cần chạy lại CIC" và chỉ cho duyệt sau khi chạy lại. | Đã chốt, A-34 |
| PF-02 | D1, KO-05 | "Bị từ chối trong 30 ngày gần nhất" chưa rõ ngày thứ 30 được nộp lại hay chưa. | Chặn khi chưa đủ 30 ngày; từ ngày thứ 30 được nộp lại. | Đã chốt, A-35 |
| PF-03 | D1, KO-01 | Tuổi tại ngày đáo hạn tính theo tuổi tròn hay tuổi lẻ chưa ghi. | Tính tuổi tròn: 60 tuổi 11 tháng tại ngày đáo hạn vẫn đạt. | Đã chốt, A-36 |
| PF-04 | US-08, tích hợp | OTP đồng ý tra CIC cần gửi SMS, nhưng danh sách tích hợp INT-01 đến INT-07 không có kênh SMS; OTP ký hợp đồng thì nhà cung cấp ký điện tử tự gửi. Bảng `notification` cũng có kênh `SMS` mà không có hệ thống nào gửi. | Thêm INT-08 SMS gateway dùng cho OTP đồng ý CIC và thông báo SMS. Prototype tạm lưu OTP ở `proto.otp_challenge`, mã cố định 123456. | Đã chốt, A-37 |
| PF-05 | BR-GEN-03 | Quy tắc nói khách chỉ nhận thông báo theo mẫu đã duyệt, nhưng chưa có danh sách mẫu. | Thêm danh sách mẫu TB-01 đến TB-09 (nộp hồ sơ, cần đồng ý CIC, từ chối, đã duyệt, chuyển thẩm định, đã ký, đã giải ngân, OTP, giải ngân chậm) vào đặc tả màn hình. Prototype dùng danh sách này ở `src/lib/lendflow/templates.ts`. | Đã chốt, A-38 |
| PF-06 | BR-EL-02 | Chỉ biết khách là ai sau khi eKYC đạt, nên hồ sơ thứ hai của cùng khách chỉ bị phát hiện lúc đó. Tài liệu chưa nói hồ sơ thứ hai xử lý thế nào. | Đóng hồ sơ thứ hai ở trạng thái Bỏ ngang (ABANDONED), báo khách "Bạn đang có hồ sơ khác" và không tính là bị từ chối (BR-EL-04). | Đã chốt, A-39 |
