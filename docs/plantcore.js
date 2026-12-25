// Models for the lessons built on Plant Bioinformatics (Edwards, editor). No drawing here, so each can be tested alone.
export const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const L4 = "ACGT";
const word = (r, n) => Array.from({ length: n }, () => L4[Math.floor(r() * 4)]).join("");

// 1. Suffix array, Burrows-Wheeler transform and two ways to look a word up.
export function suffixTable(s) {
  const T = s + "$";
  return [...T].map((_, i) => i).sort((a, b) => (T.slice(a) < T.slice(b) ? -1 : 1)).map((i) => ({ pos: i + 1, suffix: T.slice(i), before: i ? T[i - 1] : "$" }));
}
// Halving: each step compares the word with the middle row and drops half of what is left.
export function halving(rows, q) {
  const steps = []; let lo = 0, hi = rows.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1, head = rows[mid].suffix.slice(0, q.length), way = head === q ? "=" : q < head ? "<" : ">";
    steps.push({ lo, hi, mid, way });
    if (way === "=") break;
    if (way === "<") hi = mid - 1; else lo = mid + 1;
  }
  return steps;
}
// Backward search: add letters from the right and keep the block of rows that start with what has been read so far.
export function backward(rows, q) {
  const first = {}, bwt = rows.map((r) => r.before);
  rows.forEach((r, i) => (first[r.suffix[0]] ??= i));
  let lo = 0, hi = rows.length; const steps = [{ lo, hi: hi - 1, word: "" }];
  for (let i = q.length - 1; i >= 0; i--) {
    const c = q[i], rank = (n) => bwt.slice(0, n).filter((x) => x === c).length;
    if (first[c] === undefined) { steps.push({ lo: 0, hi: -1, word: q.slice(i) }); break; }
    [lo, hi] = [first[c] + rank(lo), first[c] + rank(hi)];
    steps.push({ lo, hi: hi - 1, word: q.slice(i) });
    if (lo >= hi) break;
  }
  return steps;
}
export const startsWith = (rows, q) => rows.map((r, i) => (r.suffix.startsWith(q) ? i : -1)).filter((i) => i >= 0);

// 2. Placing a read with a few mismatches: cut it into v + 1 pieces, one of them must be perfect.
export const REPEAT = "GATTACCAGTCAGG";
export const REF = "ACCTGA" + REPEAT + "TTCGCATAAGCCTGTACATG" + REPEAT + "CTTAGCGTCA";
export const READ = 12;
export const allHits = (text, w) => { const out = []; for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + 1)) out.push(i); return out; };
export function pieces(n, v) { const k = v + 1; return Array.from({ length: k }, (_, i) => [Math.round((i * n) / k), Math.round(((i + 1) * n) / k)]); }
export function place(read, v, ref = REF) {
  const cuts = pieces(read.length, v), hits = cuts.map(([a, b]) => allHits(ref, read.slice(a, b)));
  const spots = [...new Set(hits.flatMap((h, i) => h.map((p) => p - cuts[i][0])))].filter((p) => p >= 0 && p + read.length <= ref.length).sort((a, b) => a - b);
  const checked = spots.map((at) => ({ at, miss: [...read].filter((c, i) => c !== ref[at + i]).length }));
  const good = checked.filter((c) => c.miss <= v), best = good.length ? Math.min(...good.map((c) => c.miss)) : null;
  return { cuts, hits, checked, good, best: good.filter((c) => c.miss === best) };
}

// 3. A pile of reads over 18 letters, with a real SNP and three kinds of noise.
export const PILE_REF = "ACGTCAGCATCGGATTCA";
export const SPAN = 9;
const R = (start, back, alts) => ({ start, back, alts });
export const READS = [
  R(0, 0, { 2: "T", 5: "G" }), R(0, 0, { 2: "T", 5: "G" }), R(0, 0, { 2: "T", 5: "G" }), R(0, 0, { 2: "T", 5: "G" }),
  R(0, 1, { 5: "G" }), R(1, 1, { 5: "G" }), R(2, 0, { 5: "G" }), R(4, 1, { 5: "G", 12: "T" }), R(5, 0, { 5: "G" }),
  R(6, 1, { 12: "T" }), R(7, 0, { 8: "C" }), R(8, 1, { 12: "T" }), R(9, 0, {}), R(9, 1, { 12: "T" }),
];
export function column(c, unique) {
  const seen = new Set(), out = { depth: 0, ref: [0, 0], alt: [0, 0], letters: { A: 0, C: 0, G: 0, T: 0 }, starts: new Set() };
  READS.forEach((r) => {
    const key = `${r.start}${r.back}`, twin = seen.has(key); seen.add(key);
    if ((unique && twin) || c < r.start || c >= r.start + SPAN) return;
    const x = r.alts[c] ?? PILE_REF[c]; out.depth++; out.letters[x]++;
    if (x === PILE_REF[c]) out.ref[r.back]++; else { out.alt[r.back]++; out.starts.add(key); }
  });
  const n = out.alt[0] + out.alt[1], [f, b] = [out.ref[0] + out.alt[0], out.ref[1] + out.alt[1]];
  out.n = n;
  out.verdict = !n ? "same" : n === 1 ? "single" : out.starts.size === 1 ? "copies" : !out.alt[0] !== !out.alt[1] && f && b ? "strand" : "snp";
  return out;
}

