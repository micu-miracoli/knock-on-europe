"use client";
import { ArrowUpRight, Check, Copy, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { DOORS, READ_ON, STAGES, TYPES, match, type Investor } from "@/lib/data";
import { letter } from "@/lib/judge";
import { WEEK, get, set, useStore, visit } from "@/lib/store";
import { DoorTag } from "./icons";

export default function House({ v, onClose }: { v: Investor; onClose: () => void }) {
  const s = useStore(), m = match(v, s.brief), d = DOORS[v.door], x = s.visits[v.id], [copied, setCopied] = useState(false), [now] = useState(() => Date.now()), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);
  const read = () => { if (!get().readSource.includes(v.id)) set({ readSource: [...get().readSource, v.id] }); };
  const text = letter(s.answers, v.name, s.brief.stage ? STAGES[s.brief.stage] : ""), due = x?.s === "knocked" && now - x.at > WEEK;
  const go = v.door === "form" ? "Open their pitch form" : v.door === "bell" ? "Go to their application" : "Go to their page";
  return (
    <aside className="house" aria-labelledby="house-name">
      <button className="x" onClick={onClose} aria-label="Step back to the street"><X size={20} weight="bold" /></button>
      <h2 id="house-name" ref={head} tabIndex={-1}>{v.name}</h2>
      <p className="dim">{TYPES[v.type]} in {v.city}. {v.cheque ? <>Publishes a cheque of <b>{v.cheque}</b>.</> : "Does not publish a cheque size on the pages we read."}</p>
      {v.quote && <blockquote>“{v.quote}”</blockquote>}
      <div className="way"><DoorTag kind={v.door} long /><p>{d.means} {d.how}</p>{v.email && <p><a href={`mailto:${v.email}`}>{v.email}</a></p>}</div>
      <a className="go" href={v.url} target="_blank" rel="noreferrer">{go} <ArrowUpRight size={20} weight="bold" aria-hidden /></a>
      <div className="marks" role="group" aria-label="Keep track">
        {!x && <button onClick={() => visit(v.id, "list")}>Save to your doors</button>}
        {(!x || x.s === "list") && <button onClick={() => visit(v.id, "knocked")}>I knocked</button>}
        {x?.s === "knocked" && <><button onClick={() => visit(v.id, "opened")}>They opened</button><button onClick={() => visit(v.id, "no")}>They said no</button><button disabled={!due || x.knocks > 1} onClick={() => visit(v.id, "knocked")}>Knock again</button></>}
        {x && <button className="quiet" onClick={() => visit(v.id, null)}>Forget this door</button>}
      </div>
      {x && <p className="state" role="status">{x.s === "list" ? "On your list." : x.s === "opened" ? "Somebody’s home. Good luck in there." : x.s === "no" ? "A no is the normal answer. The typical fund looks at about 100 companies for each one it backs." : due ? "A week has passed. One polite follow-up is fine." : "Knocked. Give them a week, then follow up once."}</p>}
      {(m.yes.length > 0 || m.ask.length > 0) && <><h3>Does it fit you?</h3><ul className="fit">{m.yes.map((y) => <li key={y}><Check size={18} weight="bold" aria-hidden />{y}</li>)}{m.ask.map((y) => <li key={y} className="q"><span aria-hidden>?</span>{y}: not stated, so ask</li>)}</ul></>}
      <details><summary>A note to put through the door</summary><pre>{text}</pre><button onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => {})}><Copy size={18} weight="bold" aria-hidden /> {copied ? "Copied" : "Copy the note"}</button></details>
      <p className="src"><a href={v.source} target="_blank" rel="noreferrer" onClick={read}>Read it on their own site</a>. We last did on {READ_ON}.</p>
    </aside>
  );
}
