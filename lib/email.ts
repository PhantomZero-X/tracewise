import { createHash } from "node:crypto";
import { promises as dns } from "node:dns";
import disposableList from "@/data/disposable.json";
import { BOT_UA, fetchJson } from "./fetcher";
import { gravatar } from "./enrich";
import type { EnrichCard } from "./types";

/*
 * Email intelligence from public, consent-neutral sources only:
 * syntax, DNS (MX/SPF/DMARC), disposable-domain list, Gravatar (public profile),
 * domain RDAP (registrar + dates only, never registrant contact data),
 * breach exposure (XposedOrNot free API, optional HIBP).
 * We deliberately do NOT probe signup / password-reset endpoints to infer accounts.
 */

const DISPOSABLE = new Set(disposableList as string[]);

const FREE_PROVIDERS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.id", "outlook.com", "hotmail.com", "live.com", "msn.com",
  "icloud.com", "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "pm.me", "gmx.com", "gmx.net",
  "mail.com", "yandex.com", "yandex.ru", "zoho.com", "tutanota.com", "tuta.io", "fastmail.com", "hey.com", "qq.com", "163.com",
]);

const ROLE_LOCALS = new Set([
  "admin", "administrator", "info", "contact", "support", "help", "sales", "billing", "noreply", "no-reply", "postmaster",
  "abuse", "webmaster", "hostmaster", "security", "hello", "team", "office", "marketing", "hr", "jobs", "careers", "test",
]);

export type Breach = {
  name: string;
  domain: string;
  date: string;
  records: number | null;
  data: string[];
  verified: boolean;
  passwordRisk?: string;
  description?: string;
  source: "XposedOrNot" | "HIBP";
};

export type EmailReport = {
  input: string;
  normalized: string;
  valid: boolean;
  syntaxIssues: string[];
  local: string;
  domain: string;
  flags: { disposable: boolean; freeProvider: boolean; roleAccount: boolean; plusAddressing: boolean };
  dns: {
    mx: { exchange: string; priority: number }[];
    spf: string | null;
    dmarc: string | null;
    dmarcPolicy: string | null;
    acceptsMail: boolean;
    error?: string;
  };
  rdap: {
    registrar: string | null;
    created: string | null;
    expires: string | null;
    updated: string | null;
    nameservers: string[];
    status: string[];
    ageDays: number | null;
    error?: string;
  } | null;
  gravatar: { hasAvatar: boolean; avatarUrl: string; profile: EnrichCard | null };
  breaches: {
    xon: { status: "ok" | "clean" | "error"; risk?: { label: string; score: number }; list: Breach[]; pastes: number };
    hibp: { status: "ok" | "clean" | "error" | "disabled"; list: Breach[] };
    total: number;
    exposedData: { name: string; count: number }[];
  };
  hashes: { md5: string; sha256: string };
  generatedAt: string;
};

export function checkSyntax(email: string): { ok: boolean; issues: string[]; local: string; domain: string } {
  const issues: string[] = [];
  const at = email.lastIndexOf("@");
  const local = at > 0 ? email.slice(0, at) : "";
  const domain = at > 0 ? email.slice(at + 1).toLowerCase() : "";
  if (email.length > 254) issues.push("Longer than 254 characters");
  if (at <= 0) issues.push("Missing local part or @");
  if (local.length > 64) issues.push("Local part longer than 64 characters");
  if (local && !/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/.test(local)) issues.push("Local part has characters that need quoting");
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) issues.push("Misplaced dots in local part");
  if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(domain)) issues.push("Domain is not a valid hostname");
  return { ok: issues.length === 0, issues, local, domain };
}

/* DNS: native resolver first, DNS-over-HTTPS fallback (some hosts/sandboxes refuse MX/TXT queries). */
type DohAnswer = { Answer?: { type: number; data: string }[]; Status: number };

