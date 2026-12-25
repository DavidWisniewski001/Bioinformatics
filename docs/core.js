// The algorithms. Every number and every moving part on the page comes from these functions.

export function align(V, W, { match, mis, gap }, local) {
  const m = V.length, n = W.length;
  const S = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  const from = Array.from({ length: m + 1 }, () => Array(n + 1).fill(""));
  const pick = (options) => options.reduce((best, o) => (o[0] > best[0] ? o : best));
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
    if (!i && !j) continue;
    const options = candidates(S, V, W, { match, mis, gap }, i, j);
    if (local) options.unshift([0, "", 0, 0]);
    [S[i][j], from[i][j]] = pick(options);
  }
  let i = m, j = n;
  if (local) for (let a = 0; a <= m; a++) for (let b = 0; b <= n; b++) if (S[a][b] > S[i][j] || (S[a][b] === S[i][j] && S[a][b] === 0)) [i, j] = [a, b];
  const path = [[i, j]], top = [], bottom = [];
  while (from[i][j]) {
    const step = from[i][j];
    if (step === "d") { i--; j--; top.unshift(V[i]); bottom.unshift(W[j]); }
    else if (step === "u") { i--; top.unshift(V[i]); bottom.unshift("-"); }
    else { j--; top.unshift("-"); bottom.unshift(W[j]); }
    path.unshift([i, j]);
  }
  return { S, from, path, top, bottom, score: S[path.at(-1)[0]][path.at(-1)[1]] };
}
// The three ways into a cell: diagonal, a gap in W, a gap in V. Each is [total, direction, previous score, step score].
export function candidates(S, V, W, { match, mis, gap }, i, j) {
  const out = [];
  if (i && j) { const d = V[i - 1] === W[j - 1] ? match : -mis; out.push([S[i - 1][j - 1] + d, "d", S[i - 1][j - 1], d]); }
  if (i) out.push([S[i - 1][j] - gap, "u", S[i - 1][j], -gap]);
  if (j) out.push([S[i][j - 1] - gap, "l", S[i][j - 1], -gap]);
  return out;
}

const PAIRS = new Set(["AU", "UA", "GC", "CG", "GU", "UG"]);
export const canPair = (a, b) => PAIRS.has(a + b);
export function fold(R, loop) {
  const n = R.length, S = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
  const at = (i, j) => (j < i ? 0 : S[i][j]);
  const ok = (i, j) => j - i > loop && canPair(R[i], R[j]);
  for (let len = 1; len < n; len++) for (let i = 0; i + len < n; i++) {
    const j = i + len;
    let best = Math.max(at(i + 1, j), at(i, j - 1));
    if (ok(i, j)) best = Math.max(best, at(i + 1, j - 1) + 1);
    for (let k = i; k < j; k++) best = Math.max(best, at(i, k) + at(k + 1, j));
    S[i][j] = best;
  }
  const pairs = [];
  const walk = (i, j) => {
    if (j <= i || !at(i, j)) return;
    const s = at(i, j);
    if (ok(i, j) && at(i + 1, j - 1) + 1 === s) { pairs.push([i, j]); return walk(i + 1, j - 1); }
    if (at(i + 1, j) === s) return walk(i + 1, j);
    if (at(i, j - 1) === s) return walk(i, j - 1);
    for (let k = i; k < j; k++) if (at(i, k) + at(k + 1, j) === s) { walk(i, k); return walk(k + 1, j); }
  };
  walk(0, n - 1);
  return { S, pairs, count: n ? at(0, n - 1) : 0 };
}

