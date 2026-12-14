// Danh mục KPI dùng chung cho API và màn hình dashboard (không phụ thuộc database).
/** Baseline và mục tiêu lấy từ discovery/business-goals-kpis-and-scope.md mục 3. */
export const KPIS = [
  { code: "KPI-01", name: "TAT đầu-cuối (trung vị)", unit: "days", baseline: 3.5, target: 1, better: "lower" },
  { code: "KPI-02-AUTO", name: "Ra quyết định tự động, từ lúc đồng ý tra CIC (trung vị)", unit: "minutes", baseline: null, target: 5, better: "lower" },
  { code: "KPI-02-MANUAL", name: "Ra quyết định thủ công, từ lúc đồng ý tra CIC (trung vị)", unit: "hours", baseline: 16, target: 4, better: "lower" },
  { code: "KPI-03", name: "Tỷ lệ bỏ ngang trước quyết định", unit: "percent", baseline: 0.38, target: 0.25, better: "lower" },
  { code: "KPI-04", name: "Tỷ lệ chuyển đổi toàn phễu", unit: "percent", baseline: 0.24, target: 0.3, better: "higher" },
  { code: "KPI-05", name: "Tỷ lệ quyết định tự động", unit: "percent", baseline: 0, target: 0.6, better: "higher" },
  { code: "KPI-06", name: "Thời gian thẩm định mỗi hồ sơ (trung bình)", unit: "minutes", baseline: 40, target: 15, better: "lower" },
  { code: "KPI-07", name: "FPD30 (chỉ số hàng rào)", unit: "percent", baseline: 0.045, target: 0.045, better: "lower" },
  { code: "KPI-08", name: "Tỷ lệ giải ngân lỗi lần đầu", unit: "percent", baseline: 0.02, target: 0.005, better: "lower" },
  { code: "KPI-09", name: "Khoản giải ngân đủ bằng chứng tuân thủ", unit: "percent", baseline: null, target: 1, better: "higher" },
  { code: "CIC-WAIT", name: "Khách chờ trước khi đồng ý tra CIC (trung vị, theo dõi)", unit: "minutes", baseline: null, target: null, better: null },
  { code: "APPROVAL", name: "Tỷ lệ duyệt (theo dõi, không đặt mục tiêu)", unit: "percent", baseline: 0.45, target: null, better: null },
] as const;

/** Tháng bắt đầu hồ sơ đã chốt: đủ 30 ngày để hồ sơ không thao tác bị đóng (A-33) và 7 ngày hạn đề nghị. */
export function cohortClosed(month: string, refreshedAt: string | null) {
  const [y, m] = month.split("-").map(Number);
  return !!refreshedAt && Date.UTC(y, m, 1) + 37 * 86_400_000 <= new Date(refreshedAt).getTime();
}
export const COHORT_KPIS = ["KPI-03", "KPI-04"];
