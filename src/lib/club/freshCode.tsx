"use client";
/**
 * Spending coins or gems needs a WhatsApp code from the last 30 days. When the
 * cashier answers RECENT_OTP_REQUIRED, ask for one code on the member's own phone,
 * then retry the same request (same idempotency key, so nothing is charged twice).
 */
import { createRoot } from "react-dom/client";
import FreshCodeDialog from "@/components/club/FreshCodeDialog";

let open: Promise<boolean> | null = null;

export function askForFreshCode(): Promise<boolean> {
  if (typeof document === "undefined") return Promise.resolve(false);
  if (open) return open;
  open = new Promise<boolean>((resolve) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    const done = (ok: boolean) => {
      root.unmount();
      host.remove();
      open = null;
      resolve(ok);
    };
    root.render(<FreshCodeDialog onDone={done} />);
  });
  return open;
}

/** POST to a spending route; on RECENT_OTP_REQUIRED ask for a code once and retry. */
export async function spendFetch(url: string, init: RequestInit): Promise<Response> {
  const first = await fetch(url, init);
  if (first.status !== 403) return first;
  const body = (await first.clone().json().catch(() => null)) as { code?: string } | null;
  if (body?.code !== "RECENT_OTP_REQUIRED") return first;
  const ok = await askForFreshCode();
  if (!ok) {
    return new Response(JSON.stringify({ ok: false, code: "FRESH_CODE_CANCELLED" }), {
      status: 499,
      headers: { "Content-Type": "application/json" },
    });
  }
  return fetch(url, init);
}
