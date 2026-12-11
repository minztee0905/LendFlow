// Lớp gọi tích hợp phía LendFlow. Thời gian chờ và số lần thử lại theo integration-overview mục 5 (D-07).
import { randomUUID } from "node:crypto";

export const SANDBOX_URL = () => process.env.SANDBOX_URL ?? `http://localhost:${process.env.PORT ?? 3000}/sandbox`;

/** Khoảng chờ giữa các lần thử được rút ngắn trên prototype để demo không phải đợi lâu. 1 = như thật. */
const DELAY_SCALE = Number(process.env.RETRY_DELAY_SCALE ?? 0.1);

export interface Policy {
  timeoutMs: number;
  retries: number;
  delaysMs?: number[]; // khoảng chờ trước lần thử thứ 2, 3...
}

export const POLICY = {
  ekycResult: { timeoutMs: 10_000, retries: 2 },
  coreExposure: { timeoutMs: 5_000, retries: 2 },
  cic: { timeoutMs: 30_000, retries: 2, delaysMs: [10_000, 30_000] },
  scoring: { timeoutMs: 5_000, retries: 2 },
  accountVerification: { timeoutMs: 10_000, retries: 1 },
  esign: { timeoutMs: 15_000, retries: 1 },
  coreLoan: { timeoutMs: 30_000, retries: 3 },
  payout: { timeoutMs: 30_000, retries: 0 }, // D-08: không gửi lại khi chưa rõ kết quả
  once: { timeoutMs: 10_000, retries: 0 },
} satisfies Record<string, Policy>;

export class IntegrationError extends Error {
  constructor(
    public code: string,
    public status: number,
    public retryable: boolean,
    public body: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

const TRANSIENT_STATUS = [408, 429, 502, 503, 504];

export async function call<T>(
  method: "GET" | "POST",
  path: string,
  body: unknown,
  policy: Policy,
  opts: { idempotencyKey?: string } = {},
): Promise<T> {
  const requestId = randomUUID();
  let last: IntegrationError | null = null;
  for (let attempt = 0; attempt <= policy.retries; attempt++) {
    if (attempt > 0) {
      const d = policy.delaysMs?.[attempt - 1] ?? 1_000;
      await new Promise((r) => setTimeout(r, d * DELAY_SCALE));
    }
    try {
      const res = await fetch(`${SANDBOX_URL()}${path}`, {
        method,
        headers: {
          "content-type": "application/json",
          "x-request-id": requestId,
          ...(opts.idempotencyKey ? { "idempotency-key": opts.idempotencyKey } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(policy.timeoutMs),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data as T;
      const retryable = TRANSIENT_STATUS.includes(res.status) || data.retryable === true;
      last = new IntegrationError(data.code ?? `HTTP_${res.status}`, res.status, retryable, data);
      if (!retryable) throw last;
    } catch (e) {
      if (e instanceof IntegrationError && !e.retryable) throw e;
      last = e instanceof IntegrationError ? e : new IntegrationError("TIMEOUT", 504, true);
    }
  }
  throw last!;
}
