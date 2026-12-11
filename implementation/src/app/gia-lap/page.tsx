"use client";
// Trang giả lập lỗi: bật lỗi cho từng hệ thống bên ngoài, tua thời gian, và cách tạo từng ngoại lệ EX-01 đến EX-08.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SWITCHES } from "@/lib/sandbox/switches";

const SCENARIOS: { code: string; name: string; how: string }[] = [
  { code: "EX-01", name: "eKYC không đạt", how: "Ở SCR-03 chọn kết quả \"Khuôn mặt không khớp\" ba lần: hồ sơ dừng ở Không định danh được." },
  { code: "EX-02", name: "Vi phạm rule loại trừ", how: "Chọn khách Lan Anh (KO-01, 19 tuổi) hoặc Tâm (KO-03, đang quá hạn tại Lumen) ở SCR-03." },
  { code: "EX-03", name: "CIC hoặc chấm điểm không phản hồi", how: "Chọn khách Hoa (TC-12), hoặc bật công tắc CIC hay Chấm điểm ở trên. Thẩm định viên chạy lại ở SCR-11." },
  { code: "EX-04", name: "Thẩm định viên từ chối", how: "Ở SCR-11 chọn mã MR rồi bấm Từ chối. Khách thấy thông báo từ chối theo mẫu." },
  { code: "EX-05", name: "Tên chủ tài khoản không khớp", how: "Ở SCR-07 nhập 1111111111 (sai tên chủ) hoặc 9999999999 (tài khoản đã đóng)." },
  { code: "EX-06", name: "Khách không ký trong 7 ngày", how: "Dùng mục Tua thời gian ở trên, rồi mở lại hồ sơ trên ứng dụng khách." },
  { code: "EX-07", name: "Tạo khoản vay trên core lỗi", how: "Bật công tắc \"Core: tạo khoản vay\" rồi cho khách ký. Xử lý ở SCR-12 bằng Thử lại." },
  { code: "EX-08", name: "Giải ngân lỗi", how: "Bật công tắc \"Cổng giải ngân\" rồi cho khách ký. Xử lý ở SCR-12: đổi tài khoản hoặc hủy." },
];

async function post(path: string, body: unknown) {
  const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error ?? "Có lỗi xảy ra");
  return data;
}

const fetchState = () =>
  Promise.all([fetch("/sandbox/switches").then((r) => r.json()), fetch("/sandbox/time").then((r) => r.json())]);

