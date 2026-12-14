// Dashboard KPI (US-28): đọc các hàm SQL ở data-models/kpi-queries.sql.
import { many, one, pool } from "../db";
import { UserError } from "./common";

import { COHORT_KPIS, cohortClosed } from "./kpi-catalog";

export { KPIS } from "./kpi-catalog";

export type Channel = "ALL" | "DIRECT" | "SALES";

const MONTH = /^\d{4}-\d{2}$/;

function args(from: string, to: string, channel: string) {
  if (!MONTH.test(from) || !MONTH.test(to) || from > to) throw new UserError("Khoảng tháng không hợp lệ");
  if (!["ALL", "DIRECT", "SALES"].includes(channel)) throw new UserError("Kênh không hợp lệ");
  return [`${from}-01`, `${to}-01`, channel === "ALL" ? null : channel];
}

const num = (v: unknown) => (v == null ? null : Number(v));


export async function dashboard(fromParam: string | null, toParam: string | null, channel: string) {
  const months = (await many<{ month: string }>(pool, "SELECT DISTINCT to_char(cohort_month, 'YYYY-MM') AS month FROM kpi.application_fact ORDER BY 1"))
    .map((m) => m.month);
  // Mặc định: từ tháng đầu đến tháng đã trọn gần nhất
  const current = new Date().toISOString().slice(0, 7);
  const from = fromParam ?? months[0] ?? current;
  const to = toParam ?? months.filter((m) => m < current).at(-1) ?? months.at(-1) ?? current;
  const p = args(from, to, channel);
  const [refreshed, summary, trend, funnel, dropoff, reasons] = await Promise.all([
    one<{ at: Date | null }>(pool, "SELECT max(refreshed_at) AS at FROM kpi.refresh_log"),
    many<{ code: string; value: string | null; sample: string }>(pool, "SELECT * FROM kpi.summary($1, $2, $3)", p),
    many<{ month: string; code: string; value: string | null; sample: string }>(pool, "SELECT to_char(month, 'YYYY-MM') AS month, code, value, sample FROM kpi.trend($1, $2, $3)", p),
    many<{ step: number; label: string; applications: string }>(pool, "SELECT * FROM kpi.funnel($1, $2, $3)", p),
    many<{ stage: string; applications: string }>(pool, "SELECT * FROM kpi.dropoff($1, $2, $3)", p),
    many<{ rule_code: string; applications: string; share: string }>(pool, "SELECT * FROM kpi.refer_reasons($1, $2, $3)", p),
  ]);
  // KPI-03, KPI-04 trên ô tổng hợp chỉ tính các tháng đã chốt, để tháng còn hồ sơ mở không kéo tỷ lệ bỏ ngang xuống.
  const refreshedAt = refreshed?.at ? refreshed.at.toISOString() : null;
  const closed = months.filter((m) => m >= from && m <= to && cohortClosed(m, refreshedAt));
  const cohortThrough = closed.at(-1) ?? null;
  if (cohortThrough && cohortThrough < to) {
    const clipped = await many<{ code: string; value: string | null; sample: string }>(pool, "SELECT * FROM kpi.summary($1, $2, $3)", [p[0], `${cohortThrough}-01`, p[2]]);
    for (const c of COHORT_KPIS) {
      const i = summary.findIndex((r) => r.code === c);
      summary[i] = clipped.find((r) => r.code === c)!;
    }
  }
  return {
    refreshedAt,
    cohortThrough: cohortThrough === to ? null : cohortThrough, // null: không phải cắt bớt tháng nào
    months,
    range: { from, to, channel },
    summary: summary.map((r) => ({ code: r.code, value: num(r.value), sample: Number(r.sample) })),
    trend: trend.map((r) => ({ month: r.month, code: r.code, value: num(r.value), sample: Number(r.sample) })),
    funnel: funnel.map((r) => ({ step: r.step, label: r.label, applications: Number(r.applications) })),
    dropoff: dropoff.map((r) => ({ stage: r.stage, applications: Number(r.applications) })),
    referReasons: reasons.map((r) => ({ code: r.rule_code, applications: Number(r.applications), share: Number(r.share) })),
  };
}

/** US-28 AC-3: dữ liệu làm mới mỗi ngày; prototype cho bấm làm mới ngay. */
export async function refresh() {
  return one<{ at: Date }>(pool, "SELECT kpi.refresh() AS at");
}
