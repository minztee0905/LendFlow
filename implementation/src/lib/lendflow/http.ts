import { unstable_rethrow } from "next/navigation";
import { one, pool } from "../db";
import { UserError } from "./common";

/** Khách đăng nhập giả lập bằng mã thiết bị; chỉ thiết bị tạo hồ sơ được xem và thao tác (NFR bảo mật). */
export async function ownApplication(req: Request, id: string) {
  const deviceId = req.headers.get("x-device-id");
  const a = await one<{ device_id: string }>(pool, "SELECT device_id FROM application WHERE id = $1", [id]);
  if (!a || !deviceId || a.device_id !== deviceId) throw new UserError("Không tìm thấy hồ sơ");
  return deviceId;
}

export function handle(fn: () => Promise<unknown>) {
  return fn().then(
    (data) => Response.json(data ?? { ok: true }),
    (e) => {
      unstable_rethrow(e); // lỗi nội bộ của Next (dừng prerender) phải được ném tiếp
      if (e instanceof UserError) return Response.json({ error: e.message, field: e.field, ...e.extra }, { status: 422 });
      console.error(e);
      return Response.json({ error: "Có lỗi xảy ra, vui lòng thử lại" }, { status: 500 });
    },
  );
}

export type StaffRole = "UNDERWRITER" | "OPERATIONS" | "RISK_MANAGER" | "BUSINESS" | "SPONSOR";
export interface Staff { id: number; full_name: string; role: StaffRole }

/** Nhân viên đăng nhập giả lập: mã nhân viên gửi trong header, chỉ vai trò được phép mới vào được (SRS mục 2). */
export async function staffFrom(req: Request, ...roles: StaffRole[]): Promise<Staff> {
  const id = Number(req.headers.get("x-staff-id"));
  const s = id ? await one<Staff>(pool, "SELECT id, full_name, role FROM staff_user WHERE id = $1 AND active", [id]) : null;
  if (!s) throw new UserError("Chưa đăng nhập");
  if (!roles.includes(s.role)) throw new UserError("Vai trò của bạn không có quyền này");
  return s;
}
