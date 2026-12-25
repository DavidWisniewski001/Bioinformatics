// Small helpers shared by every lab.
export const $ = (id) => document.getElementById(id);
export const dna = (s, max, letters = "ACGT") => [...s.toUpperCase()].filter((c) => letters.includes(c)).slice(0, max).join("");
export const paint = (s) => [...s].map((c) => (/[ACGTU]/.test(c) ? `<i class="${c}">${c}</i>` : c)).join("");
export const range = (id, name, min, max, step) => `<label class="ct"><b id="${id}-v"></b>${name}<input type="range" id="${id}" min="${min}" max="${max}" step="${step}"></label>`;
export const slide = (id, st, key, show, draw) => { const el = $(id), put = () => ($(id + "-v").textContent = show(st[key])); el.value = st[key]; put(); el.oninput = () => { st[key] = +el.value; put(); draw(); }; el.sync = () => { el.value = st[key]; put(); }; };
export const text = (id, st, key, max, letters, draw, least = 2) => { const el = $(id); el.value = st[key]; el.oninput = () => { const at = el.selectionStart, v = dna(el.value, max, letters); if (el.value !== v) { el.value = v; el.setSelectionRange(at, at); } if (v.length >= least) { st[key] = v; draw(); } }; el.onblur = () => (el.value = st[key]); };
export const facts = (list) => `<dl>${list.map(([name, d]) => `<div><dt>${name}</dt><dd>${d}</dd></div>`).join("")}</dl>`;
export const pct = (x, d = 1) => (x * 100).toFixed(d) + "%";
export const minus = (x) => String(x).replace("-", "−");
export const pressed = (b) => ` aria-pressed="${!!b}"`;