// 4. Skim genotyping of a double haploid population.
export const SNPS = 24, PLANTS = 10, FALSE_SNP = 9, CONVERTED = [3, 15];
const field = (() => {
  const r = rng(26), truth = [], reads = [];
  for (let p = 0; p < PLANTS; p++) {
    const cuts = Array.from({ length: Math.floor(r() * 3) }, () => 2 + Math.floor(r() * (SNPS - 4))); let g = r() < 0.5 ? "A" : "B";
    if (p === CONVERTED[0]) cuts.length = 0;
    truth.push(Array.from({ length: SNPS }, (_, s) => { for (const c of cuts) if (c === s) g = g === "A" ? "B" : "A"; return s === FALSE_SNP ? "A" : p === CONVERTED[0] && s === CONVERTED[1] ? (g === "A" ? "B" : "A") : g; }));
    // Reads land on each site at random moments, so raising the depth only ever adds reads.
    reads.push(truth[p].map((g) => { const list = []; let at = 0; while ((at += -Math.log(1 - r())) < 8) list.push([at, s2(g, r)]); return list; }));
  }
  return { truth, reads };
})();
function s2(g, r) { return r() < 0.02 ? (g === "A" ? "B" : "A") : g; }
export const TRUTH = field.truth;
export const calls = (depth) => field.reads.map((row, p) => row.map((list, s) => { const got = new Set(list.filter(([at]) => at < depth).map(([, x]) => (s === FALSE_SNP ? "A" : x))); return got.size === 0 ? "-" : got.size === 2 ? "E" : [...got][0]; }));
export const kept = (table, clean) => Array.from({ length: SNPS }, (_, s) => s).filter((s) => !clean || new Set(table.map((row) => row[s]).filter((x) => x === "A" || x === "B")).size > 1);
export function impute(row) {
  return row.map((x, i) => {
    if (x !== "-") return x;
    let a = i - 1, b = i + 1; while (a >= 0 && row[a] === "-") a--; while (b < row.length && row[b] === "-") b++;
    return a >= 0 && b < row.length && row[a] === row[b] && row[a] !== "E" ? row[a] : "-";
  });
}

// 5. Counting k-mers to find repeats.
export const ELEMENT = "TGCCAGTATTCGGACATCCA", COPIES = [[22, []], [84, [[7, 1]]], [139, [[13, 2]]], [201, [[4, 1], [15, 3]]]];
export const GENOME = (() => { const s = [...word(rng(5), 240)]; for (const [at, diffs] of COPIES) { const e = [...ELEMENT]; for (const [i, d] of diffs) e[i] = L4[(L4.indexOf(e[i]) + d) % 4]; s.splice(at, e.length, ...e); } return s.join(""); })();
export function kmers(s, k) {
  const count = new Map(), n = s.length - k + 1;
  for (let i = 0; i < n; i++) { const w = s.slice(i, i + k); count.set(w, (count.get(w) ?? 0) + 1); }
  const cover = Array(s.length).fill(1);
  for (let i = 0; i < n; i++) { const c = count.get(s.slice(i, i + k)); for (let j = i; j < i + k; j++) cover[j] = Math.max(cover[j], c); }
  return { unique: [...count.values()].filter((c) => c === 1).length / n, cover };
}
export const inside = (i) => COPIES.some(([at]) => i >= at && i < at + ELEMENT.length);
export const kPClouds = (n) => Math.log(n) / Math.log(4) + 1;
export const kWindow = (n) => { let k = 1; while (n / 4 ** k >= 5) k++; return k; };

