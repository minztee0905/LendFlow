"use client";
// SCR-11 Thẩm định hồ sơ (US-12 đến US-15).
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Chip, date, money, Note, SandboxBox } from "@/components/mobile";
import { dateTime, KV, Panel, selectClass, Shell, waited, WebButton, webInput } from "@/components/web";
import { ApiError, staffApi } from "@/lib/client";
import type { CaseView } from "@/lib/lendflow/underwriting";

const pct = (r: number | null | undefined) => (r == null ? "–" : `${(r * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`);

const ACTION: Record<string, string> = {
  APPLICATION_CREATED: "Tạo hồ sơ", CONSENTS_GIVEN: "Đồng ý xử lý dữ liệu", EKYC_STARTED: "Bắt đầu eKYC", EKYC_PASSED: "eKYC đạt",
  EKYC_ATTEMPT_FAILED: "eKYC chưa đạt", EKYC_FAILED: "eKYC không đạt lần 3", CIC_OTP_SENT: "Gửi OTP đồng ý tra CIC", OTP_INVALID: "Nhập sai OTP",
  OTP_EXPIRED: "OTP hết hạn", CORE_EXPOSURE_FAILED: "Core không phản hồi", CORE_EXPOSURE_RETRY: "Thử lại tra dư nợ",
  SCREENING_PASSED: "Qua sàng lọc D1", CIC_CONSENT_GIVEN: "Đồng ý tra CIC", CIC_FAILED: "CIC không phản hồi", CIC_REUSED: "Dùng lại báo cáo CIC",
  SCORING_FAILED: "Chấm điểm không phản hồi", REFERRED: "Chuyển thẩm định", TASK_ASSIGNED: "Nhận hồ sơ", FIRST_APPROVAL: "Duyệt lần một",
  SECOND_APPROVAL: "Phê duyệt thứ hai", SECOND_REJECTION: "Từ chối ở phê duyệt thứ hai", MANUAL_APPROVED: "Thẩm định viên duyệt",
  MANUAL_REJECTED: "Thẩm định viên từ chối", AUTO_APPROVED: "Tự động duyệt", AUTO_REJECTED: "Tự động từ chối",
  RERUN_FAILED: "Chạy lại, CIC vẫn lỗi", RERUN_REFERRED: "Chạy lại, vẫn cần thẩm định",
};

const OUTCOME: Record<string, { text: string; tone: "mint" | "ink" }> = {
  MANUAL_APPROVED: { text: "Đã duyệt", tone: "mint" }, AUTO_APPROVED: { text: "Tự động duyệt sau khi chạy lại", tone: "mint" },
  MANUAL_REJECTED: { text: "Đã từ chối", tone: "ink" }, AUTO_REJECTED: { text: "Tự động từ chối sau khi chạy lại", tone: "ink" },
};

const STATUS_CHIP: Record<string, { text: string; tone: "glow" | "lumen" | "mint" | "ink" }> = {
  REFERRED: { text: "Chuyển thẩm định", tone: "glow" },
  PENDING_SECOND_APPROVAL: { text: "Chờ phê duyệt thứ hai", tone: "lumen" },
  OFFERED: { text: "Đã duyệt", tone: "mint" },
  REJECTED: { text: "Đã từ chối", tone: "ink" },
};

function CasePage({ id }: { id: string }) {
  const [view, setView] = useState<CaseView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => staffApi<CaseView>(`/api/underwriting/${id}`).then(setView, (e) => setError(e.message)), [id]);
  useEffect(() => {
    load();
  }, [load]);
  const st = view ? STATUS_CHIP[view.status] ?? { text: view.status, tone: "ink" as const } : null;

  return (
    <Shell
      roles={["UNDERWRITER", "RISK_MANAGER"]}
      title={`${id}${view ? ` · ${view.customer.fullName}` : ""}`}
      chips={view && st ? (
        <>
          <Chip tone={st.tone}>{st.text}</Chip>
          {view.rules.map((r) => <Chip key={r.code} tone="lumen">{r.code} {r.text}</Chip>)}
          <span className="ml-auto text-sm text-ink/60">Đã chờ {waited(view.task.createdAt)}</span>
        </>
      ) : null}
    >
      {() =>
        error ? <Note tone="glow">{error}</Note>
        : !view ? null
        : (
          <div className="grid grid-cols-[1fr_360px] items-start gap-6">
            <Details v={view} />
            <div className="sticky top-8 flex flex-col gap-4">
              <Decision v={view} id={id} reload={load} />
            </div>
          </div>
        )
      }
    </Shell>
  );
}

// Đăng nhập giả lập nằm trong trình duyệt nên chỉ render ở client.
export const Case = dynamic(() => Promise.resolve(CasePage), { ssr: false });

