import raw from "./investors.json";

export type DoorKind = "form" | "mail" | "bell" | "knocker" | "chain";
export type Stage = "i" | "p" | "s" | "a";
export type Investor = {
  id: string; name: string; city: string; cc: string; p: number[]; type: "vc" | "angel" | "accelerator" | "public"; door: DoorKind;
  url: string; source: string; email: string; stages: Stage[] | null; geo: string[] | null; sectors: string[] | null;
  cheque: string; min: number | null; max: number | null; quote: string;
};
export const INVESTORS = raw as Investor[];
export const READ_ON = "29 December 2026";

/** How each door looks and what it means. The door is the first fact about every investor. */
export const DOORS: Record<DoorKind, { name: string; short: string; means: string; how: string; color: string }> = {
  form: { name: "Open door", short: "Pitch form", color: "#0b7a53", means: "They publish a form for founders who want to pitch.", how: "Fill in the form yourself, today. Attach the deck and put your clearest number in the first line. You do not need an introduction." },
  mail: { name: "Letterbox", short: "Shared inbox", color: "#c5301a", means: "They publish a shared email address.", how: "Send one short email: what you make, who already uses it, how much you are raising. Attach the deck and leave the teasing out." },
  bell: { name: "Doorbell", short: "Application", color: "#2447c9", means: "A programme, network or public body with its own application.", how: "Read who can apply before you start, check the next deadline, and answer the questions they asked. These take longer and have fixed steps." },
  knocker: { name: "Knocker", short: "Contact page only", color: "#7b2d6b", means: "A contact page or an address, and no stated route for pitches.", how: "Look for the partner who covers your field and write to them through a public channel. A founder they already backed is the best person to ask about them." },
  chain: { name: "On the chain", short: "Introduction first", color: "#0f3d33", means: "They say they prefer or need an introduction.", how: "Find someone they already trust: a founder in their portfolio, or a co-investor. Ask for the introduction and send two lines that are easy to forward." },
};
export const TYPES = { vc: "Venture fund", angel: "Angel network", accelerator: "Accelerator", public: "Public money" } as const;
export const STAGES: Record<Stage, string> = { i: "first", p: "pre-seed", s: "seed", a: "Series A" };
export const SECTORS: Record<string, string> = { soft: "software", deep: "deep tech", climate: "climate tech", health: "health", fin: "fintech", cons: "a consumer product", impact: "social impact" };
export const COUNTRIES: Record<string, string> = { AT: "Austria", BE: "Belgium", BG: "Bulgaria", HR: "Croatia", CY: "Cyprus", CZ: "Czechia", DK: "Denmark", EE: "Estonia", FI: "Finland", FR: "France", DE: "Germany", GR: "Greece", HU: "Hungary", IS: "Iceland", IE: "Ireland", IT: "Italy", LV: "Latvia", LT: "Lithuania", LU: "Luxembourg", MT: "Malta", NL: "the Netherlands", NO: "Norway", PL: "Poland", PT: "Portugal", RO: "Romania", RS: "Serbia", SK: "Slovakia", SI: "Slovenia", ES: "Spain", SE: "Sweden", CH: "Switzerland", UA: "Ukraine", GB: "the UK" };
const REGIONS: Record<string, string[]> = { NORD: ["DK", "FI", "IS", "NO", "SE"], BALT: ["EE", "LV", "LT"], CEE: ["PL", "CZ", "SK", "HU", "RO", "BG", "SI", "HR", "RS", "EE", "LV", "LT", "UA"], SEE: ["RO", "BG", "GR", "RS", "HR", "SI", "CY"] };
const REGION_NAMES: Record<string, string> = { EU: "Europe", NORD: "the Nordics", BALT: "the Baltics", CEE: "Central and Eastern Europe", SEE: "South-East Europe" };
export const place = (code: string) => REGION_NAMES[code] ?? COUNTRIES[code] ?? code;

export type Brief = { sector: string; country: string; stage: Stage | "" };
export type Match = { ok: boolean; score: number; yes: string[]; ask: string[] };

/** Rules out only what a firm states. Silence becomes a question to ask, never a no. */
export function match(v: Investor, b: Brief): Match {
  const yes: string[] = [], ask: string[] = [];
  let ok = true, score = v.door === "form" ? 1.5 : v.door === "mail" ? 1 : v.door === "bell" ? 0.8 : 0;
  if (b.country) {
    if (!v.geo) { ask.push("Which countries they invest in"); if (v.cc === b.country) score += 2; }
    else if (v.geo.some((g) => g === b.country || REGIONS[g]?.includes(b.country))) { yes.push(`Invests in ${v.geo.map(place).join(" and ")}`); score += v.geo.includes(b.country) ? 5 : 4; }
    else if (v.geo.includes("EU")) { yes.push("Invests across Europe"); score += v.cc === b.country ? 4 : 2; }
    else ok = false;
  }
  if (b.sector) {
    if (!v.sectors) ask.push("Whether your field is one of theirs");
    else if (v.sectors.includes("any")) { yes.push("Open to any field"); score += 1; }
    else if (v.sectors.includes(b.sector)) { yes.push(`Backs ${SECTORS[b.sector]}`); score += 3 / Math.sqrt(v.sectors.length) + 1; }
    else ok = false;
  }
  if (b.stage) {
    if (!v.stages) ask.push("Whether they invest at your stage");
    else if (v.stages.includes(b.stage)) { yes.push(b.stage === "i" ? "Backs founders at the idea stage" : `Invests at ${STAGES[b.stage]}`); score += 2; }
    else ok = false;
  }
  return { ok, score: score - ask.length * 0.6, yes, ask };
}
export function search(b: Brief) {
  // With an empty sentence there is no best fit, so the street opens on a fixed mix of doors.
  const blank = !b.sector && !b.country && !b.stage, mix = (v: Investor) => [...v.id].reduce((h, c) => (h * 33 + c.charCodeAt(0)) % 9973, 7);
  return INVESTORS.map((v, i) => ({ v, i, m: match(v, b) })).filter((r) => r.m.ok).sort((x, y) => (blank ? 0 : y.m.score - x.m.score) || mix(x.v) - mix(y.v));
}
/** Floors on the house: the largest first cheque the firm publishes. */
export const floors = (v: Investor) => { const m = v.max ?? v.min; return m === null ? 2 : m <= 250 ? 2 : m <= 1500 ? 3 : m <= 5000 ? 4 : 5; };

/** Dealroom, Europe deep dive: venture capital by metro, 12 months to the end of Q3 2026, $bn. */
export const MONEY: [string, number][] = [["London", 23.6], ["Paris", 10.4], ["Munich", 6], ["Stockholm", 5.2], ["Berlin", 2.9], ["Amsterdam", 2.2], ["Cambridge", 2.1], ["Helsinki", 2], ["Copenhagen", 1.6], ["Barcelona", 1.4]];
