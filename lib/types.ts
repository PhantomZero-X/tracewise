// Shared types used by both server and client code.

export type SiteStatus = "found" | "missing" | "unknown" | "error";

export type SiteResult = {
  name: string;
  cat: string;
  url: string; // human-friendly profile URL
  status: SiteStatus;
  http: number;
  ms: number;
  note?: string;
};

export type ScanMeta = { total: number; username: string; categories: string[] };

export type EnrichCard = {
  source: string;
  url: string;
  title: string;
  avatar?: string;
  fields: { label: string; value: string; href?: string }[];
};

export const SENSITIVE_CATS = ["xx NSFW xx", "dating"];

export const CAT_LABEL: Record<string, string> = {
  "xx NSFW xx": "adult",
};

export function catLabel(c: string) {
  return CAT_LABEL[c] ?? c;
}

export function validUsername(u: string) {
  return /^[A-Za-z0-9._-]{1,64}$/.test(u);
}

export function detectKind(q: string): "email" | "phone" | "username" | null {
  const s = q.trim();
  if (!s) return null;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "email";
  if (/^\+?[\d\s().-]{6,20}$/.test(s) && (s.match(/\d/g) || []).length >= 6) return "phone";
  if (validUsername(s.replace(/^@/, ""))) return "username";
  return null;
}