const yes = (v: boolean | null | undefined, t: string, f: string) => (v == null ? "–" : v ? t : f);

function Details({ v }: { v: CaseView }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        <Panel title="Hồ sơ">
          <KV label="Số tiền đề nghị">{money(v.request.amount)}</KV>
          <KV label="Kỳ hạn">{v.request.term} tháng</KV>
          <KV label="Thu nhập khai báo">{money(v.request.income)}</KV>
          <KV label="Tuổi">{v.customer.age}</KV>
        </Panel>
        <Panel title="eKYC">
          <KV label="Kết quả">{v.ekyc ? "Đạt" : "–"}</KV>
          <KV label="Chip CCCD">{yes(v.ekyc?.chipAuthentic, "Hợp lệ", "Không hợp lệ")}</KV>
          <KV label="Khớp khuôn mặt">{v.ekyc?.faceScore?.toLocaleString("vi-VN") ?? "–"}</KV>
          <KV label="Người thật">{yes(v.ekyc?.liveness, "Đạt", "Không đạt")}</KV>
        </Panel>
        <Panel title={v.cic ? `CIC (tra ${dateTime(v.cic.queriedAt)})` : "CIC"}>
          {v.cic ? (
            <>
              <KV label="Nhóm nợ cao nhất">{v.cic.hasRecord ? v.cic.worstGroup ?? "–" : "Không có bản ghi"}</KV>
              <KV label="Số tổ chức đang vay">{v.cic.lenders}</KV>
              <KV label="Dư nợ tổ chức khác">{money(v.cic.outstanding)}</KV>
              <KV label="Nợ xấu 36 tháng">{v.cic.badDebt36m ? "Có" : "Không"}</KV>
            </>
          ) : (
            <p className="py-2.5 text-sm text-ink/70">CIC không phản hồi. Chạy lại tra CIC và chấm điểm trước khi quyết định (A-34).</p>
          )}
        </Panel>
        <Panel title="Điểm tín dụng">
          <KV label="Điểm">{v.score ? `${v.score.score} (nhóm ${v.score.band})` : "–"}</KV>
          <KV label="Mô hình">{v.score?.model ?? "–"}</KV>
          <KV label="Yếu tố chính">{v.score?.reasonCodes[0] ?? "–"}</KV>
          <KV label="Phiên bản rule">{v.ruleset}</KV>
        </Panel>
      </div>

      <Panel title="Hạn mức (D4)">
        {v.limit ? (
          <>
            <KV label="Hạn mức">{money(v.limit.creditLimit)}</KV>
            <KV label="Lãi suất">{pct(v.limit.annualRate)}/năm (chỉ đọc)</KV>
            <KV label="DTI hiện tại">{pct(v.dtiNow)}</KV>
            <KV label={`DTI sau vay với ${Math.min(v.request.amount, v.limit.creditLimit) / 1e6} triệu`}>{pct(v.dtiAfterRequested)}</KV>
          </>
        ) : (
          <p className="py-2.5 text-sm text-ink/70">Chưa tính, cần chạy lại tra CIC và chấm điểm (A-34).</p>
        )}
      </Panel>

      <div className="grid grid-cols-2 gap-4">
        <Panel title="Dư nợ tại Lumen">
          <KV label="Dư nợ">{money(v.exposure.outstandingBalance)}</KV>
          <KV label="Kỳ trả hằng tháng">{money(v.exposure.monthlyInstallment)}</KV>
          <KV label="Số ngày quá hạn">{v.exposure.maxDaysPastDue}</KV>
        </Panel>
        <Panel title="Khách hàng">
          <KV label="Số CCCD">{v.customer.idLast4}</KV>
          <KV label="Ngày sinh">{date(v.customer.dateOfBirth)}</KV>
          <KV label="Điện thoại">{v.customer.phone}</KV>
        </Panel>
      </div>

      {v.duplicates.length ? (
        <Panel title="Hồ sơ trùng (BR-EL-05)">
          {v.duplicates.map((d) => (
            <KV key={d.type + d.applicationId} label={`Trùng ${d.type === "PHONE" ? "số điện thoại" : "thiết bị"}`}>{d.applicationId} ({d.status})</KV>
          ))}
        </Panel>
      ) : null}

      <Panel title="Nhật ký hồ sơ">
        <ol className="flex flex-col text-sm">
          {v.history.map((h, i) => (
            <li key={i} className="grid grid-cols-[140px_1fr_auto] gap-3 border-b border-mist py-2 last:border-0">
              <span className="text-ink/50">{dateTime(h.at)}</span>
              <span>
                {ACTION[h.action] ?? h.action}
                {h.toStatus ? <span className="text-ink/40"> → {h.toStatus}</span> : null}
                {typeof h.details.note === "string" && h.details.note ? <span className="block text-ink/60">“{h.details.note}”</span> : null}
              </span>
              <span className="text-ink/60">{h.actor}</span>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}

/** Mã lý do: một danh sách, chia nhóm Duyệt và Từ chối (BR-CR-09, A-40). */
function ReasonSelect({ v, value, onChange }: { v: CaseView; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span>Mã lý do (bắt buộc)</span>
      <select className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Chọn mã lý do</option>
        <optgroup label="Duyệt">
          {Object.entries(v.reasons.approve).map(([k, t]) => <option key={k} value={k}>{k} · {t}</option>)}
        </optgroup>
        <optgroup label="Từ chối">
          {Object.entries(v.reasons.reject).map(([k, t]) => <option key={k} value={k}>{k} · {t}</option>)}
        </optgroup>
      </select>
    </label>
  );
}

function NoteInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span>Ghi chú</span>
      <input className={webInput()} value={value} maxLength={500} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function useAction(id: string, reload: () => void) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const run = async (action: string, body: unknown = {}) => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const r = await staffApi<{ message?: string }>(`/api/underwriting/${id}/${action}`, body);
      if (r.message) setMsg(r.message);
      await reload();
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(false);
    }
  };
  return { busy, err, msg, run };
}

