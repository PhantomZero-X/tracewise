import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UseNotice } from "@/components/Chrome";
import { CopyButton, StaticExport } from "@/components/Export";
import { GateView } from "@/components/GateView";
import { RelationGraph, type GNode } from "@/components/RelationGraph";
import { SearchBox } from "@/components/SearchBox";
import { emailReport, type EmailReport } from "@/lib/email";
import { COST } from "@/lib/guard";
import { pageGate, PRIVATE_METADATA } from "@/lib/pageGate";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Email lookup" };

type SP = Promise<{ q?: string }>;

const yes = (b: boolean, good = true) => <span className={`badge ${b === good ? "ok" : "bad"}`}>{b ? "Yes" : "No"}</span>;

function riskBadge(r: EmailReport) {
  const n = r.breaches.total;
  if (r.breaches.xon.status === "error" && r.breaches.hibp.status !== "ok") return <span className="badge warn">Breach source unavailable</span>;
  if (n === 0) return <span className="badge ok">No known breaches</span>;
  if (n < 3) return <span className="badge warn">Exposed in {n} breach{n > 1 ? "es" : ""}</span>;
  return <span className="badge bad">Exposed in {n} breaches</span>;
}

function graphNodes(r: EmailReport): GNode[] {
  const n: GNode[] = [];
  if (r.domain) n.push({ id: "d", label: r.domain, group: "domain", href: `https://${r.domain}` });
  r.dns.mx.filter((m) => m.exchange && m.exchange !== ".").slice(0, 4).forEach((m) => n.push({ id: `mx-${m.exchange}`, label: m.exchange, group: "mail server" }));
  if (r.rdap?.registrar) n.push({ id: "reg", label: r.rdap.registrar, group: "registrar" });
  if (r.gravatar.profile) n.push({ id: "grav", label: "Gravatar", group: "profile", href: r.gravatar.profile.url });
  r.gravatar.profile?.fields.filter((f) => f.href).forEach((f) => n.push({ id: `gv-${f.label}`, label: f.label, group: "profile", href: f.href }));
  const breaches = [...r.breaches.hibp.list, ...r.breaches.xon.list];
  const seen = new Set<string>();
  breaches.forEach((b) => {
    const k = b.name.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    n.push({ id: `b-${b.name}`, label: b.name, group: "breach" });
  });
  return n;
}

