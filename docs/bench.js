// Six isometric machines drawn with the Anatomy kit. Each takes its positions from a tested model.
import * as k from "./iso-kit.js";
import { hitsOf } from "./core.js";
import { READS, PILE_REF, SPAN, column } from "./plantcore.js";
import * as M from "./graphcore.js";
import { COLS, ROWS4 } from "./graphcore.js";
import { t } from "./i18n.js";

const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function hull(points) {
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); };
  return [...half(s), ...half(s.reverse())];
}
// A convex prism along x with any outline in the y–z plane: rockers, hubs, bearing blocks. Same tones as the kit's own solids.
function prismX(ring, x0, x1, P) {
  const { sinA, cosA, sinE, cosE } = k.cameraOf(P), shades = ["", "", "", ""], n = ring.length;
  const near = ring.map(([y, z]) => k.iso([x1, y, z], P)), far = ring.map(([y, z]) => k.iso([x0, y, z], P));
  const area = ring.reduce((s, [y, z], i) => { const [b, c] = ring[(i + 1) % n]; return s + y * c - b * z; }, 0);
  let top = "", crease = k.pathOf(near, true);
  ring.forEach(([y, z], i) => {
    const j = (i + 1) % n, len = Math.hypot(ring[j][0] - y, ring[j][1] - z) || 1, sign = Math.sign(area);
    const ny = (sign * (ring[j][1] - z)) / len, nz = (-sign * (ring[j][0] - y)) / len;
    if (ny * sinA * cosE + nz * sinE <= 1e-6) return;
    const d = k.pathOf([near[i], near[j], far[j], far[i]], true);
    if (nz > 0.75) top += d; else shades[clamp(Math.floor(((ny * cosA + nz * 0.8 + 1) / 2) * 4), 0, 3)] += d;
  });
  shades[clamp(Math.floor(((1 - sinA) / 2) * 4), 0, 3)] += k.pathOf(near, true);
  const all = hull([...near, ...far]);
  return { fill: k.pathOf(all, true), outline: k.pathOf(all, true), crease, top, shades };
}
const circleYZ = (y, z, r, n = 20) => Array.from({ length: n }, (_, i) => [y + r * Math.cos((i / n) * 2 * Math.PI), z + r * Math.sin((i / n) * 2 * Math.PI)]);

