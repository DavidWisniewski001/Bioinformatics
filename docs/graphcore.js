// Models for the lessons on chapters 3, 7, 9, 10, 12, 13, 18, 19 and 20 of the algorithms book. No drawing here.
import { rng } from "./plantcore.js";
const L4 = "ACGT";

// 1. Proteins that join and leave an assembly line once. Two interact if they are there at the same time.
export const PROTEINS = "ABCDEF", STAY = [[0, 0], [0, 1], [1, 2], [1, 3], [3, 4], [2, 4]];
export const PAIRS = [...PROTEINS].flatMap((_, i) => [...PROTEINS].map((_, j) => [i, j]).filter(([a, b]) => a < b));
export const pairKey = (a, b) => (a < b ? `${a}${b}` : `${b}${a}`);
export const trueLinks = () => new Set(PAIRS.filter(([a, b]) => STAY[a][0] <= STAY[b][1] && STAY[b][0] <= STAY[a][1]).map(([a, b]) => pairKey(a, b)));
export function complexes(links, n = PROTEINS.length) {
  const full = []; const ok = (m) => { for (let a = 0; a < n; a++) if (m >> a & 1) for (let b = a + 1; b < n; b++) if (m >> b & 1 && !links.has(pairKey(a, b))) return false; return true; };
  for (let m = 1; m < 1 << n; m++) if (ok(m)) full.push(m);
  return full.filter((m) => !full.some((q) => q !== m && (q & m) === m));
}
// Orders of the complexes in which every protein stays for one unbroken stretch. Each order and its mirror image count once.
export function orders(links, n = PROTEINS.length) {
  const list = complexes(links, n), out = [];
  const walk = (left, order, gone) => {
    if (!left.length) { if (order.length < 2 || order[0] < order.at(-1)) out.push(order); return; }
    for (const m of left) { if (m & gone) continue; const last = order.at(-1) ?? 0; walk(left.filter((x) => x !== m), [...order, m], gone | (last & ~m)); }
  };
  walk(list, [], 0); return out;
}
export const members = (m, n = PROTEINS.length) => Array.from({ length: n }, (_, i) => i).filter((i) => m >> i & 1);
export const repairs = (links) => PAIRS.map(([a, b]) => pairKey(a, b)).filter((k) => !links.has(k) && orders(new Set([...links, k])).length);

// 2. A gene tree inside the species tree ((A,B),(C,D)).
export const SHAPES = { pairs: [[0, 1], [2, 3]], ladder: [0, [1, [2, 3]]] };
const setOf = (x) => (x.kids ? x.kids.reduce((s, k) => s | setOf(k), 0) : 1 << x.sp);
const prune = (node, keep) => { if (typeof node === "number") return keep >> node & 1 ? { sp: node } : null; const kids = node.map((k) => prune(k, keep)).filter(Boolean); return kids.length > 1 ? { kids } : kids[0] ?? null; };
export function reconcile(shape, leaves) {
  const grow = (s) => (typeof s === "number" ? { sp: leaves[s], leaf: s } : { kids: s.map(grow) }), gene = grow(SHAPES[shape]), species = prune([[0, 1], [2, 3]], setOf(gene));
  const place = (set) => { let at = species, d = 0; for (;;) { const k = at.kids?.find((x) => (setOf(x) & set) === set); if (!k) return { set: setOf(at), d }; at = k; d++; } };
  let dup = 0, loss = 0;
  const go = (g) => { const p = place(setOf(g)); g.to = p; if (!g.kids) return p; const q = g.kids.map(go); g.dup = q.some((x) => x.set === p.set); g.lost = 0; dup += g.dup; for (const x of q) g.lost += g.dup ? x.d - p.d : x.d - p.d - 1; loss += g.lost; return p; };
  go(gene); return { gene, species, dup, loss };
}

