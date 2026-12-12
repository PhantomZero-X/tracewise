import Link from "next/link";
import { Faq, JsonLd, UseNotice } from "@/components/Chrome";
import { IconBolt, IconGraph, IconLock, IconMail, IconPhone, IconShield, IconUser, IconDownload } from "@/components/Icons";
import { SearchBox } from "@/components/SearchBox";
import { GUIDES, TOOLS } from "@/lib/content";
import { faqLd, webAppLd } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { DATASET_SIZE, sites } from "@/lib/wmn";

const HOME_FAQ = [
  { q: `What is ${SITE_NAME}?`, a: `${SITE_NAME} is a free OSINT (open-source intelligence) toolkit. It checks usernames across hundreds of sites, looks up email breach exposure and DNS, and parses phone numbers, using public data only.` },
  { q: "Is it legal to use?", a: "Looking up public information is legal in most places, but how you use it is regulated. Use it for self-audits, security research, fraud prevention and other legitimate purposes, and follow your local law, including Indonesia's UU PDP." },
  { q: "Do you keep my searches?", a: "No. Queries are processed in memory and never stored or logged. Results pages carry noindex and no-store headers so they are not cached or indexed." },
  { q: "Will the person I search be notified?", a: "No. We only read public profile pages, public APIs, DNS and breach indexes. We never trigger password resets or sign-up emails on other sites." },
];

export default function Home() {
  const count = sites({ sensitive: false }).length;
  return (
    <>
      <JsonLd data={webAppLd()} />
      <JsonLd data={faqLd(HOME_FAQ)} />
      <section className="hero">
        <span className="eyebrow">
          <span className="dot" /> {count}+ sites · live results · zero logs
        </span>
        <h1>
          Find the public footprint of a <span className="grad">username, email or phone</span>
        </h1>
        <p className="lede">
          A fast, privacy-first OSINT toolkit. Scan hundreds of sites for a handle, check an email against breach data, and decode any phone number. Public data only.
        </p>
        <SearchBox />
        <div style={{ maxWidth: 720, margin: "14px auto 0", textAlign: "left" }}>
          <UseNotice />
        </div>
      </section>

      <section className="section">
        <div className="grid">
          <Link href="/username-search" className="card card-link">
            <div className="icon-chip"><IconUser /></div>
            <h3>Username search</h3>
            <p>Live scan of {count} sites with WhatsMyName detection rules, plus GitHub, Gravatar and Keybase profiles.</p>
          </Link>
          <Link href="/email-lookup" className="card card-link">
            <div className="icon-chip"><IconMail /></div>
            <h3>Email lookup</h3>
            <p>Breach exposure, MX/SPF/DMARC, disposable-domain detection, domain age and public Gravatar profile.</p>
          </Link>
          <Link href="/phone-lookup" className="card card-link">
            <div className="icon-chip"><IconPhone /></div>
            <h3>Phone lookup</h3>
            <p>Validity, country, line type and every standard format, plus one-click search pivots.</p>
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Built for investigators, honest about limits</h2>
          <p>Everything you need, nothing creepy.</p>
        </div>
        <div className="grid">
          {[
            { i: <IconBolt />, t: "Streaming results", d: "Server-Sent Events push each site result the moment it is checked, with a live progress bar." },
            { i: <IconGraph />, t: "Relation graph", d: "See the input at the centre and every linked account, domain or breach around it." },
            { i: <IconDownload />, t: "Export anywhere", d: "Download JSON or CSV, or print a clean PDF report straight from the results page." },
            { i: <IconLock />, t: "Zero retention", d: "No accounts, no query logs, no history. Results are noindex and never cached." },
            { i: <IconShield />, t: "Ethical by design", d: "No password-reset probing, no people-search, no home addresses, no family trees." },
            { i: <IconUser />, t: "Open data", d: `Username rules come from the community WhatsMyName project (${DATASET_SIZE} site definitions, CC BY-SA 4.0).` },
          ].map((f) => (
            <div className="card" key={f.t}>
              <div className="icon-chip">{f.i}</div>
              <h3>{f.t}</h3>
              <p>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Guides</h2>
          <Link href="/guides" style={{ color: "var(--accent)", fontSize: 14 }}>All guides →</Link>
        </div>
        <div className="grid">
          {GUIDES.map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="card card-link">
              <h3>{g.title}</h3>
              <p>{g.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" style={{ maxWidth: 760 }}>
        <h2>FAQ</h2>
        <Faq items={HOME_FAQ} />
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 14 }}>
          Looking for a specific tool? Try the <Link href={TOOLS.username.path}>username checker</Link>, <Link href={TOOLS.email.path}>email breach check</Link> or{" "}
          <Link href={TOOLS.phone.path}>phone number validator</Link>.
        </p>
      </section>
    </>
  );
}
