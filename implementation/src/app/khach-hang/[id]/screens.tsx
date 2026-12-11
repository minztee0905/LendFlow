"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Badge, Button, Card, Checkbox, Chip, date, Field, inputClass, money, Note, OtpInput, percent, Phone, Row, SandboxBox,
} from "@/components/mobile";
import { api, ApiError } from "@/lib/client";
import type { View } from "@/lib/lendflow/applications";
import { BANKS, PERSONAS } from "@/lib/sandbox/personas";

type V<S extends View["screen"]> = Extract<View, { screen: S }>;
type P<S extends View["screen"]> = { v: V<S>; refresh: () => Promise<void> };

const M = 1_000_000;
const bankName = (code: string) => BANKS.find((b) => b.code === code)?.name ?? code;

/** Gọi một thao tác của hồ sơ, giữ trạng thái đang gửi và lỗi. */
function useAction(id: string) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  async function run<T>(action: string, body: unknown = {}): Promise<T | null> {
    setBusy(true);
    setError(null);
    try {
      return await api<T>(`/api/applications/${id}/${action}`, body);
    } catch (e) {
      setError(e as ApiError);
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run, setError };
}

const OtpHint = ({ otp }: { otp: string }) => <p className="text-center text-xs text-ink/50">Mã OTP thử trên prototype: {otp}</p>;

// ---------- SCR-02 Đồng ý xử lý dữ liệu (US-03)

const CONSENTS = [
  { key: "data", title: "Xử lý dữ liệu cá nhân", version: "DLCN-2026.1", body: "Lumen thu thập họ tên, số CCCD, ngày sinh, số điện thoại để xét duyệt khoản vay và lưu theo thời hạn luật định." },
  { key: "bio", title: "Xử lý dữ liệu sinh trắc học", version: "STH-2026.1", body: "Lumen dùng ảnh khuôn mặt và dữ liệu chip CCCD để định danh bạn qua nhà cung cấp eKYC." },
];

export function Scr02({ v, refresh }: P<"SCR-02">) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<string | null>(null);
  const { busy, error, run } = useAction(v.id);
  const all = CONSENTS.every((c) => checked[c.key]);
  return (
    <Phone
      title="Đồng ý xử lý dữ liệu"
      step={1}
      back="/khach-hang"
      footer={<Button disabled={!all || busy} onClick={async () => (await run("consents")) && refresh()}>Tiếp tục</Button>}
    >
      <p className="text-sm text-ink/70">Để xét duyệt hồ sơ {v.id}, Lumen cần bạn đồng ý hai nội dung sau.</p>
      {CONSENTS.map((c) => (
        <Card key={c.key} className="flex flex-col gap-2">
          <Checkbox checked={!!checked[c.key]} onChange={(x) => setChecked({ ...checked, [c.key]: x })}>
            <span className="font-medium">Tôi đồng ý {c.title.toLowerCase()}</span>
          </Checkbox>
          <button className="self-start text-sm text-lumen" onClick={() => setOpen(open === c.key ? null : c.key)}>
            {open === c.key ? "Ẩn chi tiết" : "Xem chi tiết"}
          </button>
          {open === c.key ? <p className="rounded-lg bg-mist p-3 text-xs text-ink/70">{c.body} <br />Phiên bản {c.version}</p> : null}
        </Card>
      ))}
      {error ? <Note tone="glow">{error.message}</Note> : null}
    </Phone>
  );
}

// ---------- SCR-03 Định danh eKYC (US-04, US-05)

const FAILURE: Record<string, string> = {
  FACE_MISMATCH: "Khuôn mặt chưa khớp ảnh trên CCCD.",
  LIVENESS_FAILED: "Chưa xác nhận được người thật. Hãy thử ở nơi đủ sáng.",
  CHIP_NOT_AUTHENTIC: "Không đọc được chip CCCD hợp lệ.",
  ABANDONED: "Lần định danh trước chưa hoàn tất.",
};
const OUTCOMES = [
  { value: "PASSED", label: "Đạt" },
  { value: "FACE_MISMATCH", label: "Khuôn mặt không khớp" },
  { value: "LIVENESS_FAILED", label: "Không phải người thật" },
  { value: "CHIP_NOT_AUTHENTIC", label: "Chip CCCD giả" },
];