// A base plate on four feet with groove, corner screws and a plain halo.
function plate(P, plan, h, foot) {
  const out = [`<path class="iso-halo" d="${k.haloOf(plan, -h - foot, h, P)}"/>`];
  const feet = k.corners(plan, 16).sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  for (const [x, y] of feet) out.push(S(k.cylinder(x, y, 8, -h - foot, 1.6, P, 28), { tone: "lo" }), S(k.cylinder(x, y, 6, -h - foot + 1.6, foot - 1.6, P, 28), { tone: "mid" }), L(k.knurl(x, y, 6, -h - foot + 1.6, -h, 26, P), { tone: "faint" }));
  const seam = L(k.sideSeam(plan, -h + 3, P, 8), { tone: "faint" });
  out.push(S(k.slabOf(plan, -h, h, P, 8, 1.4), { tone: "mid", inner: seam }), L(k.planOutline(k.insetPlan(plan, 4), 0, P), { tone: "lo" }));
  for (const [x, y] of k.corners(plan, 11)) out.push(screw(P, x, y, 0));
  return out.join("");
}
const screw = (P, x, y, z, r = 2.2) => L(k.ring(x, y, r, z, P, 16), { tone: "lo" }) + L(k.lineOnTop([x - r * 0.7, y - r * 0.7], [x + r * 0.7, y + r * 0.7], z, P), { tone: "lo", free: true });
const strip = (P, plan, z, step, every, size) => {
  const t = k.topTicks(plan.x + 3, plan.x + plan.w - 3, step, every, plan.y, z + 0.8, size, P);
  return S(k.slabOf(plan, z, 0.8, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid", free: "end" });
};
const letter = (matrix, c, size, extra = "") => `<text class="base ${c}" transform="${matrix}" font-size="${size}" text-anchor="middle"${extra}>${c}</text>`;

function mount(root, width, height, label, tick) {
  root.stop?.();
  root.classList.add("iso");
  root.innerHTML = k.figureSvg({ width, height, label, body: "" });
  const svg = root.firstChild;
  let frame = 0, last = 0, visible = false, dead = false;
  const loop = (now) => { const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now; const more = tick(dt, still.matches); frame = visible && more && !dead ? requestAnimationFrame(loop) : 0; };
  const run = () => { if (!frame && visible && !dead) { last = 0; frame = requestAnimationFrame(loop); } };
  const io = new IntersectionObserver((e) => { visible = e.at(-1).isIntersecting; run(); }, { rootMargin: "100px" });
  io.observe(root);
  // Drawing the machine again (after a change of language) retires this one.
  root.stop = () => { dead = true; io.disconnect(); cancelAnimationFrame(frame); };
  still.addEventListener("change", run);
  return { svg, run };
}

// 1. The alignment table: one pin per pair of prefixes, as tall as its score.
export function alignTable(root, onPick) {
  const SPAN = 150, base = { x: -34, y: -28, w: 292, d: 218, r: 9 };
  const W = 760, H = 600;
  const P = k.fitProjection([...k.boxCorners(base, -18, 0), [0, 0, 104], [-14, 176, 112]], W, H, { pad: 14, azimuth: 45, elevation: 33 });
  const at = (p) => k.iso(p, P);
  let state = null, now = [], fall = 0, roll = 0, sel = null, layout = null, order = [];
  const { svg, run } = mount(root, W, H, t("A table of brass pins standing on a drilled plate, one for each pair of prefixes of two DNA sequences. The height of a pin is its best alignment score. A cord joins the pins of the best alignment and a ball rolls along it."), tick);
  svg.innerHTML = `<g></g><g class="pins"></g><g class="over"></g>`;
  const [deck, pins, over] = svg.children;
  const X = (i) => SPAN - i * layout.gx, Y = (j) => SPAN - j * layout.gy;
  const Z = (s) => 8 + (s - layout.low) * layout.unit;

  function drawDeck() {
    const { V, W: U, m, n } = layout, out = [plate(P, base, 11, 7)];
    let grid = "", diag = "";
    for (let i = 0; i <= m; i++) grid += k.lineOnTop([X(i), Y(0)], [X(i), Y(n)], 0, P);
    for (let j = 0; j <= n; j++) grid += k.lineOnTop([X(0), Y(j)], [X(m), Y(j)], 0, P);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) diag += k.segment([X(i), Y(j), 0], [X(i + 1), Y(j + 1), 0], P);
    out.push(L(grid, { tone: "lo" }), L(diag, { tone: "faint" }));
    out.push(strip(P, { x: -20, y: 181, w: 264, d: 6, r: 1 }, 0, 4, 5, [2, 4]));
    order = [];
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) order.push([i, j]);
    order.sort((a, b) => X(a[0]) + Y(a[1]) - X(b[0]) - Y(b[1]) || a[0] - b[0]);
    for (const [i, j] of order) out.push(S(k.cylinder(X(i), Y(j), 6.4, 0, 1.6, P, 24), { tone: "lo" }), L(k.ring(X(i), Y(j), 5, 1.6, P, 20), { tone: "faint" }));
    // The scale post at the left corner, with a slider that follows the chosen pin.
    out.push(S(k.slabOf({ x: -26, y: 164, w: 24, d: 14, r: 2 }, 0, 5, P, 4, 0.6), { tone: "mid" }), screw(P, -6, 171, 5, 1.7));
    out.push(S(k.slabOf({ x: -22, y: 167, w: 9, d: 8, r: 1 }, 5, 104, P, 3, 0.5), { tone: "mid" }));
    let minor = "", zero = "";
    const step = layout.unit * (layout.whole ? 1 : 0.5);
    for (let s = layout.low; s <= layout.high + 1e-9; s += step / layout.unit) { const d = k.segment([-22, 175, Z(s)], [-22 + (s === 0 ? 9 : Number.isInteger(s / 5) ? 6.5 : 3.6), 175, Z(s)], P); if (s === 0) zero += d; else minor += d; }
    out.push(L(minor, { tone: "mid", free: "end" }), L(zero, { tone: "lit", free: "end" }), S(k.slabOf({ x: -24, y: 165, w: 13, d: 12, r: 1.5 }, 109, 3, P, 3, 0.4), { tone: "mid" }));
    // Letter keys along the two near edges.
    for (let i = m; i >= 1; i--) { const x = X(i - 0.5); out.push(S(k.slabOf({ x: x - 7, y: 163, w: 14, d: 11, r: 1.6 }, 0, 13, P, 3, 0.6), { tone: "hi" }), letter(k.sideMatrix([x, 174], 2.4, P, "left"), V[i - 1], 12)); }
    for (let j = n; j >= 1; j--) { const y = Y(j - 0.5); out.push(S(k.slabOf({ x: 163, y: y - 7, w: 11, d: 14, r: 1.6 }, 0, 13, P, 3, 0.6), { tone: "hi" }), letter(k.sideMatrix([174, y], 2.4, P, "right"), U[j - 1], 12)); }
    // Three spindles of discs: the match, mismatch and gap weights, half a point per disc.
    [["match", state.w.match, "="], ["mismatch", state.w.mis, "≠"], ["gap", state.w.gap, "–"]].forEach(([, v, sign], q) => {
      const x = 234, y = 14 + q * 46;
      out.push(S(k.slabOf({ x: x - 13, y: y - 12, w: 26, d: 24, r: 3 }, 0, 5, P, 4, 0.6), { tone: "mid" }), k.faceTextSvg(k.sideMatrix([x + 13, y], 0.6, P, "right"), sign, { size: 5.5, tone: "hi", anchor: "middle" }));
      const discs = Math.round(v * 2);
      for (let d = 0; d < discs; d++) out.push(S(k.cylinder(x, y, 8.4, 5 + d * 1.7, 1.6, P, 32), { tone: q ? "mid" : "hi" }));
      out.push(S(k.cylinder(x, y, 1.6, 5 + discs * 1.7, 20 - discs * 1.7, P, 14), { tone: "mid" }), S(k.cylinder(x, y, 2.6, 25, 2, P, 16), { tone: "mid" }));
    });
    deck.innerHTML = out.join("");
  }

  const ballAt = ([x, y, z]) => { const [a, b] = at([x, y, z + 4.6]), r = 4.6 * P.scale * 1.265; return `<g class="ball"><circle cx="${a}" cy="${b}" r="${r}"/><circle class="shine" cx="${a - r * 0.3}" cy="${b - r * 0.35}" r="${r * 0.42}"/></g>`; };
  function drawPins() {
    const on = new Map(state.path.map(([i, j], q) => [i + "," + j, q])), out = [], tip = ([i, j]) => [X(i), Y(j), now[i][j] + 2];
    for (const [i, j] of order) {
      const q = on.get(i + "," + j), z = now[i][j], x = X(i), y = Y(j), lit = q !== undefined, picked = sel && sel[0] === i && sel[1] === j;
      const feeds = sel && state.ways.some(([, d]) => (d === "d" ? i === sel[0] - 1 && j === sel[1] - 1 : d === "u" ? i === sel[0] - 1 && j === sel[1] : i === sel[0] && j === sel[1] - 1));
      out.push(`<g class="pin${lit ? " on" : ""}${picked ? " sel" : ""}${feeds ? " feed" : ""}" data-at="${i},${j}">`, S(k.cylinder(x, y, 3.3, 1.6, Math.max(0.2, z - 1.6), P, 18), { tone: lit ? "hi" : "mid", crease: "none" }), S(k.cylinder(x, y, 5, z, 2, P, 22), { tone: lit ? "hi" : "mid", lit }), `</g>`);
      // The cord to the farther pin is drawn just after the nearer one, so nearer pins still cover it.
      if (lit && q < state.path.length - 1) out.push(`<path class="cord" d="${k.pathOf([at(tip(state.path[q])), at(tip(state.path[q + 1]))])}"/>`);
    }
    pins.innerHTML = out.join("");
  }
  function drawOver() {
    const n = state.path.length - 1;
    let html = "";
    if (sel) { const z = now[sel[0]][sel[1]] + 2; html += S(k.slabOf({ x: -25.5, y: 164, w: 16, d: 14, r: 1.6 }, z - 2, 3, P, 3, 0.4), { tone: "hi", lit: true }); }
    if (n > 0 && fall <= 0) { const u = clamp(n - roll, 0, n), q = Math.min(n - 1, Math.floor(u)), f = u - q, [a, b] = [state.path[q], state.path[q + 1]].map(([i, j]) => [X(i), Y(j), now[i][j] + 2]); html += ballAt(a.map((v, c) => v + (b[c] - v) * f)); }
    over.innerHTML = html;
  }
  function tick(dt, calm) {
    if (!state) return false;
    if (fall > 0) {
      fall = calm ? 0 : fall - dt;
      const age = layout.time - fall;
      for (let i = 0; i <= layout.m; i++) for (let j = 0; j <= layout.n; j++) { const goal = Z(state.S[i][j]), late = (i + j) * 0.055; if (fall <= 0) now[i][j] = goal; else if (age > late) now[i][j] += (goal - now[i][j]) * (1 - Math.exp(-dt / 0.11)); }
      drawPins(); roll = calm ? state.path.length - 1 : -0.8;
    } else if (!calm) { roll += dt * 1.7; if (roll > state.path.length + 0.4) roll = -0.8; }
    drawOver();
    return !calm;
  }
  const choose = (i, j) => { sel = [i, j]; state.ways = state.waysAt(i, j); drawPins(); drawOver(); };
  pins.addEventListener("click", (e) => { const g = e.target.closest("[data-at]"); if (g) onPick(...g.dataset.at.split(",").map(Number)); });
  return {
    pick: choose,
    set(V, U, w, r, waysAt) {
      const m = V.length, n = U.length, flat = r.S.flat(), low = Math.min(0, ...flat), high = Math.max(1, ...flat);
      const same = layout && layout.m === m && layout.n === n;
      layout = { V, W: U, m, n, low, high, unit: Math.min(11, 88 / (high - low)), gx: SPAN / m, gy: SPAN / n, whole: high - low > 12, time: 0.7 + (m + n) * 0.055 };
      state = { ...r, w, waysAt, ways: [] };
      if (!same) now = r.S.map((row) => row.map(() => 4));
      fall = layout.time; drawDeck(); drawPins(); run();
    },
  };
}

