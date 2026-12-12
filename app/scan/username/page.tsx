import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UseNotice } from "@/components/Chrome";
import { GateView } from "@/components/GateView";
import { EnrichBridge, UsernameScanner } from "@/components/UsernameScanner";
import { SearchBox } from "@/components/SearchBox";
import { enrichUsername } from "@/lib/enrich";
import { COST } from "@/lib/guard";
import { pageGate, PRIVATE_METADATA } from "@/lib/pageGate";
import { validUsername } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Username scan" };

type SP = Promise<{ q?: string; sensitive?: string }>;

async function Enrichment({ username }: { username: string }) {
  const { cards } = await enrichUsername(username);
  return (
    <section className="section" style={{ paddingTop: 22 }}>
      <EnrichBridge cards={cards} />
      <div className="section-head">
        <h2>Verified public profiles</h2>
        <p>Pulled server-side from official public APIs (GitHub, Gravatar, Keybase, Reddit).</p>
      </div>
      {cards.length === 0 ? (
        <div className="card">
          <p>No matching profile on these APIs (or they were unreachable). The site scan below still runs.</p>
        </div>
      ) : (
        <div className="enrich">
          {cards.map((c) => (
            <article className="card" key={c.source}>
              <div className="prof">
                {c.avatar && <img src={c.avatar} alt="" width={44} height={44} loading="lazy" referrerPolicy="no-referrer" />}
                <div style={{ minWidth: 0 }}>
                  <div className="src">{c.source}</div>
                  <a className="t" href={c.url} target="_blank" rel="noopener noreferrer nofollow">
                    {c.title}
                  </a>
                </div>
              </div>
              <dl className="kv">
                {c.fields.map((f, i) => (
                  <div key={i} style={{ display: "contents" }}>
                    <dt>{f.label}</dt>
                    <dd>
                      {f.href ? (
                        <a href={f.href} target="_blank" rel="noopener noreferrer nofollow" style={{ color: "var(--accent)" }}>
                          {f.value}
                        </a>
                      ) : (
                        f.value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default async function Page({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const username = (sp.q || "").trim().replace(/^@/, "");
  const sensitive = sp.sensitive === "1";

  if (!validUsername(username)) {
    return (
      <div style={{ paddingTop: 32 }}>
        <div className="notice err" style={{ marginBottom: 18 }}>
          <strong>Invalid username.</strong> Use letters, numbers, dot, dash or underscore (max 64).
        </div>
        <SearchBox initialKind="username" initialQuery={username} />
      </div>
    );
  }

  const gate = await pageGate(COST.enrich);

  return (
    <>
      <div className="result-head">
        <div style={{ minWidth: 0 }}>
          <div className="crumb">
            <Link href="/username-search">Username search</Link> / results
          </div>
          <h1 className="mono">@{username}</h1>
        </div>
      </div>
      <div className="no-print" style={{ marginBottom: 18 }}>
        <UseNotice compact />
      </div>
      {!gate.ok ? (
        <GateView gate={gate} />
      ) : (
        <>
          <Suspense
            fallback={
              <section className="section" style={{ paddingTop: 22 }}>
                <div className="section-head">
                  <h2>Verified public profiles</h2>
                  <p>
                    <span className="spinner" /> Querying public APIs…
                  </p>
                </div>
                <div className="skeleton" />
              </section>
            }
          >
            <Enrichment username={username} />
          </Suspense>
          <div style={{ height: 22 }} />
          <UsernameScanner username={username} sensitive={sensitive} />
        </>
      )}
      <section className="section no-print">
        <h2>New search</h2>
        <SearchBox initialKind="username" />
      </section>
    </>
  );
}
