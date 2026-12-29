"use client";
import { Check, X } from "@phosphor-icons/react";
import { useState } from "react";
import { QUESTIONS, judge, panelFor, type Key } from "@/lib/judge";
import { set, useStore } from "@/lib/store";
import Sheet from "./Sheet";

export default function Pitch({ onClose }: { onClose: () => void }) {
  const s = useStore(), a = s.answers, j = judge(a, s.brief.sector), first = QUESTIONS.findIndex((q) => (a[q.key]?.level ?? -1) < 0);
  const [at, setAt] = useState(first < 0 ? QUESTIONS.length : first), q = QUESTIONS[at], cur = q && a[q.key], part = q && j.parts[at], small = (a.model?.level ?? 0) >= 2 && (a.market?.level ?? 0) <= 1;
  const put = (k: Key, p: { level?: number; text?: string }) => set({ answers: { ...a, [k]: { level: -1, text: "", ...a[k], ...p } } });
  return (
    <Sheet title="Practise your pitch" onClose={onClose} className="pitch">
      <div className="porch" aria-hidden>
        <div className="frame"><div className="inside"><i /><i /><b /></div><div className="leaf" style={{ transform: `rotateY(${-(j.score * 1.02)}deg)` }}><span /><span /><em /></div></div><div className="mat" />
      </div>
      <div className="talk">
        <p className="score" aria-live="polite"><b>{j.score}</b> of 100{q ? ". " : "."} {!q ? "" : j.score ? `“${j.verdict}”` : "The door is shut. Someone is listening behind it."}</p>
        {q ? <>
          <h2>“{q.ask}”</h2>
          <fieldset><legend>What can you honestly say today?</legend>{q.levels.map((l, i) => <label key={l}><input type="radio" name={q.key} checked={cur?.level === i} onChange={() => put(q.key, { level: i })} /><span>{l}</span></label>)}</fieldset>
          <label className="line">Now say it out loud, in one sentence<textarea rows={2} value={cur?.text ?? ""} placeholder={q.hint} onChange={(e) => put(q.key, { text: e.target.value })} /></label>
          {!!cur?.text.trim() && <ul className="checks">{part.checks.map((c) => <li key={c.say} data-ok={c.ok}>{c.ok ? <Check size={16} weight="bold" aria-label="Good:" /> : <X size={16} weight="bold" aria-label="Fix:" />}{c.say}</li>)}</ul>}
          <div className="steps">{at > 0 && <button onClick={() => setAt(at - 1)}>Back</button>}<button className="main" disabled={(cur?.level ?? -1) < 0} onClick={() => setAt(at + 1)}>{at === QUESTIONS.length - 1 ? "See what they think" : "Next question"}</button></div>
        </> : <>
          <h2>“{j.verdict}”</h2>
          <p><b>Work on this first: {j.weakest.q.ask.toLowerCase()}</b> {j.weakest.q.fix}</p>
          {small && <p>You can sell it, but the market is still a guess. If it turns out small, that can be a fine business and a poor fit for a venture fund. Look at the angels and public money first.</p>}
          <ul className="bars">{j.parts.map((p, i) => <li key={p.q.key}><button onClick={() => setAt(i)}>{p.q.ask}</button><span>{Math.round(p.weight * 100)}% of the score</span><meter min={0} max={1} value={p.got} aria-label={`${Math.round(p.got * 100)} of 100`} /></li>)}</ul>
          <p className="dim">This is a fixed checklist, not AI and not a forecast. Your words stay on this device. The weights are how often venture capitalists{panelFor(s.brief.sector) === "all" ? "" : ` in ${panelFor(s.brief.sector) === "health" ? "health" : "tech"}`} named each factor as the most important one, in <a href="https://doi.org/10.1016/j.jfineco.2019.06.011">a survey of 681 firms</a>.</p>
          <div className="steps"><button className="main" onClick={onClose}>Go and knock</button></div>
        </>}
      </div>
    </Sheet>
  );
}