// 6. A retrotransposon lands, duplicates its target site, and then decays.
export const HOST = "CATTGCAACGTAGGCTATCCGATTACGGAC", LTR = "TGTTAGCACA", CORE = "AAGGTCTCCGATGG", SITE = 5;
export const TE = LTR + CORE + LTR;
export function jump(at, hits) {
  const s = [...HOST.slice(0, at + SITE), ...TE, ...HOST.slice(at)], from = at, r = rng(3), changed = [];
  const order = Array.from({ length: TE.length + 2 * SITE }, (_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  for (const i of order.slice(0, hits)) { s[from + i] = L4[(L4.indexOf(s[from + i]) + 1 + Math.floor(r() * 3)) % 4]; changed.push(from + i); }
  return { s: s.join(""), changed, parts: [["host", 0, at], ["site", at, at + SITE], ["ltr", at + SITE, at + SITE + 10], ["core", at + SITE + 10, at + SITE + 24], ["ltr", at + SITE + 24, at + SITE + 34], ["site", at + SITE + 34, at + 2 * SITE + 34], ["host", at + 2 * SITE + 34, HOST.length + TE.length + SITE]] };
}
export const alike = (a, b) => [...a].filter((c, i) => c === b[i]).length / a.length;
// Search by structure alone: two similar ends of 10 letters, each TG…CA, with the same 5 letters outside.
export function byStructure(s, least = 0.8) {
  const out = [], n = LTR.length, box = (i) => s.slice(i, i + 2) === "TG" && s.slice(i + n - 2, i + n) === "CA";
  for (let i = SITE; i + 2 * n <= s.length; i++) if (box(i)) for (let j = i + n; j + n + SITE <= s.length; j++) if (box(j) && alike(s.slice(i, i + n), s.slice(j, j + n)) >= least && s.slice(i - SITE, i) === s.slice(j + n, j + n + SITE)) out.push([i, j + n]);
  return out;
}
export const byLibrary = (s) => Math.max(...Array.from({ length: s.length - TE.length + 1 }, (_, i) => alike(TE, s.slice(i, i + TE.length))));

// 7. RNA reads that cross an intron.
export const EXONS = ["ATGGCTTCAGACCTGATG", "ACATTGCGGAAGTC", "CTCGATTGGCAAAGTTAA"], INTRONS = ["GTAAGTCTTTACTCTTTCAG", "GTGAGTACCTTATTGCAG"];
export const GENE = EXONS[0] + INTRONS[0] + EXONS[1] + INTRONS[1] + EXONS[2];
export const EXON_AT = (() => { const a = EXONS[0].length + INTRONS[0].length, b = a + EXONS[1].length + INTRONS[1].length; return [0, a, b]; })();
export const message = (skip) => (skip ? EXONS[0] + EXONS[2] : EXONS.join(""));
export function spliced(read, anchor, signal, gene = GENE) {
  const whole = allHits(gene, read); if (whole.length) return { whole, ways: [] };
  const ways = [];
  for (let i = anchor; i <= read.length - anchor; i++) for (const a of allHits(gene, read.slice(0, i))) for (const b of allHits(gene, read.slice(i))) {
    const from = a + i, gap = b - from;
    if (gap >= 10 && (!signal || (gene.slice(from, from + 2) === "GT" && gene.slice(b - 2, b) === "AG"))) ways.push({ a, i, b, from, to: b });
  }
  return { whole, ways };
}

// 8. Read counts, FPKM and TPM for four genes in a cell that also holds 200,000 other messages.
export const GENES4 = [["A", 1, 100], ["B", 2, 100], ["C", 4, 50], ["D", 2, 2000]], OTHER = [2, 200000];
export function express(depth, boost) {
  const list = GENES4.map(([name, kb, n]) => ({ name, kb, n: name === "D" ? n * boost : n })), mass = list.reduce((s, g) => s + g.kb * g.n, OTHER[0] * OTHER[1]);
  const rate = (kb, n) => (depth * 1e6 * n * kb) / mass / kb / depth, sum = list.reduce((s, g) => s + rate(g.kb, g.n), rate(...OTHER));
  return list.map((g) => { const reads = (depth * 1e6 * g.n * g.kb) / mass, fpkm = reads / g.kb / depth; return { ...g, reads, fpkm, tpm: (fpkm / sum) * 1e6 }; });
}

// 9. A corner of the Plant Ontology. Links follow Fig. 2 and Table 2 of chapter 5; the gene lists are made up.
export const LINKS = [
  ["shoot axis", "part_of", "shoot system"], ["reproductive shoot system", "is_a", "shoot system"], ["stem", "is_a", "shoot axis"], ["shoot apex", "part_of", "shoot axis"], ["inflorescence", "is_a", "reproductive shoot system"], ["flower", "is_a", "reproductive shoot system"],
  ["stem internode", "part_of", "stem"], ["shoot apical meristem", "part_of", "shoot apex"], ["flower meristem", "is_a", "shoot apical meristem"], ["flower", "develops_from", "flower meristem"], ["inflorescence", "has_part", "flower"],
];
export const NOTES = { "shoot system": [1], "shoot axis": [2], "reproductive shoot system": [3], stem: [4, 5], "shoot apex": [6], inflorescence: [3, 7], "stem internode": [5, 8, 9], "shoot apical meristem": [6, 10], flower: [11, 12, 13], "flower meristem": [10, 14] };
export function below(term, kinds) {
  const got = new Set([term]); let grew = true;
  while (grew) { grew = false; for (const [a, kind, b] of LINKS) if (kinds.includes(kind) && got.has(b) && !got.has(a)) { got.add(a); grew = true; } }
  return got;
}
export const genesOf = (terms) => [...new Set([...terms].flatMap((x) => NOTES[x] ?? []))].sort((a, b) => a - b);
