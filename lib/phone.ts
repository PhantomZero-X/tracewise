import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";

export type PhoneReport = {
  input: string;
  parsed: boolean;
  possible: boolean;
  valid: boolean;
  e164: string | null;
  international: string | null;
  national: string | null;
  rfc3966: string | null;
  country: string | null;
  countryName: string | null;
  callingCode: string | null;
  type: string | null;
  nationalNumber: string | null;
  error?: string;
  dorks: { engine: string; label: string; url: string }[];
  generatedAt: string;
};

const TYPE_LABEL: Record<string, string> = {
  MOBILE: "Mobile",
  FIXED_LINE: "Fixed line",
  FIXED_LINE_OR_MOBILE: "Fixed line or mobile",
  TOLL_FREE: "Toll free",
  PREMIUM_RATE: "Premium rate",
  SHARED_COST: "Shared cost",
  VOIP: "VoIP",
  PERSONAL_NUMBER: "Personal number",
  PAGER: "Pager",
  UAN: "Universal access number",
  VOICEMAIL: "Voicemail",
};

function regionName(cc: string | undefined) {
  if (!cc) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(cc) || cc;
  } catch {
    return cc;
  }
}

function buildDorks(formats: string[]) {
  const uniq = [...new Set(formats.filter(Boolean))];
  const q = uniq.map((f) => `"${f}"`).join(" OR ");
  const engines = [
    { engine: "Google", base: "https://www.google.com/search?q=" },
    { engine: "Bing", base: "https://www.bing.com/search?q=" },
    { engine: "DuckDuckGo", base: "https://duckduckgo.com/?q=" },
  ];
  const variants = [
    { label: "All formats", q },
    { label: "Pastes & leaks", q: `(${q}) (site:pastebin.com OR site:ghostbin.site OR site:rentry.co)` },
    { label: "Code repositories", q: `(${q}) (site:github.com OR site:gitlab.com)` },
    { label: "Business listings", q: `(${q}) (site:linkedin.com OR site:facebook.com OR site:instagram.com)` },
    { label: "Documents", q: `(${q}) (filetype:pdf OR filetype:xlsx OR filetype:docx)` },
  ];
  const out: PhoneReport["dorks"] = [];
  for (const v of variants) for (const e of engines) out.push({ engine: e.engine, label: v.label, url: e.base + encodeURIComponent(v.q) });
  return out;
}

export function phoneReport(input: string, defaultCountry?: string): PhoneReport {
  const raw = input.trim();
  const base: PhoneReport = {
    input: raw, parsed: false, possible: false, valid: false, e164: null, international: null, national: null,
    rfc3966: null, country: null, countryName: null, callingCode: null, type: null, nationalNumber: null,
    dorks: [], generatedAt: new Date().toISOString(),
  };
  const cc = defaultCountry && /^[A-Z]{2}$/.test(defaultCountry) ? (defaultCountry as CountryCode) : undefined;
  const p = parsePhoneNumberFromString(raw, cc ? { defaultCountry: cc } : undefined);
  if (!p) return { ...base, error: raw.startsWith("+") ? "Could not parse this number." : "Add the country code (e.g. +62…) or pick a default country." };
  const type = p.getType();
  const country = p.country ?? null;
  const national = p.formatNational();
  const digitsNat = national.replace(/\D/g, "");
  const e164 = p.number;
  return {
    ...base,
    parsed: true,
    possible: p.isPossible(),
    valid: p.isValid(),
    e164,
    international: p.formatInternational(),
    national,
    rfc3966: p.getURI(),
    country,
    countryName: regionName(country ?? undefined),
    callingCode: `+${p.countryCallingCode}`,
    type: type ? TYPE_LABEL[type] || type : null,
    nationalNumber: p.nationalNumber,
    dorks: buildDorks([e164, p.formatInternational(), national, digitsNat, e164.slice(1)]),
  };
}
