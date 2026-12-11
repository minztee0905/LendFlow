"use client";
// SCR-01 Nhập khoản vay (US-01)
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Button, Card, Field, inputClass, money, Phone } from "@/components/mobile";
import { api, ApiError, loadSession, saveSession, type Session } from "@/lib/client";

const M = 1_000_000;
const TERMS = [6, 9, 12, 18, 24, 30, 36];
const digits = (s: string) => Number(s.replace(/\D/g, "") || 0);

// Phiên đăng nhập giả lập nằm trong localStorage nên trang chỉ dựng ở trình duyệt.
export default dynamic(() => Promise.resolve(Scr01), { ssr: false });

function Scr01() {
  const router = useRouter();
  const [session] = useState<Session>(loadSession);
  const [amount, setAmount] = useState("30.000.000");
  const [term, setTerm] = useState(24);
  const [income, setIncome] = useState("15.000.000");
  const [phone, setPhone] = useState(() => session.phone || "0901234567");
  const [referral, setReferral] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const a = digits(amount);
  const amountError = a && (a < 10 * M || a > 100 * M) ? "Số tiền vay từ 10.000.000 đ đến 100.000.000 đ" : null; // BR-EL-01
  const valid = a >= 10 * M && a <= 100 * M && digits(income) > 0 && /^0\d{9}$/.test(phone);
  const fmt = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const n = digits(e.target.value);
    setter(n ? n.toLocaleString("vi-VN") : "");
  };

  async function submit() {
    setBusy(true);
    setErrors({});
    try {
      const { id } = await api<{ id: string }>("/api/applications", { amount: a, term, income: digits(income), phone, referralCode: referral });
      const s = { ...session, phone, applications: [id, ...session.applications] };
      saveSession(s);
      router.push(`/khach-hang/${id}`);
    } catch (e) {
      const err = e as ApiError;
      setErrors({ [err.field ?? "form"]: err.message });
      setBusy(false);
    }
  }

  return (
    <Phone
      title="Vay tiêu dùng"
      step={1}
      back="/"
      footer={<Button disabled={!valid || busy} onClick={submit}>{busy ? "Đang gửi…" : "Tiếp tục"}</Button>}
    >
      <div className="rounded-2xl bg-gradient-to-br from-lumen to-ink p-5 text-white">
        <p className="text-sm text-white/70">Lumen Finance</p>
        <p className="mt-1 text-xl font-semibold">Vay từ 10 đến 100 triệu, duyệt trong vài phút</p>
      </div>
      <Card className="flex flex-col gap-4">
        <Field label="Số tiền muốn vay" error={amountError ?? errors.amount}>
          <input className={inputClass(amountError ?? errors.amount)} inputMode="numeric" value={amount} onChange={fmt(setAmount)} />
        </Field>
        <Field group label="Kỳ hạn" error={errors.term}>
          <div className="grid grid-cols-4 gap-2">
            {TERMS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTerm(t)}
                className={`h-10 rounded-lg text-sm font-medium ${t === term ? "bg-lumen text-white" : "bg-mist text-ink"}`}
              >
                {t} tháng
              </button>
            ))}
          </div>
        </Field>
        <Field label="Thu nhập hằng tháng" error={errors.income}>
          <input className={inputClass(errors.income)} inputMode="numeric" value={income} onChange={fmt(setIncome)} />
        </Field>
        <Field label="Mã giới thiệu (nếu có)" error={errors.referralCode} hint="Mã của nhân viên kinh doanh, ví dụ KHOA01">
          <input className={inputClass(errors.referralCode)} value={referral} onChange={(e) => setReferral(e.target.value)} />
        </Field>
      </Card>
      <Card className="flex flex-col gap-2">
        <Field label="Số điện thoại đăng nhập" error={errors.phone} hint="Đăng nhập giả lập: số điện thoại và thiết bị lưu trên trình duyệt này">
          <input className={inputClass(errors.phone)} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} />
        </Field>
        {errors.form ? <p className="text-sm text-red-600">{errors.form}</p> : null}
      </Card>
      {session.applications.length ? (
        <Card>
          <p className="mb-1 text-sm font-semibold">Hồ sơ của bạn</p>
          {session.applications.map((id) => (
            <Link key={id} href={`/khach-hang/${id}`} className="flex justify-between border-b border-mist py-2 text-sm text-lumen last:border-0">
              {id} <span>›</span>
            </Link>
          ))}
        </Card>
      ) : null}
      <p className="text-center text-xs text-ink/50">Vay {money(a)} trong {term} tháng</p>
    </Phone>
  );
}
