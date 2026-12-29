// Opens every link in data/investors.psv and reports the ones that no longer answer.
import fs from 'node:fs';
const rows = fs.readFileSync(new URL('../data/investors.psv', import.meta.url), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split('|'));
const jobs = [...new Set(rows.flatMap((r) => [r[4], r[5]]))];
const bad = [];
let i = 0;
await Promise.all(Array.from({ length: 24 }, async () => {
  while (i < jobs.length) {
    const url = jobs[i++];
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140 Safari/537.36', accept: 'text/html,*/*' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
      if (res.status >= 400) bad.push(`${res.status} ${url}`);
      await res.body?.cancel();
    } catch (e) {
      bad.push(`${e.cause?.code ?? e.name} ${url}`);
    }
  }
}));
console.log(`${jobs.length} links, ${bad.length} to look at`);
console.log(bad.sort().join('\n'));
