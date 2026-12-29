import type { Metadata } from "next";
import Link from "next/link";
import { DOORS, INVESTORS, MONEY, READ_ON, type DoorKind } from "@/lib/data";
export const metadata: Metadata = { title: "How to knock", description: "How to approach investors in Europe by the way they let you in, where the money is, and where our facts come from." };
export default function How() {
  const n = (k: DoorKind) => INVESTORS.filter((v) => v.door === k).length;
  return (
    <main className="read"><header className="bar"><Link href="/" className="logo">Knock on Europe</Link><nav aria-label="Main"><Link className="link" href="/">Back to the street</Link></nav></header>
      <article>
        <h1>How to knock</h1>
        <p className="lead">In a survey of 681 venture capital firms, only 10% of the deals they closed came from founders who wrote in cold. 31% came through professional networks and 28% from firms that went looking themselves. So knock where a stranger is welcome, and build your way to the other doors.</p>
        <h2>Five kinds of door</h2>
        <dl>{(Object.keys(DOORS) as DoorKind[]).map((k) => <div key={k} style={{ background: DOORS[k].color }}><dt>{DOORS[k].name}</dt><dd><p><b>{n(k)} of {INVESTORS.length}.</b> {DOORS[k].means}</p><p>{DOORS[k].how}</p></dd></div>)}</dl>
        <h2>Where the money is</h2>
        <p>Venture capital raised by start-ups in each metro area, in the 12 months to the end of September 2026. London took more than Paris, Munich and Stockholm put together.</p>
        <table className="money"><tbody>{MONEY.map(([c, v]) => <tr key={c}><th scope="row">{c}</th><td><i style={{ width: `${(v / MONEY[0][1]) * 100}%` }} /><span>${v}bn</span></td></tr>)}</tbody></table>
        <h2>How long it takes</h2>
        <p>The typical fund in the survey looks at 101 companies for each one it backs, meets the founders of 28, and discusses 10 with its partners. A deal takes 83 days to close. Start well before you need the money, and keep a list.</p>
        <h2>Where these facts come from</h2>
        <p>Every investor here was checked on its own website on {READ_ON}. If a firm does not publish its cheque, stage or region, we say so and leave it blank. We only list forms, contact pages and shared inboxes, never anyone’s personal address. Several funds that other lists still recommend were left out because their sites were closed or for sale.</p>
        <p>Firms change their minds, so read their page before you write. The list is not complete and being on it is not a recommendation. Nothing here is financial advice.</p>
        <ul><li>Gompers, Gornall, Kaplan and Strebulaev, <a href="https://doi.org/10.1016/j.jfineco.2019.06.011">How do venture capitalists make decisions?</a>, Journal of Financial Economics, 2020. Most of the firms are American, so treat the numbers as a guide.</li><li>Dealroom, <a href="https://dealroom.co/deep-dives/europe">Europe deep dive</a>, updated 12 October 2026.</li><li>Map shapes from <a href="https://www.naturalearthdata.com">Natural Earth</a>.</li><li>See something wrong? <a href="https://github.com/micu-miracoli/knock-on-europe/issues">Tell us on GitHub</a>.</li></ul>
      </article></main>
  );
}
