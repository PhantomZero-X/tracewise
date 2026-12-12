// Static SEO content for the public tool pages and guides.

export type ToolKey = "username" | "email" | "phone";

export const TOOLS: Record<
  ToolKey,
  {
    path: string;
    title: string;
    h1: string;
    description: string;
    intro: string;
    how: { t: string; d: string }[];
    sections: { h: string; p: string[] }[];
    faq: { q: string; a: string }[];
  }
> = {
  username: {
    path: "/username-search",
    title: "Username Search: Check 600+ Sites for an Account",
    h1: "Username search across 600+ sites",
    description:
      "Free username checker. See where a username is registered across 600+ social, coding, gaming and creator sites, live, using the open WhatsMyName dataset. No signup, nothing stored.",
    intro:
      "Type a handle and watch results stream in live as we check it against hundreds of websites. It is the fastest way to audit your own digital footprint, find impersonation accounts, or check a brand name before you claim it.",
    how: [
      { t: "Live fan-out", d: "Our server checks each site's public profile URL in parallel and streams every result to your browser as it lands." },
      { t: "Community detection rules", d: "Each site has a tested rule from WhatsMyName: the HTTP status and page text that mean 'exists' or 'missing'." },
      { t: "API enrichment", d: "Where a site has an official public API (GitHub, Gravatar, Keybase), we pull the profile details directly." },
    ],
    sections: [
      {
        h: "What a username search can and cannot tell you",
        p: [
          "A hit means a profile page exists for that exact handle. It does not prove the same person owns every account: popular handles are taken by many unrelated people. Always open the profile and compare details before drawing conclusions.",
          "Results marked 'unclear' usually mean the site returned something unexpected, such as a bot-protection page. Results marked 'error' timed out or were blocked. Neither means the account exists.",
        ],
      },
      {
        h: "Good reasons to run one",
        p: [
          "Audit your own footprint and close old accounts you forgot about. Check whether someone is impersonating you or your company. Pick a handle that is free everywhere before launching a project. Verify that a profile sending you a business request is consistent across platforms.",
        ],
      },
    ],
    faq: [
      { q: "Is this username search free?", a: "Yes. There is no signup and no paywall. Fair-use rate limits apply per network so the service stays fast for everyone." },
      { q: "Do you store the usernames I search?", a: "No. Lookups run in memory and the results exist only in your browser. We do not log queries or keep search history, and results pages are excluded from search engines." },
      { q: "Why are adult and dating sites excluded by default?", a: "Those categories are sensitive, so they are opt-in. Tick the checkbox under the search box if you have a legitimate reason to include them." },
      { q: "Why does a site show an error?", a: "Some sites block automated requests from cloud servers or rate-limit them. An error means we could not check, not that the account exists." },
    ],
  },
  email: {
    path: "/email-lookup",
    title: "Email Lookup: Breach Check, DNS & Gravatar",
    h1: "Email lookup and breach check",
    description:
      "Check if an email address appeared in known data breaches, validate its syntax and mail server (MX, SPF, DMARC), detect disposable domains, and find a public Gravatar profile. Free and private.",
    intro:
      "Enter an email address to see whether it shows up in public breach databases, whether its domain can actually receive mail, and whether it uses a throwaway provider. Ideal for checking your own exposure or vetting a suspicious sender.",
    how: [
      { t: "Breach exposure", d: "Queried live against the free XposedOrNot breach index (and Have I Been Pwned when the site operator enables it)." },
      { t: "Mail infrastructure", d: "MX, SPF and DMARC records are resolved straight from DNS, plus domain registration dates from RDAP." },
      { t: "Public profile", d: "We check Gravatar for a public avatar or profile tied to the address hash." },
    ],
    sections: [
      {
        h: "What we deliberately do not do",
        p: [
          "Some tools 'detect' accounts by abusing sign-up or password-reset forms on other websites. We do not. It is unreliable, it can trigger security emails to the address owner, and it violates those sites' terms.",
          "We never show registrant contact data from domain records, and we never resolve an email to a home address or family members.",
        ],
      },
      {
        h: "Reading the breach results",
        p: [
          "Each breach lists the date, number of records and the types of data exposed, such as passwords or phone numbers. If passwords were exposed and you reused that password anywhere, change it now and enable two-factor authentication.",
        ],
      },
    ],
    faq: [
      { q: "How do I check if my email was in a data breach?", a: "Enter it above. We query public breach indexes and list every breach the address appears in, with what data leaked and when." },
      { q: "Does checking an email notify the owner?", a: "No. We only query public breach indexes, DNS and Gravatar. We never touch the target's accounts or send them anything." },
      { q: "What is a disposable email?", a: "A throwaway inbox from services like temporary mail sites. We match the domain against a public list of 11,000+ disposable providers." },
      { q: "What do SPF and DMARC mean?", a: "They are DNS records that tell receiving servers which senders are allowed to use the domain. Missing records make a domain easier to spoof in phishing." },
    ],
  },
  phone: {
    path: "/phone-lookup",
    title: "Phone Number Lookup: Validate, Format & Identify Country",
    h1: "Phone number lookup and validator",
    description:
      "Parse any phone number: check if it is valid, see the country, line type (mobile, landline, VoIP, toll-free) and every standard format, plus ready-made search pivots. Free, private, no people-search.",
    intro:
      "Paste any number in any format. We parse it with Google's libphonenumber metadata to tell you whether it is valid, which country it belongs to, what kind of line it is, and how to write it in E.164, international and national formats.",
    how: [
      { t: "Offline parsing", d: "The number is analysed on our server using libphonenumber metadata. No third-party lookup service sees it." },
      { t: "Type detection", d: "Mobile, fixed line, toll free, premium rate, VoIP and more, based on official numbering plans." },
      { t: "Manual pivots", d: "One-click search-engine queries using every format of the number, so you can investigate it yourself." },
    ],
    sections: [
      {
        h: "No people-search, by design",
        p: [
          "We do not resolve phone numbers to names, addresses or relatives, and we do not scrape people-search or caller-ID sites. That data is frequently wrong and easily abused. The manual pivots simply open a normal search in your browser.",
        ],
      },
      {
        h: "Spotting scam numbers",
        p: [
          "Premium-rate or unexpected international numbers are common in scams. If a 'local' caller's number parses to another country, or a VoIP range, treat it with extra caution and search the number before calling back.",
        ],
      },
    ],
    faq: [
      { q: "Can you tell me who owns a phone number?", a: "No. We intentionally do not look up owners, addresses or relatives. We tell you about the number itself: validity, country, line type and formats." },
      { q: "Can you show the carrier?", a: "Not reliably. Number portability means the original carrier range is often wrong, so we leave it out rather than guess." },
      { q: "What is E.164?", a: "The international standard format: a plus sign, country code and subscriber number with no spaces, e.g. +14155552671." },
      { q: "Do I need to include the country code?", a: "It is best to. Otherwise pick a default country from the dropdown so we know how to interpret the number." },
    ],
  },
};