export function Scr03({ v, refresh }: P<"SCR-03">) {
  const [sdk, setSdk] = useState<{ sessionId: string; sdkToken: string } | null>(null);
  const [persona, setPersona] = useState("an");
  const [outcome, setOutcome] = useState("PASSED");
  const { busy, error, run, setError } = useAction(v.id);
  const e = v.ekyc;

  if (e.stopped)
    return (
      <Phone title="Định danh" step={2} back="/khach-hang">
        <Card className="flex flex-col items-center gap-3 py-8 text-center">
          <Badge tone="ink" icon="✕" />
          <p className="text-lg font-semibold">Chưa định danh được</p>
          <p className="text-sm text-ink/70">Bạn đã dùng hết 3 lần định danh cho hồ sơ này. Hồ sơ đã dừng, bạn có thể tạo hồ sơ mới.</p>
        </Card>
      </Phone>
    );

  async function finish() {
    setError(null);
    // SDK gửi ảnh và dữ liệu chip thẳng cho nhà cung cấp eKYC, không qua LendFlow.
    await fetch(`/sandbox/ekyc/v1/sessions/${sdk!.sessionId}/simulate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sdkToken: sdk!.sdkToken, personaId: persona, outcome }),
    });
    await run("ekyc-complete", { sessionId: sdk!.sessionId });
    setSdk(null);
    await refresh();
  }

  return (
    <Phone
      title="Định danh"
      step={2}
      back="/khach-hang"
      footer={
        sdk ? (
          <Button disabled={busy} onClick={finish}>{busy ? "Đang kiểm tra…" : "Hoàn tất quét"}</Button>
        ) : (
          <Button disabled={busy} onClick={async () => setSdk(await run("ekyc-start"))}>
            {e.failed ? "Thử lại" : "Bắt đầu định danh"}
          </Button>
        )
      }
    >
      <Card className="flex flex-col gap-3">
        <p className="font-semibold">Chuẩn bị CCCD gắn chip</p>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-ink/70">
          <li>Chụp hai mặt CCCD</li>
          <li>Áp CCCD vào lưng điện thoại để đọc chip</li>
          <li>Quay mặt theo hướng dẫn</li>
        </ol>
        <Chip tone="lumen">Còn {e.left} lần thử</Chip>
      </Card>
      {e.failed && e.lastReason ? (
        <Note tone="glow">
          Lần {e.failed} chưa đạt. {FAILURE[e.lastReason] ?? ""} Bạn còn {e.left} lần thử.
        </Note>
      ) : null}
      {error ? <Note tone="glow">{error.message}</Note> : null}
      {sdk ? (
        <SandboxBox title="SDK eKYC">
          <div className="flex flex-col gap-2">
            <Field label="Khách mẫu cầm CCCD">
              <select className={inputClass()} value={persona} onChange={(x) => setPersona(x.target.value)}>
                {PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>{p.chip.fullName} · {p.testCase}</option>
                ))}
              </select>
            </Field>
            <p className="text-xs text-ink/60">{PERSONAS.find((p) => p.id === persona)?.scenario}</p>
            <Field label="Kết quả quét">
              <select className={inputClass()} value={outcome} onChange={(x) => setOutcome(x.target.value)}>
                {OUTCOMES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>
          </div>
        </SandboxBox>
      ) : null}
    </Phone>
  );
}

// ---------- SCR-04 Đồng ý tra CIC (US-08)

export function Scr04({ v, refresh }: P<"SCR-04">) {
  const [agree, setAgree] = useState(false);
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(v.cic.otpSent);
  const { busy, error, run } = useAction(v.id);
  return (
    <Phone
      title="Đồng ý tra cứu tín dụng"
      step={3}
      back="/khach-hang"
      footer={
        <>
          <Button variant="secondary" disabled={!agree || busy} onClick={async () => (await run("cic-otp")) && setSent(true)}>
            {sent ? "Gửi lại mã OTP" : "Gửi mã OTP"}
          </Button>
          <Button disabled={!agree || otp.length < 6 || !sent || busy} onClick={async () => (await run("cic-consent", { otp })) !== null && refresh()}>
            Xác nhận
          </Button>
        </>
      }
    >
      <Card className="flex flex-col gap-3 text-sm">
        <p className="font-semibold">Lumen cần tra cứu thông tin tín dụng của bạn</p>
        <p className="text-ink/70">
          Lumen sẽ hỏi Trung tâm Thông tin Tín dụng (CIC) về các khoản vay hiện có của bạn để tính hạn mức phù hợp. Đồng ý này chỉ dùng cho
          hồ sơ {v.id} (phiên bản CIC-2026.1).
        </p>
        <Checkbox checked={agree} onChange={setAgree}>Tôi đồng ý cho Lumen tra cứu thông tin tín dụng của tôi</Checkbox>
      </Card>
      {sent ? (
        <Card className="flex flex-col gap-2">
          <Field label={`Nhập mã OTP gửi đến ${v.cic.sentTo}`} error={error?.field === "otp" ? error.message : null}>
            <OtpInput value={otp} onChange={setOtp} error={error?.field === "otp" ? error.message : null} />
          </Field>
          <OtpHint otp={v.demoOtp} />
        </Card>
      ) : null}
      {error && error.field !== "otp" ? <Note tone="glow">{error.message}</Note> : null}
      {!agree ? <p className="text-center text-xs text-ink/50">Bạn có thể quay lại đồng ý sau, hồ sơ vẫn được giữ.</p> : null}
    </Phone>
  );
}

// ---------- SCR-05 Màn hình chờ dùng chung (US-11, US-24)

export function Scr05({ v }: { v: V<"SCR-05"> }) {
  const w = v.waiting;
  const content = {
    reviewing: { icon: "⏳", tone: "glow" as const, title: "Đang xét duyệt", text: "Lumen đang xem hồ sơ của bạn. Thường chỉ mất vài phút, màn hình sẽ tự cập nhật." },
    disbursing: { icon: "⏳", tone: "glow" as const, title: "Đang giải ngân", text: "Hợp đồng đã ký. Lumen đang chuyển tiền vào tài khoản của bạn." },
    rejected: {
      icon: "✕", tone: "ink" as const, title: "Chưa thể cấp khoản vay",
      text: `Rất tiếc, Lumen chưa thể cấp khoản vay cho bạn lúc này.${w.cooldownUntil ? ` Bạn có thể nộp hồ sơ mới từ ngày ${date(w.cooldownUntil)}.` : ""}`,
    },
    expired: { icon: "⌛", tone: "ink" as const, title: "Đề nghị đã hết hạn", text: "Đề nghị chỉ có hiệu lực 7 ngày. Bạn có thể tạo hồ sơ mới." },
    closed: { icon: "•", tone: "ink" as const, title: "Hồ sơ đã đóng", text: "Hồ sơ này không còn xử lý nữa." },
    duplicate: { icon: "!", tone: "glow" as const, title: "Bạn đang có hồ sơ khác", text: "Mỗi khách hàng chỉ có một hồ sơ đang xử lý. Hãy tiếp tục hồ sơ trước đó." },
  }[w.kind];
  return (
    <Phone title="Trạng thái hồ sơ" step={w.kind === "reviewing" ? 3 : undefined} back="/khach-hang">
      <Card className="flex flex-col items-center gap-3 py-8 text-center">
        <Badge tone={content.tone} icon={content.icon} />
        <p className="text-lg font-semibold">{content.title}</p>
        <Chip tone={content.tone === "ink" ? "ink" : "glow"}>{v.label}</Chip>
        <p className="text-sm text-ink/70">{content.text}</p>
      </Card>
      <Card>
        <Row label="Mã hồ sơ" value={v.id} />
        <Row label="Số tiền đề nghị" value={money(v.request.amount)} />
        <Row label="Kỳ hạn" value={`${v.request.term} tháng`} />
      </Card>
      <Link href="/khach-hang" className="text-center text-sm text-lumen">Về trang chính</Link>
    </Phone>
  );
}

// ---------- SCR-06 Đề nghị khoản vay (US-16, US-17)

interface Quote { amount: number; term: number; maxAmount: number; annualRate: number; installment: number; totalPayable: number; rows: { no: number; dueDate: string; payment: number; principal: number; interest: number; balance: number }[] }
const TERMS = [6, 9, 12, 18, 24, 30, 36];

export function Scr06({ v, refresh }: P<"SCR-06">) {
  const o = v.offer;
  const [amount, setAmount] = useState(o.approvedAmount);
  const [term, setTerm] = useState(o.approvedTerm);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [max, setMax] = useState(o.approvedAmount);
  const [showSchedule, setShowSchedule] = useState(false);
  const { busy, error, run, setError } = useAction(v.id);

  // Đổi số tiền hoặc kỳ hạn thì tính lại ngay (BR-OF-04).
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const q = await api<Quote>(`/api/applications/${v.id}/quote`, { amount, term });
        setQuote(q);
        setMax(q.maxAmount);
        setError(null);
      } catch (e) {
        const err = e as ApiError;
        setQuote(null);
        if (typeof err.data.maxAmount === "number") setMax(err.data.maxAmount);
        setError(err);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [amount, term, v.id, setError]);

  return (
    <Phone
      title="Đề nghị khoản vay"
      step={4}
      back="/khach-hang"
      footer={<Button disabled={!quote || busy} onClick={async () => (await run("offer", { amount, term })) !== null && refresh()}>Chọn khoản vay này</Button>}
    >
      <div className="rounded-2xl bg-gradient-to-br from-lumen to-ink p-5 text-white">
        <Chip tone="mint"><span className="text-white">Đã duyệt</span></Chip>
        <p className="mt-3 text-sm text-white/70">Số tiền được duyệt</p>
        <p className="text-3xl font-bold">{money(o.approvedAmount)}</p>
        <p className="mt-1 text-sm text-white/80">Lãi suất {percent(o.annualRate)} · cố định, dư nợ giảm dần</p>
      </div>
      <Card className="flex flex-col gap-4">
        <Field label={`Số tiền vay: ${money(amount)}`} error={error?.field === "amount" ? error.message : null}>
          <input type="range" min={10 * M} max={Math.max(max, 10 * M)} step={M} value={Math.min(amount, Math.max(max, 10 * M))} onChange={(e) => setAmount(Number(e.target.value))} className="accent-lumen" />
          <div className="flex justify-between text-xs text-ink/50"><span>10.000.000 đ</span><span>{money(max)}</span></div>
        </Field>
        <Field group label="Kỳ hạn" error={error?.field === "term" ? error.message : null}>
          <div className="grid grid-cols-4 gap-2">
            {TERMS.map((t) => (
              <button key={t} onClick={() => setTerm(t)} className={`h-10 rounded-lg text-sm font-medium ${t === term ? "bg-lumen text-white" : "bg-mist"}`}>
                {t} tháng
              </button>
            ))}
          </div>
        </Field>
      </Card>
      <Card>
        <Row label="Trả mỗi tháng" value={money(quote?.installment)} strong />
        <Row label="Tổng phải trả" value={money(quote?.totalPayable)} />
        <Row label="Lãi suất" value={percent(o.annualRate)} />
        <Row label="Hạn ký đề nghị" value={<Chip tone="glow">{date(o.expiresAt)}</Chip>} />
        <button className="mt-2 text-sm text-lumen" onClick={() => setShowSchedule(!showSchedule)} disabled={!quote}>
          {showSchedule ? "Ẩn lịch trả nợ" : "Xem lịch trả nợ"}
        </button>
        {showSchedule && quote ? (
          <table className="mt-2 w-full text-xs">
            <thead className="text-ink/50"><tr><th className="text-left">Kỳ</th><th className="text-left">Ngày</th><th className="text-right">Gốc</th><th className="text-right">Lãi</th><th className="text-right">Còn lại</th></tr></thead>
            <tbody>
              {quote.rows.map((r) => (
                <tr key={r.no} className="border-t border-mist">
                  <td>{r.no}</td><td>{date(r.dueDate)}</td>
                  <td className="text-right">{r.principal.toLocaleString("vi-VN")}</td>
                  <td className="text-right">{r.interest.toLocaleString("vi-VN")}</td>
                  <td className="text-right">{r.balance.toLocaleString("vi-VN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </Card>
    </Phone>
  );
}

// ---------- SCR-07 Tài khoản nhận tiền (US-18)

export function Scr07({ v, refresh }: P<"SCR-07">) {
  const [bank, setBank] = useState(BANKS[0].code);
  const [acc, setAcc] = useState("");
  const { busy, error, run } = useAction(v.id);
  const sample = PERSONAS.find((p) => p.chip.fullName === v.offer.fullName);
  return (
    <Phone
      title="Tài khoản nhận tiền"
      step={5}
      back="/khach-hang"
      footer={<Button disabled={!v.account || busy} onClick={async () => (await run("contract")) && refresh()}>Tiếp tục</Button>}
    >
      <Card>
        <Row label="Số tiền vay" value={money(v.offer.chosenAmount)} strong />
        <Row label="Kỳ hạn" value={`${v.offer.chosenTerm} tháng`} />
      </Card>
      <Card className="flex flex-col gap-4">
        <Field label="Ngân hàng" error={error?.field === "bankCode" ? error.message : null}>
          <select className={inputClass()} value={bank} onChange={(e) => setBank(e.target.value)}>
            {BANKS.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
          </select>
        </Field>
        <Field label="Số tài khoản" error={error?.field === "accountNumber" ? error.message : null} hint={`Tài khoản phải đứng tên ${v.offer.fullName}`}>
          <input className={inputClass(error?.field === "accountNumber" ? error.message : null)} inputMode="numeric" value={acc} onChange={(e) => setAcc(e.target.value.replace(/\D/g, ""))} />
        </Field>
        <Button variant="secondary" disabled={acc.length < 6 || busy} onClick={async () => (await run("account", { bankCode: bank, accountNumber: acc })) && refresh()}>
          {busy ? "Đang xác minh…" : "Xác minh tài khoản"}
        </Button>
        {v.account ? (
          <div className="flex items-center justify-between rounded-xl bg-mint/10 p-3 text-sm">
            <span>{bankName(v.account.bankCode)} ••••{v.account.last4}<br /><b>{v.account.accountName}</b></span>
            <Chip tone="mint">Đã xác minh</Chip>
          </div>
        ) : null}
      </Card>
      {error && !error.field ? <Note tone="glow">{error.message}</Note> : null}
      {sample ? (
        <p className="text-center text-xs text-ink/50">
          Tài khoản thử: {bankName(sample.account.bankCode)} {sample.account.accountNumber}. 1111111111 sai tên, 9999999999 đã đóng.
        </p>
      ) : null}
    </Phone>
  );
}

// ---------- SCR-08 Ký hợp đồng (US-19)

export function Scr08({ v, refresh }: P<"SCR-08">) {
  const k = v.contract;
  const [ack, setAck] = useState(k.acknowledged);
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState<{ sentTo: string; otpRequestsLeft: number } | null>(null);
  const [showDoc, setShowDoc] = useState(false);
  const { busy, error, run } = useAction(v.id);
  return (
    <Phone
      title="Ký hợp đồng"
      step={6}
      back="/khach-hang"
      footer={
        <>
          <Button variant="secondary" disabled={!ack || busy} onClick={async () => setSent((await run("sign-otp", { disclosureAcknowledged: true })) ?? sent)}>
            {sent ? "Gửi lại mã OTP" : "Gửi mã OTP"}
          </Button>
          <Button disabled={!ack || !sent || otp.length < 6 || busy} onClick={async () => (await run("sign", { otp })) !== null && refresh()}>
            {busy ? "Đang ký…" : "Ký hợp đồng"}
          </Button>
        </>
      }
    >
      <Card>
        <p className="mb-1 text-sm font-semibold">Hợp đồng {k.id}</p>
        <Row label="Số tiền vay" value={money(k.principal)} strong />
        <Row label="Kỳ hạn" value={`${k.termMonths} tháng`} />
        <Row label="Lãi suất" value={percent(k.annualRate)} />
        <Row label="Trả mỗi tháng" value={money(k.installment)} strong />
        <Row label="Tổng phải trả" value={money(k.totalPayable)} />
        <Row label="Nhận tiền tại" value={`${bankName(k.bankCode)} ••••${k.last4}`} />
        <button className="mt-2 text-sm text-lumen" onClick={() => setShowDoc(!showDoc)}>{showDoc ? "Ẩn hợp đồng" : "Xem toàn văn hợp đồng"}</button>
        {showDoc ? (
          <div className="mt-2 rounded-lg bg-mist p-3 text-xs text-ink/70">
            Hợp đồng tín dụng tiêu dùng mẫu {k.template} giữa Lumen Finance và {v.offer.fullName}. Lãi suất cố định, tính trên dư nợ giảm dần, trả
            góp đều hằng tháng. Nội dung đầy đủ do Pháp chế Lumen cung cấp (giả định).
          </div>
        ) : null}
      </Card>
      <Card className="flex flex-col gap-3">
        <Checkbox checked={ack} onChange={setAck}>Tôi đã đọc và hiểu toàn bộ hợp đồng, lãi suất và lịch trả nợ</Checkbox>
        {sent ? (
          <>
            <Field label={`Nhập mã OTP gửi đến ${sent.sentTo}`} error={error?.field === "otp" ? error.message : null} hint={`Còn ${sent.otpRequestsLeft} lần lấy mã`}>
              <OtpInput value={otp} onChange={setOtp} error={error?.field === "otp" ? error.message : null} />
            </Field>
            <OtpHint otp={v.demoOtp} />
          </>
        ) : null}
        {error && error.field !== "otp" ? <Note tone="glow">{error.message}</Note> : null}
      </Card>
    </Phone>
  );
}

// ---------- SCR-09 Đã giải ngân (US-21, US-24)

export function Scr09({ v }: { v: V<"SCR-09"> }) {
  const d = v.disbursed;
  return (
    <Phone title="Đã nhận tiền" back="/khach-hang">
      <Card className="flex flex-col items-center gap-3 py-8 text-center">
        <Badge tone="mint" icon="✓" />
        <p className="text-lg font-semibold">Tiền đã về tài khoản</p>
        <p className="text-3xl font-bold">{money(d.amount)}</p>
        <Chip tone="mint">{v.label}</Chip>
      </Card>
      <Card>
        <Row label="Tài khoản nhận" value={`${bankName(d.bankCode)} ••••${d.last4}`} />
        <Row label="Thời điểm" value={date(d.at)} />
        <Row label="Hợp đồng" value={d.contractId} />
        <Row label="Trả mỗi tháng" value={money(d.installment)} strong />
        <Row label="Kỳ trả đầu tiên" value={date(d.firstDueDate)} />
        <Row label="Kỳ hạn" value={`${d.termMonths} tháng`} />
      </Card>
      <Link href="/khach-hang" className="text-center text-sm text-lumen">Về trang chính</Link>
    </Phone>
  );
}
