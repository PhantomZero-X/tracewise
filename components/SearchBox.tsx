"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { detectKind, validUsername } from "@/lib/types";
import { IconMail, IconPhone, IconUser } from "./Icons";

type Kind = "username" | "email" | "phone";

const PLACEHOLDER: Record<Kind, string> = {
  username: "e.g. torvalds",
  email: "e.g. you@example.com",
  phone: "e.g. +62 812 3456 7890",
};

const COUNTRIES = ["", "ID", "US", "GB", "MY", "SG", "PH", "IN", "AU", "DE", "FR", "NL", "JP", "BR"];

export function SearchBox({ initialKind = "username", initialQuery = "" }: { initialKind?: Kind; initialQuery?: string }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>(initialKind);
  const [q, setQ] = useState(initialQuery);
  const [cc, setCc] = useState("");
  const [sensitive, setSensitive] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  function submit() {
    const v = q.trim();
    if (!v) return;
    const detected = detectKind(v);
    let k = kind;
    // auto-switch when the input clearly belongs to another type
    if (detected && detected !== kind && (detected === "email" || (detected === "phone" && kind !== "username") || (detected === "phone" && v.startsWith("+")))) k = detected;
    if (k === "username" && !validUsername(v.replace(/^@/, ""))) {
      setErr("Usernames can contain letters, numbers, dot, dash and underscore (max 64).");
      return;
    }
    if (k === "email" && detected !== "email") {
      setErr("That does not look like an email address.");
      return;
    }
    setErr("");
    setBusy(true);
    const p = new URLSearchParams({ q: k === "username" ? v.replace(/^@/, "") : v });
    if (k === "phone" && cc) p.set("cc", cc);
    if (k === "username" && sensitive) p.set("sensitive", "1");
    router.push(`/scan/${k}?${p.toString()}`);
  }

  const tabs: { k: Kind; label: string; icon: React.ReactNode }[] = [
    { k: "username", label: "Username", icon: <IconUser size={14} /> },
    { k: "email", label: "Email", icon: <IconMail size={14} /> },
    { k: "phone", label: "Phone", icon: <IconPhone size={14} /> },
  ];

  return (
    <div className="search">
      <div className="search-tabs" role="tablist" aria-label="Lookup type">
        {tabs.map((t) => (
          <button
            key={t.k}
            type="button"
            role="tab"
            className="tab"
            aria-selected={kind === t.k}
            onClick={() => {
              setKind(t.k);
              setErr("");
            }}
          >
            <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
              {t.icon}
              {t.label}
            </span>
          </button>
        ))}
      </div>
      <div className="search-row">
        {kind === "phone" && (
          <select className="select" aria-label="Default country" value={cc} onChange={(e) => setCc(e.target.value)}>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c || "Auto"}
              </option>
            ))}
          </select>
        )}
        <input
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder={PLACEHOLDER[kind]}
          aria-label={`${kind} to look up`}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          inputMode={kind === "phone" ? "tel" : kind === "email" ? "email" : "text"}
          maxLength={254}
        />
        <button type="button" className="btn" onClick={submit} disabled={busy || !q.trim()}>
          {busy ? <span className="spinner" /> : "Search"}
        </button>
      </div>
      <div className="search-foot">
        <span>{err ? <span style={{ color: "var(--bad)" }}>{err}</span> : "Public sources only. Nothing is stored."}</span>
        {kind === "username" && (
          <label className="check">
            <input type="checkbox" checked={sensitive} onChange={(e) => setSensitive(e.target.checked)} />
            Include adult &amp; dating sites
          </label>
        )}
      </div>
    </div>
  );
}
