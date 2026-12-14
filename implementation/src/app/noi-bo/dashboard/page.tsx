"use client";
// Dashboard KPI (US-28, F-15): phễu, tỷ lệ duyệt, TAT và các KPI ở discovery/business-goals-kpis-and-scope.md.
// Số liệu tính bằng SQL ở data-models/kpi-queries.sql.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { dateTime, Panel, selectClass, Shell, table, WebButton } from "@/components/web";
import { staffApi } from "@/lib/client";
import type { dashboard } from "@/lib/lendflow/kpi";
import { COHORT_KPIS, cohortClosed, KPIS } from "@/lib/lendflow/kpi-catalog";
import { REFER_REASONS } from "@/lib/lendflow/reasons";

type Data = Awaited<ReturnType<typeof dashboard>>;
type Kpi = (typeof KPIS)[number];
type Unit = Kpi["unit"];

const SERIES = "#3b5bdb"; // Lumen, một chuỗi mỗi biểu đồ
const GRID = "#e3e8f4";

// ---------- Định dạng số kiểu Việt Nam
const nf = (digits: number) => new Intl.NumberFormat("vi-VN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const count = (n: number) => nf(0).format(n);
function fmt(unit: Unit, v: number | null, short = false) {
  if (v == null) return "–";
  if (unit === "percent") return `${nf(v < 0.01 && v > 0 ? 2 : 1).format(v * 100)}%`;
  if (unit === "days") return `${nf(2).format(v)}${short ? "" : " ngày LV"}`;
  if (unit === "hours") return `${nf(1).format(v)}${short ? "" : " giờ LV"}`;
  return `${nf(1).format(v)}${short ? "" : " phút"}`;
}
const monthLabel = (m: string) => `T${Number(m.slice(5))}/${m.slice(2, 4)}`;
const pct = (a: number, b: number) => (b ? `${nf(1).format((a / b) * 100)}%` : "–");

type Verdict = "met" | "missed" | "watch" | "nodata";
function verdict(k: Kpi, v: number | null, sample: number): Verdict {
  if (v == null || sample === 0) return "nodata";
  if (k.target == null) return "watch";
  return (k.better === "lower" ? v <= k.target : v >= k.target) ? "met" : "missed";
}

function StatusChip({ v }: { v: Verdict }) {
  const s = {
    met: { icon: "✓", label: "Đạt", cls: "bg-[#0aac23]/10 text-[#006c10]" },
    missed: { icon: "✕", label: "Chưa đạt", cls: "bg-[#dc3c3d]/10 text-[#b42324]" },
    watch: { icon: "•", label: "Theo dõi", cls: "bg-ink/5 text-ink/70" },
    nodata: { icon: "…", label: "Chưa đủ dữ liệu", cls: "bg-ink/5 text-ink/60" },
  }[v];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${s.cls}`}>
      <span aria-hidden>{s.icon}</span>
      {s.label}
    </span>
  );
}

const provisional = (month: string, refreshedAt: string | null) => !cohortClosed(month, refreshedAt);

// ---------- Trang
function DashboardPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);

  // Chỉ nhận kết quả của lần gọi mới nhất, để bộ lọc đổi nhanh không bị kết quả cũ ghi đè.
  const load = useCallback((query: string) => {
    const n = ++latest.current;
    return staffApi<Data>(`/api/kpi${query}`).then(
      (d) => {
        if (n === latest.current) {
          setData(d);
          setError(null);
        }
      },
      (e: Error) => setError(e.message),
    );
  }, []);

  // Lần đầu để server chọn khoảng mặc định: từ tháng đầu đến tháng đã trọn gần nhất.
  useEffect(() => {
    load("");
  }, [load]);

  const range = data?.range;
  const channel = range?.channel ?? "ALL";
  const query = (r: { from: string; to: string; channel: string }) => `?from=${r.from}&to=${r.to}&channel=${r.channel}`;
  const change = (next: { from?: string; to?: string; channel?: string }) => {
    if (!range) return;
    const r = { ...range, ...next };
    if (r.from > r.to) return;
    load(query(r));
  };

  return (
    <Shell title="Dashboard KPI" roles={["RISK_MANAGER", "BUSINESS", "SPONSOR"]}>
      {() => (
        <>
          <p className="-mt-2 text-sm text-ink/60">
            Dữ liệu giả lập: hồ sơ của 6 tháng sau go-live do script sinh ra (A-45), cộng hồ sơ tạo trên prototype. Ngày làm việc và giờ làm việc theo A-44.
          </p>
          {error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
          {data && range ? (
            <>
              <Filters data={data} range={range} channel={channel} busy={busy} onChange={change}
                onRefresh={async () => {
                  setBusy(true);
                  await staffApi("/api/kpi/refresh", {}).catch(() => {});
                  await load(query(range));
                  setBusy(false);
                }} />
              <Tiles data={data} range={range} />
              <div className="grid grid-cols-3 gap-5">
                <Panel title="Phễu theo tháng bắt đầu hồ sơ" className="col-span-2"
                  aside={data.cohortThrough || data.months.some((m) => m >= range.from && m <= range.to && provisional(m, data.refreshedAt))
                    ? <span className="text-xs text-ink/50">Gồm tháng chưa chốt</span> : null}>
                  <Funnel data={data} />
                </Panel>
                <Panel title="Hồ sơ dừng trước quyết định">
                  <Dropoff data={data} />
                </Panel>
              </div>
              <Trends data={data} />
              <Panel title="Lý do chuyển thẩm định (giải thích KPI-05)">
                <ReferReasons data={data} />
              </Panel>
            </>
          ) : !error ? (
            <p className="text-sm text-ink/60">Đang tải…</p>
          ) : null}
        </>
      )}
    </Shell>
  );
}

function Filters({ data, range, channel, busy, onChange, onRefresh }: {
  data: Data; range: { from: string; to: string }; channel: string; busy: boolean;
  onChange: (n: { from?: string; to?: string; channel?: string }) => void; onRefresh: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-xs text-ink/60">
        Từ tháng
        <select className={selectClass} value={range.from} onChange={(e) => onChange({ from: e.target.value })}>
          {data.months.map((m) => <option key={m} value={m} disabled={m > range.to}>{monthLabel(m)}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs text-ink/60">
        Đến tháng
        <select className={selectClass} value={range.to} onChange={(e) => onChange({ to: e.target.value })}>
          {data.months.map((m) => <option key={m} value={m} disabled={m < range.from}>{monthLabel(m)}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs text-ink/60">
        Kênh
        <select className={selectClass} value={channel} onChange={(e) => onChange({ channel: e.target.value })}>
          <option value="ALL">Tất cả</option>
          <option value="DIRECT">Khách tự nộp</option>
          <option value="SALES">Bán hàng giới thiệu</option>
        </select>
      </label>
      <div className="ml-auto flex items-center gap-3 text-xs text-ink/60">
        Cập nhật lúc {dateTime(data.refreshedAt)}
        <WebButton variant="secondary" disabled={busy} onClick={onRefresh}>{busy ? "Đang làm mới…" : "Làm mới dữ liệu"}</WebButton>
      </div>
    </div>
  );
}

function Tiles({ data, range }: { data: Data; range: { from: string; to: string } }) {
  const months = data.months.filter((m) => m >= range.from && m <= range.to);
  const hasProvisional = months.some((m) => provisional(m, data.refreshedAt));
  return (
    <div className="grid grid-cols-4 gap-4">
      {KPIS.map((k) => {
        const s = data.summary.find((r) => r.code === k.code);
        const v = verdict(k, s?.value ?? null, s?.sample ?? 0);
        return (
          <section key={k.code} className="flex flex-col gap-1 rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(20,33,61,0.06)]">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-semibold text-ink/50">{k.code.startsWith("KPI") ? k.code.replace("-AUTO", "").replace("-MANUAL", "") : "Theo dõi"}</span>
              <StatusChip v={v} />
            </div>
            <h3 className="text-sm leading-snug text-ink/80">{k.name}</h3>
            <p className="mt-1 text-[28px] font-semibold leading-none">{fmt(k.unit, s?.value ?? null)}</p>
            <p className="mt-1 text-xs text-ink/60">
              {k.target != null ? `Mục tiêu ${k.better === "lower" ? "≤" : "≥"} ${fmt(k.unit, k.target)}` : "Không đặt mục tiêu"}
              {" · "}Baseline {k.baseline != null ? fmt(k.unit, k.baseline) : "chưa đo"}
            </p>
            <p className="text-xs text-ink/50">
              n = {count(s?.sample ?? 0)}
              {COHORT_KPIS.includes(k.code) && data.cohortThrough ? ` · tính đến ${monthLabel(data.cohortThrough)}, tháng sau chưa chốt` : ""}
              {COHORT_KPIS.includes(k.code) && !data.cohortThrough && hasProvisional ? " · chưa chốt" : ""}
              {k.code === "KPI-07" ? " · khoản đã qua kỳ đầu 30 ngày" : ""}
            </p>
          </section>
        );
      })}
    </div>
  );
}

// ---------- Thanh ngang dùng chung: dày 20px, đầu bo 4px, gốc vuông
function Bar({ value, max, label, tip }: { value: number; max: number; label: string; tip: string }) {
  const w = max ? (value / max) * 100 : 0;
  return (
    <div className="group relative flex h-7 items-center" tabIndex={0} aria-label={tip}>
      <div className="h-5 rounded-r bg-[#3b5bdb] transition group-hover:bg-[#5a76e3] group-focus:bg-[#5a76e3]" style={{ width: `${w}%`, minWidth: value ? 2 : 0 }} />
      <span className="ml-2 whitespace-nowrap text-xs font-semibold text-ink">{label}</span>
      <span className="pointer-events-none absolute -top-8 left-0 z-10 hidden whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow group-hover:block group-focus:block">
        {tip}
      </span>
    </div>
  );
}

function Funnel({ data }: { data: Data }) {
  const start = data.funnel[0]?.applications ?? 0;
  return (
    <div className="mt-2 flex flex-col">
      {data.funnel.map((f, i) => {
        const prev = i ? data.funnel[i - 1].applications : f.applications;
        return (
          <div key={f.step} className="grid grid-cols-[150px_1fr_110px] items-center gap-3">
            <span className="text-sm text-ink/80">{f.label}</span>
            <Bar value={f.applications} max={start} label={`${count(f.applications)} · ${pct(f.applications, start)}`}
              tip={`${f.label}: ${count(f.applications)} hồ sơ, ${pct(f.applications, start)} số bắt đầu`} />
            <span className="text-right text-xs text-ink/60">{i ? `qua bước ${pct(f.applications, prev)}` : ""}</span>
          </div>
        );
      })}
      <p className="mt-2 text-xs text-ink/50">“Được duyệt” gồm duyệt tự động và duyệt thủ công. Tỷ lệ chuyển đổi toàn phễu (KPI-04) là bước cuối chia bước đầu.</p>
    </div>
  );
}

const STAGE: Record<string, string> = {
  DRAFT: "Bỏ trước khi làm eKYC",
  EKYC: "Trượt eKYC và không thử lại",
  CIC_CONSENT: "Không xác nhận đồng ý tra CIC",
  EKYC_FAILED: "Trượt eKYC đủ 3 lần",
};

function Dropoff({ data }: { data: Data }) {
  const max = Math.max(0, ...data.dropoff.map((d) => d.applications));
  const abandoned = data.dropoff.filter((d) => d.stage !== "EKYC_FAILED").reduce((s, d) => s + d.applications, 0);
  return (
    <div className="mt-2 flex flex-col">
      {data.dropoff.map((d) => (
        <div key={d.stage} className="flex flex-col">
          <span className="text-sm text-ink/80">{STAGE[d.stage] ?? d.stage}</span>
          <Bar value={d.applications} max={max} label={`${count(d.applications)}${d.stage === "EKYC_FAILED" ? "" : ` · ${pct(d.applications, abandoned)}`}`}
            tip={`${STAGE[d.stage] ?? d.stage}: ${count(d.applications)} hồ sơ`} />
        </div>
      ))}
      <p className="mt-2 text-xs text-ink/50">Phần trăm tính trên tổng số bỏ ngang. Trượt eKYC 3 lần là hệ thống từ chối, không tính vào KPI-03.</p>
    </div>
  );
}

function ReferReasons({ data }: { data: Data }) {
  const max = Math.max(0, ...data.referReasons.map((r) => r.share));
  return (
    <div className="mt-2 grid grid-cols-[1fr_320px] gap-8">
      <div className="flex flex-col">
        {data.referReasons.map((r) => (
          <div key={r.code} className="grid grid-cols-[260px_1fr] items-center gap-3">
            <span className="text-sm text-ink/80"><b className="font-semibold">{r.code}</b> {REFER_REASONS[r.code]}</span>
            <Bar value={r.share} max={max} label={pct(r.share, 1)} tip={`${r.code}: ${count(r.applications)} hồ sơ, ${pct(r.share, 1)} hồ sơ chuyển thẩm định`} />
          </div>
        ))}
      </div>
      <p className="text-sm text-ink/70">
        Một hồ sơ có thể khớp nhiều dòng RF nên tổng vượt 100%. Theo decision table mục 11, nới RF-05 (DTI sau vay trên 40%) là đòn bẩy đầu tiên nếu tỷ lệ tự động thấp hơn 60%,
        với điều kiện FPD30 (KPI-07) không xấu đi.
      </p>
    </div>
  );
}

// ---------- Xu hướng: mỗi KPI một biểu đồ đường nhỏ, đường nét đứt là mục tiêu
const TREND_CODES = ["KPI-01", "KPI-02-MANUAL", "KPI-03", "KPI-04", "KPI-05", "KPI-06", "KPI-07", "KPI-08"];

function Trends({ data }: { data: Data }) {
  const [asTable, setAsTable] = useState(false);
  const months = [...new Set(data.trend.map((t) => t.month))];
  const at = (code: string, m: string) => data.trend.find((t) => t.code === code && t.month === m);
  return (
    <Panel title="Xu hướng theo tháng" aside={
      <button className="text-xs font-semibold text-lumen hover:underline" onClick={() => setAsTable(!asTable)}>
        {asTable ? "Xem dạng biểu đồ" : "Xem dạng bảng"}
      </button>}>
      <p className="mb-3 text-xs text-ink/50">
        Điểm rỗng: tháng chưa chốt (KPI-03, KPI-04 cần đủ 37 ngày sau cuối tháng). KPI-07 chỉ có số cho khoản đã qua kỳ trả đầu 30 ngày.
      </p>
      {asTable ? (
        <div className={table.wrap}>
          <table className="w-full text-sm">
            <thead className={table.head}>
              <tr>
                <th className={table.th}>KPI</th>
                {months.map((m) => <th key={m} className={`${table.th} text-right`}>{monthLabel(m)}</th>)}
              </tr>
            </thead>
            <tbody>
              {TREND_CODES.map((code) => {
                const k = KPIS.find((x) => x.code === code)!;
                return (
                  <tr key={code} className={table.row}>
                    <td className={table.td}>{k.code.replace("-MANUAL", " thủ công")} · {k.name}</td>
                    {months.map((m) => <td key={m} className={`${table.td} text-right tabular-nums`}>{fmt(k.unit, at(code, m)?.value ?? null)}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-x-6 gap-y-5">
          {TREND_CODES.map((code) => {
            const k = KPIS.find((x) => x.code === code)!;
            return (
              <MiniLine key={code} k={k} refreshedAt={data.refreshedAt}
                points={months.map((m) => ({ month: m, value: at(code, m)?.value ?? null, sample: at(code, m)?.sample ?? 0 }))} />
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function MiniLine({ k, points, refreshedAt }: { k: Kpi; points: { month: string; value: number | null; sample: number }[]; refreshedAt: string | null }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 260, H = 140, L = 8, R = 8, T = 12, B = 22;
  const values = points.map((p) => p.value).filter((v): v is number => v != null);
  const top = Math.max(...values, k.target ?? 0, 0) * 1.2 || 1;
  const x = (i: number) => L + (points.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (points.length - 1));
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const cohort = COHORT_KPIS.includes(k.code);
  const isProv = (m: string) => cohort && provisional(m, refreshedAt);
  // Đường nối các tháng có số; điểm chưa chốt vẫn vẽ nhưng rỗng
  const path = points
    .map((p, i) => (p.value == null ? null : `${x(i)},${y(p.value)}`))
    .reduce<string[][]>((segs, pt) => {
      if (pt == null) segs.push([]);
      else segs[segs.length - 1].push(pt);
      return segs;
    }, [[]])
    .filter((s) => s.length > 1)
    .map((s) => `M${s.join("L")}`)
    .join("");
  const h = hover != null ? points[hover] : null;
  return (
    <figure className="relative">
      <figcaption className="text-xs font-semibold text-ink/80">
        {k.code.replace("-MANUAL", " thủ công")} · <span className="font-normal text-ink/60">{k.name}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full" role="img" aria-label={`${k.name} theo tháng`}>
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={GRID} strokeWidth={1} />
        {k.target != null ? (
          <>
            <line x1={L} x2={W - R} y1={y(k.target)} y2={y(k.target)} stroke="#14213d" strokeOpacity={0.45} strokeWidth={1} strokeDasharray="4 3" />
            <text x={W - R} y={y(k.target) - 4} textAnchor="end" fontSize={10} fill="#14213d" fillOpacity={0.6}>
              Mục tiêu {k.better === "lower" ? "≤" : "≥"} {fmt(k.unit, k.target, true)}
            </text>
          </>
        ) : null}
        {hover != null ? <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#14213d" strokeOpacity={0.25} strokeWidth={1} /> : null}
        <path d={path} fill="none" stroke={SERIES} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) =>
          p.value == null ? null : (
            <circle key={p.month} cx={x(i)} cy={y(p.value)} r={4} fill={isProv(p.month) ? "#fff" : SERIES} stroke={isProv(p.month) ? SERIES : "#fff"} strokeWidth={2} />
          ),
        )}
        {points.map((p, i) => (
          <text key={p.month} x={x(i)} y={H - 6} textAnchor="middle" fontSize={10} fill="#14213d" fillOpacity={0.55}>
            {monthLabel(p.month).split("/")[0]}
          </text>
        ))}
        {/* Vùng bắt chuột: mỗi tháng một cột, rộng hơn điểm */}
        {points.map((p, i) => (
          <rect key={p.month} x={x(i) - (W - L - R) / Math.max(points.length - 1, 1) / 2} y={0} width={(W - L - R) / Math.max(points.length - 1, 1)} height={H}
            fill="transparent" tabIndex={0} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
            aria-label={`${monthLabel(p.month)}: ${fmt(k.unit, p.value)}`} />
        ))}
      </svg>
      {h ? (
        <div className="pointer-events-none absolute top-5 z-10 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow"
          style={{ left: `${(x(hover!) / W) * 100}%`, transform: `translateX(${hover! > points.length / 2 ? "-105%" : "5%"})` }}>
          <b className="block text-sm">{fmt(k.unit, h.value)}</b>
          <span className="text-white/70">Tháng {monthLabel(h.month)} · n = {count(h.sample)}</span>
          {isProv(h.month) ? <span className="block text-glow">Chưa chốt</span> : null}
        </div>
      ) : null}
    </figure>
  );
}

export default dynamic(() => Promise.resolve(DashboardPage), { ssr: false });
