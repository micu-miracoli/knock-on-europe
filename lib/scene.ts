import * as THREE from "three";
import { DOORS, INVESTORS, floors, type Investor } from "./data";
import type { Status } from "./store";
import map from "./map.json";

export type View = "street" | "map";
const W = 2.1, GAP = 0.16, STEP = W + GAP, GROUND = 1.75, FLOOR = 1.2, DEPTH = 1.9, MAP = 1.5, TINY = 0.4;
const WALLS = ["#e4572e", "#2f7f79", "#f2a7bd", "#f7efe0", "#3c62c9", "#8fc1a3", "#b93b5e", "#f08a4b", "#a9cbe8", "#5b7f3a"];
const INK = "#0f3d33", GLASS = "#24505c", LIT = "#fff1a6", TRIM = "#fffaf0", BRASS = "#e0a21b", ROOF = "#8c3b2a";
type Roof = "flat" | "mansard" | "step" | "pitch" | "tile";
const roofOf = (cc: string): Roof => (/GB|IE|MT/.test(cc) ? "flat" : /FR|AT|HU|CZ|SK|LU|RO/.test(cc) ? "mansard" : /NL|BE|DE|DK|PL|LV|LT|EE/.test(cc) ? "step" : /NO|SE|FI|IS|CH|UA/.test(cc) ? "pitch" : "tile");
type Part = { mesh: THREE.InstancedMesh; at: number; local: THREE.Matrix4; leaf?: boolean; glass?: boolean; flag?: boolean };
type House = { v: Investor; h: number; parts: Part[]; now: number[]; to: number[]; door: number; doorTo: number; rest: number; moving: boolean; on: boolean };
type Label = { id: string; x: number; y: number };

