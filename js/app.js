/* الخطة الخمسية الحادية عشرة — دليل تفاعلي (بلا مكتبات خارجية) */
"use strict";
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const main = $("#main");
let D = null, IDX = [], ENT = [];

/* ── تطبيع عربي للبحث ── */
const norm = s => String(s || "").replace(/[ً-ْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
  .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[«»"،؛:()\[\].,!?؟\-–—/]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
const stem = w => w.length > 4 ? w.replace(/^(وال|بال|فال|كال|لل|ال|و)/, "") : w.replace(/^(ال)/, "");
const toks = q => norm(q).split(" ").filter(w => w.length > 1 || /\d/.test(w)).map(stem);

/* ── أدوات ── */
const AXN = {}; const PR = {}; const PG = {}; const VG = {};
const axOf = pid => PR[pid].axis;
const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 1800); };
const copy = async txt => { try { await navigator.clipboard.writeText(txt); toast("تم النسخ"); } catch { const a = document.createElement("textarea"); a.value = txt; document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); toast("تم النسخ"); } };
const wpName = w => w === 1 ? "برنامج العمل الأول (2026–2027)" : "برنامج العمل الثاني (2028–2029)";
const wpShort = w => w === 1 ? "2026–2027" : "2028–2029";
const pageLink = (p, label) => p ? `<a href="#/page/${p}">${esc(label || "ص " + p)}</a>` : "";
const srcMain = p => `<div class="src">المصدر: الوثيقة الرئيسية ${pageLink(p, "ص " + p)}</div>`;
const cd = (c, sep = "-") => `<bdi class="cp">${String(c).split(/[-.]/).map(x => `<b>${x}</b>`).join(`<i>${sep}</i>`)}</bdi>`;
const fmt = n => Number(n).toLocaleString("ar-OM-u-nu-latn");
function hl(text, q) {
  const t = esc(text); const ws = toks(q).filter(w => w.length > 1); if (!ws.length) return t;
  // تمييز تقريبي: نبحث عن كل كلمة بعد تطبيع مرن للحروف
  const pat = ws.map(w => w.split("").map(c => ({"ا":"[اأإآٱ]","ي":"[يى]","ه":"[هة]","و":"[وؤ]"}[c] || c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("[\\u064B-\\u0652\\u0640]*")).join("|");
  try { return t.replace(new RegExp(`(${pat})`, "g"), "<mark>$1</mark>"); } catch { return t; }
}
function snippet(text, q, n = 120) {
  const nt = norm(text), ws = toks(q); let i = -1;
  for (const w of ws) { i = nt.indexOf(w); if (i >= 0) break; }
  if (i < 0) return text.slice(0, n) + (text.length > n ? "…" : "");
  const s = Math.max(0, i - 40);
  return (s ? "…" : "") + text.slice(s, s + n) + (s + n < text.length ? "…" : "");
}

/* ── بناء الفهرس ── */
function buildIndex() {
  const sw = t => " " + norm(t).split(" ").map(stem).join(" ") + " ";
  const add = (type, label, title, body, href, boost = 0) => IDX.push({ type, label, title, body, href, boost, nt: sw(title), nb: sw(body), nn: norm(title) });
  D.programs.forEach(p => add("p", "برنامج", `${p.name}`, [p.code, p.desc, p.elements.join(" "), p.leads.join(" "), p.support.join(" "), PR[p.p].name].join(" "), `#/program/${p.code}`, 3));
  D.priorities.forEach(p => {
    add("r", "أولوية", "أولوية " + p.name, p.intro + " " + p.narrative, `#/priority/${p.id}`, 5);
    p.policies.forEach(x => add("s", "سياسة", x.t, x.d + " — أولوية " + p.short, `#/priority/${p.id}#pol`, 2));
  });
  D.vgoals.forEach(g => add("g", "هدف رؤية", g.text, "أولوية " + PR[g.p].name, `#/goal/${g.id}`, 2));
  D.plan_goals.forEach(g => add("o", "هدف الخطة", g.name, g.lead + " " + g.areas.map(a => a.t + " " + a.d).join(" "), `#/plan-goal/${g.id}`, 4));
  D.numbers.forEach((n, i) => add("n", "رقم", `${n.v} ${n.label}`, n.ctx + " " + n.topic, `#/numbers#n${i}`, 3));
  D.tables.forEach(t => add("t", "جدول", t.title, t.rows.map(r => r[0] + " " + (r[1] || "")).join(" "), `#/numbers/${t.id}`, 2));
  ENT.forEach(e => add("e", "جهة", e.name, `تقود ${e.lead.length} برنامجاً وتساند ${e.sup.length}`, `#/entity/${encodeURIComponent(e.name)}`, 3));
  D.chapters.forEach(c => c.sections.forEach(s => add("d", "قسم", s.name, "الفصل " + c.name, `#/doc/${s.id}`, 1)));
  D.pages.forEach((t, i) => { if (t.length > 120) add("x", "ص " + (i + 1), `صفحة ${i + 1}`, t, `#/page/${i + 1}`, -2); });
}
function search(q) {
  const ws = toks(q); if (!ws.length) return [];
  const nq = norm(q);
  const code = q.trim().match(/^(\d{1,2})\s*[-–.\/ ]\s*(\d{1,2})$/);
  const res = [];
  for (const it of IDX) {
    let sc = 0, all = true;
    for (const w of ws) {
      const bw = " " + w, ex = bw + " ";
      const inT = it.nt.includes(bw), inB = !inT && it.nb.includes(bw);
      if (!inT && !inB) { all = false; break; }
      sc += inT ? (it.nt.includes(ex) ? 8 : 5) : (it.nb.includes(ex) ? 2 : 1);
    }
    if (!all) continue;
    if (it.nn === nq) sc += 40; else if (it.nn.includes(nq)) sc += 10;
    sc += it.boost;
    res.push({ it, sc });
  }
  if (code) { const p = D.programs.find(x => x.code === `${+code[1]}-${+code[2]}`); if (p) res.unshift({ it: IDX.find(i => i.href === `#/program/${p.code}`), sc: 999 }); }
  return res.sort((a, b) => b.sc - a.sc);
}

/* ── البحث الفوري ── */
const GRP = { p: "البرامج", r: "الأولويات", s: "السياسات والتدابير", g: "أهداف الرؤية", o: "أهداف الخطة", n: "الأرقام", t: "الجداول", e: "الجهات", d: "أقسام الوثيقة", x: "نص الوثيقة" };
function renderSR(q) {
  const box = $("#sr"), inp = $("#q");
  if (!q.trim()) { box.hidden = true; inp.setAttribute("aria-expanded", "false"); return; }
  const r = search(q); const by = {};
  r.forEach(({ it }) => { (by[it.type] ||= []).push(it); });
  const order = [...new Set(r.map(x => x.it.type))].filter(t => t !== "x").concat(by.x ? ["x"] : []); let html = "", k = 0;
  for (const t of order) {
    if (!by[t]) continue;
    const lim = t === "x" ? 4 : t === "p" ? 7 : 4;
    html += `<div class="grp">${GRP[t]} (${by[t].length})</div>`;
    by[t].slice(0, lim).forEach(it => {
      const sub = t === "x" ? snippet(it.body, q, 140) : t === "p" ? (D.programs.find(p => "#/program/" + p.code === it.href)?.leads.join("، ") + " — " + PR[D.programs.find(p => "#/program/" + p.code === it.href).p].short) : snippet(it.body, q, 110);
      const lab = t === "p" ? it.href.split("/").pop() : it.label;
      html += `<a href="${it.href}" role="option" id="o${k++}"><span class="k">${t === "p" ? cd(lab) : esc(lab)}</span><span><span class="t">${hl(it.title, q)}</span><span class="s">${hl(sub, q)}</span></span></a>`;
    });
    if (by[t].length > lim && t === "p") html += `<a href="#/programs?q=${encodeURIComponent(q)}"><span class="k">+${by[t].length - lim}</span><span class="t">عرض كل البرامج المطابقة</span></a>`;
  }
  box.innerHTML = html ? html + `<div class="hint">الأسهم للتنقل، Enter للفتح، Esc للإغلاق</div>` : `<div class="empty">لا نتائج لـ«${esc(q)}». جرّب كلمة أقصر أو اسم جهة أو رقم برنامج مثل 7-3.</div>`;
  box.hidden = false; inp.setAttribute("aria-expanded", "true"); SR_SEL = -1;
}
let SR_SEL = -1;
function srKey(e) {
  const box = $("#sr"); const opts = $$("a", box);
  if (e.key === "Escape") { box.hidden = true; e.target.blur(); return; }
  if (box.hidden || !opts.length) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault(); SR_SEL = (SR_SEL + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length;
    opts.forEach((o, i) => o.setAttribute("aria-selected", i === SR_SEL)); opts[SR_SEL].scrollIntoView({ block: "nearest" });
  } else if (e.key === "Enter") { e.preventDefault(); (opts[SR_SEL] || opts[0]).click(); }
}

/* ── مكونات ── */
const progRow = p => `<a class="prow ax${axOf(p.p)}" href="#/program/${p.code}"><span class="code">${cd(p.code)}</span><span class="nm">${esc(p.name)}</span>
  <span class="side"><span class="chip ${p.track === "اقتصادي" ? "eco" : "dev"}">${p.track}</span><span class="chip c-${p.cost}">${p.cost}</span></span>
  <span class="sub"><span>${esc(PR[p.p].short)}</span><span>${esc(p.leads.join("، "))}</span><span>يبدأ ${wpShort(p.wp)}</span></span></a>`;
const sec = (t, sub = "") => `<div class="sec"><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ""}</div>`;
function progText(p) {
  return [`البرنامج (${p.code}): ${p.name}`, `الأولوية: ${PR[p.p].name} — محور ${AXN[axOf(p.p)].name}`,
    `المسار: ${p.track} · ${wpName(p.wp)} · مستوى التكلفة: ${p.cost} (${D.extra.costLevels[p.cost]})`,
    `الجهة المسؤولة: ${p.leads.join("، ")}`, p.support.length ? `الجهات المساندة: ${p.support.join("، ")}` : "",
    `الوصف: ${p.desc}`, "العناصر الأساسية:", ...p.elements.map(e => "• " + e),
    `المصدر: مجلد البرامج الاستراتيجية لخطة التنمية الخمسية الحادية عشرة${p.fpage ? "، ص " + p.fpage : ""}`].filter(Boolean).join("\n");
}

/* ── الصفحات ── */
const V = {};
/* ── لوحة الخطة (الرئيسية) ── */
const DS = { ax: "", p: 0, m: "goals" };
const leadsOf = L => { const m = {}; L.forEach(p => p.leads.forEach(l => (m[l] ||= []).push(p))); return Object.entries(m).sort((a, b) => b[1].length - a[1].length); };
const indsOf = pid => IND ? Object.entries(IND.map).filter(([k, i]) => !/^U-02-/.test(k) && prOf(i.priority)?.id === pid) : null;
const distBar = (title, segs) => { const tot = segs.reduce((s, x) => s + x[1], 0);
  return `<div class="dbar"><div class="dbl">${title}</div><div class="dbs">${segs.map(([l, n, h, c], i) => `<a href="${h}" class="s${i}" style="flex:${n} 1 0" title="${esc(l)}: ${n}"><b>${n}</b><span>${esc(l)}</span></a>`).join("")}</div></div>`; };
function pcard(p) {
  const L = D.programs.filter(x => x.p === p.id), w1 = L.filter(x => x.wp === 1).length, inds = indsOf(p.id);
  return `<button type="button" class="pc ax${p.axis}" data-p="${p.id}" aria-expanded="${DS.p === p.id}">
    <span class="pt">${esc(p.short)}</span>
    <span class="pbig"><b>${L.length}</b><small>برنامجاً</small></span>
    <span class="pbar" aria-hidden="true"><i style="width:${w1 / L.length * 100}%"></i></span>
    <span class="pm"><span>${p.goals.length} أهداف</span><span>${leadsOf(L).length} جهة</span><span data-ind="${p.id}">${inds ? inds.length + " مؤشرات" : "…"}</span></span></button>`;
}
function lpanel(p, m) {
  const L = D.programs.filter(x => x.p === p.id), leads = leadsOf(L), inds = indsOf(p.id);
  const tabs = [["goals", p.goals.length, "هدفاً للرؤية"], ["progs", L.length, "برنامجاً"], ["ents", leads.length, "جهة قائدة"], ["inds", inds ? inds.length : "…", "مؤشراً يقيسها"]];
  const chip = c => `<a class="pg" href="#/program/${c}"><span class="code">${cd(c)}</span>${esc(PG[c].name)}</a>`;
  let body = "";
  if (m === "goals") body = `<p class="lhint">كل هدف من أهداف الرؤية والبرامج التي تخدمه. البرنامج الواحد قد يخدم أكثر من هدف.</p>` + p.goals.map(g => { const v = VG[g];
    return `<div class="lg"><a class="lgh" href="#/goal/${g}"><span class="gn">${cd(g, ".")}</span><span class="gt">${esc(v.text)}</span><span class="gc ${v.programs.length <= 2 ? "thin" : ""}">${v.programs.length}</span></a><div class="pgs">${v.programs.map(chip).join("")}</div></div>`; }).join("");
  else if (m === "progs") body = [1, 2].map(w => { const S = L.filter(x => x.wp === w); return S.length ? `<div class="lsub">تبدأ في ${wpShort(w)} <span>${S.length}</span></div><div class="mcards">${S.map(x => `<a class="mc" href="#/program/${x.code}"><span class="mch"><span class="code">${cd(x.code)}</span><span class="chip ${x.track === "اقتصادي" ? "eco" : "dev"}">${x.track}</span><span class="chip c-${x.cost}">${x.cost}</span></span><b>${esc(x.name)}</b><span class="mcl">${esc(x.leads.join("، "))}</span><span class="mcg">${x.goals.map(g => `<i>${g}</i>`).join("")}</span></a>`).join("")}</div>` : ""; }).join("");
  else if (m === "ents") {
    const mx = leads[0] ? leads[0][1].length : 1;
    const mine = new Set(L.flatMap(x => [...x.leads, ...x.support]));
    const rel = D.priorities.filter(q => q.id !== p.id).map(q => { const s = new Set(D.programs.filter(x => x.p === q.id).flatMap(x => [...x.leads, ...x.support])); return [q, [...mine].filter(e => s.has(e)).length]; }).sort((a, b) => b[1] - a[1]).slice(0, 5);
    body = `<p class="lhint">الجهات المسؤولة عن تنفيذ برامج الأولوية، وعدد ما تقوده منها.</p><div class="ents2">${leads.map(([e, ps]) => `<a class="er" href="#/entity/${encodeURIComponent(e)}"><span class="en">${esc(e)}</span><span class="eb"><i style="width:${ps.length / mx * 100}%"></i></span><b>${ps.length}</b></a>`).join("")}</div>
    <div class="lsub">أولويات تشترك معها في الجهات نفسها</div><p class="lhint">عدد الجهات (القائدة أو المساندة) المشتركة؛ كلما زاد احتاج التنفيذ إلى تنسيق أكبر بين الأولويتين.</p>
    <div class="rel">${rel.map(([q, n]) => `<a href="#/?p=${q.id}&m=ents" class="ax${q.axis}"><span>${esc(q.short)}</span><b>${n}</b></a>`).join("")}</div>`;
  } else body = !inds ? `<div class="muted pad">جارٍ قراءة المؤشرات…</div>` : inds.length ? `<p class="lhint">مؤشرات الرؤية المحدثة لهذه الأولوية من تطبيق المؤشرات، ${IND.live ? "مباشرة" : "لقطة محفوظة"} بتاريخ ${esc(String(IND.date || "").slice(0, 10))}. <a href="${AL.indicatorsUrl}">افتح تطبيق المؤشرات</a></p><div class="inds">${inds.map(([k, i]) => `<a class="ind" href="${indLink(k)}"><b>${esc(i.name)}</b><span><em>آخر قراءة</em>${i.last ? `<bdi dir="ltr">${fx(i.last[1], i.unit)}</bdi> <small>(${i.last[0]})</small>` : "—"}</span><span><em>مستهدف 2030</em>${i.t30 == null ? "—" : `<bdi dir="ltr">${fx(+i.t30, i.unit)}</bdi>`}</span></a>`).join("")}</div><p class="lhint">${L.length} برنامجاً مقابل ${inds.length} مؤشرات: <a href="#/align/measure">قراءة فجوات القياس</a>.</p>` : `<div class="muted pad">لا مؤشر محدث لهذه الأولوية.</div>`;
  return `<section id="lp" class="lp ax${p.axis}" aria-label="ارتباطات أولوية ${esc(p.name)}">
    <div class="lph"><div><small>الأولوية ${p.id} · محور ${esc(AXN[p.axis].name)}</small><h2>${esc(p.name)}</h2></div><button type="button" class="x" aria-label="إغلاق">×</button></div>
    <div class="chain" role="group" aria-label="عرض الارتباطات">${tabs.map(([k, n, l]) => `<button type="button" data-m="${k}" aria-pressed="${k === m}"><b>${n}</b><span>${l}</span></button>`).join("")}</div>
    <div class="lpb">${body}</div>
    <div class="lpf"><a class="btn pri" href="#/priority/${p.id}">صفحة الأولوية كاملة</a><a class="btn" href="#/programs?p=${p.id}">في مستكشف البرامج</a></div></section>`;
}
V.home = params => {
  if (params) { DS.p = +params.p || 0; DS.m = params.m || "goals"; }
  const P = D.programs, c = f => P.filter(f).length;
  main.innerHTML = `<section class="dhead"><div class="dt"><h1>لوحة القيادة</h1><p>اضغط أي أولوية لترى أهداف الرؤية التي تخدمها وبرامجها والجهات المنفذة والمؤشرات التي تقيسها.</p></div>
    <div class="kpi4"><a href="#/programs"><b>${P.length}</b><span>برنامجاً</span></a><a href="#/priorities"><b>${D.priorities.length}</b><span>أولوية</span></a><a href="#/goals"><b>${D.vgoals.length}</b><span>هدفاً للرؤية</span></a><a href="#/entities"><b>${ENT.length}</b><span>جهة</span></a></div></section>
  <div class="dists">${distBar("بدء التنفيذ", [["2026–2027", c(p => p.wp === 1), "#/programs?wp=1"], ["2028–2029", c(p => p.wp === 2), "#/programs?wp=2"]])}
    ${distBar("المسار", [["اقتصادي", c(p => p.track === "اقتصادي"), "#/programs?tr=اقتصادي"], ["تنموي", c(p => p.track === "تنموي"), "#/programs?tr=تنموي"]])}
    ${distBar("التكلفة", [["منخفضة", c(p => p.cost === "منخفض"), "#/programs?cost=منخفض"], ["متوسطة", c(p => p.cost === "متوسط"), "#/programs?cost=متوسط"], ["مرتفعة", c(p => p.cost === "مرتفع"), "#/programs?cost=مرتفع"]])}</div>
  <div class="axf" role="group" aria-label="تصفية حسب المحور"><button type="button" data-ax="" aria-pressed="${!DS.ax}">كل المحاور</button>${D.axes.map(a => `<button type="button" class="ax${a.id}" data-ax="${a.id}" aria-pressed="${DS.ax == a.id}"><i></i>${esc(a.name)}</button>`).join("")}</div>
  <div class="pgrid" id="pgrid">${D.axes.map(a => `<div class="axrow ax${a.id}" data-a="${a.id}"><span>محور ${esc(a.name)}</span><small>${a.programs} برنامجاً</small></div>${D.priorities.filter(p => p.axis === a.id).map(pcard).join("")}`).join("")}</div>
  <div class="legend"><span><i></i>الجزء الداكن من الشريط: برامج تبدأ في 2026–2027</span></div>`;
  const grid = $("#pgrid");
  const applyAx = () => { $$(".axf button").forEach(b => b.setAttribute("aria-pressed", b.dataset.ax === String(DS.ax))); $$("[data-a],.pc", grid).forEach(el => { const a = el.dataset.a || PR[el.dataset.p].axis; el.hidden = !!DS.ax && String(a) !== String(DS.ax); }); };
  const sync = () => history.replaceState(null, "", DS.p ? `#/?p=${DS.p}&m=${DS.m}` : "#/");
  const open = (pid, scroll) => {
    $("#lp")?.remove(); $$(".pc", grid).forEach(b => b.setAttribute("aria-expanded", String(+b.dataset.p === pid)));
    DS.p = pid; sync(); if (!pid) return;
    const card = $(`.pc[data-p="${pid}"]`, grid);
    let last = card; for (let n = card.nextElementSibling; n && n.classList.contains("pc") && !n.hidden && n.offsetTop === card.offsetTop; n = n.nextElementSibling) last = n;
    last.insertAdjacentHTML("afterend", lpanel(PR[pid], DS.m));
    const lp = $("#lp");
    $(".x", lp).onclick = () => { open(0); card.focus(); };
    $$(".chain button", lp).forEach(b => b.onclick = () => { DS.m = b.dataset.m; open(pid); $(`#lp .chain button[data-m="${DS.m}"]`)?.focus(); });
    if (scroll) card.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" });
  };
  $$(".pc", grid).forEach(b => b.onclick = () => { const id = +b.dataset.p; if (DS.p === id) return open(0); DS.m = DS.m || "goals"; open(id, true); });
  $$(".axf button").forEach(b => b.onclick = () => { DS.ax = b.dataset.ax; if (DS.p && DS.ax && String(PR[DS.p].axis) !== DS.ax) open(0); applyAx(); if (DS.p) open(DS.p); });
  applyAx();
  if (DS.p) requestAnimationFrame(() => open(DS.p, !!params?.p));
  let rw = innerWidth; window.onresize = () => { if (DS.p && $("#pgrid") && innerWidth !== rw) { rw = innerWidth; open(DS.p); } };
  loadAlign().then(() => { if (!$("#pgrid")) return; $$("[data-ind]").forEach(s => s.textContent = indsOf(+s.dataset.ind).length + " مؤشرات"); if (DS.p) open(DS.p); }).catch(() => {});
};

/* ── عن الخطة: كيف بُنيت وما تسعى إليه ── */
V.about = () => {
  const maxG = Math.max(...D.plan_goals.map(g => g.programs));
  main.innerHTML = `
  <section class="hero">
    <div>
      <h1>خطة التنمية الخمسية الحادية عشرة<span class="years">2026 – 2030م</span></h1>
      <p class="lede">الخطة التنفيذية الثانية لرؤية عُمان 2040: <b>${D.programs.length}</b> برنامجاً استراتيجياً تخدم <b>12</b> أولوية وطنية في <b>4</b> محاور.</p>
    </div>
    <div class="facts-line">
      <a href="#/goals"><b>75</b><span>هدفاً استراتيجياً للرؤية</span></a>
      <a href="#/plan-goal/1"><b>6</b><span>أهداف استراتيجية للخطة</span></a>
      <a href="#/programs?wp=1"><b>118</b><span>برنامجاً تبدأ في 2026–2027</span></a>
      <a href="#/programs?wp=2"><b>72</b><span>برنامجاً تبدأ في 2028–2029</span></a>
      <a href="#/numbers/t13"><b>301.5 ألف</b><span>فرصة عمل مباشرة للعمانيين</span></a>
      <a href="#/numbers/t7"><b>4%</b><span>متوسط النمو الحقيقي المتوقع</span></a>
    </div>
  </section>
  ${sec("ما تسعى إليه الخطة", "الأهداف الاستراتيجية الستة وعدد البرامج التي تحقق كلاً منها")}
  <div class="goals6">${D.plan_goals.map(g => `<a class="g6" href="#/plan-goal/${g.id}"><span class="n">${g.programs}</span><h3>${esc(g.name)}</h3><span class="b"><i style="width:${g.programs / maxG * 100}%"></i></span><span class="m">${g.areas.length} مجالات رئيسية</span></a>`).join("")}</div>
  ${sec("كيف بُنيت الخطة")}
  <div class="two">
    ${D.extra.tracks.map(t => `<div class="blk"><h3>${esc(t.t)}</h3><p>${esc(t.d)}</p><div class="src">${pageLink(t.page)}</div></div>`).join("")}
    <div class="blk"><h3>منهجيات التخطيط</h3><p>${D.extra.methods.join("، ")}.</p></div>
    <div class="blk"><h3>القطاعات ذات الأولوية</h3><p>القطاعات الرئيسية: ${D.extra.sectors.main.join("، ")}. والداعمة: ${D.extra.sectors.support.join("، ")}.</p><div class="src">${pageLink(68, "ص 68")} <a href="#/numbers/t5">معدلات النمو المتوقعة لها</a></div></div>
    <div class="blk"><h3>أبرز المخاطر المحتملة</h3><p>${D.extra.risks.join("، ")}.</p><div class="src">${pageLink(77)}</div></div>
    <div class="blk"><h3>المبادئ</h3><p>${D.extra.principles.map(p => p.t).join("، ")}.</p><div class="src">${pageLink(29)}</div></div>
    <div class="blk"><h3>لماذا هذه الخطة مهمة</h3><p>${D.extra.importance.map(i => i.t).join("؛ ")}.</p><div class="src">${pageLink(16)}</div></div>
  </div>
  <div class="actions"><a class="btn" href="#/numbers">أرقام الخطة وجداولها</a><a class="btn" href="#/doc">قراءة الوثيقة</a></div>`;
};

V.priorities = () => {
  main.innerHTML = sec("الأولويات الوطنية الاثنتا عشرة", "لكل أولوية توجهها وأهدافها وسياساتها وبرامجها") +
    D.axes.map(a => `<div class="axh ax${a.id}">محور ${esc(a.name)} <span>${a.programs} برنامجاً</span></div>
    <div class="plist">${D.priorities.filter(p => p.axis === a.id).map(p => `<a class="pitem ax${a.id}" href="#/priority/${p.id}">
      <span class="n">${p.programs.length}</span><h3>${esc(p.name)}</h3>
      <p>${esc(p.intro.slice(0, 140))}…</p>
      <span class="m"><span>${p.goals.length} أهداف</span><span>${p.policies.length} سياسات</span></span></a>`).join("")}</div>`).join("");
};

V.priority = id => {
  const p = PR[id]; if (!p) return V.notfound();
  const ax = p.axis, progs = D.programs.filter(x => x.p === p.id);
  const c = k => progs.filter(x => k(x)).length;
  main.innerHTML = `<div class="crumbs"><a href="#/priorities">الأولويات</a> › محور ${esc(AXN[ax].name)}</div>
  <section class="phead ax${ax}"><div class="ax">الأولوية ${p.id}، محور ${esc(AXN[ax].name)}</div><h1>${esc(p.name)}</h1>
    <p style="margin:0">${esc(p.intro)}</p>
    <details style="margin-top:8px"><summary class="muted">▾ المزيد عن توجه الأولوية</summary><p style="margin:6px 0 0">${esc(p.narrative)}</p></details>
    <div class="kpis"><div><b>${progs.length}</b><span>برنامجاً</span></div><div><b>${c(x => x.wp === 1)}</b><span>في 2026–2027</span></div><div><b>${c(x => x.wp === 2)}</b><span>في 2028–2029</span></div>
    <div><b>${c(x => x.track === "اقتصادي")}</b><span>مسار اقتصادي</span></div><div><b>${c(x => x.cost === "مرتفع")}</b><span>تكلفة مرتفعة</span></div></div>
    <div class="actions"><button class="btn" id="cp">نسخ ملخص الأولوية</button><a class="btn" href="#/programs?p=${p.id}">البرامج في المستكشف</a><a class="btn" href="#/page/${p.page}">الصفحة في الوثيقة</a></div>
  </section>
  ${sec("أهداف الرؤية لهذه الأولوية", "عدد البرامج المرتبطة بكل هدف")}
  <div class="card list ax${ax}">${p.goals.map(g => { const v = VG[g]; return `<a class="goal" href="#/goal/${g}"><span class="gn">${cd(g, ".")}</span><span class="gt">${esc(v.text)}</span><span class="gc">${v.programs.length} برامج</span></a>`; }).join("")}</div>
  <div id="pol">${sec("السياسات والتدابير", "كما وردت في الوثيقة الرئيسية")}</div>
  <div class="grid g2 ax${ax}">${p.policies.map(x => `<div class="card pol"><h4>${esc(x.t)}</h4><p>${esc(x.d)}</p></div>`).join("")}</div>
  ${srcMain(p.page + 1)}
  ${sec("البرامج الاستراتيجية", `${progs.length} برنامجاً — مرتبة حسب الرمز`)}
  <div class="card list">${progs.map(progRow).join("")}</div>`;
  $("#cp").onclick = () => copy([`أولوية ${p.name} (محور ${AXN[ax].name})`, p.intro, "", "السياسات والتدابير:", ...p.policies.map(x => `• ${x.t}: ${x.d}`), "", `البرامج (${progs.length}):`, ...progs.map(x => `(${x.code}) ${x.name} — ${x.leads.join("، ")}`), "", `المصدر: الوثيقة الرئيسية لخطة التنمية الخمسية الحادية عشرة ص ${p.page}–${p.page + 1}، ومجلد البرامج الاستراتيجية`].join("\n"));
  if (location.hash.endsWith("#pol")) $("#pol").scrollIntoView();
};

V.goal = gid => {
  const g = VG[gid]; if (!g) return V.notfound(); const p = PR[g.p];
  main.innerHTML = `<div class="crumbs"><a href="#/priority/${p.id}">أولوية ${esc(p.short)}</a> › هدف ${gid}</div>
  <section class="phead ax${p.axis}"><div class="ax">هدف لرؤية عُمان 2040 في أولوية ${esc(p.name)}</div><h1>${esc(g.text)}</h1>
  <div class="kpis"><div><b>${g.programs.length}</b><span>برنامجاً يخدم الهدف</span></div></div></section>
  ${sec("البرامج المرتبطة")}<div class="card list">${g.programs.map(c => progRow(PG[c])).join("")}</div>
  <div class="src" style="margin-top:8px">الربط من «الأهداف المرتبطة بالبرنامج» في مجلد البرامج الاستراتيجية.</div>`;
};
V.goals = () => {
  main.innerHTML = sec("أهداف رؤية عُمان 2040 (75 هدفاً)", "وعدد برامج الخطة المرتبطة بكل هدف") + D.priorities.map(p => `<div class="axh ax${p.axis}"><a href="#/priority/${p.id}" style="text-decoration:none">أولوية ${esc(p.name)}</a></div>
  <div class="card list ax${p.axis}">${p.goals.map(g => `<a class="goal" href="#/goal/${g}"><span class="gn">${cd(g, ".")}</span><span class="gt">${esc(VG[g].text)}</span><span class="gc">${VG[g].programs.length} برامج</span></a>`).join("")}</div>`).join("");
};

V.planGoal = id => {
  const g = D.plan_goals.find(x => x.id === +id); if (!g) return V.notfound();
  main.innerHTML = `<div class="crumbs"><a href="#/about">عن الخطة</a> › الأهداف الاستراتيجية للخطة</div>
  <section class="phead"><div class="ax">الهدف الاستراتيجي ${["","الأول","الثاني","الثالث","الرابع","الخامس","السادس"][g.id]} للخطة</div><h1>${esc(g.name)}</h1><p style="margin:0">${esc(g.lead)}</p>
  <div class="kpis"><div><b>${g.programs}</b><span>برنامجاً يحقق الهدف</span></div><div><b>${g.areas.length}</b><span>مجالات رئيسية</span></div></div></section>
  ${sec("المجالات الرئيسية")}<div class="grid g2">${g.areas.map(a => `<div class="card pol"><h4>${esc(a.t)}</h4><p>${esc(a.d)}</p></div>`).join("")}</div>
  ${srcMain(g.page)}
  <p class="muted" style="font-size:13px">لم تحدد الوثيقة أسماء البرامج المرتبطة بكل هدف من أهداف الخطة الستة، بل عددها فقط. للوصول إلى البرامج استخدم البحث أو <a href="#/programs">مستكشف البرامج</a>.</p>
  <div class="pnav">${g.id > 1 ? `<a class="btn" href="#/plan-goal/${g.id - 1}">→ السابق</a>` : "<span></span>"}${g.id < 6 ? `<a class="btn" href="#/plan-goal/${g.id + 1}">التالي ←</a>` : ""}</div>`;
};

/* مستكشف البرامج */
const F = { q: "", p: "", ax: "", wp: "", tr: "", cost: "", lead: "", sort: "code" };
V.programs = params => {
  Object.assign(F, { q: "", p: "", ax: "", wp: "", tr: "", cost: "", lead: "" }, params);
  const leads = [...new Set(D.programs.flatMap(p => p.leads))].sort((a, b) => a.localeCompare(b, "ar"));
  const seg = (k, opts) => `<span class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${F[k] === v}">${l}</button>`).join("")}</span>`;
  main.innerHTML = sec("مستكشف البرامج الاستراتيجية", "صفِّ حسب الأولوية والمرحلة والمسار والتكلفة والجهة") +
  `<div class="card filters">
    <input id="fq" type="search" placeholder="كلمة في اسم البرنامج أو وصفه أو عناصره…" value="${esc(F.q)}">
    <select id="fp" aria-label="الأولوية"><option value="">كل الأولويات</option>${D.axes.map(a => `<optgroup label="محور ${esc(a.name)}">${D.priorities.filter(p => p.axis === a.id).map(p => `<option value="${p.id}" ${String(F.p) === String(p.id) ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</optgroup>`).join("")}</select>
    <select id="fl" aria-label="الجهة المسؤولة"><option value="">كل الجهات المسؤولة</option>${leads.map(l => `<option ${F.lead === l ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
    ${seg("wp", [["", "كل المراحل"], ["1", "2026–2027"], ["2", "2028–2029"]])}
    ${seg("tr", [["", "كل المسارات"], ["اقتصادي", "اقتصادي"], ["تنموي", "تنموي"]])}
    ${seg("cost", [["", "كل التكاليف"], ["منخفض", "منخفض"], ["متوسط", "متوسط"], ["مرتفع", "مرتفع"]])}
    <button class="btn" id="fx" type="button">مسح</button><button class="btn" id="fc" type="button">نسخ القائمة</button>
    <span class="count" id="fn"></span>
  </div><div class="card list" id="pl"></div>
  <p class="src">مستوى التكلفة: منخفض (أقل من 5 ملايين ر.ع)، متوسط (5–20 مليون)، مرتفع (أكثر من 20 مليون). المصدر: مجلد البرامج الاستراتيجية.</p>`;
  const run = () => {
    const ws = toks(F.q);
    const L = D.programs.filter(p => (!F.p || p.p === +F.p) && (!F.wp || p.wp === +F.wp) && (!F.tr || p.track === F.tr) && (!F.cost || p.cost === F.cost) && (!F.lead || p.leads.includes(F.lead))
      && (!ws.length || ws.every(w => (p._n ||= norm([p.code, p.name, p.desc, p.elements.join(" "), p.leads.join(" "), p.support.join(" ")].join(" "))).includes(w))));
    $("#fn").textContent = `${L.length} من ${D.programs.length}`;
    $("#pl").innerHTML = L.length ? L.map(progRow).join("") : `<div class="pad muted">لا توجد برامج بهذه المعايير.</div>`;
    run.L = L;
  };
  $("#fq").oninput = e => { F.q = e.target.value; run(); };
  $("#fp").onchange = e => { F.p = e.target.value; run(); };
  $("#fl").onchange = e => { F.lead = e.target.value; run(); };
  $$(".seg button").forEach(b => b.onclick = () => { F[b.dataset.k] = b.dataset.v; $$(`.seg button[data-k="${b.dataset.k}"]`).forEach(x => x.setAttribute("aria-pressed", x === b)); run(); });
  $("#fx").onclick = () => V.programs({});
  $("#fc").onclick = () => copy(run.L.map(p => `(${p.code}) ${p.name} — ${p.leads.join("، ")} — ${p.track} · ${wpShort(p.wp)} · تكلفة ${p.cost}`).join("\n"));
  run();
};

V.program = code => {
  const p = PG[code]; if (!p) return V.notfound();
  const pr = PR[p.p], ax = pr.axis, sib = D.programs.filter(x => x.p === p.p), i = sib.indexOf(p);
  main.innerHTML = `<div class="crumbs"><a href="#/programs">البرامج</a> › <a href="#/priority/${pr.id}">أولوية ${esc(pr.short)}</a></div>
  <article class="card pd ax${ax}">
    <span class="code">${cd(p.code)}</span> <span class="chip ${p.track === "اقتصادي" ? "eco" : "dev"}">${p.track}</span> <span class="chip c-${p.cost}">تكلفة ${p.cost}</span>
    <h1>${esc(p.name)}</h1>
    <div class="facts">
      <div><span>الأولوية</span><b><a href="#/priority/${pr.id}" style="text-decoration:none">${esc(pr.name)}</a></b></div>
      <div><span>المرحلة (بدء التنفيذ)</span><b>${wpName(p.wp)}</b></div>
      <div><span>مستوى التكلفة</span><b>${p.cost}، ${D.extra.costLevels[p.cost]}</b></div>
      <div><span>الجهة المسؤولة عن التنفيذ</span><b>${p.leads.map(l => `<a href="#/entity/${encodeURIComponent(l)}" style="text-decoration:none">${esc(l)}</a>`).join("، ")}</b></div>
    </div>
    <h3>وصف البرنامج</h3><p style="margin:0">${esc(p.desc)}</p>
    <h3>العناصر الأساسية (${p.elements.length})</h3><ul>${p.elements.map(e => `<li>${esc(e)}</li>`).join("")}</ul>
    <h3>أهداف الرؤية المرتبطة</h3><div class="list">${p.goals.map(g => `<a class="goal" href="#/goal/${g}"><span class="gn">${cd(g, ".")}</span><span class="gt">${esc(VG[g].text)}</span></a>`).join("")}</div>
    ${p.support.length ? `<h3>الجهات المساندة (${p.support.length})</h3><div class="ents">${p.support.map(s => `<a class="chip" href="#/entity/${encodeURIComponent(s)}">${esc(s)}</a>`).join("")}</div>` : ""}
    <div class="actions"><button class="btn pri" id="cp">نسخ بطاقة البرنامج</button><button class="btn" id="pr">طباعة / PDF</button></div>
    <p class="src" style="margin-top:14px">المصدر: مجلد البرامج الاستراتيجية لخطة التنمية الخمسية الحادية عشرة (المعتمد 30 مارس 2026)${p.fpage ? `، ص ${p.fpage}` : ""}.</p>
  </article>
  <div class="pnav">${i > 0 ? `<a class="btn" href="#/program/${sib[i - 1].code}">→ ${sib[i - 1].code}</a>` : "<span></span>"}${i < sib.length - 1 ? `<a class="btn" href="#/program/${sib[i + 1].code}">${sib[i + 1].code} ←</a>` : ""}</div>`;
  $("#cp").onclick = () => copy(progText(p));
  $("#pr").onclick = () => print();
};

/* الجهات */
V.entities = () => {
  main.innerHTML = sec("الجهات في الخطة", `${ENT.length} جهة بين مسؤولة عن التنفيذ ومساندة`) +
  `<div class="card filters"><input id="eq" type="search" placeholder="ابحث عن جهة…"><span class="seg" role="group"><button type="button" data-v="lead" aria-pressed="true">الأكثر قيادة</button><button type="button" data-v="all" aria-pressed="false">إجمالي المشاركة</button><button type="button" data-v="az" aria-pressed="false">أبجدياً</button></span><span class="count" id="en"></span></div>
  <div class="card list" id="el"></div><p class="src">العدّ من حقلي «الجهة المسؤولة عن التنفيذ» و«الجهات المساندة» في مجلد البرامج.</p>`;
  let mode = "lead";
  const run = () => {
    const ws = toks($("#eq").value);
    const L = ENT.filter(e => !ws.length || ws.every(w => norm(e.name).includes(w))).sort((a, b) => mode === "az" ? a.name.localeCompare(b.name, "ar") : mode === "lead" ? (b.lead.length - a.lead.length || b.sup.length - a.sup.length) : (b.lead.length + b.sup.length - a.lead.length - a.sup.length));
    $("#en").textContent = L.length + " جهة";
    $("#el").innerHTML = L.map(e => `<a class="erow" href="#/entity/${encodeURIComponent(e.name)}"><span class="nm">${esc(e.name)}</span><span class="c">${e.lead.length ? `<span class="cnt">تقود ${e.lead.length}</span>` : ""}${e.sup.length ? `<span class="cnt s">تساند ${e.sup.length}</span>` : ""}</span></a>`).join("");
  };
  $("#eq").oninput = run;
  $$(".seg button").forEach(b => b.onclick = () => { mode = b.dataset.v; $$(".seg button").forEach(x => x.setAttribute("aria-pressed", x === b)); run(); });
  run();
};
V.entity = name => {
  const e = ENT.find(x => x.name === name); if (!e) return V.notfound();
  const byP = L => { const g = {}; L.forEach(p => (g[p.p] ||= []).push(p)); return Object.keys(g).sort((a, b) => a - b).map(k => `<div class="grp muted" style="padding:8px 14px 0;font-size:12px">أولوية ${esc(PR[k].name)}</div>${g[k].map(progRow).join("")}`).join(""); };
  main.innerHTML = `<div class="crumbs"><a href="#/entities">الجهات</a></div>
  <section class="phead"><div class="ax">جهة</div><h1>${esc(e.name)}</h1>
  <div class="kpis"><div><b>${e.lead.length}</b><span>برنامجاً تقوده</span></div><div><b>${e.sup.length}</b><span>برنامجاً تسانده</span></div><div><b>${new Set([...e.lead, ...e.sup].map(p => p.p)).size}</b><span>أولوية</span></div></div>
  <div class="actions"><button class="btn" id="cp">نسخ قائمة برامج الجهة</button></div></section>
  ${e.lead.length ? sec("البرامج التي تقودها") + `<div class="card list">${byP(e.lead)}</div>` : ""}
  ${e.sup.length ? sec("البرامج التي تساندها") + `<div class="card list">${byP(e.sup)}</div>` : ""}`;
  $("#cp").onclick = () => copy([`${e.name} في خطة التنمية الخمسية الحادية عشرة`, `تقود ${e.lead.length} برنامجاً:`, ...e.lead.map(p => `(${p.code}) ${p.name}`), "", `تساند ${e.sup.length} برنامجاً:`, ...e.sup.map(p => `(${p.code}) ${p.name} — بقيادة ${p.leads.join("، ")}`), "", "المصدر: مجلد البرامج الاستراتيجية"].join("\n"));
};

/* الأرقام والجداول */
const BARS = { t13: [0, 6], t8: [0, 1], t14: [0, 2], t2: [0, 1] };
V.numbers = tid => {
  const topics = [...new Set(D.numbers.map(n => n.topic))];
  main.innerHTML = sec("أرقام الخطة", "أهم الأرقام مع صفحة المصدر لكل رقم") +
  topics.map(t => `<h3 class="topic">${esc(t)}</h3><div class="nums">${D.numbers.map((n, i) => n.topic !== t ? "" : `<div class="card num" id="n${i}"><b>${esc(n.v)}</b><div class="l">${esc(n.label)}</div>${n.ctx ? `<div class="c">${esc(n.ctx)}</div>` : ""}${n.page ? `<a class="pgl" href="#/page/${n.page}">ص ${n.page}</a>` : `<span class="pgl">مجلد البرامج</span>`}</div>`).join("")}</div>`).join("") +
  `<div id="tables">${sec("الجداول", "منقولة من الوثيقة ومطابقة لأرقامها")}</div>
  <div class="tsel">${D.tables.map(t => `<button type="button" data-t="${t.id}" aria-pressed="false">${esc(t.title.split("(")[0].split("—")[0].trim())}</button>`).join("")}</div>
  <div class="card pad" id="tv"></div>`;
  const show = id => {
    const t = D.tables.find(x => x.id === id) || D.tables[0];
    $$(".tsel button").forEach(b => b.setAttribute("aria-pressed", b.dataset.t === t.id));
    const isNum = c => /^[-(]?[\d.,]+%?\)?\*?$/.test(c.trim());
    let bars = "";
    if (BARS[t.id]) { const [li, vi] = BARS[t.id]; const rows = t.rows.filter(r => !/المجموع|الإجمالي/.test(r[0]));
      const max = Math.max(...rows.map(r => parseFloat(String(r[vi]).replace(/[,%]/g, "")) || 0));
      bars = `<div class="bars">${rows.map(r => { const v = parseFloat(String(r[vi]).replace(/[,%]/g, "")) || 0; return `<div class="brow"><span>${esc(r[li])}</span><span><span class="b" style="display:block;width:${v / max * 100}%"></span></span><span class="v">${esc(r[vi])}</span></div>`; }).join("")}</div>`; }
    $("#tv").innerHTML = `<h3 style="font-size:16px;margin-bottom:8px">${esc(t.title)}</h3>${bars}<div class="tw"><table><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${t.rows.map(r => `<tr class="${/المجموع|الإجمالي|^جملة|إجمالي/.test(r[0]) ? "tot" : ""}">${r.map(c => `<td class="${isNum(c) ? "n" : ""}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="src">${esc(t.note)} — ${pageLink(t.page, "الوثيقة الرئيسية ص " + t.page)}</p>
      <div class="actions"><button class="btn" id="tc">نسخ الجدول (يُلصق في Excel)</button></div>`;
    $("#tc").onclick = () => copy([t.title, t.cols.join("\t"), ...t.rows.map(r => r.join("\t")), "المصدر: الوثيقة الرئيسية لخطة التنمية الخمسية الحادية عشرة ص " + t.page].join("\n"));
  };
  $$(".tsel button").forEach(b => b.onclick = () => { show(b.dataset.t); history.replaceState(null, "", "#/numbers/" + b.dataset.t); });
  show(tid || "t7");
  if (tid) $("#tables").scrollIntoView();
  const m = location.hash.match(/#n(\d+)$/); if (m) { const el = $("#n" + m[1]); el?.scrollIntoView({ block: "center" }); el && (el.style.outline = "2px solid var(--sand)"); }
};

/* الوثيقة */
const SECS = () => D.chapters.flatMap(c => c.sections.map(s => ({ ...s, ch: c })));
function secForPage(p) { return SECS().filter(s => s.page <= p).sort((a, b) => b.page - a.page)[0] || SECS()[0]; }
V.doc = (sid, page) => {
  const all = SECS();
  const s = page ? secForPage(page) : (all.find(x => x.id === sid) || all[0]);
  const i = all.indexOf(all.find(x => x.id === s.id));
  const pages = []; for (let p = s.page; p <= s.end; p++) pages.push(p);
  const mode = localStorage.getItem("p11-view") || "img";
  main.innerHTML = `<div class="doc">
  <nav class="card toc" aria-label="فهرس الوثيقة">${D.chapters.map(c => `<details ${c.id === s.ch.id ? "open" : ""}><summary>الفصل ${c.id}: ${esc(c.name)}</summary>${c.sections.map(x => `<a href="#/doc/${x.id}" ${x.id === s.id ? 'aria-current="true"' : ""}>${esc(x.name)} <span class="muted">ص ${x.page}</span></a>`).join("")}</details>`).join("")}
    <form id="jump" style="display:flex;gap:6px;padding:10px"><input type="number" min="1" max="124" placeholder="انتقل لصفحة" style="flex:1;height:34px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);padding:0 8px" aria-label="رقم الصفحة"><button class="btn" type="submit">اذهب</button></form></nav>
  <section class="card reader"><div class="crumbs">الفصل ${s.ch.id}: ${esc(s.ch.name)}</div><h1>${esc(s.name)}</h1>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="muted" style="font-size:13px">الصفحات ${s.page}${s.end > s.page ? "–" + s.end : ""}</span>
    <span class="seg view-toggle" role="group"><button type="button" data-m="img" aria-pressed="${mode === "img"}">الصفحة الأصلية</button><button type="button" data-m="txt" aria-pressed="${mode === "txt"}">النص</button></span></div>
    <div id="pgs">${pages.map(p => `<div class="pagebox" id="pg${p}"><div class="ph"><span>صفحة ${p}</span><button class="btn" data-copy="${p}" type="button" style="height:28px">نسخ نص الصفحة</button></div>
      ${mode === "img" ? `<img loading="lazy" decoding="async" src="pages/${p}.webp" alt="صفحة ${p} من الوثيقة الرئيسية">` : `<div class="ptext">${esc(D.pages[p - 1])}</div>`}</div>`).join("")}</div>
    <p class="src">النص مستخرج آلياً للبحث وقد تختلف مواضع الأرقام فيه؛ الصورة هي المرجع.</p>
    <div class="pnav">${i > 0 ? `<a class="btn" href="#/doc/${all[i - 1].id}">→ ${esc(all[i - 1].name)}</a>` : "<span></span>"}${i < all.length - 1 ? `<a class="btn" href="#/doc/${all[i + 1].id}">${esc(all[i + 1].name)} ←</a>` : ""}</div>
  </section></div>`;
  $$(".view-toggle button").forEach(b => b.onclick = () => { localStorage.setItem("p11-view", b.dataset.m); V.doc(s.id, page); });
  $$("[data-copy]").forEach(b => b.onclick = () => copy(D.pages[b.dataset.copy - 1] + `\n— الوثيقة الرئيسية لخطة التنمية الخمسية الحادية عشرة، ص ${b.dataset.copy}`));
  $("#jump").onsubmit = e => { e.preventDefault(); const v = +$("input", e.target).value; if (v >= 1 && v <= 124) location.hash = "#/page/" + v; };
  if (page) setTimeout(() => $("#pg" + page)?.scrollIntoView({ block: "start" }), 30);
};

/* ── التوافق مع الرؤية ── */
let AL = null, IND = null;
async function loadAlign() {
  if (!AL) AL = await (await fetch("data/alignment.json", { cache: "no-cache" })).json();
  if (!IND) {
    try {
      const d = await (await fetch(AL.indicatorsUrl + "data/dataset.json", { cache: "no-cache" })).json();
      const last = {}; d.readings.forEach(r => { if (r[2] != null && (!last[r[0]] || r[1] > last[r[0]][0])) last[r[0]] = [r[1], r[2]]; });
      IND = { live: true, date: d.meta.built, map: Object.fromEntries(d.indicators.filter(i => i.set === "محدث" && i.active === "نعم").map(i => [i.code, { name: i.name, priority: i.priority, unit: i.unit, dir: i.dir, t30: i.t30, base: i.base, last: last[i.code], owner: i.owner }])) };
    } catch { IND = { live: false, date: AL.snapshot.date, map: AL.snapshot.indicators }; }
  }
}
const indLink = c => `${AL.indicatorsUrl}#focus-i-${c}`;
const prOf = name => D.priorities.find(p => p.name === (AL.priorityAlias[name] || name));
function verdict(c, i) {
  if (c.kind === "text") return ["ok", "متسق"];
  if (i.t30 == null) return ["na", "لا مستهدف معتمد"];
  const v = c.basis === "avg" ? c.planavg : c.plan2030, t = +i.t30;
  const lower = /الانخفاض/.test(i.dir || "") || c.code === "U-30" || c.code === "U-29";
  const ok = lower ? v <= t : v >= t * 0.995, near = lower ? v <= t * 1.05 : v >= t * 0.95;
  if (c.flag) return ["chk", ok ? "يبدو متسقاً، ويحتاج تأكيد التعريف" : "يحتاج تأكيد التعريف"];
  return ok ? ["ok", "متسق"] : near ? ["near", "قريب"] : ["gap", "فجوة"];
}
const fx = (v, u) => v == null ? "—" : (Math.round(v * 10) / 10).toLocaleString("en") + (u === "%" ? "%" : "");
V.align = async lens => {
  main.innerHTML = `<div class="loading">جارٍ قراءة بيانات المؤشرات…</div>`;
  await loadAlign();
  lens = lens || "coverage";
  const tabs = [["coverage", "تغطية أهداف الرؤية"], ["targets", "ميزان المستهدفات"], ["measure", "فجوات القياس"]];
  const head = `<section class="hero" style="grid-template-columns:1fr;padding-bottom:0"><div>
    <h1 style="font-size:clamp(26px,3.6vw,40px)">هل تحقق الخطة متطلبات الرؤية؟</h1>
    <p class="lede">ثلاث قراءات تربط الخطة الخمسية الحادية عشرة بأهداف رؤية عُمان 2040 ومؤشراتها. الأرقام من الوثيقتين ومن بيانات <a href="${AL.indicatorsUrl}" style="color:var(--gold)">تطبيق المؤشرات</a>${IND.live ? " مباشرة" : ` (لقطة محفوظة بتاريخ ${esc(IND.date || "")})`}. القراءات وصفية للنقاش؛ التقييم الرسمي لفريق الرؤية.</p></div></section>
    <div class="tsel" style="margin-top:18px" role="tablist">${tabs.map(([k, l]) => `<a class="chip" role="tab" href="#/align/${k}" aria-selected="${k === lens}" style="${k === lens ? "background:var(--hl);color:var(--panel)" : ""};font-size:14px;padding:4px 14px">${l}</a>`).join("")}</div>`;
  let body = "";
  if (lens === "coverage") {
    const n = g => VG[g].programs.length, w1 = g => VG[g].programs.some(c => PG[c].wp === 1);
    const thin = D.vgoals.filter(g => g.programs.length <= 2), late = D.vgoals.filter(g => !w1(g.id));
    body = `${sec("تغطية أهداف الرؤية الـ75 ببرامج الخطة", "كل مربع هدف؛ الرقم عدد البرامج التي تخدمه")}
    <div class="legend" style="margin:0 0 12px"><span><i class="cv cv1"></i>برنامج أو برنامجان</span><span><i class="cv cv2"></i>3 إلى 5</span><span><i class="cv cv3"></i>6 فأكثر</span><span><i class="cv late"></i>لا يبدأ أي من برامجه قبل 2028</span></div>
    <div class="cov">${D.priorities.map(p => `<div class="covr ax${p.axis}"><a class="covn" href="#/priority/${p.id}">${esc(p.short)}</a><div class="covc">${p.goals.map(g => `<a href="#/goal/${g}" class="cg ${n(g) <= 2 ? "cv1" : n(g) <= 5 ? "cv2" : "cv3"} ${w1(g) ? "" : "late"}" title="${esc(VG[g].text)}"><b>${n(g)}</b><span>هدف ${g.split(".")[1]}</span></a>`).join("")}</div></div>`).join("")}</div>
    <div class="two" style="margin-top:20px">
      <div class="blk"><h3>كل الأهداف مغطاة</h3><p>لكل هدف من الأهداف الـ75 برنامج واحد على الأقل في الخطة، لكن التوزيع متفاوت: من برنامج واحد إلى ${Math.max(...D.vgoals.map(g => g.programs.length))} برنامجاً للهدف.</p></div>
      <div class="blk"><h3>${thin.length} هدفاً بتغطية رقيقة</h3><p>يخدم كلاً منها برنامج أو برنامجان فقط؛ أي تعثر في برنامج واحد يترك الهدف بلا محرّك.</p></div>
      <div class="blk"><h3>${late.length} أهداف تتأخر بدايتها</h3><p>كل برامجها تبدأ في برنامج العمل الثاني (2028–2029)، فلا شيء يتحرك نحوها في أول سنتين.</p></div>
    </div>
    ${sec("الأهداف ذات التغطية الرقيقة")}<div class="card list">${thin.sort((a, b) => a.programs.length - b.programs.length).map(g => `<a class="goal ax${PR[g.p].axis}" href="#/goal/${g.id}"><span class="gn">${cd(g.id, ".")}</span><span class="gt">${esc(g.text)} <span class="muted" style="font-size:12.5px">أولوية ${esc(PR[g.p].short)}</span></span><span class="gc">${g.programs.length === 1 ? "برنامج واحد" : "برنامجان"}${w1(g.id) ? "" : "، تبدأ 2028"}</span></a>`).join("")}</div>
    <p class="src">الربط بين البرامج والأهداف من حقل «أهداف رؤية عُمان 2040 المرتبطة بالبرنامج» في مجلد البرامج الاستراتيجية.</p>`;
  } else if (lens === "targets") {
    const rows = AL.comparisons.map(c => ({ c, i: IND.map[c.code] })).filter(x => x.i);
    body = `${sec("ميزان المستهدفات: الخطة مقابل مستهدفات الرؤية 2030", "للمؤشرات التي يقابلها رقم في الإطار الاقتصادي أو المالي للخطة")}
    <div class="tw" style="max-height:none"><table class="bal"><thead><tr><th>المؤشر</th><th>آخر قراءة فعلية</th><th>ما تتوقعه الخطة</th><th>مستهدف الرؤية 2030</th><th>القراءة</th></tr></thead><tbody>
    ${rows.map(({ c, i }) => { const [cls, lab] = verdict(c, i); return `<tr><td><a href="${indLink(c.code)}" style="text-decoration:none;font-weight:500">${esc(i.name)}</a><div class="muted" style="font-size:12px">${esc(c.how)}${c.kind === "derived" ? " <b style='color:var(--gold)'>محسوب من جداول الخطة</b>" : ""} — ${c.pages.map(p => pageLink(p)).join("، ")}</div>${c.flag ? `<div style="font-size:12px;color:var(--mid)">${esc(c.flag)}</div>` : ""}${c.note ? `<div class="muted" style="font-size:12px">${esc(c.note)}</div>` : ""}</td>
      <td class="n">${i.last ? `${fx(i.last[1], i.unit)} <span class="muted">(${i.last[0]})</span>` : "—"}</td>
      <td class="n"><b>${fx(c.basis === "avg" ? c.planavg : c.plan2030, i.unit)}</b> <span class="muted">${c.basis === "avg" ? "متوسط 2026–2030" : "في 2030"}</span></td>
      <td class="n"><b>${fx(+i.t30, i.unit)}</b></td><td><span class="vd ${cls}">${lab}</span></td></tr>`; }).join("")}
    </tbody></table></div>
    <div class="two" style="margin-top:16px">
      <div class="blk"><h3>كيف تُقرأ</h3><p>«فجوة»: ما تتوقعه الخطة أقل من مستهدف الرؤية لعام 2030. «قريب»: الفرق في حدود 5%. «متسق»: يبلغ المستهدف أو يتجاوزه (أو يبقى دون السقف للمؤشرات التي الانخفاض فيها أفضل).</p></div>
      <div class="blk"><h3>مؤشرات بلا مقابل رقمي في الخطة</h3><p>${Object.entries(IND.map).filter(([k]) => !AL.comparisons.some(c => c.code === k) && !/^U-02-/.test(k)).length} مؤشراً من مؤشرات الرؤية لا تذكر الخطة لها رقماً مستهدفاً، فتُتابع عبر البرامج المرتبطة بها في «فجوات القياس».</p></div>
    </div>`;
  } else {
    const byP = {}; Object.entries(IND.map).forEach(([k, i]) => { if (/^U-02-/.test(k)) return; const p = prOf(i.priority); if (p) (byP[p.id] ||= []).push([k, i]); });
    const rows = D.priorities.map(p => ({ p, n: p.programs.length, inds: byP[p.id] || [] })).map(x => ({ ...x, r: x.n / Math.max(1, x.inds.length), usable: x.inds.filter(([, i]) => i.t30 != null && i.last).length })).sort((a, b) => b.r - a.r);
    const linked = c => AL.links.items.filter(l => l.code === c && l.status === "معتمد");
    body = `${sec("فجوات القياس: برامج كثيرة ومؤشرات قليلة", "عدد برامج الأولوية مقابل مؤشرات الرؤية المحدثة التي تقيسها")}
    <div class="card list">${rows.map(x => `<details class="mrow ax${x.p.axis}"><summary><span class="mn"><a href="#/priority/${x.p.id}">${esc(x.p.name)}</a></span>
      <span class="mbar"><i style="width:${Math.min(100, x.n / 29 * 100)}%"></i></span>
      <span class="mk"><b>${x.n}</b> برنامجاً</span><span class="mk"><b>${x.inds.length}</b> مؤشرات${x.usable < x.inds.length ? `، ${x.usable} بمستهدف وقراءة` : ""}</span>
      <span class="vd ${x.r >= 10 || x.usable === 0 ? "gap" : x.r >= 5 ? "near" : "ok"}">${x.r >= 10 || x.usable === 0 ? "قياس ضعيف" : x.r >= 5 ? "قياس محدود" : "قياس كافٍ"}</span></summary>
      <div class="mdet">${x.inds.map(([k, i]) => `<div class="mi"><a href="${indLink(k)}">${esc(i.name)}</a><span class="muted">${i.t30 == null ? "بلا مستهدف معتمد" : "مستهدف 2030: " + fx(+i.t30, i.unit)}${i.last ? "، آخر قراءة " + fx(i.last[1], i.unit) + " (" + i.last[0] + ")" : "، بلا قراءات"}</span><span class="muted">${linked(k).length ? linked(k).map(l => (l.programs || []).join("، ")).join("؛ ") : "لم يُعتمد ربطه ببرامج بعد"}</span></div>`).join("") || `<div class="muted">لا مؤشر محدث لهذه الأولوية.</div>`}</div></details>`).join("")}</div>
    <div class="two" style="margin-top:16px">
      <div class="blk"><h3>لماذا يهم</h3><p>حين تكثر البرامج ويقل القياس، تُنفَّذ برامج دون أداة تقيس أثرها على أهداف الرؤية. هذه الأولويات أولى بربط مؤشراتها ببرامجها أولاً.</p></div>
      <div class="blk"><h3>الربط بين المؤشر والبرنامج</h3><p>يُعتمد يدوياً من فريق الرؤية: لكل مؤشر البرامج التي يُتوقع أن تحرّكه، بنوع الربط (مباشر أو جزئي) والمبرر. يظهر هنا ما يُعتمد فقط.</p></div>
    </div>`;
  }
  main.innerHTML = head + body;
};

V.notfound = () => { main.innerHTML = `<div class="card pad">لم يُعثر على الصفحة المطلوبة. <a href="#/">العودة للرئيسية</a></div>`; };

/* ── التوجيه ── */
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#/, "")) || "/";
  const [path, qs] = h.split("?"); const parts = path.split("/").filter(Boolean);
  const params = Object.fromEntries(new URLSearchParams(qs || ""));
  const tab = { align: "align", "": "home", about: "about", priorities: "priorities", priority: "priorities", goal: "priorities", goals: "priorities", "plan-goal": "about", programs: "programs", program: "programs", entities: "entities", entity: "entities", numbers: "numbers", doc: "doc", page: "doc" }[parts[0] || ""] || "home";
  $$(".tabs a, #more a[data-tab]").forEach(a => a.toggleAttribute("aria-current", a.dataset.tab === tab) && a.setAttribute("aria-current", "page"));
  $("#morebtn").classList.toggle("cur", !!$(`#more a[data-tab="${tab}"]`)); closeMore();
  window.onresize = null; backBtn(parts);
  $("#sr").hidden = true;
  const keepScroll = /#n\d+$|#pol$/.test(location.hash);
  switch (parts[0]) {
    case undefined: V.home(params); break;
    case "about": V.about(); break;
    case "priorities": V.priorities(); break;
    case "priority": V.priority(+parts[1].split("#")[0]); break;
    case "goal": V.goal(parts[1]); break;
    case "goals": V.goals(); break;
    case "plan-goal": V.planGoal(parts[1]); break;
    case "align": V.align(parts[1]); break;
    case "programs": V.programs(params); break;
    case "program": V.program(parts[1]); break;
    case "entities": V.entities(); break;
    case "entity": V.entity(parts.slice(1).join("/")); break;
    case "numbers": V.numbers(parts[1] && parts[1].split("#")[0]); break;
    case "doc": V.doc(parts[1]); break;
    case "page": V.doc(null, Math.min(124, Math.max(1, +parts[1] || 1))); break;
    default: V.notfound();
  }
  if (!keepScroll && parts[0] !== "page" && !(parts[0] === "numbers" && parts[1])) window.scrollTo(0, 0);
  if (route.ran) main.focus({ preventScroll: true }); route.ran = true;
  document.title = ((($("main h1") || {}).firstChild || {}).textContent || "الخطة الخمسية الحادية عشرة").trim() + " — دليل الخطة 11";
}

/* ── التشغيل ── */
/* الرجوع والمشاركة */
function parentOf(parts) {
  const k = parts[0], id = parts[1];
  if (k === "program" && PG[id]) return `#/priority/${PG[id].p}`;
  if (k === "goal" && VG[id]) return `#/priority/${VG[id].p}`;
  if (k === "priority") return `#/?p=${+id}&m=goals`;
  if (k === "entity") return "#/entities";
  if (k === "plan-goal") return "#/about";
  if (k === "page" || (k === "doc" && id)) return "#/doc";
  return null;
}
function backBtn(parts) {
  const b = $("#back"), p = parentOf(parts);
  b.hidden = !p; b.dataset.to = p || "";
}
async function share() {
  const url = location.href, title = document.title;
  if (navigator.share) { try { await navigator.share({ title, url }); } catch {} return; }
  copy(url); toast("نُسخ رابط الصفحة");
}
function closeMore(refocus) { const m = $("#more"); if (m && !m.hidden) { m.hidden = true; $("#morebtn").setAttribute("aria-expanded", "false"); if (refocus) $("#morebtn").focus(); } }
function theme() {
  document.documentElement.dataset.theme = localStorage.getItem("p11-theme") || "light";
  $("#morebtn").onclick = () => { const m = $("#more"); if (!m.hidden) return closeMore(true); m.hidden = false; $("#morebtn").setAttribute("aria-expanded", "true"); $("a,button", m).focus(); };
  $("#more").addEventListener("click", e => { if (e.target === $("#more")) closeMore(true); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeMore(true); });
  $("#back").onclick = () => { location.hash = $("#back").dataset.to || "#/"; };
  $("#share").onclick = share;
  $$("#theme, #theme2").forEach(b => b.onclick = () => { const cur = document.documentElement.dataset.theme; const n = cur === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = n; localStorage.setItem("p11-theme", n); });
}
async function init() {
  theme();
  const r = await fetch("data/plan.json", { cache: "no-cache" }); D = await r.json();
  D.axes.forEach(a => AXN[a.id] = a); D.priorities.forEach(p => PR[p.id] = p); D.programs.forEach(p => PG[p.code] = p); D.vgoals.forEach(g => VG[g.id] = g);
  const em = {};
  D.programs.forEach(p => { p.leads.forEach(l => (em[l] ||= { name: l, lead: [], sup: [] }).lead.push(p)); p.support.forEach(s => (em[s] ||= { name: s, lead: [], sup: [] }).sup.push(p)); });
  ENT = Object.values(em);
  buildIndex();
  const q = $("#q"); let tmr;
  const ph = () => q.placeholder = innerWidth < 760 ? "ابحث في الخطة…" : "ابحث في الخطة: برنامج، جهة، رقم، سياسة… (اضغط /)"; ph(); addEventListener("resize", ph);
  q.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(() => renderSR(q.value), 60); });
  q.addEventListener("keydown", srKey);
  q.addEventListener("focus", () => q.value && renderSR(q.value));
  document.addEventListener("click", e => { if (!e.target.closest(".search")) $("#sr").hidden = true; else if (e.target.closest("#sr a")) { $("#sr").hidden = true; } });
  document.addEventListener("keydown", e => { if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); q.select(); } });
  window.addEventListener("hashchange", route);
  route();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
init().catch(err => { main.innerHTML = `<div class="card pad">تعذّر تحميل بيانات الخطة. أعد المحاولة. <small class="muted">${esc(err.message)}</small></div>`; });
})();
