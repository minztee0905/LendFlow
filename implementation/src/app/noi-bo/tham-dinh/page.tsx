"use client";
// SCR-10 Hàng đợi thẩm định (US-12 AC-1): hồ sơ chuyển thẩm định, cũ nhất trước, kèm thời gian đã chờ.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Note } from "@/components/mobile";
import { Shell, table, waited } from "@/components/web";
import { staffApi } from "@/lib/client";
import type { QueueFilter } from "@/lib/lendflow/underwriting";

interface Queue {
  counts: Record<QueueFilter, number>;
  items: { id: string; fullName: string; amount: number; taskStatus: string; assignee: string | null; rules: { code: string; text: string }[]; waitingSince: string }[];
}

const FILTERS: { key: QueueFilter; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "unassigned", label: "Chưa nhận" },
  { key: "mine", label: "Của tôi" },
  { key: "second", label: "Chờ phê duyệt thứ hai" },
];

const money = (n: number) => `${n.toLocaleString("vi-VN")} đ`;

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
        <>
          <div className="flex gap-2" role="tablist">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${filter === f.key ? "bg-ink text-white" : "bg-white ring-1 ring-ink/12 hover:ring-ink/30"}`}
              >
                {f.label} ({data?.counts[f.key] ?? 0})
              </button>
            ))}
          </div>
          <div className={table.wrap}>
            <table className="w-full text-sm">
              <thead className={table.head}>
                <tr>
                  <th className={table.th}>Mã hồ sơ</th>
                  <th className={table.th}>Khách hàng</th>
                  <th className={table.th}>Số tiền đề nghị</th>
                  <th className={table.th}>Lý do chuyển</th>
                  <th className={table.th}>Đã chờ</th>
                  <th className={table.th}>Người xử lý</th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((r) => (
                  <tr key={r.id} className={`${table.row} hover:bg-mist/50`}>
                    <td className={table.td}>
                      <Link href={`/noi-bo/tham-dinh/${r.id}`} className="font-semibold text-lumen hover:underline">{r.id}</Link>
                    </td>
                    <td className={table.td}>{r.fullName}</td>
                    <td className={table.td}>{money(r.amount)}</td>
                    <td className={table.td}>
                      {r.rules.map((x) => <span key={x.code} className="block">{x.code} {x.text}</span>)}
                    </td>
                    <td className={table.td}>{waited(r.waitingSince, now)}</td>
                    <td className={table.td}>
                      {r.assignee ?? "–"}
                      {r.taskStatus === "PENDING_SECOND_APPROVAL" ? <span className="block text-xs text-lumen">Chờ phê duyệt thứ hai</span> : null}
                    </td>
                  </tr>
                ))}
                {data && data.items.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-ink/50">Không có hồ sơ nào</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <Note>
            Chỉ hiển thị hồ sơ Chuyển thẩm định, cũ nhất trước. Hồ sơ tự động duyệt hoặc tự động từ chối không vào hàng đợi (BR-CR-06).
            Mục tiêu: có quyết định trong 4 giờ làm việc (KPI-02).
          </Note>
        </>
      )}
    </Shell>
  );
}

export default dynamic(() => Promise.resolve(QueuePage), { ssr: false });