// 2. The torsion shaft: one rocker per letter, sprung to its neighbours.
export function rockerShaft(root, onLetter) {
  const COUNT = 18, STEP = 17, W = 960, H = 490, LEN = COUNT * STEP, AXLE = 43;
  const base = { x: -26, y: -46, w: LEN + 52, d: 112, r: 9 };
  const P = k.fitProjection([...k.boxCorners(base, -18, 0), [-14, 0, 66], [0, -26, 62]], W, H, { pad: 12, azimuth: 60, elevation: 30 });
  let state = null, tilt = Array(COUNT).fill(0), speed = Array(COUNT).fill(0), flag = Array(COUNT).fill(0);
  const { svg, run } = mount(root, W, H, t("A row of eighteen see-saw rockers on one long shaft, one for each DNA letter. Coil springs join neighbouring rockers. A rocker tips towards the reader when its letter probably lies in a CG-rich island. A row of pegs in front shows the single best labelling."), tick);
  const xOf = (i) => i * STEP + STEP / 2;
  const rail = (y, h) => {
    const plan = { x: -6, y, w: LEN + 12, d: 9, r: 1.5 };
    return S(k.slabOf(plan, 0, h, P, 3, 0.6), { tone: "mid", inner: L(k.sideSeam(plan, 3, P, 3), { tone: "faint" }) }) + S(k.slabOf({ x: -4, y: y + 2, w: LEN + 8, d: 5, r: 1 }, h, 1.2, P, 3), { tone: "lo" });
  };
  const block = (x) => {
    const x0 = x - 5, x1 = x + 5, trap = [[-15, 6], [15, 6], [9, 52], [6, 55], [-6, 55], [-9, 52]];
    return S(k.slabOf({ x: x0 - 3, y: -21, w: 16, d: 42, r: 2 }, 0, 6, P, 4, 0.6), { tone: "mid" }) + screw(P, x, -17, 6, 1.8) + S(prismX(trap, x0, x1, P), { tone: "mid" }) + L(k.sideRing([x1, 0, AXLE], 8, "x", P, 32), { tone: "hi" }) + L(k.sideRing([x1, 0, AXLE], 5.6, "x", P, 28), { tone: "lo" }) + S(prismX(circleYZ(0, AXLE, 4), x1, x1 + 4, P), { tone: "mid" }) + D([0, 1, 2, 3].map((q) => k.iso([x1, 7 * Math.cos(q * 1.571 + 0.785), AXLE + 7 * Math.sin(q * 1.571 + 0.785)], P)), { size: 0.7 }) + L([-10, 10].map((y) => k.sideRing([x1, y, 12], 1.6, "x", P, 12)).join(""), { tone: "lo" }) + screw(P, x, 17, 6, 1.8);
  };
  svg.innerHTML = `<g></g><g></g><g></g><g></g>`;
  const [back, moving, front, pegs] = svg.children;
  back.innerHTML = plate(P, base, 11, 7) + rail(-32, 22) + block(-13);
  function drawFront() {
    let out = block(LEN + 13) + rail(23, 22);
    state.X.forEach((c, i) => {
      const x = xOf(i), face = [[x - 7, 5], [x + 7, 5], [x + 7, 20], [x - 7, 20]].map(([a, z]) => k.iso([a, 32, z], P));
      out += `<g class="key" data-i="${i}"><path class="iso-fill window" d="${k.pathOf(face, true)}"/>${L(k.pathOf(face, true), { tone: "lo" })}${letter(k.sideMatrix([x, 32], 8, P, "left"), c, 12.5)}</g>`;
    });
    const s = { x: -8, y: 52, w: LEN + 16, d: 7, r: 1 };
    out += strip(P, s, 0, STEP / 4, 4, [2, 4.4]);
    front.innerHTML = out;
  }
  const turn = (t) => ([y, z]) => [y * Math.cos(t) + z * Math.sin(t), AXLE - y * Math.sin(t) + z * Math.cos(t)];
  function draw() {
    const stiff = Math.abs(2 * state.stay - 1), out = [];
    for (let i = 0; i < COUNT; i++) {
      const x = xOf(i), R = turn(tilt[i]), box = (y0, y1, z0, z1) => [[y0, z0], [y1, z0], [y1, z1], [y0, z1]].map(R), on = tilt[i] > 0;
      const from = i ? x - STEP + 5.4 : -8, c = k.coil(from, x - 5.4, [0, AXLE], 4.6, i ? 4 : 3, "x", P, 14);
      const wire = (d) => `<path class="iso-line spring" d="${d}" style="stroke-width:${(0.5 + stiff * 1.9).toFixed(2)}"/>`;
      out.push(wire(c.back), S(prismX(circleYZ(0, AXLE, 1.9, 12), from, x - 5.4, P), { tone: "mid", crease: "none" }), wire(c.front));
      out.push(S(prismX(box(-25, -18, 1.4, 7), x - 5, x + 5, P), { tone: on ? "mid" : "hi" }));
      out.push(S(prismX(box(-27, 27, -1.6, 1.4), x - 3.6, x + 3.6, P), { tone: "hi", lit: on }));
      out.push(S(prismX(circleYZ(0, AXLE, 4.4, 20), x - 5.4, x + 5.4, P), { tone: "mid" }), L(k.sideRing([x + 5.4, 0, AXLE], 1.9, "x", P, 16), { tone: "lo" }));
      out.push(`<g class="${on ? "island" : ""}">${S(prismX(box(18, 25, 1.4, 7), x - 5, x + 5, P), { tone: "hi", lit: on })}</g>`);
      const mark = [R([21.5, 7]), R([21.5, 13])];
      out.push(L(k.segment([x, ...mark[0]], [x, ...mark[1]], P), { tone: "hi", free: true }), D([k.iso([x, ...mark[1]], P)], { size: 1.3, tone: "hi" }));
    }
    moving.innerHTML = out.join("");
    pegs.innerHTML = Array.from({ length: COUNT }, (_, i) => { const x = xOf(i); return S(k.cylinder(x, 44, 4.6, 0, 1.4, P, 22), { tone: "lo" }) + `<g class="${flag[i] > 0.5 ? "island" : ""}">${S(k.cylinder(x, 44, 3, 1.4, 0.8 + 6.4 * flag[i], P, 18), { tone: "hi", lit: flag[i] > 0.5 })}</g>`; }).join("");
  }
  function tick(dt, calm) {
    if (!state) return false;
    let busy = false;
    for (let i = 0; i < COUNT; i++) {
      const goal = (state.post[i] - 0.5) * 0.92, up = state.path[i] === 0 ? 1 : 0;
      if (calm) { tilt[i] = goal; speed[i] = 0; flag[i] = up; continue; }
      for (let q = 0; q < 4; q++) { speed[i] += ((goal - tilt[i]) * 90 - speed[i] * 11) * dt / 4; tilt[i] += speed[i] * dt / 4; }
      flag[i] += (up - flag[i]) * (1 - Math.exp(-dt / 0.12));
      if (Math.abs(goal - tilt[i]) > 4e-4 || Math.abs(speed[i]) > 4e-4 || Math.abs(up - flag[i]) > 4e-3) busy = true; else { tilt[i] = goal; speed[i] = 0; flag[i] = up; }
    }
    draw();
    return busy;
  }
  front.addEventListener("click", (e) => { const g = e.target.closest("[data-i]"); if (g) onLetter(+g.dataset.i); });
  return { set(X, stay, r) { state = { X, stay, ...r }; drawFront(); draw(); run(); } };
}

