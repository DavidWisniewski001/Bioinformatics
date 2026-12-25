// Lessons built on Bassi's Python for Bioinformatics. The Python shown is original and runs as printed.
import * as P from "./pycore.js";
import { gelTank } from "./bench.js";
import { t, tn } from "./i18n.js";
import { $, dna, paint, range, slide, text, facts, minus, pressed } from "./ui.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Live values in the code are wrapped in ‹ ›, comments start with #.
const code = (lines) => `<div class="eq py">${lines.map((l) => esc(l).replace(/‹(.*?)›/g, "<mark>$1</mark>").replace(/(^|\s)(#.*)$/, "$1<i>$2</i>")).join("\n")}</div>`;
const AA = "ACDEFGHIKLMNPQRSTVWY";

export const PYLABS = {
  slice(st) {
    st.s ??= "ATGGCCTGA"; st.a ??= 0; st.b ??= 3; st.k ??= 1; st.noA ??= false; st.noB ??= false;
    const SETS = [["First codon", 0, 3, 1], ["Last three", -3, null, 1], ["Every third letter", null, null, 3], ["Reversed", null, null, -1]];
    $("l-slice").innerHTML = `<label class="t">${t("Sequence, up to 12 letters")}<input type="text" id="xs" autocomplete="off" spellcheck="false"></label><div class="row" style="margin-top:12px">${SETS.map(([n], i) => `<button type="button" data-n="${i}">${t(n)}</button>`).join("")}</div><div class="cts">${range("xa", t("Start"), -12, 12, 1)}${range("xb", t("Stop"), -12, 12, 1)}${range("xk", t("Step"), -3, 3, 1)}</div><div class="row"><button type="button" id="xna">${t("Leave out start")}</button><button type="button" id="xnb">${t("Leave out stop")}</button></div><div id="xf"></div><div id="xc"></div><p class="say" id="xy" aria-live="polite"></p>`;
    const draw = () => {
      const n = st.s.length, a = st.noA ? null : st.a, b = st.noB ? null : st.b, step = st.k || 1, take = P.pySlice(st.s, a, b, step), on = new Map(take.map((i, q) => [i, q])), w = 640 / Math.max(n, 6), x = (i) => 10 + i * w;
      $("xna").setAttribute("aria-pressed", st.noA); $("xnb").setAttribute("aria-pressed", st.noB);
      $("xf").innerHTML = `<svg class="f" viewBox="0 0 660 132" role="img" aria-label="${t("Letters in boxes, with the positions numbered between them")}">${[...st.s].map((c, i) => `<rect x="${x(i) + 2}" y="34" width="${w - 4}" height="48" rx="4" fill="${on.has(i) ? "var(--fill)" : "none"}" stroke="var(--soft)"/><text class="m" x="${x(i + 0.5)}" y="65" text-anchor="middle" style="font-size:24px;${on.has(i) ? "fill:var(--onfill)" : ""}">${c}</text>${on.has(i) ? `<text x="${x(i + 0.5)}" y="22" text-anchor="middle" style="fill:var(--hot)">${on.get(i) + 1}</text>` : ""}`).join("")}${Array.from({ length: n + 1 }, (_, i) => `<text x="${x(i)}" y="104" text-anchor="middle">${i}</text><text class="s" x="${x(i)}" y="126" text-anchor="middle">${i < n ? minus(i - n) : ""}</text>`).join("")}</svg>`;
      const part = `${a ?? ""}:${b ?? ""}${step === 1 ? "" : ":" + step}`, result = take.map((i) => st.s[i]).join("");
      $("xc").innerHTML = code([`seq = "‹${st.s}›"`, `seq[‹${part}›]`, `'${result}'`]);
      $("xy").textContent = !result ? t("Nothing lies between these two marks in this direction, so Python returns an empty string. It is not an error.") : st.k === 0 ? t("A step of 0 is an error in Python. Step 1 is shown.") : step < 0 ? t("A negative step walks from right to left. The small numbers give the order.") : t("Letters taken: {n}. The stop mark itself is never included.", { n: result.length });
    };
    text("xs", st, "s", 12, "ACGT", draw, 1); slide("xa", st, "a", (v) => minus(v), () => { st.noA = false; draw(); }); slide("xb", st, "b", (v) => minus(v), () => { st.noB = false; draw(); }); slide("xk", st, "k", (v) => minus(v), draw);
    $("xna").onclick = () => { st.noA = !st.noA; draw(); }; $("xnb").onclick = () => { st.noB = !st.noB; draw(); };
    $("l-slice").querySelectorAll("[data-n]").forEach((el) => (el.onclick = () => { const [, a, b, step] = SETS[el.dataset.n]; st.noA = a === null; st.noB = b === null; st.a = a ?? 0; st.b = b ?? 0; st.k = step; for (const id of ["xa", "xb", "xk"]) $(id).sync(); draw(); }));
    draw();
  },

  sets(st) {
    const GENES = ["TP53", "BRCA1", "MYC", "EGFR", "KRAS", "PTEN", "RB1", "APC", "VHL"];
    st.at ??= [3, 1, 3, 2, 1, 0, 2, 3, 0]; st.op ??= "&";
    const OPS = { "&": ["In both", (v) => v === 3], "|": ["In either", (v) => v > 0], "-": ["Only in A", (v) => v === 1], "^": ["In exactly one", (v) => v === 1 || v === 2] };
    $("l-sets").innerHTML = `<p>${t("Tap a gene to move it: outside, only A, only B, both.")}</p><div class="row">${Object.entries(OPS).map(([o, [n]]) => `<button type="button" data-o="${o}"><b style="font-family:monospace">A ${o === "&" ? "&amp;" : o} B</b>&ensp;${t(n)}</button>`).join("")}</div><div id="vf"></div><div id="vc"></div><p class="say" id="vy" aria-live="polite"></p>`;
    const X = [595, 150, 480, 315], where = ["neither set", "only A", "only B", "both"];
    const draw = () => {
      const test = OPS[st.op][1], count = [0, 0, 0, 0], spots = GENES.map((g, i) => { const v = st.at[i], q = count[v]++; return [g, i, v, q]; });
      const region = (v) => (test(v) ? "var(--hot)" : "var(--card)");
      $("vf").innerHTML = `<svg class="f" viewBox="0 0 660 262" role="img" aria-label="${t("Two overlapping circles, with the chosen region filled")}"><defs><clipPath id="vA"><circle cx="230" cy="130" r="122"/></clipPath></defs><circle cx="230" cy="130" r="122" fill="${region(1)}"/><circle cx="400" cy="130" r="122" fill="${region(2)}"/><circle cx="400" cy="130" r="122" fill="${region(3)}" clip-path="url(#vA)"/><circle cx="230" cy="130" r="122" fill="none" stroke="var(--ink)" stroke-width="2"/><circle cx="400" cy="130" r="122" fill="none" stroke="var(--ink)" stroke-width="2"/><text x="120" y="30" style="font-size:24px">A</text><text x="496" y="30" style="font-size:24px">B</text>${spots.map(([g, i, v, q]) => { const y = 131 + (q - (count[v] - 1) / 2) * 27; return `<g class="gene" data-i="${i}" role="button" tabindex="0" aria-label="${g}: ${t(where[v])}"><rect x="${X[v] - 36}" y="${y - 13}" width="72" height="25" rx="12" fill="transparent"/><text x="${X[v]}" y="${y + 5}" text-anchor="middle" style="font-size:16px;${v && test(v) ? "fill:light-dark(#fff,#23103f)" : ""}">${g}</text></g>`; }).join("")}</svg>`;
      const list = (f) => GENES.filter((_, i) => f(st.at[i])), show = (l) => (l.length ? `{${l.map((g) => `"${g}"`).join(", ")}}` : "set()"), out = list(test);
      $("vc").innerHTML = code([`A = ${show(list((v) => v & 1))}`, `B = ${show(list((v) => v & 2))}`, `A ‹${st.op}› B`, show(out)]);
      $("vy").textContent = t("Genes in the result: {n}. A set keeps no order and no duplicates, so checking membership stays fast however large it grows.", { n: out.length });
      $("l-sets").querySelectorAll("[data-o]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.o === st.op));
      $("vf").querySelectorAll(".gene").forEach((g) => { const go = () => { const i = +g.dataset.i; st.at[i] = (st.at[i] + 1) % 4; draw(); $("vf").querySelector(`[data-i="${i}"]`).focus({ preventScroll: true }); }; g.onclick = go; g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }; });
    };
    $("l-sets").querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => { st.op = b.dataset.o; draw(); }));
    draw();
  },

  codons(st) {
    st.s ??= "ATGGCCGAAAAATGGCATTGTTAA"; st.ref ??= st.s; st.f ??= 0; st.rev ??= false;
    $("l-codons").innerHTML = `<label class="t">${t("DNA, up to 30 letters")}<input type="text" id="cs" autocomplete="off" spellcheck="false"></label><div class="row" style="margin-top:12px">${[0, 1, 2].map((f) => `<button type="button" data-f="${f}">${t("Frame {n}", { n: f + 1 })}</button>`).join("")}<button type="button" id="crev">${t("Other strand")}</button></div><p>${t("Tap a letter to mutate it.")}</p><div id="cdn" class="codons"></div><div id="cc"></div><p class="say" id="cyy" aria-live="polite"></p><button type="button" id="cback">${t("Undo all mutations")}</button>`;
    let last = "";
    const read = (s) => (st.rev ? P.revcomp(s) : s).slice(st.f);
    const judge = (before, after) => {
      const a = P.translate(read(before)), b = P.translate(read(after)), i = [...a].findIndex((c, q) => c !== b[q]);
      if (i < 0) return t("Silent: the protein is unchanged. Several codons can stand for the same amino acid.");
      return b[i] === "*" ? t("Nonsense: codon {i} is now a stop, so the protein ends early.", { i: i + 1 }) : a[i] === "*" ? t("The stop is gone. The ribosome reads on past the end.") : t("Missense: amino acid {i} changes from {a} to {b}.", { i: i + 1, a: a[i], b: b[i] });
    };
    const draw = () => {
      const strand = st.rev ? P.revcomp(st.s) : st.s, protein = P.translate(strand.slice(st.f)), stop = protein.indexOf("*");
      const cell = (i) => { const real = st.rev ? st.s.length - 1 - i : i; return `<button type="button" class="${strand[i]}${st.s[real] !== st.ref[real] ? " new" : ""}" data-i="${real}" aria-label="${t("Position {n}: {c}", { n: real + 1, c: strand[i] })}">${strand[i]}</button>`; };
      let html = st.f ? `<span class="codon off"><span>${Array.from({ length: st.f }, (_, i) => cell(i)).join("")}</span><b>&nbsp;</b></span>` : "";
      for (let q = 0, i = st.f; i < strand.length; q++, i += 3) { const whole = i + 3 <= strand.length, a = protein[q]; html += `<span class="codon${!whole || (stop >= 0 && q > stop) ? " off" : ""}${a === "*" ? " stop" : a === "M" ? " start" : ""}"><span>${Array.from({ length: Math.min(3, strand.length - i) }, (_, d) => cell(i + d)).join("")}</span><b>${whole ? a : "&nbsp;"}</b></span>`; }
      $("cdn").innerHTML = html;
      $("cc").innerHTML = code([`from Bio.Seq import Seq`, `dna = Seq("‹${st.s}›")`, `dna${st.rev ? "‹.reverse_complement()›" : ""}${st.f ? `[‹${st.f}›:]` : ""}.translate()`, `Seq('${protein}')`]);
      const rest = (strand.length - st.f) % 3;
      $("cyy").textContent = last || (stop >= 0 ? t("The * is a stop codon, after {n} amino acids.", { n: stop }) : t("No stop codon in this frame.")) + (rest ? " " + t("The last {n} letters don’t fill a codon, and Biopython warns about them.", { n: rest }) : "");
      $("l-codons").querySelectorAll("[data-f]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.f === st.f)); $("crev").setAttribute("aria-pressed", st.rev);
      $("cdn").querySelectorAll("button").forEach((b) => (b.onclick = () => { const i = +b.dataset.i, was = st.s; st.s = was.slice(0, i) + "ACGT"[("ACGT".indexOf(was[i]) + 1) % 4] + was.slice(i + 1); $("cs").value = st.s; last = judge(was, st.s); draw(); $("cdn").querySelector(`[data-i="${i}"]`).focus({ preventScroll: true }); }));
    };
    text("cs", st, "s", 30, "ACGT", () => { st.ref = st.s; last = ""; draw(); }, 3);
    $("l-codons").querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { st.f = +b.dataset.f; last = ""; draw(); }));
    $("crev").onclick = () => { st.rev = !st.rev; last = ""; draw(); }; $("cback").onclick = () => { st.s = st.ref; $("cs").value = st.s; last = ""; draw(); };
    draw();
  },

  charge(st) {
    st.s ??= "MKRHDEYCKKLEAKE"; st.bug ??= false;
    $("l-charge").innerHTML = `<label class="t">${t("Protein, up to 24 amino acids")}<input type="text" id="qs" autocomplete="off" spellcheck="false"></label><div class="row" style="margin-top:12px"><button type="button" id="qg">get(aa, 0)</button><button type="button" id="qb">get('aa', 0)</button></div><div id="qf"></div><div id="qc"></div><p class="say" id="qy" aria-live="polite"></p>`;
    const draw = () => {
      const add = [...st.s].map((c) => (st.bug ? 0 : P.CHARGE[c] || 0)), run = []; let sum = -0.002;
      for (const a of add) run.push((sum += a));
      const high = Math.max(1.5, ...run.map(Math.abs)), w = 640 / add.length, y = (v) => 90 - (v / high) * 74;
      $("qf").innerHTML = `<svg class="f" style="margin:8px 0" viewBox="0 0 660 208" role="img" aria-label="${t("Charge of each amino acid as bars, with the running total as a line")}"><path d="M10 90H650" stroke="var(--soft)"/>${add.map((a, i) => `${Math.abs(a) > 0.02 ? `<rect x="${10 + i * w + w * 0.18}" y="${Math.min(90, y(a))}" width="${w * 0.64}" height="${Math.abs(y(a) - 90)}" fill="var(--${a > 0 ? "C" : "T"})"/>` : ""}<text class="m" x="${10 + (i + 0.5) * w}" y="198" text-anchor="middle">${st.s[i]}</text>`).join("")}<path d="M${run.map((v, i) => `${10 + (i + 0.5) * w} ${y(v)}`).join("L")}" fill="none" stroke="var(--hot)" stroke-width="3.5" stroke-linejoin="round"/>${run.map((v, i) => `<circle cx="${10 + (i + 0.5) * w}" cy="${y(v)}" r="4" fill="var(--hot)"/>`).join("")}</svg>`;
      $("qg").setAttribute("aria-pressed", !st.bug); $("qb").setAttribute("aria-pressed", st.bug);
      $("qc").innerHTML = code([`CHARGE = {"C": -.045, "D": -.999, "E": -.998, "H": .091,`, `          "K": 1, "R": 1, "Y": -.001}`, `charge = -0.002  # ${t("the two ends of the chain")}`, `for aa in "‹${st.s}›":`, `    charge += CHARGE.get(‹${st.bug ? "'aa'" : "aa"}›, 0)`, `print(round(charge, 3))`, `${+sum.toFixed(3)}`]);
      const plus = [...st.s].filter((c) => "KR".includes(c)).length, less = [...st.s].filter((c) => "DE".includes(c)).length;
      $("qy").textContent = st.bug ? t("With quotes, Python looks up the word aa instead of the letter. It is never in the dictionary, so get returns 0 every time. No error, only a wrong answer.") : t("K and R add charge ({p} of them), D and E remove it ({m}). The line is the running total.", { p: plus, m: less });
    };
    text("qs", st, "s", 24, AA, draw, 1); $("qg").onclick = () => { st.bug = false; draw(); }; $("qb").onclick = () => { st.bug = true; draw(); };
    draw();
  },

  window(st) {
    st.s ??= "SLRSGLLSPRVMEWKLSRSALGPLLSRVDFMWHKCYEMWN"; st.w ??= 15; st.i ??= 0; st.short ??= false;
    $("l-window").innerHTML = `<label class="t">${t("Protein, up to 48 amino acids")}<input type="text" id="ws" autocomplete="off" spellcheck="false" style="font-size:16px;letter-spacing:.04em"></label><div class="cts" style="margin-top:12px">${range("ww", t("Window length"), 3, 20, 1)}${range("wi", t("Window start"), 0, 45, 1)}</div><div class="row"><button type="button" id="wa">range(len(seq) - w + 1)</button><button type="button" id="wb">range(len(seq) - w)</button></div><div id="wf"></div><div id="wc"></div><p class="say" id="wy" aria-live="polite"></p>`;
    const draw = () => {
      const all = P.windows(st.s, st.w), seen = st.short ? all.slice(0, -1) : all;
      $("wa").setAttribute("aria-pressed", !st.short); $("wb").setAttribute("aria-pressed", st.short);
      if (!seen.length) { $("wf").innerHTML = ""; $("wc").innerHTML = ""; $("wy").textContent = t("The window is longer than the protein."); return; }
      $("wi").max = seen.length - 1; st.i = Math.min(st.i, seen.length - 1); $("wi").sync();
      const best = seen.indexOf(Math.min(...seen)), real = all.indexOf(Math.min(...all)), n = st.s.length, w = 640 / n, high = Math.max(...all), low = Math.min(...all) - 2, y = (v) => 118 - ((v - low) / (high - low + 1)) * 100, box = (i, color, width) => `<rect x="${10 + i * w}" y="136" width="${st.w * w}" height="32" rx="4" fill="none" stroke="var(--${color})" stroke-width="${width}"/>`;
      $("wf").innerHTML = `<svg class="f" style="margin:8px 0" viewBox="0 0 660 176" role="img" aria-label="${t("Codon count for each window, with the lowest marked")}">${all.map((v, i) => `<rect data-i="${i}" x="${10 + i * w + 1}" y="${y(v)}" width="${w - 2}" height="${122 - y(v)}" fill="var(--${i >= seen.length ? "rule" : i === best ? "hot" : i === st.i ? "ink" : "fill"})"/>`).join("")}<path d="M10 122.5H650" stroke="var(--soft)"/>${[...st.s].map((c, i) => `<text class="m" x="${10 + (i + 0.5) * w}" y="158" text-anchor="middle" style="font-size:${Math.min(17, w * 1.25)}px">${c}</text>`).join("")}${box(best, "hot", 3)}${box(st.i, "ink", 1.5)}</svg>`;
      const piece = st.s.slice(best, best + st.w), ways = [...piece].reduce((p, c) => p * P.CODONS[c], 1);
      $("wc").innerHTML = code([`w = ‹${st.w}›`, `totals = [sum(CODONS[aa] for aa in seq[i:i + w])`, `          for i in ‹range(len(seq) - w${st.short ? "" : " + 1"})›]`, `best = totals.index(min(totals))`, `seq[best:best + w]`, `'${piece}'`]);
      $("wy").textContent = [t("This window: {n} codons. Lowest: {m}, starting at {i}.", { n: seen[st.i], m: seen[best], i: best }), t("That stretch could be written as {n} different DNA sequences.", { n: ways.toLocaleString("en-US") }), st.short && real !== best ? t("The true lowest is the last window, with {n}, and this loop never looks at it.", { n: all[real] }) : ""].filter(Boolean).join(" ");
      $("wf").querySelectorAll("[data-i]").forEach((r) => (r.onclick = () => { st.i = Math.min(+r.dataset.i, seen.length - 1); draw(); }));
    };
    text("ws", st, "s", 48, AA, draw, 3); slide("ww", st, "w", (v) => v, draw); slide("wi", st, "i", (v) => v, draw);
    $("wa").onclick = () => { st.short = false; draw(); }; $("wb").onclick = () => { st.short = true; draw(); };
    draw();
  },

  regex(st) {
    const SETS = [["Sugar site", "N[^P][ST][^P]", "MANVTLKNPSAGNGSDWNATPQRNFSK"], ["GC repeats", "(?:GC){3,}", "ATGATCGTACTGCGCGCTTCATGTGATGCGCGCGCGCAGACT"], ["TATA box", "TATA[AT]A[AT]", "GGCGCTATAAAAGGCTCCGTATATATCC"], ["Start to stop", "ATG(?:...)*?(?:TAA|TAG|TGA)", "CCATGGCATGTTAAGCATGAAATGACC"]];
    st.p ??= SETS[0][1]; st.s ??= SETS[0][2]; st.pro ??= "N-{P}-[ST]-{P}";
    $("l-regex").innerHTML = `<div class="row">${SETS.map(([n], i) => `<button type="button" data-n="${i}">${t(n)}</button>`).join("")}</div><label class="t">${t("Pattern")}<input type="text" id="rp" class="free" maxlength="60" autocomplete="off" spellcheck="false"></label><label class="t" style="margin-top:10px">${t("Sequence, up to 60 letters")}<input type="text" id="rs" autocomplete="off" spellcheck="false" style="letter-spacing:.04em"></label><div class="seq wrap" id="rq"></div><div id="rc"></div><p class="say" id="ry" aria-live="polite"></p><h3 style="margin-top:22px">${t("From PROSITE to a regular expression")}</h3><div class="row"><label style="flex:1 1 240px">${t("PROSITE pattern")}<input type="text" id="rx" class="free" maxlength="60" autocomplete="off" spellcheck="false"></label><button type="button" id="rgo">${t("Convert and use")}</button></div>`;
    const draw = () => {
      const { hits, error } = P.findAll(st.p, st.s);
      let html = "", at = 0;
      for (const [a, b] of hits || []) { html += st.s.slice(at, a) + `<mark>${st.s.slice(a, b)}</mark>`; at = b; }
      $("rq").innerHTML = html + st.s.slice(at);
      $("rc").innerHTML = error ? "" : code([`import re`, `for m in re.finditer(r"‹${st.p}›", seq):`, `    print(m.span(), m.group())`, ...hits.slice(0, 6).map(([a, b]) => `(${a}, ${b}) ${st.s.slice(a, b)}`)]);
      $("ry").textContent = error === "nested" ? t("This pattern repeats a group that already repeats. That can take almost for ever on a long sequence, so it isn’t run here.") : error ? t("This isn’t a complete pattern yet. Check the brackets.") : hits.length ? tn(hits.length, "{n} match. Matches never overlap: the search goes on after the end of the last one.", "{n} matches. Matches never overlap: the search goes on after the end of the last one.") : t("No match.");
    };
    const free = (id, key, then) => { const el = $(id); el.value = st[key]; el.oninput = () => { st[key] = el.value; then(); }; };
    free("rp", "p", draw); free("rx", "pro", () => {}); text("rs", st, "s", 60, "ABCDEFGHIJKLMNOPQRSTUVWXYZ", draw, 1);
    $("rgo").onclick = () => { st.p = P.fromProsite(st.pro); $("rp").value = st.p; draw(); };
    $("l-regex").querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => { [, st.p, st.s] = SETS[b.dataset.n]; $("rp").value = st.p; $("rs").value = st.s; draw(); }));
    draw();
  },

  digest(st) {
    const NAMES = Object.keys(P.ENZYMES), LADDER = [1200, 900, 700, 500, 400, 300, 200, 100];
    st.mix ??= ["EcoRI", "HindIII"]; st.ring ??= false; st.time ??= 1;
    $("l-digest").innerHTML = `<div class="row"><button type="button" id="gl">${t("Linear DNA")}</button><button type="button" id="gr">${t("Circular DNA")}</button><button type="button" id="grun">${t("Run the gel again")}</button></div>${range("gt", t("Running time"), 0, 1.4, 0.02)}<h3 style="margin-top:14px">${t("Lane 6: mix your own")}</h3><div class="row">${NAMES.map((n) => `<button type="button" data-e="${n}">${n}</button>`).join("")}</div><div id="gm"></div><div id="gc"></div><p class="say" id="gy" aria-live="polite"></p>`;
    const gel = gelTank($("m-digest"));
    const draw = (restart) => {
      const lane = (e) => P.fragments(1200, P.cuts(P.PLASMID, e, st.ring), st.ring), at = P.cuts(P.PLASMID, st.mix, st.ring), mine = P.fragments(1200, at, st.ring);
      gel.set([LADDER, ...NAMES.map((n) => lane([n])), mine], st.time, restart);
      $("gl").setAttribute("aria-pressed", !st.ring); $("gr").setAttribute("aria-pressed", st.ring);
      $("l-digest").querySelectorAll("[data-e]").forEach((b) => b.setAttribute("aria-pressed", st.mix.includes(b.dataset.e)));
      const X = (i) => 10 + (i / 1200) * 640;
      $("gm").innerHTML = `<svg class="f" viewBox="0 0 660 84" role="img" aria-label="${t("Map of the 1,200-letter molecule with the cuts marked")}"><rect x="10" y="44" width="640" height="14" rx="${st.ring ? 7 : 2}" fill="var(--soft)"/>${st.mix.flatMap((n) => P.cuts(P.PLASMID, [n], st.ring).map((c) => `<path d="M${X(c)} 34V68" stroke="var(--hot)" stroke-width="3"/><text x="${X(c)}" y="${st.mix.indexOf(n) % 2 ? 14 : 29}" class="e" text-anchor="middle">${n}</text>`)).join("")}<text class="s" x="10" y="80">1</text><text class="s" x="650" y="80" text-anchor="end">1,200</text></svg>`;
      $("gc").innerHTML = code([`from Bio.Restriction import RestrictionBatch, ${st.mix.join(", ") || "EcoRI"}`, `mix = RestrictionBatch([‹${st.mix.join(", ")}›])`, `mix.search(dna, linear=‹${st.ring ? "False" : "True"}›)`, `{${st.mix.map((n) => `${n}: [${P.cuts(P.PLASMID, [n], st.ring).map((c) => c + 1).join(", ")}]`).join(", ")}}`]);
      $("gy").textContent = !st.mix.length ? t("No enzyme, no cuts. Lane 6 shows the whole molecule.") : t("Lane 6: {c} cuts give {f} pieces: {list}.", { c: at.length, f: mine.length, list: [...mine].sort((a, b) => b - a).join(", ") }) + " " + (new Set(mine).size < mine.length ? t("Two pieces of equal size share one band.") : st.ring ? t("On a ring, the number of pieces equals the number of cuts.") : t("On a line, there is one more piece than there are cuts."));
    };
    slide("gt", st, "time", (v) => (v > 1.1 ? t("too long") : Math.round(v * 60) + " min"), () => draw(false));
    $("gl").onclick = () => { st.ring = false; draw(true); }; $("gr").onclick = () => { st.ring = true; draw(true); }; $("grun").onclick = () => draw(true);
    $("l-digest").querySelectorAll("[data-e]").forEach((b) => (b.onclick = () => { const e = b.dataset.e; st.mix = st.mix.includes(e) ? st.mix.filter((x) => x !== e) : NAMES.filter((x) => x === e || st.mix.includes(x)); draw(true); }));
    draw(true);
  },

  melt(st) {
    st.f ??= "TGCAGTACGTATCGT"; st.r ??= "GCCATTGGCAACCTGA"; st.salt ??= 50;
    $("l-melt").innerHTML = `<label class="t">${t("Forward primer")}<input type="text" id="tf" autocomplete="off" spellcheck="false"></label><label class="t" style="margin-top:10px">${t("Reverse primer")}<input type="text" id="tr" autocomplete="off" spellcheck="false"></label><div style="margin-top:12px">${range("ts", t("Salt, mM"), 10, 500, 10)}</div><div id="tmf"></div><div id="tmc"></div><p class="say" id="tmy" aria-live="polite"></p>`;
    const draw = () => {
      const row = (name, s) => { const tm = P.meltingPoint(s, st.salt), quick = P.wallace(s), gc = [...s].filter((c) => "GC".includes(c)).length; return { tm, html: `<b>${name}</b><i class="h" style="width:${Math.max(0, tm)}%"></i><b>${tm.toFixed(1)} °C</b><span>${t("Rule of thumb")}</span><i style="width:${Math.min(100, quick)}%"></i><span>${quick} °C</span><span>${t("G and C")}</span><i style="width:${(gc / s.length) * 100}%;background:var(--rule)"></i><span>${Math.round((gc / s.length) * 100)}%</span>` }; };
      const a = row(t("Forward"), st.f), b = row(t("Reverse"), st.r), gap = Math.abs(a.tm - b.tm);
      $("tmf").innerHTML = `<div class="bar" style="grid-template-columns:auto minmax(0,1fr) auto;gap:5px 12px">${a.html}<span style="grid-column:1/-1;height:8px"></span>${b.html}</div>`;
      $("tmc").innerHTML = code([`from Bio.SeqUtils import MeltingTemp as mt`, `mt.Tm_NN("‹${st.f}›", Na=‹${st.salt}›)`, a.tm.toFixed(2), `mt.Tm_NN("‹${st.r}›", Na=‹${st.salt}›)`, b.tm.toFixed(2)]);
      $("tmy").textContent = t("The two primers melt {d} °C apart.", { d: gap.toFixed(1) }) + " " + (gap > 5 ? t("That is too far for one reaction. Lengthen the cooler primer or shorten the warmer one.") : t("Close enough to work in the same reaction."));
    };
    text("tf", st, "f", 26, "ACGT", draw, 6); text("tr", st, "r", 26, "ACGT", draw, 6); slide("ts", st, "salt", (v) => v, draw);
    draw();
  },
};
