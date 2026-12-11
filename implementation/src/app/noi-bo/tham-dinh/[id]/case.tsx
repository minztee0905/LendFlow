"use client";
// SCR-11 Thẩm định hồ sơ (US-12 đến US-15).
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Chip, date, money, Note, SandboxBox } from "@/components/mobile";
import { dateTime, KV, Panel, selectClass, Shell, waited, WebButton, webInput } from "@/components/web";
import { ApiError, staffApi } from "@/lib/client";
import type { CaseView } from "@/lib/lendflow/underwriting";

const pct = (r: number | null | undefined) => (r == null ? "–" : `${(r * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`);
const CIC_CLASS = { MISSING: "Thiếu", REJECT: "Nợ xấu", NO_HISTORY: "Không lịch sử", WARNING: "Cảnh báo", NORMAL: "Bình thường" } as const;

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

function CasePage({ id }: { id: string }) {
  const [view, setView] = useState<CaseView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => staffApi<CaseView>(`/api/underwriting/${id}`).then(setView, (e) => setError(e.message)), [id]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <Shell
      roles={["UNDERWRITER", "RISK_MANAGER"]}
      title={
        <span className="flex items-center gap-3">
          <Link href="/noi-bo/tham-dinh" className="text-ink/50 hover:text-ink">Hàng đợi</Link>
          <span className="text-ink/30">/</span>
          <span>{id}{view ? ` · ${view.customer.fullName}` : ""}</span>
        </span>
      }
      actions={view ? <span className="text-sm text-ink/60">Đã chờ {waited(view.task.createdAt)}</span> : null}
    >
      {() =>
        error ? <Note tone="glow">{error}</Note>
        : !view ? null
        : (
          <div className="grid grid-cols-[1fr_400px] items-start gap-6">
            <Details v={view} />
            <div className="sticky top-6 flex flex-col gap-4">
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

function Details({ v }: { v: CaseView }) {
  return (
    <div className="flex flex-col gap-4">
      <Panel title="Lý do chuyển thẩm định">
        <ul className="flex flex-col gap-2">
          {v.rules.map((r) => (
            <li key={r.code} className="flex items-center gap-3 text-sm">
              <span className="rounded bg-glow/20 px-2 py-0.5 text-xs font-semibold">{r.code}</span>
              {r.text}
            </li>
          ))}
        </ul>
        {v.duplicates.length ? (
          <div className="mt-3 rounded-xl bg-mist p-3 text-sm">
            <p className="font-medium">Hồ sơ trùng (BR-EL-05)</p>
            {v.duplicates.map((d) => (
              <p key={d.type + d.applicationId} className="text-ink/70">
                Trùng {d.type === "PHONE" ? "số điện thoại" : "thiết bị"} với {d.applicationId} ({d.status})
              </p>
            ))}
          </div>
        ) : null}
      </Panel>

      <div className="grid grid-cols-2 gap-4">
        <Panel title="Khách hàng">
          <KV label="Họ tên">{v.customer.fullName}</KV>
          <KV label="Số CCCD">{v.customer.idLast4}</KV>
          <KV label="Ngày sinh">{date(v.customer.dateOfBirth)} ({v.customer.age} tuổi)</KV>
          <KV label="Tuổi khi đáo hạn">{v.customer.ageAtMaturity}</KV>
          <KV label="Điện thoại">{v.customer.phone}</KV>
        </Panel>
        <Panel title="Đề nghị của khách">
          <KV label="Số tiền">{money(v.request.amount)}</KV>
          <KV label="Kỳ hạn">{v.request.term} tháng</KV>
          <KV label="Thu nhập tháng">{money(v.request.income)}</KV>
          <KV label="Nộp đủ lúc">{dateTime(v.request.submittedAt)}</KV>
        </Panel>
        <Panel title="eKYC" aside={v.ekyc ? <Chip tone="mint">Đạt</Chip> : null}>
          <KV label="Số lần thử">{v.ekyc?.attempts ?? "–"}</KV>
          <KV label="Mã bằng chứng">{v.ekyc?.evidenceId ?? "–"}</KV>
          <KV label="Hoàn tất">{dateTime(v.ekyc?.completedAt)}</KV>
        </Panel>
        <Panel title="Dư nợ tại Lumen">
          <KV label="Dư nợ">{money(v.exposure.outstandingBalance)}</KV>
          <KV label="Kỳ trả hằng tháng">{money(v.exposure.monthlyInstallment)}</KV>
          <KV label="Số ngày quá hạn">{v.exposure.maxDaysPastDue}</KV>
        </Panel>
        <Panel title="Báo cáo CIC" aside={<Chip tone={v.cicClass === "NORMAL" ? "mint" : "glow"}>{CIC_CLASS[v.cicClass]}</Chip>}>
          {v.cic ? (
            <>
              <KV label="Có bản ghi">{v.cic.hasRecord ? "Có" : "Không"}</KV>
              <KV label="Nhóm nợ cao nhất hiện tại">{v.cic.worstGroup ?? "–"}</KV>
              <KV label="Số tổ chức đang vay">{v.cic.lenders}</KV>
              <KV label="Dư nợ tại tổ chức khác">{money(v.cic.outstanding)}</KV>
              <KV label="Nợ nhóm 3–5 trong 36 tháng">{v.cic.badDebt36m ? "Có" : "Không"}</KV>
              <KV label="Tra lúc">{dateTime(v.cic.queriedAt)}</KV>
            </>
          ) : (
            <p className="text-sm text-ink/60">CIC không phản hồi. Chưa tính hạn mức D4 (A-34).</p>
          )}
        </Panel>
        <Panel title="Điểm tín dụng" aside={v.score ? <Chip tone="lumen">Nhóm {v.score.band}</Chip> : null}>
          {v.score ? (
            <>
              <KV label="Điểm">{v.score.score}</KV>
              <KV label="Mô hình">{v.score.model}</KV>
              <div className="pt-2 text-sm">
                <p className="text-ink/60">Yếu tố ảnh hưởng (reasonCodes)</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {v.score.reasonCodes.map((c) => <span key={c} className="rounded bg-mist px-1.5 py-0.5 text-xs">{c}</span>)}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-ink/60">Chưa có điểm.</p>
          )}
        </Panel>
      </div>

      <Panel title={`Hạn mức D4 cho kỳ hạn ${v.request.term} tháng`}>
        {v.limit ? (
          <div className="grid grid-cols-2 gap-x-8">
            <div>
              <KV label="Nghĩa vụ trả nợ hiện tại">{money(v.limit.obligationNow)}</KV>
              <KV label="DTI hiện tại">{pct(v.dtiNow)}</KV>
              <KV label="Kỳ trả tối đa (DTI 50%)">{money(v.limit.maxInstallment)}</KV>
              <KV label="Lãi suất">{pct(v.limit.annualRate)}/năm</KV>
            </div>
            <div>
              <KV label="Hạn mức theo DTI">{money(v.limit.limitByDti)}</KV>
              <KV label="Hạn mức theo thu nhập">{money(v.limit.limitByIncome)}</KV>
              <KV label="Room đến 100 triệu">{money(v.limit.room)}</KV>
              <KV label="Hạn mức">{<strong>{money(v.limit.creditLimit)}</strong>}</KV>
            </div>
          </div>
        ) : (
          <p className="text-sm text-ink/60">Chưa tính, cần chạy lại tra CIC và chấm điểm (A-34).</p>
        )}
      </Panel>

      <Panel title="Nhật ký hồ sơ">
        <ol className="flex flex-col gap-2 text-sm">
          {v.history.map((h, i) => (
            <li key={i} className="grid grid-cols-[140px_1fr_auto] gap-3 border-b border-mist pb-2 last:border-0">
              <span className="text-ink/50">{dateTime(h.at)}</span>
              <span>{ACTION[h.action] ?? h.action}{h.toStatus ? <span className="text-ink/40"> → {h.toStatus}</span> : null}</span>
              <span className="text-ink/60">{h.actor}</span>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}

function ReasonSelect({ list, value, onChange, error }: { list: Record<string, string>; value: string; onChange: (v: string) => void; error?: string | null }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">Mã lý do</span>
      <select className={`${selectClass} ${error ? "border-red-500" : ""}`} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Chọn mã lý do</option>
        {Object.entries(list).map(([k, t]) => <option key={k} value={k}>{k} · {t}</option>)}
      </select>
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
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

function Decision({ v, id, reload }: { v: CaseView; id: string; reload: () => void }) {
  const act = useAction(id, reload);
  if (v.final) {
    const o = OUTCOME[v.final.outcome];
    return (
      <Panel title="Kết quả" aside={<Chip tone={o.tone}>{o.text}</Chip>}>
        {act.msg ? <div className="mb-3"><Note tone="mint">{act.msg}</Note></div> : null}
        {v.final.amount ? <KV label="Số tiền duyệt">{money(v.final.amount)}</KV> : null}
        {v.final.term ? <KV label="Kỳ hạn">{v.final.term} tháng</KV> : null}
        {v.final.reason ? <KV label="Lý do">{v.final.reason}</KV> : null}
        <KV label="Người quyết định">{v.final.by}</KV>
        {v.task.firstApprover && v.task.secondApprover ? <KV label="Duyệt lần một">{v.task.firstApprover}</KV> : null}
        <KV label="Lúc">{dateTime(v.final.at)}</KV>
        <p className="mt-3 text-xs text-ink/50">Khách nhận thông báo theo mẫu, không thấy lý do (BR-GEN-03).</p>
      </Panel>
    );
  }
  return (
    <>
      {act.msg ? <Note tone="lumen">{act.msg}</Note> : null}
      {v.readOnlyReason ? <Note tone="glow">{v.readOnlyReason}</Note> : null}
      {v.pending ? <PendingSecond v={v} act={act} /> : null}
      {v.can.rerun ? <Rerun act={act} /> : null}
      {v.can.decide ? <DecideForm v={v} act={act} id={id} /> : null}
    </>
  );
}

type Act = ReturnType<typeof useAction>;

function PendingSecond({ v, act }: { v: CaseView; act: Act }) {
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<"approve" | "reject">("approve");
  const p = v.pending!;
  return (
    <Panel title="Chờ phê duyệt thứ hai" aside={<Chip tone="lumen">RF-01</Chip>}>
      <KV label="Số tiền duyệt">{money(p.amount)}</KV>
      <KV label="Kỳ hạn">{p.term} tháng</KV>
      <KV label="Lãi suất">{pct(p.annualRate)}/năm</KV>
      <KV label="Duyệt lần một">{p.by} · {dateTime(p.at)}</KV>
      <KV label="Lý do">{p.reason}</KV>
      {v.can.second ? (
        <div className="mt-4 flex flex-col gap-3">
          <ModeTabs mode={mode} setMode={(m) => { setMode(m); setReason(""); }} />
          <ReasonSelect list={mode === "approve" ? v.reasons.approve : v.reasons.reject} value={reason} onChange={setReason} error={act.err?.field === "reason" ? act.err.message : null} />
          {act.err && act.err.field !== "reason" ? <p className="text-sm text-red-600">{act.err.message}</p> : null}
          <WebButton
            variant={mode === "approve" ? "primary" : "danger"}
            disabled={act.busy || !reason}
            onClick={() => act.run(mode === "approve" ? "second-approve" : "second-reject", { reason })}
          >
            {mode === "approve" ? "Phê duyệt" : "Từ chối"}
          </WebButton>
        </div>
      ) : null}
    </Panel>
  );
}

function ModeTabs({ mode, setMode }: { mode: "approve" | "reject"; setMode: (m: "approve" | "reject") => void }) {
  return (
    <div className="grid grid-cols-2 rounded-lg bg-mist p-1 text-sm font-medium">
      {(["approve", "reject"] as const).map((m) => (
        <button key={m} onClick={() => setMode(m)} className={`rounded-md py-1.5 ${mode === m ? "bg-white shadow-sm" : "text-ink/60"}`}>
          {m === "approve" ? "Duyệt" : "Từ chối"}
        </button>
      ))}
    </div>
  );
}

function Rerun({ act }: { act: Act }) {
  const [cic, setCic] = useState<"RECOVERED" | "TIMEOUT">("RECOVERED");
  const go = async () => {
    // Giả lập: đặt kết quả CIC cho lần chạy lại rồi trả công tắc về mặc định.
    await fetch("/sandbox/switches", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: "cic", value: cic }) });
    await act.run("rerun");
    await fetch("/sandbox/switches", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: "cic", value: null }) });
  };
  return (
    <Panel title="Chạy lại CIC và chấm điểm" aside={<Chip tone="glow">RF-07</Chip>}>
      <p className="mb-3 text-sm text-ink/70">Lần đầu CIC hoặc dịch vụ chấm điểm không phản hồi. Chạy lại để tính D2 đến D5 (US-15).</p>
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
      {act.err ? <p className="mt-3 text-sm text-red-600">{act.err.message}</p> : null}
      <WebButton className="mt-3 w-full" variant="secondary" disabled={act.busy} onClick={go}>
        {act.busy ? "Đang chạy lại…" : "Chạy lại CIC và chấm điểm"}
      </WebButton>
    </Panel>
  );
}

interface Quote { creditLimit: number; annualRate: number; installment: number | null; dtiAfter: number | null; error: string | null }

function DecideForm({ v, act, id }: { v: CaseView; act: Act; id: string }) {
  const [mode, setMode] = useState<"approve" | "reject">("approve");
  const [term, setTerm] = useState(v.request.term);
  const [amount, setAmount] = useState(String(Math.min(v.request.amount, v.limit?.creditLimit ?? v.request.amount)));
  const [reason, setReason] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const noLimit = !v.limit;
  const n = Number(amount.replace(/\D/g, ""));

  useEffect(() => {
    if (noLimit) return;
    const t = setTimeout(() => staffApi<Quote>(`/api/underwriting/${id}/limit`, { term, amount: n }).then(setQuote, () => setQuote(null)), 200);
    return () => clearTimeout(t);
  }, [id, term, n, noLimit]);

  const amountError = act.err?.field === "amount" ? act.err.message : quote?.error ?? null;
  return (
    <Panel title="Quyết định">
      <ModeTabs mode={mode} setMode={(m) => { setMode(m); setReason(""); }} />
      {mode === "approve" ? (
        <div className="mt-4 flex flex-col gap-3">
          {noLimit ? <Note tone="glow">Chưa có hạn mức vì thiếu CIC. Chạy lại tra CIC và chấm điểm trước khi duyệt (A-34).</Note> : null}
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Kỳ hạn</span>
            <select className={selectClass} value={term} disabled={noLimit} onChange={(e) => setTerm(Number(e.target.value))}>
              {Array.from({ length: v.request.term - 5 }, (_, i) => v.request.term - i).map((t) => <option key={t} value={t}>{t} tháng</option>)}
            </select>
            <span className="text-xs text-ink/50">Chỉ được rút ngắn kỳ hạn (BR-CR-07)</span>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Số tiền duyệt</span>
            <input
              className={webInput(amountError)}
              inputMode="numeric"
              disabled={noLimit}
              value={n ? n.toLocaleString("vi-VN") : ""}
              onChange={(e) => setAmount(e.target.value)}
            />
            {amountError ? <span className="text-xs text-red-600">{amountError}</span> : null}
          </label>
          <div className="rounded-xl bg-mist px-3 py-1">
            <KV label={`Hạn mức cho ${term} tháng`}>{quote ? money(quote.creditLimit) : "–"}</KV>
            <KV label="Lãi suất (chỉ đọc)">{v.limit ? `${pct(v.limit.annualRate)}/năm` : "–"}</KV>
            <KV label="Nhóm điểm (chỉ đọc)">{v.score?.band ?? "–"}</KV>
            <KV label="Kỳ trả">{money(quote?.installment)}</KV>
            <KV label="DTI sau vay">{pct(quote?.dtiAfter)}</KV>
          </div>
          <ReasonSelect list={v.reasons.approve} value={reason} onChange={setReason} error={act.err?.field === "reason" ? act.err.message : null} />
          {v.rules.some((r) => r.code === "RF-01") ? <Note tone="lumen">Hồ sơ có RF-01: sau khi duyệt cần một thẩm định viên khác phê duyệt (BR-CR-08).</Note> : null}
          {act.err && !["amount", "reason"].includes(act.err.field ?? "") ? <p className="text-sm text-red-600">{act.err.message}</p> : null}
          <WebButton disabled={act.busy || noLimit || !!quote?.error || !quote || !reason} onClick={() => act.run("approve", { amount: n, term, reason })}>
            Duyệt
          </WebButton>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <ReasonSelect list={v.reasons.reject} value={reason} onChange={setReason} error={act.err?.field === "reason" ? act.err.message : null} />
          <p className="text-xs text-ink/50">Khách nhận thông báo từ chối theo mẫu và không nộp lại được trong 30 ngày (BR-EL-04).</p>
          {act.err && act.err.field !== "reason" ? <p className="text-sm text-red-600">{act.err.message}</p> : null}
          <WebButton variant="danger" disabled={act.busy || !reason} onClick={() => act.run("reject", { reason })}>
            Từ chối
          </WebButton>
        </div>
      )}
    </Panel>
  );
}
