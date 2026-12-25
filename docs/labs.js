// The controls and flat figures. All results come from core.js.
import * as C from "./core.js";
import { alignTable, rockerShaft, seedComb } from "./bench.js";
import { t, tn } from "./i18n.js";

import { $, dna, paint, range, slide, text, facts, pct, minus, pressed } from "./ui.js";

export const LABS = {
  align(st) {
    st.V ??= "ATCTGC"; st.W ??= "ACTAAGC"; st.match ??= 1; st.mis ??= 1; st.gap ??= 1; st.local ??= false; st.at ??= [4, 3];
    $("ui-align").innerHTML = `<div class="row"><label style="flex:1 1 150px">${t("V, up to 8 letters")}<input type="text" id="av" autocomplete="off" spellcheck="false"></label><label style="flex:1 1 150px">${t("W, up to 8 letters")}<input type="text" id="aw" autocomplete="off" spellcheck="false"></label></div>
      <div class="cts">${range("am", t("Match"), 0.5, 5, 0.5)}${range("ax", t("Mismatch"), 0, 5, 0.5)}${range("ag", t("Gap"), 0.5, 5, 0.5)}</div>
      <div class="row"><button type="button" id="aG">${t("Whole sequences")}</button><button type="button" id="aL">${t("Best local part")}</button></div>
      <div class="seq" id="aseq"></div><p class="lead" id="asay" aria-live="polite"></p>`;
    const table = alignTable($("m-align"), (i, j) => { st.at = [i, j]; pin(); });
    let r, w;
    const pin = () => {
      const [i, j] = st.at, ways = C.candidates(r.S, st.V, st.W, w, i, j), s = r.S[i][j];
      const name = { d: () => (st.V[i - 1] === st.W[j - 1] ? t("{a} matches {b}", { a: st.V[i - 1], b: st.W[j - 1] }) : t("{a} against {b}", { a: st.V[i - 1], b: st.W[j - 1] })), u: () => t("{a} against a gap", { a: st.V[i - 1] }), l: () => t("a gap against {b}", { b: st.W[j - 1] }) };
      const row = (label, sum, total) => `<span>${label}</span><span>${sum}</span><b${total === s ? ' style="color:var(--hot)"' : ""}>${minus(total)}${total === s ? " ←" : ""}</b>`;
      $("pin").innerHTML = `<div class="row"><label>${t("Letters of V")}<br><select id="pi">${Array.from({ length: st.V.length + 1 }, (_, q) => `<option${q === i ? " selected" : ""}>${q}</option>`).join("")}</select></label><label>${t("Letters of W")}<br><select id="pj">${Array.from({ length: st.W.length + 1 }, (_, q) => `<option${q === j ? " selected" : ""}>${q}</option>`).join("")}</select></label></div>
        <p style="margin-bottom:6px">${t("Best score for {a} against {b}. You can also click a pin. The brown pins are the ones it can come from.", { a: `<b>${paint(st.V.slice(0, i)) || t("nothing")}</b>`, b: `<b>${paint(st.W.slice(0, j)) || t("nothing")}</b>` })}</p>
        <div class="bar" style="grid-template-columns:auto auto 1fr;justify-content:start;gap:3px 24px">${ways.map(([sum, d, from, step]) => row(name[d](), `${minus(from)} ${step < 0 ? "−" : "+"} ${Math.abs(step)}`, sum)).join("")}${st.local ? row(t("start fresh"), "", 0) : ""}${!ways.length ? row(t("the empty start"), "", 0) : ""}</div>`;
      for (const id of ["pi", "pj"]) $(id).onchange = () => { st.at = [+$("pi").value, +$("pj").value]; pin(); $(id).focus(); };
      table.pick(i, j);
    };
    const draw = () => {
      w = { match: st.match, mis: st.mis, gap: st.gap }; r = C.align(st.V, st.W, w, st.local);
      st.at = [Math.min(st.at[0], st.V.length), Math.min(st.at[1], st.W.length)];
      $("aG").setAttribute("aria-pressed", !st.local); $("aL").setAttribute("aria-pressed", st.local);
      const same = r.top.filter((c, i) => c === r.bottom[i]).length, gaps = [...r.top, ...r.bottom].filter((c) => c === "-").length, bad = r.top.length - same - gaps;
      $("aseq").innerHTML = r.top.length ? `${paint(r.top.join(""))}\n${r.top.map((c, i) => (c === r.bottom[i] ? "|" : " ")).join("")}\n${paint(r.bottom.join(""))}` : `\n${t("nothing in common")}\n`;
      $("asay").textContent = t("Score {s}: {a} × {m} for matches, minus {b} × {x} for mismatches, minus {c} × {g} for gaps.", { s: minus(r.score), a: same, m: st.match, b: bad, x: st.mis, c: gaps, g: st.gap });
      table.set(st.V, st.W, w, r, (i, j) => C.candidates(r.S, st.V, st.W, w, i, j)); pin();
    };
    text("av", st, "V", 8, "ACGT", draw); text("aw", st, "W", 8, "ACGT", draw);
    slide("am", st, "match", (v) => "+" + v, draw); slide("ax", st, "mis", (v) => (v ? "−" + v : "0"), draw); slide("ag", st, "gap", (v) => "−" + v, draw);
    $("aG").onclick = () => { st.local = false; draw(); }; $("aL").onclick = () => { st.local = true; draw(); };
    draw();
  },

  fold(st) {
    st.R ??= "GGCAUCGAAAGAUGACGAAAGUCC"; st.loop ??= 3;
    const SETS = { "Two hairpins": "GGCAUCGAAAGAUGACGAAAGUCC", "One hairpin": "GGGCUAGAAAUAGCCC", "All A and G": "AAGAGGAAGAGAAG" };
    $("l-fold").innerHTML = `<label class="t">${t("RNA, up to 26 letters")}<input type="text" id="fr" autocomplete="off" spellcheck="false"></label><div class="row" style="margin-top:10px">${Object.keys(SETS).map((s) => `<button type="button" data-s="${s}">${t(s)}</button>`).join("")}</div>${range("fl", t("Fewest letters inside a hairpin loop"), 0, 6, 1)}<div id="ff"></div><p class="say" id="fs" aria-live="polite"></p>`;
    const draw = () => {
      const { pairs, count } = C.fold(st.R, st.loop), n = st.R.length, gap = 640 / Math.max(n, 12), x = (i) => 10 + gap * (i + 0.5), tall = Math.max(60, ...pairs.map(([i, j]) => ((j - i) * gap) / 2.4)), y = tall + 12;
      const mark = Array(n).fill("."); pairs.forEach(([i, j]) => { mark[i] = "("; mark[j] = ")"; });
      $("ff").innerHTML = `<svg class="f" viewBox="0 0 660 ${y + 52}" role="img" aria-label="${t("{n} base pairs drawn as nested arcs", { n: count })}">${pairs.map(([i, j]) => `<path d="M${x(i)} ${y}A${(x(j) - x(i)) / 2} ${((j - i) * gap) / 2.4} 0 0 1 ${x(j)} ${y}" fill="none" stroke="var(--${/G/.test(st.R[i] + st.R[j]) && /U/.test(st.R[i] + st.R[j]) ? "soft" : "fill"})" stroke-width="3"/>`).join("")}${[...st.R].map((c, i) => `<text class="m ${c}" x="${x(i)}" y="${y + 20}" text-anchor="middle">${c}</text><text class="m" x="${x(i)}" y="${y + 42}" text-anchor="middle">${mark[i]}</text>`).join("")}</svg>`;
      const alone = n - 2 * count;
      $("fs").textContent = tn(count, "{n} pair, {k} letters left alone.", "{n} pairs, {k} letters left alone.", { k: alone }) + " " + (count === 0 ? t("No letters here can pair.") : st.loop < 3 ? t("The book’s simple formula lets even neighbours pair. A real strand can’t bend that tightly and needs about 3 letters in the loop.") : t("Brackets show the same fold as text: each ( pairs with its )."));
    };
    text("fr", st, "R", 26, "ACGU", draw, 1); slide("fl", st, "loop", (v) => v, draw);
    $("l-fold").querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { st.R = SETS[b.dataset.s]; $("fr").value = st.R; draw(); }));
    draw();
  },

  hmm(st) {
    st.X ??= "ATTACGCGACCGTTAATC"; st.stay ??= 0.88; st.gc ??= 0.75;
    $("l-hmm").innerHTML = `<label class="t">${t("DNA, 18 letters. Tap a letter on the machine to change it.")}<input type="text" id="hx" autocomplete="off" spellcheck="false"></label><div class="cts" style="margin-top:12px">${range("hs", t("Chance of staying in the same state"), 0.5, 0.99, 0.01)}${range("hg", t("Share of C and G in an island"), 0.5, 0.95, 0.01)}</div><div class="row"><button type="button" id="h1">${t("Limp springs, 50%")}</button><button type="button" id="h2">${t("Stiff springs, 97%")}</button></div><div class="seq" id="hq" style="font-size:clamp(14px,3.6vw,20px)"></div><p class="say" id="hy" aria-live="polite"></p>`;
    const cycle = (i) => { const X = [...st.X]; X[i] = "ACGT"["ACGT".indexOf(X[i]) + 1] || "A"; st.X = X.join(""); $("hx").value = st.X; draw(); };
    const shaft = rockerShaft($("m-hmm"), cycle);
    const draw = () => {
      const r = C.hmm(st.X, st.stay, st.gc), path = r.path.map((p) => (p ? "·" : "I")).join(""), tie = Math.abs(st.stay - 0.5) < 1e-9;
      shaft.set([...st.X], st.stay, r);
      $("hq").innerHTML = `${paint(st.X)}  ${t("letters")}\n${path}  ${t("best path")}\n${r.post.map((p) => Math.min(9, Math.floor(p * 10))).join("")}  ${t("island, in tenths")}`;
      const top = r.post.indexOf(Math.max(...r.post)), off = r.post.filter((p, i) => p > 0.5 !== (r.path[i] === 0)).length;
      const odd = [...st.X].filter((c, i) => /[CG]/.test(c) !== r.post[i] > 0.5).length;
      $("hy").textContent = st.gc === 0.5 ? t("Both states now write the same letters, so the sequence tells you nothing.") : tie ? t("Limp springs. Each C or G reads as island and each A or T as background, whatever its neighbours say.") : [t("Letter {i} is the surest island, at {p}.", { i: top + 1, p: pct(r.post[top], 0) }), odd ? tn(odd, "Neighbours outvote {n} letter.", "Neighbours outvote {n} letters.") : "", off ? tn(off, "The best path and the rockers disagree at {n} position.", "The best path and the rockers disagree at {n} positions.") : t("The best path agrees with every rocker.")].filter(Boolean).join(" ");
    };
    text("hx", st, "X", 18, "ACGT", draw, 18); slide("hs", st, "stay", (v) => pct(v, 0), draw); slide("hg", st, "gc", (v) => pct(v, 0), draw);
    $("h1").onclick = () => { st.stay = 0.5; $("hs").sync(); draw(); }; $("h2").onclick = () => { st.stay = 0.97; $("hs").sync(); draw(); };
    draw();
  },

  shift(st) {
    st.A ??= "TTCAGGATACGTTAGCCATA"; st.B ??= "GGATACGTAAGC"; st.s ??= 0; st.n ??= 5;
    $("l-shift").innerHTML = `<div class="row"><label style="flex:1 1 220px">${t("A, up to 22 letters")}<input type="text" id="sa" autocomplete="off" spellcheck="false"></label><label style="flex:1 1 220px">${t("B, up to 22 letters")}<input type="text" id="sb" autocomplete="off" spellcheck="false"></label></div>${range("ss", t("Shift of B"), -21, 21, 1)}<div class="seq" id="sq" style="font-size:clamp(11px,2.9vw,19px)"></div><div id="sf"></div><p class="say" id="sy" aria-live="polite"></p><button type="button" id="sbest">${t("Go to the best shift")}</button><h3 style="margin-top:26px">${t("The cost for two long sequences")}</h3>${range("sn", t("Length n"), 2, 8, 0.5)}<div id="sc"></div>`;
    const draw = () => {
      const el = $("ss"); el.min = -(st.B.length - 1); el.max = st.A.length - 1; st.s = Math.max(+el.min, Math.min(+el.max, st.s)); el.sync?.();
      const { tracks, total } = C.matchCounts(st.A, st.B), zero = st.B.length - 1, n = total.length, high = Math.max(4, ...total), pad = Math.max(0, -st.s), w = 640 / n;
      const hit = (i) => st.A[i] && st.A[i] === st.B[i - st.s];
      const wide = Math.max(st.A.length, st.B.length + Math.max(0, st.s));
      const line = (s, shift, isA) => " ".repeat(shift) + [...s].map((c, i) => (hit(isA ? i : i + st.s) ? `<i class="${c}">${c}</i>` : `<i style="opacity:.45">${c}</i>`)).join("");
      $("sq").innerHTML = `${line(st.A, pad, true)}\n${" ".repeat(Math.max(0, pad))}${Array.from({ length: Math.max(0, wide) }, (_, i) => (hit(i) ? "|" : " ")).join("")}\n${line(st.B, Math.max(0, st.s), false)}`;
      $("sf").innerHTML = `<svg class="f" viewBox="0 0 660 176" role="img" aria-label="${t("Matches at each shift")}">${total.map((_, i) => { let y = 140; const x = 10 + i * w; return `<g data-i="${i}" style="cursor:pointer"><rect x="${x}" y="0" width="${w}" height="146" fill="${i - zero === st.s ? "var(--rule)" : "transparent"}"/>${[..."ACGT"].map((c) => { const h = (tracks[c][i] / high) * 128; y -= h; return h ? `<rect class="${c}" x="${x + w * 0.14}" y="${y}" width="${w * 0.72}" height="${h}"/>` : ""; }).join("")}</g>`; }).join("")}<path d="M10 140.5H650" stroke="var(--soft)"/>${[0, zero, n - 1].map((i, q) => `<text class="s" x="${10 + (i + 0.5) * w}" y="162" text-anchor="${["start", "middle", "end"][q]}">${q === 1 ? t("shift 0") : minus(i - zero)}</text>`).join("")}</svg>`;
      $("sf").querySelectorAll("[data-i]").forEach((g) => (g.onclick = () => { st.s = +g.dataset.i - zero; draw(); }));
      const i = st.s + zero, best = Math.max(...total);
      $("sy").textContent = tn(total[i], "{n} match at shift {s}: {list}.", "{n} matches at shift {s}: {list}.", { s: minus(st.s), list: [..."ACGT"].map((c) => t("{n} from {c}", { n: tracks[c][i], c })).join(", ") }) + " " + (total[i] === best ? t("That is the most at any shift.") : t("The best shift has {n}.", { n: best }));
      $("sbest").onclick = () => { st.s = total.indexOf(best) - zero; draw(); };
    };
    const cost = () => {
      const n = 10 ** st.n, slow = n * n, fast = 4 * n * Math.log2(n), say = (x) => (x < 1e6 ? Math.round(x).toLocaleString("en-US") : x.toExponential(1).replace(/e\+(\d+)/, (_, e) => " × 10" + [...e].map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("")));
      const wide = (x) => Math.max(1, (Math.log10(x) / 16) * 100);
      $("sc").innerHTML = `<div class="bar" style="grid-template-columns:auto minmax(0,1fr) auto"><span>${t("Direct, n²")}</span><i class="h" style="width:${wide(slow)}%"></i><b>${say(slow)}</b><span>FFT, 4 n log₂ n</span><i style="width:${wide(fast)}%"></i><b>${say(fast)}</b></div><p class="say">${slow > fast ? t("The transform does about {n} times less work.", { n: say(slow / fast) }) : t("For short sequences the direct count is cheaper.")} ${t("Bars use a log scale and ignore constant factors.")}</p>`;
    };
    text("sa", st, "A", 22, "ACGT", draw); text("sb", st, "B", 22, "ACGT", draw); slide("ss", st, "s", minus, draw); slide("sn", st, "n", (v) => Math.round(10 ** v).toLocaleString("en-US"), cost);
    draw(); cost();
  },

  seeds(st) {
    const NAMES = [["11111111111", "11 in a row (BLAST)"], ["111010010100110111", "11 spaced (PatternHunter)"], ["1101101101101101", "11 in a regular pattern"], ["1111111111", "10 in a row"]];
    st.seed ??= "111010010100110111"; st.p ??= 0.7; st.key ??= 23; st.pos ??= 0;
    $("l-seeds").innerHTML = `<div class="row">${NAMES.map(([s, n]) => `<button type="button" data-s="${s}">${t(n)}</button>`).join("")}</div>${range("dp", t("Similarity p, the chance that a column matches"), 0.5, 0.95, 0.01)}${range("dq", t("Comb position"), 0, 53, 1)}<div class="row" style="margin-top:8px"><button type="button" id="dplay"></button><button type="button" id="dnew">${t("New alignment")}</button></div><p class="say" id="dy" aria-live="polite"></p><h3 style="margin-top:14px">${t("Chance of finding a 64-column alignment")}</h3><div id="df"></div>`;
    let hits = [], auto = true;
    const comb = seedComb($("m-seeds"), (i) => { if (i !== st.pos) { st.pos = i; $("dq").sync(); } });
    const make = () => { let s = st.key * 7919 + 17; return Array.from({ length: 64 }, () => (s = (s * 48271) % 2147483647) / 2147483647 < st.p); };
    const play = (on) => { auto = on; $("dplay").textContent = on ? t("Pause the comb") : t("Run the comb"); comb.play(on); };
    const draw = () => {
      const A = make(); hits = comb.set(st.seed, A); $("dq").max = 64 - st.seed.length;
      $("l-seeds").querySelectorAll("[data-s]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.s === st.seed));
      const same = A.filter(Boolean).length, other = st.seed === "11111111111" ? "111010010100110111" : "11111111111", rival = C.hitsOf(other, A).length;
      $("dy").textContent = [t("This alignment has {n} matches in 64 columns.", { n: same }), hits.length ? tn(hits.length, "The comb drops in at {n} position.", "The comb drops in at {n} positions.") : t("The comb never drops in, so the search would miss it."), other === "11111111111" ? t("Hits with eleven in a row: {n}.", { n: rival }) : t("Hits with the spaced seed: {n}.", { n: rival })].join(" ");
      $("df").innerHTML = `<div class="bar" style="grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) auto">${NAMES.map(([s, n]) => { const v = C.sensitivity(C.SEEDS[s], st.p); return `<span>${t(n)}</span><i class="${s === st.seed ? "h" : ""}" style="width:${v * 100}%"></i><b>${pct(v)}</b>`; }).join("")}</div>${facts([[t("Expected hits per alignment"), C.expectedHits(st.seed, st.p).toFixed(2)], [t("Hits when there is at least one"), (C.expectedHits(st.seed, st.p) / C.sensitivity(C.SEEDS[st.seed], st.p)).toFixed(2)], [t("Chance hits, against 11 in a row"), st.seed === "1111111111" ? "4 ×" : t("the same")]])}`;
    };
    slide("dp", st, "p", (v) => pct(v, 0), draw); slide("dq", st, "pos", (v) => v + 1, () => { if (auto) { auto = false; $("dplay").textContent = t("Run the comb"); } comb.go(st.pos); });
    $("l-seeds").querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { st.seed = b.dataset.s; draw(); }));
    $("dplay").onclick = () => play(!auto); $("dnew").onclick = () => { st.key = Math.floor(Math.random() * 1e5); draw(); };
    draw(); play(true);
  },

  clusters(st) {
    const SETS = { "Page 187": [4, 2, 1, 3, 7, 8, 6, 5, 11, 9, 10], "Page 188": [4, 2, 3, 1, 11, 10, 9, 8, 7, 6, 5], "Undisturbed": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] };
    st.order ??= [...SETS["Page 187"]]; st.all ??= false; st.from ??= null;
    $("l-clusters").innerHTML = `<p>${t("Tap two genes to invert the segment between them. A minus sign and a darker tile mean the other strand.")}</p><div class="row">${Object.keys(SETS).map((s) => `<button type="button" data-s="${s}">${t(s)}</button>`).join("")}<button type="button" id="crand">${t("Random inversion")}</button></div><div class="grid" id="cg" style="grid-template-columns:repeat(11,minmax(0,1fr));gap:3px"></div><div id="cf"></div><button type="button" id="call"></button><div id="cd"></div><p class="say" id="cy" aria-live="polite"></p>`;
    const flip = (a, b) => { const mid = st.order.slice(a, b + 1).reverse().map((g) => -g); st.order.splice(a, b - a + 1, ...mid); };
    let last = "";
    const draw = () => {
      const r = C.clusters(st.order), real = (list) => list.filter(([a, b]) => b > a), show = real(st.all ? r.common : r.strong).sort((x, y) => x[1] - x[0] - y[1] + y[0] || x[0] - y[0]);
      $("cg").innerHTML = st.order.map((g, i) => `<button type="button" class="cell" data-i="${i}"${pressed(st.from === i)} style="${g < 0 && st.from !== i ? "background:var(--soft);color:var(--bg)" : ""}">${minus(g)}</button>`).join("");
      const rows = [];
      for (const s of show) { let q = 0; while (rows[q]?.some(([a, b]) => s[0] <= b && a <= s[1])) q++; (rows[q] ??= []).push(s); }
      const w = 660 / 11;
      $("cf").innerHTML = `<svg class="f" style="margin:10px 0" viewBox="0 0 660 ${rows.length * 13 + 4}" role="img" aria-label="${t("Common intervals as bars under the genes")}">${rows.map((row, q) => row.map(([a, b]) => `<rect x="${a * w + 4}" y="${q * 13 + 2}" width="${(b - a + 1) * w - 8}" height="8" rx="2" fill="var(--${r.strong.some((s) => s[0] === a && s[1] === b) ? "hot" : "fill"})"/>`).join("")).join("")}</svg>`;
      $("call").textContent = st.all ? t("Show only the strong intervals") : t("Show every common interval");
      $("cd").innerHTML = facts([[t("Common intervals of 2 or more genes"), real(r.common).length], [t("Strong ones"), real(r.strong).length], [t("Conserved segments"), r.segments.length]]);
      $("cy").textContent = st.from !== null ? t("Gene {g} chosen. Tap the other end, or the same gene to flip it alone.", { g: Math.abs(st.order[st.from]) }) : last || t("Each bar joins genes that sit together in both genomes.");
      $("cg").querySelectorAll("button").forEach((b) => (b.onclick = () => {
        const i = +b.dataset.i;
        if (st.from === null) { st.from = i; last = ""; } else { const a = Math.min(st.from, i), z = Math.max(st.from, i); flip(a, z); st.from = null; last = tn(z - a + 1, "Inverted {n} gene.", "Inverted {n} genes.") + " " + t("The inside of the segment keeps its common intervals. Those that cross its ends may break."); }
        draw(); $("cg").children[i].focus({ preventScroll: true });
      }));
    };
    $("l-clusters").querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { st.order = [...SETS[b.dataset.s]]; st.from = null; last = ""; draw(); }));
    $("crand").onclick = () => { const a = Math.floor(Math.random() * 10), b = a + 1 + Math.floor(Math.random() * (10 - a)); flip(a, b); st.from = null; last = t("Inverted places {a} to {b}.", { a: a + 1, b: b + 1 }); draw(); };
    $("call").onclick = () => { st.all = !st.all; draw(); };
    draw();
  },

  primers(st) {
    const START = ["11110000111100", "00001100000011", "00000011000000", "11111110000000", "00000001111111", "10100001010000"].map((s) => [...s].flatMap((c, i) => (c === "1" ? [i] : [])));
    // Targets 1–14. Primers D and E split them in half; A takes four from each half.
    START[0] = [0, 1, 2, 3, 7, 8, 9, 10]; START[1] = [4, 5, 11, 12]; START[2] = [6, 13];
    st.sets ??= START.map((s) => [...s]); st.on ??= [];
    $("l-primers").innerHTML = `<div class="row"><button type="button" id="pg">${t("Run greedy")}</button><button type="button" id="pb">${t("Show the best")}</button><button type="button" id="pc">${t("Clear")}</button><button type="button" id="pr">${t("Reset the board")}</button></div><p>${t("Tap a primer’s letter to use it. Tap a square to change what a primer covers.")}</p><div class="grid" id="pt" style="grid-template-columns:minmax(40px,1.6fr) repeat(14,minmax(0,1fr));gap:3px"></div><p class="say" id="py" aria-live="polite"></p>`;
    let told = "";
    const draw = () => {
      const got = new Set(st.on.flatMap((i) => st.sets[i]));
      $("pt").innerHTML = st.sets.map((s, i) => `<button type="button" class="cell" data-p="${i}"${pressed(st.on.includes(i))} aria-label="${t("Primer {p}", { p: "ABCDEF"[i] })}">${"ABCDEF"[i]}</button>` + Array.from({ length: 14 }, (_, k) => `<button type="button" class="cell" style="min-height:32px;border-color:var(--rule);background:${s.includes(k) ? (st.on.includes(i) ? "var(--hot)" : "var(--soft)") : "transparent"}" data-c="${i},${k}" aria-label="${t(s.includes(k) ? "Primer {p}, target {k}: covered" : "Primer {p}, target {k}: not covered", { p: "ABCDEF"[i], k: k + 1 })}"></button>`).join("")).join("") + `<span>${t("Covered")}</span>` + Array.from({ length: 14 }, (_, k) => `<span style="text-align:center;font-weight:700;color:var(--${got.has(k) ? "ok" : "soft"})">${got.has(k) ? "✓" : "–"}</span>`).join("");
      const full = got.size === 14;
      $("py").textContent = told || (st.on.length ? t("Primers used: {n}. Targets covered: {k} of 14.", { n: st.on.length, k: got.size }) + (full ? " " + t("Everything is covered. Can you do it with fewer?") : "") : t("Try to cover all 14 targets with as few primers as you can."));
      $("pt").querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { const i = +b.dataset.p; told = ""; st.on = st.on.includes(i) ? st.on.filter((x) => x !== i) : [...st.on, i]; draw(); $("pt").querySelector(`[data-p="${i}"]`).focus({ preventScroll: true }); }));
      $("pt").querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => { const [i, k] = b.dataset.c.split(",").map(Number), s = st.sets[i]; told = ""; st.sets[i] = s.includes(k) ? s.filter((x) => x !== k) : [...s, k]; draw(); $("pt").querySelector(`[data-c="${i},${k}"]`).focus({ preventScroll: true }); }));
    };
    const lost = t("Some target has no primer at all, so no cover exists.");
    $("pg").onclick = () => { const g = C.greedyCover(st.sets, 14), b = C.bestCover(st.sets, 14); st.on = g.picks.map((p) => p.set); told = g.done ? t("Greedy took {list}. Primers: {n}.", { list: g.picks.map((p) => `${"ABCDEF"[p.set]} (+${p.gain})`).join(", "), n: g.picks.length }) + " " + (b.length < g.picks.length ? t("The best cover needs only {n}.", { n: b.length }) : t("That is also the best possible.")) : lost; draw(); };
    $("pb").onclick = () => { const b = C.bestCover(st.sets, 14); if (b) st.on = b; told = b ? t("The best cover uses {n}: {list}. This tried all 64 combinations, which stops being possible with thousands of primers.", { n: b.length, list: b.map((i) => "ABCDEF"[i]).join(", ") }) : lost; draw(); };
    $("pc").onclick = () => { st.on = []; told = ""; draw(); }; $("pr").onclick = () => { st.sets = START.map((s) => [...s]); st.on = []; told = ""; draw(); };
    draw();
  },

  impute(st) {
    // Made-up log expression ratios: three genes that rise and fall together, three that mirror them, two of their own.
    const M = [[2.1, 1.6, 0.2, -1.4, -1.9, 0.6], [1.9, 1.8, 0.4, -1.1, -2.2, 0.4], [2.4, 1.3, 0.1, -1.6, -1.7, 0.9], [-1.8, -1.5, -0.3, 1.2, 2.0, -0.5], [-2.2, -1.2, 0.1, 1.5, 1.7, -0.8], [-1.6, -1.7, -0.4, 1.3, 2.3, -0.3], [0.3, -0.9, 1.8, 0.5, -0.2, 1.4], [0.1, 0.4, -0.2, 0.3, 0.2, -0.1]];
    st.gone ??= ["0,4", "4,1", "2,3"]; st.pick ??= "0,4"; st.K ??= 2;
    $("l-impute").innerHTML = `<p>${t("Tap a value to hide it. Tap a hidden one to see how it is filled.")}</p><div class="grid" id="ig" style="grid-template-columns:minmax(46px,1.2fr) repeat(6,minmax(0,1fr));gap:3px"></div><div style="margin-top:14px">${range("ik", t("Neighbours K"), 1, 7, 1)}</div><div class="row" style="margin-top:8px"><button type="button" id="irand">${t("Hide 6 at random")}</button><button type="button" id="iall">${t("Bring all back")}</button></div><div id="id"></div>`;
    const shade = (v) => `color-mix(in oklab, var(--${v > 0 ? "hot" : "C"}) ${Math.round(Math.min(1, Math.abs(v) / 2.6) * 78)}%, var(--card))`;
    const draw = () => {
      const H = M.map((r, i) => r.map((v, j) => (st.gone.includes(i + "," + j) ? null : v))), fill = Object.fromEntries(st.gone.map((g) => { const [i, j] = g.split(",").map(Number); return [g, { ...C.impute(H, i, j, st.K), truth: M[i][j] }]; }));
      if (!st.gone.includes(st.pick)) st.pick = st.gone.at(-1) ?? null;
      const now = fill[st.pick], near = new Map((now?.near || []).map((x) => [x.row, x])), col = st.pick ? +st.pick.split(",")[1] : -1;
      $("ig").innerHTML = `<span></span>${M[0].map((_, j) => `<span style="text-align:center">S${j + 1}</span>`).join("")}` + M.map((r, i) => `<span style="font-weight:600;color:var(--${near.has(i) ? "hot" : "ink"})">${t("Gene {n}", { n: i + 1 })}</span>` + r.map((v, j) => { const g = i + "," + j, gone = fill[g]; return `<button type="button" class="cell" data-g="${g}" style="font-size:clamp(12px,3.2vw,15px);border-color:transparent;${gone ? `background:repeating-linear-gradient(45deg,var(--card) 0 5px,var(--rule) 5px 8px);` : `background:${shade(v)};`}${g === st.pick ? "outline:3px solid var(--ink);" : near.has(i) && j === col ? "outline:2px solid var(--hot);" : ""}" aria-label="${t("Gene {n}, sample {s}: {v}", { n: i + 1, s: j + 1, v: gone ? t("hidden") : v })}">${gone ? "?" : minus(v.toFixed(1))}</button>`; }).join("")).join("");
      const err = (key) => Math.sqrt(st.gone.reduce((s, g) => s + (fill[g][key] - fill[g].truth) ** 2, 0) / st.gone.length), f2 = (x) => minus(x.toFixed(2));
      $("id").innerHTML = now ? facts([[t("True value"), f2(now.truth)], [t("Row average"), f2(now.mean)], [tn(now.near.length, "From {n} neighbour", "From {n} neighbours"), f2(now.knn)], [t("RMSE, row average"), err("mean").toFixed(2)], [t("RMSE, neighbours"), err("knn").toFixed(2)]]) + `<p class="say">${now.near.map((x) => t("Gene {n}: value {v}, distance {d}, weight {w}.", { n: x.row + 1, v: f2(x.value), d: x.d.toFixed(2), w: pct(x.weight, 0) })).join(" ")}</p>${st.gone.length > 1 ? `<button type="button" id="iback">${t("Bring this one back")}</button>` : ""}` : `<p class="say">${t("Nothing is hidden. Tap a value.")}</p>`;
      if ($("iback")) $("iback").onclick = () => { st.gone = st.gone.filter((g) => g !== st.pick); draw(); };
      $("ig").querySelectorAll("button").forEach((b) => (b.onclick = () => { const g = b.dataset.g; if (!st.gone.includes(g)) st.gone.push(g); st.pick = g; draw(); $("ig").querySelector(`[data-g="${g}"]`).focus({ preventScroll: true }); }));
    };
    slide("ik", st, "K", (v) => v, draw);
    $("irand").onclick = () => { const s = new Set(); while (s.size < 6) s.add(Math.floor(Math.random() * 8) + "," + Math.floor(Math.random() * 6)); st.gone = [...s]; st.pick = st.gone[0]; draw(); };
    $("iall").onclick = () => { st.gone = []; draw(); };
    draw();
  },

  meta(st) {
    st.p ??= [0.08, 0.06, 0.11, 0.07];
    const SETS = { "Four near misses": [0.08, 0.06, 0.11, 0.07], "One strong, three empty": [0.0005, 0.6, 0.5, 0.7], "Nothing there": [0.4, 0.7, 0.2, 0.55] };
    const up = (p) => -Math.log10(p), show = (p) => (p < 0.001 ? p.toExponential(1).replace("e-", " × 10⁻").replace(/⁻(\d+)$/, (_, e) => "⁻" + [...e].map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("")) : p < 0.1 ? p.toFixed(4).replace(/0$/, "") : p.toFixed(2));
    $("l-meta").innerHTML = `<div class="row">${Object.keys(SETS).map((s) => `<button type="button" data-s="${s}">${t(s)}</button>`).join("")}</div><div class="cts">${st.p.map((_, i) => `<label class="ct"><b id="mp${i}-v"></b>${t("Lab {n}, p-value", { n: i + 1 })}<input type="range" id="mp${i}" min="0" max="4" step="0.02"></label>`).join("")}</div><div id="mf"></div><div id="md"></div><p class="say" id="my" aria-live="polite"></p>`;
    const draw = () => {
      const r = C.fisher(st.p), top = Math.max(30, r.x * 1.08), X = (v) => 10 + (v / top) * 640;
      let x = 0;
      // Upper 5% point of chi-square with 8 degrees of freedom.
      const line = 15.507;
      $("mf").innerHTML = `<svg class="f" viewBox="0 0 660 112" role="img" aria-label="${t("The four contributions stacked end to end against the 5 percent line")}">${st.p.map((p, i) => { const w = (-2 * Math.log(p) / top) * 640, a = X(x); x += -2 * Math.log(p); return `<rect x="${a}" y="34" width="${Math.max(0, w - 2)}" height="40" fill="var(--${i % 2 ? "hot" : "fill"})"/>${w > 44 ? `<text x="${a + w / 2 - 1}" y="59" text-anchor="middle" style="fill:light-dark(#fff,#23103f)">${t("Lab {n}", { n: i + 1 })}</text>` : ""}`; }).join("")}<path d="M10 82H650" stroke="var(--soft)"/><path d="M${X(line)} 24V88" stroke="var(--ink)" stroke-width="2.5"/><text x="${X(line)}" y="15" text-anchor="middle">${t("5% line, 15.5")}</text><text class="s" x="10" y="104">0</text><text class="s" x="650" y="104" text-anchor="end">${top.toFixed(0)}</text></svg>`;
      $("md").innerHTML = facts([[t("Sum of −2 ln p"), r.x.toFixed(2)], [t("Degrees of freedom"), r.df], [t("Combined p-value"), show(r.p)]]);
      const sig = st.p.filter((p) => p < 0.05).length, share = Math.max(...st.p.map((p) => (-2 * Math.log(p)) / r.x));
      $("my").textContent = r.p < 0.05 ? (sig === 0 ? t("No lab reached 0.05 alone, but together they do.") : share > 0.7 ? t("Lab {n} supplies {p} of the total. This is one lab’s finding, not four labs agreeing.", { n: st.p.indexOf(Math.min(...st.p)) + 1, p: pct(share, 0) }) : t("The labs support each other.")) : t("Together they are still explained well enough by chance.");
    };
    const bind = () => st.p.forEach((p, i) => { const el = $("mp" + i), put = () => ($(`mp${i}-v`).textContent = show(st.p[i])); el.value = 4 - up(p); put(); el.oninput = () => { st.p[i] = Math.min(0.999, 10 ** (+el.value - 4)); put(); draw(); }; });
    $("l-meta").querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { st.p = [...SETS[b.dataset.s]]; bind(); draw(); }));
    bind(); draw();
  },

  phase(st) {
    const COMMON = [["00000", 0.3], ["11010", 0.22], ["01101", 0.18], ["10011", 0.12], ["11101", 0.07], ["01010", 0.06]], POOL = Object.fromEntries(COMMON), rest = 0.05 / 26;
    const freq = Object.fromEntries(Array.from({ length: 32 }, (_, i) => { const h = i.toString(2).padStart(5, "0"); return [h, POOL[h] ?? rest]; }));
    st.g ??= [2, 1, 2, 2, 2];
    const FACE = ["0 / 0", "1 / 1", "0 / 1"];
    $("l-phase").innerHTML = `<p>${t("Tap a site to change what the test reports.")}</p><div class="grid" id="hgt" style="grid-template-columns:repeat(5,minmax(0,1fr))"></div><div class="row" style="margin-top:12px"><button type="button" id="hall">${t("All five differ")}</button><button type="button" id="hrand">${t("A random person")}</button></div><p class="say" id="hsay" aria-live="polite"></p><div id="hb"></div><h3 style="margin-top:24px">${t("Haplotypes in this made-up population")}</h3><div class="bar" style="grid-template-columns:auto minmax(0,1fr) auto">${COMMON.map(([h, f]) => `<span class="seq" style="margin:0;font-size:17px">${h}</span><i style="width:${f * 200}%"></i><b>${pct(f, 0)}</b>`).join("")}<span>${t("26 others")}</span><i style="width:10%"></i><b>5%</b></div>`;
    const draw = () => {
      const { list } = C.phaseOdds(st.g, freq), s = st.g.filter((x) => x === 2).length, top = list[0], common = (h) => (POOL[h] ? ` style="color:var(--hot)"` : "");
      $("hgt").innerHTML = st.g.map((v, i) => `<button type="button" class="cell" data-i="${i}" style="min-height:52px"${pressed(v === 2)} aria-label="${t("Site {n}: {v}", { n: i + 1, v: FACE[v] })}">${FACE[v]}</button>`).join("");
      $("hsay").textContent = t("Sites that differ: {s}. Haplotype pairs that fit: {n}.", { s, n: list.length }) + " " + (list.length === 1 ? t("There is nothing to resolve.") : t("The likeliest has a chance of {p}.", { p: pct(top.p) }));
      $("hb").innerHTML = `<div class="bar" style="grid-template-columns:auto minmax(0,1fr) auto">${list.slice(0, 8).map((x) => `<span class="seq" style="margin:0;font-size:17px"><i${common(x.a)}>${x.a}</i> + <i${common(x.b)}>${x.b}</i></span><i class="h" style="width:${x.p * 100}%"></i><b>${pct(x.p)}</b>`).join("")}</div>${list.length > 8 ? `<p style="margin:8px 0 0">${t("and {n} more, each no likelier than the last one shown", { n: list.length - 8 })}</p>` : ""}`;
      $("hgt").querySelectorAll("button").forEach((b) => (b.onclick = () => { const i = +b.dataset.i; st.g[i] = (st.g[i] + 1) % 3; draw(); $("hgt").children[i].focus({ preventScroll: true }); }));
    };
    const drawOne = () => { let u = Math.random(); for (const [h, f] of Object.entries(freq)) if ((u -= f) <= 0) return h; return "00000"; };
    $("hall").onclick = () => { st.g = [2, 2, 2, 2, 2]; draw(); }; $("hrand").onclick = () => { const a = drawOne(), b = drawOne(); st.g = [...a].map((c, i) => (c === b[i] ? +c : 2)); draw(); };
    draw();
  },

  partners(st) {
    st.P ??= ["1101001101", "1101001100", "0010110010", "1111111111", "1011010001"].map((s) => [...s].map(Number)); st.me ??= 0;
    const NAME = "ABCDE";
    $("l-partners").innerHTML = `<p>${t("Each column is a genome. Tap a square to add or remove a protein, or a letter to compare the others with it.")}</p><div class="grid" id="tg" style="grid-template-columns:minmax(40px,1.5fr) repeat(10,minmax(0,1fr));gap:3px"></div><div id="tb" style="margin-top:18px"></div><p class="say" id="ty" aria-live="polite"></p>`;
    const draw = () => {
      $("tg").innerHTML = st.P.map((r, i) => `<button type="button" class="cell" data-p="${i}"${pressed(st.me === i)} aria-label="${t("Compare with protein {p}", { p: NAME[i] })}">${NAME[i]}</button>` + r.map((v, j) => `<button type="button" class="cell" data-c="${i},${j}" style="border-color:var(--rule);background:${v ? (i === st.me ? "var(--hot)" : "var(--soft)") : "transparent"};color:${v ? "var(--bg)" : "var(--soft)"}" aria-label="${t(v ? "Protein {p} in genome {g}: present" : "Protein {p} in genome {g}: absent", { p: NAME[i], g: j + 1 })}">${v}</button>`).join("")).join("");
      const mine = st.P[st.me], rows = st.P.map((r, i) => ({ i, d: C.hamming(mine, r), mi: C.mutualInfo(mine, r) })).filter((x) => x.i !== st.me).sort((a, b) => b.mi - a.mi || a.d - b.d);
      $("tb").innerHTML = `<div class="bar" style="grid-template-columns:auto minmax(0,1fr) auto minmax(0,1fr) auto;gap:8px 12px"><b>${t("{p} with", { p: NAME[st.me] })}</b><b style="grid-column:span 2">${t("Hamming distance")}</b><b style="grid-column:span 2">${t("Mutual information")}</b>${rows.map((x) => `<b>${NAME[x.i]}</b><i style="width:${x.d * 10}%"></i><span>${x.d}</span><i class="h" style="width:${x.mi * 100}%"></i><span>${x.mi.toFixed(2)}</span>`).join("")}</div>`;
      const near = [...rows].sort((a, b) => a.d - b.d)[0], opposite = rows.find((x) => x.d >= 9 && x.mi > 0.5), flat = rows.find((x) => new Set(st.P[x.i]).size === 1);
      const me = NAME[st.me];
      $("ty").textContent = new Set(mine).size === 1 ? t("{p} has the same value in every genome, so it tells you nothing about any other protein.", { p: me }) : [t("Fewest differences: {p}, with {n}.", { p: NAME[near.i], n: near.d }), opposite ? (opposite.d === 10 ? t("{q} is exactly the opposite of {p}: the furthest by Hamming, but as informative as a perfect match.", { q: NAME[opposite.i], p: me }) : t("{q} is nearly the opposite of {p}: the furthest by Hamming, but very informative.", { q: NAME[opposite.i], p: me })) : "", flat ? t("{q} never changes, so its mutual information is 0.", { q: NAME[flat.i] }) : ""].filter(Boolean).join(" ");
      $("tg").querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { st.me = +b.dataset.p; draw(); $("tg").querySelector(`[data-p="${st.me}"]`).focus({ preventScroll: true }); }));
      $("tg").querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => { const [i, j] = b.dataset.c.split(",").map(Number); st.P[i][j] ^= 1; draw(); $("tg").querySelector(`[data-c="${i},${j}"]`).focus({ preventScroll: true }); }));
    };
    draw();
  },
};
