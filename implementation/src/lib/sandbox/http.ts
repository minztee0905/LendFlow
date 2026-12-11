// Tiện ích cho các hệ thống giả lập: lỗi theo định dạng problem+json (integration-overview mục 3).
import { createHmac, randomBytes } from "node:crypto";
import { one, pool } from "../db";

export function problem(status: number, code: string, title: string, retryable = false, extra: Record<string, unknown> = {}) {
  return Response.json(
    { type: `https://lendflow.example/errors/${code.toLowerCase().replace(/_/g, "-")}`, title, status, code, retryable, ...extra },
    { status, headers: { "content-type": "application/problem+json" } },
  );
}

export const rid = (prefix: string) => `${prefix}_${randomBytes(3).toString("hex")}`;

/** Công tắc tạo lỗi, đặt ở trang /gia-lap. */
export async function switchValue(key: string): Promise<string | null> {
  const r = await one<{ value: string }>(pool, "SELECT value FROM sandbox.switch WHERE key = $1", [key]);
  return r?.value ?? null;
}

export const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET ?? "sandbox-webhook-secret";

export function sign(body: string, timestamp: string) {
  return createHmac("sha256", WEBHOOK_SECRET).update(`${timestamp}.${body}`).digest("hex");
}

/** So sánh nội dung JSON không phụ thuộc thứ tự khóa (jsonb sắp lại khóa). */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v);
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