async function doh(name: string, type: "MX" | "TXT" | "A"): Promise<string[]> {
  const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`, {
    headers: { accept: "application/dns-json", "User-Agent": BOT_UA },
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (!r.ok) throw Object.assign(new Error("doh_failed"), { code: "DOH_FAILED" });
  const j = (await r.json()) as DohAnswer;
  if (j.Status === 3) throw Object.assign(new Error("nxdomain"), { code: "ENOTFOUND" });
  const want = { MX: 15, TXT: 16, A: 1 }[type];
  return (j.Answer || []).filter((a) => a.type === want).map((a) => a.data);
}

const NATIVE_FATAL = new Set(["EREFUSED", "ESERVFAIL", "ETIMEOUT", "ECONNREFUSED", "EAI_AGAIN"]);
const dohMode = () => process.env.DNS_DOH || "auto"; // auto | always | off

async function resolveMx(domain: string): Promise<{ exchange: string; priority: number }[]> {
  if (dohMode() !== "always") {
    try {
      return await dns.resolveMx(domain);
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code || "";
      if (dohMode() === "off" || !NATIVE_FATAL.has(code)) throw e;
    }
  }
  return (await doh(domain, "MX")).map((d) => {
    const [p, ...h] = d.split(" ");
    return { priority: Number(p), exchange: h.join(" ").replace(/\.$/, "") };
  });
}

async function resolveTxt(name: string): Promise<string[]> {
  if (dohMode() !== "always") {
    try {
      return (await dns.resolveTxt(name)).map((r) => r.join(""));
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code || "";
      if (dohMode() === "off" || !NATIVE_FATAL.has(code)) throw e;
    }
  }
  // DoH returns quoted chunks: "v=spf1 ..." "more"
  return (await doh(name, "TXT")).map((d) => d.replace(/^"|"$/g, "").replace(/"\s*"/g, ""));
}

async function hasA(domain: string): Promise<boolean> {
  try {
    await dns.resolve4(domain);
    return true;
  } catch {
    try {
      return (await doh(domain, "A")).length > 0;
    } catch {
      return false;
    }
  }
}

async function dnsInfo(domain: string): Promise<EmailReport["dns"]> {
  const out: EmailReport["dns"] = { mx: [], spf: null, dmarc: null, dmarcPolicy: null, acceptsMail: false };
  const [mx, txt, dm] = await Promise.allSettled([resolveMx(domain), resolveTxt(domain), resolveTxt(`_dmarc.${domain}`)]);
  if (mx.status === "fulfilled") out.mx = mx.value.sort((a, b) => a.priority - b.priority).slice(0, 10);
  else out.error = (mx.reason as NodeJS.ErrnoException)?.code || "dns_error";
  if (txt.status === "fulfilled") out.spf = txt.value.find((r) => r.toLowerCase().startsWith("v=spf1")) || null;
  if (dm.status === "fulfilled") {
    out.dmarc = dm.value.find((r) => r.toLowerCase().startsWith("v=dmarc1")) || null;
    out.dmarcPolicy = out.dmarc?.match(/;\s*p=([a-z]+)/i)?.[1]?.toLowerCase() || null;
  }
  // Null MX (RFC 7505) means the domain explicitly accepts no mail.
  const nullMx = out.mx.length === 1 && (out.mx[0]!.exchange === "" || out.mx[0]!.exchange === ".");
  out.acceptsMail = out.mx.length > 0 && !nullMx;
  if (!out.mx.length && out.error !== "ENOTFOUND") out.acceptsMail = await hasA(domain); // implicit MX
  if (out.mx.length === 0 && out.error === "ENODATA") out.error = undefined;
  return out;
}

type Rdap = {
  entities?: { roles?: string[]; vcardArray?: [string, [string, object, string, string][]] }[];
  events?: { eventAction: string; eventDate: string }[];
  nameservers?: { ldhName: string }[];
  status?: string[];
};

function registrable(domain: string) {
  // naive eTLD+1 with common two-level suffixes; good enough for RDAP routing
  const parts = domain.split(".");
  const two = parts.slice(-2).join(".");
  if (/^(co|com|net|org|ac|or|go|web|my|sch|gov|edu)\.[a-z]{2}$/.test(two) && parts.length >= 3) return parts.slice(-3).join(".");
  return two;
}

async function rdap(domain: string): Promise<EmailReport["rdap"]> {
  const d = registrable(domain);
  try {
    const r = await fetch(`https://rdap.org/domain/${encodeURIComponent(d)}`, {
      headers: { Accept: "application/rdap+json, application/json", "User-Agent": BOT_UA },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!r.ok) return { registrar: null, created: null, expires: null, updated: null, nameservers: [], status: [], ageDays: null, error: `HTTP ${r.status}` };
    const j = (await r.json()) as Rdap;
    const ev = (a: string) => j.events?.find((e) => e.eventAction === a)?.eventDate?.slice(0, 10) || null;
    const reg = j.entities?.find((e) => e.roles?.includes("registrar"));
    const fn = reg?.vcardArray?.[1]?.find((v) => v[0] === "fn")?.[3] || null;
    const created = ev("registration");
    return {
      registrar: fn,
      created,
      expires: ev("expiration"),
      updated: ev("last changed"),
      nameservers: (j.nameservers || []).map((n) => n.ldhName.toLowerCase()).slice(0, 6),
      status: (j.status || []).slice(0, 8),
      ageDays: created ? Math.floor((Date.now() - Date.parse(created)) / 86_400_000) : null,
    };
  } catch (e) {
    return { registrar: null, created: null, expires: null, updated: null, nameservers: [], status: [], ageDays: null, error: (e as Error).name === "TimeoutError" ? "timeout" : "unreachable" };
  }
}

