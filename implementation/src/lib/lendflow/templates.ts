// Mẫu thông báo đã duyệt (BR-GEN-03): khách chỉ nhận nội dung trong danh sách này, không có điểm, CIC hay mã rule.
export const TEMPLATES = {
  "TB-01": "Hồ sơ của bạn đã được nộp, Lumen đang xét duyệt.",
  "TB-02": "Vui lòng đồng ý cho Lumen tra cứu thông tin tín dụng để tiếp tục.",
  "TB-03": "Rất tiếc, Lumen chưa thể cấp khoản vay cho bạn lúc này.",
  "TB-04": "Khoản vay của bạn đã được duyệt. Đề nghị có hiệu lực trong 7 ngày.",
  "TB-05": "Hồ sơ cần thêm thời gian xem xét, Lumen sẽ báo kết quả sớm.",
  "TB-06": "Hợp đồng đã ký, Lumen đang chuyển tiền cho bạn.",
  "TB-07": "Tiền đã được chuyển vào tài khoản của bạn.",
  "TB-08": "Mã OTP của bạn là {otp}.",
  "TB-09": "Việc chuyển tiền đang chậm hơn dự kiến, Lumen đang xử lý.",
  "TB-10": "Lumen chưa chuyển được tiền nên khoản vay đã được hủy, bạn không phải trả khoản nào. Lumen sẽ liên hệ bạn.",
} as const;

export type TemplateCode = keyof typeof TEMPLATES;