export type Guide = { slug: string; title: string; description: string; updated: string; body: { h?: string; p?: string; list?: string[] }[] };

export const GUIDES: Guide[] = [
  {
    slug: "check-if-email-was-breached",
    title: "How to check if your email was in a data breach (and what to do next)",
    description: "A practical, five-minute routine for checking breach exposure and locking down your accounts afterwards.",
    updated: "2026-12-12",
    body: [
      { p: "Data breaches are now routine. The question is not whether your email has leaked somewhere, but which leaks matter and what you should change." },
      { h: "1. Run a breach check", p: "Use the email lookup tool to query public breach indexes. Each result shows when the breach happened and what kind of data leaked." },
      { h: "2. Triage by data type", list: ["Passwords (plain text or easy-to-crack hashes): highest priority.", "Phone numbers and addresses: expect targeted phishing and SIM-swap attempts.", "Email only: low risk on its own, but expect more spam and phishing."] },
      { h: "3. Fix the important accounts first", list: ["Change the password on the breached service and anywhere you reused it.", "Use a password manager to generate unique passwords.", "Turn on two-factor authentication, preferably an authenticator app or passkey rather than SMS."] },
      { h: "4. Watch for follow-up phishing", p: "Attackers use breach data to make emails look legitimate. Be suspicious of messages that mention a service you use and ask you to log in through a link." },
      { h: "5. Repeat every few months", p: "New breaches are added constantly. A quick re-check every quarter is enough for most people." },
    ],
  },
  {
    slug: "audit-your-digital-footprint",
    title: "Audit your digital footprint with a username search",
    description: "Find forgotten accounts, spot impersonators and shrink your attack surface in under 15 minutes.",
    updated: "2026-12-12",
    body: [
      { p: "Every old account is a potential leak. A username search shows you where your handles are registered so you can decide what to keep." },
      { h: "Step 1: list your handles", p: "Write down every username you have used: current handles, old gaming tags, and the local part of your email addresses." },
      { h: "Step 2: scan each one", p: "Run each handle through the username search. Use the Found tab and the category filter to focus on what matters." },
      { h: "Step 3: verify before acting", p: "Open each hit. If it is yours, decide whether to keep it, lock it down or delete it. If it is not yours but uses your name or photo, report it to the platform as impersonation." },
      { h: "Step 4: reduce cross-linking", list: ["Remove personal details from bios you no longer maintain.", "Avoid linking all your profiles to each other unless you want them connected.", "Consider separate handles for professional and personal use."] },
    ],
  },
  {
    slug: "osint-ethics-and-the-law",
    title: "OSINT ethics and the law: a short guide (including Indonesia's UU PDP)",
    description: "What responsible open-source intelligence looks like, and the legal lines you must not cross.",
    updated: "2026-12-12",
    body: [
      { p: "Open-source intelligence uses publicly available information. 'Public' does not mean 'anything goes'. Combining scattered facts about a person can create a profile that enables real harm." },
      { h: "Principles we follow", list: ["Purpose first: have a legitimate reason such as self-audit, fraud prevention or security research.", "Minimise: collect only what you need and do not keep it longer than necessary.", "No targeting of private individuals for harassment, stalking or doxxing.", "Never use findings to discriminate or intimidate."] },
      { h: "Indonesia: UU PDP (Law No. 27 of 2022)", p: "Indonesia's Personal Data Protection Law regulates the processing of personal data, including data gathered from public sources, and provides administrative and criminal sanctions for unlawful collection or disclosure. If you process personal data about people in Indonesia, make sure you have a lawful basis and respect data-subject rights. This guide is not legal advice; consult a qualified lawyer for your situation." },
      { h: "Elsewhere", p: "The EU's GDPR, the UK GDPR, California's CCPA/CPRA and many other laws impose similar duties. Platform terms of service also restrict automated collection." },
      { h: "When to stop", p: "If your research starts to reveal someone's home, routine, family or location, stop. That is the line between research and surveillance." },
    ],
  },
];