// 3. The seed comb: teeth for the 1s of a seed, holes for matching columns, standing pins for mismatches.
export function seedComb(root, onStep) {
  const N = 64, STEP = 5.2, W = 1040, H = 460, LEN = N * STEP, TOP = 15, PIN = 9.5, TOOTH = 17, UP = 12;
  const base = { x: -34, y: -48, w: LEN + 68, d: 104, r: 9 };
  const P = k.fitProjection([...k.boxCorners(base, -18, 0), [10, 0, 92]], W, H, { pad: 12, azimuth: 62, elevation: 30 });
  let state = null, pos = 0, drop = 0, speed = 0, hold = 0, cells = [], auto = true, goal = 0;
  const { svg, run } = mount(root, W, H, t("A comb on a carriage slides along a block of 64 columns. Matching columns are open holes and mismatches are standing pins. When every tooth of the comb is over a hole, the comb drops in and that position is a seed hit."), tick);
  svg.innerHTML = `<g></g><g></g><g></g><g></g><g></g>`;
  const [back, behind, row, ahead, flags] = svg.children;
  const railPlan = (y) => ({ x: -20, y, w: LEN + 40, d: 7, r: 1 });
  const rail = (y) => S(k.slabOf(railPlan(y), 0, 5, P, 3, 0.5), { tone: "mid" }) + [-14, LEN / 2, LEN + 14].map((x) => screw(P, x, y + 3.5, 5, 1.5)).join("");
  const stop = (x) => S(k.slabOf({ x: x - 4, y: -36, w: 8, d: 72, r: 1.5 }, 0, 9, P, 3, 0.6), { tone: "mid" }) + screw(P, x, -29, 9, 1.8) + screw(P, x, 29, 9, 1.8);
  const block = { x: -5, y: -10, w: LEN + 10, d: 20, r: 1.5 };
  const xOf = (i) => i * STEP + STEP / 2;
  function drawBack() {
    let out = plate(P, base, 11, 7) + stop(-24) + rail(-35);
    out += S(k.slabOf(block, 0, TOP, P, 3, 0.8), { tone: "mid", inner: L(k.sideSeam(block, 4, P, 3), { tone: "faint" }) });
    let marks = "";
    for (let i = 0; i <= N; i += 8) marks += k.segment([i * STEP, 10, 4], [i * STEP, 10, i % 16 ? 8 : 11], P);
    out += L(marks, { tone: "mid", free: "end" });
    cells = state.A.map((ok, i) => {
      const plan = { x: xOf(i) - 1.7, y: -5.5, w: 3.4, d: 11, r: 0.8 };
      return ok ? `<path class="hole" d="${k.planOutline(plan, TOP, P, 3)}"/>` : S(k.slabOf(plan, TOP, PIN, P, 2), { tone: "hi", crease: "lo" });
    });
    back.innerHTML = out;
  }
  function drawFlags() {
    const s = { x: -4, y: 43, w: LEN + 8, d: 7, r: 1 };
    let out = strip(P, s, 0, STEP * 2, 4, [2, 4.2]);
    for (const h of state.hits) out += `<g class="island">${S(k.cylinder(xOf(h), 38, 2.5, 0, 8, P, 16), { tone: "hi", lit: true })}</g>`;
    flags.innerHTML = out;
  }
  function draw() {
    const n = state.seed.length, x0 = pos * STEP, x1 = x0 + n * STEP, mid = (x0 + x1) / 2, foot = TOP + UP - drop, spine = foot + TOOTH, beam = TOP + UP + TOOTH + 20;
    const shoe = (y) => S(k.slabOf({ x: mid - 11, y: y - 2, w: 22, d: 11, r: 1.5 }, 5, 7, P, 3, 0.6), { tone: "mid" }) + L([mid - 7, mid + 7].map((x) => k.ring(x, y + 1, 1.2, 12, P, 12)).join(""), { tone: "lo" });
    const post = (y) => S(k.slabOf({ x: mid - 4, y, w: 8, d: 7, r: 1 }, 12, beam - 12, P, 3, 0.4), { tone: "mid" });
    behind.innerHTML = shoe(-35) + post(-35);
    const items = cells.map((svg, i) => [xOf(i), svg]);
    [...state.seed].forEach((c, i) => {
      if (c === "0") return;
      const x = x0 + xOf(i), z = Math.max(foot, TOP);
      const sitting = foot < TOP + PIN && !state.A[Math.round(pos) + i];
      items.push([x + 0.05, `<g class="tooth${sitting ? " bad" : ""}">${S(k.slabOf({ x: x - 1.4, y: -4.4, w: 2.8, d: 8.8, r: 0.6 }, z, spine - z, P, 2), { tone: "hi", lit: true, crease: "none" })}</g>`]);
    });
    row.innerHTML = items.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
    const plan = { x: x0 - 1, y: -6.5, w: x1 - x0 + 2, d: 13, r: 1.5 };
    let out = S(k.slabOf(plan, spine, 6, P, 3, 0.6), { tone: "hi", lit: true, inner: L(k.sideSeam(plan, spine + 2, P, 3), { tone: "faint" }) });
    out += D([...state.seed].map((c, i) => (c === "1" ? k.iso([x0 + xOf(i), 0, spine + 6], P) : null)).filter(Boolean), { size: 1.1, tone: "hi" });
    out += S(k.cylinder(mid, 0, 6, spine + 6, 2, P, 28), { tone: "mid" });
    const zs = [spine + 8, beam], rings = 7;
    out += S(k.cylinder(mid, 0, 2, spine + 8, beam - spine - 8, P, 16), { tone: "mid", crease: "none" });
    out += L(Array.from({ length: rings }, (_, q) => k.sideArc(mid, 0, 4.2, zs[0] + ((zs[1] - zs[0]) * (q + 0.5)) / rings, P, 18)).join(""), { tone: "mid", className: "coil" });
    out += shoe(28) + post(28);
    const bar = { x: mid - 6, y: -38, w: 12, d: 76, r: 2 };
    out += S(k.slabOf(bar, beam, 6, P, 4, 0.7), { tone: "mid", inner: L(k.sideSeam(bar, beam + 2, P, 4), { tone: "faint" }) }) + [-31, 31].map((y) => screw(P, mid, y, beam + 6, 1.8)).join("");
    out += S(k.cylinder(mid, 0, 7, beam + 6, 6, P, 32, 0.6), { tone: "hi" }) + L(k.knurl(mid, 0, 7, beam + 6, beam + 12, 34, P), { tone: "lo" }) + S(k.cylinder(mid, 0, 1.8, beam + 12, 12 - Math.min(11, drop / 3), P, 14), { tone: "mid" });
    // The front rail lies under the shoe, so it goes down first.
    ahead.innerHTML = rail(28) + out + stop(LEN + 24);
  }
  const depthAt = (i) => (state.hits.includes(i) ? UP + 8 : UP - PIN);
  function tick(dt, calm) {
    if (!state) return false;
    const last = N - state.seed.length;
    if (auto && !calm) {
      if (hold > 0) { hold -= dt; if (hold <= 0) { goal = pos >= last ? 0 : Math.round(pos) + 1; } }
    }
    const arrived = Math.abs(goal - pos) < 0.02;
    if (calm) { pos = goal; drop = depthAt(goal); }
    else {
      const seat = arrived ? depthAt(goal) : 0;
      drop += clamp(seat - drop, -dt * 150, dt * 110);
      if (drop < 0.5 || arrived) pos += clamp(goal - pos, -dt * (Math.abs(goal - pos) > 3 ? 60 : 16), dt * (Math.abs(goal - pos) > 3 ? 60 : 16));
      if (Math.abs(goal - pos) < 0.02) { pos = goal; if (Math.abs(depthAt(goal) - drop) < 0.01 && hold <= 0) hold = state.hits.includes(goal) ? 0.75 : 0.05; }
    }
    draw(); onStep(Math.round(pos), auto);
    return !calm && (auto || pos !== goal || Math.abs(drop - depthAt(goal)) > 0.01);
  }
  return {
    set(seed, A) { const hits = hitsOf(seed, A); state = { seed, A, hits }; goal = clamp(goal, 0, N - seed.length); pos = Math.min(pos, N - seed.length); drawBack(); drawFlags(); draw(); run(); return hits; },
    go(i) { auto = false; hold = 0; goal = i; run(); },
    play(on) { auto = on; hold = on ? 0.05 : 0; run(); },
  };
}

