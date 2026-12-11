import Link from "next/link";
import { PERSONAS } from "@/lib/sandbox/personas";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <p className="text-2xl font-bold">
        Lend<span className="text-glow">Flow</span>
      </p>
      <p className="mt-2 text-ink/70">
        Prototype luồng vay tiêu dùng của Lumen Finance, công ty giả định. Mọi hệ thống bên ngoài (eKYC, CIC, chấm điểm,
        ngân hàng, ký điện tử, core banking, cổng giải ngân) là bản giả lập theo API spec.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href="/khach-hang" className="rounded-2xl bg-lumen p-6 text-white shadow-sm hover:opacity-95">
          <p className="text-lg font-semibold">Ứng dụng khách hàng</p>
          <p className="mt-1 text-sm text-white/80">SCR-01 đến SCR-09: nộp hồ sơ đến nhận tiền</p>
        </Link>
        <Link href="/noi-bo" className="rounded-2xl bg-ink p-6 text-white shadow-sm hover:opacity-95">
          <p className="text-lg font-semibold">Web nội bộ</p>
          <p className="mt-1 text-sm text-white/80">SCR-10 đến SCR-12: thẩm định và giải ngân lỗi</p>
        </Link>
        <Link href="/gia-lap" className="rounded-2xl border-2 border-dashed border-glow bg-white p-6 hover:bg-glow/5 sm:col-span-2">
          <p className="text-lg font-semibold">Giả lập lỗi</p>
          <p className="mt-1 text-sm text-ink/70">Bật lỗi cho eKYC, CIC, core banking, cổng giải ngân; tua thời gian; cách tạo EX-01 đến EX-08</p>
        </Link>
      </div>
      <h2 className="mt-10 font-semibold">Khách hàng mẫu</h2>
      <p className="mt-1 text-sm text-ink/70">Chọn ở bước định danh (SCR-03). Mỗi khách ứng với một ca kiểm thử của decision table.</p>
      <table className="mt-3 w-full overflow-hidden rounded-xl bg-white text-sm">
        <thead className="bg-ink text-left text-white">
          <tr><th className="px-3 py-2">Khách</th><th className="px-3 py-2">Ca</th><th className="px-3 py-2">Điều sẽ xảy ra</th></tr>
        </thead>
        <tbody>
          {PERSONAS.map((p) => (
            <tr key={p.id} className="border-t border-mist">
              <td className="px-3 py-2">{p.chip.fullName}</td>
              <td className="px-3 py-2">{p.testCase}</td>
              <td className="px-3 py-2">{p.scenario}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-ink/70">Mã OTP thử: 123456. Tài khoản 1111111111 sai tên chủ, 9999999999 đã đóng.</p>
    </main>
  );
}
