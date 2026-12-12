# Tracewise (working title)

Ethical OSINT lookups for **usernames, emails and phone numbers**. Public data only, nothing stored.
Next.js 16 App Router + TypeScript, real SSR on the Node runtime, plain CSS, two runtime deps (`next`/`react` + `libphonenumber-js`).

Rename: set `NEXT_PUBLIC_SITE_NAME` (and change `name` in package.json if you like).

## Features

| Area | What it does |
| --- | --- |
| Username | ~630 sites from the [WhatsMyName](https://github.com/WebBreacher/WhatsMyName) dataset (CC BY-SA 4.0, vendored in `data/wmn-data.json`). Honors `e_code/e_string/m_code/m_string`, `post_body`, `headers`, `strip_bad_char`, skips `valid:false` and `archived`. Adult + dating categories are opt-in. Server fan-out (concurrency 20, 8 s per-site timeout, 240 s budget) streamed over **SSE** (`/api/scan/username`). Live progress bar, Found/Not found/Unclear/Errors tabs, category chips, filter. SSR enrichment from GitHub, Gravatar, Keybase, Reddit public APIs (streamed via Suspense). |
| Email | Syntax checks, MX/SPF/DMARC (native DNS with DNS-over-HTTPS fallback), null-MX detection, disposable list (11k domains), free-provider / role-account flags, Gravatar (SHA-256), RDAP (registrar + dates only, never registrant contacts), XposedOrNot breach analytics, optional HIBP (`HIBP_API_KEY`). **No** signup/password-reset account probing. |
| Phone | libphonenumber-js (max metadata): valid/possible, E.164/international/national/RFC3966, country, line type. Manual pivot links (Google/Bing/DuckDuckGo dorks over all formats). No scraping, no people-search. |
| Results UI | Summary stat cards, radial SVG relation graph, JSON/CSV export (CSV formula-injection safe), print-to-PDF stylesheet, copy-link / copy-value buttons. |
| Guardrails | `/scan/*` + `/api/*`: `X-Robots-Tag: noindex`, `<meta robots noindex>`, `Cache-Control: private, no-store`, `Referrer-Policy: no-referrer`. No query logging/storage. Per-IP in-memory token bucket. Optional Cloudflare Turnstile (signed 30-min HttpOnly pass cookie). Acceptable-use notice on every tool + `/legal` (UU PDP, GDPR). |
| SEO | Static-prerendered landing, `/username-search`, `/email-lookup`, `/phone-lookup`, `/guides/*`, `/legal`, `/about`; per-page metadata + canonical; OG image via `next/og`; JSON-LD (WebApplication, FAQPage, BreadcrumbList, Article); `sitemap.xml`; `robots.txt` disallows `/scan` and `/api/`. |

## Run

```bash
cp .env.example .env.local   # edit NEXT_PUBLIC_SITE_URL etc.
npm ci
npm run build && npm start   # http://localhost:3000
```

Docker:

```bash
docker build -t tracewise --build-arg NEXT_PUBLIC_SITE_URL=https://your.domain .
docker run -p 3000:3000 --env-file .env.local tracewise
```

Refresh datasets: `npm run update-data`.

## API

- `GET /api/scan/username?u=<name>&sensitive=0|1` → `text/event-stream` (`meta`, `result`, `done`)
- `GET /api/lookup/email?e=<email>` → JSON
- `GET /api/lookup/phone?p=<number>&cc=<ISO2>` → JSON
- `POST /api/human {token}` → Turnstile verification (only when keys configured)

Costs per lookup (token bucket): username 5 (+1 for SSR enrichment), email 2, phone 1. Defaults: 30 tokens, 6/min refill.

## Hosting notes

- Needs a Node server (Vercel, Render, Fly, Railway, a VPS, Docker). **Not** GitHub Pages / static hosting.
- A full username scan takes ~45-60 s and holds one streaming function open; `maxDuration = 300` is set.
- Rate limiting is in-memory, so on serverless each instance has its own buckets. For strict limits across instances, swap `lib/guard.ts` for Redis/Upstash.
- Many sites block datacenter IPs; expect a share of "errors/unclear" that varies by host region.
- Hosting request logs can contain the page URL (which includes the query). Configure log retention.

## Credits

WhatsMyName © Micah Hoffman and contributors, CC BY-SA 4.0. Breach data by XposedOrNot. Disposable domains by disposable-email-domains (CC0). libphonenumber-js (MIT).