// 4. The gel tank: DNA fragments pulled through a slab of gel. Small ones run further.
export const travel = (size, time) => Math.max(0, (150 - 41 * Math.log10(size)) * time * 2.15);
export function gelTank(root) {
  const W = 960, H = 620, GEL = { x: 6, y: 12, w: 150, d: 126, r: 1.5 }, TOP = 15, LANES = 7;
  const base = { x: -46, y: -26, w: 290, d: 202, r: 9 }, tank = { x: -28, y: -8, w: 218, d: 166 };
  const P = k.fitProjection([...k.boxCorners(base, -18, 0), [0, 0, 44], [210, 0, 52]], W, H, { pad: 12, azimuth: 52, elevation: 40 });
  let state = null, time = 0, goal = 1;
  const { svg, run } = mount(root, W, H, t("A gel tank with an electrode at each end and a power box. DNA fragments start in wells at the left of the gel slab and run to the right. Each lane shows one digest as a row of bands, with the smallest fragments furthest along."), tick);
  svg.innerHTML = `<g></g><g class="bands"></g><g></g><g></g>`;
  const [back, bands, dye, front] = svg.children;
  const laneY = (i) => GEL.y + 9 + (i + 0.5) * ((GEL.d - 18) / LANES), at = (p) => k.iso(p, P);
  const wall = (plan, h) => S(k.slabOf({ r: 0.8, ...plan }, 0, h, P, 2, 0.5), { tone: "mid", inner: L(k.sideSeam({ r: 0.8, ...plan }, 4, P, 2), { tone: "faint" }) });
  const rod = (x, tone) => {
    const y0 = tank.y + 6, y1 = tank.y + tank.d - 6;
    let out = [y0, y1].map((y) => S(k.slabOf({ x: x - 4, y: y - 4, w: 8, d: 8, r: 1 }, 5, 19, P, 2, 0.4), { tone: "mid" })).join("");
    out += `<path class="iso-line wire ${tone}" d="${k.segment([x, y0 + 4, 20], [x, y1 - 4, 20], P)}"/>`;
    return out;
  };
  const cable = (points, tone) => { const p = points.map(at); return `<path class="iso-line wire ${tone}" d="${k.pathOf(p)}"/>` + D([p[0], p.at(-1)], { size: 1.8, tone: "hi" }); };
  const post = (x, y, tone) => S(k.cylinder(x, y, 5, 0, 4, P, 24), { tone: "mid" }) + `<g class="${tone}">${S(k.cylinder(x, y, 3.6, 4, 8, P, 22), { tone: "hi", lit: true })}</g>` + L(k.knurl(x, y, 3.6, 4, 12, 18, P), { tone: "lo" });
  function drawBack() {
    let out = plate(P, base, 11, 7);
    out += cable([[198, 78, 0.4], [198, -19, 0.4], [-14, -19, 0.4], [-14, -8, 27]], "neg");
    out += strip(P, { x: -30, y: 163, w: 222, d: 6, r: 1 }, 0, 4, 5, [2, 4]);
    out += wall({ x: tank.x, y: tank.y, w: tank.w, d: 4 }, 27) + wall({ x: tank.x, y: tank.y + 4, w: 4, d: tank.d - 8 }, 27);
    const inside = { x: tank.x + 4, y: tank.y + 4, w: tank.w - 8, d: tank.d - 8, r: 0.5 };
    out += `<path class="buffer" d="${k.planOutline(inside, 5, P, 2)}"/>` + L(k.planOutline(inside, 5, P, 2), { tone: "lo" });
    out += rod(tank.x + 12, "neg");
    const tray = { x: GEL.x - 5, y: GEL.y - 5, w: GEL.w + 10, d: GEL.d + 10, r: 2 };
    out += S(k.slabOf(tray, 5, 3, P, 3, 0.5), { tone: "mid" }) + S(k.slabOf(GEL, 8, TOP - 8, P, 3, 0.6), { tone: "hi", inner: L(k.sideSeam(GEL, 11, P, 3), { tone: "faint" }) });
    let lines = "";
    for (let i = 1; i < LANES; i++) { const y = GEL.y + 9 + i * ((GEL.d - 18) / LANES); lines += k.lineOnTop([GEL.x, y], [GEL.x + GEL.w, y], TOP, P); }
    out += L(lines, { tone: "faint" });
    for (let i = 0; i < LANES; i++) out += `<path class="hole" d="${k.planOutline({ x: GEL.x + 12, y: laneY(i) - 6, w: 3, d: 12, r: 0.6 }, TOP, P, 2)}"/>` + k.faceTextSvg(k.topMatrix([GEL.x + 9, laneY(i) + 2], TOP, P, "y"), i ? String(i) : "L", { size: 6, tone: "hi", anchor: "middle" });
    back.innerHTML = out;
  }
  function drawFront() {
    let out = rod(tank.x + tank.w - 12, "pos");
    out += wall({ x: tank.x, y: tank.y + tank.d - 4, w: tank.w - 4, d: 4 }, 13) + wall({ x: tank.x + tank.w - 4, y: tank.y + 4, w: 4, d: tank.d - 4 }, 13);
    // The power box, with a cable to each electrode.
    const box = { x: 203, y: -14, w: 34, d: 64, r: 3 };
    out += S(k.slabOf(box, 0, 30, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(box, 5, P, 4) + k.sideSeam(box, 26, P, 4), { tone: "faint" }) });
    out += L(k.planOutline(k.insetPlan(box, 3), 30, P, 4), { tone: "faint" }) + k.corners(box, 5).map(([x, y]) => screw(P, x, y, 30, 1.4)).join("");
    out += S(k.cylinder(220, 6, 7, 30, 5, P, 32, 0.5), { tone: "hi" }) + L(k.knurl(220, 6, 7, 30, 35, 34, P), { tone: "lo" }) + L(k.lineOnTop([220, 6], [226, 2], 35, P), { tone: "hi" });
    const win = [[237, 24, 11], [237, -8, 11], [237, -8, 23], [237, 24, 23]].map(at);
    out += `<path class="iso-fill window" d="${k.pathOf(win, true)}"/>` + L(k.pathOf(win, true), { tone: "mid" }) + `<text class="iso-face-text" data-tone="hi" transform="${k.sideMatrix([237, 8], 13, P, "right")}" font-size="9" text-anchor="middle">100 V</text>`;
    out += L(k.planOutline({ x: 208, y: 36, w: 24, d: 8, r: 1 }, 30, P, 3), { tone: "lo" });
    out += cable([[214, 50, 8], [214, 60, 0.4], [214, 74, 0.4]], "neg") + cable([[226, 50, 8], [226, 104, 0.4], [218, 104, 0.4]], "pos");
    out += cable([[210, 78, 0.4], [198, 78, 0.4]], "neg") + cable([[210, 104, 0.4], [199, 104, 0.4], [199, 148, 0.4], [190, 148, 13]], "pos");
    out += post(214, 78, "neg") + post(214, 104, "pos");
    front.innerHTML = out;
  }
  function drawBands() {
    let out = "";
    state.lanes.forEach((sizes, i) => {
      const seen = new Map();
      for (const s of sizes) seen.set(s, (seen.get(s) || 0) + 1);
      for (const [size, copies] of [...seen].sort((a, b) => b[0] - a[0])) {
        const x = GEL.x + 14 + travel(size, time);
        if (x > GEL.x + GEL.w - 3) continue;
        const plan = { x, y: laneY(i) - 6, w: 3.4, d: 12, r: 1.4 };
        out += `<path class="band${i ? "" : " ladder"}" style="opacity:${Math.min(1, 0.28 + (size * copies) / (i ? 620 : 900)).toFixed(2)}" d="${k.planOutline(plan, TOP, P, 3)}"/>`;
      }
    });
    bands.innerHTML = out;
    const x = GEL.x + 14 + travel(60, time);
    dye.innerHTML = x < GEL.x + GEL.w - 3 ? `<path class="dye" d="${Array.from({ length: LANES }, (_, i) => k.planOutline({ x, y: laneY(i) - 6, w: 4, d: 12, r: 1.4 }, TOP, P, 3)).join("")}"/>` : "";
  }
  function tick(dt, calm) {
    if (!state) return false;
    time = calm || Math.abs(goal - time) < 0.004 ? goal : time + Math.sign(goal - time) * Math.min(Math.abs(goal - time), dt * 0.42);
    drawBands();
    return time !== goal;
  }
  drawBack(); drawFront();
  return { set(lanes, to, restart) { state = { lanes }; goal = to; if (restart) time = 0; drawBands(); run(); } };
}

