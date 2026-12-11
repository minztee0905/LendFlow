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
      if (e instanceof UserError) return Response.json({ error: e.message, field: e.field, ...e.extra }, { status: 422 });
      console.error(e);
      return Response.json({ error: "Có lỗi xảy ra, vui lòng thử lại" }, { status: 500 });
    },
  );
}