export default function Page() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [offers, setOffers] = useState<{ id: string; fullName: string; expiresAt: string }[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const apply = useCallback(([sw, of]: [{ key: string; value: string }[], typeof offers]) => {
    setValues(Object.fromEntries(sw.map((s) => [s.key, s.value])));
    setOffers(of);
  }, []);
  const load = useCallback(() => fetchState().then(apply), [apply]);
  useEffect(() => {
    fetchState().then(apply, () => {});
  }, [apply]);

  const set = async (key: string, value: string) => {
    await post("/sandbox/switches", { key, value: value || null });
    await load();
  };
  const active = SWITCHES.filter((s) => values[s.key]).length;

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Link href="/" className="text-sm text-lumen hover:underline">‹ Trang chủ</Link>
      <h1 className="mt-2 text-2xl font-bold">Giả lập lỗi</h1>
      <p className="mt-2 text-ink/70">
        Bật lỗi cho hệ thống bên ngoài để chạy các luồng ngoại lệ. Công tắc áp dụng cho mọi lời gọi từ lúc bật đến lúc tắt, ở mọi hồ sơ.
        Trang này không có trong sản phẩm thật.
      </p>

      <section className="mt-8 rounded-2xl border-2 border-dashed border-glow bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Công tắc hệ thống bên ngoài</h2>
          <button
            className="rounded-lg px-3 py-1.5 text-sm font-semibold text-lumen ring-1 ring-lumen disabled:text-ink/30 disabled:ring-ink/15"
            disabled={!active}
            onClick={async () => { await post("/sandbox/switches", { key: "all" }); await load(); }}
          >
            Tắt tất cả{active ? ` (${active})` : ""}
          </button>
        </div>
        <table className="mt-3 w-full text-sm">
          <thead className="text-left text-xs text-ink/60">
            <tr><th className="py-2 pr-3 font-medium">Hệ thống</th><th className="py-2 pr-3 font-medium">Lỗi</th><th className="py-2 pr-3 font-medium">Kết quả mong đợi</th><th className="py-2 font-medium">Nguồn</th></tr>
          </thead>
          <tbody>
            {SWITCHES.map((s) => {
              const v = values[s.key] ?? "";
              const opt = s.options.find((o) => o.value === v);
              return (
                <tr key={s.key} className={`border-t border-mist align-top ${v ? "bg-glow/10" : ""}`}>
                  <td className="py-3 pr-3 font-medium">{s.system}</td>
                  <td className="py-3 pr-3">
                    <select
                      aria-label={s.system}
                      className="h-9 rounded-lg border border-ink/20 bg-white px-2"
                      value={s.options.some((o) => o.value === v) ? v : ""}
                      onChange={(e) => set(s.key, e.target.value)}
                    >
                      <option value="">Bình thường</option>
                      {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </td>
                  <td className="py-3 pr-3 text-ink/70">{opt ? opt.expect : s.options.map((o) => o.expect).join(". ")}</td>
                  <td className="py-3 text-xs text-ink/60">{(opt ?? s.options[0]).refs}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-ink/50">
          Khoảng chờ giữa các lần thử lại được rút còn 1/10 so với D-07 để demo nhanh (biến RETRY_DELAY_SCALE). Hồ sơ Chờ hệ thống được thử lại sau 15 giây thay vì 5 phút (D-09).
        </p>
      </section>

      <section className="mt-6 rounded-2xl border-2 border-dashed border-glow bg-white p-5">
        <h2 className="font-semibold">Tua thời gian</h2>
        <p className="mt-1 text-sm text-ink/70">Đẩy hạn ký của đề nghị về quá khứ để thử EX-06 (BR-OF-05) mà không phải đợi 7 ngày.</p>
        {msg ? <p className="mt-2 text-sm text-mint">{msg}</p> : null}
        <ul className="mt-3 flex flex-col gap-2 text-sm">
          {offers.map((o) => (
            <li key={o.id} className="flex items-center justify-between rounded-xl bg-mist px-3 py-2">
              <span><span className="font-semibold">{o.id}</span> · {o.fullName} · hạn ký {new Date(o.expiresAt).toLocaleString("vi-VN")}</span>
              <button
                className="rounded-lg bg-lumen px-3 py-1.5 text-xs font-semibold text-white"
                onClick={async () => { await post("/sandbox/time", { applicationId: o.id }); setMsg(`${o.id}: đề nghị đã quá hạn. Mở lại hồ sơ trên ứng dụng khách để thấy.`); await load(); }}
              >
                Cho hết hạn
              </button>
            </li>
          ))}
          {offers.length === 0 ? <li className="text-ink/50">Không có đề nghị nào đang chờ ký.</li> : null}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold">Cách tạo từng ngoại lệ</h2>
        <p className="mt-1 text-sm text-ink/70">Theo bảng ngoại lệ của BPMN To-Be.</p>
        <table className="mt-3 w-full overflow-hidden rounded-xl bg-white text-sm">
          <thead className="bg-ink text-left text-white">
            <tr><th className="px-3 py-2">Mã</th><th className="px-3 py-2">Ngoại lệ</th><th className="px-3 py-2">Cách tạo</th></tr>
          </thead>
          <tbody>
            {SCENARIOS.map((x) => (
              <tr key={x.code} className="border-t border-mist align-top">
                <td className="whitespace-nowrap px-3 py-2 font-semibold">{x.code}</td>
                <td className="px-3 py-2">{x.name}</td>
                <td className="px-3 py-2 text-ink/80">{x.how}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
