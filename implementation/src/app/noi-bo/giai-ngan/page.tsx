"use client";
// SCR-12 Giải ngân lỗi (US-23): danh sách bên trái, khung xử lý bên phải.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { Chip, money, Note, SandboxBox } from "@/components/mobile";
import { dateTime, KV, Panel, selectClass, Shell, waited, WebButton, webInput } from "@/components/web";
import { ApiError, staffApi } from "@/lib/client";
import type { ExceptionItem } from "@/lib/lendflow/operations";
import { BANKS as BANK_LIST } from "@/lib/sandbox/personas";

const BANKS: Record<string, string> = Object.fromEntries(BANK_LIST.map((b) => [b.code, b.name]));

function OpsPage() {
  const [items, setItems] = useState<ExceptionItem[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const load = useCallback(() => staffApi<ExceptionItem[]>("/api/disbursement-exceptions").then(setItems, () => {}), []);
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);
  const current = items?.find((i) => i.id === selected) ?? null;

  return (
    <Shell title="Giải ngân lỗi" roles={["OPERATIONS"]}>
      {() => (
        <div className="grid grid-cols-[1fr_400px] items-start gap-6">
          <div className="flex flex-col gap-3">
            <Switches />
            {done ? <Note tone="mint">{done}</Note> : null}
            <div className="overflow-hidden rounded-2xl bg-white">
              <table className="w-full whitespace-nowrap text-sm">
                <thead className="bg-ink/5 text-left text-ink/60">
                  <tr>
                    <th className="px-4 py-3 font-medium">Hợp đồng</th>
                    <th className="px-4 py-3 font-medium">Khách hàng</th>
                    <th className="px-4 py-3 text-right font-medium">Số tiền</th>
                    <th className="px-4 py-3 font-medium">Lỗi</th>
                    <th className="px-4 py-3 text-right font-medium">Lệnh</th>
                    <th className="px-4 py-3 font-medium">Đã chờ</th>
                  </tr>
                </thead>
                <tbody>
                  {items?.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => { setSelected(r.id); setDone(null); }}
                      className={`cursor-pointer border-t border-mist ${selected === r.id ? "bg-lumen/5" : "hover:bg-mist/60"}`}
                    >
                      <td className="px-4 py-3">
                        <span className="font-semibold text-lumen">{r.contractId}</span>
                        <span className="block text-xs text-ink/50">{r.id}</span>
                      </td>
                      <td className="whitespace-normal px-4 py-3">{r.fullName}</td>
                      <td className="px-4 py-3 text-right">{money(r.amount)}</td>
                      <td className="px-4 py-3">
                        <Chip tone={r.kind === "CORE" ? "ink" : "glow"}>{r.kind === "CORE" ? "Tạo khoản vay" : "Lệnh chi"}</Chip>
                        {r.code ? <span className="mt-1 block text-xs text-ink/60">{r.code}</span> : null}
                      </td>
                      <td className="px-4 py-3 text-right">{r.payouts.length}</td>
                      <td className="px-4 py-3">{waited(r.since)}</td>
                    </tr>
                  ))}
                  {items && items.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-ink/50">Không có khoản nào lỗi</td></tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
          {current ? (
            <Handle key={current.id} item={current} onDone={(m) => { setDone(m); setSelected(null); load(); }} />
          ) : (
            <Panel><p className="text-sm text-ink/60">Chọn một khoản để xử lý.</p></Panel>
          )}
        </div>
      )}
    </Shell>
  );
}

const SWITCHES = [
  { key: "payout", label: "Cổng giải ngân", options: [["", "Bình thường"], ["BENEFICIARY_BANK_UNAVAILABLE", "Lỗi tạm thời"], ["ACCOUNT_CLOSED", "Tài khoản đóng"]] },
  { key: "core", label: "Core banking", options: [["", "Bình thường"], ["UNAVAILABLE", "Không phản hồi"]] },
] as const;

/** Công tắc giả lập để tạo khoản lỗi; trang /gia-lap ở bước 4 sẽ gom mọi công tắc. */
function Switches() {
  const [values, setValues] = useState<Record<string, string>>({});
  const load = () => fetch("/sandbox/switches").then((r) => r.json()).then((rows: { key: string; value: string }[]) => setValues(Object.fromEntries(rows.map((r) => [r.key, r.value]))));
  useEffect(() => {
    load();
  }, []);
  const set = async (key: string, value: string) => {
    await fetch("/sandbox/switches", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key, value }) });
    load();
  };
  return (
    <SandboxBox title="Lỗi cho lần giải ngân tiếp theo">
      <div className="flex flex-wrap gap-6">
        {SWITCHES.map((s) => (
          <label key={s.key} className="flex items-center gap-2">
            {s.label}
            <select className={selectClass} value={values[s.key] ?? ""} onChange={(e) => set(s.key, e.target.value)}>
              {s.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
        ))}
      </div>
    </SandboxBox>
  );
}