// 5. The read rack: sequencing reads lie in tracks over their reference, and a reading frame counts one column.
export function readRack(root, onPick) {
  const N = PILE_REF.length, STEP = 14, ROW = 12.5, W = 1040, H = 640, LEN = N * STEP, ROWS = READS.length, DEEP = ROWS * ROW, FRONT = DEEP + 8;
  const base = { x: -40, y: -34, w: LEN + 80, d: DEEP + 124, r: 9 };
  const P = k.fitProjection([...k.boxCorners(base, -18, 0), [0, -20, 40]], W, H, { pad: 12, azimuth: 58, elevation: 47 });
  const xOf = (c) => (c + 0.5) * STEP, yOf = (r) => r * ROW + 1, Z = 6, TALL = 5;
  let state = null, pos = 0, lift = 0, tall = [0, 0, 0, 0], frame = null;
  const { svg, run } = mount(root, W, H, t("A rack of sequencing reads. Each bar is one read, lying in its own track above the place where it fits on the reference at the front. A frame slides along the rack, and four pins on its front show how many reads have A, C, G or T in that column."), tick);
  svg.innerHTML = `<g></g><g></g><g></g><g></g>`;
  const [back, behind, rows, front] = svg.children;
  const railPlan = (y) => ({ x: -22, y, w: LEN + 44, d: 7, r: 1 }), BACK = -22, FORE = FRONT + 32;
  const rail = (y) => S(k.slabOf(railPlan(y), 0, 5, P, 3, 0.5), { tone: "mid" }) + [-16, LEN / 3, (LEN * 2) / 3, LEN + 16].map((x) => screw(P, x, y + 3.5, 5, 1.5)).join("");
  const comb = (x) => { // the slotted side bars that hold the tracks
    const plan = { x: x - 3, y: -3, w: 6, d: DEEP + 4, r: 1 };
    return S(k.slabOf(plan, 0, 4, P, 3, 0.5), { tone: "mid" }) + L(Array.from({ length: ROWS - 1 }, (_, i) => k.lineOnTop([x - 3, yOf(i + 1) - 2], [x + 3, yOf(i + 1) - 2], 4, P)).join(""), { tone: "lo" });
  };
  const key = (r) => `${r.start}${r.back}`;
  const twin = READS.map((r, i) => READS.findIndex((q) => key(q) === key(r)) < i);
  function bar(r, i) {
    const y = yOf(i), x0 = r.start * STEP + 1, x1 = x0 + SPAN * STEP - 2, m = y + 4.2, up = twin[i] ? lift : 0, z = Z + up * 26, plan = { x: x0, y, w: x1 - x0, d: 8.4, r: 1.4 };
    let out = S(k.slabOf(plan, z, TALL, P, 3, 0.6), { tone: "hi", inner: L(k.sideSeam(plan, z + 1.8, P, 3), { tone: "faint" }) });
    for (let c = r.start; c < r.start + SPAN; c++) {
      const alt = r.alts[c];
      if (c > r.start) out += L(k.lineOnTop([c * STEP, y], [c * STEP, y + 8.4], z + TALL, P), { tone: "faint" });
      if (alt) out += `<path class="odd" d="${k.planOutline({ x: c * STEP + 1.6, y: y + 0.9, w: STEP - 3.2, d: 6.6, r: 1 }, z + TALL, P, 2)}"/>`;
      out += letter(k.topMatrix([xOf(c), m + 2.9], z + TALL, P), alt ?? PILE_REF[c], 8.6);
    }
    return `<g class="read ${r.back ? "rev" : "fwd"}" data-r="${i}"${up ? ` opacity="${1 - up}"` : ""}>${out}</g>`;
  }
  function drawBack() {
    let out = plate(P, base, 11, 7) + rail(BACK) + comb(-9) + comb(LEN + 9);
    // Tracks: thin rods from comb to comb, one under each read.
    out += READS.map((_, i) => S(k.slabOf({ x: -6, y: yOf(i) + 2.6, w: LEN + 12, d: 3, r: 0.6 }, 0, 2.4, P, 2), { tone: "lo", crease: "none" })).join("");
    back.innerHTML = out;
    const plan = { x: -4, y: FRONT, w: LEN + 8, d: 17, r: 1.5 };
    let key = S(k.slabOf(plan, 0, 11, P, 3, 0.8), { tone: "mid", inner: L(k.sideSeam(plan, 3, P, 3), { tone: "faint" }) });
    for (let c = 0; c < N; c++) {
      const box = { x: c * STEP + 1, y: FRONT + 2, w: STEP - 2, d: 13, r: 1.2 };
      key += `<g class="key" data-c="${c}"><path class="iso-fill window" d="${k.planOutline(box, 11, P, 2)}"/>${L(k.planOutline(box, 11, P, 2), { tone: "lo" })}${letter(k.topMatrix([xOf(c), FRONT + 12.6], 11, P), PILE_REF[c], 11.5)}</g>`;
    }
    frame = key + strip(P, { x: -4, y: FRONT + 21, w: LEN + 8, d: 6, r: 1 }, 0, STEP / 2, 2, [1.8, 3.6]);
  }
  const drawRows = () => { rows.innerHTML = READS.map((r, i) => (twin[i] && lift > 0.99 ? "" : bar(r, i))).join(""); };
  function drawFrame() {
    const x = (pos + 0.5) * STEP, wide = STEP / 2 + 1, deck = 12;
    const shoe = (y) => S(k.slabOf({ x: x - 13, y: y - 2, w: 26, d: 11, r: 1.5 }, 5, 7, P, 3, 0.6), { tone: "mid" }) + screw(P, x - 9.5, y + 3.5, 12, 1.4) + screw(P, x + 9.5, y + 3.5, 12, 1.4);
    behind.innerHTML = shoe(BACK);
    // Two bars leave a slot exactly one letter wide.
    let out = frame + rail(FORE) + shoe(FORE);
    const slot = (dx) => { const plan = { x: x + dx - 1.6, y: BACK - 1, w: 3.2, d: FORE - BACK + 9, r: 1 }; return S(k.slabOf(plan, deck, 2, P, 3, 0.4), { tone: "hi", lit: true }); };
    out += slot(-wide) + slot(wide);
    // The lead screw that drives the carriage, with a hand wheel at the near end.
    const sy = FORE + 15, bearing = (bx) => S(prismX([[sy - 5, 0], [sy + 5, 0], [sy + 5, 7], [sy + 3, 10], [sy - 3, 10], [sy - 5, 7]], bx - 4, bx + 4, P), { tone: "mid" });
    out += bearing(-16) + S(prismX(circleYZ(sy, 5.5, 2), -12, LEN + 12, P), { tone: "mid", crease: "none" });
    out += L(Array.from({ length: 62 }, (_, i) => { const tx = -9 + i * 4.4; return k.segment([tx, sy + 1.95, 5.9], [tx + 1.2, sy + 0.5, 7.4], P); }).join(""), { tone: "lo", free: true });
    out += S(prismX(circleYZ(sy, 5.5, 4.6, 24), x - 9, x + 9, P), { tone: "mid" });
    out += bearing(LEN + 16) + S(prismX(circleYZ(sy, 9, 9, 32), LEN + 21, LEN + 25, P), { tone: "hi" }) + S(prismX(circleYZ(sy, 9, 3, 18), LEN + 25, LEN + 28, P), { tone: "mid" });
    // The counter: four pins, one per letter, as tall as the count.
    const y = FORE + 24, plan = { x: x - 36, y: y - 1, w: 72, d: 24, r: 2 };
    out += S(k.slabOf(plan, 0, 7, P, 4, 0.7), { tone: "mid", inner: L(k.sideSeam(plan, 3, P, 4), { tone: "faint" }) });
    [..."ACGT"].forEach((c, i) => {
      const px = x - 27 + i * 18, h = tall[i] * 3.4, odd = c !== PILE_REF[Math.round(pos)];
      out += S(k.cylinder(px, y + 5.5, 5, 7, 1.4, P, 24), { tone: "mid" });
      if (h > 0.4) out += S(k.cylinder(px, y + 5.5, 3.6, 8.4, h, P, 22, 0.5), { tone: "hi", lit: odd }) + L(Array.from({ length: Math.max(0, Math.round(tall[i]) - 1) }, (_, q) => k.sideArc(px, y + 5.5, 3.6, 8.4 + (q + 1) * 3.4, P, 16)).join(""), { tone: "lo" });
      out += letter(k.topMatrix([px, y + 20.5], 7, P), c, 10);
    });
    front.innerHTML = out;
  }
  function tick(dt, calm) {
    if (!state) return false;
    const go = (a, b, v) => (calm ? b : a + (b - a) * (1 - Math.exp(-dt * v)));
    const near = (a, b, e) => (Math.abs(a - b) < e ? b : a);
    pos = near(go(pos, state.c, 12), state.c, 0.004);
    tall = tall.map((v, i) => near(go(v, state.counts[i], 10), state.counts[i], 0.02));
    const want = state.unique ? 1 : 0;
    if (lift !== want) { lift = near(go(lift, want, 7), want, 0.01); drawRows(); }
    drawFrame();
    return !calm && (pos !== state.c || lift !== want || tall.some((v, i) => v !== state.counts[i]));
  }
  svg.addEventListener("click", (e) => { const g = e.target.closest("[data-c]"); if (g) return onPick(+g.dataset.c); });
  drawBack(); drawRows();
  return { set(c, unique, strands) { const now = column(c, unique); state = { c, unique, counts: [..."ACGT"].map((x) => now.letters[x]) }; root.classList.toggle("strands", strands); run(); if (!frame) drawBack(); drawFrame(); } };
}

