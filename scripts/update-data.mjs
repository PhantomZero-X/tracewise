// Refresh vendored datasets: WhatsMyName (CC BY-SA 4.0) and disposable-email-domains (CC0).
import { writeFile } from "node:fs/promises";

const WMN = "https://raw.githubusercontent.com/WebBreacher/WhatsMyName/main/wmn-data.json";
const DISP = "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf";

const wmn = await (await fetch(WMN)).json();
if (!Array.isArray(wmn.sites) || wmn.sites.length < 100) throw new Error("unexpected WMN format");
await writeFile(new URL("../data/wmn-data.json", import.meta.url), JSON.stringify(wmn, null, 2));

const txt = await (await fetch(DISP)).text();
const list = [...new Set(txt.split("\n").map((l) => l.trim().toLowerCase()).filter((l) => l && !l.startsWith("#")))].sort();
await writeFile(new URL("../data/disposable.json", import.meta.url), JSON.stringify(list));
console.log(`WMN sites: ${wmn.sites.length}, disposable domains: ${list.length}`);
