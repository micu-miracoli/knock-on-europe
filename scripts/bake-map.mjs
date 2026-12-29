// Turns Natural Earth country shapes into the small tabletop map used by the scene.
// Projection: Lambert azimuthal equal-area centred on 52N 12E, in scene units.
import fs from 'node:fs';
import { feature } from 'topojson-client';
const topo = JSON.parse(fs.readFileSync(new URL('../node_modules/world-atlas/countries-50m.json', import.meta.url)));
const BOX = [-25, 33.5, 45, 71.6];
const rad = Math.PI / 180;
const L0 = 12 * rad, P0 = 52 * rad, S = 62;
export function project(lon, lat) {
  const l = lon * rad - L0, p = lat * rad;
  const k = Math.sqrt(2 / (1 + Math.sin(P0) * Math.sin(p) + Math.cos(P0) * Math.cos(p) * Math.cos(l)));
  return [S * k * Math.cos(p) * Math.sin(l), S * k * (Math.cos(P0) * Math.sin(p) - Math.sin(P0) * Math.cos(p) * Math.cos(l))];
}
function clip(ring) {
  const edges = [[0, BOX[0], 1], [0, BOX[2], -1], [1, BOX[1], 1], [1, BOX[3], -1]];
  let pts = ring;
  for (const [axis, value, sign] of edges) {
    const inside = (p) => (p[axis] - value) * sign >= 0;
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const cross = () => { const t = (value - a[axis]) / (b[axis] - a[axis]); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
      if (inside(a)) { out.push(a); if (!inside(b)) out.push(cross()); } else if (inside(b)) out.push(cross());
    }
    pts = out;
    if (!pts.length) break;
  }
  return pts;
}
function simplify(pts, eps) {
  if (pts.length < 4) return pts;
  let far = 0, idx = 0;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len < 1e-6 ? Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / len;
    if (d > far) { far = d; idx = i; }
  }
  return far > eps ? [...simplify(pts.slice(0, idx + 1), eps).slice(0, -1), ...simplify(pts.slice(idx), eps)] : [a, b];
}
const area = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const SKIP = new Set(['Morocco', 'Algeria', 'Tunisia', 'Libya', 'Egypt', 'Israel', 'Palestine', 'Jordan', 'Syria', 'Lebanon', 'Iraq', 'Iran', 'Saudi Arabia', 'Greenland', 'Kuwait', 'Georgia', 'Armenia', 'Azerbaijan', 'Kazakhstan', 'Turkmenistan', 'Uzbekistan']);
const out = [];
for (const f of feature(topo, topo.objects.countries).features) {
  if (SKIP.has(f.properties.name)) continue;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const rings = [];
  // Only countries with doors, and their neighbours, are on the table. Crimea is drawn with Ukraine.
  for (const poly of polys) {
    const [cx, cy] = poly[0].reduce((m, p) => [m[0] + p[0] / poly[0].length, m[1] + p[1] / poly[0].length], [0, 0]);
    if (cy > 72 || (f.properties.name === 'Russia' && !(cx > 32 && cx < 37 && cy > 44 && cy < 46.5))) continue;
    const c = clip(poly[0].slice(0, -1));
    if (c.length < 3) continue;
    const r = simplify([...c, c[0]].map(([x, y]) => project(x, y)), 0.09).slice(0, -1);
    if (r.length > 2 && area(r) > 0.12) rings.push(r.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]));
  }
  if (rings.length) out.push({ n: f.properties.name, r: rings });
}
fs.writeFileSync(new URL('../lib/map.json', import.meta.url), JSON.stringify(out));
console.log(out.length, 'countries', JSON.stringify(out).length, 'bytes');
const xs = out.flatMap((c) => c.r.flat());
console.log('x', Math.min(...xs.map((p) => p[0])), Math.max(...xs.map((p) => p[0])), 'y', Math.min(...xs.map((p) => p[1])), Math.max(...xs.map((p) => p[1])));
