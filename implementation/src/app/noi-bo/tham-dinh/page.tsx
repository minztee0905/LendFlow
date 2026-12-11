"use client";
// SCR-10 Hàng đợi thẩm định (US-12 AC-1): hồ sơ chuyển thẩm định, cũ nhất trước, kèm thời gian đã chờ.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Chip, money } from "@/components/mobile";
import { Shell, waited } from "@/components/web";
import { staffApi } from "@/lib/client";
import type { QueueFilter } from "@/lib/lendflow/underwriting";

interface Queue {
  counts: Record<QueueFilter, number>;
  items: { id: string; fullName: string; amount: number; term: number; taskStatus: string; assignee: string | null; rules: string[]; waitingSince: string }[];
}

const FILTERS: { key: QueueFilter; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "unassigned", label: "Chưa nhận" },
  { key: "mine", label: "Của tôi" },
  { key: "second", label: "Chờ phê duyệt thứ hai" },
];

function TaskChip({ status, assignee }: { status: string; assignee: string | null }) {
  if (status === "OPEN") return <Chip tone="glow">Chưa nhận</Chip>;
  if (status === "PENDING_SECOND_APPROVAL") return <Chip tone="lumen">Chờ phê duyệt thứ hai</Chip>;
  return <Chip tone="ink">{assignee} đang xử lý</Chip>;
}

function QueuePage() {
  const [filter, setFilter] = useState<QueueFilter>("all");
  const [data, setData] = useState<Queue | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const load = () => staffApi<Queue>(`/api/underwriting?filter=${filter}`).then((q) => {
      setData(q);
      setNow(Date.now());
    }, () => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [filter]);

  return (
    <Shell title="Hàng đợi thẩm định" roles={["UNDERWRITER", "RISK_MANAGER"]}>
      {() => (
        <div className="flex flex-col gap-4">
          <div className="flex gap-2" role="tablist">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-4 py-2 text-sm font-medium ${filter === f.key ? "bg-lumen text-white" : "bg-white text-ink/70 hover:text-ink"}`}
              >
                {f.label} <span className={filter === f.key ? "text-white/80" : "text-ink/40"}>{data?.counts[f.key] ?? ""}</span>
              </button>
            ))}
          </div>
          <div className="overflow-hidden rounded-2xl bg-white">
            <table className="w-full text-sm">
              <thead className="bg-ink/5 text-left text-ink/60">
                <tr>
                  <th className="px-4 py-3 font-medium">Mã hồ sơ</th>
                  <th className="px-4 py-3 font-medium">Khách hàng</th>
                  <th className="px-4 py-3 text-right font-medium">Số tiền đề nghị</th>
                  <th className="px-4 py-3 text-right font-medium">Kỳ hạn</th>
                  <th className="px-4 py-3 font-medium">Lý do chuyển</th>
                  <th className="px-4 py-3 font-medium">Đã chờ</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((r) => (
                  <tr key={r.id} className="border-t border-mist hover:bg-mist/60">
                    <td className="px-4 py-3">
                      <Link href={`/noi-bo/tham-dinh/${r.id}`} className="font-semibold text-lumen hover:underline">{r.id}</Link>
                    </td>
                    <td className="px-4 py-3">{r.fullName}</td>
                    <td className="px-4 py-3 text-right">{money(r.amount)}</td>
                    <td className="px-4 py-3 text-right">{r.term} tháng</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {r.rules.map((c) => <span key={c} className="rounded bg-glow/20 px-1.5 py-0.5 text-xs font-semibold">{c}</span>)}
                      </div>
                    </td>
                    <td className="px-4 py-3">{waited(r.waitingSince, now)}</td>
                    <td className="px-4 py-3"><TaskChip status={r.taskStatus} assignee={r.assignee} /></td>
                  </tr>
                ))}
                {data && data.items.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-ink/50">Không có hồ sơ nào</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Shell>
  );
}

export default dynamic(() => Promise.resolve(QueuePage), { ssr: false });