// Two states: 0 = CG-rich island, 1 = background. `gc` is the share of C and G in the island; the background is its mirror image.
export function hmm(X, stay, gc) {
  const n = X.length, e = [0, 1].map((k) => (c) => ((c === "C" || c === "G") === (k === 0) ? gc : 1 - gc) / 2);
  const a = (k, l) => (k === l ? stay : 1 - stay);
  const F = [], B = Array(n), V = [], back = [];
  for (let i = 0; i < n; i++) {
    F[i] = [0, 1].map((k) => e[k](X[i]) * (i ? F[i - 1][0] * a(0, k) + F[i - 1][1] * a(1, k) : 0.5));
    V[i] = []; back[i] = [];
    for (const k of [0, 1]) {
      const ways = i ? [0, 1].map((l) => V[i - 1][l] * a(l, k)) : [0.5, 0.5];
      back[i][k] = ways[k] >= ways[1 - k] ? k : 1 - k;
      V[i][k] = ways[back[i][k]] * e[k](X[i]);
    }
  }
  for (let i = n - 1; i >= 0; i--) B[i] = [0, 1].map((k) => (i === n - 1 ? 1 : [0, 1].reduce((s, l) => s + a(k, l) * e[l](X[i + 1]) * B[i + 1][l], 0)));
  const total = F[n - 1][0] + F[n - 1][1];
  const path = Array(n);
  path[n - 1] = V[n - 1][0] >= V[n - 1][1] ? 0 : 1;
  for (let i = n - 1; i > 0; i--) path[i - 1] = back[i][path[i]];
  return { post: F.map((f, i) => (f[0] * B[i][0]) / total), path, total, best: Math.max(...V[n - 1]), alone: [...X].map((c) => e[0](c) / (e[0](c) + e[1](c))) };
}

// Radix-2 FFT, in place. `sign` is -1 forward, +1 backward (not scaled).
export function fft(re, im, sign) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
    const t = (sign * 2 * Math.PI * k) / len, c = Math.cos(t), s = Math.sin(t), p = i + k, q = p + len / 2;
    const x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c;
    re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y;
  }
}
// Matches at every shift. Entry s + B.length - 1 is the count with B slid s places to the right along A.
export function matchCounts(A, B) {
  const size = A.length + B.length - 1, n = 2 ** Math.ceil(Math.log2(size)), tracks = {};
  for (const letter of "ACGT") {
    const ar = Float64Array.from({ length: n }, (_, i) => +(A[i] === letter)), ai = new Float64Array(n);
    const br = Float64Array.from({ length: n }, (_, i) => +(B[B.length - 1 - i] === letter)), bi = new Float64Array(n);
    fft(ar, ai, -1); fft(br, bi, -1);
    for (let i = 0; i < n; i++) { const x = ar[i] * br[i] - ai[i] * bi[i]; ai[i] = ar[i] * bi[i] + ai[i] * br[i]; ar[i] = x; }
    fft(ar, ai, 1);
    tracks[letter] = Array.from({ length: size }, (_, i) => Math.round(ar[i] / n));
  }
  return { tracks, total: Array.from({ length: size }, (_, i) => tracks.A[i] + tracks.C[i] + tracks.G[i] + tracks.T[i]) };
}

export const hitsOf = (seed, A) => Array.from({ length: A.length - seed.length + 1 }, (_, i) => i).filter((i) => [...seed].every((q, j) => q === "0" || A[i + j]));
// SEEDS holds, for each seed, the share of 64-column alignments with exactly k matches that contain a hit (counted exactly, all 2^64 of them).
export function sensitivity(share, p) {
  let sum = 0, choose = 1;
  for (let k = 0; k <= 64; k++) { sum += share[k] * choose * p ** k * (1 - p) ** (64 - k); choose *= (64 - k) / (k + 1); }
  return Math.min(1, sum);
}
export const expectedHits = (seed, p) => (64 - seed.length + 1) * p ** [...seed].filter((c) => c === "1").length;

