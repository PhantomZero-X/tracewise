import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import { DATASET_SIZE } from "@/lib/wmn";

export const metadata: Metadata = {
  title: "About & Data Sources",
  description: `Where ${SITE_NAME} gets its data: WhatsMyName, XposedOrNot, Gravatar, GitHub, Keybase, DNS, RDAP and libphonenumber.`,
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <article className="prose" style={{ paddingTop: 40, margin: "0 auto" }}>
      <h1 style={{ textAlign: "left", fontSize: "clamp(26px,4.4vw,40px)" }}>About &amp; data sources</h1>
      <p>{SITE_NAME} is a lightweight OSINT toolkit that favours accuracy, transparency and privacy over volume.</p>
      <h2>Sources and credits</h2>
      <ul>
        <li>
          <a href="https://github.com/WebBreacher/WhatsMyName" target="_blank" rel="noopener noreferrer">WhatsMyName</a> by Micah Hoffman and contributors: {DATASET_SIZE} site detection definitions, licensed{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. We use a vendored copy without modification; archived and invalid entries are skipped.
        </li>
        <li><a href="https://xposedornot.com" target="_blank" rel="noopener noreferrer">XposedOrNot</a>: free breach-exposure API. Optional <a href="https://haveibeenpwned.com" target="_blank" rel="noopener noreferrer">Have I Been Pwned</a> when the operator supplies an API key.</li>
        <li><a href="https://github.com/disposable-email-domains/disposable-email-domains" target="_blank" rel="noopener noreferrer">disposable-email-domains</a>: public blocklist of throwaway email providers.</li>
        <li>Gravatar, GitHub, Keybase and Reddit public APIs for profile enrichment.</li>
        <li>DNS (MX, SPF, DMARC) resolved directly; domain registration data via <a href="https://rdap.org" target="_blank" rel="noopener noreferrer">rdap.org</a> (registrar and dates only).</li>
        <li><a href="https://gitlab.com/catamphetamine/libphonenumber-js" target="_blank" rel="noopener noreferrer">libphonenumber-js</a>, based on Google&apos;s libphonenumber metadata.</li>
      </ul>
      <h2>Accuracy</h2>
      <p>
        Websites change their pages and block automated traffic, especially from cloud servers. Expect some false positives and errors. Every result links to its source so you can verify it yourself.
      </p>
    </article>
  );
}