// 6. The exposure tower: a mask lets light down on some spots of a DNA chip, and those spots grow by one letter.
export function exposureTower(root, onPick) {
  const W = 1040, H = 800, C = 42, wide = COLS * C, deep = ROWS4 * C, UP = 196, base = { x: -58, y: -52, w: wide + 196, d: deep + 104, r: 10 };
  const P = k.fitProjection([...k.boxCorners(base, -18, 0), ...k.boxCorners({ x: -30, y: -28, w: wide + 60, d: deep + 56 }, UP, 30)], W, H, { pad: 18, azimuth: 52, elevation: 38 });
  const { svg, run } = mount(root, W, H, t("An exposure tower. A mask plate with square windows hangs over a DNA chip of twenty spots. Light falls through the windows, and each spot it reaches grows by one letter. Red lines mark where a lit spot lies beside a dark one."), tick);
  svg.innerHTML = "<g></g><g></g><g></g>";
  const [back, middle, front] = svg.children, at = (i) => [(i % COLS) * C, Math.floor(i / COLS) * C];
  let state = null, drop = 1;
  const post = (x, y) => S(k.cylinder(x, y, 9, 0, 6, P, 24), { tone: "mid" }) + S(k.cylinder(x, y, 4, 6, UP - 10, P, 18), { tone: "mid" }) + S(k.cylinder(x, y, 6.5, UP - 6, 6, P, 22), { tone: "mid" }) + L(k.knurl(x, y, 6.5, UP - 6, UP, 20, P), { tone: "faint" });
  const cap = (x, y) => S(k.cylinder(x, y, 6.5, UP + 6, 9, P, 22, 1), { tone: "mid" }) + L(k.knurl(x, y, 6.5, UP + 6, UP + 14, 20, P), { tone: "faint" });
  const X0 = -22, X1 = wide + 22, Y0 = -20, Y1 = deep + 20;
  function drawBack() {
    const bed = { x: -14, y: -12, w: wide + 28, d: deep + 24, r: 5 };
    let out = plate(P, base, 11, 7) + post(X0, Y0) + strip(P, { x: -10, y: deep + 26, w: wide + 20, d: 7, r: 1 }, 0, C / 4, 4, [2, 4]);
    out += S(k.slabOf(bed, 0, 7, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(bed, 3, P, 4), { tone: "faint" }) });
    out += [...k.corners(bed, 6)].map(([x, y]) => screw(P, x, y, 7, 1.6)).join("");
    back.innerHTML = out;
  }
  function bottles() { // four letters in bottles, with the one in use lit
    const x = wide + 98, rack = { x: x - 20, y: -26, w: 40, d: deep + 44, r: 3 };
    let out = S(k.slabOf(rack, 0, 6, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(rack, 3, P, 4), { tone: "faint" }) });
    [..."ACGT"].forEach((c, i) => {
      const y = i * 44 + 2, on = i === state.step % 4;
      out += S(k.cylinder(x, y, 13, 6, 34, P, 30, 1.5), { tone: "hi", lit: on }) + L([12, 18, 24, 30].map((z) => k.sideArc(x, y, 13, z, P, 20)).join(""), { tone: "faint" }) + S(k.cylinder(x, y, 7, 40, 5, P, 24), { tone: "mid" }) + S(k.cylinder(x, y, 9.5, 45, 8, P, 26, 1), { tone: "mid" }) + L(k.knurl(x, y, 9.5, 45, 52, 24, P), { tone: "faint" }) + letter(k.topMatrix([x, y + 4.4], 53, P), c, 13);
    });
    return out;
  }
  function draw() {
    if (!state) return;
    const { layout, step, pick } = state, on = M.lit(layout, step), order = layout.map((_, i) => i).sort((a, b) => k.depthOf([...at(a), 0], P) - k.depthOf([...at(b), 0], P));
    let out = "";
    for (const i of order) {
      const [x, y] = at(i), pad = { x: x + 4, y: y + 4, w: C - 8, d: C - 8, r: 2 }, e = M.embed(layout[i]); let n = 0, top = 10, body = S(k.slabOf(pad, 7, 3, P, 3, 0.4), { tone: "mid", lit: pick === i });
      for (let s = 0; s <= step; s++) if (e[s]) {
        const fresh = s === step, z = top + (fresh ? (1 - drop) * 46 : 0), block = { x: x + 9, y: y + 9, w: C - 18, d: C - 18, r: 2 };
        body += S(k.slabOf(block, z, 9, P, 3, 0.8), { tone: "hi" }) + letter(k.topMatrix([x + C / 2, y + C / 2 + 6], z + 9, P), layout[i][n], 17); n++; if (!fresh || drop === 1) top += 9; else top += 9;
      }
      if (on[i]) { const c = [[8, 8], [C - 8, 8], [C - 8, C - 8], [8, C - 8]].flatMap(([a, b]) => [top, UP].map((z) => k.iso([x + a, y + b, z], P))); body += `<path class="beam" d="${k.pathOf(hull(c), true)}"/>`; }
      out += `<g data-s="${i}" class="spot">${body}</g>`;
    }
    middle.innerHTML = out + post(X0, Y1) + post(X1, Y0) ;
    const mask = { x: -30, y: -28, w: wide + 60, d: deep + 56, r: 5 };
    let f = S(k.slabOf(mask, UP, 6, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(mask, UP + 3, P, 4), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(mask, 4), UP + 6, P), { tone: "faint" });
    layout.forEach((_, i) => { const [x, y] = at(i), w = { x: x + 4, y: y + 4, w: C - 8, d: C - 8, r: 1.5 }; f += `<g data-s="${i}" class="spot"><path class="iso-fill ${on[i] ? "pane" : "shut"}" d="${k.planOutline(w, UP + 6, P, 2)}"/>${L(k.planOutline(w, UP + 6, P, 2), { tone: on[i] ? "mid" : "faint", lit: pick === i })}</g>`; });
    f += M.borders(layout, step).map(([a, b]) => { const [x, y] = at(b); return `<path class="clash" d="${b === a + 1 ? k.lineOnTop([x, y + 3], [x, y + C - 3], UP + 6, P) : k.lineOnTop([x + 3, y], [x + C - 3, y], UP + 6, P)}"/>`; }).join("");
    front.innerHTML = bottles() + S(k.cylinder(X1, Y1, 9, 0, 6, P, 24), { tone: "mid" }) + S(k.cylinder(X1, Y1, 4, 6, UP - 6, P, 18), { tone: "mid" }) + f + cap(X0, Y0) + cap(X1, Y0) + cap(X0, Y1) + cap(X1, Y1);
  }
  function tick(dt, calm) { if (!state) return false; drop = calm ? 1 : drop + (1 - drop) * (1 - Math.exp(-dt * 9)); if (1 - drop < 0.01) drop = 1; draw(); return drop !== 1; }
  svg.addEventListener("click", (e) => { const g = e.target.closest("[data-s]"); if (g) onPick(+g.dataset.s); });
  drawBack();
  return { set(next) { if (!state || next.step !== state.step) drop = 0; state = next; run(); draw(); } };
}
