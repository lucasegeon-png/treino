"use strict";
/* ================= utilidades ================= */
const $ = s => document.querySelector(s);
const I = (n, cls="") => `<svg class="i ${cls}" viewBox="0 0 24 24">${ICONS[n]||""}</svg>`;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num = v => { const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; };
const fmtT = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return (h ? h+":"+String(m).padStart(2,"0") : String(m).padStart(2,"0")) + ":" + String(x).padStart(2,"0"); };
const fmtN = (n, d=1) => (Math.round(n*10**d)/10**d).toLocaleString("pt-BR");
const fmtD = ts => new Date(ts).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"});
const fmtDL = ts => new Date(ts).toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"short"});
const haptic = (p=10) => { try { navigator.vibrate && navigator.vibrate(p); } catch(e){} };
const RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const WD = ["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];
const weekStart = (off=0) => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-(d.getDay()+6)%7+off*7); return d.getTime(); };
const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate()+n); return d.getTime(); };
const dayKey = t => { const d = new Date(t); d.setHours(0,0,0,0); return d.getTime(); };

/* ================= armazenamento (no aparelho) ================= */
const KEY = "treino.v1";
let DB = { sessions: [], active: null };
try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && Array.isArray(v.sessions)) DB = v; } catch(e){}
DB.links = DB.links || {}; DB.custom = DB.custom || {}; DB.tips = DB.tips || {};
if (!Array.isArray(DB.plan) || !DB.plan.length){ DB.plan = defaultPlan(); DB.planRev = PLAN_REV; }
let saveT = null;
function save(now){
  clearTimeout(saveT);
  const w = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){ toast("Não foi possível salvar"); } };
  if (now) w(); else saveT = setTimeout(w, 250);
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch(e){}
window.addEventListener("pagehide", () => save(true));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(true); });

