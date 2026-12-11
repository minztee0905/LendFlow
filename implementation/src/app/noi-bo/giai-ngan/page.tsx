"use client";
// SCR-12 Giải ngân lỗi (US-23): danh sách bên trái, khung xử lý bên phải.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { money, Note, SandboxBox } from "@/components/mobile";
import { dateTime, KV, Panel, selectClass, Shell, table, waited, WebButton, webInput } from "@/components/web";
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
        <>
          <Switches />
          {done ? <Note tone="mint">{done}</Note> : null}
          <div className={table.wrap}>
            <table className="w-full text-sm">
              <thead className={table.head}>
                <tr>
                  <th className={table.th}>Mã hợp đồng</th>
                  <th className={table.th}>Khách hàng</th>
                  <th className={table.th}>Số tiền</th>
                  <th className={table.th}>Bước lỗi</th>
                  <th className={table.th}>Mã lỗi</th>
                  <th className={table.th}>Số lần đã gửi</th>
                  <th className={table.th}>Đã chờ</th>
                  <th className={table.th}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {items?.map((r) => (
                  <tr key={r.id} className={`${table.row} ${selected === r.id ? "bg-lumen/5" : ""}`}>
                    <td className={`${table.td} font-semibold text-lumen`}>{r.contractId}</td>
                    <td className={table.td}>{r.fullName}</td>
                    <td className={table.td}>{money(r.amount)}</td>
                    <td className={table.td}>{r.kind === "CORE" ? "Tạo khoản vay" : "Lệnh chi"}</td>
                    <td className={table.td}>{r.code ?? "–"}</td>
                    <td className={table.td}>{r.payouts.length}</td>
                    <td className={table.td}>{waited(r.since)}</td>
                    <td className={table.td}>
                      <button className="font-medium text-lumen hover:underline" onClick={() => { setSelected(r.id); setDone(null); }}>
                        {r.kind === "CORE" ? "Thử lại" : "Xử lý"}
                      </button>
                    </td>
                  </tr>
                ))}
                {items && items.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-ink/50">Không có khoản nào lỗi</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
          {current ? <Handle key={current.id} item={current} onDone={(m) => { setDone(m); setSelected(null); load(); }} /> : null}
        </>
      )}
    </Shell>
  );
}

const SWITCHES = [
  { key: "payout", label: "Cổng giải ngân", options: [["", "Bình thường"], ["BENEFICIARY_BANK_UNAVAILABLE", "Lỗi tạm thời"], ["ACCOUNT_CLOSED", "Tài khoản đóng"]] },
  { key: "core-loan", label: "Core: tạo khoản vay", options: [["", "Bình thường"], ["UNAVAILABLE", "Không phản hồi"]] },
] as const;

/** Công tắc tạo khoản lỗi ngay tại màn hình; đủ bộ công tắc ở trang /gia-lap. */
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
  const last = item.payouts.at(-1);
  const oldAccount = last ?? { ...item.contractAccount, failureCode: null };

  return (
    <div className="grid grid-cols-[1fr_400px] items-start gap-6">
      <Panel title={`${item.contractId} · ${item.fullName}`}>
        <KV label="Tài khoản cũ">
          {BANKS[oldAccount.bankCode] ?? oldAccount.bankCode} {oldAccount.last4}
          {oldAccount.failureCode === "ACCOUNT_CLOSED" ? " (đã đóng)" : ""}
        </KV>
        <KV label="Khoản vay trên core">{item.coreLoanId ? `${item.coreLoanId} · Chờ giải ngân` : "Chưa tạo"}</KV>
        <KV label="Nguyên nhân">{item.cause}</KV>
        <KV label="Số tiền giải ngân">{money(item.amount)}</KV>
        <KV label="Lệnh đã gửi">
          {item.payouts.length ? item.payouts.map((p) => <span key={p.id} className="block">{p.id} {p.status} {p.failureCode ? `· ${p.failureCode}` : ""}</span>) : "Chưa gửi"}
        </KV>
        <KV label="Lỗi từ">{dateTime(item.since)}</KV>
      </Panel>

      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(20,33,61,0.06)]">
        {item.kind === "CORE" ? (
          <>
            <Note tone="glow">
              Gửi lại yêu cầu tạo khoản vay với cùng khóa idempotency {item.contractId}, nên core không tạo khoản thứ hai (Q-17).
              Khoản vay được tạo thì lệnh chi tự gửi.
            </Note>
            <WebButton disabled={busy} onClick={() => run("retry-loan", {}, `Đã gửi lại ${item.contractId}.`)}>Thử lại</WebButton>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1.5 text-sm" role="group" aria-label="Tài khoản mới của khách">
              <span>Tài khoản mới của khách</span>
              <div className="grid grid-cols-[130px_1fr] gap-2">
                <select className={selectClass} value={bankCode} onChange={(e) => setBankCode(e.target.value)} aria-label="Ngân hàng">
                  {BANK_LIST.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
                </select>
                <input
                  className={webInput(err?.field === "accountNumber" ? err.message : null)}
                  inputMode="numeric"
                  aria-label="Số tài khoản"
                  placeholder="Số tài khoản"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                />
              </div>
              {err?.field === "accountNumber" ? <span className="text-xs text-red-600">{err.message}</span> : null}
            </div>
            <Note tone="glow">
              Tài khoản mới phải đứng tên khách và chưa nhận giải ngân cho người khác (BR-SG-01, BR-SG-02). Số tiền giải ngân không sửa được (BR-DB-02).
            </Note>
            <WebButton disabled={busy || accountNumber.length < 6} onClick={() => run("resend", { bankCode, accountNumber }, `Đã gửi lệnh chi mới cho ${item.contractId}.`)}>
              Xác minh và gửi lại
            </WebButton>
          </>
        )}
        {err && err.field !== "accountNumber" ? <p className="text-sm text-red-600">{err.message}</p> : null}
        {confirmCancel ? (
          <>
            <Note tone="glow">Hủy khoản vay {item.coreLoanId ?? ""} trên core và đóng hồ sơ; khách nhận thông báo TB-10. Không hoàn tác được.</Note>
            <div className="grid grid-cols-2 gap-2">
              <WebButton variant="secondary" disabled={busy} onClick={() => setConfirmCancel(false)}>Quay lại</WebButton>
              <WebButton variant="danger" disabled={busy} onClick={() => run("cancel", {}, `Đã hủy ${item.contractId}.`)}>Xác nhận hủy</WebButton>
            </div>
          </>
        ) : (
          <WebButton variant="secondary" disabled={busy} onClick={() => setConfirmCancel(true)}>Hủy giải ngân</WebButton>
        )}
      </section>
    </div>
  );
}

export default dynamic(() => Promise.resolve(OpsPage), { ssr: false });