type XonAnalytics = {
  BreachMetrics?: { risk?: { risk_label: string; risk_score: number }[] } | null;
  ExposedBreaches?: {
    breaches_details?: {
      breach: string; domain: string; xposed_date: string; xposed_records: number; xposed_data: string;
      verified: string; password_risk: string; details: string;
    }[];
  } | null;
  PastesSummary?: { cnt: number };
};

async function xposedOrNot(email: string): Promise<EmailReport["breaches"]["xon"]> {
  const r = await fetchJson<XonAnalytics>(`https://api.xposedornot.com/v1/breach-analytics?email=${encodeURIComponent(email)}`, { timeoutMs: 10000 });
  if (r.status === 404) return { status: "clean", list: [], pastes: 0 };
  if (r.status !== 200 || !r.data) return { status: "error", list: [], pastes: 0 };
  const det = r.data.ExposedBreaches?.breaches_details || [];
  const risk = r.data.BreachMetrics?.risk?.[0];
  const list: Breach[] = det.map((b) => ({
    name: b.breach,
    domain: b.domain,
    date: String(b.xposed_date || ""),
    records: typeof b.xposed_records === "number" ? b.xposed_records : null,
    data: (b.xposed_data || "").split(";").map((s) => s.trim()).filter(Boolean),
    verified: b.verified === "Yes",
    passwordRisk: b.password_risk,
    description: b.details?.slice(0, 400),
    source: "XposedOrNot",
  }));
  list.sort((a, b) => b.date.localeCompare(a.date));
  return {
    status: list.length ? "ok" : "clean",
    risk: risk ? { label: risk.risk_label, score: risk.risk_score } : undefined,
    list,
    pastes: r.data.PastesSummary?.cnt || 0,
  };
}

type HibpBreach = { Name: string; Domain: string; BreachDate: string; PwnCount: number; DataClasses: string[]; IsVerified: boolean; Description: string };

