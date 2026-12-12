import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES } from "@/lib/content";

export const metadata: Metadata = {
  title: "OSINT & Privacy Guides",
  description: "Short, practical guides: check if your email was breached, audit your digital footprint, and do OSINT ethically and legally.",
  alternates: { canonical: "/guides" },
};

export default function Guides() {
  return (
    <>
      <section className="hero" style={{ paddingTop: 52, paddingBottom: 20 }}>
        <h1>Guides</h1>
        <p className="lede">Practical, five-minute reads on privacy, breach response and responsible OSINT.</p>
      </section>
      <div className="grid">
        {GUIDES.map((g) => (
          <Link key={g.slug} href={`/guides/${g.slug}`} className="card card-link">
            <div className="src">Updated {g.updated}</div>
            <h3 style={{ marginTop: 6 }}>{g.title}</h3>
            <p>{g.description}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
