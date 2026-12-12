import Link from "next/link";
import { Faq, JsonLd, UseNotice } from "@/components/Chrome";
import { SearchBox } from "@/components/SearchBox";
import { TOOLS, GUIDES, type ToolKey } from "@/lib/content";
import { breadcrumbLd, faqLd, webAppLd } from "@/lib/seo";
import { IconBolt, IconGraph, IconShield } from "./Icons";

const ICONS = [<IconBolt key="a" />, <IconShield key="b" />, <IconGraph key="c" />];

export function ToolPage({ tool }: { tool: ToolKey }) {
  const t = TOOLS[tool];
  const others = (Object.keys(TOOLS) as ToolKey[]).filter((k) => k !== tool);
  return (
    <>
      <JsonLd data={webAppLd({ name: t.h1, path: t.path, description: t.description })} />
      <JsonLd data={faqLd(t.faq)} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: t.h1, path: t.path }])} />
      <section className="hero" style={{ paddingTop: 52 }}>
        <span className="eyebrow">
          <span className="dot" /> Free · No signup · Nothing stored
        </span>
        <h1>{t.h1}</h1>
        <p className="lede">{t.intro}</p>
        <SearchBox initialKind={tool} />
        <div style={{ maxWidth: 720, margin: "14px auto 0", textAlign: "left" }}>
          <UseNotice />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>How it works</h2>
        </div>
        <div className="grid">
          {t.how.map((h, i) => (
            <div className="card" key={h.t}>
              <div className="icon-chip">{ICONS[i % ICONS.length]}</div>
              <h3>{h.t}</h3>
              <p>{h.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section prose">
        {t.sections.map((s) => (
          <div key={s.h}>
            <h2>{s.h}</h2>
            {s.p.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        ))}
      </section>

      <section className="section" style={{ maxWidth: 760 }}>
        <h2>Frequently asked questions</h2>
        <Faq items={t.faq} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>More tools &amp; guides</h2>
        </div>
        <div className="grid">
          {others.map((k) => (
            <Link key={k} href={TOOLS[k].path} className="card card-link">
              <h3>{TOOLS[k].h1}</h3>
              <p>{TOOLS[k].description.slice(0, 120)}…</p>
            </Link>
          ))}
          {GUIDES.slice(0, 1).map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="card card-link">
              <h3>{g.title}</h3>
              <p>{g.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