async function hibp(email: string): Promise<EmailReport["breaches"]["hibp"]> {
  const key = process.env.HIBP_API_KEY;
  if (!key) return { status: "disabled", list: [] };
  const r = await fetchJson<HibpBreach[]>(
    `https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`,
    { headers: { "hibp-api-key": key }, timeoutMs: 10000 },
  );
  if (r.status === 404) return { status: "clean", list: [] };
  if (r.status !== 200 || !Array.isArray(r.data)) return { status: "error", list: [] };
  return {
    status: "ok",
    list: r.data.map((b) => ({
      name: b.Name,
      domain: b.Domain,
      date: b.BreachDate,
      records: b.PwnCount,
      data: b.DataClasses,
      verified: b.IsVerified,
      description: b.Description.replace(/<[^>]+>/g, "").slice(0, 400),
      source: "HIBP" as const,
    })),
  };
}

async function gravatarInfo(email: string, md5: string, sha: string): Promise<EmailReport["gravatar"]> {
  const avatarUrl = `https://gravatar.com/avatar/${sha}?s=160&d=404`;
  const [head, profile] = await Promise.all([
    fetch(avatarUrl, { method: "HEAD", headers: { "User-Agent": BOT_UA }, signal: AbortSignal.timeout(6000), cache: "no-store" }).then((r) => r.status === 200).catch(() => false),
    gravatar(sha).catch(() => null),
  ]);
  void email;
  void md5;
  return { hasAvatar: head, avatarUrl: avatarUrl.replace("&d=404", ""), profile };
}

export async function emailReport(input: string): Promise<EmailReport> {
  const raw = input.trim();
  const syn = checkSyntax(raw);
  const normalized = syn.local && syn.domain ? `${syn.local}@${syn.domain}` : raw.toLowerCase();
  const lower = normalized.toLowerCase();
  const md5 = createHash("md5").update(lower).digest("hex");
  const sha256 = createHash("sha256").update(lower).digest("hex");
  const baseLocal = syn.local.split("+")[0]!.toLowerCase();

  const empty: EmailReport["breaches"] = { xon: { status: "error", list: [], pastes: 0 }, hibp: { status: "disabled", list: [] }, total: 0, exposedData: [] };

  if (!syn.ok) {
    return {
      input: raw, normalized, valid: false, syntaxIssues: syn.issues, local: syn.local, domain: syn.domain,
      flags: { disposable: false, freeProvider: false, roleAccount: false, plusAddressing: false },
      dns: { mx: [], spf: null, dmarc: null, dmarcPolicy: null, acceptsMail: false },
      rdap: null, gravatar: { hasAvatar: false, avatarUrl: "", profile: null }, breaches: empty,
      hashes: { md5, sha256 }, generatedAt: new Date().toISOString(),
    };
  }

  const [dnsR, rdapR, grav, xon, hb] = await Promise.all([
    dnsInfo(syn.domain),
    rdap(syn.domain),
    gravatarInfo(lower, md5, sha256),
    xposedOrNot(lower),
    hibp(lower),
  ]);

  // merge breach lists (dedupe by lowercase name)
  const seen = new Set<string>();
  const merged = [...hb.list, ...xon.list].filter((b) => {
    const k = b.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const counts = new Map<string, number>();
  for (const b of merged) for (const d of b.data) counts.set(d, (counts.get(d) || 0) + 1);

  return {
    input: raw,
    normalized,
    valid: true,
    syntaxIssues: [],
    local: syn.local,
    domain: syn.domain,
    flags: {
      disposable: DISPOSABLE.has(syn.domain) || DISPOSABLE.has(registrable(syn.domain)),
      freeProvider: FREE_PROVIDERS.has(syn.domain),
      roleAccount: ROLE_LOCALS.has(baseLocal),
      plusAddressing: syn.local.includes("+"),
    },
    dns: dnsR,
    rdap: rdapR,
    gravatar: grav,
    breaches: {
      xon,
      hibp: hb,
      total: merged.length,
      exposedData: [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 16),
    },
    hashes: { md5, sha256 },
    generatedAt: new Date().toISOString(),
  };
}
