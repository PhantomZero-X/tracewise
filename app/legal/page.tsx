import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Acceptable Use & Privacy",
  description: `How ${SITE_NAME} may be used, what data we process, and what we never do. Public data only; no stalking or harassment; compliance with UU PDP, GDPR and local law.`,
  alternates: { canonical: "/legal" },
};

export default function Legal() {
  return (
    <article className="prose" style={{ paddingTop: 40, margin: "0 auto" }}>
      <h1 style={{ textAlign: "left", fontSize: "clamp(26px,4.4vw,40px)" }}>Acceptable use &amp; privacy</h1>
      <p>Last updated 2026-12-12. By using {SITE_NAME} you agree to these terms.</p>

      <h2>Allowed uses</h2>
      <ul>
        <li>Auditing your own accounts, email addresses and phone numbers.</li>
        <li>Security research, fraud and scam prevention, brand-impersonation checks, journalism and due diligence with a legitimate purpose.</li>
        <li>Research on organisations and subjects you are lawfully permitted to investigate.</li>
      </ul>

      <h2>Prohibited uses</h2>
      <ul>
        <li>Stalking, harassment, intimidation, doxxing or threatening anyone.</li>
        <li>Locating a person&apos;s home, workplace, routine or family members.</li>
        <li>Discrimination, or decisions about employment, credit, housing or insurance.</li>
        <li>Bulk scraping, automated querying, or building profiles of private individuals.</li>
        <li>Any use that breaks applicable law, including Indonesia&apos;s Personal Data Protection Law (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi), the EU/UK GDPR, or the terms of the sites checked.</li>
      </ul>

      <h2>What the tools do and do not do</h2>
      <ul>
        <li>They read publicly accessible profile pages, official public APIs, DNS, RDAP and public breach indexes.</li>
        <li>They never log in to anything, never trigger password-reset or sign-up flows, and never contact the person being looked up.</li>
        <li>They never show home addresses, registrant contact details, relatives, or people-search data.</li>
        <li>Matches are indicative only. A username hit does not prove identity. Verify before you act.</li>
      </ul>

      <h2>Privacy</h2>
      <ul>
        <li>No accounts. No query logs. No search history. Lookups are processed in memory and discarded when the response ends.</li>
        <li>Rate limiting keeps a short-lived, in-memory counter keyed by IP address; it is never written to disk and expires automatically.</li>
        <li>Results pages and API responses are sent with <code>noindex</code> and <code>Cache-Control: private, no-store</code>, and a <code>no-referrer</code> policy.</li>
        <li>Your query is sent to the relevant public sources to perform the lookup (for example the websites checked, XposedOrNot for breach data, and Gravatar). Those services have their own privacy policies.</li>
        <li>If the operator enables Cloudflare Turnstile, Cloudflare processes a human-verification challenge.</li>
        <li>Your hosting provider may keep standard request logs, which can include the page URL. Operators should configure log retention accordingly.</li>
      </ul>

      <h2>Your rights</h2>
      <p>
        Because we store no lookup data, there is nothing to delete or export. If information about you appears on a third-party site, contact that site directly. Under UU PDP and GDPR you have rights of access, correction and deletion against the
        organisations that hold your data.
      </p>

      <h2>Abuse</h2>
      <p>We may block networks that abuse the service. Report misuse to the operator of this deployment.</p>
      <p style={{ fontSize: 13 }}>This page is not legal advice.</p>
    </article>
  );
}
