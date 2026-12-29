"use client";
import { INVESTORS } from "@/lib/data";
import { judge } from "@/lib/judge";
import { WEEK, keys, useStore, type Status } from "@/lib/store";
import { useState } from "react";
import { DoorTag } from "./icons";
import Sheet from "./Sheet";

const SAY: Record<Status, string> = { list: "To knock", knocked: "Knocked", opened: "They opened", no: "Said no" };
export default function MyDoors({ onClose, onOpen }: { onClose: () => void; onOpen: (id: string) => void }) {
  const s = useStore(), [now] = useState(() => Date.now()), ring = keys(s, judge(s.answers, s.brief.sector).score), mine = INVESTORS.filter((v) => s.visits[v.id]);
  const save = () => {
    const cell = (x: string) => `"${x.replace(/"/g, '""')}"`, csv = [["Investor", "City", "Way in", "Link", "Status", "Date"], ...mine.map((v) => [v.name, v.city, v.door, v.url, SAY[s.visits[v.id].s], new Date(s.visits[v.id].at).toISOString().slice(0, 10)])].map((r) => r.map(cell).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "my-doors.csv"; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <Sheet title="Your doors" onClose={onClose}>
      <h2>Your keyring</h2>
      <p className="dim">{ring.filter((k) => k.got).length} of {ring.length} keys. You earn them by choosing well and following up. Sending more earns nothing.</p>
      <ul className="keyring">{ring.map((k, i) => <li key={k.id} data-got={k.got}><Key n={i} on={k.got} /><b>{k.name}</b><span>{k.got ? "Yours" : k.how}</span></li>)}</ul>
      <h2>Your doors</h2>
      {mine.length ? <><ul className="mine">{mine.map((v) => { const x = s.visits[v.id]; return <li key={v.id}><button onClick={() => onOpen(v.id)}>{v.name}</button><DoorTag kind={v.door} /><span>{x.s === "knocked" && now - x.at > WEEK && x.knocks < 2 ? "Time to knock again" : SAY[x.s]}</span></li>; })}</ul><div className="steps"><button onClick={save}>Download as a spreadsheet</button></div></> : <p>Nothing here yet. Pick a house that fits and press “Save to your doors”.</p>}
    </Sheet>
  );
}
const C = ["#c5301a", "#2447c9", "#0b7a53", "#7b2d6b", "#e0a21b", "#2f7f79", "#e4572e", "#0f3d33", "#b93b5e"];
function Key({ n, on }: { n: number; on: boolean }) {
  const c = on ? C[n] : "none", st = { fill: c, stroke: on ? c : "currentColor", strokeWidth: 2 }, bow = [<circle key="a" cx="20" cy="20" r="14" />, <rect key="a" x="7" y="7" width="26" height="26" rx="6" />, <path key="a" d="M20 5 35 20 20 35 5 20z" />][n % 3];
  return <svg viewBox="0 0 84 40" width="84" height="40" aria-hidden><g {...st}>{bow}<path d={`M33 17h44v6h-3v${5 + (n % 4)}h-5v-${5 + (n % 4)}h-4v${9 - (n % 3) * 2}h-6v-${9 - (n % 3) * 2}H33z`} /></g><circle cx="16" cy="20" r="4.5" fill="#fff" stroke={on ? "none" : "currentColor"} strokeWidth="2" /></svg>;
}
