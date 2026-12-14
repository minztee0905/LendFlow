"use client";
// Đăng nhập giả lập web nội bộ: chọn một nhân viên mẫu.
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { homeOf, ROLE_LABEL } from "@/components/web";
import { saveStaff, type StaffSession } from "@/lib/client";

const NOTE: Record<string, string> = {
  "Phạm Thu Hà": "Nhận và xử lý hồ sơ chuyển thẩm định",
  "Đỗ Quang Huy": "Thẩm định viên thứ hai, phê duyệt hồ sơ RF-01",
  "Võ Thanh Tùng": "Xử lý khoản tạo trên core lỗi và lệnh chi lỗi",
  "Hoàng Thị Lan": "Xem hàng đợi, hồ sơ và dashboard KPI, không thao tác",
  "Ngô Thị Mai Anh": "Xem dashboard KPI",
  "Trần Quốc Bảo": "Xem dashboard KPI",
};

function Login() {
  const [staff, setStaff] = useState<StaffSession[]>([]);
  const router = useRouter();
  useEffect(() => {
    // Chỉ hiện tài khoản mẫu; nhân viên trong dữ liệu lịch sử (giai đoạn 8) không dùng để đăng nhập.
    fetch("/api/staff").then((r) => r.json()).then((rows: StaffSession[]) => setStaff(rows.filter((s) => NOTE[s.fullName])));
  }, []);
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <p className="text-2xl font-bold">
        Lend<span className="text-glow">Flow</span> <span className="text-ink/50">nội bộ</span>
      </p>
      <p className="mt-2 text-sm text-ink/70">Đăng nhập giả lập: chọn một nhân viên của Lumen Finance.</p>
      <div className="mt-6 flex flex-col gap-3">
        {staff.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              saveStaff(s);
              router.push(homeOf(s));
            }}
            className="flex items-center justify-between rounded-2xl bg-white p-4 text-left ring-1 ring-ink/5 hover:ring-lumen"
          >
            <span>
              <span className="block font-semibold">{s.fullName}</span>
              <span className="text-sm text-ink/60">{NOTE[s.fullName]}</span>
            </span>
            <span className="rounded-full bg-lumen/10 px-3 py-1 text-xs font-semibold text-lumen">{ROLE_LABEL[s.role]}</span>
          </button>
        ))}
      </div>
    </main>
  );
}

export default dynamic(() => Promise.resolve(Login), { ssr: false });
