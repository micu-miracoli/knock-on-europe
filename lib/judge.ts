/**
 * A fixed rubric, not AI and not a forecast. Weights are the share of venture capitalists who named each factor the
 * most important one when choosing investments: Gompers, Gornall, Kaplan and Strebulaev (2020), Table 7.
 */
export type Key = "team" | "product" | "market" | "model" | "fit";
export type Answers = Partial<Record<Key, { level: number; text: string }>>;

export const QUESTIONS: { key: Key; ask: string; hint: string; levels: string[]; fix: string }[] = [
  { key: "team", ask: "Who is it, and why you?", hint: "I spent six years running night shifts in the warehouses we now sell to.", levels: ["We like the idea", "We have the skills to build it", "We have worked in this field", "We have worked in it and built something together before"], fix: "Say what you know about this problem that an outsider would not. If the honest answer is not much, add someone who has lived it." },
  { key: "product", ask: "What have you got there?", hint: "A sensor and an app that tell a baker which oven will fail this week.", levels: ["An idea", "A prototype", "People using it", "People paying for it, and staying"], fix: "Get one step further before you knock: a prototype someone has touched, or one person who uses it without being asked." },
  { key: "market", ask: "Who else wants one?", hint: "There are 41,000 bakeries in our first three countries. We have spoken to 60.", levels: ["Everyone, probably", "I know which kind of customer", "I have counted them", "I have counted them, and spoken to at least 20"], fix: "Name one kind of customer, count them from the bottom up, and talk to 20 of them." },
  { key: "model", ask: "And how does it make money?", hint: "€90 a month per oven. A bakery with four ovens pays it back in one avoided repair.", levels: ["Not decided", "I have a price in mind", "Someone has agreed to the price", "Each sale earns more than it costs"], fix: "Put a price in front of a real customer. A yes or a no both beat a spreadsheet." },
  { key: "fit", ask: "Why did you knock on my door?", hint: "You backed two companies that sell to small food businesses.", levels: ["You have money", "You invest at my stage", "You invest in my field and country", "I know a company you backed, and why"], fix: "Pick ten doors that fit, and write one true sentence about each." },
];
const WEIGHTS: Record<"all" | "software" | "health", Record<Key, number>> = {
  all: { team: 53, product: 12, market: 7, model: 7, fit: 13 },
  software: { team: 50, product: 12, market: 13, model: 10, fit: 9 },
  health: { team: 32, product: 34, market: 6, model: 6, fit: 9 },
};
export const panelFor = (sector: string) => (sector === "health" ? "health" : sector === "soft" || sector === "fin" ? "software" : "all");
export const weightsFor = (sector: string) => {
  const w = WEIGHTS[panelFor(sector)], sum = Object.values(w).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v / sum])) as Record<Key, number>;
};
const FOG = /\b(revolutioni[sz]\w*|disrupt\w*|synerg\w*|next[- ]gen\w*|game[- ]chang\w*|cutting[- ]edge|world[- ]class|seamless\w*|leverag\w*|paradigm|holistic|best[- ]in[- ]class|innovative|unique|ai[- ]powered|uber (for|of)|one[- ]stop)\b/gi;

export function readLine(text: string, key: Key) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const fog = [...new Set((text.match(FOG) ?? []).map((w) => w.toLowerCase()))];
  const checks = [
    { ok: words.length >= 6 && words.length <= 32, say: words.length < 6 ? "Say it in one full sentence" : words.length > 32 ? `${words.length} words. Cut it to 32 or fewer` : "Short enough to say on a doorstep" },
    { ok: words.length > 0 && !fog.length, say: fog.length ? `Swap out “${fog[0]}” for what it does` : "Plain words" },
  ];
  if (key !== "fit" && key !== "product") checks.push({ ok: /\d|\b(two|three|four|five|six|seven|eight|nine|ten|dozen|hundred|thousand)\b/i.test(text), say: "Has a number in it" });
  return checks;
}
export function judge(a: Answers, sector: string) {
  const w = weightsFor(sector);
  const parts = QUESTIONS.map((q) => {
    const x = a[q.key];
    const checks = readLine(x?.text ?? "", q.key);
    const clear = x?.text.trim() ? checks.filter((c) => c.ok).length / checks.length : 0;
    const got = x && x.level >= 0 ? (x.level / 3) * 0.75 + clear * 0.25 : 0;
    return { q, got, weight: w[q.key], lost: (1 - got) * w[q.key], checks };
  });
  const score = Math.round(parts.reduce((s, p) => s + p.got * p.weight, 0) * 100);
  const done = QUESTIONS.every((q) => (a[q.key]?.level ?? -1) >= 0);
  const verdict = score >= 80 ? "Come in, sit down." : score >= 60 ? "Go on, I’m listening." : score >= 35 ? "I’ll talk, but the chain stays on." : "Not today.";
  return { score, done, parts, verdict, weakest: [...parts].sort((x, y) => y.lost - x.lost)[0], strongest: [...parts].sort((x, y) => y.got * y.weight - x.got * x.weight)[0] };
}
/** An opening note built only from the founder's own sentences. */
export function letter(a: Answers, to: string, stage: string) {
  const t = (k: Key) => a[k]?.text.trim() ?? "";
  return [`Hello ${to} team,`, t("product") || "[What you make, in one sentence]", t("team") || "[Why you]", [t("market"), t("model")].filter(Boolean).join(" ") || "[Who wants it, and what they pay]", `We are raising our ${stage || "[stage]"} round. [One true sentence about why you are writing to ${to}.]`, "The deck is attached. Would you be open to a 20-minute call?", "[Your name and phone number]"].join("\n\n");
}