async function Report({ email }: { email: string }) {
  const r = await emailReport(email);
  const breaches = (() => {
    const seen = new Set<string>();
    return [...r.breaches.hibp.list, ...r.breaches.xon.list].filter((b) => {
      const k = b.name.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  })();
  const rows = [
    { section: "summary", key: "valid_syntax", value: r.valid },
    { section: "summary", key: "domain", value: r.domain },
    { section: "flags", key: "disposable", value: r.flags.disposable },
    { section: "flags", key: "free_provider", value: r.flags.freeProvider },
    { section: "flags", key: "role_account", value: r.flags.roleAccount },
    { section: "dns", key: "mx", value: r.dns.mx.map((m) => `${m.priority} ${m.exchange}`).join(" | ") },
    { section: "dns", key: "spf", value: r.dns.spf || "" },
    { section: "dns", key: "dmarc", value: r.dns.dmarc || "" },
    { section: "rdap", key: "registrar", value: r.rdap?.registrar || "" },
    { section: "rdap", key: "created", value: r.rdap?.created || "" },
    { section: "gravatar", key: "has_avatar", value: r.gravatar.hasAvatar },
    ...breaches.map((b) => ({ section: "breach", key: b.name, value: `${b.date} | ${b.domain} | ${b.records ?? ""} records | ${b.data.join("; ")} | ${b.source}` })),
  ];

  if (!r.valid) {
    return (
      <div className="notice err">
        <strong>Not a valid address.</strong> {r.syntaxIssues.join(". ")}.
      </div>
    );
  }

  return (
    <>
      <div className="toolbar" style={{ justifyContent: "flex-end", marginTop: -8, marginBottom: 14 }}>
        <StaticExport filename={`email-${r.domain}`} data={{ lookup: "email", ...r }} rows={rows} />
      </div>
      <div className="stats">
        <div className="stat">
          <div className="stat-k">Breaches</div>
          <div className="stat-v" style={{ color: r.breaches.total ? "var(--bad)" : "var(--ok)" }}>{r.breaches.total}</div>
        </div>
        <div className="stat">
          <div className="stat-k">Risk (XposedOrNot)</div>
          <div className="stat-v sm">{r.breaches.xon.risk ? `${r.breaches.xon.risk.label} · ${r.breaches.xon.risk.score}` : r.breaches.xon.status === "error" ? "n/a" : "Low"}</div>
        </div>
        <div className="stat">
          <div className="stat-k">Domain accepts mail</div>
          <div className="stat-v sm">{r.dns.acceptsMail ? "Yes" : "No"}</div>
        </div>
        <div className="stat">
          <div className="stat-k">Domain age</div>
          <div className="stat-v sm">{r.rdap?.ageDays != null ? `${(r.rdap.ageDays / 365).toFixed(1)} yrs` : "n/a"}</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 14 }}>
        <article className="card">
          <h3>Address</h3>
          <dl className="kv" style={{ marginTop: 10 }}>
            <dt>Normalised</dt>
            <dd className="mono">{r.normalized}</dd>
            <dt>Syntax</dt>
            <dd>{yes(r.valid)}</dd>
            <dt>Disposable</dt>
            <dd>{yes(r.flags.disposable, false)}</dd>
            <dt>Free provider</dt>
            <dd><span className="badge">{r.flags.freeProvider ? "Yes" : "No"}</span></dd>
            <dt>Role account</dt>
            <dd><span className="badge">{r.flags.roleAccount ? "Yes" : "No"}</span></dd>
            <dt>Sub-addressing</dt>
            <dd><span className="badge">{r.flags.plusAddressing ? "Uses +tag" : "No"}</span></dd>
            <dt>Exposure</dt>
            <dd>{riskBadge(r)}</dd>
          </dl>
        </article>
        <article className="card">
          <h3>Domain &amp; DNS</h3>
          <dl className="kv" style={{ marginTop: 10 }}>
            <dt>MX</dt>
            <dd className="mono">{r.dns.mx.length ? r.dns.mx.map((m) => <div key={m.exchange}>{m.priority} {m.exchange || "(null MX)"}</div>) : r.dns.error || "none"}</dd>
            <dt>SPF</dt>
            <dd className="mono">{r.dns.spf || <span className="badge warn">missing</span>}</dd>
            <dt>DMARC</dt>
            <dd>{r.dns.dmarc ? <span className={`badge ${r.dns.dmarcPolicy === "none" ? "warn" : "ok"}`}>p={r.dns.dmarcPolicy}</span> : <span className="badge warn">missing</span>}</dd>
            <dt>Registrar</dt>
            <dd>{r.rdap?.registrar || r.rdap?.error || "n/a"}</dd>
            <dt>Registered</dt>
            <dd>{r.rdap?.created || "n/a"}</dd>
            <dt>Expires</dt>
            <dd>{r.rdap?.expires || "n/a"}</dd>
            <dt>Nameservers</dt>
            <dd className="mono">{r.rdap?.nameservers.join(", ") || "n/a"}</dd>
          </dl>
        </article>
        <article className="card">
          <h3>Gravatar</h3>
          {r.gravatar.profile ? (
            <>
              <div className="prof" style={{ marginTop: 10 }}>
                {r.gravatar.profile.avatar && <img src={r.gravatar.profile.avatar} alt="" width={44} height={44} referrerPolicy="no-referrer" />}
                <a className="t" href={r.gravatar.profile.url} target="_blank" rel="noopener noreferrer nofollow">
                  {r.gravatar.profile.title}
                </a>
              </div>
              <dl className="kv">
                {r.gravatar.profile.fields.map((f, i) => (
                  <div key={i} style={{ display: "contents" }}>
                    <dt>{f.label}</dt>
                    <dd>{f.href ? <a href={f.href} target="_blank" rel="noopener noreferrer nofollow" style={{ color: "var(--accent)" }}>{f.value}</a> : f.value}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <p style={{ marginTop: 8 }}>{r.gravatar.hasAvatar ? "Has a Gravatar image but no public profile." : "No public Gravatar profile for this address."}</p>
          )}
        </article>
        <article className="card">
          <h3>Hashes</h3>
          <p style={{ margin: "6px 0 10px" }}>Useful for pivoting in tools that index hashed emails.</p>
          <dl className="kv">
            <dt>MD5</dt>
            <dd className="mono" style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ overflowWrap: "anywhere", minWidth: 0 }}>{r.hashes.md5}</span><CopyButton text={r.hashes.md5} /></dd>
            <dt>SHA-256</dt>
            <dd className="mono" style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ overflowWrap: "anywhere", minWidth: 0 }}>{r.hashes.sha256}</span><CopyButton text={r.hashes.sha256} /></dd>
          </dl>
        </article>
      </div>

      <section className="section">
        <div className="section-head">
          <h2>Relation graph</h2>
          <p>Domain infrastructure, public profile and breaches linked to this address.</p>
        </div>
        <RelationGraph center={r.normalized} nodes={graphNodes(r)} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Breach exposure</h2>
          <p>
            Source: XposedOrNot{r.breaches.hibp.status !== "disabled" ? " + Have I Been Pwned" : ""}. {r.breaches.xon.pastes ? `${r.breaches.xon.pastes} paste(s) also found.` : ""}
          </p>
        </div>
        {r.breaches.exposedData.length > 0 && (
          <div className="chips" style={{ marginBottom: 12 }}>
            {r.breaches.exposedData.map((d) => (
              <span key={d.name} className="badge">
                {d.name} · {d.count}
              </span>
            ))}
          </div>
        )}
        {r.breaches.xon.status === "error" && (
          <div className="notice" style={{ marginBottom: 12 }}>
            XposedOrNot did not respond. Breach data may be incomplete; try again later.
          </div>
        )}
        <div className="rows">
          {breaches.length === 0 ? (
            <div className="empty">No breaches found in the sources checked. That is good news, not a guarantee.</div>
          ) : (
            breaches.slice(0, 150).map((b) => (
              <div className="breach" key={`${b.source}-${b.name}`}>
                <div style={{ minWidth: 0 }}>
                  <strong>{b.name}</strong> <span className="crumb mono">{b.domain}</span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                  {b.date && <span className="badge mono">{b.date}</span>}
                  {b.records != null && <span className="badge">{b.records.toLocaleString("en-US")} records</span>}
                  {b.passwordRisk && b.passwordRisk !== "unknown" && <span className={`badge ${b.passwordRisk === "plaintext" || b.passwordRisk === "easytocrack" ? "bad" : "warn"}`}>pw: {b.passwordRisk}</span>}
                </div>
                {b.description && <div className="d">{b.description}</div>}
                <div className="tags">
                  {b.data.map((d) => (
                    <span key={d} className="badge">{d}</span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
        {breaches.length > 150 && <p className="crumb" style={{ marginTop: 8 }}>Showing 150 of {breaches.length}. Export JSON/CSV for the full list.</p>}
        <div className="notice" style={{ marginTop: 14 }}>
          <strong>If this is your address:</strong> change any reused passwords, turn on two-factor authentication, and watch for phishing that references these services. See{" "}
          <Link href="/guides/check-if-email-was-breached">our guide</Link>.
        </div>
      </section>
    </>
  );
}

export default async function Page({ searchParams }: { searchParams: SP }) {
  const email = ((await searchParams).q || "").trim().slice(0, 254);
  const gate = email ? await pageGate(COST.email) : null;
  return (
    <>
      <div className="result-head">
        <div style={{ minWidth: 0 }}>
          <div className="crumb">
            <Link href="/email-lookup">Email lookup</Link> / results
          </div>
          <h1 className="mono">{email || "No email given"}</h1>
        </div>
      </div>
      <div className="no-print" style={{ marginBottom: 18 }}>
        <UseNotice compact />
      </div>
      {!email ? null : gate && !gate.ok ? (
        <GateView gate={gate} />
      ) : (
        <Suspense
          fallback={
            <div>
              <div className="scan-status"><span><span className="spinner" /> Checking DNS, RDAP, Gravatar and breach sources…</span></div>
              <div className="stats">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ minHeight: 76 }} />)}</div>
              <div className="skeleton" style={{ marginTop: 14, minHeight: 260 }} />
            </div>
          }
        >
          <Report email={email} />
        </Suspense>
      )}
      <section className="section no-print">
        <h2>New search</h2>
        <SearchBox initialKind="email" />
      </section>
    </>
  );
}