// 3. Gene clusters that are nearly the same in every genome.
export const NEAR = ["xBCADExFGH", "HxDBACxEFx", "FGxCADxBHE", "AxCDBGxEHF"], POOL = "ABCDEFGH";
export function bestStretch(genome, X, miss, extra) {
  let best = { cost: miss * X.size, from: 0, to: 0, miss: [...X], extra: [] };
  for (let i = 0; i < genome.length; i++) for (let j = i + 1; j <= genome.length; j++) {
    const part = genome.slice(i, j), has = new Set(part), m = [...X].filter((g) => !has.has(g)), e = [...part].filter((g) => !X.has(g)), cost = miss * m.length + extra * e.length;
    if (cost < best.cost) best = { cost, from: i, to: j, miss: m, extra: e };
  }
  return best;
}
export const nearCost = (X, miss, extra) => NEAR.reduce((s, g) => s + bestStretch(g, X, miss, extra).cost, 0);
export function bestSet(size, miss, extra) {
  let best = null; for (let m = 0; m < 256; m++) { const X = new Set([...POOL].filter((_, i) => m >> i & 1)); if (X.size !== size) continue; const c = nearCost(X, miss, extra); if (!best || c < best.cost) best = { X, cost: c }; } return best;
}

// 4. Tiling a genome: disjoint tiles of low to high length, with the largest total weight.
export const START = "1111011100110111111001110110000111101111"; // 1 = unique, 0 = repeat, 100 letters each
export function tile(cells, low, high, bridge = true) {
  const n = cells.length, sum = [0]; for (const c of cells) sum.push(sum.at(-1) + (c ? 1 : bridge ? -1 : -1e6));
  const best = Array(n + 1).fill(0), from = Array(n + 1).fill(-1);
  for (let i = 1; i <= n; i++) { best[i] = best[i - 1]; for (let len = low; len <= Math.min(high, i); len++) { const v = best[i - len] + sum[i] - sum[i - len]; if (v > best[i]) { best[i] = v; from[i] = i - len; } } }
  const tiles = []; for (let i = n; i > 0;) if (from[i] >= 0) { tiles.unshift([from[i], i]); i = from[i]; } else i--;
  const inside = tiles.flatMap(([a, b]) => cells.slice(a, b)); return { tiles, weight: best[n], unique: inside.filter(Boolean).length, repeat: inside.filter((x) => !x).length };
}

// 5. Finding a hidden word that differs a little in every sequence.
export const WORD = "TGACGTCA", LINES = 7, LONG = 30;
export const HIDDEN = (() => { const r = rng(41), at = [], rows = []; for (let i = 0; i < LINES; i++) { const s = Array.from({ length: LONG }, () => L4[Math.floor(r() * 4)]), p = Math.floor(r() * (LONG - WORD.length + 1)), w = [...WORD]; if (i % 3) { const j = Math.floor(r() * w.length); w[j] = L4[(L4.indexOf(w[j]) + 1 + Math.floor(r() * 3)) % 4]; } s.splice(p, w.length, ...w); at.push(p); rows.push(s.join("")); } return { at, rows }; })();
export function profile(starts, skip = -1) {
  const w = WORD.length, rows = HIDDEN.rows.map((s, i) => s.slice(starts[i], starts[i] + w)).filter((_, i) => i !== skip);
  return Array.from({ length: w }, (_, j) => [...L4].map((c) => (rows.filter((s) => s[j] === c).length + 0.25) / (rows.length + 1)));
}
export const bits = (starts) => profile(starts).reduce((s, col) => s + 2 + col.reduce((a, p) => a + p * Math.log2(p), 0), 0);
export function reseat(starts, row) {
  const p = profile(starts, row); let best = -1e9, at = 0; const s = HIDDEN.rows[row];
  for (let i = 0; i + WORD.length <= s.length; i++) { let v = 0; for (let j = 0; j < WORD.length; j++) v += Math.log2(p[j][L4.indexOf(s[i + j])] * 4); if (v > best + 1e-9) { best = v; at = i; } }
  return starts.map((x, i) => (i === row ? at : x));
}
export function settle(starts) { for (let k = 0; k < 40; k++) { let next = starts; for (let i = 0; i < LINES; i++) next = reseat(next, i); if (next.join() === starts.join()) break; starts = next; } return starts; }
export const reading = (starts) => profile(starts).map((c) => L4[c.indexOf(Math.max(...c))]).join("");

