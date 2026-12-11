import { randomBytes } from "node:crypto";
import { one, type Db } from "../db";
import type { TemplateCode } from "./templates";

/** Lỗi trả về cho người dùng, kèm ô nhập bị lỗi nếu có. */
export class UserError extends Error {
  constructor(message: string, public field?: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}

export const M = 1_000_000;

export const newId = (prefix: string) => `${prefix}_${randomBytes(4).toString("hex")}`;

export async function activeRulesetId(db: Db): Promise<number> {
  const r = await one<{ id: number }>(db, "SELECT id FROM ruleset_version WHERE status = 'ACTIVE'");
  if (!r) throw new Error("Chưa có bộ rule đang hiệu lực");
  return r.id;
}

export async function notify(db: Db, applicationId: string, templateCode: TemplateCode, channel: "IN_APP" | "SMS" = "IN_APP") {
  await db.query("INSERT INTO notification (application_id, channel, template_code) VALUES ($1,$2,$3)", [applicationId, channel, templateCode]);
}

/** BR-SG-01: bỏ dấu, viết hoa, gộp khoảng trắng. */
export function normalizeName(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim();
}

export const maskPhone = (p: string) => p.slice(0, 2) + "xxxx" + p.slice(-4);
export const last4 = (s: string) => "••••" + s.slice(-4);

export function addDays(d: Date, days: number) {
  return new Date(d.getTime() + days * 86_400_000);
}
