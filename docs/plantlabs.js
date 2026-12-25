// Lessons built on Plant Bioinformatics: Methods and Protocols (D. Edwards, editor).
import * as M from "./plantcore.js";
import { readRack } from "./bench.js";
import { t, tn } from "./i18n.js";
import { $, paint, range, slide, text, facts, pct, minus, pressed } from "./ui.js";

const svg = (w, h, label, body) => `<svg class="f" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const btn = (id, label) => `<button type="button" id="${id}">${label}</button>`;
const press = (id, on) => $(id).setAttribute("aria-pressed", !!on);
const whole = (x) => Math.round(x).toLocaleString("en-US");

export const PLANTLABS = {
  index(st) {
    st.s ??= "ATTTAATAAC"; st.q ??= "TAA"; st.back ??= false; st.step ??= 0;
    $("l-index").innerHTML = `<div class="row"><label style="flex:2 1 190px">${t("Text, up to 14 letters")}<input type="text" id="zis" autocomplete="off" spellcheck="false"></label><label style="flex:1 1 110px">${t("Word, up to 5")}<input type="text" id="ziq" autocomplete="off" spellcheck="false"></label></div>
      <div class="row">${btn("zih", t("Halve the table"))}${btn("zib", t("Read from the right"))}</div><div id="zit"></div><div class="row" style="margin:12px 0 0">${btn("zin", t("Next step"))}${btn("zi0", t("Start again"))}</div><p class="say" id="ziy" aria-live="polite"></p>`;
    const draw = () => {
      const rows = M.suffixTable(st.s), steps = st.back ? M.backward(rows, st.q) : M.halving(rows, st.q); st.step = Math.min(st.step, steps.length - 1);
      const now = steps[st.step], end = st.step === steps.length - 1, hits = M.startsWith(rows, st.q), found = end && hits.length;
      press("zih", !st.back); press("zib", st.back); $("zin").disabled = end;
      $("zit").innerHTML = `<div class="sa"><b>${t("Start")}</b><b>${t("Rest of the text")}</b><b>${t("Letter before")}</b>${rows.map((r, i) => { const inn = i >= now.lo && i <= now.hi, mid = !st.back && i === now.mid, hit = end && hits.includes(i); return `<div class="${hit ? "hit" : inn ? "in" : ""}${mid ? " mid" : ""}"><span>${r.pos}</span><span>${r.suffix.startsWith(st.q) ? `<u>${paint(st.q)}</u>${paint(r.suffix.slice(st.q.length))}` : paint(r.suffix)}</span><span>${paint(r.before)}</span></div>`; }).join("")}</div>`;
      const where = hits.map((i) => rows[i].pos).sort((a, b) => a - b).join(", ");
      const done = hits.length ? tn(hits.length, "Found once, at position {p}.", "Found {n} times, at positions {p}. They always stand together in the table.", { p: where }) : t("The word is not in the text.");
      $("ziy").textContent = st.back
        ? (now.word ? tn(Math.max(0, now.hi - now.lo + 1), "{n} row starts with {w}.", "{n} rows start with {w}.", { w: now.word }) : t("Start with every row. Then add the last letter of the word.")) + (end ? " " + done : "")
        : (now.way === "=" ? t("Row {r} starts with {q}.", { r: now.mid + 1, q: st.q }) : now.way === "<" ? t("{q} comes before row {r}, so drop that row and everything below it.", { q: st.q, r: now.mid + 1 }) : t("{q} comes after row {r}, so drop that row and everything above it.", { q: st.q, r: now.mid + 1 })) + (end ? " " + done : "");
      return found;
    };
    const fresh = () => { st.step = 0; draw(); };
    text("zis", st, "s", 14, "ACGT", fresh, 2); text("ziq", st, "q", 5, "ACGT", fresh, 1);
    $("zih").onclick = () => { st.back = false; fresh(); }; $("zib").onclick = () => { st.back = true; fresh(); }; $("zin").onclick = () => { st.step++; draw(); }; $("zi0").onclick = fresh;
    draw();
  },

  place(st) {
    st.at ??= 24; st.swap ??= { 4: 1 }; st.v ??= 1; st.r ??= 1; st.roll ??= 0;
    const MODES = ["Report none", "One at random", "Report all"];
    $("l-place").innerHTML = `<p>${t("The read. Tap a letter to add a sequencing error.")}</p><div class="grid" id="zpr" style="grid-template-columns:repeat(12,minmax(0,1fr))"></div><div class="cts" style="margin-top:12px">${range("zpp", t("Where the read really came from"), 1, M.REF.length - M.READ + 1, 1)}${range("zpv", t("Mismatches allowed"), 0, 2, 1)}</div>
      <div class="seq wrap" id="zpf"></div><p style="margin:0 0 6px"><b>${t("If several places fit equally well")}</b></p><div class="row">${MODES.map((m, i) => `<button type="button" data-m="${i}">${t(m)}</button>`).join("")}</div><div id="zpc"></div><p class="say" id="zpy" aria-live="polite"></p>`;
    const draw = () => {
      const from = st.at - 1, read = [...M.REF.slice(from, from + M.READ)].map((c, i) => "ACGT"[("ACGT".indexOf(c) + (st.swap[i] ?? 0)) % 4]).join(""), res = M.place(read, st.v);
      const pick = res.best.length < 2 ? res.best : st.r === 0 ? [] : st.r === 1 ? [res.best[Math.floor(st.roll * res.best.length)]] : res.best;
      $("zpr").innerHTML = [...read].map((c, i) => { const p = res.cuts.findIndex(([a, b]) => i >= a && i < b); return `<button type="button" class="cell p${p}${st.swap[i] ? " err" : ""}" data-i="${i}"><span class="${c}">${c}</span></button>`; }).join("");
      $("zpr").querySelectorAll("button").forEach((b) => (b.onclick = () => { const i = b.dataset.i; st.swap[i] = ((st.swap[i] ?? 0) + 1) % 4; draw(); $("zpr").querySelector(`[data-i="${i}"]`).focus({ preventScroll: true }); }));
      const on = new Set(pick.flatMap((p) => Array.from({ length: M.READ }, (_, i) => p.at + i))), seen = new Set(res.checked.flatMap((p) => Array.from({ length: M.READ }, (_, i) => p.at + i)));
      $("zpf").innerHTML = [...M.REF].map((c, i) => `<i class="${c}${on.has(i) ? " on" : seen.has(i) ? " tried" : ""}">${c}</i>`).join("");
      $("place").querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.m === st.r));
      const errors = Object.values(st.swap).filter(Boolean).length;
      $("zpc").innerHTML = facts([[t("Pieces of the read"), res.cuts.length], [t("Places checked, of {n}", { n: M.REF.length - M.READ + 1 }), res.checked.length], [t("Places that fit best"), res.best.length]]);
      const right = pick.some((p) => p.at === from);
      $("zpy").textContent = !res.good.length ? t("No place fits with this few mismatches, so the read is left out. It has {e}.", { e: tn(errors, "{n} error", "{n} errors", {}) })
        : res.best.length > 1 ? (st.r === 0 ? t("The read lies in a repeat and fits in {n} places. It is thrown away: no guess, but no data here either.", { n: res.best.length }) : st.r === 1 ? (right ? t("The read fits in {n} places. The coin landed on the right one, but nothing in the output tells you it was a guess.", { n: res.best.length }) : t("The read fits in {n} places. The coin landed on the wrong one, and its letters now count as evidence there.", { n: res.best.length })) : t("All {n} places are reported. Good for counting copies, bad for finding variants.", { n: res.best.length }))
        : right ? tn(pick[0].miss, "One best place, with {n} mismatch. It is where the read came from.", "One best place, with {n} mismatches. It is where the read came from.", {}) : t("One best place, but it is not where the read came from. The errors made it look like somewhere else.");
    };
    slide("zpp", st, "at", (v) => v, draw); slide("zpv", st, "v", (v) => v, draw);
    $("place").querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { st.r = +b.dataset.m; st.roll = Math.random(); draw(); }));
    draw();
  },

  pileup(st) {
    st.c ??= 5; st.unique ??= false; st.strands ??= false;
    $("l-pileup").innerHTML = `${range("zuc", t("Column to read"), 1, M.PILE_REF.length, 1)}<div class="row" style="margin-top:12px">${btn("zus", t("Colour by strand"))}${btn("zuu", t("Drop PCR copies"))}</div><p style="margin:0 0 6px"><b>${t("Columns that differ")}</b></p><div class="row" id="zuj"></div><div id="zuf"></div><p class="say" id="zuy" aria-live="polite"></p>`;
    st.col = st.c + 1;
    const rack = readRack($("m-pileup"), (c) => { st.col = c + 1; $("zuc").sync(); draw(); });
    $("zuj").innerHTML = [2, 5, 8, 12].map((c) => `<button type="button" data-c="${c}">${c + 1}</button>`).join("");
    const SAY = { same: "Every read agrees with the reference.", single: "One read differs and nothing backs it up. That is what a sequencing error looks like.", copies: "All the reads that differ start at the same letter on the same strand. They are probably copies of one molecule made by PCR, so they count as one witness. Drop the copies.", strand: "Only reads from one strand differ, while the other strand agrees with the reference. That pattern points to a systematic error of the machine, not a variant.", snp: "Reads from both strands, starting in different places, show the same new letter. This is a good candidate SNP." };
    const draw = () => {
      st.c = st.col - 1; const v = M.column(st.c, st.unique);
      rack.set(st.c, st.unique, st.strands); press("zus", st.strands); press("zuu", st.unique);
      $("zuj").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.c === st.c));
      $("zuf").innerHTML = facts([[t("Reads here"), v.depth], [t("Differ, forward strand"), `${v.alt[0]} / ${v.alt[0] + v.ref[0]}`], [t("Differ, reverse strand"), `${v.alt[1]} / ${v.alt[1] + v.ref[1]}`]]);
      $("zuy").textContent = t(SAY[v.verdict]);
    };
    slide("zuc", st, "col", (v) => v, draw); $("zus").onclick = () => { st.strands = !st.strands; draw(); }; $("zuu").onclick = () => { st.unique = !st.unique; draw(); };
    $("zuj").querySelectorAll("button").forEach((b) => (b.onclick = () => { st.col = +b.dataset.c + 1; $("zuc").sync(); draw(); }));
    draw();
  },

  skim(st) {
    st.depth ??= 1; st.clean ??= false; st.fill ??= false; st.truth ??= false;
    $("l-skim").innerHTML = `${range("zkd", t("Average reads per site"), 0.25, 7, 0.25)}<div class="row" style="margin-top:12px">${btn("zkc", t("Drop SNPs with one genotype"))}${btn("zki", t("Fill the gaps from neighbours"))}${btn("zkt", t("Mark wrong letters"))}</div><div id="zkf"></div><div id="zks"></div><p class="say" id="zky" aria-live="polite"></p>`;
    const draw = () => {
      const raw = M.calls(st.depth), keep = M.kept(raw, st.clean), seen = raw.map((r) => keep.map((s) => r[s])), out = st.fill ? seen.map(M.impute) : seen;
      press("zkc", st.clean); press("zki", st.fill); press("zkt", st.truth);
      const w = 640 / M.SNPS, H = 27; let wrong = 0, gap = 0, both = 0, filled = 0;
      const body = out.map((row, p) => row.map((x, i) => {
        const s = keep[i], bad = (x === "A" || x === "B") && x !== M.TRUTH[p][s], made = x !== seen[p][i]; wrong += bad; gap += x === "-"; both += x === "E"; filled += made;
        const X = s * w + 10, Y = p * H + 4;
        return `<rect x="${X + 1}" y="${Y}" width="${w - 2}" height="${H - 4}" rx="2" fill="${x === "A" ? "#f9bfd0" : x === "B" ? "#c2185b" : x === "E" ? "#ffc978" : "none"}" ${x === "-" ? 'stroke="var(--rule)"' : ""}${made ? ' fill-opacity=".45"' : ""}/>${x === "-" ? "" : `<text x="${X + w / 2}" y="${Y + 16}" text-anchor="middle" class="e" style="fill:${made || x === "B" ? "#fff" : "#26123f"}">${x}</text>`}${bad && st.truth ? `<rect x="${X}" y="${Y - 1}" width="${w}" height="${H - 2}" rx="3" fill="none" stroke="var(--bad)" stroke-width="3.5"/>` : ""}`;
      }).join("")).join("");
      $("zkf").innerHTML = svg(660, M.PLANTS * H + 6, t("One row per plant and one column per SNP, coloured by parent A or parent B"), body);
      const all = M.PLANTS * keep.length;
      $("zks").innerHTML = facts([[t("SNPs kept"), keep.length], [t("Still empty"), pct(gap / all, 0)], [t("Marked E"), both], [t("Wrong letters"), wrong]]);
      const [p, s] = M.CONVERTED, col = keep.indexOf(s), lost = col >= 0 && out[p][col] !== "-" && out[p][col] !== M.TRUTH[p][s];
      $("zky").textContent = lost ? t("Filling has erased something real. Plant 4 has a short stretch of B at SNP 16 (a gene conversion), but no read landed there, so its neighbours painted it A.")
        : st.fill && !st.clean && wrong > 1 ? t("Some letters are wrong because SNP 10 is false: every plant is A there. Drop SNPs with one genotype before you fill the gaps.")
        : st.fill ? t("{n} gaps were filled, because crossovers are rare and neighbours nearly always share a parent. A gap stays empty where its neighbours disagree.", { n: filled })
        : both > 10 ? t("More reads leave no gaps, but these plants should have no mixed sites at all. One misread letter is enough to mark a site E, and with more reads that happens more often.")
        : t("At a depth of {d}×, chance alone leaves about {m} of the sites without a read.", { d: st.depth, m: pct(Math.exp(-st.depth), 0) });
    };
    slide("zkd", st, "depth", (v) => v + "×", draw);
    for (const [id, key] of [["zkc", "clean"], ["zki", "fill"], ["zkt", "truth"]]) $(id).onclick = () => { st[key] = !st[key]; draw(); };
    draw();
  },

  kmers(st) {
    st.k ??= 8;
    const n = M.GENOME.length, curve = Array.from({ length: 15 }, (_, i) => [i + 2, M.kmers(M.GENOME, i + 2).unique]);
    $("l-kmers").innerHTML = `${range("zgk", t("Word length k"), 2, 16, 1)}<div id="zgf" style="margin-top:12px"></div><div id="zgs"></div><div id="zgc" style="margin-top:16px"></div><p class="say" id="zgy" aria-live="polite"></p>`;
    const draw = () => {
      const { cover } = M.kmers(M.GENOME, st.k);
      let hit = 0, total = 0, stray = 0;
      cover.forEach((c, i) => { if (M.inside(i)) { total++; hit += c > 1; } else stray += c > 1; });
      $("zgf").innerHTML = `<div class="seq wrap km" role="img" aria-label="${t("The sequence. Shaded letters lie in a word that occurs more than once, and the true copies are underlined.")}">${[...M.GENOME].map((c, i) => `<i class="${c}${cover[i] > 1 ? " rep" : ""}${M.inside(i) ? " known" : ""}">${c}</i>`).join("")}</div>`;
      $("zgs").innerHTML = facts([[t("Copies found (underlined)"), pct(hit / total, 0)], [t("False alarms elsewhere"), pct(stray / (n - total), 0)]]);
      const X = (k) => 50 + (k - 2) * 41, Y = (v) => 128 - v * 110;
      $("zgc").innerHTML = svg(660, 168, t("Share of words that occur exactly once, for each word length"), `<line x1="40" x2="640" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--rule)"/><line x1="40" x2="640" y1="${Y(1)}" y2="${Y(1)}" stroke="var(--rule)"/><text x="36" y="${Y(1) + 5}" text-anchor="end" class="e">1</text><text x="36" y="${Y(0) + 5}" text-anchor="end" class="e">0</text><path d="M${curve.map(([k, v]) => `${X(k)} ${Y(v)}`).join("L")}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>${curve.map(([k, v]) => `<circle cx="${X(k)}" cy="${Y(v)}" r="${k === st.k ? 8 : 4}" fill="${k === st.k ? "var(--hot)" : "var(--ink)"}"/>${k % 2 ? "" : `<text x="${X(k)}" y="154" text-anchor="middle" class="e">${k}</text>`}`).join("")}`) + `<p class="s">${t("Share of words that occur exactly once, for each word length")}</p>`;
      $("zgy").textContent = stray / (n - total) > 0.4 ? t("Words this short repeat by chance, so letters all over the sequence look like part of a repeat.") : stray / (n - total) > 0.05 ? t("Better. Some words still repeat by chance, and nearly every true copy is caught.") : hit / total > 0.6 ? t("Chance repeats are gone and most of each copy is still caught. The curve is starting to level off here.") : hit ? t("Now each change in a copy breaks every word that crosses it, so older copies slip through.") : t("No word of this length survives in two copies. The repeats have vanished from view.");
    };
    slide("zgk", st, "k", (v) => v, draw); draw();
  },

  jump(st) {
    st.at ??= 12; st.age ??= 0;
    $("l-jump").innerHTML = `<div class="cts">${range("zja", t("Landing place"), 0, M.HOST.length - M.SITE, 1)}${range("zjm", t("Letters changed since"), 0, 24, 1)}</div><div class="seq wrap te" id="zjf"></div><p class="s"><span class="te"><i class="site">&ensp;</i> ${t("target site")}&emsp;<i class="ltr">&ensp;</i> ${t("long terminal repeat")}&emsp;<i class="core">&ensp;</i> ${t("genes of the element")}&emsp;<i class="ch">&ensp;</i> ${t("changed")}</span></p><div id="zjs"></div><p class="say" id="zjy" aria-live="polite"></p>`;
    const draw = () => {
      const j = M.jump(st.at, st.age), changed = new Set(j.changed), found = M.byStructure(j.s), lib = M.byLibrary(j.s);
      $("zjf").innerHTML = j.parts.map(([kind, a, b]) => [...j.s.slice(a, b)].map((c, i) => `<i class="${c} ${kind}${changed.has(a + i) ? " ch" : ""}">${c}</i>`).join("")).join("");
      const l1 = j.s.slice(j.parts[2][1], j.parts[2][2]), l2 = j.s.slice(j.parts[4][1], j.parts[4][2]), t1 = j.s.slice(j.parts[1][1], j.parts[1][2]), t2 = j.s.slice(j.parts[5][1], j.parts[5][2]);
      $("zjs").innerHTML = facts([[t("Two ends alike"), pct(M.alike(l1, l2), 0)], [t("Target sites"), `${t1} ${t2}`], [t("Search by structure"), found.length ? t("found") : t("missed")], [t("Like a known copy"), pct(lib, 0)]]);
      $("zjy").textContent = !st.age ? t("Fresh from the jump: both ends are identical, and the 5 letters of the target site now stand on both sides.") : found.length ? t("The two ends have begun to drift apart, but every landmark is still in place.") : lib >= 0.8 ? t("A landmark is broken, so the strict search by structure misses it. A search with a known copy still finds it.") : t("Too much has changed. Searching with a known copy now needs a very tolerant setting, and the target sites no longer help.");
    };
    slide("zja", st, "at", (v) => v, draw); slide("zjm", st, "age", (v) => v, draw); draw();
  },

  splice(st) {
    st.at ??= 13; st.anchor ??= 3; st.signal ??= true; st.skip ??= false;
    $("l-splice").innerHTML = `<div class="cts">${range("zsa", t("Where the read starts in the message"), 1, 39, 1)}${range("zsm", t("Shortest piece allowed"), 1, 6, 1)}</div><div class="row">${btn("zsg", t("Introns must run GT…AG"))}${btn("zsk", t("Skip exon 2"))}</div><div id="zsf"></div><div class="seq" id="zsr" style="margin-top:12px"></div><p class="say" id="zsy" aria-live="polite"></p>`;
    const draw = () => {
      const m = M.message(st.skip), top = m.length - 11; $("zsa").max = top; if (st.at > top) { st.at = top; $("zsa").sync(); }
      const read = m.slice(st.at - 1, st.at + 11), r = M.spliced(read, st.anchor, st.signal), u = 640 / M.GENE.length, x = (i) => 10 + i * u;
      press("zsg", st.signal); press("zsk", st.skip);
      let body = `<line x1="10" x2="650" y1="118" y2="118" stroke="var(--soft)" stroke-width="3"/>` + M.EXONS.map((e, i) => { const off = st.skip && i === 1; return `<rect x="${x(M.EXON_AT[i])}" y="102" width="${e.length * u}" height="32" rx="3" fill="${off ? "var(--card)" : "var(--fill)"}" stroke="var(--fill)"/><text x="${x(M.EXON_AT[i] + e.length / 2)}" y="124" text-anchor="middle" style="fill:${off ? "var(--ink)" : "var(--onfill)"}">${t("Exon {n}", { n: i + 1 })}</text>`; }).join("");
      const seg = (a, b) => `<rect x="${x(a)}" y="78" width="${(b - a) * u}" height="14" rx="2" fill="var(--hot)"/>`;
      r.whole.forEach((a) => (body += seg(a, a + 12)));
      const shown = r.ways.slice(0, 12); shown.forEach((q) => { const l = x(q.from), h = x(q.to); body += seg(q.a, q.from) + seg(q.b, q.b + 12 - q.i) + `<path d="M${l} 78Q${(l + h) / 2} ${78 - Math.min(140, (h - l) * 0.5)} ${h} 78" fill="none" stroke="var(--hot)" stroke-width="2.5"/>`; });
      $("zsf").innerHTML = svg(660, 142, t("A gene with three exons. The read is drawn above the place where it fits, with an arc over each intron it jumps."), body);
      const one = r.ways.length === 1 && r.ways[0], span = st.skip ? 18 : 0;
      $("zsr").innerHTML = one ? `${paint(read.slice(0, one.i))} | ${paint(read.slice(one.i))}` : paint(read);
      const known = one && [[18, 38], [52, 70], [18, 70]].some(([a, b]) => one.from === a && one.to === b);
      $("zsy").textContent = r.whole.length ? t("The read fits in one stretch inside an exon. Most reads are placed in this first, quick pass.") : !r.ways.length ? t("The read crosses a junction, but one side is shorter than the shortest piece allowed. It is left unplaced.") : one ? (known ? t("The read is cut {a} + {b}. The two pieces land {n} letters apart, and that gap is the intron.", { a: one.i, b: 12 - one.i, n: one.to - one.from }) : t("Only one way fits these rules, but the intron it implies is wrong. A longer read or the GT…AG rule would show it.")) : t("{n} ways to cut and place this read fit equally well. Short pieces occur in many places by chance.", { n: r.ways.length });
    };
    slide("zsa", st, "at", (v) => v, draw); slide("zsm", st, "anchor", (v) => v, draw);
    $("zsg").onclick = () => { st.signal = !st.signal; draw(); }; $("zsk").onclick = () => { st.skip = !st.skip; draw(); };
    draw();
  },

  express(st) {
    st.depth ??= 40; st.boost ??= 1; st.unit ??= "reads";
    const UNITS = { reads: "Reads", fpkm: "FPKM", tpm: "TPM" };
    $("l-express").innerHTML = `<div class="row">${Object.entries(UNITS).map(([u, n]) => `<button type="button" data-u="${u}">${t(n)}</button>`).join("")}</div><div class="cts">${range("zxd2", t("Million reads for the treated sample"), 10, 60, 10)}${range("zxb2", t("Gene D goes up in the treated sample"), 1, 100, 1)}</div><div id="zxg"></div><p class="s"><span class="keybox" style="background:var(--soft)"></span> ${t("Control, 20 million reads")}&emsp;<span class="keybox" style="background:var(--hot)"></span> ${t("Treated")}</p><p class="say" id="zxy2" aria-live="polite"></p>`;
    const draw = () => {
      const a = M.express(20, 1), b = M.express(st.depth, st.boost), v = (g) => g[st.unit], top = Math.max(...[...a, ...b].filter((g) => g.name !== "D").map(v));
      $("express").querySelectorAll("[data-u]").forEach((q) => q.setAttribute("aria-pressed", q.dataset.u === st.unit));
      const bar = (g, tone) => `<i style="width:${Math.min(100, (v(g) / top) * 100)}%;background:${tone}"></i>`;
      $("zxg").innerHTML = `<div class="ex"><b>${t("Gene")}</b><b>${t("Copies per cell")}</b><b>${t(UNITS[st.unit])}</b><b>${t("Change")}</b>${a.map((g, i) => { const h = b[i], f = v(h) / v(g); return `<span><b>${g.name}</b> ${g.kb} kb</span><span>${whole(g.n)}${h.n !== g.n ? ` → ${whole(h.n)}` : ""}</span><span class="two-bars">${bar(g, "var(--soft)")}${bar(h, "var(--hot)")}<small>${whole(v(g))} · ${whole(v(h))}</small></span><span>×${f >= 10 ? Math.round(f) : f.toFixed(2)}</span>`; }).join("")}</div>`;
      const shift = b[0].fpkm / a[0].fpkm;
      $("zxy2").textContent = st.unit === "reads" ? (st.depth !== 20 ? t("A, B and C did not change, yet their counts did, because the treated sample was sequenced to a different depth. And B has twice the reads of A only because it is twice as long.") : t("Both samples have the same depth now. But B still has twice the reads of A, only because it is twice as long.")) : shift > 0.97 ? t("Now A and B are equal, as they should be, and depth no longer matters. C has half as many copies and half the value.") : t("Gene D takes such a large share of the reads that A, B and C seem to fall to {p}, though their copies per cell did not change. Per-million units measure shares, not amounts.", { p: pct(shift, 0) });
    };
    slide("zxd2", st, "depth", (v) => v, draw); slide("zxb2", st, "boost", (v) => v + "×", draw);
    $("express").querySelectorAll("[data-u]").forEach((q) => (q.onclick = () => { st.unit = q.dataset.u; draw(); }));
    draw();
  },

  terms(st) {
    st.term ??= "shoot axis"; st.up ??= 0;
    const AT = { "shoot system": [1, 0], "shoot axis": [0.45, 1], "reproductive shoot system": [2, 1], stem: [0, 2], "shoot apex": [1, 2], inflorescence: [2, 2], "stem internode": [0, 3], "shoot apical meristem": [1, 3], flower: [2, 3], "flower meristem": [1, 4] };
    const SPLIT = { "reproductive shoot system": 1, "shoot apical meristem": 1 };
    const KINDS = [["Exact word only", []], ["+ is a", ["is_a"]], ["+ part of", ["is_a", "part_of"]], ["+ develops from", ["is_a", "part_of", "develops_from"]]];
    const FACE = { is_a: "var(--ink)", part_of: "var(--G)", develops_from: "var(--A)", has_part: "var(--C)" };
    $("l-terms").innerHTML = `<p>${t("Tap a term to ask for its genes, then choose which links the search may follow.")}</p><div class="row">${KINDS.map(([n], i) => `<button type="button" data-k="${i}">${t(n)}</button>`).join("")}</div><div id="ztf"></div><p class="s">${Object.entries({ is_a: "is a", part_of: "part of", develops_from: "develops from", has_part: "has part" }).map(([q, n]) => `<span class="keybox" style="background:${FACE[q]}"></span> ${t(n)}`).join("&emsp;")}</p><div id="zts"></div><p class="say" id="zty" aria-live="polite"></p>`;
    const BW = 196, BH = 54, X = (c) => 6 + c * 226, Y = (r) => 4 + r * 98;
    const draw = () => {
      const kinds = KINDS[st.up][1], got = M.below(st.term, kinds), genes = M.genesOf(got), fair = M.genesOf(M.below(st.term, ["is_a", "part_of"]));
      $("terms").querySelectorAll("[data-k]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.k === st.up));
      const arrows = M.LINKS.map(([a, kind, b]) => {
        const [ac, ar] = AT[a], [bc, br] = AT[b], follow = kinds.includes(kind) && got.has(a) && got.has(b); let d;
        const ax = X(ac) + BW / 2, bx = X(bc) + BW / 2;
        if (a === "flower" && b === "reproductive shoot system") d = `M${X(2) + BW} ${Y(3) + BH / 2}h9V${Y(1) + BH / 2}h-9`;
        else if (kind === "develops_from") d = `M${ax} ${Y(ar) + BH}V${Y(4) + BH / 2}H${X(1) + BW}`;
        else if (br > ar) d = `M${ax} ${Y(ar) + BH}V${Y(br)}`;
        else d = `M${ax} ${Y(ar)}C${ax} ${Y(ar) - 24} ${bx} ${Y(br) + BH + 24} ${bx} ${Y(br) + BH}`;
        return `<path d="${d}" fill="none" stroke="${FACE[kind]}" stroke-width="${follow ? 6 : 2}" marker-end="url(#ah-${kind})"/>`;
      }).join("");
      const heads = Object.entries(FACE).map(([q, c]) => `<marker id="ah-${q}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8z" fill="${c}"/></marker>`).join("");
      const boxes = Object.entries(AT).map(([n, [c, r]]) => {
        const on = got.has(n), name = t(n), words = name.split(" "), cut = name.length > 17 && words.length > 1 ? Math.ceil(words.length / 2) : 0, lines = cut ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [name];
        return `<g class="term" data-n="${n}" role="button" tabindex="0" aria-label="${name}" aria-pressed="${n === st.term}"><rect x="${X(c)}" y="${Y(r)}" width="${BW}" height="${BH}" rx="5" fill="${n === st.term ? "var(--fill)" : on ? "color-mix(in oklab,var(--hot) 30%,var(--bg))" : "var(--card)"}" stroke="${on ? "var(--hot)" : "var(--soft)"}" stroke-width="${on ? 2.5 : 1}"/>${lines.map((l, i) => `<text x="${X(c) + BW / 2}" y="${Y(r) + BH / 2 + 6 + (i - (lines.length - 1) / 2) * 21}" text-anchor="middle" class="w"${n === st.term ? ' style="fill:var(--onfill)"' : ""}>${l}</text>`).join("")}</g>`;
      }).join("");
      $("ztf").innerHTML = svg(666, Y(4) + BH + 6, t("Ten plant terms joined by arrows that say how they relate"), `<defs>${heads}</defs>${arrows}${boxes}`);
      $("ztf").querySelectorAll(".term").forEach((g) => { const go = () => { st.term = g.dataset.n; draw(); $("ztf").querySelector(`[data-n="${st.term}"]`).focus({ preventScroll: true }); }; g.onclick = go; g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }; });
      $("zts").innerHTML = facts([[t("Terms searched"), got.size], [t("Genes found"), genes.length], [t("Gene numbers"), `<span style="font-size:18px">${genes.join(", ")}</span>`]]);
      const missed = fair.filter((g) => !genes.includes(g)).length, extra = genes.filter((g) => !fair.includes(g)).length;
      $("zty").textContent = extra ? tn(extra, "{n} gene too many. A flower grows from a flower meristem, but it is not a kind or a part of one, so this link must not be followed.", "{n} genes too many. A flower grows from a flower meristem, but it is not a kind or a part of one, so this link must not be followed.", {}) : missed ? tn(missed, "{n} gene is missed, because it was filed under a more exact term.", "{n} genes are missed, because they were filed under more exact terms.", {}) : t("Complete. Every gene filed under this term, or under any kind or part of it, is here. A gene filed twice counts once.");
    };
    $("terms").querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { st.up = +b.dataset.k; draw(); }));
    draw();
  },
};
