"use client";
import { ArrowLeft, ArrowRight, DiceFive } from "@phosphor-icons/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COUNTRIES, DOORS, INVESTORS, MONEY, SECTORS, STAGES, search, type Brief, type DoorKind, type Stage } from "@/lib/data";
import type { Street } from "@/lib/scene";
import { set, useStore } from "@/lib/store";
import { DoorTag } from "./icons";
import House from "./House";
import MyDoors from "./MyDoors";
import Pitch from "./Pitch";

type Tab = "street" | "map" | "list";
const BY = new Map(INVESTORS.map((v) => [v.id, v]));
const cash = new Map(MONEY);

export default function App() {
  const s = useStore(), { brief } = s;
  const canvas = useRef<HTMLCanvasElement>(null), street = useRef<Street | null>(null), tags = useRef(new Map<string, HTMLElement>());
  const [tab, setTab] = useState<Tab>("street"), [sheet, setSheet] = useState<"pitch" | "doors" | null>(null), [id, setId] = useState<string | null>(null);
  const [shown, setShown] = useState<string[]>([]), [hover, setHover] = useState<string | null>(null), [flat, setFlat] = useState(false), [ready, setReady] = useState(false), [only, setOnly] = useState<DoorKind | "">("");
  const found = useMemo(() => search(brief), [brief]);
  const rows = useMemo(() => (only ? found.filter((r) => r.v.door === only) : found), [found, only]);
  const mode: Tab = flat ? "list" : tab;

  useEffect(() => {
    let gone = false;
    import("@/lib/scene").then(({ Street }) => {
      if (gone || !canvas.current) return;
      try {
        street.current = new Street(canvas.current, matchMedia("(prefers-reduced-motion: reduce)").matches, {
          pick: setId, hover: setHover,
          labels: (l) => {
            const ids = l.map((x) => x.id);
            setShown((was) => (was.length === ids.length && was.every((x, i) => x === ids[i]) ? was : ids));
            for (const x of l) { const el = tags.current.get(x.id); if (el) el.style.transform = `translate(${x.x.toFixed(1)}px,${x.y.toFixed(1)}px) translateX(-50%)`; }
          },
        });
        setReady(true);
      } catch { setFlat(true); }
    });
    return () => { gone = true; street.current?.dispose(); street.current = null; };
  }, []);
  useEffect(() => { street.current?.arrange(rows.map((r) => r.i), tab === "map" ? "map" : "street"); }, [rows, tab, ready]);
  useEffect(() => { street.current?.marks(s.visits); }, [s.visits, ready]);
  useEffect(() => { street.current?.select(id); }, [id, ready]);
  const close = useCallback(() => setId(null), []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setId(null); setSheet(null); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const change = (p: Partial<Brief>) => { setId(null); set({ brief: { ...brief, ...p } }); };
  const visited = Object.keys(s.visits).length, open = rows.filter((r) => r.v.door === "form" || r.v.door === "mail").length;
  const sel = id ? BY.get(id) : undefined;

  return (
    <main className={`app ${mode}`} data-busy={!!sel || undefined}>
      <header className="bar">
        <Link href="/" className="logo">Knock on Europe</Link>
        <nav aria-label="Main">
          <button className="link" onClick={() => setSheet("pitch")}>Practise your pitch</button>
          <button className="link" onClick={() => setSheet("doors")}>Your doors{visited ? ` (${visited})` : ""}</button>
          <Link className="link" href="/how/">How to knock</Link>
        </nav>
      </header>
      <section className="ask" aria-label="What are you building?">
        <h1>
          I’m building <Pick label="Field" value={brief.sector} any="anything" opts={SECTORS} on={(v) => change({ sector: v })} /> in{" "}
          <span className="keep"><Pick label="Country" value={brief.country} any="Europe" opts={COUNTRIES} on={(v) => change({ country: v })} />,</span> raising my{" "}
          <Pick label="Round" value={brief.stage} any="next" opts={STAGES} on={(v) => change({ stage: v as Stage | "" })} /> round.
        </h1>
        <p aria-live="polite" className="count"><b>{rows.length} doors</b> could open for you. {open} of them have a form or an inbox you can use today.</p>
      </section>
      <div className="stage" hidden={flat}>
        <canvas ref={canvas} aria-hidden />
        {!sel && tab !== "list" && <div className="tags">{shown.map((x) => {
          const v = BY.get(x), set = (el: HTMLElement | null) => { if (el) tags.current.set(x, el); else tags.current.delete(x); };
          if (v) return <button key={x} ref={set} className="plate" data-hover={hover === x || undefined} onFocus={() => street.current?.goTo(x)} onClick={() => setId(x)}><b>{v.name}</b><span>{v.city}</span><DoorTag kind={v.door} /></button>;
          const n = rows.filter((r) => r.v.city === x).length;
          return <span key={x} ref={set} className="town" data-big={n > 4 || undefined}><b>{x}</b>{cash.has(x) && <i>${cash.get(x)}bn</i>}</span>;
        })}</div>}
      </div>
      {mode === "list" && <div className="list"><table><thead><tr><th scope="col">Investor</th><th scope="col">Way in</th><th scope="col">Published cheque</th><th scope="col">Where</th></tr></thead><tbody>
        {rows.map(({ v }) => <tr key={v.id}><th scope="row"><button onClick={() => setId(v.id)}>{v.name}</button></th><td><DoorTag kind={v.door} /></td><td>{v.cheque || <span className="dim">Not published</span>}</td><td>{v.city}</td></tr>)}
      </tbody></table></div>}
      {!rows.length && <p className="none">No door on this street fits all of that. Loosen one part of the sentence.</p>}
      {!sel && <footer className="tools">
        <div className="seg" role="group" aria-label="View">{(["street", "map", "list"] as Tab[]).map((t) => <button key={t} aria-pressed={mode === t} disabled={flat && t !== "list"} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
        <div className="seg doors" role="group" aria-label="Kind of door">{(Object.keys(DOORS) as DoorKind[]).map((k) => <button key={k} aria-pressed={only === k} onClick={() => setOnly(only === k ? "" : k)}><DoorTag kind={k} /></button>)}</div>
        <div className="seg">
          {mode === "street" && <><button aria-label="Walk left" onClick={() => street.current?.walk(-4)}><ArrowLeft size={20} weight="bold" /></button><button aria-label="Walk right" onClick={() => street.current?.walk(4)}><ArrowRight size={20} weight="bold" /></button></>}
          <button aria-label="Any door" disabled={!rows.length} onClick={() => setId(rows[Math.floor(Math.random() * rows.length)].v.id)}><DiceFive size={20} weight="bold" aria-hidden /><span className="wide">Any door</span></button>
        </div>
      </footer>}
      {mode === "map" && !sel && <p className="note">Figures: venture capital raised by start-ups in that metro, 12 months to September 2026. <a href="https://dealroom.co/deep-dives/europe">Dealroom</a></p>}
      {sel && <House key={sel.id} v={sel} onClose={close} />}
      {sheet === "pitch" && <Pitch onClose={() => setSheet(null)} />}
      {sheet === "doors" && <MyDoors onClose={() => setSheet(null)} onOpen={(x) => { setSheet(null); setOnly(""); setId(x); }} />}
    </main>
  );
}
function Pick({ label, value, any, opts, on }: { label: string; value: string; any: string; opts: Record<string, string>; on: (v: string) => void }) {
  return <span className="pick"><span aria-hidden>{value ? opts[value] : any}</span><select aria-label={label} value={value} onChange={(e) => on(e.target.value)}><option value="">{any}</option>{Object.entries(opts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></span>;
}