function DecisionFrame({ children }: { children: ReactNode }) {
  return <section className="flex flex-col gap-3 rounded-2xl bg-white p-6 ring-1 ring-lumen shadow-[0_8px_24px_rgba(20,33,61,0.08)]">{children}</section>;
}

function Decision({ v, id, reload }: { v: CaseView; id: string; reload: () => void }) {
  const act = useAction(id, reload);
  if (v.final) {
    const o = OUTCOME[v.final.outcome];
    return (
      <DecisionFrame>
        <div className="flex items-center justify-between"><h2 className="font-semibold">Kết quả</h2><Chip tone={o.tone}>{o.text}</Chip></div>
        {act.msg ? <Note tone="mint">{act.msg}</Note> : null}
        <div>
          {v.final.amount ? <KV label="Số tiền duyệt">{money(v.final.amount)}</KV> : null}
          {v.final.term ? <KV label="Kỳ hạn">{v.final.term} tháng</KV> : null}
          {v.final.reason ? <KV label="Lý do">{v.final.reason}</KV> : null}
          {v.task.firstApprover && v.task.secondApprover ? <KV label="Duyệt lần một">{v.task.firstApprover}</KV> : null}
          <KV label="Người quyết định">{v.final.by}</KV>
          <KV label="Lúc">{dateTime(v.final.at)}</KV>
        </div>
        <p className="text-xs text-ink/50">Khách nhận thông báo theo mẫu, không thấy lý do (BR-GEN-03).</p>
      </DecisionFrame>
    );
  }
  if (v.pending) return <PendingSecond v={v} act={act} />;
  return <DecideForm v={v} act={act} id={id} />;
}

type Act = ReturnType<typeof useAction>;

function PendingSecond({ v, act }: { v: CaseView; act: Act }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const p = v.pending!;
  const isApprove = reason in v.reasons.approve;
  return (
    <DecisionFrame>
      <h2 className="font-semibold">Phê duyệt thứ hai</h2>
      <div>
        <KV label="Số tiền duyệt">{money(p.amount)}</KV>
        <KV label="Kỳ hạn">{p.term} tháng</KV>
        <KV label="Lãi suất">{pct(p.annualRate)}/năm</KV>
        <KV label="Duyệt lần một">{p.by}</KV>
        <KV label="Lý do">{p.reason}</KV>
      </div>
      {v.can.second ? (
        <>
          <ReasonSelect v={v} value={reason} onChange={setReason} />
          <NoteInput value={note} onChange={setNote} />
          <Note>Hồ sơ có dấu hiệu trùng lặp (RF-01) nên cần người thứ hai, khác người duyệt lần một (BR-CR-08).</Note>
          {act.err ? <p className="text-sm text-red-600">{act.err.message}</p> : null}
          <WebButton disabled={act.busy || !isApprove} onClick={() => act.run("second-approve", { reason, note })}>Phê duyệt</WebButton>
          <WebButton variant="secondary" disabled={act.busy || !(reason in v.reasons.reject)} onClick={() => act.run("second-reject", { reason, note })}>Từ chối</WebButton>
        </>
      ) : (
        <Note tone="glow">{v.readOnlyReason ?? "Chỉ xem"}</Note>
      )}
    </DecisionFrame>
  );
}

interface Quote { creditLimit: number; annualRate: number; installment: number | null; dtiAfter: number | null; error: string | null }

