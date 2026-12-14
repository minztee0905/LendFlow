"use client";
// Thành phần giao diện web nội bộ (khung 1440, menu trái theo vai trò), dùng chung bảng màu Lumen.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { loadStaff, saveStaff, type StaffSession } from "@/lib/client";

export const ROLE_LABEL = { UNDERWRITER: "Thẩm định viên", OPERATIONS: "Vận hành giải ngân", RISK_MANAGER: "Quản lý Rủi ro", BUSINESS: "Kinh doanh", SPONSOR: "Sponsor" } as const;

const MENU = [
  { href: "/noi-bo/tham-dinh", label: "Hàng đợi thẩm định", roles: ["UNDERWRITER", "RISK_MANAGER"] },
  { href: "/noi-bo/giai-ngan", label: "Giải ngân lỗi", roles: ["OPERATIONS"] },
  { href: "/noi-bo/dashboard", label: "Dashboard KPI", roles: ["RISK_MANAGER", "BUSINESS", "SPONSOR"] },
];

export const homeOf = (s: StaffSession) =>
  s.role === "OPERATIONS" ? "/noi-bo/giai-ngan" : s.role === "BUSINESS" || s.role === "SPONSOR" ? "/noi-bo/dashboard" : "/noi-bo/tham-dinh";

/** Khung trang nội bộ theo frame SCR-10 đến SCR-12 trong Figma. Chưa đăng nhập hoặc sai vai trò thì về trang chọn người dùng. */
export function Shell({ title, chips, roles, children }: { title: ReactNode; chips?: ReactNode; roles: StaffSession["role"][]; children: (staff: StaffSession) => ReactNode }) {
  const [staff] = useState(loadStaff);
  const router = useRouter();
  const path = usePathname();
  const allowed = !!staff && roles.includes(staff.role);
  useEffect(() => {
    if (!allowed) router.replace("/noi-bo");
  }, [allowed, router]);
  if (!staff || !allowed) return null;
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col bg-ink px-4 py-8 text-white">
        <Link href="/" className="px-3 text-xl font-bold">
          Lend<span className="text-glow">Flow</span>
        </Link>
        <p className="mt-1 px-3 text-xs text-white/60">{staff.fullName} · {ROLE_LABEL[staff.role]}</p>
        <button
          className="mt-1 px-3 text-left text-xs text-glow hover:underline"
          onClick={() => {
            saveStaff(null);
            router.push("/noi-bo");
          }}
        >
          Đổi người dùng
        </button>
        <nav className="mt-7 flex flex-col gap-1">
          {MENU.filter((m) => m.roles.includes(staff.role)).map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className={`rounded-lg px-3 py-2.5 text-sm ${path.startsWith(m.href) ? "bg-lumen font-semibold" : "text-white/70 hover:bg-white/10"}`}
            >
              {m.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-5 bg-mist p-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] font-bold">{title}</h1>
          {chips}
        </div>
        {children(staff)}
      </main>
    </div>
  );
}

export function Panel({ title, aside, children, className = "" }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(20,33,61,0.06)] ${className}`}>
      {title ? (
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{title}</h2>
          {aside}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function KV({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-mist py-2.5 text-sm last:border-0">
      <span className="text-ink/70">{label}</span>
      <span className="text-right font-semibold">{children}</span>
    </div>
  );
}

export const selectClass = "h-11 rounded-xl border border-ink/20 bg-white px-3 text-[15px] outline-none focus:border-lumen disabled:bg-mist";
export const webInput = (error?: string | null) =>
  `h-11 rounded-xl border bg-white px-3 text-[15px] outline-none focus:border-lumen disabled:bg-mist ${error ? "border-red-500" : "border-ink/20"}`;

/** Bảng dữ liệu theo frame Table trong Figma: tiêu đề nền Mist, chữ nhỏ. */
export const table = {
  wrap: "overflow-hidden rounded-2xl bg-white shadow-[0_1px_3px_rgba(20,33,61,0.06)]",
  head: "bg-mist/60 text-left text-xs text-ink/60",
  th: "px-4 py-3 font-medium",
  row: "border-t border-mist",
  td: "px-4 py-3.5",
};

export function WebButton({ variant = "primary", ...p }: { variant?: "primary" | "secondary" | "danger" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const style = {
    primary: "bg-lumen text-white shadow-[0_4px_12px_rgba(59,91,219,0.3)] disabled:bg-ink/15 disabled:text-ink/40 disabled:shadow-none",
    secondary: "bg-white text-lumen ring-1 ring-lumen disabled:text-ink/30 disabled:ring-ink/15",
    danger: "bg-white text-red-600 ring-1 ring-red-300 disabled:text-ink/30 disabled:ring-ink/15",
  }[variant];
  return <button {...p} className={`h-11 rounded-xl px-4 text-sm font-semibold transition ${style} ${p.className ?? ""}`} />;
}

/** Thời gian đã chờ, dạng "3 giờ 12 phút". */
export function waited(since: string | Date, now = Date.now()) {
  const m = Math.max(0, Math.floor((now - new Date(since).getTime()) / 60000));
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ ${m % 60} phút`;
  return `${Math.floor(h / 24)} ngày ${h % 24} giờ`;
}

export const dateTime = (s: string | Date | null | undefined) =>
  s ? new Date(s).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }) : "–";