// `order` is a signed permutation of 1..n; the other genome is 1..n in order.
export function clusters(order) {
  const n = order.length, common = [], segments = [];
  for (let i = 0; i < n; i++) {
    let lo = Infinity, hi = 0;
    for (let j = i; j < n; j++) { const g = Math.abs(order[j]); lo = Math.min(lo, g); hi = Math.max(hi, g); if (hi - lo === j - i) common.push([i, j]); }
  }
  const overlap = ([a, b], [c, d]) => (a < c && c <= b && b < d) || (c < a && a <= d && d < b);
  const strong = common.filter((s) => !common.some((t) => overlap(s, t)));
  let start = 0;
  for (let i = 1; i <= n; i++) if (i === n || order[i] - order[i - 1] !== 1) { segments.push([start, i - 1]); start = i; }
  return { common, strong, segments };
}

export function greedyCover(sets, size) {
  const left = new Set(Array.from({ length: size }, (_, i) => i)), picks = [];
  while (left.size) {
    let best = -1, gain = 0;
    sets.forEach((s, i) => { const g = s.filter((x) => left.has(x)).length; if (g > gain) { gain = g; best = i; } });
    if (best < 0) return { picks, done: false };
    picks.push({ set: best, gain }); sets[best].forEach((x) => left.delete(x));
  }
  return { picks, done: true };
}
export function bestCover(sets, size) {
  const masks = sets.map((s) => s.reduce((m, x) => m | (1 << x), 0)), full = (1 << size) - 1;
  let best = null;
  for (let pick = 1; pick < 1 << sets.length; pick++) {
    let m = 0, count = 0;
    masks.forEach((x, i) => { if (pick >> i & 1) { m |= x; count++; } });
    if (m === full && (!best || count < best.length)) best = masks.map((_, i) => i).filter((i) => pick >> i & 1);
  }
  return best;
}

// Missing cells are null. Neighbours are complete in the missing column; distance uses the columns both rows have.
export function impute(M, row, col, K) {
  const known = M[row].filter((x) => x !== null), mean = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 0;
  const near = M.map((r, i) => {
    if (i === row || r[col] === null) return null;
    const shared = r.map((x, c) => (x !== null && M[row][c] !== null ? (x - M[row][c]) ** 2 : null)).filter((x) => x !== null);
    return shared.length ? { row: i, d: Math.sqrt(shared.reduce((a, b) => a + b, 0) / shared.length), value: r[col] } : null;
  }).filter(Boolean).sort((a, b) => a.d - b.d).slice(0, K);
  const w = near.map((x) => 1 / Math.max(x.d, 1e-9)), sum = w.reduce((a, b) => a + b, 0);
  near.forEach((x, i) => (x.weight = w[i] / sum));
  return { mean, near, knn: near.length ? near.reduce((s, x) => s + x.weight * x.value, 0) : mean };
}

export function fisher(ps) {
  const x = -2 * ps.reduce((s, p) => s + Math.log(p), 0);
  let term = 1, sum = 1;
  for (let i = 1; i < ps.length; i++) { term *= x / 2 / i; sum += term; }
  return { x, df: 2 * ps.length, p: Math.exp(-x / 2) * sum };
}

// Genotype sites: "0" both copies 0, "1" both copies 1, "2" one of each.
export function phases(genotype) {
  const het = genotype.map((g, i) => (g === 2 ? i : -1)).filter((i) => i >= 0), count = 2 ** Math.max(0, het.length - 1);
  return Array.from({ length: count }, (_, bits) => {
    const a = genotype.map((g) => (g === 2 ? 0 : g)), b = [...a];
    het.forEach((site, h) => { const one = h > 0 && (bits >> (h - 1)) & 1; a[site] = one ? 1 : 0; b[site] = one ? 0 : 1; });
    return [a.join(""), b.join("")];
  });
}
export function phaseOdds(genotype, freq) {
  const f = (h) => freq[h] || 0;
  const list = phases(genotype).map(([a, b]) => ({ a, b, w: f(a) * f(b) * (a === b ? 1 : 2) }));
  const sum = list.reduce((s, x) => s + x.w, 0);
  return { list: list.map((x) => ({ ...x, p: sum ? x.w / sum : 0 })).sort((x, y) => y.p - x.p), sum };
}