function DecideForm({ v, act, id }: { v: CaseView; act: Act; id: string }) {
  const [term, setTerm] = useState(v.request.term);
  const [amount, setAmount] = useState(String(Math.min(v.request.amount, v.limit?.creditLimit ?? v.request.amount)));
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [cic, setCic] = useState<"RECOVERED" | "TIMEOUT">("RECOVERED");
  const can = v.can.decide;
  const noLimit = !v.limit;
  const n = Number(amount.replace(/\D/g, ""));

  useEffect(() => {
    if (noLimit || !can) return;
    const t = setTimeout(() => staffApi<Quote>(`/api/underwriting/${id}/limit`, { term, amount: n }).then(setQuote, () => setQuote(null)), 200);
    return () => clearTimeout(t);
  }, [id, term, n, noLimit, can]);

  const rerun = async () => {
    // Giả lập: đặt kết quả CIC cho lần chạy lại rồi trả công tắc về giá trị cũ (có thể đang bật ở /gia-lap).
    const set = (value: string | null) =>
      fetch("/sandbox/switches", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: "cic", value }) });
    const before = ((await fetch("/sandbox/switches").then((r) => r.json())) as { key: string; value: string }[]).find((x) => x.key === "cic")?.value ?? null;
    await set(cic);
    await act.run("rerun");
    await set(before);
  };

  const amountError = act.err?.field === "amount" ? act.err.message : quote?.error ?? null;
  const isApprove = reason in v.reasons.approve;
  const isReject = reason in v.reasons.reject;
  const disabled = !can || act.busy;
  return (
    <DecisionFrame>
      <h2 className="font-semibold">Quyết định</h2>
      {act.msg ? <Note tone="lumen">{act.msg}</Note> : null}
      {v.readOnlyReason ? <Note tone="glow">{v.readOnlyReason}</Note> : null}
      <label className="flex flex-col gap-1.5 text-sm">
        <span>Số tiền duyệt</span>
        <input
          className={webInput(amountError)}
          inputMode="numeric"
          disabled={disabled || noLimit}
          value={n ? `${n.toLocaleString("vi-VN")} đ` : ""}
          onChange={(e) => setAmount(e.target.value)}
        />
        {amountError ? <span className="text-xs text-red-600">{amountError}</span> : null}
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span>Kỳ hạn</span>
        <select className={selectClass} value={term} disabled={disabled || noLimit} onChange={(e) => setTerm(Number(e.target.value))}>
          {Array.from({ length: v.request.term - 5 }, (_, i) => v.request.term - i).map((t) => <option key={t} value={t}>{t} tháng</option>)}
        </select>
      </label>
      {can ? <ReasonSelect v={v} value={reason} onChange={setReason} /> : null}
      {can ? <NoteInput value={note} onChange={setNote} /> : null}
      <Note>
        {noLimit ? (
          <>Chưa có hạn mức vì thiếu CIC. Chạy lại tra CIC và chấm điểm trước khi duyệt (A-34).</>
        ) : (
          <>
            Không được vượt hạn mức {money(quote?.creditLimit ?? v.limit!.creditLimit)}. Rút ngắn kỳ hạn thì hạn mức được tính lại.
            {quote?.installment ? <span className="mt-1 block">Kỳ trả {money(quote.installment)}, DTI sau vay {pct(quote.dtiAfter)}.</span> : null}
          </>
        )}
      </Note>
      {v.rules.some((r) => r.code === "RF-01") && can ? <Note tone="glow">Duyệt xong cần một thẩm định viên khác phê duyệt (BR-CR-08).</Note> : null}
      {act.err && act.err.field !== "amount" ? <p className="text-sm text-red-600">{act.err.message}</p> : null}
      <WebButton
        disabled={disabled || noLimit || !isApprove || !!quote?.error || !quote}
        onClick={() => act.run("approve", { amount: n, term, reason, note })}
      >
        Duyệt
      </WebButton>
      <WebButton variant="secondary" disabled={disabled || !isReject} onClick={() => act.run("reject", { reason, note })}>Từ chối</WebButton>
      {v.can.rerun ? (
        <>
          <SandboxBox title="Kết quả CIC khi chạy lại">
            <div className="flex gap-4">
              {(["RECOVERED", "TIMEOUT"] as const).map((k) => (
                <label key={k} className="flex items-center gap-2">
                  <input type="radio" checked={cic === k} onChange={() => setCic(k)} className="accent-lumen" />
                  {k === "RECOVERED" ? "CIC phản hồi" : "Vẫn không phản hồi"}
                </label>
              ))}
            </div>
          </SandboxBox>
          <WebButton variant="secondary" disabled={act.busy} onClick={rerun}>{act.busy ? "Đang chạy lại…" : "Chạy lại CIC và chấm điểm"}</WebButton>
        </>
      ) : null}
    </DecisionFrame>
  );
}
