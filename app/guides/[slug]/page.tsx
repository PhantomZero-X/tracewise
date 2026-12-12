import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/Chrome";
import { GUIDES } from "@/lib/content";
import { articleLd, breadcrumbLd } from "@/lib/seo";

type P = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { slug } = await params;
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) return {};
  const path = `/guides/${g.slug}`;
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: path },
    openGraph: { type: "article", title: g.title, description: g.description, url: path },
  };
}

export default async function GuidePage({ params }: { params: P }) {
  const { slug } = await params;
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) notFound();
  const path = `/guides/${g.slug}`;
  return (
    <article className="prose" style={{ paddingTop: 40, margin: "0 auto" }}>
      <JsonLd data={articleLd({ title: g.title, description: g.description, path, updated: g.updated })} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }, { name: g.title, path }])} />
      <div className="crumb">
        <Link href="/guides">Guides</Link> · Updated {g.updated}
      </div>
      <h1 style={{ textAlign: "left", fontSize: "clamp(26px,4.4vw,40px)", margin: "10px 0 18px" }}>{g.title}</h1>
      {g.body.map((b, i) => (
        <div key={i}>
          {b.h && <h2>{b.h}</h2>}
          {b.p && <p>{b.p}</p>}
          {b.list && (
            <ul>
              {b.list.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
      <div className="card" style={{ marginTop: 32 }}>
        <h3>Try it yourself</h3>
        <p>
          <Link href="/email-lookup">Email breach check</Link> · <Link href="/username-search">Username search</Link> · <Link href="/phone-lookup">Phone lookup</Link>
        </p>
      </div>
    </article>
  );
}
