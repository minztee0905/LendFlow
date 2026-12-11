// Danh mục dùng ở web nội bộ. Mã lý do quyết định thủ công là đề xuất PF-07 (BR-CR-09).

export const REFER_REASONS: Record<string, string> = {
  "RF-01": "Trùng thiết bị hoặc số điện thoại",
  "RF-02": "Nợ cần chú ý (CIC nhóm 2)",
  "RF-03": "Chưa có lịch sử tín dụng",
  "RF-04": "Nhóm điểm C hoặc D",
  "RF-05": "DTI sau vay trên 40%",
  "RF-06": "Số tiền trên 50 triệu",
  "RF-07": "Thiếu kết quả CIC hoặc điểm",
};

export const APPROVE_REASONS: Record<string, string> = {
  "MA-01": "Đã xem lý do chuyển, hồ sơ đủ điều kiện",
  "MA-02": "Duyệt thấp hơn đề nghị để phù hợp khả năng trả nợ",
  "MA-03": "Đã xác minh dấu hiệu trùng lặp là hợp lệ",
  "MA-04": "Nợ cần chú ý hoặc thiếu lịch sử đã được giải thích hợp lý",
};

export const REJECT_REASONS: Record<string, string> = {
  "MR-01": "Nghi ngờ gian lận hoặc mạo danh",
  "MR-02": "Khả năng trả nợ không đủ",
  "MR-03": "Lịch sử tín dụng chưa đủ tin cậy",
  "MR-04": "Thông tin hồ sơ không nhất quán",
};
