import { fetchJson } from "./fetcher";
import type { EnrichCard } from "./types";

/*
 * Keyless public-API enrichment for a username. Each source returns null when the
 * account does not exist or the API is unreachable. Only profile fields the account
 * owner chose to publish are shown; no addresses, no family, no people-search data.
 */

const fmtDate = (s?: string | number | null) => {
  if (!s) return "";
  const d = typeof s === "number" ? new Date(s * 1000) : new Date(s);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
};

const nonEmpty = (fields: EnrichCard["fields"]) => fields.filter((f) => f.value && f.value !== "0");

type GhUser = {
  login: string; name?: string | null; avatar_url: string; html_url: string; bio?: string | null;
  company?: string | null; blog?: string | null; location?: string | null; public_repos: number;
  followers: number; following: number; created_at: string; twitter_username?: string | null; type: string;
};

export async function github(u: string): Promise<EnrichCard | null> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetchJson<GhUser>(`https://api.github.com/users/${encodeURIComponent(u)}`, { headers });
  if (r.status !== 200 || !r.data?.login) return null;
  const d = r.data;
  const blog = d.blog ? (d.blog.startsWith("http") ? d.blog : `https://${d.blog}`) : "";
  return {
    source: "GitHub",
    url: d.html_url,
    title: d.name ? `${d.name} (@${d.login})` : `@${d.login}`,
    avatar: d.avatar_url,
    fields: nonEmpty([
      { label: "Type", value: d.type },
      { label: "Bio", value: d.bio || "" },
      { label: "Company", value: d.company || "" },
      { label: "Website", value: d.blog || "", href: blog || undefined },
      { label: "X / Twitter", value: d.twitter_username ? `@${d.twitter_username}` : "", href: d.twitter_username ? `https://x.com/${d.twitter_username}` : undefined },
      { label: "Public repos", value: String(d.public_repos) },
      { label: "Followers", value: String(d.followers) },
      { label: "Joined", value: fmtDate(d.created_at) },
    ]),
  };
}

type GravatarProfile = {
  display_name?: string; profile_url?: string; avatar_url?: string; description?: string; job_title?: string;
  company?: string; pronouns?: string; verified_accounts?: { service_label: string; url: string }[];
};

export function gravatarCard(d: GravatarProfile): EnrichCard {
  return {
    source: "Gravatar",
    url: d.profile_url || "https://gravatar.com",
    title: d.display_name || "Gravatar profile",
    avatar: d.avatar_url ? `${d.avatar_url}?s=160` : undefined,
    fields: nonEmpty([
      { label: "About", value: d.description || "" },
      { label: "Job title", value: d.job_title || "" },
      { label: "Company", value: d.company || "" },
      ...(d.verified_accounts || []).slice(0, 8).map((v) => ({ label: v.service_label, value: v.url.replace(/^https?:\/\//, ""), href: v.url })),
    ]),
  };
}

/** Gravatar v3 profile by profile slug (username) or by SHA-256 email hash. Keyless, rate-limited by Gravatar. */
export async function gravatar(idOrHash: string): Promise<EnrichCard | null> {
  const r = await fetchJson<GravatarProfile>(`https://api.gravatar.com/v3/profiles/${encodeURIComponent(idOrHash)}`);
  if (r.status !== 200 || !r.data?.profile_url) return null;
  return gravatarCard(r.data);
}

type KeybaseLookup = {
  status: { code: number };
  them?: ({
    basics: { username: string; username_cased?: string; ctime: number };
    profile?: { full_name?: string; bio?: string } | null;
    proofs_summary?: { all: { proof_type: string; nametag: string; service_url: string }[] };
    pictures?: { primary?: { url: string } };
  } | null)[];
};

export async function keybase(u: string): Promise<EnrichCard | null> {
  const r = await fetchJson<KeybaseLookup>(
    `https://keybase.io/_/api/1.0/user/lookup.json?usernames=${encodeURIComponent(u)}&fields=basics,profile,proofs_summary,pictures`,
  );
  const them = r.data?.them?.[0];
  if (r.status !== 200 || r.data?.status.code !== 0 || !them) return null;
  const proofs = them.proofs_summary?.all || [];
  return {
    source: "Keybase",
    url: `https://keybase.io/${them.basics.username}`,
    title: them.profile?.full_name ? `${them.profile.full_name} (${them.basics.username})` : them.basics.username,
    avatar: them.pictures?.primary?.url,
    fields: nonEmpty([
      { label: "Bio", value: them.profile?.bio || "" },
      { label: "Joined", value: fmtDate(them.basics.ctime) },
      ...proofs.slice(0, 10).map((p) => ({ label: `Proof: ${p.proof_type}`, value: p.nametag, href: p.service_url })),
    ]),
  };
}

type RedditAbout = { data?: { name: string; created_utc: number; link_karma: number; comment_karma: number; icon_img?: string; subreddit?: { public_description?: string } } };

export async function reddit(u: string): Promise<EnrichCard | null> {
  // Reddit often blocks datacenter IPs; failures are silent by design.
  const r = await fetchJson<RedditAbout>(`https://www.reddit.com/user/${encodeURIComponent(u)}/about.json`, { timeoutMs: 6000 });
  const d = r.data?.data;
  if (r.status !== 200 || !d?.name) return null;
  return {
    source: "Reddit",
    url: `https://www.reddit.com/user/${d.name}`,
    title: `u/${d.name}`,
    avatar: d.icon_img ? d.icon_img.split("?")[0] : undefined,
    fields: nonEmpty([
      { label: "About", value: d.subreddit?.public_description || "" },
      { label: "Post karma", value: String(d.link_karma) },
      { label: "Comment karma", value: String(d.comment_karma) },
      { label: "Joined", value: fmtDate(d.created_utc) },
    ]),
  };
}

export async function enrichUsername(u: string): Promise<{ cards: EnrichCard[]; unreachable: string[] }> {
  const sources: [string, (u: string) => Promise<EnrichCard | null>][] = [
    ["GitHub", github],
    ["Gravatar", gravatar],
    ["Keybase", keybase],
    ["Reddit", reddit],
  ];
  const settled = await Promise.allSettled(sources.map(([, f]) => f(u)));
  const cards: EnrichCard[] = [];
  const unreachable: string[] = [];
  settled.forEach((s, i) => {
    if (s.status === "fulfilled" && s.value) cards.push(s.value);
    else if (s.status === "rejected") unreachable.push(sources[i]![0]);
  });
  return { cards, unreachable };
}
