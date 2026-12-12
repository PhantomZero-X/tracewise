import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/content";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  const pages: [string, number][] = [
    ["/", 1],
    ["/username-search", 0.9],
    ["/email-lookup", 0.9],
    ["/phone-lookup", 0.9],
    ["/guides", 0.6],
    ["/legal", 0.3],
    ["/about", 0.3],
  ];
  return [
    ...pages.map(([p, priority]) => ({ url: `${base}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority })),
    ...GUIDES.map((g) => ({ url: `${base}/guides/${g.slug}`, lastModified: new Date(g.updated), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