// 6. Laying out a DNA chip: spots 5 by 4, letters added in the order ACGT, over and over.
export const COLS = 5, ROWS4 = 4, STEPS = 16;
export const PROBES = (() => { const r = rng(8), s = new Set(); while (s.size < COLS * ROWS4) { const w = Array.from({ length: 4 }, () => L4[Math.floor(r() * 4)]).join(""); const e = embed(w); if (e) s.add(w); } return [...s]; })();
export function embed(w) { const on = []; let i = 0; for (let t = 0; t < STEPS; t++) { const hit = i < w.length && L4[t % 4] === w[i]; on.push(hit ? 1 : 0); if (hit) i++; } return i === w.length ? on : null; }
const EMB = Object.fromEntries(PROBES.map((w) => [w, embed(w)]));
export const lit = (layout, step) => layout.map((w) => EMB[w][step]);
export const edges = Array.from({ length: COLS * ROWS4 }, (_, i) => [i % COLS < COLS - 1 && [i, i + 1], i + COLS < COLS * ROWS4 && [i, i + COLS]].filter(Boolean)).flat();
export const borders = (layout, step) => { const m = lit(layout, step); return edges.filter(([a, b]) => m[a] !== m[b]); };
export const totalBorder = (layout) => Array.from({ length: STEPS }, (_, t) => borders(layout, t).length).reduce((a, b) => a + b);
export const swap = (list, a, b) => list.map((x, i) => (i === a ? list[b] : i === b ? list[a] : x));
export function improve(layout) { let best = totalBorder(layout), next = null; for (let a = 0; a < layout.length; a++) for (let b = a + 1; b < layout.length; b++) { const q = swap(layout, a, b), v = totalBorder(q); if (v < best) { best = v; next = { layout: q, a, b }; } } return next; }

// 7. Combinations of variants in people with and without a disease.
export const SITES = 6, EACH = 20;
export const PEOPLE = (() => { const r = rng(77), one = (sick, i) => { const g = Array.from({ length: SITES }, () => { const x = r(); return x < 0.45 ? 0 : x < 0.85 ? 1 : 2; }); if (sick && i < 9) { g[1] = 1; g[4] = 0; } if (!sick) { if (i % 2) { g[1] = 1; if (!g[4]) g[4] = 1; } else { g[4] = 0; if (g[1] === 1) g[1] = 0; } } return g; }; return [...Array.from({ length: EACH }, (_, i) => one(true, i)), ...Array.from({ length: EACH }, (_, i) => one(false, i))]; })();
export const fits = (g, rule) => rule.every((v, s) => v < 0 || g[s] === v);
const lf = [0]; for (let i = 1; i < 100; i++) lf.push(lf[i - 1] + Math.log(i));
const choose = (n, k) => (k < 0 || k > n ? -Infinity : lf[n] - lf[k] - lf[n - k]);
export function chance(d, h, D = EACH, H = EACH) { let p = 0; for (let x = d; x <= Math.min(D, d + h); x++) p += Math.exp(choose(D, x) + choose(H, d + h - x) - choose(D + H, d + h)); return Math.min(1, p); }
export const tests = (level, m = SITES) => Math.round(Math.exp(choose(m, level))) * 3 ** level;
export function associate(rule) { const d = PEOPLE.slice(0, EACH).filter((g) => fits(g, rule)).length, h = PEOPLE.slice(EACH).filter((g) => fits(g, rule)).length, level = rule.filter((v) => v >= 0).length, p = chance(d, h); return { d, h, level, p, adjusted: level ? Math.min(1, p * tests(level)) : 1 }; }
// Complementary greedy search: keep adding the condition that drops the fewest cases for each control it drops.
export function greedyStep(rule) { const now = associate(rule); let best = null; for (let s = 0; s < SITES; s++) if (rule[s] < 0) for (let v = 0; v < 3; v++) { const next = rule.map((x, i) => (i === s ? v : x)), a = associate(next), h = now.h - a.h, d = now.d - a.d; if (h > 0 && a.d > 0) { const c = d / h; if (!best || c < best.c - 1e-12 || (Math.abs(c - best.c) < 1e-12 && h > best.h)) best = { c, h, rule: next }; } } return best?.rule ?? null; }

