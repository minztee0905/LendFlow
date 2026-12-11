"use client";
// Thành phần giao diện ứng dụng khách hàng, theo trang "UI hoàn chỉnh" trong Figma.
import Link from "next/link";
import type { ReactNode } from "react";

export const money = (n: number | null | undefined) => (n == null ? "–" : `${Math.round(n).toLocaleString("vi-VN")} đ`);
export const date = (s: string | Date | null | undefined) => (s ? new Date(s).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "–");
export const percent = (r: number) => `${(r * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%/năm`;

export function Phone({ title, step, back, footer, children }: { title: string; step?: number; back?: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-screen justify-center py-0 sm:py-8">
      <div className="flex w-full max-w-[390px] flex-col overflow-hidden bg-mist sm:min-h-[844px] sm:rounded-[32px] sm:shadow-xl sm:ring-1 sm:ring-ink/10">
        <header className="flex items-center gap-3 bg-white px-4 py-3">
          {back ? (
            <Link href={back} className="grid h-8 w-8 place-items-center rounded-full hover:bg-mist" aria-label="Quay lại">‹</Link>
          ) : (
            <span className="w-8" />
          )}
          <h1 className="flex-1 text-base font-semibold">{title}</h1>
          {step ? <span className="rounded-full bg-lumen/10 px-3 py-1 text-xs font-semibold text-lumen">Bước {step}/6</span> : null}
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4">{children}</main>
        {footer ? <footer className="flex flex-col gap-2 bg-white p-4 shadow-[0_-1px_0_rgba(20,33,61,0.06)]">{footer}</footer> : null}
      </div>
    </div>
  );
}

export function Button({ children, variant = "primary", ...p }: { variant?: "primary" | "secondary" | "ghost" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const style = {
    primary: "bg-lumen text-white disabled:bg-ink/15 disabled:text-ink/40",
    secondary: "bg-white text-lumen ring-1 ring-lumen disabled:text-ink/30 disabled:ring-ink/15",
    ghost: "text-lumen disabled:text-ink/30",
  }[variant];
  return (
    <button {...p} className={`h-12 w-full rounded-xl text-sm font-semibold transition ${style} ${p.className ?? ""}`}>
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-white p-4 ${className}`}>{children}</section>;
}

export function Row({ label, value, strong }: { label: string; value: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-mist py-2.5 text-sm last:border-0">
      <span className="text-ink/60">{label}</span>
      <span className={strong ? "font-semibold" : ""}>{value}</span>
    </div>
  );
}

/** group: nhóm nhiều nút, không bọc bằng label để bấm vào khoảng trống không chọn nhầm nút đầu. */
export function Field({ label, error, hint, group, children }: { label: string; error?: string | null; hint?: string; group?: boolean; children: ReactNode }) {
  const Tag = group ? "div" : "label";
  return (
    <Tag className="flex flex-col gap-1.5 text-sm" role={group ? "group" : undefined} aria-label={group ? label : undefined}>
      <span className="font-medium">{label}</span>
      {children}
      {error ? <span className="text-xs text-red-600">{error}</span> : hint ? <span className="text-xs text-ink/50">{hint}</span> : null}
    </Tag>
  );
}

export const inputClass = (error?: string | null) =>
  `h-12 rounded-xl border bg-white px-3 text-base outline-none focus:border-lumen ${error ? "border-red-500" : "border-ink/15"}`;

export function Chip({ tone, children }: { tone: "mint" | "glow" | "lumen" | "ink"; children: ReactNode }) {
  const bg = { mint: "bg-mint/15", glow: "bg-glow/20", lumen: "bg-lumen/10", ink: "bg-ink/10" }[tone];
  const dot = { mint: "bg-mint", glow: "bg-glow", lumen: "bg-lumen", ink: "bg-ink/50" }[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${bg}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {children}
    </span>
  );
}

export function Note({ tone = "lumen", children }: { tone?: "lumen" | "glow" | "mint"; children: ReactNode }) {
  const style = { lumen: "bg-lumen/10 border-lumen", glow: "bg-glow/15 border-glow", mint: "bg-mint/10 border-mint" }[tone];
  return <div className={`rounded-xl border-l-4 px-3 py-2.5 text-sm ${style}`}>{children}</div>;
}

export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input type="checkbox" className="mt-0.5 h-5 w-5 accent-lumen" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export function OtpInput({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string | null }) {
  return (
    <input
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      placeholder="••••••"
      className={`${inputClass(error)} text-center text-2xl tracking-[0.5em]`}
    />
  );
}

/** Khung đánh dấu phần không có trong sản phẩm thật: chỉ để điều khiển hệ thống giả lập. */
export function SandboxBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-glow bg-glow/5 p-3 text-sm">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/60">Giả lập · {title}</p>
      {children}
    </div>
  );
}

export function Badge({ tone, icon }: { tone: "glow" | "mint" | "ink"; icon: string }) {
  const bg = { glow: "bg-glow/20 text-glow", mint: "bg-mint/15 text-mint", ink: "bg-ink/10 text-ink/60" }[tone];
  return <div className={`mx-auto grid h-20 w-20 place-items-center rounded-full text-4xl ${bg}`}>{icon}</div>;
}
