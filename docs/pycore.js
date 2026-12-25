// The models behind the Python lessons. Each gives the same answer as the Python printed beside it.

// seq[a:b:step] with Python's rules. null means "left out".
export function pySlice(seq, a, b, step) {
  const n = seq.length, fix = (i, low, high) => Math.min(high, Math.max(low, i < 0 ? i + n : i)), out = [];
  if (step > 0) for (let i = a === null ? 0 : fix(a, 0, n), end = b === null ? n : fix(b, 0, n); i < end; i += step) out.push(i);
  else for (let i = a === null ? n - 1 : fix(a, -1, n - 1), end = b === null ? -1 : fix(b, -1, n - 1); i > end; i += step) out.push(i);
  return out;
}

export const CHARGE = { C: -0.045, D: -0.999, E: -0.998, H: 0.091, K: 1, R: 1, Y: -0.001 };
export const CODONS = { A: 4, C: 2, D: 2, E: 2, F: 2, G: 4, H: 2, I: 3, K: 2, L: 6, M: 1, N: 2, P: 4, Q: 2, R: 6, S: 6, T: 4, V: 4, W: 1, Y: 2 };
export const windows = (seq, w) => Array.from({ length: Math.max(0, seq.length - w + 1) }, (_, i) => [...seq.slice(i, i + w)].reduce((s, c) => s + CODONS[c], 0));

const ORDER = "TCAG", AMINO = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
export const amino = (codon) => AMINO[ORDER.indexOf(codon[0]) * 16 + ORDER.indexOf(codon[1]) * 4 + ORDER.indexOf(codon[2])];
export const revcomp = (s) => [...s].reverse().map((c) => ({ A: "T", T: "A", C: "G", G: "C" })[c]).join("");
export const codonsOf = (s) => Array.from({ length: Math.floor(s.length / 3) }, (_, i) => s.slice(i * 3, i * 3 + 3));
export const translate = (s) => codonsOf(s).map(amino).join("");

// PROSITE to a regular expression: {P} not P, x anything, (2) twice, hyphens dropped.
export const fromProsite = (p) => p.replace(/\s|\.$/g, "").replace(/-/g, "").replace(/\{([A-Z]+)\}/g, "[^$1]").replace(/\((\d+(?:,\d+)?)\)/g, "{$1}").replace(/x/g, ".").replace(/^</, "^").replace(/>$/, "$");
export function findAll(pattern, seq) {
  // A repeated group that itself repeats can take for ever on a browser's main thread.
  if (/\([^)]*[+*}][^)]*\)[+*{]/.test(pattern)) return { error: "nested" };
  let re;
  try { re = new RegExp(pattern, "g"); } catch { return { error: "syntax" }; }
  return { hits: [...seq.matchAll(re)].filter((m) => m[0]).map((m) => [m.index, m.index + m[0].length]) };
}

export const ENZYMES = { EcoRI: ["GAATTC", 1], BamHI: ["GGATCC", 1], HindIII: ["AAGCTT", 1], SmaI: ["CCCGGG", 3], HaeIII: ["GGCC", 2] };
export function cuts(dna, names, circular) {
  const at = new Set(), n = dna.length;
  for (const name of names) {
    const [site, offset] = ENZYMES[name], text = circular ? dna + dna.slice(0, site.length - 1) : dna;
    for (let i = text.indexOf(site); i >= 0; i = text.indexOf(site, i + 1)) at.add((i + offset) % n);
  }
  return [...at].sort((a, b) => a - b);
}
export function fragments(n, at, circular) {
  if (!at.length) return [n];
  if (circular) return at.map((c, i) => (i + 1 < at.length ? at[i + 1] - c : n - c + at[0]));
  return [0, ...at].map((c, i) => (at[i] ?? n) - c);
}
// A 1,200-letter molecule with known sites, the same on every visit.
export const PLASMID = (() => {
  let s = 20261224, dna = "";
  const pick = () => "ACGT"[Math.floor(((s = (s * 48271) % 2147483647) / 2147483647) * 4)];
  while (dna.length < 1200) dna += pick();
  for (const [site] of Object.values(ENZYMES)) while (dna.includes(site)) dna = dna.replace(site, (m) => m[0] + (m[1] === "A" ? "T" : "A") + m.slice(2));
  const put = (i, site) => (dna = dna.slice(0, i) + site + dna.slice(i + site.length));
  put(150, "GAATTC"); put(610, "GAATTC"); put(400, "GGATCC"); put(260, "AAGCTT"); put(900, "AAGCTT"); put(1010, "AAGCTT"); put(730, "CCCGGG");
  [90, 330, 520, 800, 1100].forEach((i) => put(i, "GGCC"));
  return dna;
})();

// Nearest-neighbour melting temperature (SantaLucia's DNA values), as in Biopython's Tm_staluc: 50 nM primer.
const NN = { AA: [-7.9, -22.2], AT: [-7.2, -20.4], TA: [-7.2, -21.3], CA: [-8.5, -22.7], AC: [-8.4, -22.4], CT: [-7.8, -21.0], GA: [-8.2, -22.2], CG: [-10.6, -27.2], GC: [-9.8, -24.4], GG: [-8.0, -19.9] };
export function meltingPoint(s, salt = 50) {
  let h = 0, q = 0;
  for (const end of [s[0], s.at(-1)]) if ("GC".includes(end)) { h += 0.1; q -= 2.8; } else { h += 2.3; q += 4.1; }
  for (let i = 0; i + 1 < s.length; i++) { const pair = s.slice(i, i + 2), [a, b] = NN[pair] || NN[revcomp(pair)]; h += a; q += b; }
  q += 0.368 * (s.length - 1) * Math.log(salt / 1000);
  return (1000 * h) / (q + 1.987 * Math.log(12.5e-9)) - 273.15;
}
export const wallace = (s) => [...s].reduce((sum, c) => sum + ("GC".includes(c) ? 4 : 2), 0);