// 8. The Wiener index of a carbon skeleton drawn on a grid.
export const GRID = [9, 5];
export const HEXANES = [["hexane", 35, 68.7, [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2]]], ["2-methylpentane", 32, 60.3, [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [3, 1]]], ["3-methylpentane", 31, 63.3, [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [4, 1]]], ["2,3-dimethylbutane", 29, 58.0, [[3, 2], [4, 2], [5, 2], [6, 2], [4, 1], [5, 3]]], ["2,2-dimethylbutane", 28, 49.7, [[3, 2], [4, 2], [5, 2], [6, 2], [4, 1], [4, 3]]]];
const near4 = ([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
export const bondsOf = (atoms) => atoms.flatMap((a, i) => atoms.map((b, j) => [i, j]).filter(([, j]) => j > i && Math.abs(a[0] - atoms[j][0]) + Math.abs(a[1] - atoms[j][1]) === 1));
export function reach(n, bonds, from) { const d = Array(n).fill(-1), q = [from]; d[from] = 0; while (q.length) { const a = q.shift(); for (const [x, y] of bonds) { const b = x === a ? y : y === a ? x : -1; if (b >= 0 && d[b] < 0) { d[b] = d[a] + 1; q.push(b); } } } return d; }
export function wiener(atoms) {
  const n = atoms.length, bonds = bondsOf(atoms), cut = bonds.map((e) => { const s = reach(n, bonds.filter((x) => x !== e), e[0]).filter((x) => x >= 0).length; return s * (n - s); });
  return { bonds, cut, total: cut.reduce((a, b) => a + b, 0), pairs: atoms.reduce((s, _, i) => s + reach(n, bonds, i).reduce((a, b) => a + b, 0), 0) / 2 };
}
// Places where one more carbon can go: next to exactly one carbon, so no rings close.
export function open(atoms) { const has = new Set(atoms.map(String)), out = new Map(); if (atoms.length < 12) for (const a of atoms) for (const c of near4(a)) if (c[0] >= 0 && c[1] >= 0 && c[0] < GRID[0] && c[1] < GRID[1] && !has.has(String(c)) && near4(c).filter((x) => has.has(String(x))).length === 1) out.set(String(c), c); return [...out.values()]; }
export const removable = (atoms, i) => atoms.length > 1 && bondsOf(atoms).filter((e) => e.includes(i)).length === 1;

// 9. Molecules as graphs: a small SMILES reader, a fingerprint, and matching with backtracking.
const VALENCE = { C: 4, N: 3, O: 2 };
export function molecule(smiles) {
  const atoms = [], bonds = [], stack = [], ring = {}; let last = -1, order = 0;
  const join = (a, b, o) => bonds.push([a, b, o || (atoms[a].ar && atoms[b].ar ? 1.5 : 1)]);
  for (const c of smiles) {
    if (c === "(") stack.push(last); else if (c === ")") last = stack.pop(); else if (c === "=") order = 2;
    else if (/\d/.test(c)) { if (ring[c] !== undefined) { join(ring[c], last, order); delete ring[c]; } else ring[c] = last; order = 0; }
    else { atoms.push({ el: c.toUpperCase(), ar: c !== c.toUpperCase() }); if (last >= 0) join(last, atoms.length - 1, order); last = atoms.length - 1; order = 0; }
  }
  atoms.forEach((a, i) => { const used = bonds.filter((b) => b[0] === i || b[1] === i).reduce((s, b) => s + b[2], 0); a.h = Math.max(0, Math.floor(VALENCE[a.el] - used)); });
  return { smiles, atoms, bonds };
}
const bond = (m, a, b) => m.bonds.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))?.[2];
// Lay the pattern over the molecule one atom at a time and step back when stuck. "needH" lists pattern atoms that must carry hydrogen.
export function overlay(pattern, m, needH = []) {
  let tries = 0; const map = [];
  const go = (i) => {
    if (i === pattern.atoms.length) return true;
    for (let j = 0; j < m.atoms.length; j++) {
      if (map.includes(j)) continue; tries++;
      const p = pattern.atoms[i], q = m.atoms[j];
      if (p.el !== q.el || p.ar !== q.ar || (needH.includes(i) && !q.h)) continue;
      if (!pattern.bonds.every(([a, b, o]) => { const other = a === i ? b : b === i ? a : -1; return other < 0 || other >= i || bond(m, map[other], j) === o; })) continue;
      map[i] = j; if (go(i + 1)) return true; map.length = i;
    }
    return false;
  };
  const found = go(0); return { found, tries, map: found ? [...map] : [] };
}
export const FRAGMENTS = [["benzene ring", "c1ccccc1", []], ["carbonyl", "C=O", []], ["hydroxyl", "O", [0]], ["nitrogen", "N", []]].map(([name, s, h]) => ({ name, m: molecule(s), h }));
export const fingerprint = (m, needH) => FRAGMENTS.map((f) => (needH && f.name === "hydroxyl" ? (needH.length ? 1 : 0) : +overlay(f.m, m, f.h).found));
export const QUERIES = [["Acid group", "C(=O)O", [2]], ["Phenol", "c1ccccc1O", [6]], ["Amide", "C(=O)N", []], ["Benzoic acid", "c1ccccc1C(=O)O", [8]]].map(([name, s, h]) => { const m = molecule(s); return { name, m, h, print: fingerprint(m, h) }; });
export const LIBRARY = [["ethanol", "CCO"], ["acetic acid", "CC(=O)O"], ["hydroxyacetone", "CC(=O)CO"], ["phenol", "Oc1ccccc1"], ["benzyl alcohol", "OCc1ccccc1"], ["benzoic acid", "OC(=O)c1ccccc1"], ["salicylic acid", "OC(=O)c1ccccc1O"], ["aspirin", "CC(=O)Oc1ccccc1C(=O)O"], ["paracetamol", "CC(=O)Nc1ccc(O)cc1"], ["aniline", "Nc1ccccc1"]].map(([name, s]) => { const m = molecule(s); return { name, m, print: fingerprint(m) }; });
export const screen = (q, x) => q.print.every((b, i) => !b || x.print[i]);
export const tanimoto = (a, b) => { const c = a.filter((x, i) => x && b[i]).length, n = a.reduce((s, x) => s + x, 0) + b.reduce((s, x) => s + x, 0) - c; return n ? c / n : 0; };
// Drawing positions for the library, worked out with RDKit.
export const PLACES = {"ethanol":[[-1.3,0.25],[0.0,-0.5],[1.3,0.25]],"acetic acid":[[-1.3,0.75],[0.0,-0.0],[0.0,-1.5],[1.3,0.75]],"hydroxyacetone":[[-1.82,0.75],[-0.52,-0.0],[-0.52,-1.5],[0.78,0.75],[2.08,0.0]],"phenol":[[2.57,-0.0],[1.07,-0.0],[0.32,-1.3],[-1.18,-1.3],[-1.93,-0.0],[-1.18,1.3],[0.32,1.3]],"benzyl alcohol":[[-3.09,-0.47],[-2.07,0.63],[-0.6,0.3],[0.41,1.4],[1.88,1.08],[2.32,-0.36],[1.3,-1.46],[-0.16,-1.13]],"benzoic acid":[[2.58,1.3],[1.83,-0.0],[2.58,-1.3],[0.33,0.0],[-0.42,-1.3],[-1.92,-1.3],[-2.67,-0.0],[-1.92,1.3],[-0.42,1.3]],"salicylic acid":[[-2.6,-0.91],[-1.78,0.35],[-2.47,1.68],[-0.29,0.27],[0.53,1.53],[2.03,1.46],[2.71,0.12],[1.9,-1.14],[0.4,-1.06],[-0.42,-2.32]],"aspirin":[[3.81,1.29],[2.7,0.28],[3.01,-1.19],[1.27,0.74],[0.16,-0.26],[0.47,-1.73],[-0.64,-2.73],[-2.07,-2.27],[-2.38,-0.8],[-1.27,0.2],[-1.58,1.67],[-0.47,2.67],[-3.01,2.13]],"paracetamol":[[-4.23,0.28],[-2.78,-0.11],[-2.39,-1.56],[-1.72,0.95],[-0.27,0.56],[0.79,1.62],[2.24,1.23],[2.62,-0.21],[4.07,-0.6],[1.56,-1.27],[0.12,-0.89]],"aniline":[[2.57,-0.0],[1.07,-0.0],[0.32,-1.3],[-1.18,-1.3],[-1.93,-0.0],[-1.18,1.3],[0.32,1.3]]};
