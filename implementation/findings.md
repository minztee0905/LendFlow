# PHÁT HIỆN KHI DỰNG PROTOTYPE

Những điểm tài liệu chưa nói rõ, lộ ra khi viết code. Mỗi điểm có đề xuất xử lý; điểm nào đã chốt thì ghi vào tài liệu gốc và nhật ký câu hỏi mở.

| Mã | Phần | Phát hiện | Đề xuất | Trạng thái |
| --- | --- | --- | --- | --- |
| PF-01 | D4 | Khi CIC lỗi (RF-07), D4 không biết dư nợ tại tổ chức khác. Nếu vẫn tính thì hạn mức hiện cho thẩm định viên cao hơn thực tế. | Không tính D4 khi nhóm CIC là Thiếu. SCR-11 hiện "Chưa tính, cần chạy lại CIC" và chỉ cho duyệt sau khi chạy lại. | Đã chốt, A-34 |
| PF-02 | D1, KO-05 | "Bị từ chối trong 30 ngày gần nhất" chưa rõ ngày thứ 30 được nộp lại hay chưa. | Chặn khi chưa đủ 30 ngày; từ ngày thứ 30 được nộp lại. | Đã chốt, A-35 |
| PF-03 | D1, KO-01 | Tuổi tại ngày đáo hạn tính theo tuổi tròn hay tuổi lẻ chưa ghi. | Tính tuổi tròn: 60 tuổi 11 tháng tại ngày đáo hạn vẫn đạt. | Đã chốt, A-36 |