function Handle({ item, onDone }: { item: ExceptionItem; onDone: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const [bankCode, setBankCode] = useState(BANK_LIST[0].code);
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const run = async (action: string, body: unknown, message: string) => {
    setBusy(true);
    setErr(null);
    try {
      await staffApi(`/api/disbursement-exceptions/${item.id}/${action}`, body);
      onDone(message);
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sticky top-6 flex flex-col gap-4">
      <Panel title={item.contractId} aside={<Chip tone={item.kind === "CORE" ? "ink" : "glow"}>{item.kind === "CORE" ? "Lỗi tạo khoản vay" : "Lỗi lệnh chi"}</Chip>}>
        <KV label="Khách hàng">{item.fullName}</KV>
        <KV label="Số tiền giải ngân">{money(item.amount)}</KV>
        <KV label="Nguyên nhân">{item.cause}</KV>
        <KV label="Mã lỗi">{item.code ?? "–"}</KV>
        <KV label="Khoản vay trên core">{item.coreLoanId ?? "Chưa tạo"}</KV>
        <KV label="Tài khoản trên hợp đồng">{BANKS[item.contractAccount.bankCode] ?? item.contractAccount.bankCode} {item.contractAccount.last4}</KV>
        <KV label="Lỗi từ">{dateTime(item.since)}</KV>
        <p className="mt-2 text-xs text-ink/50">Số tiền không sửa được: phải bằng số trên hợp đồng (BR-DB-02).</p>
      </Panel>

      {item.payouts.length ? (
        <Panel title="Các lệnh chi">
          <ol className="flex flex-col gap-2 text-sm">
            {item.payouts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 border-b border-mist pb-2 last:border-0">
                <span>
                  <span className="font-medium">{p.id}</span>
                  <span className="block text-xs text-ink/50">{BANKS[p.bankCode] ?? p.bankCode} {p.last4} · {dateTime(p.sentAt)}</span>
                </span>
                <span className="text-right text-xs">
                  {p.failureCode ?? p.status}
                  <span className="block text-ink/50">{p.retryable == null ? "" : p.retryable ? "Lỗi tạm thời" : "Lỗi vĩnh viễn"}</span>
                </span>
              </li>
            ))}
          </ol>
        </Panel>
      ) : null}

      <Panel title="Xử lý">
        {item.kind === "CORE" ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-ink/70">Gửi lại yêu cầu tạo khoản vay với cùng khóa idempotency {item.contractId}, nên core không tạo khoản thứ hai (Q-17).</p>
            <WebButton disabled={busy} onClick={() => run("retry-loan", {}, `Đã gửi lại ${item.contractId}; khoản vay được tạo thì lệnh chi tự gửi.`)}>
              Thử lại
            </WebButton>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-ink/70">Nhập tài khoản mới khách cung cấp. Tài khoản phải đúng tên chủ (BR-SG-01) và chưa nhận tiền cho người khác (BR-SG-02).</p>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Ngân hàng</span>
              <select className={selectClass} value={bankCode} onChange={(e) => setBankCode(e.target.value)}>
                {Object.entries(BANKS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Số tài khoản</span>
              <input
                className={webInput(err?.field === "accountNumber" ? err.message : null)}
                inputMode="numeric"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
              />
              {err?.field === "accountNumber" ? <span className="text-xs text-red-600">{err.message}</span> : null}
            </label>
            <WebButton disabled={busy || accountNumber.length < 6} onClick={() => run("resend", { bankCode, accountNumber }, `Đã gửi lệnh chi mới cho ${item.contractId}.`)}>
              Xác minh và gửi lệnh mới
            </WebButton>
          </div>
        )}
        {err && err.field !== "accountNumber" ? <p className="mt-3 text-sm text-red-600">{err.message}</p> : null}
        <div className="mt-4 border-t border-mist pt-4">
          {confirmCancel ? (
            <div className="flex flex-col gap-2">
              <Note tone="glow">Hủy khoản vay {item.coreLoanId ? `${item.coreLoanId} trên core` : ""} và đóng hồ sơ. Khách nhận thông báo TB-10. Không hoàn tác được.</Note>
              <div className="grid grid-cols-2 gap-2">
                <WebButton variant="secondary" disabled={busy} onClick={() => setConfirmCancel(false)}>Quay lại</WebButton>
                <WebButton variant="danger" disabled={busy} onClick={() => run("cancel", {}, `Đã hủy ${item.contractId}.`)}>Xác nhận hủy</WebButton>
              </div>
            </div>
          ) : (
            <WebButton variant="danger" className="w-full" disabled={busy} onClick={() => setConfirmCancel(true)}>Hủy khoản vay</WebButton>
          )}
        </div>
      </Panel>
    </div>
  );
}

export default dynamic(() => Promise.resolve(OpsPage), { ssr: false });
