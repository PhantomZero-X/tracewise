import Link from "next/link";
import { NAV, SITE_NAME } from "@/lib/site";
import { Logo } from "./Icons";

export function Header() {
  return (
    <header className="hdr">
      <div className="hdr-in">
        <Link href="/" className="brand" aria-label={`${SITE_NAME} home`}>
          <span className="brand-mark">
            <Logo />
          </span>
          {SITE_NAME}
        </Link>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="ftr">
      <div className="ftr-in">
        <div>
          <h4>{SITE_NAME}</h4>
          <p>
            Privacy-first OSINT lookups using public data only. Queries are processed in memory and never stored or
            logged. Results pages are not indexed by search engines.
          </p>
          <p>
            Username detection data:{" "}
            <a href="https://github.com/WebBreacher/WhatsMyName" target="_blank" rel="noopener noreferrer">
              WhatsMyName
            </a>{" "}
            by Micah Hoffman, licensed{" "}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">
              CC BY-SA 4.0
            </a>
            . Breach data:{" "}
            <a href="https://xposedornot.com" target="_blank" rel="noopener noreferrer">
              XposedOrNot
            </a>
            . Disposable domains:{" "}
            <a href="https://github.com/disposable-email-domains/disposable-email-domains" target="_blank" rel="noopener noreferrer">
              disposable-email-domains
            </a>
            .
          </p>
        </div>
        <div>
          <h4>Tools</h4>
          <ul>
            <li><Link href="/username-search">Username search</Link></li>
            <li><Link href="/email-lookup">Email lookup</Link></li>
            <li><Link href="/phone-lookup">Phone number lookup</Link></li>
            <li><Link href="/guides">Guides</Link></li>
          </ul>
        </div>
        <div>
          <h4>Trust</h4>
          <ul>
            <li><Link href="/legal">Acceptable use &amp; privacy</Link></li>
            <li><Link href="/about">About &amp; data sources</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

export function UseNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className="notice" role="note">
      <strong>Public data only.</strong>{" "}
      {compact
        ? "Use responsibly: no stalking, harassment or doxxing. "
        : "Look up yourself, your organisation, or subjects you have a lawful reason to research. No stalking, harassment, doxxing or discrimination. Follow your local law, including Indonesia's UU PDP (Law 27/2022). "}
      <a href="/legal">Acceptable use</a>.
    </div>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="faq">
      {items.map((f) => (
        <details key={f.q}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
