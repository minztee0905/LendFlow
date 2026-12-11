"use client";
// Đăng nhập giả lập: số điện thoại và mã thiết bị lưu trong trình duyệt.

export interface Session { phone: string; deviceId: string; applications: string[] }

const KEY = "lendflow.session";

export function loadSession(): Session {
  const raw = typeof window === "undefined" ? null : localStorage.getItem(KEY);
  if (raw) return JSON.parse(raw);
  const s: Session = { phone: "", deviceId: `dev-${crypto.randomUUID().slice(0, 8)}`, applications: [] };
  saveSession(s);
  return s;
}

export function saveSession(s: Session) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export class ApiError extends Error {
  constructor(message: string, public field?: string, public data: Record<string, unknown> = {}) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", "x-device-id": loadSession().deviceId },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new ApiError(data.error ?? "Có lỗi xảy ra", data.field, data);
  return data as T;
}
