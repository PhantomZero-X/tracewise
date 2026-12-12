"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string };
  }
}

/** Cloudflare Turnstile gate. Only rendered when TURNSTILE keys are configured. */
export function HumanCheck({ siteKey }: { siteKey: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!ready || !ref.current || !window.turnstile) return;
    window.turnstile.render(ref.current, {
      sitekey: siteKey,
      callback: async (token: string) => {
        const r = await fetch("/api/human", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
        if (r.ok) router.refresh();
        else setErr("Verification failed. Please try again.");
      },
    });
  }, [ready, siteKey, router]);

  return (
    <div className="card" style={{ maxWidth: 420, margin: "24px auto", textAlign: "center" }}>
      <h2 style={{ fontSize: 18 }}>Quick human check</h2>
      <p style={{ marginBottom: 14 }}>This keeps automated abuse away from the lookup tools. It is valid for 30 minutes.</p>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} />
      <div ref={ref} style={{ display: "inline-block", minHeight: 65 }} />
      {err && <p style={{ color: "var(--bad)" }}>{err}</p>}
    </div>
  );
}
