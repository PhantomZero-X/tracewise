export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "Tracewise";
export const SITE_TAGLINE = "Ethical OSINT lookups for usernames, emails and phone numbers";
export const SITE_DESCRIPTION =
  "Free, privacy-first OSINT toolkit. Check where a username is registered across 600+ sites, see if an email appeared in data breaches, and parse any phone number. Public data only, nothing stored.";

export function siteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export const NAV = [
  { href: "/username-search", label: "Username" },
  { href: "/email-lookup", label: "Email" },
  { href: "/phone-lookup", label: "Phone" },
  { href: "/guides", label: "Guides" },
  { href: "/legal", label: "Acceptable use" },
];

export const turnstileEnabled = () =>
  Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY);
