// Mô hình trạng thái hồ sơ, đúng sơ đồ ở SRS mục 3. Chuyển khác sơ đồ bị từ chối.
import { one, type Db } from "../db";

export type Status =
  | "DRAFT" | "EKYC_FAILED" | "SCREENING" | "ON_HOLD" | "AWAITING_CIC_CONSENT" | "UNDER_DECISION"
  | "REFERRED" | "PENDING_SECOND_APPROVAL" | "REJECTED" | "OFFERED" | "EXPIRED" | "SIGNED"
  | "DISBURSING" | "DISBURSEMENT_EXCEPTION" | "DISBURSED" | "CANCELLED" | "ABANDONED";

const ALLOWED: Record<Status, Status[]> = {
  DRAFT: ["EKYC_FAILED", "SCREENING", "ABANDONED"],
  SCREENING: ["ON_HOLD", "REJECTED", "AWAITING_CIC_CONSENT"],
  ON_HOLD: ["SCREENING"],
  AWAITING_CIC_CONSENT: ["UNDER_DECISION", "ABANDONED"],
  UNDER_DECISION: ["REJECTED", "REFERRED", "OFFERED"],
  REFERRED: ["REJECTED", "PENDING_SECOND_APPROVAL", "OFFERED"],
  PENDING_SECOND_APPROVAL: ["OFFERED", "REJECTED"],
  OFFERED: ["EXPIRED", "SIGNED"],
  SIGNED: ["DISBURSING", "DISBURSEMENT_EXCEPTION"],
  DISBURSING: ["DISBURSED", "DISBURSEMENT_EXCEPTION"],
  DISBURSEMENT_EXCEPTION: ["DISBURSING", "CANCELLED"],
  EKYC_FAILED: [],
  REJECTED: [],
  EXPIRED: [],
  DISBURSED: [],
  CANCELLED: [],
  ABANDONED: [],
};

/** Trạng thái khách hàng thấy (cột "Khách hàng thấy" ở SRS mục 3). */
export const CUSTOMER_LABEL: Record<Status, string> = {
  DRAFT: "Đang nộp hồ sơ",
  EKYC_FAILED: "Không định danh được",
  SCREENING: "Đang xét duyệt",
  ON_HOLD: "Đang xét duyệt",
  AWAITING_CIC_CONSENT: "Cần bạn đồng ý",
  UNDER_DECISION: "Đang xét duyệt",
  REFERRED: "Đang xét duyệt",
  PENDING_SECOND_APPROVAL: "Đang xét duyệt",
  REJECTED: "Chưa thể cấp khoản vay",
  OFFERED: "Đã duyệt, chờ ký",
  EXPIRED: "Đề nghị hết hạn",
  SIGNED: "Đang giải ngân",
  DISBURSING: "Đang giải ngân",
  DISBURSEMENT_EXCEPTION: "Đang giải ngân",
  DISBURSED: "Đã nhận tiền",
  CANCELLED: "Đã hủy giải ngân",
  ABANDONED: "Hồ sơ đã đóng",
};

export type Actor = { type: "CUSTOMER" | "STAFF" | "SYSTEM"; id?: string | number };

export async function audit(
  db: Db,
  applicationId: string | null,
  actor: Actor,
  action: string,
  details: Record<string, unknown> = {},
  from?: Status,
  to?: Status,
) {
  await db.query(
    `INSERT INTO audit_log (application_id, actor_type, actor_id, action, from_status, to_status, details)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [applicationId, actor.type, actor.id?.toString() ?? null, action, from ?? null, to ?? null, details],
  );
}

/** Chuyển trạng thái có kiểm tra sơ đồ và ghi nhật ký (BR-GEN-02). */
export async function transition(db: Db, applicationId: string, to: Status, actor: Actor, action: string, details: Record<string, unknown> = {}) {
  const row = await one<{ status: Status }>(db, "SELECT status FROM application WHERE id = $1 FOR UPDATE", [applicationId]);
  if (!row) throw new Error(`Không có hồ sơ ${applicationId}`);
  const from = row.status;
  if (!ALLOWED[from].includes(to)) throw new Error(`Không được chuyển ${from} → ${to} (SRS mục 3)`);
  await db.query(
    `UPDATE application SET status = $2, updated_at = now(),
       submitted_at = CASE WHEN $2 = 'SCREENING' AND submitted_at IS NULL THEN now() ELSE submitted_at END
     WHERE id = $1`,
    [applicationId, to],
  );
  await audit(db, applicationId, actor, action, details, from, to);
}
