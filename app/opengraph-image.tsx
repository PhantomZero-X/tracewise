import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME}: ethical OSINT lookups`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(135deg,#0a0b0f 0%,#151a2e 60%,#231a3a 100%)", color: "#e9eaee", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: "linear-gradient(135deg,#8b9cff,#b18cff)", display: "flex" }} />
          <div style={{ fontSize: 40, fontWeight: 700 }}>{SITE_NAME}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>Username, email &amp; phone OSINT.</div>
          <div style={{ fontSize: 32, color: "#8d93a1", marginTop: 20 }}>600+ sites · breach check · public data only · zero logs</div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {["Username search", "Email lookup", "Phone lookup"].map((t) => (
            <div key={t} style={{ fontSize: 24, padding: "10px 20px", borderRadius: 999, border: "1px solid #2e3340", color: "#c9cde6", display: "flex" }}>{t}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
