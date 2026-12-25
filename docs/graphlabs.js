// Lessons for chapters 3, 7, 9, 10, 12, 13, 18, 19 and 20 of the algorithms book.
import * as M from "./graphcore.js";
import { exposureTower } from "./bench.js";
import { t, tn } from "./i18n.js";
import { $, paint, range, slide, facts, pct, minus } from "./ui.js";

const svg = (w, h, label, body) => `<svg class="f" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const btn = (id, label) => `<button type="button" id="${id}">${label}</button>`;
const press = (id, on) => $(id).setAttribute("aria-pressed", !!on);
const each = (root, q, f) => $(root).querySelectorAll(q).forEach(f);
// Shapes in a drawing that act as buttons, by mouse or keyboard. Focus returns to the same shape after a redraw.
const taps = (root, q, f) => each(root, q, (g) => { const go = () => { const key = g.dataset.k; f(key); $(root).querySelector(`[data-k="${key}"]`)?.focus({ preventScroll: true }); }; g.onclick = go; g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }; });
const tap = (key, label) => `data-k="${key}" class="tap" role="button" tabindex="0" aria-label="${label}"`;

export const GRAPHLABS = {
  assembly(st) {
    st.links ??= [...M.trueLinks()]; st.pick ??= 0;
    const name = (i) => M.PROTEINS[i];
    $("l-assembly").innerHTML = `<p>${t("Tap a pair to add or remove its interaction.")}</p><div class="pairs" id="yap">${M.PAIRS.map(([a, b]) => `<button type="button" class="cell" data-p="${M.pairKey(a, b)}">${name(a)}–${name(b)}</button>`).join("")}</div><div class="row" style="margin-top:12px">${btn("yar", t("Restore the network"))}${btn("yam", t("Miss one interaction"))}</div><div id="yag"></div><div id="yaf"></div><p class="say" id="yay" aria-live="polite"></p>`;
    const draw = () => {
      const links = new Set(st.links), all = M.orders(links), fix = all.length ? [] : M.repairs(links), order = all[0];
      each("yap", "button", (b) => { b.setAttribute("aria-pressed", links.has(b.dataset.p)); b.classList.toggle("hint", fix.includes(b.dataset.p)); });
      const spot = (i) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [132 + 98 * Math.cos(a), 128 + 98 * Math.sin(a)]; };
      const line = (key, look) => { const [a, b] = [spot(+key[0]), spot(+key[1])]; return `<path d="M${a}L${b}" stroke="${look}" stroke-width="3"/>`; };
      let body = [...links].map((q) => line(q, "var(--ink)")).join("") + fix.map((q) => line(q, "var(--hot)").replace("/>", ' stroke-dasharray="7 6"/>')).join("");
      for (let i = 0; i < 6; i++) { const [x, y] = spot(i); body += `<circle cx="${x}" cy="${y}" r="21" fill="var(--fill)"/><text x="${x}" y="${y + 7}" text-anchor="middle" style="fill:var(--onfill)">${name(i)}</text>`; }
      if (order) {
        const w = 340 / order.length;
        body += `<text x="300" y="20" class="w">${t("Time")}</text><path d="M300 32H648" stroke="var(--soft)" stroke-width="2"/>`;
        for (let i = 0; i < 6; i++) { const where = order.map((m, s) => (m >> i & 1 ? s : -1)).filter((s) => s >= 0), x = 300 + where[0] * w; body += `<rect x="${x + 2}" y="${44 + i * 33}" width="${where.length * w - 4}" height="25" rx="3" fill="var(--hot)"/><text x="${x + 14}" y="${63 + i * 33}" style="fill:var(--onhot)">${name(i)}</text>`; }
      }
      $("yag").innerHTML = svg(660, 250, t("The interaction network on the left and the order that it implies on the right"), body);
      $("yaf").innerHTML = facts([[t("Complexes, in order"), order ? order.map((m) => M.members(m).map(name).join("")).join(" → ") : "–"], [t("Possible orders"), all.length]]);
      $("yay").textContent = !all.length ? tn(fix.length, "No order fits, so this network can’t come from an assembly line. Adding the dashed interaction would repair it. It was probably missed in the experiment.", "No order fits, so this network can’t come from an assembly line. Adding any one of the {n} dashed interactions would repair it. One was probably missed in the experiment.", {}) : all.length === 1 ? t("Only one order fits. The network can’t tell you which end is the start: the same order read backwards fits just as well.") : t("{n} orders fit. The network has too few interactions to choose between them.", { n: all.length });
    };
    each("yap", "button", (b) => (b.onclick = () => { const q = b.dataset.p; st.links = st.links.includes(q) ? st.links.filter((x) => x !== q) : [...st.links, q]; draw(); }));
    $("yar").onclick = () => { st.links = [...M.trueLinks()]; draw(); }; $("yam").onclick = () => { st.links = [...M.trueLinks()].filter((q) => q !== "23"); draw(); };
    draw();
  },

  genetree(st) {
    st.shape ??= "pairs"; st.leaves ??= [0, 2, 1, 3];
    $("l-genetree").innerHTML = `<p style="margin:0 0 6px"><b>${t("Shape of the gene tree")}</b></p><div class="row">${btn("yts", t("Two pairs"))}${btn("ytl", t("Ladder"))}</div><p style="margin:0 0 6px"><b>${t("Species that each gene comes from")}</b></p><div class="grid" id="ytg" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[0, 1, 2, 3].map((i) => `<button type="button" class="cell" data-i="${i}"></button>`).join("")}</div><div class="row" style="margin-top:12px">${btn("yta", t("Agree with the species"))}${btn("ytb", t("Example from the book"))}</div><div id="ytf"></div><div id="ytd"></div><p class="say" id="yty" aria-live="polite"></p>`;
    const draw = () => {
      const r = M.reconcile(st.shape, st.leaves); press("yts", st.shape === "pairs"); press("ytl", st.shape === "ladder");
      each("ytg", "button", (b) => { b.textContent = `${+b.dataset.i + 1}: ${"ABCD"[st.leaves[b.dataset.i]]}`; });
      const LEFT = 20, X = (i) => LEFT + 34 + i * 74, sx = [X(0), X(1), X(2), X(3)], nodes = { 3: [(sx[0] + sx[1]) / 2, 130], 12: [(sx[2] + sx[3]) / 2, 130], 15: [(sx[0] + sx[3]) / 2, 62] }, present = (() => { let s = 0; const go = (g) => (g.kids ? g.kids.forEach(go) : (s |= 1 << g.sp)); go(r.gene); return s; })();
      const spot = {}; (function walk(s) { const set = (q) => (q.kids ? q.kids.reduce((a, b) => a | set(b), 0) : 1 << q.sp), v = set(s); if (s.kids) { spot[v] = (v & 3) && (v & 12) ? nodes[15] : v & 3 ? nodes[3] : nodes[12]; s.kids.forEach(walk); } else spot[v] = [sx[s.sp], 200]; })(r.species);
      const fork = (a, b) => `<path d="M${a}L${b}" stroke="var(--soft)" stroke-width="3"/>`;
      let body = `<text x="${LEFT}" y="22" class="w">${t("Species tree")}</text>` + fork(nodes[15], nodes[3]) + fork(nodes[15], nodes[12]) + sx.map((x, i) => fork(nodes[i < 2 ? 3 : 12], [x, 200])).join("") + sx.map((x, i) => `<text x="${x}" y="226" text-anchor="middle" opacity="${present >> i & 1 ? 1 : 0.35}">${"ABCD"[i]}</text>`).join("");
      // Gene tree, with each inner node numbered and shown again beside the species node it belongs to.
      const G0 = 350, gx = (i) => G0 + 34 + i * 74, beside = {}; let count = 0;
      const plot = (g) => { if (!g.kids) return [gx(g.leaf), 200, 0]; const a = g.kids.map(plot), h = Math.max(...a.map((q) => q[2])) + 1, x = (a[0][0] + a[1][0]) / 2, y = 200 - h * (st.shape === "pairs" ? 69 : 46), n = ++count; (beside[g.to.set] ??= []).push([n, g.dup]); body += a.map((q) => fork([x, y], q)).join(""); marks += mark(x, y, n, g.dup); return [x, y, h]; };
      const mark = (x, y, n, dup) => (dup ? `<rect x="${x - 14}" y="${y - 14}" width="28" height="28" rx="3" fill="var(--hot)"/>` : `<circle cx="${x}" cy="${y}" r="15" fill="var(--fill)"/>`) + `<text x="${x}" y="${y + 6}" text-anchor="middle" class="w" style="fill:${dup ? "var(--onhot)" : "var(--onfill)"}">${n}</text>`;
      let marks = `<text x="${G0}" y="22" class="w">${t("Gene tree")}</text>`; plot(r.gene);
      marks += [0, 1, 2, 3].map((i) => `<text x="${gx(i)}" y="226" text-anchor="middle">${"ABCD"[st.leaves[i]]}</text>`).join("");
      for (const [set, list] of Object.entries(beside)) { const [x, y] = spot[set]; list.forEach(([n, d], i) => (marks += mark(x + (i - (list.length - 1) / 2) * 32, y - (y === 200 ? 24 : 0), n, d))); }
      $("ytf").innerHTML = svg(680, 236, t("The species tree and the gene tree side by side. Squares mark duplications."), body + marks);
      $("ytd").innerHTML = facts([[t("Duplications (squares)"), r.dup], [t("Genes lost since"), r.loss], [t("Events in all"), r.dup + r.loss]]);
      $("yty").textContent = !r.dup && !r.loss ? t("The two trees agree. Every split in the gene tree is just two species parting.") : !r.dup ? t("No duplication is needed, only losses.") : r.loss ? t("A square node lies at the same place in the species tree as one of its children. The gene must have doubled there, and some copies then disappeared.") : t("The gene doubled, and every copy is still here.");
    };
    each("ytg", "button", (b) => (b.onclick = () => { const i = +b.dataset.i; st.leaves = st.leaves.map((x, q) => (q === i ? (x + 1) % 4 : x)); draw(); }));
    $("yts").onclick = () => { st.shape = "pairs"; draw(); }; $("ytl").onclick = () => { st.shape = "ladder"; draw(); };
    $("yta").onclick = () => { st.shape = "pairs"; st.leaves = [0, 1, 2, 3]; draw(); }; $("ytb").onclick = () => { st.shape = "pairs"; st.leaves = [0, 2, 1, 3]; draw(); };
    draw();
  },

  nearmiss(st) {
    st.set ??= "ABCD"; st.miss ??= 1; st.extra ??= 1;
    $("l-nearmiss").innerHTML = `<p style="margin:0 0 6px"><b>${t("Genes in your cluster")}</b></p><div class="grid" id="yng" style="grid-template-columns:repeat(8,minmax(0,1fr))">${[...M.POOL].map((c) => `<button type="button" class="cell" data-g="${c}">${c}</button>`).join("")}</div><div class="cts" style="margin-top:12px">${range("ynm", t("Cost of a missing gene"), 1, 3, 1)}${range("yne", t("Cost of an extra gene"), 1, 3, 1)}</div><div class="row">${btn("ynb", t("Find the best cluster of this size"))}</div><div id="ynl"></div><div id="ynf"></div><p class="say" id="yny" aria-live="polite"></p>`;
    const draw = () => {
      const X = new Set(st.set), rows = M.NEAR.map((g) => M.bestStretch(g, X, st.miss, st.extra)), total = rows.reduce((s, r) => s + r.cost, 0), best = X.size ? M.bestSet(X.size, st.miss, st.extra) : null;
      each("yng", "button", (b) => b.setAttribute("aria-pressed", X.has(b.dataset.g)));
      $("ynl").innerHTML = M.NEAR.map((g, i) => `<div class="genes" style="--n:${g.length}">${[...g].map((c, j) => { const on = j >= rows[i].from && j < rows[i].to; return `<span class="${on ? (X.has(c) ? "has" : "extra") : ""}">${c === "x" ? "·" : c}</span>`; }).join("")}</div><p class="s" style="margin:2px 0 10px">${t("Missing: {m}. Extra: {e}.", { m: rows[i].miss.join(" ") || "–", e: rows[i].extra.map((c) => (c === "x" ? "·" : c)).join(" ") || "–" })}</p>`).join("");
      $("ynf").innerHTML = facts([[t("Genes in the cluster"), X.size], [t("Total cost"), total], [t("Best cost for this size"), best ? best.cost : "–"]]);
      $("yny").textContent = !X.size ? t("Choose some genes first.") : total === best.cost ? t("No other set of this size does better. It need not be perfect anywhere to be the best everywhere.") : t("Another set of this size costs less. Swap a gene, or let the search find it.");
    };
    slide("ynm", st, "miss", (v) => v, draw); slide("yne", st, "extra", (v) => v, draw);
    each("yng", "button", (b) => (b.onclick = () => { const g = b.dataset.g; st.set = [...M.POOL].filter((c) => (c === g) !== st.set.includes(c)).join(""); draw(); }));
    $("ynb").onclick = () => { if (st.set.length) st.set = [...M.bestSet(st.set.length, st.miss, st.extra).X].join(""); draw(); };
    draw();
  },

  tiling(st) {
    st.cells ??= M.START; st.low ??= 5; st.high ??= 12;
    $("l-tiling").innerHTML = `<p>${t("Each square is 100 letters. Tap one to switch it between unique and repeat.")}</p><div id="ylf"></div><div class="cts" style="margin-top:10px">${range("yll", t("Shortest tile, in letters"), 2, 8, 1)}${range("ylh", t("Longest tile, in letters"), 4, 14, 1)}</div><div id="yld"></div><p class="say" id="yly" aria-live="polite"></p>`;
    const draw = () => {
      if (st.high < st.low) { st.high = st.low; $("ylh").sync?.(); }
      const cells = [...st.cells].map(Number), a = M.tile(cells, st.low, st.high), b = M.tile(cells, st.low, st.high, false), all = cells.filter(Boolean).length, w = 32, H = 74;
      let body = cells.map((c, i) => `<rect ${tap(i, `${i + 1}: ${c ? t("unique") : t("repeat")}`)} x="${11 + (i % 20) * w}" y="${6 + Math.floor(i / 20) * H}" width="${w - 3}" height="${w - 3}" rx="3" fill="${c ? "var(--fill)" : "var(--card)"}" stroke="${c ? "var(--fill)" : "var(--soft)"}" stroke-width="2"/>`).join("");
      for (const [p, q] of a.tiles) for (let r = Math.floor(p / 20); r <= Math.floor((q - 1) / 20); r++) { const s = Math.max(p, r * 20), e = Math.min(q, r * 20 + 20); body += `<rect x="${13 + (s % 20) * w}" y="${42 + r * H}" width="${(e - s) * w - 7}" height="12" rx="3" fill="var(--hot)"/>`; }
      $("ylf").innerHTML = svg(660, 2 * H, t("Forty blocks of a genome in two rows, with the chosen tiles as bars below them"), body);
      taps("ylf", ".tap", (i) => { st.cells = cells.map((c, j) => (j === +i ? 1 - c : c)).join(""); draw(); });
      $("yld").innerHTML = facts([[t("Unique DNA covered"), pct(all ? a.unique / all : 0, 0)], [t("If repeats are cut out"), pct(all ? b.unique / all : 0, 0)], [t("Repeats let in"), a.repeat * 100]]);
      $("yly").textContent = a.unique > b.unique ? t("Tiles that run across a short repeat rescue unique pieces that would be too short to use alone.") : t("Here bridging gains nothing. The unique pieces are long enough by themselves, or the repeats too long to cross.");
    };
    slide("yll", st, "low", (v) => v * 100, draw); slide("ylh", st, "high", (v) => v * 100, draw); draw();
  },

  motif(st) {
    const fresh = () => M.HIDDEN.at.map(() => Math.floor(Math.random() * (M.LONG - M.WORD.length + 1)));
    st.at ??= [3, 20, 11, 2, 19, 0, 14]; st.row ??= 0; st.best ??= 0; st.goes ??= 1;
    $("l-motif").innerHTML = `<div class="lines" id="yml"></div><div class="row" style="margin-top:14px">${btn("yms", t("Move one window"))}${btn("ymr", t("Run until it settles"))}${btn("ymn", t("New random start"))}</div><div id="ymc"></div><div id="ymf"></div><p class="say" id="ymy" aria-live="polite"></p>`;
    const draw = () => {
      const v = M.bits(st.at), prof = M.profile(st.at), done = M.settle(st.at).join() === st.at.join(), right = st.at.filter((x, i) => x === M.HIDDEN.at[i]).length; st.best = Math.max(st.best, v);
      $("yml").innerHTML = M.HIDDEN.rows.map((s, i) => { const a = st.at[i], b = a + M.WORD.length; return `<div class="${!done && i === st.row ? "next" : ""}">${paint(s.slice(0, a))}<b>${paint(s.slice(a, b))}</b>${paint(s.slice(b))}</div>`; }).join("");
      // The profile as a logo: letters as tall as the information they carry.
      const w = 74; $("ymc").innerHTML = svg(660, 116, t("The shared word, drawn as a logo. Taller letters agree in more sequences."), prof.map((col, j) => { const info = Math.max(0, 2 + col.reduce((s, p) => s + p * Math.log2(p), 0)); let y = 108; return col.map((p, c) => [p, "ACGT"[c]]).sort((a, b) => a[0] - b[0]).map(([p, c]) => { const h = (p * info * 104) / 2; const out = h > 2 ? `<text class="logo ${c}" transform="translate(${34 + j * w + w / 2} ${y}) scale(1 ${h / 50})" text-anchor="middle">${c}</text>` : ""; y -= h; return out; }).join(""); }).join("") + `<path d="M34 110H626" stroke="var(--soft)" stroke-width="2"/>`);
      $("ymf").innerHTML = facts([[t("Word so far"), `<span class="mono">${M.reading(st.at)}</span>`], [t("Agreement, in bits"), v.toFixed(1)], [t("Best so far"), st.best.toFixed(1)], [t("Starts tried"), st.goes]]);
      $("yms").disabled = $("ymr").disabled = done;
      $("ymy").textContent = right === M.LINES ? t("Found. The hidden word is TGACGTCA, and four of the seven copies differ from it by one letter.") : done ? t("It has settled on a chance match. No single move makes it better, so the only way on is a new start.") : t("Next, the marked window is lifted out. The other six vote on where it fits best.");
    };
    $("yms").onclick = () => { for (let k = 0; k < M.LINES; k++) { const next = M.reseat(st.at, st.row); st.row = (st.row + 1) % M.LINES; if (next.join() !== st.at.join()) { st.at = next; break; } } draw(); };
    $("ymr").onclick = () => { st.at = M.settle(st.at); draw(); }; $("ymn").onclick = () => { st.at = fresh(); st.row = 0; st.goes++; draw(); };
    draw();
  },

  chip(st) {
    st.layout ??= M.PROBES; st.step ??= 5; st.pick = null;
    $("l-chip").innerHTML = `${range("ycs", t("Step"), 1, M.STEPS, 1)}<div class="row" style="margin-top:12px">${btn("yc1", t("Best single swap"))}${btn("yca", t("Swap until nothing helps"))}${btn("ycr", t("Shuffle"))}</div><p class="s">${t("Or tap two spots on the machine to swap them.")}</p><div id="ycf"></div><p class="say" id="ycy" aria-live="polite"></p>`;
    st.shown = st.step + 1;
    const tower = exposureTower($("m-chip"), (i) => { if (st.pick === null) st.pick = i; else { if (st.pick !== i) st.layout = M.swap(st.layout, st.pick, i); st.pick = null; } draw(); });
    const draw = () => {
      st.step = st.shown - 1; const total = M.totalBorder(st.layout), on = M.lit(st.layout, st.step).filter(Boolean).length, next = M.improve(st.layout);
      tower.set({ layout: st.layout, step: st.step, pick: st.pick }); $("yc1").disabled = $("yca").disabled = !next;
      $("ycf").innerHTML = facts([[t("Letter added now"), "ACGT"[st.step % 4]], [t("Risky borders, this step"), M.borders(st.layout, st.step).length], [t("Risky borders, all steps"), total], [t("Before any swaps"), M.totalBorder(M.PROBES)]]);
      $("ycy").textContent = st.pick !== null ? t("Spot {s} is picked. Tap another one to swap them.", { s: st.layout[st.pick] }) : !on ? t("No probe needs this letter now, so the mask stays closed.") : !next ? t("No single swap helps any more. That does not prove it is the best layout, only that you can’t improve it one swap at a time.") : t("Light can leak over every red border and add a wrong letter to a dark spot. Put probes that need light at the same steps side by side.");
    };
    slide("ycs", st, "shown", (v) => v + " / " + M.STEPS, draw);
    $("yc1").onclick = () => { st.layout = M.improve(st.layout)?.layout ?? st.layout; draw(); };
    $("yca").onclick = () => { for (let q; (q = M.improve(st.layout)); ) st.layout = q.layout; draw(); };
    $("ycr").onclick = () => { const a = [...st.layout]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } st.layout = a; draw(); };
    draw();
  },

  risk(st) {
    st.rule ??= [-1, 1, -1, -1, -1, -1];
    $("l-risk").innerHTML = `<p>${t("Tap a variant to require 0, 1 or 2 copies of its rarer letter.")}</p><div class="grid" id="yrg" style="grid-template-columns:repeat(3,minmax(0,1fr))">${st.rule.map((_, i) => `<button type="button" class="cell" data-i="${i}"></button>`).join("")}</div><div class="row" style="margin-top:12px">${btn("yrb", t("Add the best condition"))}${btn("yrc", t("Clear"))}</div><div id="yrf"></div><div id="yrd"></div><p class="say" id="yry" aria-live="polite"></p>`;
    const small = (p) => (p < 0.001 ? "< 0.001" : p.toFixed(3));
    const draw = () => {
      const a = M.associate(st.rule), w = 15.4, H = 21, tone = ["var(--card)", "color-mix(in oklab,var(--fill) 45%,var(--card))", "var(--fill)"];
      each("yrg", "button", (b) => { const v = st.rule[b.dataset.i]; b.textContent = `${+b.dataset.i + 1}: ${v < 0 ? t("any") : v}`; b.setAttribute("aria-pressed", v >= 0); });
      const X = (i) => 26 + i * w + (i >= M.EACH ? 14 : 0);
      let body = `<text x="${X(0)}" y="18" class="w">${t("With the disease")}</text><text x="${X(M.EACH)}" y="18" class="w">${t("Without")}</text>`;
      M.PEOPLE.forEach((g, i) => { const hit = a.level && M.fits(g, st.rule); body += g.map((v, s) => `<rect x="${X(i)}" y="${28 + s * H}" width="${w - 2}" height="${H - 3}" fill="${tone[v]}" stroke="var(--soft)" stroke-width=".7" opacity="${!a.level || hit ? 1 : 0.32}"/>`).join("") + (hit ? `<rect x="${X(i)}" y="${30 + M.SITES * H}" width="${w - 2}" height="9" fill="var(--hot)"/>` : ""); });
      body += st.rule.map((v, s) => `<text x="17" y="${44 + s * H}" text-anchor="end" class="e"${v >= 0 ? ' font-weight="700"' : ' opacity=".6"'}>${s + 1}</text>`).join("");
      $("yrf").innerHTML = svg(660, 44 + M.SITES * H, t("Forty people as columns and six variants as rows. Darker squares mean more copies. A red mark shows who fits your combination."), body);
      $("yrd").innerHTML = facts([[t("Fit, with the disease"), `${a.d} / ${M.EACH}`], [t("Fit, without"), `${a.h} / ${M.EACH}`], [t("Chance of this by luck (p)"), a.level ? small(a.p) : "–"], [t("Corrected for {n} tests", { n: a.level ? M.tests(a.level) : 0 }), a.level ? small(a.adjusted) : "–"]]);
      $("yrb").disabled = !a.h || !M.greedyStep(st.rule);
      $("yry").textContent = !a.level ? t("Everybody fits. Set a condition to begin.") : !(a.d + a.h) ? t("Nobody fits this combination.") : a.adjusted < 0.05 ? t("This combination stands out even after correction. No single condition here does so alone.") : a.p < 0.05 ? t("It looks convincing on its own, but you had {n} combinations to choose from. After correction it is no longer surprising.", { n: M.tests(a.level) }) : t("Nothing unusual. Luck alone gives a difference like this often.");
    };
    each("yrg", "button", (b) => (b.onclick = () => { const i = +b.dataset.i; st.rule = st.rule.map((v, q) => (q === i ? (v === 2 ? -1 : v + 1) : v)); draw(); }));
    $("yrb").onclick = () => { st.rule = M.greedyStep(st.rule) ?? st.rule; draw(); }; $("yrc").onclick = () => { st.rule = st.rule.map(() => -1); draw(); };
    draw();
  },

  carbon(st) {
    st.atoms ??= M.HEXANES[1][3];
    $("l-carbon").innerHTML = `<p>${t("Tap a dashed circle to add a carbon, or an end carbon to take it away.")}</p><div id="ybg"></div><p style="margin:8px 0 6px"><b>${t("Five molecules with six carbons")}</b></p><div class="row">${M.HEXANES.map(([n], i) => `<button type="button" data-h="${i}">${n}</button>`).join("")}</div><div id="ybf"></div><p class="say" id="yby" aria-live="polite"></p>`;
    const draw = () => {
      const q = M.wiener(st.atoms), n = st.atoms.length, C = 70, x = (a) => 35 + a[0] * C + 15, y = (a) => 32 + a[1] * C, known = n === 6 && M.HEXANES.find((h) => h[1] === q.total);
      let body = q.bonds.map(([a, b]) => { const p = st.atoms[a], r = st.atoms[b]; return `<path d="M${x(p)} ${y(p)}L${x(r)} ${y(r)}" stroke="var(--ink)" stroke-width="5"/>`; }).join("");
      body += M.open(st.atoms).map((c) => `<g ${tap(c.join("_"), t("Add a carbon"))}><circle cx="${x(c)}" cy="${y(c)}" r="18" fill="var(--bg)" stroke="var(--soft)" stroke-width="2" stroke-dasharray="5 5"/></g>`).join("");
      body += st.atoms.map((c, i) => { const end = M.removable(st.atoms, i), look = `<circle cx="${x(c)}" cy="${y(c)}" r="19" fill="var(--fill)"/><text x="${x(c)}" y="${y(c) + 7}" text-anchor="middle" style="fill:var(--onfill)">C</text>`; return end ? `<g ${tap(c.join("_"), t("Remove this carbon"))}>${look}</g>` : look; }).join("");
      body += q.bonds.map(([a, b], i) => { const p = st.atoms[a], r = st.atoms[b], X = (x(p) + x(r)) / 2, Y = (y(p) + y(r)) / 2; return `<rect x="${X - 14}" y="${Y - 12}" width="28" height="24" rx="4" fill="var(--bg)"/><text x="${X}" y="${Y + 6}" text-anchor="middle" class="w" style="fill:var(--hot);font-weight:700">${q.cut[i]}</text>`; }).join("");
      $("ybg").innerHTML = svg(660, 5 * C - 4, t("A carbon skeleton on a grid. The number on each bond is the carbons on one side times the carbons on the other."), body);
      taps("ybg", ".tap", (key) => { const c = key.split("_").map(Number), i = st.atoms.findIndex((a) => a[0] === c[0] && a[1] === c[1]); st.atoms = i < 0 ? [...st.atoms, c] : st.atoms.filter((_, j) => j !== i); draw(); });
      each("l-carbon", "[data-h]", (b) => b.setAttribute("aria-pressed", known === M.HEXANES[b.dataset.h]));
      $("ybf").innerHTML = facts([[t("Carbons"), n], [t("Wiener index"), q.total], [t("Least and most for {n} carbons", { n }), `${(n - 1) ** 2} – ${((n - 1) * n * (n + 1)) / 6}`], [t("Boiling point"), known ? known[2].toFixed(1) + " °C" : "–"]]);
      $("yby").textContent = n < 2 ? t("One carbon has no bonds, so the index is 0.") : `${q.cut.join(" + ")} = ${q.total}. ` + t("Adding up the steps between all {n} pairs of carbons gives the same number.", { n: (n * (n - 1)) / 2 });
    };
    each("l-carbon", "[data-h]", (b) => (b.onclick = () => { st.atoms = M.HEXANES[b.dataset.h][3]; draw(); })); draw();
  },

  molsearch(st) {
    st.q ??= 0; st.x ??= 8;
    const FACE = ["benzene ring", "carbonyl", "hydroxyl", "nitrogen"];
    $("l-molsearch").innerHTML = `<p style="margin:0 0 6px"><b>${t("Piece to look for")}</b></p><div class="row">${M.QUERIES.map((q, i) => `<button type="button" data-q="${i}">${t(q.name)}</button>`).join("")}</div><p class="s">${t("The four squares: {l}.", { l: FACE.map((f) => t(f)).join(", ") })}</p><div class="mols" id="yqt"></div><div id="yqg"></div><div id="yqf"></div><p class="say" id="yqy" aria-live="polite"></p>`;
    const dots = (p) => `<span class="bits">${p.map((b) => `<i class="${b ? "on" : ""}"></i>`).join("")}</span>`;
    const draw = () => {
      const q = M.QUERIES[st.q], res = M.LIBRARY.map((x) => ({ x, pass: M.screen(q, x), ...M.overlay(q.m, x.m, q.h) })), passed = res.filter((r) => r.pass), hits = passed.filter((r) => r.found);
      each("l-molsearch", "[data-q]", (b) => b.setAttribute("aria-pressed", +b.dataset.q === st.q));
      $("yqt").innerHTML = `<div class="head"><b>${t("Molecule")}</b><b>${t("Fingerprint")}</b><b>${t("Alike")}</b><b>${t("Result")}</b></div><div class="head"><span>${t("Your piece")}</span>${dots(q.print)}<span></span><span></span></div>` + res.map((r, i) => `<button type="button" data-x="${i}" aria-pressed="${i === st.x}"><span>${t(r.x.name)}</span>${dots(r.x.print)}<span>${M.tanimoto(q.print, r.x.print).toFixed(2)}</span><span class="${r.pass ? (r.found ? "yes" : "no") : "out"}">${r.pass ? (r.found ? t("match") : t("false alarm")) : t("screened out")}</span></button>`).join("");
      each("yqt", "button", (b) => (b.onclick = () => { st.x = +b.dataset.x; draw(); $("yqt").querySelector(`[data-x="${st.x}"]`).focus({ preventScroll: true }); }));
      const r = res[st.x], pts = M.PLACES[r.x.name], xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), s = 34, cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, at = (i) => [330 + (pts[i][0] - cx) * s, 105 + (pts[i][1] - cy) * s], on = new Set(r.map);
      let body = r.x.m.bonds.map(([a, b, o]) => { const [p, v] = [at(a), at(b)], L = Math.hypot(v[0] - p[0], v[1] - p[1]), nx = ((p[1] - v[1]) / L) * 4, ny = ((v[0] - p[0]) / L) * 4, look = `stroke="${on.has(a) && on.has(b) ? "var(--hot)" : "var(--ink)"}" stroke-width="3.5"`, line = (d, x = "") => `<path d="M${p[0] + nx * d} ${p[1] + ny * d}L${v[0] + nx * d} ${v[1] + ny * d}" ${look}${x}/>`; return o === 1 ? line(0) : o === 2 ? line(1) + line(-1) : line(1) + line(-1, ' stroke-dasharray="5 5"'); }).join("");
      body += r.x.m.atoms.map((a, i) => { const [x, y] = at(i), lone = a.el !== "C", tag = a.el + (lone && a.h ? "H" + (a.h > 1 ? "₂" : "") : ""); return lone || on.has(i) ? `<circle cx="${x}" cy="${y}" r="${lone ? 17 : 8}" fill="${on.has(i) ? "var(--hot)" : "var(--bg)"}"/>` + (lone ? `<text x="${x}" y="${y + 6}" text-anchor="middle" class="w" style="fill:${on.has(i) ? "var(--onhot)" : "var(--ink)"};font-weight:700">${tag}</text>` : "") : ""; }).join("");
      $("yqg").innerHTML = svg(660, 210, t("Structure of {m}, with the matched atoms marked", { m: t(r.x.name) }), body) + `<p class="s" style="text-align:center"><b>${t(r.x.name)}</b> <span class="mono">${r.x.m.smiles}</span></p>`;
      const sum = (l) => l.reduce((a, b) => a + b.tries, 0);
      $("yqf").innerHTML = facts([[t("Matches"), hits.length], [t("False alarms"), passed.length - hits.length], [t("Atoms tried, no screen"), sum(res)], [t("Atoms tried, with screen"), sum(passed)]]);
      $("yqy").textContent = !r.pass ? t("The piece needs a square that this molecule lacks, so it is ruled out without looking at a single atom.") : r.found ? t("The fingerprint fits, and atom by atom the piece is really there, marked in red.") : t("Every square fits, but the parts are not joined the right way. A fingerprint says what is there, not how it is connected.");
    };
    each("l-molsearch", "[data-q]", (b) => (b.onclick = () => { st.q = +b.dataset.q; draw(); })); draw();
  },
};
