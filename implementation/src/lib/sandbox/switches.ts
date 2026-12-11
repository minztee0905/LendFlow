// Danh mục công tắc tạo lỗi cho hệ thống giả lập (trang /gia-lap). Mỗi lựa chọn ghi ngoại lệ hoặc quyết định nó kiểm chứng.
export interface SwitchOption { value: string; label: string; expect: string; refs: string }
export interface SwitchDef { key: string; system: string; options: SwitchOption[] }

export const SWITCHES: SwitchDef[] = [
  {
    key: "ekyc", system: "INT-01 eKYC",
    options: [{ value: "UNAVAILABLE", label: "Không phản hồi", expect: "SCR-03 báo thử lại sau, không trừ lượt eKYC", refs: "D-01, US-04 AC-5" }],
  },
  {
    key: "core-exposure", system: "INT-06 Core: tra dư nợ",
    options: [{ value: "UNAVAILABLE", label: "Không phản hồi", expect: "Hồ sơ vào Chờ hệ thống (ON_HOLD), tự thử lại sau 15 giây khi khách mở màn hình chờ; lúc ký thì khoản vào Giải ngân lỗi", refs: "D-09, BR-DB-03" }],
  },
  {
    key: "cic", system: "INT-02 CIC",
    options: [{ value: "TIMEOUT", label: "Hết thời gian chờ", expect: "Thử lại 2 lần rồi chuyển thẩm định với RF-07, không tính hạn mức", refs: "EX-03, D-03, A-34" }],
  },
  {
    key: "scoring", system: "INT-03 Chấm điểm",
    options: [{ value: "UNAVAILABLE", label: "Không phản hồi", expect: "Chuyển thẩm định với RF-07", refs: "EX-03, D-03" }],
  },
  {
    key: "account-verification", system: "INT-04 Xác minh tài khoản",
    options: [{ value: "UNAVAILABLE", label: "Không phản hồi", expect: "SCR-07 báo thử lại; chưa xác minh thì không ký được", refs: "BR-SG-03" }],
  },
  {
    key: "esign", system: "INT-05 Ký điện tử",
    options: [{ value: "UNAVAILABLE", label: "Không phản hồi", expect: "SCR-08 báo thử lại, hợp đồng chưa ký", refs: "Tổng quan tích hợp mục 5" }],
  },
  {
    key: "core-loan", system: "INT-06 Core: tạo khoản vay",
    options: [{ value: "UNAVAILABLE", label: "Không phản hồi", expect: "Thử lại 3 lần cùng khóa rồi vào Giải ngân lỗi; Vận hành bấm Thử lại", refs: "EX-07, Q-17, US-23 AC-5" }],
  },
  {
    key: "payout", system: "INT-07 Cổng giải ngân",
    options: [
      { value: "BENEFICIARY_BANK_UNAVAILABLE", label: "Lỗi tạm thời", expect: "Tự gửi lại lệnh -2, -3 rồi vào Giải ngân lỗi", refs: "EX-08, BR-DB-04, US-22 AC-2, AC-3" },
      { value: "ACCOUNT_CLOSED", label: "Tài khoản đã đóng", expect: "Vào Giải ngân lỗi ngay, không gửi lại", refs: "D-08, US-22 AC-4" },
      { value: "TIMEOUT", label: "Hết thời gian chờ, tiền vẫn đi", expect: "Lệnh giữ Đang xử lý, LendFlow tra trạng thái rồi ghi nhận thành công; không tạo lệnh mới", refs: "D-08, US-22 AC-1" },
    ],
  },
  {
    key: "payout-webhook", system: "INT-07 Webhook",
    options: [
      { value: "DUPLICATE", label: "Gửi hai lần", expect: "Chỉ xử lý một lần theo eventId", refs: "US-22 AC-5" },
      { value: "NONE", label: "Không gửi", expect: "LendFlow tự tra trạng thái lệnh sau 10 giây", refs: "D-08" },
    ],
  },
];

/** Giá trị hợp lệ của từng công tắc. cic=RECOVERED dùng nội bộ khi thẩm định viên chạy lại CIC (US-15). */
export const ALLOWED_VALUES: Record<string, string[]> = Object.fromEntries(
  SWITCHES.map((s) => [s.key, [...s.options.map((o) => o.value), ...(s.key === "cic" ? ["RECOVERED"] : [])]]),
);
