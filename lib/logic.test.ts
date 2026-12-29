import { describe, expect, it } from "vitest";
import { INVESTORS, match, search } from "./data";
import { judge, readLine, weightsFor, type Answers } from "./judge";

const by = (n: string) => INVESTORS.find((v) => v.name === n)!;
describe("data", () => {
  it("has unique ids, a way in and a source for every investor", () => {
    expect(new Set(INVESTORS.map((v) => v.id)).size).toBe(INVESTORS.length);
    for (const v of INVESTORS) { expect(v.url).toMatch(/^https:/); expect(v.source).toMatch(/^https:/); if (v.min && v.max) expect(v.min).toBeLessThanOrEqual(v.max); }
  });
});
describe("match", () => {
  it("rules out only what a firm states", () => {
    expect(match(by("SFC Capital"), { sector: "", country: "IT", stage: "" }).ok).toBe(false);
    expect(match(by("byFounders"), { sector: "", country: "SE", stage: "p" }).ok).toBe(true);
    const silent = match(by("Shilling"), { sector: "health", country: "IT", stage: "p" });
    expect(silent.ok).toBe(true); expect(silent.ask.length).toBe(2);
  });
  it("finds doors for every country", () => { for (const c of ["IT", "UA", "IS", "MT", "SK"]) expect(search({ sector: "soft", country: c, stage: "p" }).length).toBeGreaterThan(10); });
});
describe("judge", () => {
  const all = (level: number, text: string): Answers => ({ team: { level, text }, product: { level, text }, market: { level, text }, model: { level, text }, fit: { level, text } });
  it("runs from 0 to 100", () => { expect(judge({}, "").score).toBe(0); expect(judge(all(3, "We sold 40 of these to bakeries in Turin"), "").score).toBe(100); });
  it("weighs product over team for health only", () => { expect(weightsFor("health").product).toBeGreaterThan(weightsFor("health").team); expect(weightsFor("soft").team).toBeGreaterThan(weightsFor("soft").product); });
  it("names foggy words", () => { expect(readLine("We leverage a revolutionary platform for 10 people", "team")[1].ok).toBe(false); });
});