export const hamming = (a, b) => a.reduce((s, x, i) => s + (x !== b[i]), 0);
export function mutualInfo(a, b) {
  const n = a.length; let sum = 0;
  for (const x of [0, 1]) for (const y of [0, 1]) {
    const pxy = a.filter((v, i) => v === x && b[i] === y).length / n, px = a.filter((v) => v === x).length / n, py = b.filter((v) => v === y).length / n;
    if (pxy) sum += pxy * Math.log2(pxy / px / py);
  }
  return Math.max(0, sum);
}

export const SEEDS = {
"11111111111":[0,0,0,0,0,0,0,0,0,0,0,7.26201e-11,8.55303e-10,5.45458e-09,2.49652e-08,9.17837e-08,2.87834e-07,7.98886e-07,2.01148e-06,4.67562e-06,1.01644e-05,2.08709e-05,4.07931e-05,7.63685e-05,0.000137631,0.000239775,0.00040522,0.000666275,0.00106851,0.00167496,0.00257119,0.0038714,0.00572555,0.00832749,0.011924,0.0168248,0.023412,0.0321506,0.0435955,0.0583973,0.0773004,0.101133,0.130784,0.167156,0.211097,0.263297,0.32414,0.393521,0.470633,0.553747,0.640049,0.725615,0.805647,0.875089,0.929655,0.967116,0.98835,0.997371,0.999753,0.999999,1,1,1,1,1],
"111010010100110111":[0,0,0,0,0,0,0,0,0,0,0,6.32063e-11,7.58477e-10,4.9301e-09,2.30071e-08,8.62767e-08,2.76085e-07,7.82242e-07,2.01148e-06,4.77725e-06,1.0616e-05,2.22933e-05,4.45849e-05,8.54487e-05,0.000157733,0.000281609,0.000487967,0.000823038,0.00135459,0.00218003,0.00343681,0.0053155,0.00807562,0.0120644,0.0177379,0.0256833,0.03664,0.0515161,0.071393,0.0975105,0.131219,0.173886,0.226732,0.290598,0.365622,0.450857,0.543895,0.640626,0.735322,0.821295,0.892218,0.943937,0.976048,0.99216,0.998228,0.999766,0.999986,1,1,1,1,1,1,1,1],
"1101101101101101":[0,0,0,0,0,0,0,0,0,0,0,6.58961e-11,7.90752e-10,5.13639e-09,2.39371e-08,8.95804e-08,2.85873e-07,8.07195e-07,2.06707e-06,4.88554e-06,1.07964e-05,2.25296e-05,4.47416e-05,8.50837e-05,0.000155722,0.000275444,0.000472498,0.000788357,0.00128256,0.00203886,0.00317278,0.00484074,0.00725084,0.010675,0.0154624,0.0220535,0.0309929,0.0429405,0.0586767,0.0790992,0.105204,0.138046,0.178667,0.227986,0.286644,0.354788,0.431829,0.516182,0.605059,0.69442,0.779211,0.854012,0.91411,0.956831,0.982581,0.994909,0.999114,0.999944,0.999999,1,1,1,1,1,1],
"1111111111":[0,0,0,0,0,0,0,0,0,0,3.63101e-10,3.92149e-09,2.30932e-08,9.81824e-08,3.3703e-07,9.91264e-07,2.5905e-06,6.16283e-06,1.35775e-05,2.80537e-05,5.48877e-05,0.000102457,0.000183569,0.000317223,0.000530862,0.000863189,0.00136761,0.00211637,0.00320545,0.00476013,0.00694141,0.00995296,0.0140486,0.0195398,0.0268033,0.0362868,0.0485136,0.0640828,0.0836639,0.107983,0.137796,0.173849,0.216814,0.267199,0.325242,0.390766,0.463029,0.540574,0.621127,0.701589,0.778192,0.846887,0.903995,0.947025,0.975474,0.991176,0.99785,0.999736,0.999994,1,1,1,1,1,1],
};