export class Street {
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
  private houses: House[] = []; private order: number[] = []; private view: View = "street"; private pan = 0; private panTo = 0; private vel = 0;
  private look = new THREE.Vector3(0, 3, 0); private eye = new THREE.Vector3(0, 4, 20); private picked = -1; private raf = 0; private last = 0;
  private ground = new THREE.Group(); private land = new THREE.Group(); private meshes: THREE.InstancedMesh[] = []; private landY = -9; private sun: THREE.DirectionalLight;
  private zoom = 1; private mapPan = new THREE.Vector2(0, 0); private abort = new AbortController(); private ro: ResizeObserver; private dirty = true; private w = 1; private h = 1;
  constructor(private el: HTMLCanvasElement, private calm: boolean, private on: { pick(id: string | null): void; labels(l: Label[], view: View): void; hover(id: string | null): void }) {
    this.r = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene.add(new THREE.HemisphereLight("#fff6dc", "#e59a4a", 2.1));
    this.sun = new THREE.DirectionalLight("#fff3d6", 2.5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target, this.ground, this.land);
    this.build(); this.buildGround(); this.buildLand(); this.listen();
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(el.parentElement!); this.size();
    this.raf = requestAnimationFrame(this.tick);
  }
  private build() {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const hip = new THREE.CylinderGeometry(0.45, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);
    const prism = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI); prism.computeBoundingBox();
    const b = prism.boundingBox!; prism.translate(0, -b.min.y, 0).scale(1 / (b.max.x - b.min.x), 1 / (b.max.y - b.min.y), 1);
    const ring = new THREE.TorusGeometry(0.5, 0.13, 8, 20);
    const geos = { box, hip, prism, ring }; type G = keyof typeof geos;
    const list: { g: G; house: House; m: THREE.Matrix4; c: string; leaf?: boolean; glass?: boolean; flag?: boolean }[] = [];
    INVESTORS.forEach((v, i) => {
      const n = floors(v), h = GROUND + (n - 1) * FLOOR, wall = WALLS[(i * 7 + v.name.length) % WALLS.length], rest = v.door === "form" ? 1.95 : v.door === "chain" ? 0.32 : 0;
      const house: House = { v, h, parts: [], now: [i * STEP, 0, 0, 0.001], to: [i * STEP, 0, 0, 1], door: rest, doorTo: rest, rest, moving: true, on: true }; this.houses.push(house);
      const add = (g: G, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: string, o: { leaf?: boolean; glass?: boolean; flag?: boolean; rz?: number } = {}) =>
        list.push({ g, house, c, leaf: o.leaf, glass: o.glass, flag: o.flag, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, o.rz ?? 0)), new THREE.Vector3(sx, sy, sz)) });
      const f = DEPTH / 2, dark = new THREE.Color(wall).multiplyScalar(0.62).getStyle(), door = DOORS[v.door].color;
      add("box", 0, h / 2, 0, W, h, DEPTH, wall); add("box", 0, 0.14, 0.02, W + 0.02, 0.28, DEPTH + 0.04, dark); add("box", 0, GROUND - 0.03, f, W + 0.04, 0.09, 0.14, TRIM);
      const dx = -0.42, dw = 0.74, dh = 1.36;
      add("box", dx, dh / 2 + 0.05, f + 0.01, dw + 0.2, dh + 0.16, 0.08, TRIM); add("box", dx, dh / 2 + 0.02, f + 0.055, dw, dh, 0.02, v.door === "form" || v.door === "chain" ? LIT : INK);
      add("box", dx, 0.03, f + 0.25, dw + 0.34, 0.09, 0.4, "#f3dcc0");
      // Door leaf: local space hangs from the hinge on the left edge.
      add("box", dw / 2, dh / 2 + 0.02, 0, dw, dh, 0.06, door, { leaf: true }); add("box", dw / 2, 1.02, 0.035, dw * 0.62, 0.44, 0.02, dark, { leaf: true });
      if (v.door === "mail") add("box", dw / 2, 0.62, 0.05, 0.42, 0.13, 0.05, BRASS, { leaf: true }); else add("box", dw / 2, 0.4, 0.035, dw * 0.62, 0.4, 0.02, dark, { leaf: true });
      if (v.door === "knocker") add("ring", dw / 2, 0.76, 0.08, 0.24, 0.24, 0.3, BRASS, { leaf: true }); else add("box", dw - 0.1, 0.68, 0.06, 0.07, 0.07, 0.08, BRASS, { leaf: true });
      if (v.door === "bell") { add("box", dx + 0.6, 0.8, f + 0.03, 0.2, 0.36, 0.07, BRASS); for (let k = 0; k < 3; k++) add("box", dx + 0.6, 0.7 + k * 0.1, f + 0.075, 0.1, 0.055, 0.03, TRIM); }
      if (v.door === "chain") for (let k = 0; k < 3; k++) add("ring", dx + 0.12 + k * 0.1, 0.92 - k * 0.02, f + 0.14 - k * 0.02, 0.13, 0.1, 0.13, BRASS);
      const win = (x: number, y: number, w: number, hh: number) => { add("box", x, y, f, w + 0.14, hh + 0.14, 0.07, TRIM); add("box", x, y, f + 0.03, w, hh, 0.04, GLASS, { glass: true }); add("box", x, y, f + 0.055, 0.035, hh, 0.02, TRIM); add("box", x, y - hh / 2 - 0.09, f + 0.07, w + 0.24, 0.06, 0.16, TRIM); };
      win(0.55, 0.92, 0.6, 0.78);
      for (let k = 1; k < n; k++) { const y = GROUND + (k - 0.5) * FLOOR; for (const x of i % 3 ? [-0.62, 0, 0.62] : [-0.48, 0.48]) { win(x, y, 0.36, 0.7); if (i % 3 === 0) for (const s of [-1, 1]) add("box", x + s * 0.35, y, f + 0.02, 0.2, 0.76, 0.05, door); } }
      const roof = roofOf(v.cc), rc = roof === "mansard" ? "#4d6478" : roof === "pitch" ? "#3e4b4f" : ROOF;
      add("box", 0, h, 0.03, W + 0.1, 0.12, DEPTH + 0.14, TRIM);
      if (roof === "flat") { add("box", 0, h + 0.2, f - 0.1, W, 0.34, 0.16, wall); add("box", 0, h + 0.4, f - 0.08, W + 0.08, 0.07, 0.24, TRIM); }
      if (roof === "mansard") { add("hip", 0, h + 0.05, 0, W, 0.95, DEPTH, rc); for (const x of [-0.48, 0.48]) { add("box", x, h + 0.45, f - 0.2, 0.42, 0.56, 0.3, TRIM); add("box", x, h + 0.45, f - 0.04, 0.26, 0.38, 0.03, GLASS, { glass: true }); } }
      if (roof === "step") { [[W, 0.34], [W * 0.68, 0.72], [W * 0.36, 1.1]].forEach(([w, t]) => add("box", 0, h + t / 2, f - 0.1, w, t, 0.2, wall)); add("prism", 0, h, -0.1, W, 1, DEPTH - 0.1, rc); add("box", 0, h + 0.42, f + 0.01, 0.26, 0.34, 0.03, GLASS, { glass: true }); }
      if (roof === "pitch") { add("prism", 0, h + 0.02, 0, W + 0.24, 1.5, DEPTH + 0.2, rc); add("prism", 0, h, 0.06, W - 0.1, 1.34, DEPTH + 0.1, wall); add("box", 0, h + 0.42, f + 0.1, 0.32, 0.36, 0.04, GLASS, { glass: true }); }
      if (roof === "tile") add("hip", 0, h + 0.05, 0, W + 0.36, 0.52, DEPTH + 0.36, rc);
      if (i % 2) { add("box", 0.62, h + 0.75, -0.35, 0.28, 1, 0.28, dark); add("box", 0.62, h + 1.27, -0.35, 0.36, 0.08, 0.36, TRIM); }
      add("box", -0.85, h + 0.95, 0.4, 0.045, 1.9, 0.045, TRIM, { flag: true }); add("box", -0.5, h + 1.62, 0.4, 0.68, 0.44, 0.03, "#c5301a", { flag: true });
    });
    for (const g of Object.keys(geos) as G[]) {
      const items = list.filter((x) => x.g === g), mesh = new THREE.InstancedMesh(geos[g], new THREE.MeshLambertMaterial(), items.length);
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.meshes.push(mesh); this.scene.add(mesh);
      items.forEach((x, at) => { mesh.setColorAt(at, new THREE.Color(x.c)); x.house.parts.push({ mesh, at, local: x.m, leaf: x.leaf, glass: x.glass, flag: x.flag }); });
    }
    this.order = INVESTORS.map((_, i) => i);
  }
  private buildGround() {
    const slab = (y: number, z: number, d: number, c: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(700, 0.3, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(240, y - 0.15, z); m.receiveShadow = true; this.ground.add(m); };
    slab(0, 0.6, 5.2, "#f7c9a8"); slab(-0.14, 12, 18, "#e98f6c");
    const n = 460, stones = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 0.05, 0.12), new THREE.MeshLambertMaterial({ color: "#f7c9a8" }), n);
    for (let i = 0; i < n; i++) stones.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-80 + i * 1.5, -0.13, 6.4)); stones.receiveShadow = true; stones.frustumCulled = false; this.ground.add(stones);
  }
  private buildLand() {
    const mat = new THREE.MeshLambertMaterial({ color: "#f59fb6" }), edge = new THREE.LineBasicMaterial({ color: "#fff3f5" });
    for (const c of map as { n: string; r: number[][][] }[]) for (const ring of c.r) {
      const s = new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x * MAP, y * MAP)));
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false }), mat); m.rotation.x = -Math.PI / 2; m.position.y = -0.7; m.receiveShadow = true;
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring.map(([x, y]) => new THREE.Vector3(x * MAP, 0.02, -y * MAP))), edge); this.land.add(m, l);
    }
  }
  /** Lay out the houses that match, best fit first. The rest leave the street. */
  arrange(order: number[], view: View) {
    const changed = view !== this.view; this.order = order; this.view = view; const place = new Map(order.map((i, n) => [i, n])), seen: Record<string, number> = {};
    this.houses.forEach((h, i) => {
      const n = place.get(i); h.on = n !== undefined;
      if (view === "map") { const k = (seen[h.v.city] = (seen[h.v.city] ?? -1) + 1), a = k * 2.39996, r = 0.78 * Math.sqrt(k); h.to = [h.v.p[0] * MAP + Math.cos(a) * r, 0, -h.v.p[1] * MAP + Math.sin(a) * r, h.on ? TINY : 0.001]; }
      else h.to = [(n ?? h.now[0] / STEP) * STEP, 0, 0, h.on ? 1 : 0.001];
      h.moving = true;
    });
    if (changed) { this.vel = 0; this.zoom = 1; this.mapPan.set(0, 0); }
    if (this.picked < 0) this.panTo = this.start(); this.dirty = true;
  }
  private start() { const half = Math.tan((this.cam.fov * Math.PI) / 360) * this.dist() * this.cam.aspect; return Math.min(((this.order.length - 1) * STEP) / 2, Math.max(0, half - STEP * 0.9)); }
  private dist() { return this.w < 760 ? 27 : 26; }
  select(id: string | null) {
    const i = id ? this.houses.findIndex((h) => h.v.id === id) : -1;
    if (this.picked >= 0) this.houses[this.picked].doorTo = this.houses[this.picked].rest;
    this.picked = i; if (i >= 0) { const h = this.houses[i]; h.doorTo = h.v.door === "chain" ? 0.42 : 1.95; h.moving = true; if (this.view === "street") this.panTo = h.to[0]; } this.dirty = true;
  }
  /** Lit windows: you have knocked. Flag on the roof: somebody opened. */
  marks(v: Record<string, { s: Status; knocks: number }>) {
    for (const h of this.houses) { const x = v[h.v.id], lit = !!x?.knocks && x.s !== "no"; h.on = h.to[3] > 0.01; for (const p of h.parts) { if (p.glass) p.mesh.setColorAt(p.at, new THREE.Color(lit ? LIT : GLASS)); if (p.flag) p.mesh.userData[p.at] = x?.s === "opened"; } h.moving = true; }
    for (const m of this.meshes) if (m.instanceColor) m.instanceColor.needsUpdate = true; this.dirty = true;
  }
  walk(n: number) { if (this.view === "street") { this.panTo = this.clamp(this.panTo + n * STEP); this.dirty = true; } }
  goTo(id: string) { const h = this.houses.find((x) => x.v.id === id); if (h && this.view === "street") { this.panTo = this.clamp(h.to[0]); this.dirty = true; } }
  private clamp(x: number) { const s = this.start(); return Math.max(s, Math.min(Math.max(s, (this.order.length - 1) * STEP - s), x)); }
  private listen() {
    const o = { signal: this.abort.signal }, el = this.el; let down: { x: number; y: number; moved: boolean } | null = null;
    el.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, moved: false }; el.setPointerCapture(e.pointerId); this.vel = 0; }, o);
    el.addEventListener("pointermove", (e) => {
      if (!down) { const i = this.hit(e); el.style.cursor = i >= 0 ? "pointer" : "grab"; this.on.hover(i >= 0 ? this.houses[i].v.id : null); return; }
      const dx = e.clientX - down.x, dy = e.clientY - down.y; if (!down.moved && Math.hypot(dx, dy) < 6) return; down.moved = true; down.x = e.clientX; down.y = e.clientY; el.style.cursor = "grabbing";
      if (this.view === "map") { const k = 0.11 / this.zoom; this.mapPan.x = Math.max(-30, Math.min(30, this.mapPan.x - dx * k)); this.mapPan.y = Math.max(-30, Math.min(30, this.mapPan.y - dy * k)); }
      else if (this.picked < 0) { const u = (2 * Math.tan((this.cam.fov * Math.PI) / 360) * this.dist()) / this.h; this.panTo = this.clamp(this.panTo - dx * u); this.vel = -dx * u; } this.dirty = true;
    }, o);
    el.addEventListener("pointerup", (e) => { if (down && !down.moved) { const i = this.hit(e); this.on.pick(i >= 0 ? this.houses[i].v.id : null); } else if (this.view === "street" && this.picked < 0 && !this.calm) this.panTo = this.clamp(this.panTo + this.vel * 9); down = null; }, o);
    el.addEventListener("wheel", (e) => { e.preventDefault(); if (this.view === "map") this.zoom = Math.max(0.8, Math.min(4, this.zoom * Math.exp(-e.deltaY * 0.0016))); else if (this.picked < 0) this.panTo = this.clamp(this.panTo + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.022); this.dirty = true; }, { ...o, passive: false });
  }
  private hit(e: PointerEvent) {
    const b = this.el.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), this.cam);
    let best = -1, near = Infinity; const box = new THREE.Box3(), hit = new THREE.Vector3();
    this.houses.forEach((h, i) => { if (!h.on) return; const [x, y, z, s] = h.now; box.min.set(x - (W / 2) * s, y, z - s); box.max.set(x + (W / 2) * s, y + (h.h + 1) * s, z + s * 1.3); if (ray.ray.intersectBox(box, hit)) { const d = hit.distanceTo(this.cam.position); if (d < near) { near = d; best = i; } } }); return best;
  }
  private size() { const p = this.el.parentElement!; this.w = p.clientWidth || 1; this.h = p.clientHeight || 1; this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); if (this.picked < 0) this.panTo = this.clamp(this.panTo); this.dirty = true; }
  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick); const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016); this.last = t; if (!this.dirty) return;
    const k = this.calm ? 1 : 1 - Math.exp(-dt * 5.5), kd = this.calm ? 1 : 1 - Math.exp(-dt * 4); let live = false; const m = new THREE.Matrix4(), base = new THREE.Matrix4(), leaf = new THREE.Matrix4();
    for (const h of this.houses) {
      if (!h.moving) continue; let d = 0; for (let i = 0; i < 4; i++) { const e = h.to[i] - h.now[i]; h.now[i] += e * k; d += Math.abs(e); }
      const far = Math.hypot(h.to[0] - h.now[0], h.to[2] - h.now[2]), de = h.doorTo - h.door; h.door += de * kd; if (d < 0.004 && Math.abs(de) < 0.004) { h.now = [...h.to]; h.door = h.doorTo; h.moving = false; } else live = true;
      const s = h.now[3], lift = Math.min(5, far * 0.16); base.makeScale(s, s, s).setPosition(h.now[0], h.now[1] + lift, h.now[2]); leaf.makeRotationY(-h.door).setPosition(-0.79, 0, DEPTH / 2 + 0.09);
      for (const p of h.parts) { m.copy(base); if (p.leaf) m.multiply(leaf); m.multiply(p.local); if (p.flag && !p.mesh.userData[p.at]) m.makeScale(0, 0, 0); p.mesh.setMatrixAt(p.at, m); }
    }
    for (const x of this.meshes) x.instanceMatrix.needsUpdate = true;
    const isMap = this.view === "map", narrow = this.w < 760; this.landY += ((isMap ? 0 : -12) - this.landY) * k; this.land.position.y = this.landY; this.land.visible = this.landY > -11.6; this.ground.position.y = -12 - this.landY; this.ground.visible = this.landY < -0.4;
    this.pan += (this.panTo - this.pan) * k; const eye = new THREE.Vector3(), look = new THREE.Vector3(), sel = this.picked >= 0 ? this.houses[this.picked] : null;
    if (isMap) { const fit = Math.max(1, (narrow ? 0.95 : 1.45) / this.cam.aspect), z = sel ? Math.max(this.zoom, 3.4) : this.zoom, cx = sel ? sel.to[0] + (narrow ? 0 : 4.6) : (narrow ? 0 : -3) + this.mapPan.x, cz = sel ? sel.to[2] + (narrow ? 5 : 0) : (narrow ? 1 : -2.5) + this.mapPan.y; look.set(cx, 0, cz); eye.set(cx, (102 * fit) / z, cz + (60 * fit) / z); }
    else if (sel) { look.set(sel.to[0] + (narrow ? 0 : 1.75), narrow ? -0.6 : 1.55, 0); eye.set(sel.to[0] + (narrow ? 0.3 : 1.1), 1.9, narrow ? 11 : 9.2); }
    else { const y = narrow ? 3.5 : 3.95; look.set(this.pan, y, 0); eye.set(this.pan, y - 0.4, this.dist()); }
    const gap = this.eye.distanceTo(eye) + this.look.distanceTo(look) + Math.abs(this.panTo - this.pan); this.eye.lerp(eye, k); this.look.lerp(look, k); this.cam.position.copy(this.eye); this.cam.lookAt(this.look); if (gap > 0.004) live = true;
    const c = this.look, span = isMap ? 52 : 20; this.sun.target.position.set(c.x, 0, isMap ? c.z : 0); this.sun.position.set(c.x - (isMap ? 26 : 9), isMap ? 60 : 17, (isMap ? c.z : 0) + (isMap ? 26 : 15)); const sc = this.sun.shadow.camera; if (sc.right !== span) { sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 1; sc.far = 160; sc.updateProjectionMatrix(); }
    this.r.render(this.scene, this.cam); this.labels(); this.dirty = live;
  };
  private labels() {
    const out: Label[] = [], p = new THREE.Vector3(), put = (id: string, x: number, y: number, z: number) => { p.set(x, y, z).project(this.cam); if (Math.abs(p.x) < 1.15 && Math.abs(p.y) < 1.05) out.push({ id, x: ((p.x + 1) / 2) * this.w, y: ((1 - p.y) / 2) * this.h }); };
    if (this.view === "street") for (const i of this.order) { const h = this.houses[i]; if (Math.abs(h.now[0] - this.pan) < 20) put(h.v.id, h.now[0], -0.1, 1.75); }
    else {
      // Biggest towns first; a label that would cover one already placed waits until you zoom in.
      const towns = new Map<string, { v: Investor; n: number }>(); for (const i of this.order) { const v = this.houses[i].v, t = towns.get(v.city); if (t) t.n++; else towns.set(v.city, { v, n: 1 }); }
      const kept: Label[] = [], wide = (l: Label) => l.id.length * 4.2 + 32;
      for (const { v } of [...towns.values()].sort((a, b) => b.n - a.n)) { put(v.city, v.p[0] * MAP, 0, -v.p[1] * MAP + 1.5); const l = out.pop(); if (l && !kept.some((k) => k === l || (Math.abs(k.x - l.x) < wide(k) + wide(l) && Math.abs(k.y - l.y) < 25))) kept.push(l); }
      out.push(...kept);
    }
    this.on.labels(out, this.view);
  }
  dispose() { cancelAnimationFrame(this.raf); this.abort.abort(); this.ro.disconnect(); this.r.dispose(); }
}