/* ================= tema (claro / escuro / automático) ================= */
const THEME_KEY = "treino.theme", mqDark = matchMedia("(prefers-color-scheme: dark)");
function themePref(){ try { return localStorage.getItem(THEME_KEY) || "auto"; } catch(e){ return "auto"; } }
function applyTheme(){
  const p = themePref(), dark = p === "dark" || (p === "auto" && mqDark.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = dark ? "#121713" : "#f5f4ef";
}
function setTheme(p){ try { localStorage.setItem(THEME_KEY, p); } catch(e){} applyTheme(); }
applyTheme(); try { mqDark.addEventListener("change", applyTheme); } catch(e){}

/* ================= exercícios: base + catálogo de GIFs + personalizados ================= */
const GIF_BASE = "https://www.gifdotreino.com/";
const gifUrl = p => { const [f, ...n] = p.split("/"); return GIF_BASE + "Exercicios/" + encodeURIComponent(f) + "/" + encodeURIComponent(n.join("/")) + ".gif"; };
const thumbUrl = p => GIF_BASE + "thumbnails/" + encodeURIComponent(p.split("/").slice(1).join("/")) + ".png";
const FOLDER_GRP = {"Peitoral":"Peito","Costas":"Costas","Trapézio":"Costas","Ombros":"Ombros","Bíceps":"Braços","Tríceps":"Braços","Antebraços":"Braços","Pernas":"Pernas","Glúteos":"Pernas","Panturrilhas":"Pernas","Eretor Lombar":"Core","Mobilidade":"Mobilidade","Cardio":"Cardio"};
const BASE_GRP = {incDb:"Peito",machBench:"Peito",incMach:"Peito",latPull:"Costas",chestRow:"Costas",dbRow:"Costas",cableRow:"Costas",neutralPull:"Costas",facePull:"Ombros",machShoulder:"Ombros",latRaise:"Ombros",cableLat:"Ombros",rope:"Braços",dbCurl:"Braços",hammer:"Braços",legPress:"Pernas",split:"Pernas",legExt:"Pernas",adductor:"Pernas",seatedCurl:"Pernas",lyingCurl:"Pernas",hipThrust:"Pernas",abductor:"Pernas",seatedCalf:"Pernas",lpCalf:"Pernas",backExt:"Core",curlup:"Core",sideplank:"Core",birddog:"Core",suitcase:"Core",pallof:"Core",deadbug:"Core",breath90:"Core",heelslide:"Core",bearhold:"Core",bridgemarch:"Core",hollowmod:"Core",cardio:"Cardio"};
const typeForFolder = f => f==="Cardio" ? "k" : f==="Mobilidade" ? "r" : "w";
const exCache = {};
function getEx(k){
  if (EX[k]) return EX[k];
  if (DB.custom[k]) return DB.custom[k];
  if (exCache[k]) return exCache[k];
  if (k.startsWith("g:")){
    const p = k.slice(2), folder = p.split("/")[0], name = p.split("/").slice(1).join("/");
    return exCache[k] = {n:name, gif:p, t:typeForFolder(folder), m:[folder], yt:name+" execução", cue:"", folder};
  }
  return {n:k, t:"w", m:[], yt:k, cue:""};
}
const grpOf = k => BASE_GRP[k] || FOLDER_GRP[(getEx(k).m||[])[0]] || "Outros";
let LIB = null;
function library(){
  if (LIB) return LIB;
  const used = new Set(Object.values(EX).map(x => x.gif).filter(Boolean));
  LIB = [];
  Object.keys(EX).forEach(k => LIB.push({k, n:EX[k].n, folder:EX[k].gif ? EX[k].gif.split("/")[0] : (BASE_GRP[k]==="Core"?"Core":"Mobilidade"), mine:true}));
  GIF_CATALOG.forEach(([fi, name]) => { const p = GIF_FOLDERS[fi]+"/"+name; if (!used.has(p)) LIB.push({k:"g:"+p, n:name, folder:GIF_FOLDERS[fi]}); });
  Object.keys(DB.custom).forEach(k => LIB.push({k, n:DB.custom[k].n, folder:"Meus", mine:true}));
  LIB.forEach(x => x.s = norm(x.n + " " + x.folder));
  LIB.sort((a,b) => a.n.localeCompare(b.n, "pt-BR"));
  return LIB;
}

/* mídia: GIF (gifdotreino) > ilustração local (Workout Guide) > animação própria */
function localAnim(X, big){
  if (X.svg) return `<div class="anim${big?" big":""}">${CUSTOM_SVG[X.svg]}</div>`;
  if (X.img) return `<div class="anim${big?" big":""}" data-frames>${[1,2,3].map((f,i)=>`<img class="${i===0?"on":""}" src="ex/${X.img}-${f}.webp" alt="" loading="lazy" decoding="async">`).join("")}</div>`;
  return `<div class="anim${big?" big":""}" style="display:flex;align-items:center;justify-content:center;color:var(--mut)">${I("dumbbell")}</div>`;
}
/* link salvo pelo usuário (GIF, imagem ou YouTube) vira a miniatura do exercício */
function userMediaUrl(u){
  if (!u) return "";
  const g = String(u).match(/^https?:\/\/(?:www\.)?giphy\.com\/gifs\/(?:[\w-]*-)?([A-Za-z0-9]+)\/?(?:[?#].*)?$/);
  if (g) return `https://media.giphy.com/media/${g[1]}/giphy.gif`;
  return /\.(gif|webp|png|jpe?g)(\?|$)/i.test(u) || /giphy\.com\/media|media\.tenor\.com/i.test(u) ? u : "";
}
function userThumb(k){
  const u = DB.links && DB.links[k]; if (!u) return "";
  const id = ytId(u); if (id) return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  return userMediaUrl(u);
}
window.userFail = img => { const box = img.closest(".anim"); if (box) box.outerHTML = animHTML(box.dataset.k, false, true); };
function animHTML(k, big, noUser){
  const X = getEx(k);
  const ut = !big && !noUser && userThumb(k);
  if (ut) return `<div class="anim gif user" data-k="${esc(k)}"><img src="${esc(ut)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.parentNode.classList.add('ok')" onerror="userFail(this)"></div>`;
  if (X.gif){
    const src = big ? gifUrl(X.gif) : thumbUrl(X.gif);
    return `<div class="anim gif${big?" big":""}" data-k="${esc(k)}"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.parentNode.classList.add('ok')" onerror="mediaFail(this,${big?1:0})"></div>`;
  }
  return localAnim(X, big).replace('<div class="anim', `<div data-k="${esc(k)}" class="anim`);
}
window.mediaFail = (img, big) => {
  const box = img.closest(".anim"); if (!box) return;
  const k = box.dataset.k, X = getEx(k);
  if (!big && !img.dataset.tried){ img.dataset.tried = 1; img.src = gifUrl(X.gif); return; } // sem miniatura: tenta o GIF
  if (X.img || X.svg){ box.outerHTML = localAnim(X, big).replace('<div class="anim', `<div data-k="${esc(k)}" class="anim`); return; }
  box.classList.remove("gif"); box.innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--mut)">${I("dumbbell")}</div>`;
};
const SEQ = [0,1,2,1]; let tick = 0;
setInterval(() => { tick = (tick+1) % SEQ.length; document.querySelectorAll("[data-frames]").forEach(el => { const im = el.children; for (let i=0;i<im.length;i++) im[i].classList.toggle("on", i===SEQ[tick]); }); }, 850);

/* ================= histórico, trabalho e recordes ================= */
const e1rm = (kg, r) => kg * (1 + r/30);
function lastExFor(key, exclude){
  for (const s of DB.sessions){ if (s.start === exclude) continue; const e = s.ex.find(x => x.k === key && x.sets.some(st => st.done)); if (e) return e; }
  return null;
}
const lastSetsFor = (key, exclude) => { const e = lastExFor(key, exclude); return e ? e.sets.filter(s => s.done) : null; };
function setWork(t, st){
  const kg = num(st.kg)||0, r = num(st.reps)||0;
  if (t==="w") return kg>0 ? kg*r : r;
  if (t==="r") return r; if (t==="t") return num(st.sec)||0; if (t==="c") return kg*(num(st.m)||0); return num(st.min)||0;
}
function workOf(k, sets){ const t = getEx(k).t; return sets.filter(s => s.done && !s.w).reduce((a,s) => a + setWork(t, s), 0); }
const workUnit = (k, sets) => { const t = getEx(k).t; if (t==="w") return sets.some(s => s.done && (num(s.kg)||0) > 0) ? "kg" : "reps"; return {r:"reps",t:"s",c:"kg·m",k:"min"}[t]; };
function bestWork(k, exclude){ let b = 0; DB.sessions.forEach(s => { if (s.start === exclude) return; s.ex.forEach(e => { if (e.k === k) b = Math.max(b, workOf(k, e.sets)); }); }); return b; }
function bestFor(key, exclude){
  const t = getEx(key).t, b = {kg:0,e1:0,reps:0,sec:0,min:0,set:null,date:null};
  for (const s of DB.sessions){ if (s.start === exclude) continue;
    for (const e of s.ex){ if (e.k !== key) continue;
      for (const st of e.sets){ if (!st.done || st.w) continue;
        const kg = num(st.kg)||0, r = num(st.reps)||0;
        if (t==="w"||t==="c"){ if (kg > b.kg) b.kg = kg; const v = e1rm(kg, t==="w"?r:0); if (v > b.e1){ b.e1 = v; b.set = st; b.date = s.start; } }
        if (t==="r" && r > b.reps){ b.reps = r; b.date = s.start; b.set = st; }
        if (t==="t" && (num(st.sec)||0) > b.sec){ b.sec = num(st.sec); b.date = s.start; b.set = st; }
        if (t==="k" && (num(st.min)||0) > b.min){ b.min = num(st.min); b.date = s.start; b.set = st; }
      }}}
  return b;
}
function isPR(key, st, exclude, siblings){
  if (st.w) return false;
  const t = getEx(key).t, b = bestFor(key, exclude), kg = num(st.kg)||0, r = num(st.reps)||0;
  (siblings||[]).forEach(o => { if (o === st || !o.done || o.w) return; const ok = num(o.kg)||0, orr = num(o.reps)||0;
    if (t==="w"||t==="c"){ b.kg = Math.max(b.kg, ok); b.e1 = Math.max(b.e1, e1rm(ok, t==="w"?orr:0)); }
    if (t==="r") b.reps = Math.max(b.reps, orr); if (t==="t") b.sec = Math.max(b.sec, num(o.sec)||0); });
  if (t==="w") return b.e1 > 0 && kg > 0 && r > 0 && (kg > b.kg || e1rm(kg,r) > b.e1 + 0.01);
  if (t==="r") return b.reps > 0 && r > b.reps;
  if (t==="t") return b.sec > 0 && (num(st.sec)||0) > b.sec;
  if (t==="c") return b.kg > 0 && kg > b.kg;
  return false;
}
function streak(){
  const done = new Set(DB.sessions.map(s => dayKey(s.start))); let n = 0, t = dayKey(Date.now());
  if (!done.has(t)) t = addDays(t, -1);
  for (let i=0;i<120;i++){ const wd = new Date(t).getDay(); if (wd===0||wd===6){ t = addDays(t,-1); continue; } if (done.has(t)){ n++; t = addDays(t,-1); } else break; }
  return n;
}
const planDay = id => DB.plan.find(d => d.id === id);
const todayPlan = () => DB.plan.find(d => d.wd === new Date().getDay());

/* ================= navegação + botão voltar ================= */
let tab = "home", editDay = null, picker = null, libFolder = "Todos", libQ = "", libN = 60, histOff = 0, prSel = null;
let ignorePop = 0, exitArmed = false;
function initHistory(){
  try { history.replaceState({k:"root"}, ""); history.pushState({k:"trap"}, ""); } catch(e){}
}
function go(t, fromPop){
  if (!fromPop){
    const cur = history.state && history.state.k;
    try {
      if (t !== "home" && cur === "trap") history.pushState({k:"view"}, "");
      else if (t !== "home") history.replaceState({k:"view"}, "");
      else if (cur === "view"){ ignorePop++; history.back(); }
    } catch(e){}
  }
  if (t !== "lib") picker = null;
  tab = t;
  const swap = () => { window.scrollTo({top:0}); render(); };
  if (document.startViewTransition && !RM() && !fromPop){
    document.documentElement.classList.add("vt");
    try { const vt = document.startViewTransition(swap); vt.ready.catch(() => {}); vt.finished.catch(() => {}).finally(() => document.documentElement.classList.remove("vt")); }
    catch(e){ document.documentElement.classList.remove("vt"); swap(); }
  } else swap();
}
window.addEventListener("popstate", ev => {
  if (ignorePop > 0){ ignorePop--; return; }
  const st = ev.state && ev.state.k;
  if ($("#ov")){ closeSheet(false, true); if (st === "root") history.pushState({k:"trap"}, ""); return; }
  if (tab !== "home"){
    if (tab === "lib" && picker && picker.back){ const b = picker.back; picker = null; tab = b; render(); history.pushState({k:"view"}, ""); return; }
    tab = "home"; picker = null; render(); window.scrollTo({top:0});
    if (st === "root") history.pushState({k:"trap"}, "");
    return;
  }
  if (st === "root"){
    if (exitArmed){ history.back(); return; }
    exitArmed = true; toast("Toque em voltar de novo para sair"); setTimeout(() => exitArmed = false, 2200);
    history.pushState({k:"trap"}, "");
  }
});

function render(){
  if (tab === "workout" && !DB.active) tab = "home";
  if (tab === "edit" && !planDay(editDay)) tab = "home";
  document.body.classList.toggle("inwk", tab === "workout");
  document.body.classList.toggle("inedit", tab === "edit" || (tab === "lib" && !!picker));
  const html = tab==="workout" ? vWorkout() : tab==="lib" ? vLib() : tab==="perfil" ? vPerfil(false) : tab==="evolucao" ? vPerfil(true) : tab==="edit" ? vEdit() : vHome();
  $("#app").innerHTML = `<div class="screen">${html}</div>`;
  document.querySelectorAll(".tabs [data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  const fab = $(".tabs .fab"); if (fab){ fab.classList.toggle("live", !!DB.active); fab.querySelector("b").textContent = DB.active ? "EM CURSO" : "TREINAR"; }
  if (tab === "workout") tickRest();
  if (!keeping) countUp();
}
let keeping = false;
function countUp(){
  if (RM()) return;
  document.querySelectorAll("#app [data-count]").forEach(el => {
    const to = +el.dataset.count, dec = +(el.dataset.dec || 0); if (!isFinite(to) || !to) return;
    const t0 = performance.now(), D = 750;
    const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = fmtN(to * e, dec); if (k < 1) requestAnimationFrame(step); };
    el.textContent = fmtN(0, dec); requestAnimationFrame(step);
  });
}
function renderKeep(){ const y = window.scrollY; keeping = true; render(); keeping = false; const sc = $("#app .screen"); if (sc) sc.style.animation = "none"; window.scrollTo(0, y); }
function appbar(sub, right){
  return `<div class="appbar"><div class="logo">${I("dumbbell")}</div><div class="brand"><b>FitTrack</b><span>${esc(sub)}</span></div>${right ?? `<div class="streak">${I("flame")}${streak()} ${streak()===1?"dia":"dias"}</div>`}</div>`;
}

/* ================= INÍCIO / ROTINAS ================= */
function vHome(){
  const now = new Date(), wd = now.getDay(), h = now.getHours();
  const greet = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const ws = weekStart(), wk = DB.sessions.filter(s => s.start >= ws), pw = DB.sessions.filter(s => s.start >= weekStart(-1) && s.start < ws);
  const vol = wk.reduce((a,s) => a + (s.vol||0), 0), pvol = pw.reduce((a,s) => a + (s.vol||0), 0);
  const secs = wk.reduce((a,s) => a + ((s.end||s.start)-s.start)/1000, 0);
  const st = streak(), today = todayPlan();
  let x = appbar("Início / Treinos");
  x += `<div class="greet"><div><div class="eyebrow">Foco total</div><h1 class="title">${greet}${uname() ? `,<br>${esc(uname())}!` : "!"} 👋</h1></div>${st ? `<div class="pill-ter">${I("flame")}${st} ${st===1?"treino seguido":"treinos seguidos"}</div>` : ""}</div>`;
  let weekly = `<div class="stats3">
    <div class="stat"><div class="lbl">${I("calendar-days")}Treinos</div><b class="num"><span data-count="${wk.length}">${wk.length}</span><small>/${Math.max(DB.plan.filter(d => d.wd !== "").length, 1)}</small></b><div class="bar"><i style="width:${Math.min(100,wk.length/Math.max(DB.plan.filter(d => d.wd !== "").length,1)*100)}%"></i></div></div>
    <div class="stat"><div class="lbl">${I("weight")}Volume</div><b class="num"><span data-count="${vol/1000}" data-dec="1">${fmtN(vol/1000)}</span><small> t</small></b><div class="sub">${pvol ? `${vol>=pvol?"+":""}${fmtN((vol-pvol)/1000)} t vs sem. ant.` : "nesta semana"}</div></div>
    <div class="stat"><div class="lbl">${I("clock")}Tempo</div><b class="num">${Math.floor(secs/3600)}h${String(Math.round(secs%3600/60)).padStart(2,"0")}</b><div class="sub">${wk.length ? `média ${Math.round(secs/60/wk.length)} min` : "nesta semana"}</div></div></div>`;
  const doneDays = new Set(DB.sessions.map(s => dayKey(s.start))), tk = dayKey(Date.now());
  weekly += `<div class="week tap" data-go="evolucao">${WD.map((l,i) => { const t = addDays(ws,i), d = doneDays.has(t); return `<div class="wd${d?" done":""}${t===tk?" today":""}${i>4?" we":""}"><span>${l}</span><i>${d?I("check"):new Date(t).getDate()}</i></div>`; }).join("")}</div>`;
  if (DB.active){ const d = planDay(DB.active.day) || {nome:"Treino"}; x += `<div class="live tap" data-go="workout"><div class="pulse"></div><div class="grow"><b class="hd">Treino em andamento</b><div class="sub">${esc(DB.active.nome||d.nome)} · <span class="num" data-live>${fmtT((Date.now()-DB.active.start)/1000)}</span></div></div><span class="btn green sm">Continuar</span></div>`; }
  let hero = "", others = "";
  const order = [...DB.plan].sort((a,b) => (a===today?-1:b===today?1:0));
  order.forEach(d => {
    const last = DB.sessions.find(s => s.day === d.id);
    const main = d.items.filter(i => i.sec === "main"), nS = main.reduce((a,i) => a+i.sets, 0);
    const isT = d === today;
    const routineHTML = `<div class="card routine${isT?" today":""}">
      <div class="row" style="gap:6px">${isT?`<span class="chip lab pri">Treino de hoje</span>`:""}<span class="chip lab sec">${esc(d.tag||"Treino")}</span><span class="chip lab">${esc(d.dia||"")}</span><button class="icon-btn plain" style="margin-left:auto;width:32px;height:32px" data-edit="${d.id}" aria-label="Editar rotina">${I("ellipsis-vertical")}</button></div>
      <div class="nm">${esc(d.nome)}</div>
      <div class="meta">${I("rotate-ccw")}${last ? `Última execução: ${fmtD(last.start)} · ${Math.round(((last.end||last.start)-last.start)/60000)} min · ${fmtN((last.vol||0),0)} kg` : "Ainda não executado"}</div>
      <div class="chips">${main.map(i => `<span class="chip">${esc(getEx(i.k).n)}</span>`).join("")}</div>
      <div class="foot"><span class="sub">${main.length} exercícios · ~${nS} séries</span><button class="btn ${isT?"":"ghost"} sm up" data-start="${d.id}">${I("play")} ${isT?"Iniciar treino":"Iniciar rotina"}</button></div></div>`;
    if (isT) hero = routineHTML; else others += routineHTML;
  });
  x += hero + weekly + `<div class="h2">Minhas rotinas <span class="cnt">${DB.plan.length} ativas</span></div><div class="stagger">${others}</div><button class="btn ghost full" style="margin-top:12px" id="newday">${I("plus")} Nova rotina</button>`;
  const ls = DB.sessions[0];
  if (ls){
    const prs = ls.ex.reduce((a,e) => a + e.sets.filter(s => s.pr).length + (e.workPR?1:0), 0);
    x += `<div class="h2">Último treino concluído <span class="act" style="color:var(--mut);font-weight:500">${fmtD(ls.start)}</span></div>
    <div class="card row tap" data-go="evolucao"><div class="logo" style="background:var(--secSoft);color:var(--sec);width:44px;height:44px;border-radius:12px">${I("check")}</div><div class="grow"><b class="hd">${esc(ls.nome || (planDay(ls.day)||{}).nome || "Treino")}</b><div class="sub">${Math.round(((ls.end||ls.start)-ls.start)/60000)} min · ${ls.ex.reduce((a,e)=>a+e.sets.length,0)} séries</div></div>${prs?`<span class="pill-ter">${I("trophy")}${prs} PR${prs>1?"s":""}</span>`:""}</div>`;
  }
  x += `<div class="foot">GIFs: <a href="https://www.gifdotreino.com/" target="_blank" rel="noopener">Gif do Treino</a> (carregados do site deles) · Ilustrações extras: <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noopener">Workout Guide</a> (CC BY-SA 4.0)<br>Pare e procure a fisioterapeuta se a dor descer para a perna ou houver formigamento.</div>`;
  return x;
}

/* ================= EDITOR DE ROTINA ================= */
const SECS = {mob:["Mobilidade","activity"],core:["Core profundo","zap"],main:["Musculação","dumbbell"],cardio:["Cardio","flame"]};
const SEC_ORDER = ["mob","core","main","cardio"];
function vEdit(){
  const d = planDay(editDay);
  let x = `<div class="appbar"><button class="icon-btn" data-back aria-label="Voltar">${I("chevron-left")}</button><div class="brand grow"><b>Editar rotina</b><span>${esc(d.dia||"")} · ${d.items.length} exercícios</span></div><button class="btn sm" data-back>${I("check")} Pronto</button></div>`;
  x += `<div class="grid2" style="margin-top:14px"><div class="field" style="margin:0"><label>Nome</label><input id="dname" value="${esc(d.nome)}"></div><div class="field" style="margin:0"><label>Etiqueta</label><input id="dtag" value="${esc(d.tag||"")}" placeholder="Ex.: Push"></div></div>
  <div class="field"><label>Dia da semana</label><select id="dwd">${[["","Sem dia fixo"],[1,"Segunda"],[2,"Terça"],[3,"Quarta"],[4,"Quinta"],[5,"Sexta"],[6,"Sábado"],[0,"Domingo"]].map(([v,l]) => `<option value="${v}" ${String(d.wd??"")===String(v)?"selected":""}>${l}</option>`).join("")}</select></div>`;
  SEC_ORDER.forEach(sec => {
    const items = d.items.map((it,i) => [it,i]).filter(([it]) => it.sec === sec);
    x += `<div class="secHead"><div class="ic">${I(SECS[sec][1])}</div><b>${SECS[sec][0]}</b><span class="sub">${items.length}</span></div>`;
    items.forEach(([it, i]) => {
      x += `<div class="card edrow"><div class="thumb">${animHTML(it.k,false)}</div><div class="grow tap" data-item="${i}"><div class="nm">${esc(getEx(it.k).n)}</div><div class="sub">${it.sets} × ${esc(it.alvo)}${it.rest?` · ${it.rest}s`:""}</div>${it.note?`<div class="sub ell" style="color:var(--pri)">${esc(it.note)}</div>`:""}</div>
        <div class="mv"><button data-mv="${i}:-1" aria-label="Subir">${I("arrow-up")}</button><button data-mv="${i}:1" aria-label="Descer">${I("arrow-down")}</button></div></div>`;
    });
    x += `<button class="addset" data-addto="${sec}">${I("plus")} Adicionar exercício</button>`;
  });
  x += `<button class="btn danger full" style="margin-top:26px" id="delday">${I("trash")} Excluir rotina</button>
  <button class="btn ghost full" style="margin-top:10px" id="resetplan">${I("rotate-ccw")} Restaurar as 5 rotinas originais</button>`;
  return x;
}
const NOTE_PRESETS = ["Carga máxima até a falha","Carga pesada, parar 1–2 reps antes da falha","Carga moderada, 3 s na descida","Carga leve, execução lenta","Última série até a falha","Drop-set na última série","Pausa de 1 s no pico da contração","Sem carga, lento e controlado"];
function itemSheet(dayId, idx){
  const d = planDay(dayId), it = d.items[idx], X = getEx(it.k);
  sheet(`<div class="row"><div class="thumb" style="width:64px;height:64px">${animHTML(it.k,false)}</div><div class="grow"><h3 style="font-size:19px">${esc(X.n)}</h3><div class="sub">${esc((X.m||[]).join(" · "))}</div></div></div>
    <div class="grid2"><div class="field"><label>Séries</label><div class="stepper"><button class="icon-btn" data-st="-1">${I("minus")}</button><b id="nsets">${it.sets}</b><button class="icon-btn" data-st="1">${I("plus")}</button></div></div>
    <div class="field"><label>Descanso</label><select id="irest">${[0,30,45,60,75,90,120,150,180,240].map(v => `<option value="${v}" ${it.rest===v?"selected":""}>${v?v+" s":"Sem timer"}</option>`).join("")}</select></div></div>
    <div class="grid2"><div class="field"><label>Alvo</label><input id="ialvo" value="${esc(it.alvo)}" placeholder="Ex.: 8–10"></div>
    <div class="field"><label>Bloco</label><select id="isec">${SEC_ORDER.map(s => `<option value="${s}" ${it.sec===s?"selected":""}>${SECS[s][0]}</option>`).join("")}</select></div></div>
    <div class="field"><label>Orientação</label><textarea id="inote" placeholder="Ex.: Carga leve e execução lenta">${esc(it.note||"")}</textarea></div>
    <div class="chips" style="margin-top:8px">${NOTE_PRESETS.map(p => `<button class="preset" data-preset="${esc(p)}">${esc(p)}</button>`).join("")}</div>
    <div class="row" style="margin-top:18px"><button class="btn danger" id="irm">${I("trash")}</button><button class="btn ghost grow" data-info="${esc(it.k)}">${I("circle-play")} Ver GIF</button><button class="btn grow" id="isave">Salvar</button></div>
    <button class="btn ghost full" style="margin-top:10px" id="isub">${I("repeat")} Substituir por outro do mesmo grupo</button>`);
  let n = it.sets;
  document.querySelectorAll("[data-st]").forEach(b => b.onclick = () => { n = Math.max(1, Math.min(10, n + (+b.dataset.st))); $("#nsets").textContent = n; haptic(6); });
  document.querySelectorAll("[data-preset]").forEach(b => b.onclick = () => { $("#inote").value = b.dataset.preset; haptic(6); });
  $("#isave").onclick = () => { Object.assign(it, {sets:n, rest:+$("#irest").value, alvo:$("#ialvo").value.trim()||"—", sec:$("#isec").value, note:$("#inote").value.trim()}); sortItems(d); save(true); closeSheet(); renderKeep(); toast("Exercício atualizado"); };
  $("#isub").onclick = () => subSheet({k:it.k, exclude:new Set(d.items.map(x => x.k)), onPick: nk => { it.k = nk; it.note = ""; save(true); closeSheet(); renderKeep(); toast(`Trocado por ${getEx(nk).n}`); }});
  $("#irm").onclick = async () => { if (await ask(`Remover ${X.n} desta rotina?`, "Remover")){ d.items.splice(idx,1); save(true); renderKeep(); } };
}
function sortItems(d){ d.items.sort((a,b) => SEC_ORDER.indexOf(a.sec) - SEC_ORDER.indexOf(b.sec)); }
function defaultsFor(k, sec){
  const t = getEx(k).t;
  if (t==="k") return {sets:1, alvo:"10 min", rest:0};
  if (sec==="mob") return {sets:1, alvo:"8 reps", rest:0};
  if (t==="t") return {sets:3, alvo:"30 s", rest:45};
  return {sets:3, alvo:"10–12", rest:sec==="core"?45:75};
}

/* ================= BIBLIOTECA ================= */
function vLib(){
  const all = library(), q = norm(libQ.trim());
  const folders = ["Todos","Meus",...GIF_FOLDERS];
  let list = all.filter(x => (libFolder==="Todos" || (libFolder==="Meus" ? x.mine : x.folder===libFolder)) && (!q || q.split(/\s+/).every(w => x.s.includes(w))));
  let x = picker
    ? `<div class="appbar"><button class="icon-btn" data-pickback aria-label="Voltar">${I("chevron-left")}</button><div class="brand grow"><b>Adicionar exercício</b><span>${esc(picker.label)}</span></div></div>`
    : appbar("Exercícios");
  x += `<div class="search"><div class="in">${I("search")}<input id="libq" value="${esc(libQ)}" placeholder="Buscar exercício ou músculo..." enterkeyhint="search" autocomplete="off"></div></div>
  <div class="hscroll">${folders.map(f => `<button class="fchip${f===libFolder?" on":""}" data-folder="${esc(f)}">${esc(f)}</button>`).join("")}</div>
  <div class="found"><i></i>${list.length} exercícios encontrados</div><div id="liblist">${libItems(list)}</div>`;
  if (!picker) x += `<button class="efab" id="newex">${I("plus")} Novo exercício</button>`;
  return x;
}
function libItems(list){
  const show = list.slice(0, libN);
  let h = show.map(it => {
    const b = bestFor(it.k, null), X = getEx(it.k);
    const pr = (X.t==="w"||X.t==="c") && b.kg ? `${fmtN(b.kg)} kg${b.set&&b.set.reps?` × ${b.set.reps}`:""}` : b.reps ? `${b.reps} reps` : b.sec ? `${b.sec} s` : "";
    return `<div class="card libitem tap" data-lib="${esc(it.k)}"><div class="thumb">${animHTML(it.k,false)}</div><div class="grow"><div class="nm">${esc(it.n)}</div><div class="gr">${esc(it.folder)}</div>${pr?`<div class="chips"><span class="chip ter">${I("trophy")} PR: ${pr}</span></div>`:""}</div>${picker?`<span class="addb">${I("plus")}</span>`:""}</div>`;
  }).join("");
  if (list.length > libN) h += `<button class="btn ghost more" id="libmore">Mostrar mais (${list.length - libN})</button>`;
  if (!list.length) h = `<div class="empty"><div class="big">${I("search")}</div>Nenhum exercício encontrado.<br>Você pode criar um em "Novo exercício".</div>`;
  return h;
}
function refreshLib(){
  const all = library(), q = norm(libQ.trim());
  const list = all.filter(x => (libFolder==="Todos" || (libFolder==="Meus" ? x.mine : x.folder===libFolder)) && (!q || q.split(/\s+/).every(w => x.s.includes(w))));
  $("#liblist").innerHTML = libItems(list);
  const f = document.querySelector(".found"); if (f) f.innerHTML = `<i></i>${list.length} exercícios encontrados`;
}
function openPicker(p){ picker = p; libQ = ""; libFolder = "Todos"; libN = 60; tab = "lib"; try { history.state && history.state.k === "view" ? history.replaceState({k:"view"},"") : history.pushState({k:"view"},""); } catch(e){} window.scrollTo({top:0}); render(); }
function pickExercise(k){
  const X = getEx(k);
  if (picker.mode === "plan"){
    const d = planDay(picker.day), sec = picker.sec || (X.t==="k" ? "cardio" : "main");
    d.items.push({k, ...defaultsFor(k, sec), note:"", sec}); sortItems(d); save(true);
    toast(`${X.n} adicionado`); haptic(12);
    picker = null; tab = "edit"; render(); return;
  }
  if (picker.mode === "workout"){
    const sec = X.t==="k" ? "cardio" : "main", df = defaultsFor(k, sec);
    DB.active.ex.push({k, sec, alvo:df.alvo, rest:df.rest, note:"", sets:suggestSets(k, df.sets)});
    if (picker.alsoPlan){ const d = planDay(DB.active.day); if (d){ d.items.push({k, ...df, note:"", sec}); sortItems(d); } }
    save(true); toast(`${X.n} adicionado ao treino`); haptic(12);
    picker = null; tab = "workout"; render(); setTimeout(() => window.scrollTo({top:document.body.scrollHeight, behavior:"smooth"}), 60); return;
  }
}
function exSheet(k){
  const X = getEx(k), b = bestFor(k, null);
  const days = DB.plan.map(d => `<button class="preset" data-addday="${d.id}">${esc(d.dia||d.id)} · ${esc(d.nome)}</button>`).join("");
  info(k, `<div class="h2" style="margin-top:4px">${I("list-plus")} Adicionar a uma rotina</div><div class="chips">${days}</div>`);
  document.querySelectorAll("[data-addday]").forEach(btn => btn.onclick = () => {
    const d = planDay(btn.dataset.addday), sec = X.t==="k" ? "cardio" : "main";
    d.items.push({k, ...defaultsFor(k, sec), note:"", sec}); sortItems(d); save(true); haptic(12); toast(`Adicionado em ${d.nome}`);
  });
}
function newExerciseSheet(){
  sheet(`<h3>Novo exercício</h3><div class="sub" style="margin-top:4px">Para exercícios que não estão na biblioteca.</div>
    <div class="field"><label>Nome</label><input id="nxn" placeholder="Ex.: Remada cavalinho"></div>
    <div class="grid2"><div class="field"><label>Grupo</label><select id="nxg">${["Peitoral","Costas","Ombros","Bíceps","Tríceps","Pernas","Glúteos","Panturrilhas","Eretor Lombar","Mobilidade","Cardio","Outros"].map(g => `<option>${g}</option>`).join("")}</select></div>
    <div class="field"><label>Registro</label><select id="nxt"><option value="w">Carga + reps</option><option value="r">Só reps</option><option value="t">Tempo (s)</option><option value="c">Carga + metros</option><option value="k">Cardio (min)</option></select></div></div>
    <div class="field"><label>Link de vídeo ou GIF (opcional)</label><input id="nxl" inputmode="url" placeholder="https://..."></div>
    <button class="btn full" style="margin-top:18px" id="nxsave">Criar exercício</button>`);
  $("#nxsave").onclick = () => {
    const n = $("#nxn").value.trim(); if (!n){ toast("Dê um nome ao exercício"); return; }
    const k = "c:" + Date.now().toString(36);
    DB.custom[k] = {n, t:$("#nxt").value, m:[$("#nxg").value], yt:n+" execução", cue:""};
    const l = $("#nxl").value.trim(); if (/^https?:\/\//.test(l)) DB.links[k] = l;
    LIB = null; save(true); closeSheet(); libFolder = "Meus"; renderKeep(); toast("Exercício criado"); exSheet(k);
  };
}

/* ================= TREINO ================= */
function suggestSets(k, n){
  const prev = lastSetsFor(k, null), sets = [];
  for (let i=0;i<n;i++){
    const p = prev && (prev[i] || prev[prev.length-1]);
    sets.push({kg:p?.kg||"", reps:p?.reps||"", sec:p?.sec||"", min:p?.min||"", m:p?.m||"", s:!!p, w:!!p?.w, done:false});
  }
  return sets;
}
function buildWorkout(dayId){
  const d = planDay(dayId);
  return {day:dayId, nome:d.nome, start:Date.now(), ex:d.items.map(it => ({k:it.k, sec:it.sec, alvo:it.alvo, rest:it.rest, note:it.note||"", sets:suggestSets(it.k, it.sets)}))};
}
async function startWorkout(id){
  unlockAudio();
  if (DB.active){ if (!(await ask("Já existe um treino em andamento. Descartar e começar outro?", "Descartar e começar"))) return; DB.active = null; }
  closeSheet(true, true);
  DB.active = buildWorkout(id); save(true); haptic(15); go("workout"); keepAwake();
  if (!DB.tips.wu){ DB.tips.wu = 1; save(); setTimeout(() => toast("Dica: toque no número da série para marcar aquecimento"), 900); }
}
const colsFor = t => t==="w"?["kg","reps"]:t==="r"?["reps"]:t==="t"?["sec"]:t==="c"?["kg","m"]:["min"];
const COLN = {kg:"kg",reps:"reps",sec:"seg",m:"metros",min:"min"};
function prevText(t, p){
  if (!p) return "—";
  if (t==="w") return `${p.kg||"–"} kg × ${p.reps||"–"}`; if (t==="r") return `${p.reps||"–"} reps`;
  if (t==="t") return `${p.sec||"–"} s`; if (t==="c") return `${p.kg||"–"} kg · ${p.m||"–"} m`; return `${p.min||"–"} min`;
}
function progress(){ let a=0,b=0; DB.active.ex.forEach(e => e.sets.forEach(s => { b++; if (s.done) a++; })); return [a,b]; }
function workHTML(e){
  const w = workOf(e.k, e.sets); if (!w) return "";
  const unit = workUnit(e.k, e.sets), prevE = lastExFor(e.k, DB.active.start), pw = prevE ? workOf(e.k, prevE.sets) : 0, bw = bestWork(e.k, DB.active.start);
  const diff = w - pw, rec = bw > 0 && w > bw;
  return `<div class="work${rec?" rec":""}">${I(rec?"trophy":"weight")}<span>Trabalho total</span><b class="num">${fmtN(w,0)} ${unit}</b>${pw?`<span class="${diff>=0?"up":"down"}">${diff>=0?"+":""}${fmtN(diff,0)} (${diff>=0?"+":""}${fmtN(diff/pw*100,0)}%) vs anterior</span>`:""}${rec?`<span class="chip lab ter" style="margin-left:auto">Recorde de trabalho</span>`:""}</div>`;
}
function exCard(e, ei){
  const X = getEx(e.k), cols = colsFor(X.t), b = bestFor(e.k, DB.active.start), prev = lastSetsFor(e.k, DB.active.start);
  const complete = e.sets.every(s => s.done), curIdx = e.sets.findIndex(s => !s.done);
  const best = b.set ? `Melhor série: <b>${esc(prevText(X.t, b.set))}</b>` : "Primeira vez: registre a carga";
  let h = `<div class="card ex${complete?" complete":""}" id="ex${ei}"><div class="ex-h"><div class="thumb tap" data-info="${esc(e.k)}">${animHTML(e.k,false)}</div>
    <div class="grow"><div class="ex-name">${esc(X.n)}</div><div class="ex-best">${best}</div><div class="ex-best">${e.sets.length} × ${esc(e.alvo)}${e.rest?` · descanso ${e.rest}s`:""}</div></div>
    <button class="icon-btn plain" data-exmenu="${ei}" aria-label="Opções">${I("ellipsis-vertical")}</button></div>
    <button class="note${e.note?"":" empty"}" data-note="${ei}">${I("target")}<span class="grow">${esc(e.note || "Adicionar orientação (ex.: carga leve, execução lenta)")}</span>${I("pencil")}</button>
    <div class="sets"><div class="set head ${cols.length===2?"c2":"c1"}"><span>Série</span><span>Anterior</span>${cols.map(c=>`<span>${COLN[c]}</span>`).join("")}<span>Feito</span></div>`;
  e.sets.forEach((st, si) => {
    const p = prev && prev[si];
    h += `<div class="set ${cols.length===2?"c2":"c1"}${st.done?" done":""}${si===curIdx?" cur":""}${st.w?" wu":""}" data-row="${ei}:${si}"><span class="n" data-wu="${ei}:${si}" role="button" aria-label="${st.w?"Série de aquecimento: toque para tornar normal":"Toque para marcar como aquecimento"}">${st.w?"A":si+1}</span><button class="prev" data-fill="${ei}:${si}">${esc(prevText(X.t,p))}</button>`;
    cols.forEach(c => {
      const im = (c==="kg"||c==="min") ? "decimal" : "numeric", timed = c==="sec"||c==="min";
      h += `<div class="inwrap"><input aria-label="${esc(COLN[c])}, série ${si+1}" class="num${st.s&&!st.done?" sug":""}" inputmode="${im}" data-in="${ei}:${si}:${c}" value="${esc(st[c])}" placeholder="0">${timed?`<button class="sw" data-sw="${ei}:${si}:${c}" aria-label="Cronômetro">${I("timer")}</button>`:""}</div>`;
    });
    h += `<button class="chk" data-chk="${ei}:${si}" aria-label="${st.done?"Desmarcar série":"Concluir série"}" aria-pressed="${st.done}">${I("check")}</button>`;
    if (st.pr) h += `<span class="chip lab ter prchip">${I("trophy")} PR carga!</span>`;
    h += `</div>`;
  });
  h += `</div><div data-work="${ei}">${workHTML(e)}</div>
    <button class="addset" data-add="${ei}">${I("plus")} Adicionar série</button>${e.sets.length>1?`<button class="rmset" data-rm="${ei}">− remover última série</button>`:""}</div>`;
  return h;
}
function vWorkout(){
  const A = DB.active, [a,b] = progress();
  let h = `<div class="wk-top"><div class="row" style="gap:8px"><button class="icon-btn plain" data-go="home" aria-label="Voltar">${I("chevron-left")}</button><div class="logo" style="width:28px;height:28px">${I("dumbbell")}</div><div class="wk-title grow">Treino ativo</div><span class="sub num">${a}/${b}</span></div>
    <div class="wk-card"><div class="grow"><div class="live-dot"><i></i>EM ANDAMENTO</div><div class="wk-name ell">${esc(A.nome || "Treino")}</div><div class="clock mono">${I("clock-3")}<span id="clock">${fmtT((Date.now()-A.start)/1000)}</span><button class="mrest" data-r="60" aria-label="Iniciar descanso de 60 segundos">${I("timer")} 60s</button></div></div><button class="btn green sm" id="finish">${I("check")} Concluir</button></div>
    <div class="prog"><i style="width:${b?100*a/b:0}%"></i></div></div>`;
  let cur = "";
  A.ex.forEach((e, ei) => {
    if (e.sec !== cur){ cur = e.sec; const [t, ic] = SECS[cur] || ["Exercícios","dumbbell"]; h += `<div class="secHead"><div class="ic">${I(ic)}</div><b>${t}</b></div>`; }
    h += exCard(e, ei);
  });
  h += `<button class="btn ghost full" style="margin-top:18px" id="addex">${I("list-plus")} Adicionar exercício</button>
    <button class="btn danger full" style="margin-top:10px" id="discard">${I("trash")} Descartar treino</button>`;
  return h;
}
function updateProgress(){ const p = document.querySelector(".prog i"); if (!p || !DB.active) return; const [a,b] = progress(); p.style.width = (b?100*a/b:0)+"%"; }

/* preencher séries seguintes como sugestão */
function onInput(t){
  if (!t.dataset.in || !DB.active) return;
  const [ei, si, c] = t.dataset.in.split(":"), e = DB.active.ex[+ei], st = e.sets[+si];
  st[c] = t.value.replace(",", ".");
  if (st.w){ st.s = false; t.classList.remove("sug"); save(); return; }
  if (st.s){ st.s = false; document.querySelectorAll(`[data-in^="${ei}:${si}:"]`).forEach(x => x.classList.remove("sug")); }
  const cols = colsFor(getEx(e.k).t);
  for (let j = +si + 1; j < e.sets.length; j++){
    const nx = e.sets[j]; if (nx.done) continue;
    const empty = cols.every(cc => !nx[cc]);
    if (!(nx.s || empty)) continue;
    cols.forEach(cc => { nx[cc] = st[cc]; const inp = document.querySelector(`[data-in="${ei}:${j}:${cc}"]`); if (inp){ inp.value = st[cc]; inp.classList.add("sug"); } });
    nx.s = true;
  }
  save();
}
async function onWorkoutClick(t){
  const g = a => t.closest("["+a+"]"); let el;
  if ((el = g("data-chk"))){
    unlockAudio();
    const [ei,si] = el.dataset.chk.split(":").map(Number), e = DB.active.ex[ei], st = e.sets[si], X = getEx(e.k);
    if (!st.done){
      const need = X.t==="w" ? ["reps"] : colsFor(X.t).filter(c => c !== "kg");
      if (need.some(c => !num(st[c]))){ toast(X.t==="w" ? "Preencha as repetições" : "Preencha o valor da série"); const inp = document.querySelector(`[data-in="${ei}:${si}:${need[0]}"]`); inp && inp.focus(); return; }
    }
    st.done = !st.done; st.s = false; st.pr = st.done ? isPR(e.k, st, DB.active.start, e.sets) : false;
    const wasRec = e.workPR, w = workOf(e.k, e.sets), bw = bestWork(e.k, DB.active.start);
    e.workPR = bw > 0 && w > bw;
    save(); haptic(st.done ? (st.pr ? [20,40,20] : 12) : 6);
    const card = $("#ex"+ei); if (card){ card.outerHTML = exCard(e, ei); if (st.done){ const row = document.querySelector(`[data-row="${ei}:${si}"]`); row && row.classList.add("just"); } } updateProgress();
    const cnt = document.querySelector(".wk-top .sub.num"); if (cnt){ const [a,b] = progress(); cnt.textContent = a+"/"+b; }
    if (st.pr){ confetti(60); toast("🏆 Novo recorde de carga!"); }
    else if (e.workPR && !wasRec){ confetti(50); toast("🏆 Recorde de trabalho total!"); }
    if (st.done && e.rest) startRest(e.rest, X.n);
    return;
  }
  if ((el = g("data-wu"))){
    const [ei,si] = el.dataset.wu.split(":").map(Number), e = DB.active.ex[ei], st = e.sets[si];
    st.w = !st.w; if (st.done) st.pr = isPR(e.k, st, DB.active.start, e.sets);
    const bw = bestWork(e.k, DB.active.start); e.workPR = bw > 0 && workOf(e.k, e.sets) > bw;
    save(); haptic(8); $("#ex"+ei).outerHTML = exCard(e, ei);
    if (st.w && !DB.tips.wu2){ DB.tips.wu2 = 1; save(); toast("Aquecimento não conta em recordes nem volume"); }
    return;
  }
  if ((el = g("data-fill"))){
    const [ei,si] = el.dataset.fill.split(":").map(Number), e = DB.active.ex[ei], p = (lastSetsFor(e.k, DB.active.start)||[])[si];
    if (!p) return; colsFor(getEx(e.k).t).forEach(c => e.sets[si][c] = p[c]||""); e.sets[si].s = false; save(); haptic(6); $("#ex"+ei).outerHTML = exCard(e, ei); return;
  }
  if ((el = g("data-add"))){ const ei = +el.dataset.add, e = DB.active.ex[ei], l = e.sets[e.sets.length-1]; e.sets.push({kg:l.kg,reps:l.reps,sec:l.sec,min:l.min,m:l.m,s:true,w:false,done:false}); save(); $("#ex"+ei).outerHTML = exCard(e, ei); updateProgress(); return; }
  if ((el = g("data-rm"))){ const ei = +el.dataset.rm, e = DB.active.ex[ei]; if (e.sets.length > 1){ e.sets.pop(); save(); $("#ex"+ei).outerHTML = exCard(e, ei); updateProgress(); } return; }
  if ((el = g("data-info"))) return info(el.dataset.info);
  if ((el = g("data-note"))) return noteSheet(+el.dataset.note);
  if ((el = g("data-exmenu"))) return exMenu(+el.dataset.exmenu);
  if ((el = g("data-sw"))){ const [ei,si,c] = el.dataset.sw.split(":"); return stopwatch(+ei, +si, c); }
  if ((el = g("data-go"))) return go(el.dataset.go);
  if (t.closest("#finish")) return finish();
  if (t.closest("#addex")) return openPicker({mode:"workout", label:"Ao treino em andamento", back:"workout"});
  if (t.closest("#discard")){ if (await ask("Descartar este treino? Nada será salvo.", "Descartar")){ DB.active = null; save(true); stopRest(); releaseAwake(); go("home"); } }
}
function noteSheet(ei){
  const e = DB.active.ex[ei], X = getEx(e.k);
  sheet(`<h3>Orientação</h3><div class="sub" style="margin-top:4px">${esc(X.n)}</div>
    <div class="field"><textarea id="nt" placeholder="Ex.: Carga leve e execução lenta">${esc(e.note||"")}</textarea></div>
    <div class="chips" style="margin-top:8px">${NOTE_PRESETS.map(p => `<button class="preset" data-preset="${esc(p)}">${esc(p)}</button>`).join("")}</div>
    <label class="row" style="margin-top:16px;font-size:14px"><input type="checkbox" id="ntplan" checked style="width:20px;height:20px;accent-color:var(--pri)"> Salvar também na rotina</label>
    <button class="btn full" style="margin-top:16px" id="ntsave">Salvar</button>`);
  document.querySelectorAll("[data-preset]").forEach(b => b.onclick = () => { $("#nt").value = b.dataset.preset; haptic(6); });
  $("#ntsave").onclick = () => {
    e.note = $("#nt").value.trim();
    if ($("#ntplan").checked){ const d = planDay(DB.active.day); if (d) d.items.filter(i => i.k === e.k).forEach(i => i.note = e.note); }
    save(true); closeSheet(); $("#ex"+ei).outerHTML = exCard(e, ei);
  };
}
function exMenu(ei){
  const e = DB.active.ex[ei], X = getEx(e.k);
  sheet(`<h3 style="font-size:18px">${esc(X.n)}</h3><div class="menu" style="margin-top:8px">
    <button data-m="sub">${I("repeat")} Substituir exercício</button><button data-m="gif">${I("circle-play")} Ver GIF / vídeo</button><button data-m="note">${I("target")} Editar orientação</button>
    ${X.t==="w" && !/halter/i.test(X.n)?`<button data-m="plates">${I("calculator")} Calculadora de anilhas</button>`:""}
    <button data-m="up">${I("arrow-up")} Mover para cima</button><button data-m="down">${I("arrow-down")} Mover para baixo</button>
    <button data-m="rm" class="bad">${I("trash")} Remover do treino</button></div>`);
  $("#ov").querySelectorAll("[data-m]").forEach(b => b.onclick = async () => {
    const m = b.dataset.m;
    if (m === "sub") return substituteActive(ei);
    if (m === "gif") return info(e.k);
    if (m === "note") return noteSheet(ei);
    if (m === "plates") return plateSheet(ei);
    if (m === "up" || m === "down"){ const j = ei + (m==="up"?-1:1); if (j<0 || j>=DB.active.ex.length) return; const arr = DB.active.ex; [arr[ei], arr[j]] = [arr[j], arr[ei]]; arr[ei].sec = arr[j].sec = (m==="up"?arr[ei]:arr[j]).sec; save(); closeSheet(); renderKeep(); return; }
    if (m === "rm"){ if (await ask(`Remover ${X.n} deste treino?`, "Remover")){ DB.active.ex.splice(ei,1); save(true); renderKeep(); } }
  });
}
/* ================= substituir exercício: mesmo grupo muscular ================= */
const ALVO = {incDb:"Peito",machBench:"Peito",incMach:"Peito",machShoulder:"Deltoide anterior",latRaise:"Deltoide lateral",cableLat:"Deltoide lateral",facePull:"Deltoide posterior",rope:"Tríceps",dbCurl:"Bíceps",hammer:"Bíceps",legPress:"Quadríceps",split:"Quadríceps",legExt:"Quadríceps",adductor:"Adutores",abductor:"Glúteo médio",hipThrust:"Glúteos",lyingCurl:"Posteriores de coxa",seatedCurl:"Posteriores de coxa",seatedCalf:"Panturrilhas",lpCalf:"Panturrilhas",latPull:"Costas",neutralPull:"Costas",chestRow:"Costas",dbRow:"Costas",cableRow:"Costas",backExt:"Eretores da lombar",curlup:"Core",deadbug:"Core",sideplank:"Core",birddog:"Core",pallof:"Core",suitcase:"Core",breath90:"Core",heelslide:"Core",bearhold:"Core",bridgemarch:"Core",hollowmod:"Core",cat:"Mobilidade",hipflex:"Mobilidade",openbook:"Mobilidade",hip9090:"Mobilidade",cardio:"Cardio"};
const STRENGTH = new Set(["Peitoral","Costas","Ombros","Trapézio","Bíceps","Tríceps","Antebraços","Pernas","Glúteos","Panturrilhas","Eretor Lombar"]);
const alvoCache = {};
function alvoOf(k){
  if (ALVO[k]) return ALVO[k];
  if (alvoCache[k]) return alvoCache[k];
  const X = getEx(k), n = norm(X.n), folder = X.gif ? X.gif.split("/")[0] : X.folder || (X.m||[])[0] || "";
  const r = (re) => re.test(n);
  let a;
  if (r(/prancha|abdominal|dead ?bug|bird ?dog|pallof|crunch|canivete|hollow/)) a = "Core";
  else if (!STRENGTH.has(folder)) a = folder || "Outros";
  else if (r(/panturrilha|gemeos|soleo/) || folder === "Panturrilhas") a = "Panturrilhas";
  else if (r(/encolhimento|remada alta/)) a = "Trapézio";
  else if (r(/posterior|crucifixo inverso|voador invertido|face pull|puxada (de|para o) (face|rosto)|meio agachado com puxada/)) a = "Deltoide posterior";
  else if ((folder === "Ombros" || folder === "Trapézio") && r(/(^|[^a-z])lateral/)) a = "Deltoide lateral";
  else if (folder === "Ombros" || r(/desenvolvimento|militar|arnold/)) a = "Deltoide anterior";
  else if (folder === "Trapézio") a = r(/remada|y com cabo|t com halteres/) ? "Deltoide posterior" : "Trapézio";
  else if (r(/stiff|terra|bom dia|rigidas|flexora|flexao de perna|flexao nordica|maquina de flexao/)) a = "Posteriores de coxa";
  else if ((folder === "Pernas" || folder === "Glúteos") && r(/adu[cç]ao|adutor/)) a = "Adutores";
  else if ((folder === "Pernas" || folder === "Glúteos") && r(/abdu[cç]ao|abdutor/)) a = "Glúteo médio";
  else if (folder === "Glúteos" || r(/pelvica|ponte|coice|extensao de quadril|gluteo/)) a = "Glúteos";
  else if (folder === "Pernas") a = "Quadríceps";
  else if (folder === "Peitoral") a = "Peito";
  else if (folder === "Costas") a = "Costas";
  else if (folder === "Eretor Lombar") a = "Eretores da lombar";
  else a = folder;
  return alvoCache[k] = a;
}
const PATTERNS = [/inclinad/,/declinad/,/supino/,/crucifixo|voador|crossover|peck/,/flexao de braco|flexoes/,/remada|serrote/,/puxada|pulldown|barra fixa|pull ?up/,/pullover/,/desenvolvimento|militar|arnold/,/agachamento|hack/,/leg press/,/extensora|extensao de perna/,/afundo|avanco|bulgaro/,/flexora|flexao de perna/,/stiff|terra|bom dia/,/rosca/,/martelo/,/testa|frances|corda|pulley|coice/,/maquina/,/cabo|polia|cross/,/halter/,/barra/];
function subsFor(k, exclude){
  const a = alvoOf(k), n0 = norm(getEx(k).n), t0 = getEx(k).t, pat0 = PATTERNS.map(p => p.test(n0));
  const done = new Set(DB.sessions.flatMap(s => s.ex.map(e => e.k)));
  return library().filter(x => x.k !== k && !(exclude && exclude.has(x.k)) && alvoOf(x.k) === a).map(x => {
    const n = norm(x.n); let sc = 0;
    PATTERNS.forEach((p,i) => { if (pat0[i] && p.test(n)) sc += i < 18 ? 3 : 1; });
    if (EX[x.k] || DB.custom[x.k]) sc += 2; if (done.has(x.k)) sc += 2; if (getEx(x.k).t === t0) sc += 2;
    return {...x, sc};
  }).sort((p,q) => q.sc - p.sc || p.n.localeCompare(q.n, "pt-BR"));
}
function subSheet(opts){
  // opts: {k, title, onPick(newK, alsoPlan)} ; plan:true mostra a opção de salvar na rotina
  const all = subsFor(opts.k, opts.exclude), a = alvoOf(opts.k); let q = "", lim = 30;
  const rows = () => {
    const nq = norm(q.trim()), list = all.filter(x => !nq || nq.split(/\s+/).every(w => x.s.includes(w)));
    let h = list.slice(0, lim).map(x => {
      const b = bestFor(x.k, null), X = getEx(x.k), pr = (X.t==="w"||X.t==="c") && b.kg ? `${fmtN(b.kg)} kg` : "";
      return `<button class="subrow" data-subk="${esc(x.k)}"><div class="thumb">${animHTML(x.k,false)}</div><div class="grow"><div class="nm">${esc(x.n)}</div><div class="gr">${esc(x.folder)}${pr?` · PR ${pr}`:""}</div></div>${I("chevron-right")}</button>`;
    }).join("");
    if (list.length > lim) h += `<button class="btn ghost full" id="submore" style="margin-top:10px">Mostrar mais (${list.length - lim})</button>`;
    if (!list.length) h = `<div class="sub" style="padding:18px 4px;text-align:center">Nenhuma opção de ${esc(a)} encontrada.</div>`;
    return h;
  };
  sheet(`<h3 style="font-size:19px">Substituir ${esc(getEx(opts.k).n)}</h3>
    <div class="sub" style="margin-top:4px">Mesmo grupo muscular: <b style="color:var(--pri)">${esc(a)}</b> · ${all.length} opções</div>
    ${opts.plan?`<label class="row" style="margin-top:12px;font-size:14px"><input type="checkbox" id="subplan" style="width:20px;height:20px;accent-color:var(--pri)"> Trocar também na rotina</label>`:""}
    <div class="search" style="margin-top:12px"><div class="in">${I("search")}<input id="subq" placeholder="Filtrar por nome ou equipamento" autocomplete="off"></div></div>
    <div id="sublist" style="margin-top:8px">${rows()}</div>`);
  const ov = $("#ov");
  $("#subq").addEventListener("input", ev => { q = ev.target.value; lim = 30; $("#sublist").innerHTML = rows(); });
  ov.addEventListener("click", ev => {
    if (ev.target.closest("#submore")){ lim += 30; $("#sublist").innerHTML = rows(); return; }
    const b = ev.target.closest("[data-subk]"); if (!b) return;
    ev.stopPropagation(); haptic(10);
    opts.onPick(b.dataset.subk, !!($("#subplan") && $("#subplan").checked));
  }, true);
}
async function substituteActive(ei){
  const e = DB.active.ex[ei], old = e.k;
  subSheet({k:old, plan:true, exclude:new Set(DB.active.ex.map(x => x.k)), onPick: async (nk, alsoPlan) => {
    if (e.sets.some(s => s.done) && !(await ask(`As séries já feitas de ${getEx(old).n} serão descartadas. Trocar mesmo assim?`, "Trocar"))) return;
    e.k = nk; e.note = ""; e.sets = suggestSets(nk, e.sets.length);
    if (alsoPlan){ const d = planDay(DB.active.day); if (d) d.items.filter(i => i.k === old).forEach(i => { i.k = nk; i.note = ""; }); }
    save(true); closeSheet(); renderKeep(); toast(`Trocado por ${getEx(nk).n}${alsoPlan ? " (também na rotina)" : ""}`);
  }});
}
async function finish(){
  const A = DB.active, [a, b] = progress();
  if (!a){ if (await ask("Nenhuma série marcada como feita. Descartar o treino?", "Descartar")){ DB.active = null; save(true); go("home"); } return; }
  if (a < b && !(await ask(`Faltam ${b-a} séries. Concluir assim mesmo?`, "Concluir", true))) return;
  const s = JSON.parse(JSON.stringify(A));
  s.end = Date.now();
  s.ex = s.ex.map(e => ({...e, sets: e.sets.filter(x => x.done).map(({s:_, ...rest}) => rest)})).filter(e => e.sets.length);
  s.ex.forEach(e => { const bw = bestWork(e.k, s.start); e.work = workOf(e.k, e.sets); e.workPR = bw > 0 && e.work > bw; });
  s.vol = s.ex.reduce((acc,e) => acc + (getEx(e.k).t==="w" ? e.sets.reduce((q,x) => q + (x.w ? 0 : (num(x.kg)||0)*(num(x.reps)||0)), 0) : 0), 0);
  DB.sessions = [s, ...DB.sessions.filter(x => x.start !== s.start)];
  DB.active = null; save(true); stopRest(); releaseAwake();
  go("home"); confetti(140); haptic([30,60,30]);
  const prs = []; s.ex.forEach(e => { e.sets.forEach(x => { if (x.pr) prs.push([e.k, "Carga", prevText(getEx(e.k).t, x)]); }); if (e.workPR) prs.push([e.k, "Trabalho", fmtN(e.work,0)+" "+workUnit(e.k, e.sets)]); });
  const n = s.ex.reduce((q,e) => q + e.sets.length, 0);
  sheet(`<div style="text-align:center;margin-top:6px"><div style="width:62px;height:62px;border-radius:18px;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;background:var(--terSoft);color:var(--ter)">${I("trophy")}</div>
    <h3>Treino concluído</h3><div class="sub" style="margin-top:4px">${esc(s.nome||"Treino")} · ${fmtDL(s.start)}</div></div>
    <div class="kv" style="margin-top:18px"><div class="stat"><div class="lbl">Duração</div><b class="num">${fmtT((s.end-s.start)/1000)}</b></div><div class="stat"><div class="lbl">Volume</div><b class="num">${fmtN(s.vol,0)} kg</b></div><div class="stat"><div class="lbl">Séries</div><b class="num">${n}</b></div><div class="stat"><div class="lbl">Recordes</div><b class="num" style="color:var(--ter)">${prs.length}</b></div></div>
    ${prs.length?`<div class="h2" style="font-size:15px">Novos recordes</div>${prs.map(([k,tp,v]) => `<div class="row" style="padding:7px 0"><span class="chip lab ter">PR ${tp}</span><b class="grow ell" style="font-weight:600">${esc(getEx(k).n)}</b><span class="num">${esc(v)}</span></div>`).join("")}`:""}
    <div class="row" style="margin-top:20px"><button class="btn ghost grow" id="shr">${I("share-2")} Compartilhar</button><button class="btn grow" data-close>Fechar</button></div>`);
  $("#shr").onclick = () => shareSession(s, prs, n);
}

/* ================= timer de descanso ================= */
const rest = {end:0,total:0,iv:null,ended:false,name:""};
/* barra fixa embaixo: aparece só durante o descanso e some quando ele acaba */
document.body.insertAdjacentHTML("beforeend", `<div class="restbox" id="restbox" role="timer" aria-live="polite"><div class="row" style="gap:10px"><div class="ic">${I("timer")}</div><div class="grow"><div class="lbl" id="rlbl">Descanso</div><div class="rt mono" id="rt">00:00</div></div><button class="rbtn" data-r="-15">−15</button><button class="rbtn" data-r="15">+15s</button><button class="rbtn" data-r="x">Pular</button></div><div class="restbar"><i id="rbar"></i></div></div>`);
function startRest(sec, name){ rest.total = sec; rest.end = Date.now()+sec*1000; rest.ended = false; rest.name = name; clearInterval(rest.iv); rest.iv = setInterval(tickRest, 200); tickRest(); }
function stopRest(){ clearInterval(rest.iv); rest.iv = null; rest.end = 0; rest.ended = false; tickRest(); }
function tickRest(){
  const box = $("#restbox"); const running = !!rest.iv; const left = running ? (rest.end - Date.now())/1000 : 0;
  if (running && left <= 0 && !rest.ended){ rest.ended = true; beep(); haptic([300,120,300]); setTimeout(() => { if (rest.ended) stopRest(); }, 3000); }
  if (!box) return;
  box.className = "restbox" + (rest.ended ? " end" : running ? " run" : "");
  $("#rt").textContent = fmtT(Math.max(0,left));
  $("#rlbl").textContent = rest.ended ? "Próxima série!" : "Descanso"; box.title = running && rest.name !== "manual" ? rest.name : "";
  const frac = running && rest.total ? Math.min(1, 1 - Math.max(0,left)/rest.total) : 0;
  $("#rbar").style.width = frac*100 + "%"; const ic = box.querySelector(".ic"); if (ic) ic.style.setProperty("--p", rest.ended ? 1 : frac);
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-r]"); if (!b) return; haptic(8);
  if (b.dataset.r === "x") return stopRest();
  const d = +b.dataset.r;
  if (!rest.iv){ if (d > 0) startRest(d, "manual"); return; }
  rest.end += d*1000; rest.total = Math.max(rest.total + d, 1); if (rest.ended && rest.end > Date.now()) rest.ended = false; tickRest();
});
let actx = null;
function unlockAudio(){ try { if (!actx) actx = new (window.AudioContext||window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch(e){} }
function beep(){ try { if (!actx) return; [0,.22,.44].forEach((t,i) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = i===2 ? 1320 : 880; o.connect(g); g.connect(actx.destination); const s = actx.currentTime+t; g.gain.setValueAtTime(.0001,s); g.gain.exponentialRampToValueAtTime(.3,s+.02); g.gain.exponentialRampToValueAtTime(.0001,s+.2); o.start(s); o.stop(s+.22); }); } catch(e){} }
let wake = null;
async function keepAwake(){ try { if (navigator.wakeLock && !wake){ wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => wake = null); } } catch(e){} }
function releaseAwake(){ try { wake && wake.release(); } catch(e){} wake = null; }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible"){ if (DB.active) keepAwake(); if (rest.iv) tickRest(); } });

/* ================= cronômetro ================= */
function stopwatch(ei, si, c){
  unlockAudio();
  const e = DB.active.ex[ei], t0 = Date.now(); let iv;
  sheet(`<div class="sub" style="text-align:center">${esc(getEx(e.k).n)} · série ${si+1} · alvo ${esc(e.alvo)}</div><div class="stopw mono" id="swv">00:00</div>
    <button class="btn full" id="swstop">${I("pause")} Parar e registrar</button><button class="btn ghost full" data-close style="margin-top:10px">Cancelar</button>`, () => clearInterval(iv));
  iv = setInterval(() => { const v = $("#swv"); if (v) v.textContent = fmtT((Date.now()-t0)/1000); }, 200);
  $("#swstop").onclick = () => { clearInterval(iv); const s = (Date.now()-t0)/1000; const st = e.sets[si]; st[c] = c==="min" ? String(Math.round(s/6)/10) : String(Math.round(s)); st.s = false; save(); haptic(12); closeSheet(); $("#ex"+ei).outerHTML = exCard(e, ei); };
}

/* ================= detalhes do exercício + busca de vídeo/GIF ================= */
const SEARCH = {
  yt: q => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q),
  gif: q => "https://www.google.com/search?tbm=isch&tbs=itp:animated&q=" + encodeURIComponent(q + " gif"),
  giphy: q => "https://giphy.com/search/" + encodeURIComponent(q.replace(/\s+/g,"-")),
  gdt: q => "https://www.gifdotreino.com/"
};
function ytId(u){ const m = String(u).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/); return m ? m[1] : null; }
function mediaHTML(u){
  const id = ytId(u);
  if (id) return `<div class="media"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
  if (/\.(mp4|webm|mov)(\?|$)/i.test(u)) return `<div class="media"><video src="${esc(u)}" autoplay loop muted playsinline controls></video></div>`;
  const im = userMediaUrl(u); if (im) return `<div class="media img"><img src="${esc(im)}" alt="" referrerpolicy="no-referrer"></div>`;
  return "";
}
function refreshThumbs(k){ document.querySelectorAll("#app .anim[data-k]").forEach(a => { if (a.dataset.k === k && !a.classList.contains("big")) a.outerHTML = animHTML(k, false); }); }
function info(k, extra){
  const X = getEx(k), b = bestFor(k, null), last = lastSetsFor(k, null), saved = DB.links[k], media = saved ? mediaHTML(saved) : "";
  const rec = X.t==="w"||X.t==="c" ? fmtN(b.kg)+" kg" : X.t==="t" ? b.sec+" s" : X.t==="r" ? b.reps+" reps" : fmtN(b.min)+" min";
  sheet(`${media || animHTML(k,true)}<h3 style="margin-top:16px">${esc(X.n)}</h3>
    <div class="chips" style="margin-top:10px">${(X.m||[]).map(m => `<span class="chip">${esc(m)}</span>`).join("")}</div>
    ${X.cue?`<p class="cue">${esc(X.cue)}</p>`:`<div style="height:12px"></div>`}
    ${last?`<div class="kv" style="margin-bottom:14px"><div class="stat"><div class="lbl">Último treino</div><b class="num" style="font-size:18px">${esc(prevText(X.t,last[0]))}</b></div><div class="stat"><div class="lbl">Recorde</div><b class="num" style="font-size:18px;color:var(--ter)">${rec}</b></div></div>`:""}
    ${extra||""}
    ${saved?`<div class="row" style="margin:14px 0 4px"><a class="btn ghost grow" href="${esc(saved)}" target="_blank" rel="noopener">${I("circle-play")} Abrir meu vídeo/GIF</a><button class="icon-btn" id="lnkdel" aria-label="Remover link">${I("trash")}</button></div>${media?`<button class="link sub" id="showanim" style="padding:6px 2px">${I("activity")} Ver animação padrão</button>`:""}`:""}
    <div class="h2" style="font-size:15px">${I("search")} Pesquisar vídeo ou GIF</div>
    <div class="search" style="margin-top:0"><div class="in"><input id="q" value="${esc(X.yt||X.n)}" enterkeyhint="search"></div><button class="icon-btn" id="qclr" aria-label="Limpar">${I("x")}</button></div>
    <div class="sgrid"><button class="sbtn yt" data-s="yt">${I("circle-play")}YouTube</button><button class="sbtn" data-s="gif">${I("sparkles")}GIFs (Google)</button><button class="sbtn" data-s="giphy">${I("sparkles")}Giphy</button><button class="sbtn" data-s="gdt">${I("library-big")}Gif do Treino</button></div>
    <div class="h2" style="font-size:15px">${I("plus")} Salvar o vídeo/GIF que você escolheu</div>
    <div class="search" style="margin-top:0"><div class="in"><input id="lnk" placeholder="Cole o link aqui" inputmode="url" value="${esc(saved||"")}"></div><button class="btn sm" id="lnksave">Salvar</button></div>
    <button class="btn ghost full" data-close style="margin-top:18px">Fechar</button>`);
  const ov = $("#ov");
  ov.querySelectorAll("[data-s]").forEach(bt => bt.onclick = () => { const q = $("#q").value.trim() || X.n; window.open(SEARCH[bt.dataset.s](q), "_blank", "noopener"); });
  $("#q").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); window.open(SEARCH.yt($("#q").value.trim()||X.n), "_blank", "noopener"); } });
  $("#qclr").onclick = () => { $("#q").value = ""; $("#q").focus(); };
  $("#lnksave").onclick = () => { const v = $("#lnk").value.trim(); if (!/^https?:\/\//i.test(v)){ toast("Cole um link começando com https://"); return; } DB.links[k] = v; save(true); haptic(12); toast(userThumb(k) ? "Link salvo · miniatura atualizada" : "Link salvo"); refreshThumbs(k); info(k, extra); };
  const del = $("#lnkdel"); if (del) del.onclick = () => { delete DB.links[k]; save(true); toast("Link removido"); refreshThumbs(k); info(k, extra); };
  const sa = $("#showanim"); if (sa) sa.onclick = () => { const m = ov.querySelector(".media"); if (m) m.outerHTML = animHTML(k,true); sa.remove(); };
}

/* ================= PERFIL & PROGRESSO ================= */
function vPerfil(evolution = false){
  const total = DB.sessions.length, hours = DB.sessions.reduce((a,s) => a + ((s.end||s.start)-s.start), 0)/3.6e6;
  const prEvents = []; DB.sessions.forEach(s => s.ex.forEach(e => { e.sets.forEach(x => { if (x.pr) prEvents.push({k:e.k, d:s.start, tp:"PR carga", v:prevText(getEx(e.k).t, x)}); }); if (e.workPR) prEvents.push({k:e.k, d:s.start, tp:"PR trabalho", v:fmtN(e.work||workOf(e.k,e.sets),0)+" "+workUnit(e.k,e.sets)}); }));
  let x = appbar(evolution ? "Evolução" : "Perfil e configurações");
  if (!evolution){
  x += `<div class="card" style="margin-top:16px"><div class="prof"><div class="av">${esc((uname() || "?").slice(0,1).toUpperCase())}</div><div class="grow"><button class="nm" data-editprof>${esc(uname() || "Seu nome")}${I("pencil")}</button><div class="lv">● ${streak()} ${streak()===1?"treino seguido":"treinos seguidos"}</div><div class="sub" style="margin-top:4px">${I("zap","")} ${esc((DB.profile && DB.profile.goal) || "Defina seu objetivo")}</div></div></div>
    <div class="pstats"><div><b class="num" data-count="${total}">${total}</b><span>TREINOS</span></div><div><b class="num" data-count="${Math.round(hours)}">${fmtN(hours,0)}</b><span>HORAS</span></div><div><b class="num" data-count="${prEvents.length}">${prEvents.length}</b><span>RECORDES</span></div></div></div>`;
  const tp = themePref();
  x += `<div class="card" style="margin-top:12px"><div class="lbl" style="margin-bottom:10px">Aparência</div><div class="seg">${[["auto","smartphone","Automático"],["light","sun","Claro"],["dark","moon","Escuro"]].map(([v,ic,l]) => `<button data-theme-set="${v}" class="${tp===v?"on":""}" aria-pressed="${tp===v}">${l}</button>`).join("")}</div></div>`;
  }
  if (evolution){
  x += `<h1 class="title page-title">Sua evolução</h1><p class="sub">Acompanhe seu progresso, série por série.</p>`;
  // 1RM estimado
  const wKeys = [...new Set(DB.sessions.flatMap(s => s.ex.map(e => e.k)))].filter(k => getEx(k).t === "w" && bestFor(k,null).e1 > 0);
  if (wKeys.length){
    if (!wKeys.includes(prSel)) prSel = wKeys[0];
    const pts = []; [...DB.sessions].reverse().forEach(s => { const e = s.ex.find(q => q.k === prSel); if (!e) return; let v = 0; e.sets.forEach(st => { if (st.done && !st.w) v = Math.max(v, e1rm(num(st.kg)||0, num(st.reps)||0)); }); if (v) pts.push({d:s.start, v}); });
    const last = pts[pts.length-1], first = pts[0], best = Math.max(...pts.map(p => p.v));
    x += `<div class="h2">${I("trending-up")} 1RM estimado <span class="cnt" style="margin-left:auto">Epley</span></div>
    <div class="hscroll" style="margin-top:0">${wKeys.map(k => `<button class="fchip${k===prSel?" on":""}" data-prsel="${esc(k)}">${esc(getEx(k).n)}</button>`).join("")}</div>
    <div class="card" style="margin-top:10px"><div class="lbl">Carga máxima teórica</div><div class="row"><div class="big1rm num grow">${fmtN(last.v)} <small>kg</small></div>${pts.length>1?`<span class="chip ${last.v>=first.v?"sec":""}">${last.v>=first.v?"+":""}${fmtN(last.v-first.v)} kg (${last.v>=first.v?"+":""}${fmtN((last.v-first.v)/first.v*100,0)}%)</span>`:""}</div>
    ${chartSVG(pts)}<div class="sub" style="text-align:right">Recorde: ${fmtN(best)} kg</div></div>`;
  }
  // volume semanal por grupo
  const ws = weekStart(), grp = {};
  DB.sessions.filter(s => s.start >= ws).forEach(s => s.ex.forEach(e => { const g = grpOf(e.k); grp[g] = (grp[g]||0) + e.sets.filter(q => q.done && !q.w).length; }));
  const G = [["Peito",10,20],["Costas",10,20],["Pernas",12,22],["Ombros",8,16],["Braços",8,16],["Core",6,15]];
  x += `<div class="h2">${I("chart-column")} Volume semanal <span class="act" style="color:var(--sec)">${Object.values(grp).reduce((a,b)=>a+b,0)} séries</span></div><div class="card">${G.map(([g,lo,hi]) => { const v = grp[g]||0, pct = Math.min(100, v/hi*100), col = v>=lo ? "var(--sec)" : v>0 ? "var(--pri)" : "var(--card3)"; return `<div class="vgrp"><div class="row"><span class="grow">${g}</span><b style="color:${v>=lo?"var(--sec)":"var(--txt)"}">${v} séries</b><span class="sub">(meta ${lo}–${hi})</span></div><div class="bar"><i style="width:${pct}%;background:${col}"></i></div></div>`; }).join("")}</div>`;
  // hall de recordes
  if (prEvents.length){
    prEvents.sort((a,b) => b.d - a.d);
    x += `<div class="h2">${I("medal")} Hall de recordes</div><div class="stagger">${prEvents.slice(0,6).map(p => `<div class="card hall"><div class="thumb">${animHTML(p.k,false)}</div><div class="grow"><b class="hd ell" style="display:block">${esc(getEx(p.k).n)}</b><div class="sub">${fmtD(p.d)}</div></div><div><div class="v num">${esc(p.v)}</div><span class="chip lab ter">${p.tp}</span></div></div>`).join("")}</div>`;
  }
  x += vWeek();
  }
  if (!evolution){
  x += `<div class="h2">${I("download")} Backup</div><div class="card"><div class="sub" style="margin-bottom:12px">Os dados ficam só neste celular. Exporte de vez em quando (Drive ou WhatsApp). O backup inclui treinos, rotinas e exercícios criados.</div>
    <div class="row"><button class="btn ghost grow" id="exp">${I("download")} Exportar</button><label class="btn ghost grow" style="cursor:pointer">${I("upload")} Importar<input type="file" id="imp" accept="application/json,.json" hidden></label></div></div>`;
  }
  return x;
}
function chartSVG(pts){
  if (pts.length < 2) return `<div class="empty" style="padding:18px">O gráfico aparece a partir do 2º treino.</div>`;
  const W=340,H=170,p=18, mx=Math.max(...pts.map(q=>q.v)), mn=Math.min(...pts.map(q=>q.v)), rg=(mx-mn)||1;
  const xy = pts.map((q,i) => [p+i*(W-2*p)/(pts.length-1), H-p-(q.v-mn)/rg*(H-2*p)]), line = xy.map(a => a.join(",")).join(" ");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--pri)" stop-opacity=".3"/><stop offset="1" style="stop-color:var(--pri)" stop-opacity="0"/></linearGradient></defs>
    <polygon fill="url(#gf)" points="${xy[0][0]},${H-p} ${line} ${xy[xy.length-1][0]},${H-p}"/>
    <polyline fill="none" style="stroke:var(--pri)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${line}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"/>
    ${xy.map((a,i) => `<circle cx="${a[0]}" cy="${a[1]}" r="${i===xy.length-1?5:3.5}" style="fill:${i===xy.length-1?"var(--ter)":"var(--chartDot)"};stroke:${i===xy.length-1?"var(--ter)":"var(--pri)"}" stroke-width="2.5"/>`).join("")}
    <text x="${p}" y="${H-2}" style="fill:var(--mut2)" font-size="10">${fmtD(pts[0].d)}</text><text x="${W-p}" y="${H-2}" style="fill:var(--mut2)" font-size="10" text-anchor="end">${fmtD(pts[pts.length-1].d)}</text></svg>`;
}
function sessionCard(s){
  return `<details class="card hist"><summary class="row"><div class="grow"><b class="hd">${esc(s.nome || (planDay(s.day)||{}).nome || "Treino")}</b><div class="sub">${new Date(s.start).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})} · ${Math.round(((s.end||s.start)-s.start)/60000)} min · ${fmtN(s.vol||0,0)} kg · ${s.ex.reduce((a,e)=>a+e.sets.length,0)} séries</div></div><span class="chev">${I("chevron-right")}</span></summary>
    <div style="margin-top:10px">${s.ex.map(e => `<div class="line"><b>${esc(getEx(e.k).n)}</b>${e.workPR?" 🏆":""} · ${e.sets.map(x => (x.w ? "aq. " : "") + esc(prevText(getEx(e.k).t, x)) + (x.pr ? " 🏆" : "")).join(", ")}</div>`).join("")}
    <button class="rmset" data-del="${s.start}" style="margin-top:10px;color:var(--bad)">${I("trash")} Apagar treino</button></div></details>`;
}
function vWeek(){
  const ws = weekStart(histOff), we = addDays(ws, 7), wkS = DB.sessions.filter(s => s.start >= ws && s.start < we);
  const fR = t => new Date(t).toLocaleDateString("pt-BR",{day:"numeric",month:"short"}).replace(".","");
  const label = histOff===0 ? "Esta semana" : histOff===-1 ? "Semana passada" : `Há ${-histOff} semanas`;
  let h = `<div class="h2">${I("calendar-days")} Histórico</div><div class="weeknav"><button class="icon-btn" data-wk="-1" aria-label="Semana anterior">${I("chevron-left")}</button><div class="grow" style="text-align:center"><b class="hd">${label}</b><div class="sub">${fR(ws)} – ${fR(addDays(ws,6))} · ${wkS.length} treinos</div></div><button class="icon-btn" data-wk="1" ${histOff>=0?"disabled style='opacity:.3'":""} aria-label="Próxima semana">${I("chevron-right")}</button></div>`;
  const tk = dayKey(Date.now());
  WD.forEach((l, i) => {
    const t = addDays(ws, i), ss = wkS.filter(s => dayKey(s.start) === t), plan = DB.plan.find(d => d.wd === (i+1)%7);
    h += `<div class="dayrow${t===tk?" today":""}"><div class="dlabel"><b>${l}</b><span>${new Date(t).getDate()}</span></div><div class="grow">`;
    h += ss.length ? ss.map(sessionCard).join("") : `<div class="restday">${t===tk ? (plan ? `Hoje: ${esc(plan.nome)}` : "Descanso") : t > tk ? (plan ? `Previsto: ${esc(plan.nome)}` : "Descanso") : (plan ? `<span style="color:var(--bad)">Não treinou</span> · ${esc(plan.nome)}` : "Descanso")}</div>`;
    h += `</div></div>`;
  });
  const start = weekStart(-11), days = new Set(DB.sessions.map(s => dayKey(s.start))); let cells = "";
  for (let w=0; w<12; w++){ const off = w-11; cells += `<div class="hw${off===histOff?" sel":""}" data-hw="${off}">`; for (let i=0;i<7;i++){ const t = addDays(start, w*7+i); cells += `<i class="${days.has(t)?"on":""}${t>tk?" fut":""}"></i>`; } cells += `</div>`; }
  h += `<div class="card" style="margin-top:14px"><div class="lbl" style="margin-bottom:10px">Últimas 12 semanas · toque para abrir</div><div class="heat2">${cells}</div></div>`;
  return h;
}
function exportData(){
  const blob = new Blob([JSON.stringify({app:"fittrack",v:2,exported:Date.now(),sessions:DB.sessions,plan:DB.plan,custom:DB.custom,links:DB.links},null,1)], {type:"application/json"});
  const name = "fittrack-backup-" + new Date().toISOString().slice(0,10) + ".json", file = new File([blob], name, {type:"application/json"});
  if (navigator.canShare && navigator.canShare({files:[file]})){ navigator.share({files:[file], title:"Backup do treino"}).catch(()=>{}); return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
async function importData(file){
  try {
    const v = JSON.parse(await file.text()), arr = Array.isArray(v) ? v : v.sessions; if (!Array.isArray(arr)) throw 0;
    const have = new Set(DB.sessions.map(s => s.start)); let n = 0;
    arr.filter(s => s && s.start && Array.isArray(s.ex)).forEach(s => { if (!have.has(s.start)){ DB.sessions.push(s); n++; } });
    DB.sessions.sort((a,b) => b.start - a.start);
    if (v.custom) Object.assign(DB.custom, v.custom); if (v.links) Object.assign(DB.links, v.links);
    if (Array.isArray(v.plan) && v.plan.length && await ask("O backup tem rotinas. Substituir as rotinas atuais por elas?", "Substituir", true)) DB.plan = v.plan;
    LIB = null; save(true); render(); toast(`${n} treino(s) importado(s)`);
  } catch(e){ toast("Arquivo de backup inválido"); }
}

/* ================= perfil do usuário ================= */
const uname = () => (DB.profile && DB.profile.name) || "";
function profileSheet(first){
  const P = DB.profile || {name:"", goal:""};
  sheet(`${first ? `<div style="text-align:center;margin:6px 0 4px"><div class="logo" style="width:56px;height:56px;border-radius:18px;margin:0 auto 12px">${I("dumbbell")}</div><h3>Bem-vindo ao FitTrack</h3><div class="sub" style="margin-top:6px">Seus treinos, cargas e recordes ficam salvos neste aparelho.</div></div>` : `<h3>Seu perfil</h3>`}
    <div class="field"><label>Como quer ser chamado?</label><input id="pname" maxlength="24" value="${esc(P.name)}" placeholder="Seu nome" autocomplete="given-name"></div>
    <div class="field"><label>Objetivo</label><input id="pgoal" maxlength="48" value="${esc(P.goal)}" placeholder="Ex.: Hipertrofia + estabilidade lombar"></div>
    <button class="btn full" style="margin-top:18px" id="psave">${first ? "Começar" : "Salvar"}</button>`,
    () => { if (!DB.profile){ DB.profile = {name:"", goal:""}; save(true); } });
  $("#psave").onclick = () => {
    DB.profile = {name: $("#pname").value.trim(), goal: $("#pgoal").value.trim()};
    save(true); sheetClose = null; closeSheet(); renderKeep(); haptic(10);
  };
}

/* ================= calculadora de anilhas ================= */
const PLATES = [[25,"#b8423a",120],[20,"#2f5d8a",110],[15,"#c9a227",96],[10,"#4a7c59",82],[5,"#5f645d",64],[2.5,"#2e3230",50],[1.25,"#8a8f86",40]];
function platesFor(total, bar){
  let side = (total - bar) / 2; const out = [];
  if (!(side > 0)) return {out, rest: 0};
  for (const [p] of PLATES) while (side >= p - 1e-9){ out.push(p); side -= p; }
  return {out, rest: Math.round(side * 2 * 100) / 100};
}
function plateSheet(ei){
  const e = DB.active.ex[ei], cur = e.sets.find(s => !s.done) || e.sets[e.sets.length-1];
  const bar0 = DB.bar ?? 20;
  sheet(`<h3>Calculadora de anilhas</h3><div class="sub" style="margin-top:4px">${esc(getEx(e.k).n)} · carga total, barra incluída</div>
    <div class="row" style="gap:10px;align-items:flex-end"><div class="field grow"><label>Carga total (kg)</label><input id="pkg" class="num" inputmode="decimal" value="${esc((cur && cur.kg) || "")}" placeholder="60"></div>
    <div class="field" style="width:130px"><label>Barra</label><select id="pbar">${[20,15,10,0].map(v => `<option value="${v}" ${v===bar0?"selected":""}>${v ? v+" kg" : "Sem barra"}</option>`).join("")}</select></div></div>
    <div id="pout"></div><button class="btn full" style="margin-top:14px" data-close>Fechar</button>`);
  const draw = () => {
    const total = num($("#pkg").value) || 0, bar = +$("#pbar").value, {out, rest} = platesFor(total, bar), col = Object.fromEntries(PLATES.map(p => [p[0], p]));
    const pl = (arr, rev) => (rev ? [...arr].reverse() : arr).map((p, i) => `<div class="plate" style="height:${col[p][2]}px;background:${col[p][1]};animation-delay:${(rev ? arr.length-1-i : i)*45}ms">${fmtN(p,2)}</div>`).join("");
    let h = `<div class="plates">${pl(out, true)}<div class="sleeve"></div><div class="pbar"></div><div class="sleeve"></div>${pl(out, false)}</div>`;
    if (!total) h += `<div class="sub" style="text-align:center">Digite a carga total para ver as anilhas de cada lado.</div>`;
    else if (total <= bar) h += `<div class="sub" style="text-align:center">Só a barra já dá ${fmtN(bar,1)} kg.</div>`;
    else {
      const grp = {}; out.forEach(p => grp[p] = (grp[p]||0) + 1);
      h += `<div class="sub" style="text-align:center;margin-bottom:8px">Em cada lado:</div><div class="plist">${Object.keys(grp).sort((a,b) => b-a).map(p => `<span class="chip">${grp[p]} × ${fmtN(+p,2)} kg</span>`).join("") || `<span class="chip">nenhuma</span>`}</div>`;
      if (rest > 0) h += `<div class="sub" style="text-align:center;margin-top:10px;color:var(--bad)">Faltam ${fmtN(rest,2)} kg para fechar com anilhas padrão.</div>`;
    }
    $("#pout").innerHTML = h;
  };
  $("#pkg").oninput = draw; $("#pbar").onchange = () => { DB.bar = +$("#pbar").value; save(); draw(); };
  draw();
}

/* ================= cartão para compartilhar o treino ================= */
function bestLine(e){
  const X = getEx(e.k), sets = e.sets.filter(x => !x.w); if (!sets.length) return "";
  let b = sets[0];
  if (X.t === "w") sets.forEach(x => { if (e1rm(num(x.kg)||0, num(x.reps)||0) > e1rm(num(b.kg)||0, num(b.reps)||0)) b = x; });
  return prevText(X.t, b);
}
async function shareSession(s, prs, n){
  try { await document.fonts.ready; } catch(e){}
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const rr = (X, Y, w, h, r, fill) => { x.beginPath(); x.moveTo(X+r, Y); x.arcTo(X+w, Y, X+w, Y+h, r); x.arcTo(X+w, Y+h, X, Y+h, r); x.arcTo(X, Y+h, X, Y, r); x.arcTo(X, Y, X+w, Y, r); x.closePath(); x.fillStyle = fill; x.fill(); };
  const HD = "Literata, Georgia, serif", UI = '"Nunito Sans", system-ui, sans-serif';
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#f5f4ef"); g.addColorStop(1, "#efe5d3"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "rgba(196,166,106,.20)"; x.beginPath(); x.arc(W-120, 120, 300, 0, Math.PI*2); x.fill();
  x.fillStyle = "rgba(74,124,89,.10)"; x.beginPath(); x.arc(80, H-60, 260, 0, Math.PI*2); x.fill();
  rr(80, 90, 76, 76, 24, "#4a7c59"); x.fillStyle = "#fff"; x.font = `800 38px ${UI}`; x.textAlign = "center"; x.fillText("F", 118, 142); x.textAlign = "left";
  x.fillStyle = "#2e3230"; x.font = `700 40px ${HD}`; x.fillText("FitTrack", 176, 124);
  x.fillStyle = "#6b6f68"; x.font = `700 24px ${UI}`; x.fillText(fmtDL(s.start).toUpperCase(), 176, 158);
  x.fillStyle = "#705c30"; x.font = `800 26px ${UI}`; x.fillText("TREINO CONCLUÍDO", 80, 272);
  x.fillStyle = "#2e3230"; x.font = `700 78px ${HD}`;
  const words = String(s.nome || "Treino").split(" "); let line = "", y = 360; const lines = [];
  words.forEach(w => { const t = line ? line + " " + w : w; if (x.measureText(t).width > W - 160 && line){ lines.push(line); line = w; } else line = t; }); lines.push(line);
  lines.slice(0, 2).forEach(l => { x.fillText(l, 80, y); y += 90; });
  const stats = [["Duração", fmtT((s.end - s.start)/1000)], ["Volume", fmtN(s.vol, 0) + " kg"], ["Séries", String(n)], ["Recordes", String(prs.length)]];
  const tw = (W - 160 - 24) / 2; y += 10;
  stats.forEach(([l, v], i) => {
    const X = 80 + (i % 2) * (tw + 24), Y = y + Math.floor(i / 2) * 170;
    rr(X, Y, tw, 146, 32, "#ffffff"); x.fillStyle = "#6b6f68"; x.font = `700 24px ${UI}`; x.fillText(l.toUpperCase(), X + 32, Y + 50);
    x.fillStyle = i === 3 && prs.length ? "#705c30" : "#2e3230"; x.font = `700 58px ${HD}`; x.fillText(v, X + 32, Y + 115);
  });
  y += 2 * 170 + 30;
  x.fillStyle = "#2e3230"; x.font = `700 34px ${HD}`; x.fillText("Destaques", 80, y); y += 24;
  const prKeys = new Set(prs.map(p => p[0]));
  s.ex.slice(0, 5).forEach(e => {
    y += 62; const nm = getEx(e.k).n, best = bestLine(e);
    x.fillStyle = prKeys.has(e.k) ? "#705c30" : "#4a7c59"; x.beginPath(); x.arc(94, y - 10, 8, 0, Math.PI*2); x.fill();
    x.fillStyle = "#2e3230"; x.font = `700 32px ${UI}`; let t = nm; while (x.measureText(t).width > 560 && t.length > 4) t = t.slice(0, -2); if (t !== nm) t = t.trimEnd() + "…"; x.fillText(t, 120, y);
    x.fillStyle = "#6b6f68"; x.font = `600 30px ${UI}`; x.textAlign = "right"; x.fillText((prKeys.has(e.k) ? "🏆 " : "") + best, W - 80, y); x.textAlign = "left";
  });
  x.fillStyle = "#9a9e94"; x.font = `600 24px ${UI}`; x.fillText("Feito com FitTrack", 80, H - 70);
  const blob = await new Promise(r => c.toBlob(r, "image/png")); if (!blob) return toast("Não foi possível gerar a imagem");
  const file = new File([blob], "treino-" + new Date(s.start).toISOString().slice(0,10) + ".png", {type:"image/png"});
  if (navigator.canShare && navigator.canShare({files:[file]})){ navigator.share({files:[file], title:"Meu treino"}).catch(() => {}); return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast("Imagem salva");
}

/* ================= sheets, diálogos, toast, confete ================= */
let sheetClose = null;
function sheet(html, onClose){
  const had = !!$("#ov");
  closeSheet(true, true);
  sheetClose = onClose || null;
  const ov = document.createElement("div"); ov.className = "ov"; ov.id = "ov";
  ov.innerHTML = `<div class="sheet"><div class="grab"></div>${html}</div>`;
  ov.addEventListener("click", ev => {
    if (ev.target === ov || ev.target.closest("[data-close]")) return closeSheet();
    let el;
    if ((el = ev.target.closest("[data-info]"))) return info(el.dataset.info);
    if ((el = ev.target.closest("[data-start]"))) return startWorkout(el.dataset.start);
  });
  const sh = ov.querySelector(".sheet"); let y0 = null, dy = 0;
  sh.addEventListener("touchstart", e => { if (sh.scrollTop <= 0){ y0 = e.touches[0].clientY; dy = 0; } }, {passive:true});
  sh.addEventListener("touchmove", e => { if (y0 === null) return; dy = e.touches[0].clientY - y0; if (dy > 0){ sh.style.transform = `translateY(${dy}px)`; sh.style.transition = "none"; } }, {passive:true});
  sh.addEventListener("touchend", () => { if (y0 === null) return; sh.style.transition = "transform .3s var(--ease)"; if (dy > 110) closeSheet(); else sh.style.transform = ""; y0 = null; });
  document.body.appendChild(ov);
  if (!had){ try { history.pushState({k:"sheet"}, ""); } catch(e){} }
}
function closeSheet(instant, keepHistory){
  const ov = $("#ov"); if (!ov) return;
  const f = sheetClose; sheetClose = null; if (f) f();
  if (!keepHistory && history.state && history.state.k === "sheet"){ ignorePop++; history.back(); }
  else if (keepHistory === true && instant && history.state && history.state.k === "sheet" && !document.querySelector(".ov + .ov")) { /* trocado por outro sheet ou navegação: mantém a entrada */ }
  if (instant){ ov.remove(); return; }
  ov.id = ""; ov.classList.add("out"); setTimeout(() => ov.remove(), 230);
}
function ask(msg, ok, positive){
  return new Promise(res => {
    sheet(`<p style="font-size:17px;font-weight:600;margin:6px 0 20px;letter-spacing:-.01em">${esc(msg)}</p>
      <div class="row"><button class="btn ghost grow" data-close>Cancelar</button><button class="btn grow" id="dok" style="${positive?"":"background:var(--bad);color:#fff;box-shadow:none"}">${esc(ok)}</button></div>`, () => res(false));
    $("#dok").onclick = () => { sheetClose = null; closeSheet(); res(true); };
  });
}
function toast(msg){ document.querySelectorAll(".toast").forEach(t => t.remove()); const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2400); }
function confetti(n){
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas"); c.id = "confetti"; document.body.appendChild(c);
  const dpr = devicePixelRatio || 1, W = c.width = innerWidth*dpr, H = c.height = innerHeight*dpr, x = c.getContext("2d");
  const cols = ["#4a7c59","#78a886","#c4a66a","#705c30"];
  const ps = Array.from({length:n}, () => ({x:W/2+(Math.random()-.5)*W*.3, y:H*.35, vx:(Math.random()-.5)*16*dpr, vy:(-Math.random()*16-6)*dpr, s:(Math.random()*6+4)*dpr, r:Math.random()*6, vr:(Math.random()-.5)*.3, c:cols[Math.floor(Math.random()*cols.length)]}));
  let f = 0; (function loop(){ x.clearRect(0,0,W,H); ps.forEach(p => { p.vy += .45*dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); x.restore(); }); if (++f < 140) requestAnimationFrame(loop); else c.remove(); })();
}

/* ================= eventos ================= */
$("#app").addEventListener("click", async ev => {
  const t = ev.target;
  if (tab === "workout") return onWorkoutClick(t);
  let el;
  if ((el = t.closest("[data-start]"))) return startWorkout(el.dataset.start);
  if ((el = t.closest("[data-edit]"))){ editDay = el.dataset.edit; return go("edit"); }
  if ((el = t.closest("[data-back]"))) return go("home");
  if ((el = t.closest("[data-go]"))){ if (el.dataset.go === "workout") keepAwake(); return go(el.dataset.go); }
  if ((el = t.closest("[data-item]"))) return itemSheet(editDay, +el.dataset.item);
  if ((el = t.closest("[data-mv]"))){ const [i, d] = el.dataset.mv.split(":").map(Number), D = planDay(editDay), j = i + d; if (j >= 0 && j < D.items.length){ const a = D.items; [a[i], a[j]] = [a[j], a[i]]; if (a[i].sec !== a[j].sec){ const s = a[i].sec; a[i].sec = a[j].sec; a[j].sec = s; } save(); haptic(6); renderKeep(); } return; }
  if ((el = t.closest("[data-addto]"))) return openPicker({mode:"plan", day:editDay, sec:el.dataset.addto, label:`${planDay(editDay).nome} · ${SECS[el.dataset.addto][0]}`, back:"edit"});
  if ((el = t.closest("[data-pickback]"))){ const b = picker && picker.back; picker = null; tab = b || "home"; render(); return; }
  if ((el = t.closest("[data-lib]"))){ if (picker) return pickExercise(el.dataset.lib); return exSheet(el.dataset.lib); }
  if ((el = t.closest("[data-folder]"))){ libFolder = el.dataset.folder; libN = 60; haptic(6); document.querySelectorAll(".fchip").forEach(b => b.classList.toggle("on", b === el)); refreshLib(); return; }
  if (t.closest("#libmore")){ libN += 80; refreshLib(); return; }
  if (t.closest("#newex")) return newExerciseSheet();
  if ((el = t.closest("[data-prsel]"))){ prSel = el.dataset.prsel; return renderKeep(); }
  if ((el = t.closest("[data-wk]"))){ const n = histOff + (+el.dataset.wk); if (n <= 0){ histOff = n; renderKeep(); } return; }
  if ((el = t.closest("[data-hw]"))){ histOff = +el.dataset.hw; return renderKeep(); }
  if ((el = t.closest("[data-del]"))){ const st = +el.dataset.del; if (await ask("Apagar este treino do histórico?", "Apagar")){ DB.sessions = DB.sessions.filter(s => s.start !== st); save(true); renderKeep(); } return; }
  if (t.closest("#exp")) return exportData();
  if ((el = t.closest("[data-theme-set]"))){ setTheme(el.dataset.themeSet); haptic(6); document.querySelectorAll("[data-theme-set]").forEach(b => { b.classList.toggle("on", b === el); b.setAttribute("aria-pressed", String(b === el)); }); return; }
  if (t.closest("[data-editprof]")) return profileSheet(false);
  if (t.closest("#newday")){ const id = "R" + Date.now().toString(36); DB.plan.push({id, wd:"", dia:"", nome:"Nova rotina", tag:"Treino", items:[]}); save(true); editDay = id; return go("edit"); }
  if (t.closest("#delday")){ const d = planDay(editDay); if (await ask(`Excluir a rotina ${d.nome}? O histórico continua salvo.`, "Excluir")){ DB.plan = DB.plan.filter(x => x !== d); save(true); go("home"); } return; }
  if (t.closest("#resetplan")){ if (await ask("Substituir todas as rotinas pelas 5 originais? O histórico continua salvo.", "Restaurar")){ DB.plan = defaultPlan(); save(true); go("home"); toast("Rotinas restauradas"); } return; }
});
$("#app").addEventListener("change", ev => {
  const t = ev.target;
  if (t.id === "imp" && t.files[0]) return importData(t.files[0]);
  if (tab === "edit"){ const d = planDay(editDay); if (t.id === "dname") d.nome = t.value.trim() || "Rotina"; if (t.id === "dtag") d.tag = t.value.trim(); if (t.id === "dwd"){ d.wd = t.value === "" ? "" : +t.value; d.dia = t.value === "" ? "" : ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"][+t.value]; } save(); }
  if (t.dataset && t.dataset.in) updateProgress();
});
let libT = null;
$("#app").addEventListener("input", ev => {
  const t = ev.target;
  if (t.id === "libq"){ libQ = t.value; libN = 60; clearTimeout(libT); libT = setTimeout(refreshLib, 160); return; }
  if (tab === "workout") onInput(t);
});
$("#app").addEventListener("focusin", ev => { if (ev.target.tagName === "INPUT" && ev.target.dataset.in) setTimeout(() => { try { ev.target.select(); } catch(e){} }, 0); });
document.querySelector(".tabs").addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return; haptic(6);
  if (b.classList.contains("fab")){
    if (DB.active) return go("workout");
    const d = todayPlan() || DB.plan.find(p => p.wd > new Date().getDay()) || DB.plan[0];
    if (d) return startWorkout(d.id); return;
  }
  if (b.dataset.tab) go(b.dataset.tab);
});
setInterval(() => {
  if (!DB.active) return;
  const c = $("#clock"); if (c) c.textContent = fmtT((Date.now()-DB.active.start)/1000);
  const l = document.querySelector("[data-live]"); if (l) l.textContent = fmtT((Date.now()-DB.active.start)/1000);
}, 1000);

const launch = new URLSearchParams(location.search).get("start");
if (location.search){ try { history.replaceState(null, "", location.pathname); } catch(e){} }
initHistory();
if (DB.active){ tab = "workout"; try { history.pushState({k:"view"}, ""); } catch(e){} keepAwake(); }
render();
if (launch === "today" && !DB.active){ const d = todayPlan(); if (d) startWorkout(d.id); else toast("Hoje não há rotina marcada"); }
else if (!DB.profile && !DB.active) setTimeout(() => profileSheet(true), 450);
else if ((DB.planRev||0) < PLAN_REV && !DB.active) setTimeout(offerPlanUpdate, 600);

/* rotina nova de mobilidade e core: pergunta uma vez antes de mexer nas rotinas salvas */
async function offerPlanUpdate(){
  if (DB.active || document.querySelector(".ov")) return;
  const ok = await ask("Atualizar a mobilidade e o core das 5 rotinas com o novo bloco de core profundo? A musculação, o cardio e o histórico não mudam.", "Atualizar", true);
  DB.planRev = PLAN_REV;
  if (ok){ let n = 0; DB.plan.forEach(d => { if (refreshMobCore(d)) n++; }); save(true); renderKeep(); toast(n ? `${n} rotinas atualizadas` : "Nenhuma rotina original encontrada"); }
  else { save(true); toast("Rotinas mantidas como estavam"); }
}

/* ================= PWA: service worker + atualização ================= */
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")){
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (reloaded) return; reloaded = true; save(true); location.reload(); });
  navigator.serviceWorker.register("sw.js", {updateViaCache:"none"}).then(reg => { reg.update().catch(() => {}); }).catch(() => {});
}
