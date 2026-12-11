"use client";
// SCR-02 đến SCR-09: một trang, màn hình theo trạng thái hồ sơ do máy chủ trả về.
import { useCallback, useEffect, useState } from "react";
import { Phone } from "@/components/mobile";
import { api, ApiError } from "@/lib/client";
import type { View } from "@/lib/lendflow/applications";
import { Scr02, Scr03, Scr04, Scr05, Scr06, Scr07, Scr08, Scr09 } from "./screens";

const POLL_MS = 1500;

export function Application({ id }: { id: string }) {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setView(await api<View>(`/api/applications/${id}`));
    } catch (e) {
      setError((e as ApiError).message);
    }
  }, [id]);

  useEffect(() => {
    api<View>(`/api/applications/${id}`).then(setView, (e: ApiError) => setError(e.message));
  }, [id]);

  // Màn hình chờ tự cập nhật trong lúc hệ thống xét duyệt hoặc giải ngân.
  const waiting = view?.screen === "SCR-05" && (view.waiting.kind === "reviewing" || view.waiting.kind === "disbursing");
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(refresh, POLL_MS);
    return () => clearInterval(t);
  }, [waiting, refresh]);

  if (error) return <Phone title="Hồ sơ" back="/khach-hang"><p className="text-sm">{error}</p></Phone>;
  if (!view) return <Phone title="Hồ sơ" back="/khach-hang"><p className="text-sm text-ink/50">Đang tải…</p></Phone>;

  const props = { refresh };
  switch (view.screen) {
    case "SCR-02": return <Scr02 v={view} {...props} />;
    case "SCR-03": return <Scr03 v={view} {...props} />;
    case "SCR-04": return <Scr04 v={view} {...props} />;
    case "SCR-05": return <Scr05 v={view} />;
    case "SCR-06": return <Scr06 v={view} {...props} />;
    case "SCR-07": return <Scr07 v={view} {...props} />;
    case "SCR-08": return <Scr08 v={view} {...props} />;
    case "SCR-09": return <Scr09 v={view} />;
  }
}
