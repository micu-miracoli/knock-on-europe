import { useSyncExternalStore } from "react";
import type { Answers } from "./judge";
import { INVESTORS, type Brief } from "./data";

export type Status = "list" | "knocked" | "opened" | "no";
export type Visit = { s: Status; at: number; knocks: number };
export type State = { brief: Brief; visits: Record<string, Visit>; answers: Answers; readSource: string[] };
const EMPTY: State = { brief: { sector: "", country: "", stage: "" }, visits: {}, answers: {}, readSource: [] };
const KEY = "knock-on-europe";
export const WEEK = 7 * 864e5;
let state = EMPTY, loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { state = EMPTY; }
}
export function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: keep going in memory */ }
  subs.forEach((f) => f());
}
export const get = () => state;
export function useStore() {
  return useSyncExternalStore((f) => { load(); subs.add(f); queueMicrotask(f); return () => subs.delete(f); }, () => state, () => EMPTY);
}
export function visit(id: string, s: Status | null, now = Date.now()) {
  const visits = { ...state.visits };
  if (s === null) delete visits[id];
  else { const was = visits[id]; visits[id] = { s, at: now, knocks: (was?.knocks ?? 0) + (s === "knocked" ? 1 : 0) }; }
  set({ visits });
}
/** Keys reward what raises money: fit, reaching further, knocking twice, taking a no. Never volume. */
export function keys(s: State, score: number) {
  const v = Object.entries(s.visits), knocked = v.filter(([, x]) => x.knocks > 0);
  const of = (id: string) => INVESTORS.find((i) => i.id === id);
  return [
    { id: "ten", name: "Short list", how: "Put five doors on your list before you knock", got: v.length >= 5 },
    { id: "read", name: "Homework", how: "Open three firms’ own pages", got: s.readSource.length >= 3 },
    { id: "pitch", name: "House key", how: "Get the practice door past 60", got: score >= 60 },
    { id: "first", name: "First knock", how: "Knock on one real door", got: knocked.length >= 1 },
    { id: "ways", name: "Three ways in", how: "Use three kinds of door", got: new Set(knocked.map(([id]) => of(id)?.door)).size >= 3 },
    { id: "border", name: "Border crosser", how: "Knock in a country that isn’t yours", got: !!s.brief.country && knocked.some(([id]) => of(id)?.cc !== s.brief.country) },
    { id: "twice", name: "Second knock", how: "Follow up once, a week later", got: v.some(([, x]) => x.knocks >= 2) },
    { id: "no", name: "A clean no", how: "Get a no and write it down", got: v.some(([, x]) => x.s === "no") },
    { id: "open", name: "Somebody’s home", how: "Get a meeting", got: v.some(([, x]) => x.s === "opened") },
  ];
}
