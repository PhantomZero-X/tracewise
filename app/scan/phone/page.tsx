import type { Metadata } from "next";
import Link from "next/link";
import { UseNotice } from "@/components/Chrome";
import { CopyButton, StaticExport } from "@/components/Export";
import { GateView } from "@/components/GateView";
import { IconExternal } from "@/components/Icons";
import { RelationGraph, type GNode } from "@/components/RelationGraph";
import { SearchBox } from "@/components/SearchBox";
import { COST } from "@/lib/guard";
import { pageGate, PRIVATE_METADATA } from "@/lib/pageGate";
import { phoneReport } from "@/lib/phone";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Phone lookup" };

type SP = Promise<{ q?: string; cc?: string }>;

export default async function Page({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 32);
  const gate = q ? await pageGate(COST.phone) : null;
  const r = q && gate?.ok ? phoneReport(q, sp.cc?.toUpperCase()) : null;

  const formats = r?.parsed
    ? [
        ["E.164", r.e164],
        ["International", r.international],
        ["National", r.national],
        ["RFC 3966", r.rfc3966],
      ].filter((x): x is [string, string] => Boolean(x[1]))
    : [];

  const nodes: GNode[] = r?.parsed
    ? [
        ...(r.countryName ? [{ id: "c", label: r.countryName, group: "country" }] : []),
        ...(r.type ? [{ id: "t", label: r.type, group: "line type" }] : []),
        ...(r.callingCode ? [{ id: "cc", label: r.callingCode, group: "calling code" }] : []),
        ...formats.map(([k, v]) => ({ id: `f-${k}`, label: v, group: "format" })),
        ...["Google", "Bing", "DuckDuckGo"].map((e) => ({ id: `e-${e}`, label: e, group: "manual pivot", href: r.dorks.find((d) => d.engine === e)?.url })),
      ]
    : [];

  const labels = [...new Set(r?.dorks.map((d) => d.label) || [])];

  return (
    <>
      <div className="result-head">
        <div style={{ minWidth: 0 }}>
          <div className="crumb">
            <Link href="/phone-lookup">Phone lookup</Link> / results
          </div>
          <h1 className="mono">{r?.international || q || "No number given"}</h1>
        </div>
        {r?.parsed && (
          <StaticExport
            filename={`phone-${r.e164?.replace("+", "")}`}
            data={{ lookup: "phone", ...r }}
            rows={[
              { field: "valid", value: r.valid },
              { field: "possible", value: r.possible },
              { field: "country", value: r.country },
              { field: "country_name", value: r.countryName },
              { field: "calling_code", value: r.callingCode },
              { field: "type", value: r.type },
              ...formats.map(([k, v]) => ({ field: k, value: v })),
            ]}
          />
        )}
      </div>
      <div className="no-print" style={{ marginBottom: 18 }}>
        <UseNotice compact />
      </div>

      {gate && !gate.ok && <GateView gate={gate} />}

      {r && !r.parsed && (
        <div className="notice err">
          <strong>Could not parse.</strong> {r.error}
        </div>
      )}

      {r?.parsed && (
        <>
          <div className="stats">
            <div className="stat">
              <div className="stat-k">Valid</div>
              <div className="stat-v sm">
                <span className={`badge ${r.valid ? "ok" : "bad"}`}>{r.valid ? "Valid" : "Invalid"}</span>
              </div>
            </div>
            <div className="stat">
              <div className="stat-k">Country</div>
              <div className="stat-v sm">{r.countryName ? `${r.countryName} (${r.country})` : "Unknown"}</div>
            </div>
            <div className="stat">
              <div className="stat-k">Line type</div>
              <div className="stat-v sm">{r.type || "Unknown"}</div>
            </div>
            <div className="stat">
              <div className="stat-k">Calling code</div>
              <div className="stat-v sm mono">{r.callingCode}</div>
            </div>
          </div>

          <div className="grid-2" style={{ marginTop: 14 }}>
            <article className="card">
              <h3>Formats</h3>
              <dl className="kv" style={{ marginTop: 10 }}>
                {formats.map(([k, v]) => (
                  <div key={k} style={{ display: "contents" }}>
                    <dt>{k}</dt>
                    <dd className="mono" style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{v}</span>
                      <CopyButton text={v} />
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
            <article className="card">
              <h3>Validation</h3>
              <dl className="kv" style={{ marginTop: 10 }}>
                <dt>Possible length</dt>
                <dd><span className={`badge ${r.possible ? "ok" : "bad"}`}>{r.possible ? "Yes" : "No"}</span></dd>
                <dt>Valid for region</dt>
                <dd><span className={`badge ${r.valid ? "ok" : "bad"}`}>{r.valid ? "Yes" : "No"}</span></dd>
                <dt>National number</dt>
                <dd className="mono">{r.nationalNumber}</dd>
              </dl>
              <p style={{ marginTop: 12, fontSize: 13 }}>
                Parsed offline with Google&apos;s libphonenumber metadata. &quot;Valid&quot; means the number fits an allocated range; it does not prove the line is active, and carriers can change after number porting.
              </p>
            </article>
          </div>

          <section className="section">
            <div className="section-head">
              <h2>Relation graph</h2>
              <p>Number metadata and manual pivots.</p>
            </div>
            <RelationGraph center={r.e164 || q} nodes={nodes} />
          </section>

          <section className="section">
            <div className="section-head">
              <h2>Manual pivots</h2>
              <p>Pre-built search-engine queries across every format of the number. They open in a new tab; we never scrape search engines or people-search sites.</p>
            </div>
            <div className="dorks">
              {labels.map((l) => (
                <div className="dork" key={l}>
                  <strong style={{ fontSize: 14 }}>{l}</strong>
                  <div className="engines">
                    {r.dorks
                      .filter((d) => d.label === l)
                      .map((d) => (
                        <a key={d.engine} className="btn btn-ghost btn-sm" href={d.url} target="_blank" rel="noopener noreferrer nofollow">
                          {d.engine} <IconExternal size={12} />
                        </a>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="section no-print">
        <h2>New search</h2>
        <SearchBox initialKind="phone" />
      </section>
    </>
  );
}
