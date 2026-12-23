{
'use strict';
/* ===================== Estado ===================== */
const BETA = /\/beta\//.test(location.pathname);
const KEY = BETA ? 'forja.beta.v1' : 'forja.v1';
// La versión de prueba trabaja sobre una COPIA de tus datos: nunca escribe en los de la app normal
if (BETA && !localStorage.getItem(KEY) && localStorage.getItem('forja.v1')) { try { const d = JSON.parse(localStorage.getItem('forja.v1')); delete d.push; delete d.remind; localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
const SEED = window.FORJA_SEED;
const MEALS = [['desayuno','Desayuno'],['comida','Comida'],['merienda','Merienda'],['cena','Cena'],['snacks','Snacks']];
const DOW = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const DOW_S = ['D','L','M','X','J','V','S'];
const APPV = '55';
const ACT_TYPES = ['Carrera','Caminata','Bici','Fuerza','Natación','HIIT','Senderismo','Otro'];

const fresh = () => ({
  v: 1,
  profile: { sex: 'h', age: 30, height: 175, weight: 75, goal: 'perder' },
  goals: { kcal: 2000, p: 150, c: 200, f: 65, burnPct: 100 },
  foods: {}, recent: [], usage: {}, days: {}, store: 'mercadona', warmups: 2,
  plans: [], planWeek: {},
  exercises: SEED.exercises, routines: SEED.routines,
  routineWeek: { 1: 'r-torso', 3: 'r-pierna', 5: 'r-torso' },
  workouts: [], active: null
});
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = fresh(); }
// El curl femoral (Pierna A) se hace tumbado: técnica adaptada (solo si sigue el texto antiguo de sentado)
{ const T0 = 'Eje alineado con la rodilla, muslos y espalda fijados. Flexiona sin levantar la pelvis; vuelve en 2–3 s.', T1 = 'Tumbado boca abajo en la máquina: rodillas justo fuera del borde del banco, eje alineado con la rodilla y rodillo sobre los tobillos (por encima del talón). Cadera pegada al banco y agarra las empuñaduras. Flexiona sin despegar la pelvis ni arquear la lumbar; vuelve en 2–3 s.';
  for (const it of [...(S.routines || []).flatMap(r => r.items || []), ...((S.active && S.active.items) || [])]) if (it.tech === T0) it.tech = T1; }
// Torso B: el remo en polea pasa a remo en T con apoyo de pecho (en este gimnasio no hay polea de remo). Mismas series, reps, RIR y descanso.
if (!S.migRemoT) { S.migRemoT = 1; const TT = 'Pecho contra el apoyo y pies firmes en la plataforma. Agarre abierto en prono (palmas hacia abajo), algo más ancho que los hombros. Con los brazos estirados deja avanzar las escápulas con control; tira llevando los codos atrás y algo abiertos (unos 45° del cuerpo) hasta acercar la barra al pecho bajo, juntando las escápulas, sin despegar el pecho del apoyo ni encoger los hombros. Retorna 2 s, tira 1–2 s.';
  if (S.exercises && !S.exercises.some(x => x.id === 'p-remo-t')) S.exercises.push({ id: 'p-remo-t', name: 'Remo en T con apoyo de pecho', muscle: 'Espalda', equip: 'Máquina' });
  const swap = list => (list || []).forEach(it => { if (it.exId === 'remo-polea') { it.exId = 'p-remo-t'; it.tech = TT; } });
  (S.routines || []).filter(r => r.id === 'p-torso-b' || /torso b/i.test(r.name || '')).forEach(r => swap(r.items));
  if (S.active && (S.active.routineId === 'p-torso-b' || /torso b/i.test(S.active.name || ''))) swap(S.active.items); setTimeout(() => save(), 0); }
// Torso B: el press de banca se hace con mancuernas (mismas series, reps, RIR y descanso; técnica para mancuernas)
if (!S.migBancaM) { S.migBancaM = 1; const TB = 'Banco plano, pies firmes, glúteos en el banco y escápulas atrás y abajo. Sube las mancuernas apoyadas en los muslos y túmbate con ellas. Muñecas rectas y antebrazos verticales; codos a unos 45–60° del torso, no en cruz. Baja 2 s hasta que las mancuernas queden a los lados del pecho medio-bajo con un estiramiento cómodo; empuja arriba y un poco hacia dentro, sin chocarlas ni bloquear de golpe. Sin rebote. Al acabar, llévalas al pecho y siéntate con ellas sobre los muslos.';
  if (S.exercises && !S.exercises.some(x => x.id === 'press-banca-manc')) S.exercises.push({ id: 'press-banca-manc', name: 'Press de banca (mancuernas)', muscle: 'Pecho', equip: 'Mancuernas' });
  const swap = list => (list || []).forEach(it => { if (it.exId === 'press-banca') { it.exId = 'press-banca-manc'; it.tech = TB; } });
  (S.routines || []).filter(r => r.id === 'p-torso-b' || /torso b/i.test(r.name || '')).forEach(r => swap(r.items));
  if (S.active && (S.active.routineId === 'p-torso-b' || /torso b/i.test(S.active.name || ''))) swap(S.active.items); setTimeout(() => save(), 0); }
// Pierna B: no hay gemelo sentado en el gimnasio → gemelos de pie en la máquina (como en Pierna A). Mismas series, reps, RIR y descanso
if (!S.migGemB) { S.migGemB = 1; const TG = 'Antepié en la plataforma, rodillas casi extendidas. Baja el talón 2 s, sube alto 1–2 s, pausa 1 s. Sin rebotes.';
  if (S.exercises && !S.exercises.some(x => x.id === 'gemelos')) S.exercises.push({ id: 'gemelos', name: 'Elevación de gemelos', muscle: 'Pierna', equip: 'Máquina' });
  const swap = list => (list || []).forEach(it => { if (it.exId === 'p-gemelos-sentado') { it.exId = 'gemelos'; it.tech = TG; } });
  (S.routines || []).filter(r => r.id === 'p-pierna-b' || /pierna b/i.test(r.name || '')).forEach(r => swap(r.items));
  if (S.active && (S.active.routineId === 'p-pierna-b' || /pierna b/i.test(S.active.name || ''))) swap(S.active.items); setTimeout(() => save(), 0); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('No se pudo guardar (almacenamiento lleno o bloqueado)'); } };

/* ===================== Utilidades ===================== */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => keyOf(new Date());
const addDays = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
const r0 = n => Math.round(Number(n) || 0);
const r1 = n => Math.round((Number(n) || 0) * 10) / 10;
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const fmtDate = k => { const d = dateOf(k); if (k === todayKey()) return 'Hoy'; if (k === addDays(todayKey(), -1)) return 'Ayer'; return `${DOW[d.getDay()].slice(0, 3)} ${d.getDate()}/${d.getMonth() + 1}${d.getFullYear() !== new Date().getFullYear() ? '/' + String(d.getFullYear()).slice(2) : ''}`; };
const fmtDur = ms => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
let cur = todayKey();

function toast(msg) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2400);
}

/* ===================== Cálculos ===================== */
const dayOf = (k, create) => { if (!S.days[k] && create) S.days[k] = { meals: {}, garmin: {} }; return S.days[k] || { meals: {}, garmin: {} }; };
const foodOf = id => S.foods[id] || { name: '(alimento borrado)', kcal: 0, p: 0, c: 0, f: 0 };
const itemMacros = it => { const f = foodOf(it.fid), m = it.g / 100; return { kcal: f.kcal * m, p: f.p * m, c: f.c * m, f: f.f * m }; };
const sumM = items => items.reduce((a, it) => { const m = itemMacros(it); a.kcal += m.kcal; a.p += m.p; a.c += m.c; a.f += m.f; return a; }, { kcal: 0, p: 0, c: 0, f: 0 });
const dayItems = k => { const d = dayOf(k); return MEALS.flatMap(([m]) => d.meals[m] || []); };
const eatenOf = k => sumM(dayItems(k));
function burnOf(k) {
  const g = dayOf(k).garmin || {};
  const acts = (g.acts || []).reduce((a, x) => a + num(x.kcal), 0);
  const active = g.active !== undefined && g.active !== '' ? num(g.active) : acts;
  return { active, resting: num(g.resting), steps: num(g.steps), acts };
}
function balanceOf(k) {
  const e = eatenOf(k), b = burnOf(k);
  const bonus = b.active * (S.goals.burnPct / 100);
  const target = S.goals.kcal + bonus;
  return { e, b, bonus, target, left: target - e.kcal };
}
const planFor = k => S.plans.find(p => p.id === S.planWeek[dateOf(k).getDay()]);
const routineFor = k => S.routines.find(r => r.id === S.routineWeek[dateOf(k).getDay()]);
const exOf = id => S.exercises.find(e => e.id === id) || { name: '(ejercicio borrado)', muscle: '' };
const workoutsOn = k => S.workouts.filter(w => w.date === k);
const e1rm = (w, r) => r > 0 ? w * (1 + r / 30) : 0;
// Ejercicios que se alternan de máquina cada semana (mismas series, reps, RIR, descanso y técnica; solo cambia la máquina)
// (el remo con apoyo ya no se alterna: Torso A = máquina de discos; Torso B = remo en T, que sustituye al remo en polea)
const VARIANTS = {};
// Máquina de tu gimnasio para cada ejercicio (se ve en el entreno)
const FALLO = { 'press-hombro-manc': 'Echar el tronco atrás arqueando la lumbar y bajar con los codos abiertos hacia atrás. Bien: espalda pegada al respaldo, codos algo adelantados y bajo las muñecas (antebrazos verticales), bajando hasta la altura de las orejas.', 'x-curl-predicador': 'Echar los hombros encima del atril y dejar el codo a medias o doblar las muñecas. Bien: axilas en el borde, brazo entero apoyado, muñecas rectas y bajar hasta casi estirar el codo, controlado.', 'elev-laterales': 'Encoger los hombros (subir el trapecio) y pasar de la altura del hombro. Bien: hombros abajo y lejos de las orejas, subir solo hasta la línea del hombro.' };
const falloHtml = id => FALLO[id] ? `<p class="fallo"><b>⚠️ Fallo común:</b> ${FALLO[id]}</p>` : '';
const MACHINE = { 'jalon': 'Máquina unilateral de discos (brazos en V) · miras a los discos, rodillas bajo los rodillos · agarre lo más prono posible, agarres al pecho alto', 'p-jalon-neutro': 'Máquina de discos con barra · de espaldas a los discos · agárrate a los tacos que cuelgan (palmas enfrentadas)', 'p-remo-apoyo': 'Máquina de discos con apoyo de pecho', 'p-remo-t': 'Remo en T con apoyo de pecho · barra ancha' };
const weekNo = k => Math.floor(Math.round((dateOf(k) - new Date(2024, 0, 1)) / 864e5) / 7); // semanas de lunes a domingo (el 1-1-2024 fue lunes)
const variantOf = (id, k = cur) => { const v = VARIANTS[id]; return v ? v[((weekNo(k) % v.length) + v.length) % v.length] : null; };
function lastSetsOf(exId, skipId, date) {
  const want = date && variantOf(exId, date); // si se alterna, primero la última vez en la misma máquina
  if (want) for (let i = S.workouts.length - 1; i >= 0; i--) {
    const w = S.workouts[i]; if (w.id === skipId || variantOf(exId, w.date).k !== want.k) continue;
    const it = w.items.find(x => x.exId === exId);
    if (it && it.sets.some(s => s.done && !s.wu)) return it.sets.filter(s => s.done && !s.wu);
  }
  for (let i = S.workouts.length - 1; i >= 0; i--) {
    const w = S.workouts[i]; if (w.id === skipId) continue;
    const it = w.items.find(x => x.exId === exId);
    if (it && it.sets.some(s => s.done && !s.wu)) return it.sets.filter(s => s.done && !s.wu);
  }
  return [];
}
function weightOn(k) {
  for (let i = 0; i < 400; i++) { const d = S.days[addDays(k, -i)]; if (d && d.weight) return d.weight; }
  return S.profile.weight;
}

/* ===================== Router y chrome ===================== */
const VIEWS = {};
const DATED = ['hoy', 'dieta', 'garmin'];
const TITLES = { hoy: 'Hoy', dieta: 'Dieta', entreno: 'Entreno', garmin: 'Quemado (Garmin)', progreso: 'Progreso', ajustes: 'Ajustes' };
const viewName = () => { const h = location.hash.slice(1); return VIEWS[h] ? h : 'hoy'; };
function render() {
  const v = viewName();
  $('#title').textContent = v === 'hoy' && cur === todayKey() ? 'Forja' : TITLES[v];
  $('#datebar').innerHTML = (DATED.includes(v) ? `<button class="ghost icon" data-a="day" data-n="-1" aria-label="Día anterior">‹</button><button class="ghost sm" data-a="today">${esc(fmtDate(cur))}</button><button class="ghost icon" data-a="day" data-n="1" aria-label="Día siguiente">›</button>` : '')
    + `<button class="ghost icon" data-a="go" data-h="ajustes" aria-label="Ajustes"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>`;
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  $('#view').innerHTML = VIEWS[v]();
  afterRender.forEach(f => f()); afterRender.length = 0;
  try { window.Forja3D?.paintNow?.(); } catch (e) {} // dibujos al instante, sin parpadeo
  const m = $('#view');
  if (v + cur !== lastView) { lastView = v + cur; m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); countUp(m); clearTimeout(render.t); render.t = setTimeout(() => m.classList.remove('enter'), 700); }
  else m.classList.remove('enter'); // al pulsar algo dentro de la misma pantalla no se repite la animación de entrada
}
let lastView = '';
// Los números grandes suben de 0 a su valor al entrar en la pantalla
function countUp(root) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('[data-count]').forEach(el => { const to = +el.dataset.count, t0 = performance.now(); if (!(to > 0)) return;
    const f = t => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
const afterRender = [];
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

/* ===================== Componentes ===================== */
function ring(pct, over) {
  const C = 2 * Math.PI * 52, p = Math.max(0, Math.min(1, pct));
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="12"/>${p > 0 ? `<circle cx="60" cy="60" r="52" fill="none" stroke="${over ? '#d23b2b' : 'var(--food)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * p} ${C}"/>` : ''}</svg>`;
}
const macroBar = (lbl, val, goal, color) => `<div><div class="lbl"><span>${lbl}</span><span class="num nowrap">${r0(val)}/${r0(goal)} g</span></div><div class="bar"><i style="width:${Math.min(100, goal ? val / goal * 100 : 0)}%;background:${color}"></i></div></div>`;
const itemRow = (it, meal, i) => { const f = foodOf(it.fid), m = itemMacros(it); return `<li><div class="t"><b>${esc(f.name)}</b><span>${r0(it.g)} g${f.brand ? ' · ' + esc(f.brand) : ''} · P ${r0(m.p)} · C ${r0(m.c)} · G ${r0(m.f)}</span></div><span class="num nowrap">${r0(m.kcal)} kcal</span><button class="ghost icon" data-a="editItem" data-m="${meal}" data-i="${i}" aria-label="Editar">✎</button></li>`; };

/* ===================== Vista: Hoy ===================== */
VIEWS.hoy = () => {
  const B = balanceOf(cur), g = S.goals, over = B.left < 0;
  const rt = routineFor(cur), done = workoutsOn(cur), plan = planFor(cur);
  const planKcal = plan ? sumM(MEALS.flatMap(([m]) => plan.meals[m] || [])).kcal : 0;
  const w0 = addDays(cur, -dateOf(cur).getDay() + 1 - (dateOf(cur).getDay() === 0 ? 7 : 0));
  const week = [...Array(7)].map((_, i) => { const k = addDays(w0, i), d = dateOf(k), r = routineFor(k), wk = workoutsOn(k).length;
    return `<div class="${k === todayKey() ? 'today' : ''}"><b>${DOW_S[d.getDay()]}</b>${wk ? '<span style="color:var(--ok)">✓</span>' : r ? esc(r.name.slice(0, 6)) : '·'}</div>`; }).join('');
  return `${cur === todayKey() ? streakCard() : ''}
  <section class="card">
    <div class="hero">
      <div class="ring">${ring(B.e.kcal / B.target, over)}<div class="mid"><span class="big">${r0(Math.abs(B.left))}</span><span class="mute small">${over ? 'kcal de más' : 'kcal restantes'}</span></div></div>
      <div class="eq">
        <div><span>Objetivo base</span><b>${r0(g.kcal)}</b></div>
        <div><span><i class="dot" style="background:var(--fire)"></i>Garmin activas${S.goals.burnPct < 100 ? ` (${S.goals.burnPct}%)` : ''}</span><b>+${r0(B.bonus)}</b></div>
        <div><span><i class="dot" style="background:var(--food)"></i>Comido</span><b>−${r0(B.e.kcal)}</b></div>
        <div class="tot"><span>${over ? 'Te pasas' : 'Te quedan'}</span><b style="color:${over ? '#d23b2b' : 'var(--ok)'}">${r0(B.left)}</b></div>
      </div>
    </div>
    <div class="macros">${macroBar('Proteína', B.e.p, g.p, 'var(--p)')}${macroBar('Carbos', B.e.c, g.c, 'var(--c)')}${macroBar('Grasa', B.e.f, g.f, 'var(--f)')}</div>
  </section>
  <div class="grid2">
    <button class="food" data-a="addFood">+ Comida</button>
    <button class="pri" data-a="go" data-h="garmin">+ Garmin</button>
  </div>
  <h2>Entreno de ${cur === todayKey() ? 'hoy' : esc(fmtDate(cur).toLowerCase())}</h2>
  <section class="card">
    ${done.length ? done.map(w => `<div class="row"><span class="tag" style="background:var(--ok);color:#fff">Hecho</span><div class="grow"><b>${esc(w.name)}</b><div class="mute small">${fmtDur(w.end - w.start)} · ${r0(volOf(w))} kg de volumen</div></div><button class="sm" data-a="showWk" data-id="${w.id}">Ver</button></div>`).join('')
      : rt ? `<div class="row"><div class="grow"><b>${esc(rt.name)}</b><div class="mute small">${rt.items.length} ejercicios · ${rt.items.reduce((a, x) => a + num(x.sets), 0)} series</div></div><button class="pri" data-a="startWk" data-id="${rt.id}">Empezar</button></div><div class="thumbs">${rt.items.slice(0, 8).map(i => exThumb(i.exId)).join('')}</div>`
      : `<div class="row"><div class="grow mute">Descanso según tu plan semanal.</div><button class="sm" data-a="go" data-h="entreno">Entrenar igual</button></div>`}
    <div class="week" style="margin-top:12px">${week}</div>
  </section>
  <h2>Dieta</h2>
  <section class="card">
    ${plan ? `<div class="row"><div class="grow"><b>Plan: ${esc(plan.name)}</b><div class="mute small">${r0(planKcal)} kcal planificadas · llevas ${r0(B.e.kcal)}</div></div><button class="sm" data-a="go" data-h="dieta">Seguir plan</button></div>`
      : `<div class="row"><div class="grow mute">Sin plan de dieta para este día.</div><button class="sm" data-a="go" data-h="dieta">Ver dieta</button></div>`}
    <ul class="list" style="margin-top:8px">${MEALS.map(([m, n]) => { const s = sumM(dayOf(cur).meals[m] || []); return `<li><div class="t"><b>${n}</b></div><span class="num">${r0(s.kcal)} kcal</span></li>`; }).join('')}</ul>
  </section>
  <h2>Actividad (Garmin)</h2>
  <section class="card"><div class="grid3">
    <div><div class="mute small">Activas</div><div class="big" style="font-size:26px;color:var(--fire)">${r0(B.b.active)}</div></div>
    <div><div class="mute small">Reposo</div><div class="big" style="font-size:26px">${r0(B.b.resting) || '—'}</div></div>
    <div><div class="mute small">Pasos</div><div class="big" style="font-size:26px">${B.b.steps ? B.b.steps.toLocaleString('es') : '—'}</div></div>
  </div>${B.b.resting ? `<p class="small mute" style="margin:10px 0 0">Balance real del día: comes ${r0(B.e.kcal)} − gastas ${r0(B.b.active + B.b.resting)} = <b style="color:var(--ink)">${r0(B.e.kcal - B.b.active - B.b.resting)} kcal</b></p>` : ''}</section>`;
};
/* Racha: días seguidos cumpliendo el plan (entrenas los días que tocan; los de descanso no la rompen) */
function streakInfo() {
  const t = todayKey(), done = new Set(S.workouts.map(w => w.date)); if (S.active) done.add(S.active.date || t);
  const first = [...done].sort()[0]; if (!first) return { n: 0, best: 0, today: false, due: !!routineFor(t), first: null };
  const okDay = k => done.has(k) || !routineFor(k), today = done.has(t);
  let n = today ? 1 : 0, k = addDays(t, -1);
  while (k >= first && okDay(k)) { n++; k = addDays(k, -1); }
  let best = 0, c = 0; for (let d = first; d < t; d = addDays(d, 1)) { if (okDay(d)) best = Math.max(best, ++c); else c = 0; }
  return { n, best: Math.max(best, n), today, due: !!routineFor(t) && !today, first };
}
const FLAME = `<svg class="flame" viewBox="0 0 64 80" aria-hidden="true"><defs><linearGradient id="fg1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3d00"/><stop offset=".6" stop-color="#ff8a1f"/><stop offset="1" stop-color="#ffd166"/></linearGradient><linearGradient id="fg2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb000"/><stop offset="1" stop-color="#fff3c4"/></linearGradient></defs>
  <path class="f1" fill="url(#fg1)" d="M32 78C14 78 4 66 4 51c0-13 8-21 13-30 2 7 6 11 10 13C26 20 31 9 40 2c-1 12 6 19 12 27 5 7 8 13 8 22 0 15-11 27-28 27z"/>
  <path class="f2" fill="url(#fg2)" d="M32 76c-9 0-15-6-15-14 0-8 6-12 9-18 1 4 3 6 6 7 0-6 3-11 7-14 0 7 3 11 6 15 2 3 3 6 3 10 0 8-7 14-16 14z"/></svg>`;
function streakCard() {
  const st = streakInfo(), t = todayKey(), mon = monOf(t), rt = routineFor(t);
  const dots = [...Array(7)].map((_, i) => { const k = addDays(mon, i), d = dateOf(k), wk = workoutsOn(k).length || (S.active && k === t), plan = routineFor(k);
    const cls = wk ? 'ok' : k > t ? (plan ? 'next' : 'rest') : k === t ? (plan ? 'due' : 'rest') : plan ? 'miss' : 'rest';
    return `<div class="sd ${cls}${k === t ? ' now' : ''}"><i>${wk ? '✓' : cls === 'miss' ? '✕' : cls === 'rest' ? '·' : ''}</i><span>${DOW_S[d.getDay()]}</span></div>`; }).join('');
  const msg = st.today ? '¡Hoy cumplido! Mañana más 💪' : st.due ? `Hoy toca <b>${esc(rt.name)}</b>: entrena para no perderla` : 'Hoy toca descanso: la racha sigue';
  return `<section class="card streak${st.due ? ' due' : ''}"><div class="row">${FLAME}<div class="grow"><div><b class="big num" data-count="${st.n}">${st.n}</b> <b>${st.n === 1 ? 'día' : 'días'} de racha</b></div><div class="small mute">${msg}</div>${st.best > st.n ? `<div class="small mute">Tu mejor racha: ${st.best} días</div>` : ''}</div></div><div class="sdots">${dots}</div></section>`;
}
const volOf = w => w.items.reduce((a, it) => a + it.sets.filter(s => s.done && !s.wu).reduce((b, s) => b + num(s.w) * (s.m === 'U' ? 2 : 1) * num(s.r), 0), 0);

/* ===================== Vista: Dieta ===================== */
VIEWS.dieta = () => {
  const d = dayOf(cur), plan = planFor(cur), B = balanceOf(cur);
  const meals = MEALS.map(([m, n]) => {
    const items = d.meals[m] || [], s = sumM(items);
    const ghosts = plan ? (plan.meals[m] || []).map((it, i) => ({ it, i })).filter(({ i }) => !items.some(x => x.plan === `${plan.id}:${m}:${i}`)) : [];
    return `<section class="card"><div class="mealhead"><h3>${n}</h3><span class="num mute">${r0(s.kcal)} kcal</span>${ghosts.length > 1 ? `<button class="sm" data-a="eatAll" data-m="${m}">✓ Todo el plan</button>` : ''}${!items.length && !ghosts.length && (dayOf(addDays(cur, -1)).meals[m] || []).length ? `<button class="sm" data-a="copyYday" data-m="${m}">↺ Como ayer</button>` : ''}<button class="sm food" data-a="addFood" data-m="${m}">+</button></div>
      <ul class="list">${items.map((it, i) => itemRow(it, m, i)).join('')}
      ${ghosts.map(({ it, i }) => { const f = foodOf(it.fid), mm = itemMacros(it); return `<li class="plan"><div class="t"><b>${esc(f.name)}</b><span>${r0(it.g)} g · ${r0(mm.kcal)} kcal</span></div><button class="sm" data-a="eatPlan" data-m="${m}" data-i="${i}" aria-label="Marcar como comido">✓ Comido</button></li>`; }).join('')}
      ${!items.length && !ghosts.length ? '<li class="empty">Nada todavía.</li>' : ''}</ul></section>`;
  }).join('');
  return `<section class="card"><div class="row"><div class="grow"><div class="mute small">Comido / objetivo</div><div class="big" style="font-size:28px">${r0(B.e.kcal)} <span class="mute" style="font-size:18px">/ ${r0(B.target)} kcal</span></div></div><span class="tag ${B.left < 0 ? 'fire' : 'food'}">${B.left < 0 ? 'Te pasas ' + r0(-B.left) : 'Quedan ' + r0(B.left)}</span></div>
    <div class="macros">${macroBar('Proteína', B.e.p, S.goals.p, 'var(--p)')}${macroBar('Carbos', B.e.c, S.goals.c, 'var(--c)')}${macroBar('Grasa', B.e.f, S.goals.f, 'var(--f)')}</div></section>
  ${meals}
  <h2>Mi plan de dieta</h2>
  <section class="card">
    <p class="small mute" style="margin-top:0">Guarda un día modelo como plan y asígnalo a los días de la semana. Lo planificado aparece en cada comida para marcarlo como comido con un toque.</p>
    <ul class="list">${S.plans.map(p => `<li><div class="t"><b>${esc(p.name)}</b><span>${r0(sumM(MEALS.flatMap(([m]) => p.meals[m] || [])).kcal)} kcal</span></div><button class="sm" data-a="applyPlan" data-id="${p.id}">Cargar en este día</button><button class="ghost icon danger" data-a="delPlan" data-id="${p.id}" aria-label="Borrar plan">✕</button></li>`).join('') || '<li class="empty">Aún no tienes planes.</li>'}</ul>
    <button style="width:100%;margin-top:8px" data-a="savePlan">Guardar ${esc(fmtDate(cur).toLowerCase())} como plan</button>
    ${S.plans.length ? `<label class="f">Plan por día de la semana</label><div class="grid2">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label class="small">${DOW[i]}<select data-i="planWeek" data-d="${i}"><option value="">—</option>${S.plans.map(p => `<option value="${p.id}" ${S.planWeek[i] === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`).join('')}</div>` : ''}
  </section>
  <h2>Mis alimentos</h2>
  <section class="card"><div class="grid2"><button data-a="newFood">+ Alimento</button><button data-a="newRecipe">+ Receta / plato</button></div>
    <ul class="list" style="margin-top:8px">${myFoods().map(f => mineRow(f)).join('') || '<li class="empty">Crea alimentos que no estén en la base de datos (tus tortitas, el menú del bar…) o recetas con varios ingredientes.</li>'}</ul></section>`;
};

/* ===================== Hoja (modal) ===================== */
let sheetClose = null;
function sheet(title, html, mount) {
  const wasOpen = !!sheetClose; closeSheet();
  const s = document.createElement('div'); s.className = 'scrim' + (wasOpen ? ' noanim' : '');
  s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sh"><h2>${esc(title)}</h2><button class="ghost icon" data-a="close" aria-label="Cerrar">✕</button></div><div class="sb">${html}</div></div>`;
  s.addEventListener('click', e => { if (e.target === s) closeSheet(); });
  document.body.appendChild(s); document.body.style.overflow = 'hidden';
  sheetClose = () => { s.remove(); document.body.style.overflow = ''; };
  mount && mount($('.sb', s));
  return $('.sb', s);
}
function closeSheet() { stopScan(); if (sheetClose) { sheetClose(); sheetClose = null; } }

/* ===================== Alimentos: búsqueda Open Food Facts ===================== */
const OFF_FIELDS = 'code,product_name,product_name_es,brands,nutriments,serving_quantity';
function offToFood(p) {
  const n = p.nutriments || {};
  const kcal = n['energy-kcal_100g'] ?? (n['energy_100g'] ? n['energy_100g'] / 4.184 : null);
  if (kcal == null || (!kcal && !n.proteins_100g && !n.carbohydrates_100g && !n.fat_100g)) return null;
  return { id: 'off:' + p.code, code: p.code, src: 'off', name: (p.product_name_es || p.product_name || 'Sin nombre').trim(), brand: brandOf(p.brands),
    kcal: r1(kcal), p: r1(n.proteins_100g), c: r1(n.carbohydrates_100g), f: r1(n.fat_100g), serving: num(p.serving_quantity) || 0 };
}
function brandOf(b) {
  let t = (Array.isArray(b) ? b[0] : String(b || '').split(',')[0]) || '';
  t = t.replace(/^[a-z]{2}:/, '').replace(/-/g, ' ').trim();
  return t && t === t.toLowerCase() ? t.replace(/(^|\s)\S/g, c => c.toUpperCase()) : t;
}
// Buscador nuevo de Open Food Facts (search-a-licious). El antiguo (cgi/search.pl) ya no responde.
async function offQuery(q) {
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=30&langs=es&fields=${OFF_FIELDS}`;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error('OFF ' + r.status); return ((await r.json()).hits || []).map(offToFood).filter(Boolean); }
  finally { clearTimeout(t); }
}
const STORES = {
  mercadona: { name: 'Mercadona', brands: ['hacendado', 'mercadona'], stores: ['mercadona'] },
  carrefour: { name: 'Carrefour', brands: ['carrefour'], stores: ['carrefour'] },
  lidl: { name: 'Lidl', brands: [], stores: ['lidl'] },
  dia: { name: 'Dia', brands: ['dia'], stores: ['dia'] },
  alcampo: { name: 'Alcampo', brands: ['auchan', 'alcampo'], stores: ['alcampo'] },
  eroski: { name: 'Eroski', brands: ['eroski'], stores: ['eroski'] },
  consum: { name: 'Consum', brands: ['consum'], stores: ['consum'] }
};
async function offSearch(q) {
  q = q.replace(/[:"()]/g, ' ').trim();
  const st = STORES[S.store]; let mine = [];
  if (st) {
    const words = new Set([...st.brands, ...st.stores]);
    const q2 = q.split(/\s+/).filter(w => !words.has(norm(w))).join(' ') || q;
    const filter = [...st.brands.map(b => `brands:"xx:${b}"`), ...st.stores.map(x => `stores:"${x}"`)].join(' OR ');
    mine = (await offQuery(`${q2} (${filter})`).catch(() => [])).map(f => ({ ...f, store: st.name }));
    // el buscador es tolerante (une palabras con O): quedarnos con los que contienen todas las palabras
    const stem = w => w.replace(/(es|s)$/, ''), keys = norm(q2).split(/\s+/).filter(w => w.length > 2 && !['con', 'sin', 'del', 'los', 'las', 'para'].includes(w)).map(stem);
    const full = mine.filter(f => { const h = norm(f.name + ' ' + f.brand); return keys.every(k => h.includes(k)); });
    if (full.length >= 3) mine = full; else mine = [...full, ...mine.filter(f => !full.includes(f))];
    q = q2;
  }
  let list = mine.length >= 20 ? [] : await offQuery(`${q} countries:"en:spain"`).catch(e => { if (!mine.length) throw e; return []; });
  if (mine.length + list.length < 8) list = list.concat(await offQuery(q).catch(() => []));
  const seen = new Set(); return [...mine, ...list].filter(f => !seen.has(f.id) && seen.add(f.id));
}
async function offBarcode(code) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`).then(x => x.json());
  return r.status === 1 || r.product ? offToFood({ ...r.product, code }) : null;
}

let searchCache = [];
/* Memoria: alimentos vistos en Open Food Facts (para buscar sin conexión) y hábitos de uso */
const CKEY = 'forja.cache.v1';
let seen = {}; try { seen = JSON.parse(localStorage.getItem(CKEY) || '{}'); } catch (e) {}
function remember(list) {
  list.forEach(f => { seen[f.id] = { ...f, t: Date.now() }; });
  const ids = Object.keys(seen); if (ids.length > 800) ids.sort((a, b) => seen[a].t - seen[b].t).slice(0, ids.length - 800).forEach(id => delete seen[id]);
  try { localStorage.setItem(CKEY, JSON.stringify(seen)); } catch (e) {}
}
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const useScore = (id, meal) => { const u = S.usage[id]; if (!u) return 0; const days = (Date.now() - (u.t || 0)) / 864e5; return u.n + (meal ? (u.meals?.[meal] || 0) * 3 : 0) + Math.max(0, 10 - days); };
function searchLocal(q) {
  const words = norm(q).split(/\s+/).filter(Boolean), out = new Map();
  [...Object.values(S.foods), ...Object.values(seen)].forEach(f => { if (out.has(f.id) || S.foods[f.id]?.src === 'hidden') return; const h = norm(f.name + ' ' + (f.brand || '')); if (words.every(w => h.includes(w))) out.set(f.id, S.foods[f.id] || f); });
  return [...out.values()].sort((a, b) => useScore(b.id) - useScore(a.id) || a.name.length - b.name.length).slice(0, 30);
}
const suggestFor = meal => Object.keys(S.usage).filter(id => S.foods[id] && S.foods[id].src !== 'hidden').sort((a, b) => useScore(b, meal) - useScore(a, meal)).slice(0, 15).map(id => S.foods[id]);
const foodRow = (f, i, src, mine) => `<li><div class="t"><b>${esc(f.name)}</b><span>${mine && S.usage[f.id] ? `<span class="tag food">${S.usage[f.id].n}× · ${r0(S.usage[f.id].g)} g</span> ` : ''}${f.store ? `<span class="tag fire">${esc(f.store)}</span> ` : ''}${f.brand ? esc(f.brand) + ' · ' : ''}${r0(f.kcal)} kcal · P ${r0(f.p)} C ${r0(f.c)} G ${r0(f.f)} /100 g</span></div><button class="sm food" data-a="pickFood" data-src="${src}" data-i="${i}" aria-label="Elegir">+</button></li>`;
function openFoodSearch(meal) {
  meal = meal || guessMeal();
  sheet('Añadir alimento', `
    <div class="seg" id="fsTabs">${['Buscar', 'Recientes', 'Mis alimentos', 'Escanear'].map((t, i) => `<button class="${i ? '' : 'on'}" data-a="fsTab" data-t="${i}">${t}</button>`).join('')}</div>
    <label class="f" for="fsMeal">Comida</label><select id="fsMeal">${MEALS.map(([m, n]) => `<option value="${m}" ${m === meal ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <div id="fsBody" style="margin-top:12px"></div>`, () => fsTab(0));
}
function guessMeal() { const h = new Date().getHours(); return h < 11 ? 'desayuno' : h < 16 ? 'comida' : h < 19 ? 'merienda' : 'cena'; }
function fsTab(t) {
  stopScan();
  document.querySelectorAll('#fsTabs button').forEach((b, i) => b.classList.toggle('on', i === t));
  const body = $('#fsBody');
  if (t === 0) {
    body.innerHTML = `<form id="fsForm" class="row"><input id="fsQ" type="search" placeholder="Ej. yogur griego, avena, Hacendado…" autocomplete="off" enterkeyhint="search"><button class="food">Buscar</button></form><p class="small mute" id="fsMsg"></p><ul class="list" id="fsRes"></ul><button style="width:100%;margin-top:10px" data-a="newFood" data-add="1" id="fsNew">¿No lo encuentras? Créalo</button>`;
    let deb = null, seq = 0;
    const show = (local, online, msg) => {
      searchCache = [...local, ...online];
      $('#fsMsg').textContent = msg;
      $('#fsRes').innerHTML = (local.length ? `<li class="small mute" style="padding-bottom:2px">${$('#fsQ').value.trim() ? 'Tuyos y ya vistos' : 'Lo que sueles tomar en ' + MEALS.find(([m]) => m === $('#fsMeal').value)[1].toLowerCase()}</li>` : '')
        + local.map((f, i) => foodRow(f, i, 'search', true)).join('')
        + (online.length ? `<li class="small mute" style="padding-bottom:2px">Open Food Facts${STORES[S.store] ? ' · primero ' + STORES[S.store].name : ''}</li>` : '')
        + online.map((f, i) => foodRow(f, local.length + i, 'search')).join('');
    };
    const run = async (online) => {
      if (!$('#fsQ')) return; const q = $('#fsQ').value.trim(), my = ++seq;
      if (!q) return show(suggestFor($('#fsMeal').value), [], S.recent.length ? 'Forja aprende de lo que apuntas: aquí salen tus habituales.' : 'Escribe para buscar en Open Food Facts. Lo que uses se queda guardado y saldrá primero.');
      const local = searchLocal(q);
      if (!online || q.length < 3) return show(local, [], local.length ? 'Pulsa Buscar para ver más en Open Food Facts.' : 'Sigue escribiendo…');
      show(local, [], 'Buscando en Open Food Facts…');
      try { const ids = new Set(local.map(f => f.id)); const res = (await offSearch(q)).filter(f => !ids.has(f.id)); if (my !== seq) return; remember(res);
        show(local, res, local.length + res.length ? `${local.length + res.length} resultados · valores por 100 g` : 'Sin resultados. Prueba otra palabra o crea el alimento.'); }
      catch (err) { if (my === seq) show(local, [], navigator.onLine === false ? 'Sin conexión a internet: te enseño solo lo que Forja ya conoce.' : 'Open Food Facts no responde ahora mismo: te enseño lo que Forja ya conoce. Prueba en un rato.'); }
    };
    $('#fsQ').addEventListener('input', () => { const q = $('#fsQ').value.trim(); $('#fsNew').textContent = q ? `+ Crear «${q}»` : '¿No lo encuentras? Créalo'; $('#fsNew').dataset.name = q; clearTimeout(deb); run(false); deb = setTimeout(() => run(true), 700); });
    $('#fsForm').addEventListener('submit', e => { e.preventDefault(); clearTimeout(deb); run(true); });
    $('#fsMeal').onchange = () => run(false);
    run(false);
    setTimeout(() => $('#fsQ')?.focus(), 50);
  } else if (t === 1) {
    const list = S.recent.map(id => S.foods[id]).filter(Boolean);
    body.innerHTML = list.length ? `<ul class="list">${list.map((f, i) => foodRow(f, i, 'recent')).join('')}</ul>` : '<p class="empty">Aquí aparecerán los alimentos que vayas usando.</p>';
  } else if (t === 2) {
    body.innerHTML = `<div class="grid2"><button data-a="newFood" data-add="1">+ Alimento</button><button data-a="newRecipe">+ Receta / plato</button></div><ul class="list" style="margin-top:8px">${myFoods().map((f, i) => mineRow(f, i)).join('') || '<li class="empty">Todavía no has creado alimentos.</li>'}</ul>`;
  } else {
    body.innerHTML = `<div id="scanBox"></div><form id="bcForm" class="row" style="margin-top:10px"><input id="bcIn" inputmode="numeric" placeholder="Código de barras (EAN)"><button class="food">Buscar</button></form><p class="small mute" id="bcMsg"></p>`;
    $('#bcForm').addEventListener('submit', e => { e.preventDefault(); lookupCode($('#bcIn').value.trim()); });
    startScan();
  }
}
const myFoods = () => Object.values(S.foods).filter(f => f.src === 'mine').sort((a, b) => a.name.localeCompare(b.name));
const mineRow = (f, i) => `<li><div class="t"><b>${esc(f.name)}</b><span>${f.recipe ? '<span class="tag food">Receta</span> ' : ''}${r0(f.kcal)} kcal/100 g${f.serving ? ` · ración ${r0(f.serving)} g = ${r0(f.kcal * f.serving / 100)} kcal` : ''}</span></div><button class="ghost icon" data-a="editFood" data-id="${esc(f.id)}" aria-label="Editar">✎</button>${i !== undefined ? `<button class="sm food" data-a="pickFood" data-src="mine" data-i="${i}" aria-label="Añadir">+</button>` : ''}</li>`;
const fsList = src => src === 'search' ? searchCache : src === 'recent' ? S.recent.map(id => S.foods[id]).filter(Boolean) : myFoods();
async function lookupCode(code) {
  if (!/^\d{6,14}$/.test(code)) { $('#bcMsg').textContent = 'Escribe un código numérico válido.'; return; }
  const known = Object.values(S.foods).find(f => f.code === code) || Object.values(seen).find(f => f.code === code);
  if (known) return qtySheet(known, $('#fsMeal')?.value);
  $('#bcMsg').textContent = 'Buscando ' + code + '…';
  try { const f = await offBarcode(code); if (f) remember([f]); if (f) qtySheet(f, $('#fsMeal')?.value); else { $('#bcMsg').innerHTML = `Producto no encontrado o sin calorías en Open Food Facts.<button class="food" style="width:100%;margin-top:8px" data-a="newFood" data-add="1" data-code="${esc(code)}">Crear con este código</button>`; } }
  catch (e) { $('#bcMsg').textContent = 'Sin conexión con Open Food Facts.'; }
}
let scan = null;
async function startScan() {
  const box = $('#scanBox');
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) { box.innerHTML = '<p class="small mute">Tu navegador no puede leer códigos con la cámara (pasa en iPhone). Escribe el número que aparece bajo el código de barras.</p>'; return; }
  try {
    const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    box.innerHTML = '<video class="scan" playsinline muted></video><p class="small mute">Apunta al código de barras…</p>';
    const v = $('video', box); v.srcObject = stream; await v.play();
    scan = { stream, on: true };
    const loop = async () => { if (!scan?.on) return; try { const c = await det.detect(v); if (c[0]) { const code = c[0].rawValue; stopScan(); navigator.vibrate?.(60); $('#bcIn').value = code; return lookupCode(code); } } catch (e) {} setTimeout(loop, 250); };
    loop();
  } catch (e) { box.innerHTML = '<p class="small mute">No se pudo abrir la cámara. Escribe el código a mano.</p>'; }
}
function stopScan() { if (scan) { scan.on = false; scan.stream.getTracks().forEach(t => t.stop()); scan = null; } }

/* Cantidad y edición */
function qtySheet(food, meal, edit) {
  const g0 = edit ? edit.g : (S.usage[food.id]?.g || food.serving || 100);
  sheet(edit ? 'Editar cantidad' : 'Cantidad', `
    <h3>${esc(food.name)}</h3><p class="small mute" style="margin:2px 0 10px">${food.brand ? esc(food.brand) + ' · ' : ''}${r0(food.kcal)} kcal / 100 g</p>
    <label class="f" for="qG">Gramos</label><input id="qG" type="number" inputmode="decimal" min="0" step="1" value="${g0}">
    <div class="seg" style="margin-top:8px">${[food.serving ? [food.serving, 'Porción ' + food.serving + ' g'] : null, [50, '50 g'], [100, '100 g'], [150, '150 g'], [200, '200 g']].filter(Boolean).map(([g, l]) => `<button data-a="qSet" data-g="${g}">${esc(l)}</button>`).join('')}</div>
    <label class="f" for="qM">Comida</label><select id="qM">${MEALS.map(([m, n]) => `<option value="${m}" ${m === meal ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <div class="card" style="margin-top:12px" id="qPrev"></div>
    <div class="row">${edit ? '<button class="danger" data-a="qDel">Quitar</button>' : ''}<button class="food grow" data-a="qOk">${edit ? 'Guardar' : 'Añadir'}</button></div>`, b => {
      const upd = () => { const g = num($('#qG').value), k = g / 100;
        $('#qPrev').innerHTML = `<div class="grid3" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div><div class="mute small">kcal</div><b class="num">${r0(food.kcal * k)}</b></div><div><div class="mute small">Prot.</div><b class="num">${r1(food.p * k)}</b></div><div><div class="mute small">Carb.</div><b class="num">${r1(food.c * k)}</b></div><div><div class="mute small">Grasa</div><b class="num">${r1(food.f * k)}</b></div></div>`; };
      $('#qG').addEventListener('input', upd); upd();
      qCtx = { food, edit };
    });
}
let qCtx = null;
function addItem(food, meal, g, plan) {
  S.foods[food.id] = food;
  S.recent = [food.id, ...S.recent.filter(x => x !== food.id)].slice(0, 40);
  const u = S.usage[food.id] ||= { n: 0, g: g, meals: {} }; u.n++; u.g = g; u.t = Date.now(); u.meals[meal] = (u.meals[meal] || 0) + 1;
  const d = dayOf(cur, true); (d.meals[meal] ||= []).push(plan ? { fid: food.id, g, plan } : { fid: food.id, g });
  save();
}

/* Alimento propio */
function newFoodSheet(f, o = {}) {
  f = f || {}; const editing = !!f.id;
  const field = (n, l, v, req) => `<label class="f">${l}<input name="${n}" type="number" step="any" min="0" inputmode="decimal" ${req ? 'required' : ''} value="${v ?? ''}"></label>`;
  sheet(editing ? 'Editar alimento' : 'Crear alimento', `<form id="nf">
    <label class="f">Nombre<input name="name" required value="${esc(f.name || o.name || '')}" placeholder="Ej. Tortilla de patata de mi madre"></label>
    <div class="grid2"><label class="f">Marca (opcional)<input name="brand" value="${esc(f.brand)}"></label><label class="f">Código de barras (opcional)<input name="code" inputmode="numeric" value="${esc(f.code || o.code || '')}"></label></div>
    <label class="f">Los valores de la etiqueta son…</label>
    <div class="seg" id="nfBasis"><button type="button" class="on" data-b="100">Por 100 g</button><button type="button" data-b="por">Por ración / unidad</button></div>
    <div id="nfPor" hidden><label class="f">¿Cuántos gramos pesa esa ración o unidad?<input name="portion" type="number" step="any" min="0" inputmode="decimal" placeholder="Ej. 30"></label></div>
    <div class="grid2">${field('kcal', 'Kcal', f.kcal, true)}${field('p', 'Proteína (g)', f.p)}${field('c', 'Carbohidratos (g)', f.c)}${field('f', 'Grasa (g)', f.f)}${field('fib', 'Fibra (g)', f.fib)}${field('sug', 'Azúcares (g)', f.sug)}</div>
    <label class="f">Ración habitual en gramos (opcional)<input name="serving" type="number" step="any" min="0" inputmode="decimal" value="${f.serving || ''}" placeholder="Se propondrá al añadirlo"></label>
    <button class="food" style="width:100%;margin-top:14px">${o.add || o.meal ? 'Guardar y añadir' : 'Guardar'}</button>
    ${editing ? '<button type="button" class="ghost danger" style="width:100%;margin-top:6px" data-a="delFood" data-id="' + esc(f.id) + '">Borrar alimento</button>' : ''}</form>`, () => {
      let basis = '100';
      $('#nfBasis').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; basis = b.dataset.b;
        $('#nfBasis').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('#nfPor').hidden = basis !== 'por'; $('#nfPor input').required = basis === 'por'; });
      $('#nf').addEventListener('submit', e => { e.preventDefault(); const fd = new FormData(e.target);
        const por = num(fd.get('portion')), k = basis === 'por' && por ? 100 / por : 1, v = n => r1(num(fd.get(n)) * k);
        const food = { ...f, id: f.id || 'my:' + uid(), src: 'mine', name: fd.get('name').trim(), brand: fd.get('brand').trim(), code: fd.get('code').trim(),
          kcal: v('kcal'), p: v('p'), c: v('c'), f: v('f'), fib: v('fib'), sug: v('sug'), serving: num(fd.get('serving')) || (basis === 'por' ? por : 0) };
        S.foods[food.id] = food; save(); toast(editing ? 'Alimento actualizado' : 'Alimento creado');
        if (o.add || o.meal) qtySheet(food, o.meal || $('#fsMeal')?.value || guessMeal()); else { closeSheet(); render(); } });
    });
}

/* Recetas: varios ingredientes → un alimento por 100 g */
let rc = null;
function recipeSheet(f) {
  rc = f && f.recipe ? { id: f.id, name: f.name, servings: f.recipe.servings, cooked: f.recipe.cooked || '', items: f.recipe.items.map(x => ({ fid: x.fid, g: x.g })) }
    : { id: 'rc:' + uid(), name: '', servings: 1, cooked: '', items: [] };
  drawRecipe();
}
function recipeTotals() { const m = sumM(rc.items), raw = rc.items.reduce((a, x) => a + num(x.g), 0), w = num(rc.cooked) || raw; return { m, raw, w }; }
function drawRecipe() {
  const T = recipeTotals(), sv = Math.max(1, num(rc.servings));
  sheet('Receta / plato', `<label class="f">Nombre<input id="rcName" value="${esc(rc.name)}" placeholder="Ej. Lentejas con chorizo"></label>
    <h3 style="margin-top:14px">Ingredientes</h3>
    <ul class="list">${rc.items.map((x, i) => `<li><div class="t"><b>${esc(foodOf(x.fid).name)}</b><span>${r0(itemMacros(x).kcal)} kcal</span></div><input style="width:84px" data-i="rcg" data-n="${i}" type="number" inputmode="decimal" value="${x.g}" aria-label="Gramos"><span class="small mute">g</span><button class="ghost icon danger" data-a="rcDel" data-n="${i}" aria-label="Quitar">✕</button></li>`).join('') || '<li class="empty">Busca y añade ingredientes abajo.</li>'}</ul>
    <form id="rcF" class="row" style="margin-top:8px"><input id="rcQ" type="search" placeholder="Añadir ingrediente (arroz, aceite…)"><button class="food">Buscar</button></form>
    <ul class="list" id="rcRes"></ul>
    <div class="grid2"><label class="f">Raciones que salen<input id="rcSv" type="number" min="1" inputmode="numeric" value="${esc(rc.servings)}"></label><label class="f">Peso final cocinado (g, opcional)<input id="rcCk" type="number" inputmode="decimal" value="${esc(rc.cooked)}" placeholder="${r0(T.raw)}"></label></div>
    <div class="card" style="margin-top:12px"><div class="grid2"><div><div class="mute small">Total receta</div><b class="num">${r0(T.m.kcal)} kcal · ${r0(T.w)} g</b></div><div><div class="mute small">Por ración (${r0(T.w / sv)} g)</div><b class="num">${r0(T.m.kcal / sv)} kcal</b><div class="small mute">P ${r0(T.m.p / sv)} · C ${r0(T.m.c / sv)} · G ${r0(T.m.f / sv)}</div></div></div></div>
    <div class="row">${S.foods[rc.id] ? '<button class="ghost danger" data-a="delFood" data-id="' + esc(rc.id) + '">Borrar</button>' : ''}<button class="food grow" data-a="rcSave">Guardar receta</button></div>`, () => {
      $('#rcName').addEventListener('input', e => rc.name = e.target.value);
      $('#rcSv').addEventListener('change', e => { rc.servings = num(e.target.value) || 1; drawRecipe(); });
      $('#rcCk').addEventListener('change', e => { rc.cooked = num(e.target.value) || ''; drawRecipe(); });
      const showRes = list => { rcRes = list; $('#rcRes').innerHTML = list.map((f, i) => `<li><div class="t"><b>${esc(f.name)}</b><span>${f.brand ? esc(f.brand) + ' · ' : ''}${r0(f.kcal)} kcal/100 g</span></div><button class="sm food" data-a="rcAdd" data-i="${i}">+</button></li>`).join(''); };
      $('#rcQ').addEventListener('input', e => showRes(e.target.value.trim() ? searchLocal(e.target.value).slice(0, 8) : []));
      $('#rcF').addEventListener('submit', async e => { e.preventDefault(); const q = $('#rcQ').value.trim(); if (!q) return; const local = searchLocal(q);
        showRes(local); try { const ids = new Set(local.map(f => f.id)), res = (await offSearch(q)).filter(f => !ids.has(f.id)); remember(res); showRes([...local, ...res].slice(0, 25)); } catch (err) { toast('Sin conexión: solo alimentos conocidos'); } });
    });
}
let rcRes = [];

/* ===================== Vista: Entreno ===================== */
VIEWS.entreno = () => {
  if (S.active) return workoutView();
  const hist = S.workouts.slice(-20).reverse();
  return `
  <button class="pri" style="width:100%" data-a="startWk" data-id="">Entreno vacío</button>
  <h2>Mis rutinas</h2>
  ${S.routines.map(r => `<section class="card"><div class="row"><div class="grow"><h3>${esc(r.name)}</h3><div class="mute small">${r.items.map(i => esc(exOf(i.exId).name)).join(' · ')}</div></div></div>
    <div class="thumbs">${r.items.slice(0, 8).map(i => exThumb(i.exId)).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="sm" data-a="editRt" data-id="${r.id}">Editar</button><span class="grow"></span><button class="pri sm" data-a="startWk" data-id="${r.id}">Empezar</button></div></section>`).join('')}
  <button style="width:100%" data-a="editRt" data-id="">+ Nueva rutina</button>
  <h2>Plan semanal</h2>
  <section class="card"><div class="grid2">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label class="small">${DOW[i]}<select data-i="rtWeek" data-d="${i}"><option value="">Descanso</option>${S.routines.map(r => `<option value="${r.id}" ${S.routineWeek[i] === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>`).join('')}</div></section>
  <h2>Historial</h2>
  <section class="card"><ul class="list">${hist.map(w => `<li><div class="t"><b>${esc(w.name)}</b><span>${esc(fmtDate(w.date))} · ${fmtDur(w.end - w.start)} · ${w.items.reduce((a, i) => a + i.sets.filter(s => s.done && !s.wu).length, 0)} series · ${r0(volOf(w)).toLocaleString('es')} kg</span></div><button class="sm" data-a="showWk" data-id="${w.id}">Ver</button></li>`).join('') || '<li class="empty">Tus entrenos aparecerán aquí.</li>'}</ul>${S.workouts.length > 20 ? `<p class="small mute">Mostrando los 20 últimos de ${S.workouts.length}.</p>` : ''}</section>
  <h2>Traer tu historial de Hevy</h2>
  <section class="card"><p class="small mute" style="margin-top:0">En Hevy: <b>Perfil → ⚙ Ajustes → Exportar e importar datos → Exportar entrenamientos</b>. Te da un archivo .csv; súbelo aquí. Forja tendrá tus pesos anteriores y tus récords, y podrás convertir cualquier entreno en rutina.</p>
    <label class="btn" for="hevyF" style="width:100%;cursor:pointer">Importar CSV de Hevy</label><input id="hevyF" type="file" accept=".csv,text/csv" hidden><p class="small mute" id="hevyMsg"></p>
    ${S.workouts.some(w => w.hevy) ? `<button style="width:100%;margin-top:8px" data-a="hevyRoutines">Crear mis rutinas a partir de Hevy</button><p class="small mute">Usa el último entreno de cada tipo (${esc([...new Set(S.workouts.filter(w => w.hevy).map(w => w.name))].join(', '))}) y elige tus días de la semana según cuándo sueles entrenar.</p>` : ''}</section>`;
};
/* Series de aproximación (calentamiento): no cuentan para volumen, récords ni "Anterior" */
const WU_PCT = { 1: [.6], 2: [.5, .75], 3: [.4, .6, .8] }, WU_REPS = { 1: [8], 2: [10, 5], 3: [10, 6, 3] };
const r25 = v => Math.round(v / 2.5) * 2.5;
// Pone (o ajusta) las series de aproximación en el entreno en curso si aún no se han hecho
function syncWarmups(force) {
  const A = S.active; if (!A) return;
  A.items.forEach(it => {
    if (it.wuOk && !force) return; it.wuOk = true;
    const wu = it.sets.filter(x => x.wu); if (wu.some(x => x.done) || (!wu.length && it.sets.some(x => x.done))) return;
    if (!force && wu.length) return;
    it.sets = [...wuSets(it.exId, A.routineId, it.wu), ...it.sets.filter(x => !x.wu)];
  });
  save();
}
// custom: aproximaciones propias del ejercicio en la rutina, [[% del peso, reps], ...] (0 = máquina sin discos)
function wuSets(exId, rid, custom) {
  const ex = exOf(exId), n = num(S.warmups);
  if (n && Array.isArray(custom) && custom.length) return custom.map(() => ({ w: '', r: '', done: false, wu: true }));
  if (!n || ['p-estabilidad', 'p-movilidad', 'p-bici'].includes(rid) || ['Cardio', 'Movilidad', 'Core'].includes(ex.muscle) || ex.equip === 'Peso corporal') return [];
  return [...Array(n)].map(() => ({ w: '', r: '', done: false, wu: true }));
}
// Descanso tras aproximación: la última antes de las efectivas 1:35, las anteriores 40 s
function wuRest(it, k) { const n = it.sets.filter(x => x.wu).length, i = it.sets.slice(0, k).filter(x => x.wu).length; return i >= n - 1 ? 95 : 40; }
// Última vez que hiciste el ejercicio: fecha, cómo contaste el peso (U/S) y las series
function lastWkOf(exId, skipId) {
  for (let i = S.workouts.length - 1; i >= 0; i--) {
    const w = S.workouts[i]; if (w.id === skipId) continue;
    const it = w.items.find(x => x.exId === exId), sets = it ? it.sets.filter(x => x.done && !x.wu) : [];
    if (sets.length) return { w, it, sets };
  }
  return null;
}
function lastTxt(exId, skipId) {
  const L = lastWkOf(exId, skipId); if (!L) return '<div class="lastwk mute small">Primera vez con este ejercicio: elige U o S.</div>';
  const m = L.it.m || (L.sets.filter(x => x.m).pop() || {}).m || '';
  const how = m === 'U' ? '<b class="lwm">U · por lado</b>' : m === 'S' ? '<b class="lwm">S · sumado</b>' : '<b class="lwm none">sin marcar U/S</b>';
  return `<div class="lastwk small">Última vez (${fmtDate(L.w.date)}): ${how} · <span class="mute">${L.sets.map(x => r1(num(x.w)) + '×' + x.r).join(' · ')} kg</span></div>`;
}
// U/S de una serie: lo que marcaste; si no, lo de la serie anterior o lo de la última vez
// U/S del ejercicio: lo que marcaste hoy; si no, lo de la última vez
const itM = (it, prev) => it.m || ((prev || []).filter(x => x.m).pop() || {}).m || '';
function setInfo(it, k, prev) {
  const s = it.sets[k], nwu = it.sets.filter(x => x.wu).length;
  if (s.wu) {
    const first = it.sets.find(x => !x.wu), base = num(first?.w) || num(prev[0]?.w), c = Array.isArray(it.wu) && it.wu[k];
    const pct = c ? num(c[0]) : (WU_PCT[nwu] || WU_PCT[2])[k] ?? .6, reps = c ? c[1] : (WU_REPS[nwu] || WU_REPS[2])[k] ?? 5;
    if (!pct) return { wu: true, label: 'C' + (k + 1), prevTxt: 'sin discos', wPh: '0', rPh: String(reps) };
    return { wu: true, label: 'C' + (k + 1), prevTxt: Math.round(pct * 100) + ' %', wPh: base ? String(r25(base * pct)) : '', rPh: String(reps) };
  }
  const m = k - nwu, p = prev[m];
  return { wu: false, label: String(m + 1), prevTxt: p ? r1(p.w) + mk(p) + '×' + p.r : '—', wPh: p ? String(r1(p.w)) : '', rPh: p ? String(p.r) : String(it.reps || '').split('-').pop() };
}
/* Recordatorio de doble progresión (arriba de cada entreno) */
const PROG_HTML = `<details class="card small prog" open><summary style="cursor:pointer"><b>Cómo progresar</b> <span class="mute">· doble progresión</span></summary>
  <ul style="margin:8px 0 0;padding-left:18px;display:grid;gap:4px">
    <li>Trabaja <b>dentro del rango</b> (p. ej. 8–12). Las reps pueden bajar de una serie a otra: <b>10/9/8</b> es un entreno perfecto.</li>
    <li><b>Para la serie al llegar al RIR</b> indicado, aunque sea en 6, 8 o 10 reps. No pares en 8 o 10 por costumbre si aún te queda mucha fuerza.</li>
    <li>¿Haces 10 y podrías hacer 4 más? <b>Sigue hasta el RIR</b> y sube el peso en la siguiente serie o sesión.</li>
    <li>¿No llegas al mínimo del rango con el RIR? <b>Baja el peso.</b></li>
    <li><b>Sube peso</b> cuando hagas el máximo del rango en todas las series respetando el RIR (12/12/12). Al subir, es normal volver a 9/8/8.</li>
  </ul>
  <div class="scroll" style="margin-top:8px"><table class="sets" style="min-width:320px"><tbody>
    <tr><td class="mute">S1 · 25 kg</td><td>10</td><td>9</td><td>8</td></tr>
    <tr><td class="mute">S2 · 25 kg</td><td>11</td><td>10</td><td>9</td></tr>
    <tr><td class="mute">S3 · 25 kg</td><td>12</td><td>11</td><td>10</td></tr>
    <tr><td class="mute">S4 · 25 kg</td><td><b>12</b></td><td><b>12</b></td><td><b>12</b></td></tr>
    <tr><td style="color:var(--ok)">S5 · 27,5 kg ↑</td><td>9</td><td>8</td><td>8</td></tr>
  </tbody></table></div>
  <button class="ghost sm" data-a="hideProg" style="margin-top:6px">No mostrar más</button>
</details>`;
const topOf = reps => { const m = String(reps || '').match(/(\d+)\s*$/) || String(reps || '').match(/-(\d+)/); return m ? +m[1] : 0; };
function stepFor(exId) {
  const ex = exOf(exId), n = norm(ex.name);
  if (ex.equip === 'Peso corporal') return 'más reps, una pausa arriba o algo de lastre';
  if (/mancuerna/.test(n) || ex.equip === 'Mancuernas') return '+1–2 kg por mancuerna';
  if (/rumano|peso muerto/.test(n)) return '+2,5–5 kg';
  if (/barra|banca|hip thrust|predicador/.test(n)) return '+1–2,5 kg';
  return 'el menor salto de la máquina';
}
function progHint(it, prev) {
  const top = topOf(it.reps), eff = it.sets.filter(s => !s.wu).length;
  if (!top || !prev.length) return '';
  if (prev.length < eff) return '';
  if (prev.slice(0, eff).every(s => num(s.r) >= top))
    return `<div class="small" style="color:var(--ok);font-weight:600;margin-top:2px">↑ La última vez hiciste ${top} en todas: sube peso (${stepFor(it.exId)})</div>`;
  return '';
}
function workoutView() {
  const A = S.active;
  const sets = A.items.reduce((a, i) => a + i.sets.filter(s => s.done && !s.wu).length, 0);
  afterRender.push(tickClock);
  const total = A.items.reduce((a, i) => a + i.sets.filter(s => !s.wu).length, 0), hl = muscleLevels(A.items);
  return `<div class="wkhead"><div class="row"><div class="grow"><h3>${esc(A.name)}</h3></div><button class="pri" data-a="finishWk">Terminar</button></div>
    <div class="wkstats"><div><span>Duración</span><b id="clock" class="num">0:00</b></div><div><span>Volumen</span><b class="num">${r0(volOf(A)).toLocaleString('es')} kg</b></div><div><span>Series</span><b class="num">${sets}<small>/${total}</small></b></div>
      <button class="minimap" data-a="muscMap" aria-label="Músculos trabajados"><canvas class="fx3" data-k="map" data-view="front" data-hl='${JSON.stringify(hl)}'></canvas><canvas class="fx3" data-k="map" data-view="back" data-hl='${JSON.stringify(hl)}'></canvas></button></div>
    <div class="wkbar"><i style="width:${total ? Math.round(sets / total * 100) : 0}%"></i></div></div>
  ${S.showProg === false ? '' : PROG_HTML}
  ${A.note ? `<details class="card small"><summary style="cursor:pointer"><b>Notas de la sesión</b></summary><p style="margin:6px 0 0;white-space:pre-line">${esc(A.note)}</p></details>` : ''}
  ${A.items.map((it, e) => { const prev = lastSetsOf(it.exId, A.id, A.date); return `<section class="card ex"><div class="row">${exThumb(it.exId, A.date)}<div class="grow"><h3 data-a="exInfo" data-id="${it.exId}">${esc(exOf(it.exId).name)}</h3>${(v => v ? `<div class="varchip">Esta semana: ${esc(v.t)}</div>` : '')(variantOf(it.exId, A.date))}${MACHINE[it.exId] ? `<div class="varchip">${esc(MACHINE[it.exId])}</div>` : ''}${(m => `<div class="wmrow" role="group" aria-label="Cómo cuentas el peso"><span class="mute small">Peso:</span><button class="wm${m === 'U' ? ' on' : ''}" data-a="wmSet" data-e="${e}" data-m="U" aria-pressed="${m === 'U'}"><b>U</b> por lado</button><button class="wm${m === 'S' ? ' on' : ''}" data-a="wmSet" data-e="${e}" data-m="S" aria-pressed="${m === 'S'}"><b>S</b> sumado</button></div>`)(itM(it, prev))}${lastTxt(it.exId, A.id)}<div class="mute small">${it.reps ? 'Objetivo ' + esc(it.reps) + ' reps · ' : ''}${it.rir ? 'RIR ' + esc(it.rir) + ' · ' : ''}descanso ${restTxt(it.rest || 90)}</div>${progHint(it, prev)}</div><button class="ghost icon" data-a="exMenu" data-e="${e}" aria-label="Opciones">⋯</button></div>
    ${it.tech ? `<details class="small" style="margin-top:4px"><summary style="cursor:pointer;color:var(--mute)">Técnica</summary><p style="margin:6px 0 0">${esc(it.tech)}</p>${falloHtml(it.exId)}</details>` : ''}
    ${(n => n ? `<p class="small mute" style="margin:6px 0 0">${n === 1 ? 'C1 es de aproximación: no cuenta' : [...Array(n)].map((_, j) => 'C' + (j + 1)).join(', ').replace(/, (C\d)$/, ' y $1') + ' son de aproximación: no cuentan'} como series.</p>` : '')(it.sets.filter(x => x.wu).length)}
    <table class="sets"><thead><tr><th>Serie</th><th>Anterior</th><th>kg${(m => m ? ` <span style="font-weight:400">(${m})</span>` : '')(itM(it, prev))}</th><th>Reps</th><th></th></tr></thead><tbody>
    ${it.sets.map((s, k) => { const I = setInfo(it, k, prev); return `<tr class="${s.done ? 'done' : ''}${I.wu ? ' wu' : ''}"><td class="num" ${I.wu ? 'title="Aproximación"' : ''}>${I.label}</td><td class="prev">${esc(I.prevTxt)}</td><td><input data-i="set" data-e="${e}" data-s="${k}" data-k="w" inputmode="decimal" value="${esc(s.w)}" placeholder="${esc(I.wPh)}" aria-label="Kilos ${I.wu ? 'aproximación' : 'serie'} ${esc(I.label)}"></td><td><input data-i="set" data-e="${e}" data-s="${k}" data-k="r" inputmode="numeric" value="${esc(s.r)}" placeholder="${esc(I.rPh)}" aria-label="Repeticiones ${I.wu ? 'aproximación' : 'serie'} ${esc(I.label)}"></td><td><button class="chk" data-a="doneSet" data-e="${e}" data-s="${k}" aria-label="Serie hecha">✓</button></td></tr>`; }).join('')}
    </tbody></table><div class="row" style="margin-top:6px"><button class="sm grow" data-a="addSet" data-e="${e}">+ Serie</button>${it.sets.filter(x => !x.wu).length > 1 ? `<button class="sm ghost" data-a="delSet" data-e="${e}">− Serie</button>` : ''}</div></section>`; }).join('')}
  <button style="width:100%" data-a="pickEx" data-for="active">+ Añadir ejercicio</button>
  <button class="ghost danger" style="width:100%;margin-top:10px" data-a="discardWk">Descartar entreno</button>`;
}
const restTxt = s => s >= 120 ? `${Math.floor(s / 60)}${s % 60 ? ':' + pad(s % 60) : ''} min` : `${s} s`;
let clockInt = null;
function tickClock() { clearInterval(clockInt); const f = () => { const el = $('#clock'); if (!el || !S.active) return clearInterval(clockInt); const s = Math.floor((Date.now() - S.active.start) / 1000); el.textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`; }; f(); clockInt = setInterval(f, 1000); }

function startWorkout(rid) {
  if (S.active) { location.hash = 'entreno'; return toast('Ya tienes un entreno en marcha'); }
  const r = S.routines.find(x => x.id === rid);
  S.active = { id: uid(), routineId: rid || null, name: r ? r.name : 'Entreno libre', start: Date.now(), date: todayKey(),
    note: r?.note || '', items: r ? r.items.map(i => ({ exId: i.exId, reps: i.reps, rir: i.rir || '', tech: i.tech || exOf(i.exId).tech || '', rest: num(i.rest) || 90, ...(i.wu ? { wu: i.wu } : {}), sets: [...wuSets(i.exId, rid, i.wu), ...[...Array(Math.max(1, num(i.sets)))].map(() => ({ w: '', r: '', done: false }))] })) : [] };
  save(); location.hash = 'entreno'; render();
}

/* Temporizador de descanso */
let rest = null, actx = null, wake = null;
/* Avisos con la app cerrada: el servidor (carpeta push/, en Cloudflare) manda la notificación al acabar el descanso */
const PUSH_URL = 'https://forja-push.forja-avisos.workers.dev', PUSH_KEY = 'BH513xFHKBjvSK3x3FBt-NyAixh1sV5RL_92_WtYWBknJBDfZCbGxtzRhyOQCZK6eaXVnSqyrDpCxbrFzgbSCo0';
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function pushCall(path, extra) { if (!S.push) return Promise.resolve(false);
  return fetch(PUSH_URL + path, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sub: S.push, ...extra }) }).then(r => r.ok).catch(() => false); }
let pushDeb = null;
const pushSchedule = () => { clearTimeout(pushDeb); pushDeb = setTimeout(() => rest && pushCall('/schedule', { at: rest.end, body: rest.next || '¡A por la siguiente serie!' }), 400); };
const pushCancel = () => { clearTimeout(pushDeb); pushCall('/cancel'); };
async function pushEnable() {
  if (!pushOk()) return toast(standalone() ? 'Tu móvil no admite avisos (hace falta iOS 16.4 o más)' : 'Abre Forja desde el icono de la pantalla de inicio');
  try {
    if (await Notification.requestPermission() !== 'granted') return toast('Sin permiso: actívalo en Ajustes del iPhone → Notificaciones → Forja');
    const reg = await navigator.serviceWorker.ready, key = Uint8Array.from(atob(PUSH_KEY.replace(/-/g, '+').replace(/_/g, '/') + '='), c => c.charCodeAt(0));
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    S.push = sub.toJSON(); save(); render(); remindSync(true); toast('Avisos activados');
  } catch (e) { toast('No se pudieron activar los avisos'); }
}
// La suscripción es de ESTE móvil/instalación: si ya no existe (p. ej. reinstalaste la app y restauraste copia), se quita
async function pushCheck() {
  if (!S.push) return;
  try { if (!pushOk() || Notification.permission !== 'granted') throw 0;
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!sub) throw 0;
    if (sub.endpoint !== S.push.endpoint) { S.push = sub.toJSON(); save(); }
    return true;
  } catch (e) { S.push = null; save(); if (viewName() === 'ajustes') render(); toast('Vuelve a activar los avisos del descanso (Ajustes)'); }
}
async function pushDisable() { pushCancel(); await pushCall('/remind', { on: false }); try { const reg = await navigator.serviceWorker.ready; (await reg.pushManager.getSubscription())?.unsubscribe(); } catch (e) {} S.push = null; save(); render(); }
// Recordatorios diarios a las 10:00 y 17:00: el servidor solo conoce tu plan semanal (nombres de rutina), la racha y si ya entrenaste hoy
let remT = null;
function remindSync(now) { clearTimeout(remT); remT = setTimeout(() => {
  if (!S.push) return; const on = S.remind !== false;
  const st = streakInfo(), plan = {}; for (let d = 0; d < 7; d++) { const r = S.routines.find(x => x.id === S.routineWeek[d]); plan[d] = r ? r.name.slice(0, 40) : ''; }
  pushCall('/remind', on ? { on: true, plan, streak: st.n, asOf: todayKey(), todayDone: st.today, hours: [10, 17], tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid' } : { on: false }); }, now ? 0 : 1500); }
function pushCard() {
  const on = !!S.push;
  return `<section class="card"><h3>Aviso al acabar el descanso</h3>
    <p class="small mute">Te llega una notificación (suena y vibra como cualquier otra) aunque tengas la app cerrada o el móvil bloqueado.${!on && !standalone() ? ' <b>Abre Forja desde el icono de la pantalla de inicio para activarlo.</b>' : ''}</p>
    ${on ? `<p class="small" style="color:var(--ok);font-weight:600">✓ Activados en este móvil</p><div class="grid2"><button data-a="pushTest">Probar descanso (10 s)</button><button data-a="pushTestR">Probar racha (ya)</button></div><div class="grid2" style="margin-top:8px"><button data-a="pushRenew">Reactivar avisos</button><button data-a="pushOff">Desactivar</button></div><p class="small mute" id="pushMsg"></p>
      <p class="small mute" style="margin:6px 0 0">Permiso del iPhone: <b>${pushOk() ? ({ granted: 'concedido', denied: 'denegado', default: 'sin pedir' })[Notification.permission] || Notification.permission : 'no disponible'}</b> · Abierta desde el icono: <b>${standalone() ? 'sí' : 'no'}</b></p>`
      : `<button class="pri" style="width:100%" data-a="pushOn">Activar avisos</button>`}
    <h3 style="margin-top:16px">🔥 Recordatorios para no perder la racha</h3>
    <p class="small mute" style="margin:4px 0 8px">Los días que toca entrenar: a las <b>10:00</b> («Hoy toca Torso A») y a las <b>17:00</b> si aún no has entrenado. Los días de descanso y cuando ya has entrenado, no molesta.</p>
    ${on ? `<label class="f">Recordatorios<select data-i="remind"><option value="1" ${S.remind !== false ? 'selected' : ''}>Activados (10:00 y 17:00)</option><option value="0" ${S.remind === false ? 'selected' : ''}>Desactivados</option></select></label>` : '<p class="small mute">Activa primero los avisos de arriba.</p>'}
    <label class="f">Sonido del pitido<select data-i="sound">${Object.entries(SOUNDS).map(([k, v]) => `<option value="${k}" ${(S.sound || 'clasico') === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label>
    <p class="small mute" style="margin:4px 0 8px">Al elegir uno suena para que lo oigas. Los 3 últimos segundos hacen un «tic» con el mismo estilo.</p>
    <label class="f">Pitido final con el móvil en silencio<select data-i="loudRest"><option value="0" ${!S.loudRest ? 'selected' : ''}>No (respeta el silencio)</option><option value="1" ${S.loudRest ? 'selected' : ''}>Sí, que suene igual</option></select></label>
    <p class="small mute" style="margin:4px 0 0">Si lo activas, puede que tu música (Spotify…) se pause al sonar el pitido. Pruébalo y elige.</p>
    <button style="width:100%;margin-top:8px" data-a="beepTest">🔊 Probar pitido</button></section>`;
}
// iPhone solo deja sonar si el audio se "desbloquea" con un toque: lo hacemos al marcar la serie
// Sonido en modo silencio: en iPhone el audio de <audio> suena aunque esté en silencio (el de Web Audio no).
// Contrapartida: al sonar puede pausar la música de otra app. Por eso es opcional (Ajustes).
let loudEl = null, loudReady = false;
// Sonidos para elegir. Cada nota: [frecuencia, empieza (s), dura (s)]. w = forma de onda; dec = suena como campana (se apaga poco a poco)
const SOUNDS = {
  clasico: { name: 'Clásico (3 pitidos + agudo)', w: 'square', tick: 784, n: [[1046, 0, .22], [1046, .3, .22], [1046, .6, .22], [1568, .9, .5]] },
  campana: { name: 'Campana (ding-dong)', w: 'sine', dec: 1, tick: 1318, n: [[1318, 0, .9], [988, .45, 1.1]] },
  suave: { name: 'Suave (tres notas que suben)', w: 'triangle', dec: 1, tick: 880, n: [[784, 0, .45], [988, .2, .45], [1175, .4, .45], [1568, .6, .8]] },
  reloj: { name: 'Reloj deportivo (bip-bip rápido)', w: 'square', tick: 2093, n: [[2093, 0, .08], [2093, .14, .08], [2093, .45, .08], [2093, .59, .08], [2093, .9, .08], [2093, 1.04, .08]] },
  alarma: { name: 'Alarma (sube y baja, fuerte)', w: 'sawtooth', tick: 880, n: [[880, 0, .18], [660, .2, .18], [880, .4, .18], [660, .6, .18], [880, .8, .18], [660, 1, .3]] },
  arcade: { name: 'Videojuego (¡nivel superado!)', w: 'square', tick: 1046, n: [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1046, .3, .1], [784, .42, .1], [1046, .52, .45]] }
};
const snd = () => SOUNDS[S.sound] || SOUNDS.clasico;
const wave = (w, x) => w === 'sine' ? Math.sin(x) : w === 'triangle' ? 2 / Math.PI * Math.asin(Math.sin(x)) : w === 'sawtooth' ? 2 * ((x / (2 * Math.PI)) % 1) - 1 : Math.sign(Math.sin(x));
function beepWav() {
  const sd = snd(), sr = 22050, end = Math.max(...sd.n.map(([, at, d]) => at + d)) + .05, n = Math.round(sr * end), pcm = new Int16Array(n), A = sd.w === 'sine' || sd.w === 'triangle' ? 16000 : 8000;
  sd.n.forEach(([f, at, dur]) => { const a = Math.round(at * sr), b = Math.round((at + dur) * sr);
    for (let i = a; i < b && i < n; i++) { const t = (i - a) / sr, env = sd.dec ? Math.min(1, t / .005) * Math.exp(-4 * t / dur) : Math.min(1, t / .01, (dur - t) / .03);
      pcm[i] = Math.max(-32000, Math.min(32000, pcm[i] + wave(sd.w, 2 * Math.PI * f * t) * A * env)); } });
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  new Uint8Array(buf, 44).set(new Uint8Array(pcm.buffer)); return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
function loudUnlock() { // hay que "estrenarlo" con un toque; se hace en silencio una sola vez
  if (!S.loudRest || loudReady) return;
  try { loudEl ||= Object.assign(new Audio(beepWav()), { preload: 'auto' }); loudEl.muted = true;
    loudEl.play().then(() => { loudEl.pause(); loudEl.currentTime = 0; loudEl.muted = false; loudReady = true; }).catch(() => {}); } catch (e) {}
}
function audioUnlock() {
  loudUnlock();
  try { if (navigator.audioSession) navigator.audioSession.type = 'transient';
    actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume();
    const s = actx.createBufferSource(); s.buffer = actx.createBuffer(1, 1, 22050); s.connect(actx.destination); s.start(0); } catch (e) {}
}
function tone(f, at, dur, vol, w = 'square', dec) { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at; o.type = w; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005);
  if (dec) g.gain.exponentialRampToValueAtTime(.001, t + dur); else { g.gain.setValueAtTime(vol, t + dur - .03); g.gain.linearRampToValueAtTime(0, t + dur); }
  o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur); }
function beep(final) { try { if (!actx) return; if (actx.state !== 'running') actx.resume();
  if (final) { if (S.loudRest && loudReady) {
      // 'playback' = el iPhone lo deja sonar aunque esté en silencio; después volvemos al modo normal
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      loudEl.currentTime = 0; loudEl.play().catch(() => {});
      setTimeout(() => { try { if (navigator.audioSession) navigator.audioSession.type = 'transient'; } catch (e) {} }, 2500); return; }
    const sd = snd(), v = sd.w === 'sine' || sd.w === 'triangle' ? .6 : .3; sd.n.forEach(([f, at, d]) => tone(f, at, d, v, sd.w, sd.dec)); } else { const sd = snd(); tone(sd.tick, 0, .09, sd.w === 'sine' || sd.w === 'triangle' ? .35 : .2, sd.w); } } catch (e) {} }
// Vibración: Android la tiene; en iPhone se intenta con el truco del interruptor (iOS 18+)
let hapEl = null;
function haptic() {
  if (navigator.vibrate && navigator.vibrate([400, 150, 400, 150, 600])) return;
  try { if (!hapEl) { hapEl = document.createElement('label'); hapEl.setAttribute('aria-hidden', 'true'); hapEl.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none';
      hapEl.innerHTML = '<input type="checkbox" switch>'; document.body.appendChild(hapEl); }
    [0, 180, 360, 540, 720].forEach(t => setTimeout(() => hapEl.click(), t)); } catch (e) {}
}
async function keepAwake(on) { try { if (on && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } else if (!on && wake) { await wake.release(); wake = null; } } catch (e) {} }
let nextTxt = '';
// Texto del aviso: nunca nombra las aproximaciones (C1, C2), que a veces te saltas
function nextUp(e) { const A = S.active, it = A.items[e], k = it.sets.findIndex(x => !x.done && !x.wu);
  if (k >= 0) return `Siguiente: ${exOf(it.exId).name} · serie ${setInfo(it, k, []).label}`;
  const n = A.items.find((x, j) => j > e && x.sets.some(y => !y.done && !y.wu)); return n ? `Siguiente: ${exOf(n.exId).name}` : '¡Último descanso!'; }
function startRest(sec, keepEnd) {
  stopRest(true); rest = { end: keepEnd || Date.now() + sec * 1000, last: null, next: nextTxt };
  if (!keepEnd) pushSchedule();
  if (S.active) { S.active.restEnd = rest.end; save(); }
  const el = document.createElement('div'); el.className = 'timer'; el.id = 'timer';
  el.innerHTML = `<span class="mute small" style="color:inherit;opacity:.7" id="tLbl">Descanso</span><span class="big num" id="tLeft"></span><button class="sm" data-a="restSub" aria-label="Quitar 15 segundos">−15</button><button class="sm" data-a="restAdd" aria-label="Añadir 15 segundos">+15</button><button class="sm" data-a="restStop">Saltar</button>`;
  document.body.appendChild(el); keepAwake(true);
  rest.int = setInterval(restTick, 250); restTick();
}
function restTick() {
  if (!rest) return; const l = Math.ceil((rest.end - Date.now()) / 1000);
  if (l <= 0) return restDone();
  if (l <= 3 && rest.last !== l) beep(false);
  rest.last = l; const t = $('#tLeft'); if (t) t.textContent = `${Math.floor(l / 60)}:${pad(l % 60)}`;
}
function restDone() {
  clearInterval(rest.int); rest = null; if (S.active) { delete S.active.restEnd; save(); }
  beep(true); haptic();
  const el = $('#timer'); if (!el) return;
  el.classList.add('done'); el.innerHTML = `<span class="big nowrap" style="font-size:20px">Descanso terminado</span><button class="sm" data-a="restStop">OK</button>`;
  setTimeout(() => { if (!rest) { $('#timer')?.remove(); keepAwake(false); } }, 6000);
}
function stopRest(restart) { const had = !!rest; if (rest) clearInterval(rest.int); rest = null; $('#timer')?.remove();
  if (!restart) { if (had || S.active?.restEnd) pushCancel(); if (S.active?.restEnd) { delete S.active.restEnd; save(); } keepAwake(false); } }
// Al volver a la app (o si el iPhone la recargó), el descanso sigue donde iba
function resumeRest() {
  const e = S.active?.restEnd; if (!e || rest) return;
  if (e > Date.now()) startRest(0, e); else { delete S.active.restEnd; save(); if (Date.now() - e < 10 * 60e3) toast('Tu descanso ya terminó'); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (rest) { restTick(); if (wake === null) keepAwake(true); } else resumeRest(); } });

/* Selector de ejercicios */
function exPicker(onPick) {
  const draw = q => { q = (q || '').toLowerCase(); const list = S.exercises.filter(x => (x.name + ' ' + x.muscle).toLowerCase().includes(q));
    const groups = {}; list.forEach(x => (groups[x.muscle] ||= []).push(x));
    $('#exList').innerHTML = Object.entries(groups).map(([m, xs]) => `<h3 style="margin:14px 0 4px">${esc(m)}</h3><ul class="list">${xs.map(x => `<li><div class="t"><b>${esc(x.name)}</b><span>${esc(x.equip || '')}</span></div><button class="sm" data-a="exPick" data-id="${x.id}">Añadir</button></li>`).join('')}</ul>`).join('') || '<p class="empty">Ninguno. Créalo abajo.</p>'; };
  sheet('Ejercicios', `<input id="exQ" type="search" placeholder="Buscar ejercicio o músculo"><div id="exList"></div>
    <h3 style="margin-top:18px">Crear ejercicio</h3><form id="exNew" class="grid2" style="margin-top:6px"><input name="name" placeholder="Nombre" required><input name="muscle" placeholder="Músculo (ej. Pecho)" required><button class="grow" style="grid-column:1/-1">Crear y añadir</button></form>`, () => {
      draw(''); $('#exQ').addEventListener('input', e => draw(e.target.value));
      $('#exNew').addEventListener('submit', e => { e.preventDefault(); const fd = new FormData(e.target);
        const x = { id: 'x-' + uid(), name: fd.get('name').trim(), muscle: fd.get('muscle').trim(), equip: '' }; S.exercises.push(x); save(); exPickCb(x.id); });
    });
  exPickCb = id => { closeSheet(); onPick(id); };
}
let exPickCb = null;

/* Editor de rutinas */
let rtDraft = null;
function routineEditor(id) {
  const r = S.routines.find(x => x.id === id);
  rtDraft = r ? JSON.parse(JSON.stringify(r)) : { id: 'r-' + uid(), name: 'Nueva rutina', items: [] };
  drawRt();
}
function drawRt() {
  const R = rtDraft;
  sheet('Rutina', `<label class="f" for="rtName">Nombre</label><input id="rtName" value="${esc(R.name)}">
    <ul class="list" style="margin-top:10px">${R.items.map((it, i) => `<li style="flex-wrap:wrap"><div class="t" style="flex-basis:100%"><b>${i + 1}. ${esc(exOf(it.exId).name)}</b></div>
      <label class="small grow">Series<input data-i="rt" data-n="${i}" data-k="sets" inputmode="numeric" value="${esc(it.sets)}"></label>
      <label class="small grow">Reps<input data-i="rt" data-n="${i}" data-k="reps" value="${esc(it.reps)}"></label>
      <label class="small grow">Desc. (s)<input data-i="rt" data-n="${i}" data-k="rest" inputmode="numeric" value="${esc(it.rest)}"></label>
      <button class="ghost icon" data-a="rtMove" data-n="${i}" data-d="-1" aria-label="Subir">↑</button><button class="ghost icon" data-a="rtMove" data-n="${i}" data-d="1" aria-label="Bajar">↓</button><button class="ghost icon danger" data-a="rtDelEx" data-n="${i}" aria-label="Quitar">✕</button></li>`).join('') || '<li class="empty">Añade ejercicios.</li>'}</ul>
    <button style="width:100%;margin-top:8px" data-a="pickEx" data-for="rt">+ Añadir ejercicio</button>
    <div class="row" style="margin-top:14px">${S.routines.some(x => x.id === R.id) ? '<button class="danger" data-a="rtDel">Borrar</button>' : ''}<button class="pri grow" data-a="rtSave">Guardar rutina</button></div>`, () => {
      $('#rtName').addEventListener('input', e => R.name = e.target.value); });
}

function showWorkout(id) {
  const w = S.workouts.find(x => x.id === id); if (!w) return;
  sheet(w.name, `<p class="mute small" style="margin-top:0">${esc(fmtDate(w.date))} · ${fmtDur(w.end - w.start)} · ${r0(volOf(w)).toLocaleString('es')} kg de volumen</p>
    ${w.items.map(it => `<div class="card"><h3>${esc(exOf(it.exId).name)}</h3><div class="small" style="margin-top:4px">${it.sets.filter(s => s.done).map((s, k, a) => `<span class="tag" style="margin:2px${s.wu ? ';opacity:.6' : ''}">${s.wu ? 'C' + (k + 1) : k + 1 - a.filter(x => x.wu).length}: ${r1(s.w)} kg${mk(s)} × ${s.r}</span>`).join('') || '<span class="mute">Sin series</span>'}</div></div>`).join('')}
    <button style="width:100%" data-a="wkToRt" data-id="${w.id}">Guardar como rutina</button>
    <button class="danger ghost" style="width:100%;margin-top:6px" data-a="delWk" data-id="${w.id}">Borrar entreno</button>`);
}

/* ===================== Importar de Hevy (CSV) ===================== */
const HEVY = { 'bench press (barbell)': 'press-banca', 'bench press (dumbbell)': 'press-banca-manc', 'incline bench press (dumbbell)': 'press-inclinado', 'cable fly crossovers': 'aperturas', 'chest fly (cable)': 'aperturas', 'chest dip': 'fondos', 'push up': 'flexiones',
  'pull up': 'dominadas', 'lat pulldown (cable)': 'jalon', 'bent over row (barbell)': 'remo-barra', 'dumbbell row': 'remo-manc', 'seated cable row - v grip (cable)': 'remo-polea', 'seated row (cable)': 'remo-polea', 'deadlift (barbell)': 'peso-muerto', 'face pull': 'face-pull',
  'overhead press (barbell)': 'press-militar', 'shoulder press (dumbbell)': 'press-hombro-manc', 'lateral raise (dumbbell)': 'elev-laterales', 'rear delt reverse fly (dumbbell)': 'pajaros', 'bicep curl (barbell)': 'curl-barra', 'bicep curl (dumbbell)': 'curl-manc',
  'hammer curl (dumbbell)': 'curl-martillo', 'triceps pushdown': 'triceps-polea', 'skullcrusher (barbell)': 'press-frances', 'squat (barbell)': 'sentadilla', 'goblet squat': 'sentadilla-goblet', 'leg press (machine)': 'prensa', 'lunge (dumbbell)': 'zancadas',
  'bulgarian split squat': 'bulgara', 'romanian deadlift (barbell)': 'rumano', 'leg extension (machine)': 'ext-cuadriceps', 'lying leg curl (machine)': 'curl-femoral', 'seated leg curl (machine)': 'curl-femoral', 'hip thrust (barbell)': 'hip-thrust',
  'standing calf raise (machine)': 'gemelos', 'plank': 'plancha', 'cable crunch': 'crunch-polea', 'hanging leg raise': 'elev-piernas', 'ab wheel': 'rueda',
  // Hevy exportado en español
  'press de banca (barra)': 'press-banca', 'press de banca (mancuerna)': 'press-banca-manc', 'press de banca inclinado (mancuerna)': 'press-inclinado', 'cables cruzados': 'aperturas', 'fondos': 'fondos', 'flexiones': 'flexiones',
  'dominadas': 'dominadas', 'jalon al pecho (cable)': 'jalon', 'remo inclinado (barra)': 'remo-barra', 'remo con mancuerna': 'remo-manc', 'remo sentado con agarre en v (cable)': 'remo-polea', 'peso muerto (barra)': 'peso-muerto', 'tiron a la cara': 'face-pull',
  'press militar (barra)': 'press-militar', 'press de hombros (mancuerna)': 'press-hombro-manc', 'elevacion laterales (mancuerna)': 'elev-laterales', 'curl de biceps (barra)': 'curl-barra', 'curl de biceps (mancuerna)': 'curl-manc', 'curl martillo (mancuerna)': 'curl-martillo',
  'triceps con polea': 'triceps-polea', 'sentadilla (barra)': 'sentadilla', 'press de piernas': 'prensa', 'sentadilla bulgara': 'bulgara', 'peso muerto rumano (barra)': 'rumano', 'extension de pierna': 'ext-cuadriceps', 'curl de pierna sentado': 'curl-femoral',
  'curl de piernas acostado (maquina)': 'curl-femoral', 'empuje de caderas (barra)': 'hip-thrust', 'preacher curl (barbell)': 'x-curl-predicador', 'curl predicador (barra)': 'x-curl-predicador', 'plancha': 'plancha', 'abdominal corto (maquina)': 'crunch-polea' };
function muscleGuess(n) {
  n = normEx(n);
  const R = [[/abdomin|tijera|levantamiento de piernas|plancha|crunch|core|plank/, 'Core'], [/tricep|press frances|skull|pushdown/, 'Tríceps'], [/curl de pierna|curl femoral|leg curl/, 'Pierna'], [/curl|bicep|predicador|preacher/, 'Bíceps'],
    [/abduc|aduc|cadera|gluteo|patada|hip thrust/, 'Glúteo'], [/pierna|sentadilla|zancada|gemelo|hack|presa|squat|lunge|leg|calf/, 'Pierna'], [/remo|jalon|dorsal|dominada|espalda|row|pulldown|pull up|deadlift|peso muerto/, 'Espalda'], [/hombro|lateral|frontal|tiron a la cara|face pull|militar|shoulder|delt/, 'Hombro'],
    [/pecho|banca|pec deck|mariposa|cruzado|apertura|fondos|flexion|bench|chest|fly|dip|push up/, 'Pecho']];
  return (R.find(([r]) => r.test(n)) || [0, 'Otros'])[1];
}
const normEx = t => norm(t).replace(/\s+/g, ' ').trim();
function parseCSV(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += ch; }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift().map(x => x.trim().replace(/^\ufeff/, '')); return rows.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ''])));
}
const MON = { jan: 0, ene: 0, feb: 1, mar: 2, apr: 3, abr: 3, may: 4, jun: 5, jul: 6, aug: 7, ago: 7, sep: 8, sept: 8, set: 8, oct: 9, nov: 10, dec: 11, dic: 11 };
function parseHevyDate(t) {
  t = String(t).trim(); let m = t.match(/^(\d{1,2})\s+([A-Za-zé.]+)\s+(\d{4}),?\s+(\d{1,2}):(\d{2})/);
  if (m) { const mn = norm(m[2]).replace('.', ''), mo = MON[mn.slice(0, 4)] ?? MON[mn.slice(0, 3)]; if (mo !== undefined) return new Date(+m[3], mo, +m[1], +m[4], +m[5]).getTime(); }
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); if (m) return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();
  const d = Date.parse(t); return isNaN(d) ? null : d;
}
function importHevy(text) {
  const rows = parseCSV(text);
  if (!rows.length || !('exercise_title' in rows[0])) throw new Error('No parece un CSV de entrenamientos de Hevy.');
  if (!S.exercises.some(x => x.id === 'x-curl-predicador')) S.exercises.push({ id: 'x-curl-predicador', name: 'Curl predicador (barra)', muscle: 'Bíceps', equip: 'Barra' });
  const byName = {}; S.exercises.forEach(x => byName[normEx(x.name)] = x.id);
  const exId = name => { const n = normEx(name); let id = HEVY[n] || byName[n]; if (!id) { id = 'h-' + n.replace(/[^a-z0-9]+/g, '-').slice(0, 40); S.exercises.push({ id, name: name.replace(/\s+/g, ' ').trim(), muscle: muscleGuess(name), equip: '' }); byName[n] = id; } return id; };
  const have = new Set(S.workouts.map(w => w.hevy).filter(Boolean)); const groups = new Map(), skipped = new Set();
  rows.forEach(r => { const key = r.title + '|' + r.start_time; if (have.has(key)) { skipped.add(key); return; } if (!groups.has(key)) groups.set(key, { r, rows: [] }); groups.get(key).rows.push(r); });
  let n = 0;
  groups.forEach(({ r, rows }, key) => {
    const start = parseHevyDate(r.start_time); if (!start) return; const end = parseHevyDate(r.end_time) || start + 3600e3;
    const items = [];
    rows.forEach(x => { if (norm(x.set_type) === 'warmup') return; const id = exId(x.exercise_title); let it = items.find(i => i.exId === id); if (!it) items.push(it = { exId: id, reps: '', rest: 90, sets: [] });
      const w = x.weight_kg !== undefined && x.weight_kg !== '' ? num(x.weight_kg) : num(x.weight_lbs) * 0.4536;
      const reps = num(x.reps) || num(x.duration_seconds); if (!reps && !w) return;
      it.sets.push({ w: String(r1(w)), r: reps ? String(reps) : '', done: true }); });
    items.splice(0, items.length, ...items.filter(i => i.sets.length));
    if (!items.length) return;
    S.workouts.push({ id: uid(), hevy: key, name: r.title || 'Entreno Hevy', start, end, date: keyOf(new Date(start)), items }); n++;
  });
  S.workouts.sort((a, b) => a.start - b.start); save();
  return { n, skipped: skipped.size };
}
afterRenderHook('entreno', () => {
  $('#hevyF')?.addEventListener('change', async e => { const file = e.target.files[0]; if (!file) return;
    try { const { n, skipped } = importHevy(await file.text()); render(); toast(`${n} entrenos importados de Hevy${skipped ? ` (${skipped} ya estaban)` : ''}`); }
    catch (err) { $('#hevyMsg').textContent = err.message || 'No se pudo leer el archivo.'; } });
});
function routineFromWorkout(w) {
  const items = w.items.map(it => { const rs = it.sets.filter(s => s.done && !s.wu).map(s => num(s.r)).filter(Boolean), lo = Math.min(...rs), hi = Math.max(...rs);
    return { exId: it.exId, sets: it.sets.filter(s => s.done && !s.wu).length || 3, reps: rs.length ? (lo === hi ? String(lo) : `${lo}-${hi}`) : '8-12', rest: it.rest || 90 }; });
  const r = { id: 'r-' + uid(), name: w.name, items }; S.routines.push(r); save(); return r;
}

/* ===================== Vista: Garmin ===================== */
VIEWS.garmin = () => {
  const g = dayOf(cur).garmin || {}, b = burnOf(cur);
  return `<section class="card">
    <p class="small mute" style="margin-top:0">Abre Garmin Connect → <b>Calorías</b> del día y copia aquí los números. Las <b>activas</b> son las que suman a tu objetivo (incluyen ya los entrenos que grabes con el reloj).</p>
    <div class="grid2">
      <label class="f">Calorías activas<input data-i="gar" data-k="active" type="number" inputmode="numeric" value="${esc(g.active ?? '')}" placeholder="${b.acts ? r0(b.acts) : 'ej. 650'}"></label>
      <label class="f">Calorías en reposo<input data-i="gar" data-k="resting" type="number" inputmode="numeric" value="${esc(g.resting ?? '')}" placeholder="ej. 1750"></label>
      <label class="f">Pasos<input data-i="gar" data-k="steps" type="number" inputmode="numeric" value="${esc(g.steps ?? '')}" placeholder="ej. 9500"></label>
      <div><label class="f">Total del día</label><div class="big" style="font-size:28px;padding-top:4px">${b.active + b.resting ? r0(b.active + b.resting) : '—'} <span class="small mute">kcal</span></div></div>
    </div></section>
  <h2>Actividades</h2>
  <section class="card"><ul class="list">${(g.acts || []).map((a, i) => `<li><div class="t"><b>${esc(a.type)}</b><span>${a.min ? r0(a.min) + ' min' : ''}${a.km ? ' · ' + r1(a.km) + ' km' : ''}${a.hr ? ' · ' + r0(a.hr) + ' ppm' : ''}${a.km && a.min ? ' · ' + pace(a.min, a.km) + '/km' : ''}</span></div><span class="num nowrap" style="color:var(--fire)">${r0(a.kcal)} kcal</span><button class="ghost icon danger" data-a="delAct" data-i="${i}" aria-label="Borrar">✕</button></li>`).join('') || '<li class="empty">Sin actividades este día.</li>'}</ul>
    <form id="actF" style="margin-top:8px"><div class="grid2">
      <label class="f">Tipo<select name="type">${ACT_TYPES.map(t => `<option>${t}</option>`).join('')}</select></label>
      <label class="f">Kcal<input name="kcal" type="number" inputmode="numeric" required></label>
      <label class="f">Minutos<input name="min" type="number" inputmode="decimal"></label>
      <label class="f">Km<input name="km" type="number" step="any" inputmode="decimal"></label>
      <label class="f">FC media<input name="hr" type="number" inputmode="numeric"></label>
      <div style="display:flex;align-items:flex-end"><button class="pri" style="width:100%">+ Añadir</button></div>
    </div></form>
    <p class="small mute">Si no rellenas “Calorías activas”, se usa la suma de estas actividades.</p></section>`;
};
const pace = (min, km) => { const s = min * 60 / km; return `${Math.floor(s / 60)}:${pad(Math.round(s % 60))}`; };
afterRenderHook('garmin', () => {
  $('#actF')?.addEventListener('submit', e => { e.preventDefault(); const fd = new FormData(e.target); const d = dayOf(cur, true);
    (d.garmin.acts ||= []).push({ type: fd.get('type'), kcal: num(fd.get('kcal')), min: num(fd.get('min')), km: num(fd.get('km')), hr: num(fd.get('hr')) }); save(); render(); toast('Actividad añadida'); });
});
function afterRenderHook(view, fn) { const orig = VIEWS[view]; VIEWS[view] = () => { afterRender.push(fn); return orig(); }; }

/* ===================== Vista: Progreso ===================== */
/* ===================== Entreno semana a semana ===================== */
let wkOff = 0; // 0 = esta semana, -1 = la anterior...
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const monOf = k => addDays(k, -((dateOf(k).getDay() + 6) % 7));
// Peso unilateral (U = por lado) o sumado (S = los dos lados). Para comparar, cada ejercicio usa como base la forma con la que lo apuntaste la última vez
const mk = s => s && s.m ? ' ' + s.m : '';
let basisMemo = { key: '', map: {} };
function basisOf(exId) {
  const key = S.workouts.length + '|' + (S.workouts.at(-1)?.id || ''); if (basisMemo.key !== key) basisMemo = { key, map: {} };
  if (exId in basisMemo.map) return basisMemo.map[exId];
  let b = ''; const ws = [...S.workouts].sort((x, y) => y.start - x.start);
  for (const w of ws) { for (const it of w.items) if (it.exId === exId) { const z = it.sets.filter(x => x.done && !x.wu && x.m).pop(); if (z) { b = z.m; break; } } if (b) break; }
  return basisMemo.map[exId] = b;
}
const normS = (s, b) => !s.m || !b || s.m === b ? s : { ...s, w: String(r1(s.m === 'U' ? num(s.w) * 2 : num(s.w) / 2)), m: b, orig: s };
const effOf = it => { const b = basisOf(it.exId); return it.sets.filter(s => s.done && !s.wu).map(s => normS(s, b)); };
const basisTxt = id => ({ U: ' · por lado (U)', S: ' · sumado (S)' })[basisOf(id)] || '';
const kgTxt = n => String(r1(n)).replace('.', ',');
const wkLabel = m => { const a = dateOf(m), b = dateOf(addDays(m, 6)); return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MES[b.getMonth()]}` : `${a.getDate()} ${MES[a.getMonth()]} – ${b.getDate()} ${MES[b.getMonth()]}`; };
// Mejor serie: la de más peso; a igual peso, la de más reps
const bestOf = sets => sets.reduce((a, s) => !a || num(s.w) > num(a.w) || (num(s.w) === num(a.w) && num(s.r) > num(a.r)) ? s : a, null);
// Por ejercicio y semana: series de cada sesión y mejor serie
function weekData(mon) {
  const end = addDays(mon, 6), ws = S.workouts.filter(w => w.date >= mon && w.date <= end).sort((a, b) => a.start - b.start), ex = new Map();
  ws.forEach(w => w.items.forEach(it => { const e = effOf(it); if (!e.length) return;
    if (!ex.has(it.exId)) ex.set(it.exId, { sess: [], all: [] }); const x = ex.get(it.exId); x.sess.push({ date: w.date, sets: e }); x.all.push(...e); }));
  ex.forEach(x => x.best = bestOf(x.all));
  return { ws, ex, sets: ws.reduce((a, w) => a + w.items.reduce((b, it) => b + effOf(it).length, 0), 0), vol: ws.reduce((a, w) => a + volOf(w), 0) };
}
// Lo último que hiciste de un ejercicio antes de esa semana
function prevWeekOf(exId, mon) {
  const ws = S.workouts.filter(w => w.date < mon && w.items.some(it => it.exId === exId && effOf(it).length)).sort((a, b) => b.start - a.start);
  if (!ws.length) return null; const m = monOf(ws[0].date); return { mon: m, x: weekData(m).ex.get(exId) };
}
function cmpBest(b, p) {
  if (!p) return { c: 'new', t: 'primera vez' };
  const dw = num(b.w) - num(p.w), dr = num(b.r) - num(p.r);
  if (dw > 0) return { c: 'up', t: `↑ +${kgTxt(dw)} kg` };
  if (dw < 0) return { c: 'down', t: `↓ ${kgTxt(dw)} kg` };
  if (dr > 0) return { c: 'up', t: `↑ +${dr} ${dr === 1 ? 'rep' : 'reps'}` };
  if (dr < 0) return { c: 'down', t: `↓ ${dr} ${dr === -1 ? 'rep' : 'reps'}` };
  return { c: 'same', t: '= igual' };
}
const CMP_COL = { up: 'var(--ok)', down: '#d23b2b', same: 'var(--mute)', new: 'var(--mute)' };
const setsTxt = sets => sets.map(s => `${kgTxt(s.w)}${mk(s)}×${s.r}`).join(' · ');
// Cambio respecto a la semana anterior: en número (entrenos, series) o en % (volumen)
const diffTxt = (a, b, pct) => { if (!b) return ''; const d = pct ? Math.round((a - b) / b * 100) : a - b;
  return `<span class="small" style="color:${d > 0 ? 'var(--ok)' : d < 0 ? '#d23b2b' : 'var(--mute)'}">${d > 0 ? '▲ +' : d < 0 ? '▼ ' : '= '}${d}${pct ? ' %' : ''}</span>`; };
function weekHtml() {
  const mon = addDays(monOf(todayKey()), wkOff * 7), cur = weekData(mon), prv = weekData(addDays(mon, -7));
  const rows = [...cur.ex].map(([id, x]) => { const p = prevWeekOf(id, mon); return { id, x, p, c: cmpBest(x.best, p?.x.best) }; });
  const n = c => rows.filter(r => r.c.c === c).length;
  const head = `<div class="row" style="gap:6px"><button class="icon" data-a="wkNav" data-d="-1" aria-label="Semana anterior">‹</button>
    <div class="grow" style="text-align:center"><b>${wkOff === 0 ? 'Esta semana' : wkOff === -1 ? 'Semana pasada' : 'Semana'}</b><div class="small mute">${wkLabel(mon)}</div></div>
    <button class="icon" data-a="wkNav" data-d="1" aria-label="Semana siguiente" ${wkOff >= 0 ? 'disabled' : ''}>›</button></div>`;
  if (!cur.ws.length) return `<section class="card">${head}<p class="empty" style="text-align:center">No hay entrenos terminados esta semana.</p></section>`;
  return `<section class="card">${head}
    <div class="grid3" style="margin-top:12px;text-align:center">
      <div><div class="big" style="font-size:24px">${cur.ws.length}</div><div class="small mute">entrenos</div>${diffTxt(cur.ws.length, prv.ws.length)}</div>
      <div><div class="big" style="font-size:24px">${cur.sets}</div><div class="small mute">series</div>${diffTxt(cur.sets, prv.sets)}</div>
      <div><div class="big" style="font-size:24px">${(r0(cur.vol / 100) / 10).toLocaleString('es')}<span class="small mute"> t</span></div><div class="small mute">volumen</div>${diffTxt(cur.vol, prv.vol, true)}</div></div>
    ${prv.ws.length ? '<p class="small mute" style="text-align:center;margin:4px 0 0">▲▼ respecto a la semana anterior</p>' : ''}
    <p style="margin:12px 0 4px;text-align:center"><b style="color:var(--ok)">${n('up')} suben</b> · <b>${n('same')} igual</b> · <b style="color:#d23b2b">${n('down')} bajan</b>${n('new') ? ` · <span class="mute">${n('new')} nuevos</span>` : ''}</p>
    <ul class="list">${rows.map(r => `<li data-a="exHist" data-id="${r.id}" style="cursor:pointer"><div class="t"><b>${esc(exOf(r.id).name)}</b>
      ${r.x.sess.map(s => `<span style="display:block">${r.x.sess.length > 1 ? DOW[dateOf(s.date).getDay()].slice(0, 3) + ': ' : ''}${setsTxt(s.sets)}</span>`).join('')}
      ${r.p ? `<span style="display:block">Antes (${esc(fmtDate(r.p.x.sess.at(-1).date))}): ${kgTxt(r.p.x.best.w)}${mk(r.p.x.best)}×${r.p.x.best.r}</span>` : ''}</div>
      <span class="nowrap small" style="font-weight:600;color:${CMP_COL[r.c.c]}">${r.c.t}</span></li>`).join('')}</ul>
    <p class="small mute" style="margin:6px 0 0">Se compara tu mejor serie (más peso; a igual peso, más reps) con la última vez que hiciste el ejercicio. Toca uno para ver su evolución.</p></section>`;
}
function exHistSheet(id) {
  const weeks = [...new Set(S.workouts.filter(w => w.items.some(it => it.exId === id && effOf(it).length)).map(w => monOf(w.date)))].sort().reverse().slice(0, 16);
  const rows = weeks.map((m, i) => { const x = weekData(m).ex.get(id), p = weeks[i + 1] ? weekData(weeks[i + 1]).ex.get(id) : null; return { m, x, c: cmpBest(x.best, p?.best) }; });
  sheet(exOf(id).name, rows.length ? `<p class="small mute" style="margin-top:0">Semana a semana (las últimas ${rows.length}). Mejor serie y todas las series efectivas.</p>
    <ul class="list">${rows.map(r => `<li><div class="t"><b>${wkLabel(r.m)} · ${kgTxt(r.x.best.w)} kg${mk(r.x.best)} × ${r.x.best.r}</b>${r.x.sess.map(s => `<span style="display:block">${DOW[dateOf(s.date).getDay()].slice(0, 3)}: ${setsTxt(s.sets)}</span>`).join('')}</div>
    <span class="nowrap small" style="font-weight:600;color:${CMP_COL[r.c.c]}">${r.c.c === 'new' ? '' : r.c.t}</span></li>`).join('')}</ul>` : '<p class="empty">Sin datos todavía.</p>');
}

/* ===================== Figuras 3D: ficha del ejercicio y mapa de músculos ===================== */
const exThumb = (id, k) => { const x = exOf(id), v = variantOf(id, k || cur), dk = v ? ` data-k="${v.k}"` : ''; return `<button class="exthumb" data-a="exInfo" data-id="${esc(id)}" aria-label="Ver ${esc(x.name)}"><img class="fx3i" alt="" data-n="${esc(x.name)}" data-mu="${esc(x.muscle)}"${dk}${(src => src ? ` src="${src}"` : '')(window.Forja3D?.thumbSrc?.(x.name, x.muscle, v && v.k))}></button>`; };
const musOf = id => { const x = exOf(id); return window.Forja3D ? window.Forja3D.muscles(x.name, x.muscle) : { m: [], s: [] }; };
const MLABEL = () => window.Forja3D?.LABEL || {};
// Series por músculo (principal = 1, secundario = ½)
function muscleSets(items, doneOnly) { const c = {};
  items.forEach(it => { const n = it.sets.filter(s => !s.wu && (!doneOnly || s.done)).length, mm = musOf(it.exId); if (!n) return;
    mm.m.forEach(g => c[g] = (c[g] || 0) + n); mm.s.forEach(g => c[g] = (c[g] || 0) + n / 2); }); return c; }
// Color del mapa: claro = toca hoy; cuanto más intenso, más series hechas
function muscleLevels(items) { const plan = muscleSets(items), done = muscleSets(items, true), o = {};
  for (const g in plan) o[g] = done[g] ? Math.min(4, 1 + Math.ceil(done[g] / 2)) : 1; return o; }
function muscleMapSheet() {
  const A = S.active; if (!A) return; const plan = muscleSets(A.items), done = muscleSets(A.items, true), L = MLABEL(), hl = JSON.stringify(muscleLevels(A.items));
  const rows = Object.keys(plan).sort((a, b) => plan[b] - plan[a]);
  sheet('Músculos de este entreno', `<div class="bigmap"><canvas class="fx3" data-k="map" data-view="front" data-hl='${hl}'></canvas><canvas class="fx3" data-k="map" data-view="back" data-hl='${hl}'></canvas></div>
    <p class="small mute" style="text-align:center;margin:4px 0 10px">Más intenso = más series hechas. Principal cuenta 1 serie; secundario, ½.</p>
    <ul class="list">${rows.map(g => `<li><div class="t"><b>${esc(L[g] || g)}</b></div><span class="num">${kgTxt(done[g] || 0)} <span class="mute">/ ${kgTxt(plan[g])} series</span></span></li>`).join('') || '<li class="empty">Sin ejercicios.</li>'}</ul>`);
}
function exInfoSheet(id) {
  const x = exOf(id), mm = musOf(id), L = MLABEL();
  const it = S.active?.items.find(i => i.exId === id) || S.routines.flatMap(r => r.items).find(i => i.exId === id && i.tech);
  const tech = it?.tech || x.tech || '';
  const vk = (v => v ? ` data-k="${v.k}"` : '')(variantOf(id));
  const ses = S.workouts.filter(w => w.items.some(i => i.exId === id && effOf(i).length)).sort((a, b) => b.start - a.start);
  const all = ses.flatMap(w => w.items.filter(i => i.exId === id).flatMap(effOf));
  const rec = all.length ? { w: bestOf(all), rm: all.reduce((a, s) => Math.max(a, e1rm(num(s.w), num(s.r))), 0), vol: all.reduce((a, s) => Math.max(a, num(s.w) * num(s.r)), 0), reps: all.reduce((a, s) => Math.max(a, num(s.r)), 0) } : null;
  const pts = ses.slice(0, 12).reverse().map(w => ({ d: w.date, w: num(bestOf(w.items.filter(i => i.exId === id).flatMap(effOf)).w) }));
  const chart = pts.length > 1 ? (() => { const W = 320, H = 120, lo = Math.min(...pts.map(p => p.w)), hi = Math.max(...pts.map(p => p.w)), sp = hi - lo || 1;
    const P = pts.map((p, i) => [12 + i * (W - 24) / (pts.length - 1), H - 16 - (p.w - lo) / sp * (H - 36)]);
    return `<svg class="exchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mejor peso por sesión"><polyline points="${P.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--fire)" stroke-width="2.5" stroke-linejoin="round"/>${P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--fire)"><title>${fmtDate(pts[i].d)}: ${kgTxt(pts[i].w)} kg</title></circle>`).join('')}
      <text x="4" y="12" class="lbl">${kgTxt(hi)} kg</text><text x="4" y="${H - 2}" class="lbl">${kgTxt(lo)} kg · ${fmtDate(pts[0].d)} → ${fmtDate(pts.at(-1).d)}</text></svg>`; })() : '<p class="small mute">La gráfica aparece cuando lo hayas hecho al menos 2 veces.</p>';
  const lab = a => a.map(g => esc(L[g] || g)).join(', ') || '—';
  const tabs = {
    res: `<canvas class="fx3 bigfig" data-n="${esc(x.name)}" data-mu="${esc(x.muscle)}"${vk}></canvas>${VARIANTS[id] ? `<p class="small mute" style="margin:6px 0 0">Se alterna cada semana: ${VARIANTS[id].map(v => esc(v.t)).join(' / ')}. Esta semana: <b>${esc(variantOf(id).t)}</b>.</p>` : ''}
      <p style="margin:10px 0 2px"><b>Principal:</b> ${lab(mm.m)}</p><p class="mute" style="margin:0 0 12px"><b>Secundario:</b> ${lab(mm.s)}</p>
      <h3>Mejor peso por sesión<span class="mute small" style="font-weight:400">${basisTxt(id)}</span></h3>${chart}
      <h3 style="margin-top:14px">Récords</h3>${rec ? `<div class="recs"><div><span>Mayor peso</span><b>${kgTxt(rec.w.w)} kg${mk(rec.w)} × ${rec.w.r}</b></div><div><span>1RM estimado</span><b>${kgTxt(rec.rm)} kg</b></div><div><span>Mejor serie (kg × reps)</span><b>${r0(rec.vol)} kg</b></div><div><span>Más reps</span><b>${rec.reps}</b></div></div>` : '<p class="small mute">Aún no hay series registradas.</p>'}`,
    his: ses.length ? `<ul class="list">${ses.slice(0, 30).map(w => `<li><div class="t"><b>${esc(w.name)} · ${esc(fmtDate(w.date))}${VARIANTS[id] ? ' · ' + esc(variantOf(id, w.date).t.split(' con ')[0]) : ''}</b><span>${setsTxt(w.items.filter(i => i.exId === id).flatMap(effOf))}</span></div></li>`).join('')}</ul><button style="width:100%;margin-top:8px" data-a="exHist" data-id="${esc(id)}">Ver semana a semana</button>` : '<p class="empty">Todavía no lo has hecho.</p>',
    tec: `<canvas class="fx3 bigfig" data-n="${esc(x.name)}" data-mu="${esc(x.muscle)}"${vk}></canvas>${tech ? `<p style="white-space:pre-line;margin:12px 0 0">${esc(tech)}</p>${falloHtml(id)}` : '<p class="small mute">No hay técnica apuntada para este ejercicio.</p>'}`,
  };
  sheet(x.name, `<div class="seg tabs3" role="tablist">${[['res', 'Resumen'], ['his', 'Historial'], ['tec', 'Indicaciones']].map(([k, n], i) => `<button role="tab" data-t="${k}" class="${i ? '' : 'on'}">${n}</button>`).join('')}</div><div class="tabbody">${tabs.res}</div>`, b => {
    b.querySelectorAll('[data-t]').forEach(t => t.addEventListener('click', () => { b.querySelectorAll('[data-t]').forEach(u => u.classList.toggle('on', u === t)); $('.tabbody', b).innerHTML = tabs[t.dataset.t]; }));
  });
}

VIEWS.progreso = () => {
  const days = [...Array(14)].map((_, i) => addDays(todayKey(), i - 13));
  const last7 = days.slice(7);
  const avg = f => { const v = last7.map(f).filter(x => x > 0); return v.length ? r0(v.reduce((a, b) => a + b, 0) / v.length) : '—'; };
  const wk7 = S.workouts.filter(w => last7.includes(w.date));
  const bal7 = last7.filter(k => burnOf(k).resting && dayItems(k).length).map(k => eatenOf(k).kcal - burnOf(k).active - burnOf(k).resting);
  const prs = {}; S.workouts.forEach(w => w.items.forEach(it => effOf(it).forEach(s => { const v = e1rm(num(s.w), num(s.r)); if (v > (prs[it.exId]?.v || 0)) prs[it.exId] = { v, s, date: w.date }; })));
  afterRender.push(drawCharts);
  return `<section class="card"><h3>Últimos 7 días</h3><div class="grid2" style="margin-top:10px">
    <div><div class="mute small">Media comida <span class="small">(días apuntados)</span></div><div class="big" style="font-size:26px">${avg(k => eatenOf(k).kcal)} <span class="small mute">kcal</span></div></div>
    <div><div class="mute small">Media activas Garmin</div><div class="big" style="font-size:26px;color:var(--fire)">${avg(k => burnOf(k).active)} <span class="small mute">kcal</span></div></div>
    <div><div class="mute small">Entrenos</div><div class="big" style="font-size:26px">${wk7.length}</div></div>
    <div><div class="mute small">Balance medio real</div><div class="big" style="font-size:26px">${bal7.length ? (bal7.reduce((a, b) => a + b, 0) / bal7.length > 0 ? '+' : '') + r0(bal7.reduce((a, b) => a + b, 0) / bal7.length) : '—'}</div><div class="small mute">${bal7.length ? `≈ ${r1(bal7.reduce((a, b) => a + b, 0) / 7700)} kg en ${bal7.length} días` : 'Rellena kcal en reposo'}</div></div>
  </div></section>
  <h2>Entreno semana a semana</h2>
  ${weekHtml()}
  <h2>Peso y medidas</h2>
  ${bodyHtml()}
  <h2>Comido vs. objetivo (14 días)</h2>
  <section class="card"><div class="fig" id="chK"><svg></svg></div><div class="legend"><span><i class="dot" style="background:var(--food)"></i>Comido</span><span><i class="dot" style="background:var(--fire)"></i>Objetivo (base + Garmin)</span></div></section>
  <h2>Récords (1RM estimado)</h2>
  <section class="card">${(() => { const rows = Object.entries(prs).sort((a, b) => b[1].date.localeCompare(a[1].date)).map(([id, p]) => `<li><div class="t"><b>${esc(exOf(id).name)}</b><span>${r1(p.s.w)} kg${mk(p.s)} × ${p.s.r} · ${esc(fmtDate(p.date))}</span></div><span class="num nowrap">${r1(p.v)} kg</span></li>`);
    return rows.length ? `<p class="small mute" style="margin-top:0">Los más recientes primero.</p><ul class="list">${rows.slice(0, 8).join('')}</ul>${rows.length > 8 ? `<details><summary class="small" style="padding:10px 0;cursor:pointer">Ver ${rows.length - 8} más</summary><ul class="list">${rows.slice(8).join('')}</ul></details>` : ''}` : '<ul class="list"><li class="empty">Completa entrenos para ver tus marcas.</li></ul>'; })()}</section>`;
};
afterRenderHook('progreso', () => {
  $('#wF')?.addEventListener('submit', e => { e.preventDefault(); const v = num($('#wIn').value); if (!v) return; dayOf(todayKey(), true).weight = v; S.profile.weight = v; save(); toast('Peso guardado'); render(); });
  $('#mSel')?.addEventListener('change', e => { selM = e.target.value; drawW(); });
});
let chartRO = null;
function drawCharts() {
  chartRO?.disconnect(); chartRO = new ResizeObserver(() => { drawK(); drawW(); });
  ['#chK', '#chW'].forEach(s => $(s) && chartRO.observe($(s)));
}
function drawK() {
  const box = $('#chK'); if (!box) return; const svg = $('svg', box), W = box.clientWidth, H = box.clientHeight;
  const days = [...Array(14)].map((_, i) => addDays(todayKey(), i - 13)), data = days.map(k => ({ k, e: eatenOf(k).kcal, t: balanceOf(k).target }));
  const max = Math.max(500, ...data.map(d => Math.max(d.e, d.t))) * 1.1, pl = 34, pb = 20, bw = (W - pl) / 14;
  const y = v => (H - pb) - v / max * (H - pb - 6);
  const ticks = [0, max / 2, max].map(v => Math.round(v / 100) * 100);
  svg.innerHTML = ticks.map(t => `<line x1="${pl}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${pl - 4}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${t}</text>`).join('')
    + data.map((d, i) => `<rect x="${pl + i * bw + bw * .18}" y="${y(d.e)}" width="${bw * .64}" height="${Math.max(0, H - pb - y(d.e))}" rx="3" fill="var(--food)" opacity="${d.k === todayKey() ? 1 : .75}"/>`).join('')
    + `<polyline fill="none" stroke="var(--fire)" stroke-width="2.5" points="${data.map((d, i) => `${pl + i * bw + bw / 2},${y(d.t)}`).join(' ')}"/>`
    + data.map((d, i) => (W < 520 ? i % 2 === 1 : true) ? `<text x="${pl + i * bw + bw / 2}" y="${H - 5}" text-anchor="middle" font-size="11" fill="var(--mute)">${dateOf(d.k).getDate()}</text>` : '').join('');
}
/* ===================== Peso y medidas ===================== */
const METRICS = [['weight', 'Peso', 'kg'], ['grasa', '% grasa', '%'], ['cintura', 'Cintura', 'cm'], ['cadera', 'Cadera', 'cm'], ['pecho', 'Pecho', 'cm'], ['hombros', 'Hombros', 'cm'], ['brazo', 'Brazo (bíceps)', 'cm'], ['antebrazo', 'Antebrazo', 'cm'], ['muslo', 'Muslo', 'cm'], ['gemelo', 'Gemelo', 'cm'], ['cuello', 'Cuello', 'cm']];
const mOf = (d, k) => k === 'weight' ? num(d?.weight) : num(d?.meas?.[k]);
const series = k => Object.entries(S.days).filter(([, d]) => mOf(d, k)).sort(([a], [b]) => a < b ? -1 : 1).map(([day, d]) => ({ k: day, v: mOf(d, k) }));
let selM = 'weight';
function navyBF(sex, h, waist, neck, hip) {
  if (!h || !waist || !neck || waist <= neck) return 0;
  const v = sex === 'm' ? (hip ? 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(h)) - 450 : 0)
    : 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(h)) - 450;
  return v > 2 && v < 70 ? r1(v) : 0;
}
function bodyHtml() {
  const have = METRICS.filter(([k]) => series(k).length);
  if (!have.some(([k]) => k === selM)) selM = have[0]?.[0] || 'weight';
  const tiles = have.map(([k, n, u]) => { const sr = series(k), last = sr[sr.length - 1], first = sr[0], d = r1(last.v - first.v);
    return `<div><div class="mute small">${n}</div><div class="big" style="font-size:24px">${r1(last.v)} <span class="small mute">${u}</span></div><div class="small" style="color:${d === 0 ? 'var(--mute)' : 'var(--ink)'}">${sr.length > 1 ? `${d > 0 ? '+' : ''}${d} ${u} desde ${esc(fmtDate(first.k))}` : esc(fmtDate(last.k))}</div></div>`; }).join('');
  const days = Object.entries(S.days).filter(([, d]) => d.weight || (d.meas && Object.values(d.meas).some(Boolean))).sort(([a], [b]) => a < b ? 1 : -1);
  const sel = series(selM);
  return `<section class="card">
    <form id="wF" class="row"><input id="wIn" type="number" step="0.1" inputmode="decimal" placeholder="Peso de hoy (kg)" value="${esc(dayOf(todayKey()).weight || '')}"><button class="pri">Guardar</button></form>
    <button style="width:100%;margin-top:8px" data-a="measure" data-k="${todayKey()}">+ Registrar medidas (cintura, brazo…)</button>
    ${have.length ? `<div class="grid2" style="margin-top:14px">${tiles}</div>` : '<p class="small mute">Pésate y mídete cada semana o dos, por la mañana y en ayunas, para ver la tendencia.</p>'}
    ${have.length ? `<label class="f" for="mSel">Gráfica</label><select id="mSel">${have.map(([k, n]) => `<option value="${k}" ${k === selM ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <div class="fig" id="chW" style="height:170px;margin-top:10px"><svg></svg></div>${sel.length > 1 ? '' : '<p class="small mute">Con dos registros o más verás la gráfica.</p>'}` : ''}
    ${days.length ? `<details style="margin-top:10px"><summary class="small" style="padding:8px 0;cursor:pointer">Historial (${days.length})</summary><ul class="list">${days.slice(0, 60).map(([k, d]) => `<li><div class="t"><b>${esc(fmtDate(k))}</b><span>${METRICS.filter(([m]) => mOf(d, m)).map(([m, n, u]) => `${n} ${r1(mOf(d, m))}${u === '%' ? '%' : ''}`).join(' · ')}</span></div><button class="ghost icon" data-a="measure" data-k="${k}" aria-label="Editar">✎</button></li>`).join('')}</ul></details>` : ''}
  </section>`;
}
function measureSheet(k) {
  const d = dayOf(k), last = m => { const sr = series(m).filter(x => x.k < k); return sr.length ? r1(sr[sr.length - 1].v) : ''; };
  sheet('Peso y medidas', `<form id="mF">
    <label class="f">Fecha<input name="date" type="date" value="${k}" max="${todayKey()}" required></label>
    <p class="small mute">Rellena solo lo que midas. En gris, tu última medida. Mide siempre en el mismo sitio: cintura a la altura del ombligo, brazo y muslo en la parte más ancha.</p>
    <div class="grid2">${METRICS.map(([m, n, u]) => `<label class="f">${n} (${u})<input name="${m}" type="number" step="0.1" min="0" inputmode="decimal" value="${mOf(d, m) || ''}" placeholder="${last(m)}"></label>`).join('')}</div>
    <p class="small" id="bfEst"></p>
    <button class="pri" style="width:100%;margin-top:10px">Guardar</button>
    ${d.weight || d.meas ? `<button type="button" class="ghost danger" style="width:100%;margin-top:6px" data-a="delMeasure" data-k="${k}">Borrar registro de este día</button>` : ''}</form>`, () => {
      const f = $('#mF'), val = n => num(f[n].value) || num(f[n].placeholder);
      const est = () => { const bf = navyBF(S.profile.sex, num(S.profile.height), val('cintura'), val('cuello'), val('cadera'));
        $('#bfEst').innerHTML = bf ? `Estimación de % grasa con tus medidas (fórmula de la Marina de EE. UU.): <b>${bf} %</b> <button type="button" class="sm" id="bfUse">Usar</button>` : `<span class="mute">Con cintura, cuello${S.profile.sex === 'm' ? ', cadera' : ''} y tu altura (en Ajustes) te estimo el % de grasa.</span>`;
        $('#bfUse')?.addEventListener('click', () => { f.grasa.value = bf; }); };
      f.addEventListener('input', est); est();
      f.addEventListener('submit', e => { e.preventDefault(); const day = f.date.value; if (!day) return;
        const t = dayOf(day, true); t.meas = {}; METRICS.forEach(([m]) => { const v = num(f[m].value); if (m === 'weight') { if (v) t.weight = v; else delete t.weight; } else if (v) t.meas[m] = v; });
        if (day !== k && S.days[k] && k !== day) { delete S.days[k].weight; delete S.days[k].meas; }
        const sw = series('weight'); if (sw.length) S.profile.weight = sw[sw.length - 1].v;
        save(); closeSheet(); render(); toast('Medidas guardadas'); });
    });
}
function drawW() {
  const box = $('#chW'); if (!box) return; const svg = $('svg', box), W = box.clientWidth, H = box.clientHeight;
  const pts = series(selM).slice(-60);
  if (pts.length < 2) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="13" fill="var(--mute)">Hace falta otro registro</text>`; return; }
  const lo = Math.min(...pts.map(p => p.v)) - .5, hi = Math.max(...pts.map(p => p.v)) + .5, pl = 34, pb = 18;
  const x = i => pl + i / (pts.length - 1) * (W - pl - 10), y = v => 6 + (hi - v) / (hi - lo) * (H - pb - 6);
  svg.innerHTML = [lo, (lo + hi) / 2, hi].map(t => `<line x1="${pl}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${pl - 4}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${r1(t)}</text>`).join('')
    + `<polyline fill="none" stroke="var(--ink)" stroke-width="2" points="${pts.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')}"/>`
    + pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="3.5" fill="var(--fire)"/>`).join('')
    + `<text x="${pl}" y="${H - 3}" font-size="11" fill="var(--mute)">${esc(fmtDate(pts[0].k))}</text><text x="${W - 4}" y="${H - 3}" text-anchor="end" font-size="11" fill="var(--mute)">${esc(fmtDate(pts[pts.length - 1].k))}</text>`;
}

/* ===================== Vista: Ajustes ===================== */
VIEWS.ajustes = () => {
  const p = S.profile, g = S.goals, sug = suggest();
  return `<section class="card"><h3>Tú</h3><div class="grid2">
    <label class="f">Sexo<select data-i="prof" data-k="sex"><option value="h" ${p.sex === 'h' ? 'selected' : ''}>Hombre</option><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Mujer</option></select></label>
    <label class="f">Edad<input data-i="prof" data-k="age" type="number" inputmode="numeric" value="${esc(p.age)}"></label>
    <label class="f">Altura (cm)<input data-i="prof" data-k="height" type="number" inputmode="numeric" value="${esc(p.height)}"></label>
    <label class="f">Peso (kg)<input data-i="prof" data-k="weight" type="number" step="0.1" inputmode="decimal" value="${esc(p.weight)}"></label>
    <label class="f" style="grid-column:1/-1">Objetivo<select data-i="prof" data-k="goal"><option value="perder" ${p.goal === 'perder' ? 'selected' : ''}>Perder grasa (−20 %)</option><option value="mantener" ${p.goal === 'mantener' ? 'selected' : ''}>Mantener</option><option value="ganar" ${p.goal === 'ganar' ? 'selected' : ''}>Ganar músculo (+10 %)</option></select></label></div>
    <p class="small mute">Sugerencia (Mifflin-St Jeor × 1,2 sin ejercicio, porque el ejercicio lo suma Garmin): <b style="color:var(--ink)">${sug.kcal} kcal · P ${sug.p} · C ${sug.c} · G ${sug.f}</b></p>
    <button style="width:100%" data-a="applySug">Usar la sugerencia</button></section>
  <section class="card"><h3>Objetivos diarios</h3><div class="grid2">
    <label class="f">Kcal base<input data-i="goal" data-k="kcal" type="number" inputmode="numeric" value="${esc(g.kcal)}"></label>
    <label class="f">Proteína (g)<input data-i="goal" data-k="p" type="number" inputmode="numeric" value="${esc(g.p)}"></label>
    <label class="f">Carbohidratos (g)<input data-i="goal" data-k="c" type="number" inputmode="numeric" value="${esc(g.c)}"></label>
    <label class="f">Grasa (g)<input data-i="goal" data-k="f" type="number" inputmode="numeric" value="${esc(g.f)}"></label>
    <label class="f" style="grid-column:1/-1">Cuánto sumar de las calorías activas de Garmin<select data-i="goal" data-k="burnPct">${[100, 75, 50, 0].map(v => `<option value="${v}" ${num(g.burnPct) === v ? 'selected' : ''}>${v} %${v === 75 ? ' (prudente: los relojes suelen sobrestimar)' : v === 0 ? ' (no sumar)' : ''}</option>`).join('')}</select></label>
    <label class="f" style="grid-column:1/-1">Series de aproximación (calentamiento) por ejercicio<select data-i="warmups">${[0, 1, 2, 3].map(v => `<option value="${v}" ${num(S.warmups) === v ? 'selected' : ''}>${v ? v + (v === 2 ? ' (≈50 % y 75 % del peso)' : '') : 'Ninguna'}</option>`).join('')}</select></label>
    <label class="f" style="grid-column:1/-1">Recordatorio «Cómo progresar» al entrenar<select data-i="showProg"><option value="1" ${S.showProg !== false ? 'selected' : ''}>Mostrar</option><option value="0" ${S.showProg === false ? 'selected' : ''}>Ocultar</option></select></label>
    <label class="f" style="grid-column:1/-1">Supermercado preferido (sus productos salen primero al buscar)<select data-i="store"><option value="">Ninguno</option>${Object.entries(STORES).map(([k, v]) => `<option value="${k}" ${S.store === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label></div></section>
  ${pushCard()}
  <section class="card"><h3>Importar plan</h3><p class="small mute">Carga un archivo de plan de Forja (rutinas, dieta semanal, objetivos). Se <b>añade</b> a lo que tienes: no borra tu historial, tus entrenos de Hevy ni tus medidas.</p>
    <label class="btn" for="planF" style="width:100%;cursor:pointer">Importar archivo de plan</label><input id="planF" type="file" accept="application/json,.json" hidden><p class="small mute" id="planMsg"></p></section>
  ${BETA ? '' : `<section class="card"><h3>Traer entrenos de Forja β</h3><p class="small mute">Añade aquí los entrenos (y los días de dieta) que apuntaste en la versión de prueba. No borra ni cambia nada de lo que ya tienes: lo repetido se salta.</p>
    <button style="width:100%" data-a="betaPull">Traer de Forja β</button>
    <label class="btn" for="mergeF" style="width:100%;margin-top:8px;cursor:pointer">Añadir desde una copia de Forja β</label><input id="mergeF" type="file" accept="application/json,.json" hidden></section>`}
  <section class="card"><h3>Copia de seguridad</h3><p class="small mute">Tus datos se guardan solo en este móvil. Descarga una copia de vez en cuando.</p>
    <div class="grid2"><button data-a="export">Descargar copia</button><label class="btn" for="impF" style="cursor:pointer">Restaurar copia</label></div><input id="impF" type="file" accept="application/json,.json" hidden>
    <button class="ghost danger" style="width:100%;margin-top:10px" data-a="reset">Borrar todos los datos</button></section>
  <p class="small mute" style="text-align:center">Forja <b>versión ${BETA ? APPV + " · prueba" : APPV}</b> · datos de alimentos de Open Food Facts (ODbL)</p>
  <button class="btn ghost" style="display:block;margin:6px auto 0" data-a="checkUpd">Buscar actualización</button>`;
};
function suggest() {
  const p = S.profile, w = num(p.weight), bmr = 10 * w + 6.25 * num(p.height) - 5 * num(p.age) + (p.sex === 'h' ? 5 : -161);
  const kcal = Math.round(bmr * 1.2 * (p.goal === 'perder' ? .8 : p.goal === 'ganar' ? 1.1 : 1) / 10) * 10;
  const pr = Math.round(w * (p.goal === 'perder' ? 2.2 : 1.8)), f = Math.round(w * .9), c = Math.max(0, Math.round((kcal - pr * 4 - f * 9) / 4));
  return { kcal, p: pr, c, f };
}
function importPlan(d) {
  if (!d || d.forja !== 'plan') throw new Error('Ese archivo no es un plan de Forja.');
  const map = {};
  (d.exercises || []).forEach(x => {
    const names = [x.name, ...(x.alias || [])].map(normEx), ex = S.exercises.find(e => e.id === x.id) || S.exercises.find(e => names.includes(normEx(e.name)));
    if (ex) { map[x.id] = ex.id; if (x.tech) ex.tech = x.tech; if (x.equip && !ex.equip) ex.equip = x.equip; }
    else { S.exercises.push({ id: x.id, name: x.name, muscle: x.muscle || muscleGuess(x.name), equip: x.equip || '', ...(x.tech ? { tech: x.tech } : {}) }); map[x.id] = x.id; }
  });
  if ((d.routines || []).length) S.routines = S.routines.filter(r => !['r-torso', 'r-pierna'].includes(r.id)); // fuera las de ejemplo
  (d.routines || []).forEach(r => { r = { ...r, items: r.items.map(i => ({ ...i, exId: map[i.exId] || i.exId })) };
    const i = S.routines.findIndex(x => x.id === r.id); if (i >= 0) S.routines[i] = r; else S.routines.push(r); });
  // Reordenar rutinas que ya tienes sin tocar nada de cada ejercicio (series, RIR, técnica...)
  // Cambiar un ejercicio por otro dentro de una rutina, conservando series, reps, RIR y descanso
  let nsw = 0, nset = 0;
  (d.swap || []).forEach(w => { const r = S.routines.find(x => x.id === w.routine); if (!r) return;
    const from = map[w.from] || w.from, to = map[w.to] || w.to, it = r.items.find(i => i.exId === from);
    if (!it) return; it.exId = to; if (w.tech) it.tech = w.tech; delete it.wu; nsw++; });
  // Añadir un ejercicio a una rutina si aún no lo tiene
  (d.add || []).forEach(a => { const r = S.routines.find(x => x.id === a.routine); if (!r) return;
    const id = map[a.item.exId] || a.item.exId, has = r.items.find(i => i.exId === id);
    if (!has) { r.items.push({ ...a.item, exId: id }); nsw++; } else if (!has.tech && a.item.tech) has.tech = a.item.tech; });
  // Ajustar series, reps, RIR o descanso de un ejercicio de una rutina (lo demás, como la técnica, no se toca)
  (d.set || []).forEach(w => { const r = S.routines.find(x => x.id === w.routine), id = map[w.exId] || w.exId, it = r?.items.find(i => i.exId === id);
    if (!it) return; const ch = Object.entries(w.fields || {}).filter(([k, v]) => ['sets', 'reps', 'rir', 'rest'].includes(k) && it[k] !== v);
    ch.forEach(([k, v]) => it[k] = v); if (ch.length) nset++; });
  // Quitar un ejercicio de una rutina
  (d.remove || []).forEach(w => { const r = S.routines.find(x => x.id === w.routine), id = map[w.exId] || w.exId; if (!r) return;
    const n = r.items.length; r.items = r.items.filter(i => i.exId !== id); if (r.items.length < n) nsw++; });
  // Añadir una nota a la sesión (sale en «Notas de la sesión»), sin repetirla
  Object.entries(d.notes || {}).forEach(([rid, txt]) => { const r = S.routines.find(x => x.id === rid); if (r && !(r.note || '').includes(txt)) r.note = ((r.note || '') + '\n\n' + txt).trim(); });
  let nre = 0;
  Object.entries(d.reorder || {}).forEach(([rid, ids]) => { const r = S.routines.find(x => x.id === rid); if (!r) return;
    const want = ids.map(i => map[i] || i); // el ejercicio puede tener otro id en este móvil (p. ej. si vino de Hevy)
    const rank = it => { const i = want.indexOf(it.exId); return i < 0 ? 999 : i; };
    r.items = r.items.map((it, k) => [it, k]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]); nre++; });
  if (d.routineWeek) S.routineWeek = { ...d.routineWeek };
  Object.assign(S.foods, d.foods || {});
  (d.plans || []).forEach(p => { const i = S.plans.findIndex(x => x.id === p.id); if (i >= 0) S.plans[i] = p; else S.plans.push(p); });
  if (d.planWeek) S.planWeek = { ...d.planWeek };
  if (d.goals) Object.assign(S.goals, d.goals);
  if (d.profile) Object.assign(S.profile, d.profile);
  save();
  const nr = (d.routines || []).length, np = (d.plans || []).length, nt = (d.exercises || []).filter(x => x.tech).length;
  return 'Cargado: ' + [nset && `${nset} ${nset === 1 ? 'ejercicio ajustado' : 'ejercicios ajustados'}`, nsw && `${nsw} ${nsw === 1 ? 'cambio de ejercicio' : 'cambios de ejercicio'}`, !nsw && !nset && nre && `nuevo orden en ${nre} ${nre === 1 ? 'rutina' : 'rutinas'}`, nt && !nr && !nset && !nsw && !nre && `técnica de ${nt} ${nt === 1 ? 'ejercicio' : 'ejercicios'}`, nr && `${nr} ${nr === 1 ? 'rutina' : 'rutinas'}`, np && `${np} ${np === 1 ? 'día' : 'días'} de dieta`].filter(Boolean).join(' y ');
}
// Unir entrenos y días de dieta de otra copia (la beta) sin tocar lo que ya hay
function mergeFrom(d) {
  const have = new Set(S.workouts.map(w => w.id)), times = new Set(S.workouts.map(w => w.date + '|' + w.start));
  const add = (d.workouts || []).filter(w => w && w.id && !have.has(w.id) && !times.has(w.date + '|' + w.start));
  S.workouts.push(...add); S.workouts.sort((a, b) => (a.start || 0) - (b.start || 0));
  const empty = x => !x || (!Object.values(x.meals || {}).some(a => a && a.length) && !x.weight && !Object.values(x.garmin || {}).some(v => Array.isArray(v) ? v.length : v !== '' && v != null));
  let nd = 0; for (const [k, day] of Object.entries(d.days || {})) { if (empty(S.days[k]) && !empty(day)) { S.days[k] = day; nd++; } }
  for (const [id, f] of Object.entries(d.foods || {})) if (!S.foods[id]) S.foods[id] = f; // alimentos creados en la beta
  for (const x of d.exercises || []) if (!S.exercises.some(e => e.id === x.id)) S.exercises.push(x);
  save();
  return add.length || nd ? `Añadido: ${add.length} ${add.length === 1 ? 'entreno' : 'entrenos'}${nd ? ` y ${nd} ${nd === 1 ? 'día' : 'días'} de dieta` : ''}` : 'No había nada nuevo que traer';
}
afterRenderHook('ajustes', () => {
  // Los dos botones aceptan los dos tipos de archivo: plan (se añade) o copia de seguridad (se restaura)
  const loadFile = async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    let d; try { d = JSON.parse(await file.text()); } catch (err) { return toast('No se pudo leer el archivo'); }
    try {
      if (d && d.forja === 'plan') { toast(importPlan(d)); location.hash = 'hoy'; return; }
      if (d && d.days && d.workouts) { const push = S.push || null; S = Object.assign(fresh(), d); S.push = push; save(); { const nw = S.workouts.length, nd = Object.keys(S.days).length; toast(`Copia restaurada: ${nw} ${nw === 1 ? 'entreno' : 'entrenos'} y ${nd} ${nd === 1 ? 'día' : 'días'}`); } location.hash = 'hoy'; render(); return; }
      toast('Ese archivo no es de Forja');
    } catch (err) { toast(err.message || 'No se pudo cargar el archivo'); } };
  $('#mergeF')?.addEventListener('change', async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    let d; try { d = JSON.parse(await file.text()); } catch (err) { return toast('No se pudo leer el archivo'); }
    if (!d || !d.workouts) return toast('Ese archivo no es una copia de Forja'); toast(mergeFrom(d)); render(); });
  $('#planF')?.addEventListener('change', loadFile);
  $('#impF')?.addEventListener('change', loadFile);
});

/* ===================== Acciones ===================== */
const ACT = {
  checkUpd: () => checkUpdate(true),
  go: b => { location.hash = b.dataset.h; },
  close: () => closeSheet(),
  day: b => { cur = addDays(cur, +b.dataset.n); render(); },
  today: () => { cur = todayKey(); render(); },
  addFood: b => openFoodSearch(b.dataset.m),
  fsTab: b => fsTab(+b.dataset.t),
  pickFood: b => { const f = fsList(b.dataset.src)[+b.dataset.i]; if (f) qtySheet(f, $('#fsMeal')?.value || guessMeal()); },
  qSet: b => { $('#qG').value = b.dataset.g; $('#qG').dispatchEvent(new Event('input')); },
  qOk: () => { const g = num($('#qG').value), m = $('#qM').value; if (!g) return toast('Pon una cantidad');
    if (qCtx.edit) { const d = dayOf(cur, true), { meal, i } = qCtx.edit; const it = d.meals[meal].splice(i, 1)[0]; it.g = g; (d.meals[m] ||= []).push(it); save(); }
    else addItem(qCtx.food, m, g);
    closeSheet(); toast(qCtx.edit ? 'Guardado' : 'Añadido'); render(); },
  qDel: () => { const { meal, i } = qCtx.edit; dayOf(cur, true).meals[meal].splice(i, 1); save(); closeSheet(); render(); },
  editItem: b => { const it = dayOf(cur).meals[b.dataset.m][+b.dataset.i]; qtySheet(foodOf(it.fid), b.dataset.m, { meal: b.dataset.m, i: +b.dataset.i, g: it.g }); },
  newFood: b => newFoodSheet(null, { add: !!b.dataset.add, meal: b.dataset.add ? $('#fsMeal')?.value : undefined, name: b.dataset.name, code: b.dataset.code }),
  editFood: b => { const f = S.foods[b.dataset.id]; if (f.recipe) recipeSheet(f); else newFoodSheet(f); },
  delFood: b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Toca otra vez para borrar'; return; }
    const id = b.dataset.id, used = Object.values(S.days).some(d => MEALS.some(([m]) => (d.meals[m] || []).some(x => x.fid === id))) || S.plans.some(p => MEALS.some(([m]) => (p.meals[m] || []).some(x => x.fid === id)));
    if (used) { S.foods[id].src = 'hidden'; } else delete S.foods[id];
    delete S.usage[id]; S.recent = S.recent.filter(x => x !== id); save(); closeSheet(); render(); toast('Alimento borrado'); },
  newRecipe: () => recipeSheet(),
  rcAdd: b => { const f = rcRes[+b.dataset.i]; S.foods[f.id] = S.foods[f.id] || f; rc.items.push({ fid: f.id, g: S.usage[f.id]?.g || f.serving || 100 }); drawRecipe(); },
  rcDel: b => { rc.items.splice(+b.dataset.n, 1); drawRecipe(); },
  rcSave: () => { if (!rc.name.trim()) return toast('Ponle nombre'); if (!rc.items.length) return toast('Añade algún ingrediente');
    const T = recipeTotals(), sv = Math.max(1, num(rc.servings)), k = 100 / T.w;
    S.foods[rc.id] = { id: rc.id, src: 'mine', name: rc.name.trim(), brand: 'Receta', kcal: r1(T.m.kcal * k), p: r1(T.m.p * k), c: r1(T.m.c * k), f: r1(T.m.f * k), serving: r0(T.w / sv),
      recipe: { items: rc.items.map(x => ({ fid: x.fid, g: num(x.g) })), servings: sv, cooked: num(rc.cooked) || 0 } };
    save(); closeSheet(); render(); toast('Receta guardada: la tienes en “Mis alimentos”'); },
  eatPlan: b => { const p = planFor(cur), m = b.dataset.m, i = +b.dataset.i, it = p.meals[m][i]; addItem(foodOf(it.fid), m, it.g, `${p.id}:${m}:${i}`); render(); },
  copyYday: b => { const m = b.dataset.m; (dayOf(addDays(cur, -1)).meals[m] || []).forEach(it => addItem(foodOf(it.fid), m, it.g)); toast('Copiado de ayer'); render(); },
  eatAll: b => { const p = planFor(cur), m = b.dataset.m, items = dayOf(cur).meals[m] || [];
    (p.meals[m] || []).forEach((it, i) => { const tag = `${p.id}:${m}:${i}`; if (!items.some(x => x.plan === tag)) addItem(foodOf(it.fid), m, it.g, tag); }); render(); },
  savePlan: () => { const d = dayOf(cur); if (!dayItems(cur).length) return toast('Primero apunta lo que comes ese día');
    sheet('Guardar como plan', `<form id="spF"><label class="f">Nombre del plan<input name="n" required value="Día ${esc(DOW[dateOf(cur).getDay()].toLowerCase())}"></label><button class="food" style="width:100%;margin-top:12px">Guardar plan</button></form>`, () => {
      $('#spF').addEventListener('submit', e => { e.preventDefault(); const meals = {}; MEALS.forEach(([m]) => meals[m] = (d.meals[m] || []).map(x => ({ fid: x.fid, g: x.g })));
        S.plans.push({ id: 'p-' + uid(), name: new FormData(e.target).get('n').trim(), meals }); save(); closeSheet(); toast('Plan guardado. Asígnalo a días de la semana.'); render(); }); }); },
  applyPlan: b => { const p = S.plans.find(x => x.id === b.dataset.id); S.planWeek[dateOf(cur).getDay()] = p.id; save(); toast(`“${p.name}” asignado a los ${DOW[dateOf(cur).getDay()].toLowerCase()}`); render(); },
  delPlan: b => { S.plans = S.plans.filter(x => x.id !== b.dataset.id); Object.keys(S.planWeek).forEach(k => { if (S.planWeek[k] === b.dataset.id) delete S.planWeek[k]; }); save(); render(); },
  startWk: b => startWorkout(b.dataset.id),
  doneSet: b => { const it = S.active.items[+b.dataset.e], k = +b.dataset.s, s = it.sets[k], prevAll = lastSetsOf(it.exId, S.active.id, S.active.date), I = setInfo(it, k, prevAll);
    const before = s.wu ? null : it.sets.slice(0, k).filter(x => !x.wu).pop(), hasPrev = !s.wu && !!prevAll[k - it.sets.filter(x => x.wu).length];
    if (!s.done) { if (s.w === '') s.w = I.wPh || (before ? before.w : ''); if (s.r === '' && !hasPrev && before) s.r = before.r; if (s.r === '') s.r = I.rPh; if (s.w === '') s.w = '0'; const dm = itM(it, prevAll); if (dm) { it.m = dm; s.m = dm; } }
    audioUnlock(); s.done = !s.done; save(); render(); if (s.done) $(`[data-a=doneSet][data-e="${b.dataset.e}"][data-s="${k}"]`)?.closest('tr')?.classList.add('justdone'); nextTxt = s.done ? nextUp(+b.dataset.e) : ''; if (s.done) startRest(s.wu ? wuRest(it, k) : (it.rest || 90)); },
  wmSet: b => { const it = S.active.items[+b.dataset.e]; it.m = b.dataset.m; it.sets.forEach(x => x.m = it.m); save(); render(); toast(it.m === 'U' ? 'U: peso de un lado (una mancuerna, un brazo o una pierna)' : 'S: peso sumado de los dos lados'); },
  addSet: b => { const it = S.active.items[+b.dataset.e], l = it.sets.filter(x => !x.wu).pop(); it.sets.push({ w: l ? l.w : '', r: l ? l.r : '', done: false, ...(l && l.m ? { m: l.m } : {}) }); save(); render(); },
  delSet: b => { const st = S.active.items[+b.dataset.e].sets; if (st.filter(x => !x.wu).length > 1) st.pop(); save(); render(); },
  exMenu: b => { const e = +b.dataset.e; sheet(exOf(S.active.items[e].exId).name, `<div class="grid2"><button data-a="exMv" data-e="${e}" data-d="-1">↑ Subir</button><button data-a="exMv" data-e="${e}" data-d="1">↓ Bajar</button></div><button class="danger" style="width:100%;margin-top:10px" data-a="exDel" data-e="${e}">Quitar ejercicio</button>`); },
  exMv: b => { const a = S.active.items, e = +b.dataset.e, t = e + +b.dataset.d; if (t >= 0 && t < a.length) [a[e], a[t]] = [a[t], a[e]]; save(); closeSheet(); render(); },
  exDel: b => { S.active.items.splice(+b.dataset.e, 1); save(); closeSheet(); render(); },
  pickEx: b => exPicker(id => { if (b.dataset.for === 'rt') { rtDraft.items.push({ exId: id, sets: 3, reps: '8-12', rest: 90, ...(exOf(id).tech ? { tech: exOf(id).tech } : {}) }); drawRt(); } else { S.active.items.push({ exId: id, reps: '', rest: 90, tech: exOf(id).tech || '', sets: [...wuSets(id, S.active.routineId), { w: '', r: '', done: false }] }); save(); render(); } }),
  exPick: b => exPickCb && exPickCb(b.dataset.id),
  finishWk: () => { const A = S.active; A.items.forEach(i => i.sets = i.sets.filter(s => s.done)); A.items = A.items.filter(i => i.sets.length);
    if (!A.items.length) return toast('Marca al menos una serie con ✓');
    A.end = Date.now(); delete A.restEnd; S.workouts.push(A); S.active = null; stopRest(); save(); remindSync(true); toast('¡Entreno guardado!'); location.hash = 'entreno'; render(); },
  discardWk: b => { if (b.dataset.sure) { S.active = null; stopRest(); save(); render(); } else { b.dataset.sure = 1; b.textContent = 'Toca otra vez para descartar'; } },
  restAdd: () => { audioUnlock(); if (rest) { rest.end += 15000; S.active && (S.active.restEnd = rest.end, save()); restTick(); rest && pushSchedule(); } },
  restSub: () => { audioUnlock(); if (rest) { rest.end -= 15000; S.active && (S.active.restEnd = rest.end, save()); restTick(); rest ? pushSchedule() : pushCancel(); } },
  pushOn: () => pushEnable(),
  beepTest: () => { audioUnlock(); setTimeout(() => beep(true), 400); },
  pushOff: () => pushDisable(),
  pushTestR: async () => { const msg = t => { const el = $('#pushMsg'); if (el) el.textContent = t; }; msg('Enviando…');
    try { const st = await (await fetch(PUSH_URL + '/remind', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sub: S.push, op: 'test' }) })).json();
      if (st.status < 300) msg('✓ Apple ha aceptado el aviso de racha: te debería llegar ahora. Si no llega, mira Ajustes del iPhone → Notificaciones → Forja (y que no esté activo un modo Concentración).');
      else if (st.status === 404 || st.status === 410) { msg('Esta activación ya no vale: pulsa «Reactivar avisos».'); }
      else msg(`Apple ha rechazado el aviso (error ${st.status}${st.text ? ': ' + st.text : ''}). Pulsa «Reactivar avisos» y vuelve a probar; si sigue, mándame captura.`);
    } catch (e) { msg('No se pudo contactar con el servidor. ¿Tienes conexión?'); } },
  pushRenew: async () => { try { const reg = await navigator.serviceWorker.ready, old = await reg.pushManager.getSubscription(); if (old) { await pushCall('/remind', { on: false }); await old.unsubscribe(); } } catch (e) {} S.push = null; save(); await pushEnable(); },
  pushTest: async () => { const ok = await pushCall('/schedule', { at: Date.now() + 10000, title: 'Prueba de Forja', body: 'Si ves esto, los avisos funcionan 💪' });
    const msg = t => { const el = $('#pushMsg'); if (el) el.textContent = t; };
    if (!ok) return msg('No se pudo contactar con el servidor. ¿Tienes conexión?');
    msg('Enviado. Bloquea el móvil o sal de la app: en 10 s te llega.');
    setTimeout(async () => { try { const st = await (await fetch(PUSH_URL + '/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sub: S.push }) })).json();
      if (!st) return; if (st.status < 300) msg('✓ Apple ha aceptado el aviso. Si no te ha llegado, mira Ajustes del iPhone → Notificaciones → Forja.');
      else if (st.status === 404 || st.status === 410) { await pushDisable(); toast('Esta activación ya no vale: pulsa «Activar avisos» otra vez'); }
      else msg(`Apple ha rechazado el aviso (error ${st.status}). Mándame captura de esto.`); } catch (e) {} }, 13000); },
  restStop: () => stopRest(),
  showWk: b => showWorkout(b.dataset.id),
  wkNav: b => { wkOff = Math.min(0, wkOff + +b.dataset.d); render(); },
  exHist: b => exHistSheet(b.dataset.id),
  exInfo: b => exInfoSheet(b.dataset.id),
  muscMap: () => muscleMapSheet(),
  delWk: b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Toca otra vez para borrar'; return; } S.workouts = S.workouts.filter(w => w.id !== b.dataset.id); save(); closeSheet(); render(); },
  hevyRoutines: () => {
    const hw = S.workouts.filter(w => w.hevy), counts = {}; hw.forEach(w => counts[w.name] = (counts[w.name] || 0) + 1);
    const names = Object.keys(counts).filter(n => counts[n] >= 3); let made = 0;
    if (names.length) S.routines = S.routines.filter(r => !['r-torso', 'r-pierna'].includes(r.id)); // fuera las rutinas de ejemplo
    names.forEach(n => { if (S.routines.some(r => r.name === n)) return; const last3 = hw.filter(w => w.name === n).slice(-3); routineFromWorkout(last3.reduce((a, w) => w.items.length > a.items.length ? w : a)); made++; });
    // días habituales: el día de la semana más frecuente de cada rutina en los últimos 90 días
    const byDow = {};
    hw.slice(-40).forEach(w => { if (!names.includes(w.name)) return; const d = new Date(w.start).getDay(); (byDow[d] ||= {})[w.name] = (byDow[d][w.name] || 0) + 1; });
    let sched = 0; const week = {}; Object.entries(byDow).forEach(([d, c]) => { const [n, k] = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (k >= 2) { const r = S.routines.filter(x => x.name === n).pop(); if (r) { week[d] = r.id; sched++; } } });
    if (sched) S.routineWeek = week; else Object.keys(S.routineWeek).forEach(d => { if (!S.routines.some(r => r.id === S.routineWeek[d])) delete S.routineWeek[d]; });
    save(); render(); toast(`${made} rutinas creadas${sched ? ` y ${sched} días asignados` : ''}`); },
  measure: b => measureSheet(b.dataset.k),
  delMeasure: b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Toca otra vez para borrar'; return; } const d = S.days[b.dataset.k]; if (d) { delete d.weight; delete d.meas; } save(); closeSheet(); render(); },
  hideProg: () => { S.showProg = false; save(); render(); toast('Puedes volver a activarlo en Ajustes'); },
  wkToRt: b => { const r = routineFromWorkout(S.workouts.find(w => w.id === b.dataset.id)); closeSheet(); location.hash = 'entreno'; render(); toast(`Rutina “${r.name}” creada`); },
  editRt: b => routineEditor(b.dataset.id),
  rtMove: b => { const a = rtDraft.items, i = +b.dataset.n, t = i + +b.dataset.d; if (t >= 0 && t < a.length) [a[i], a[t]] = [a[t], a[i]]; drawRt(); },
  rtDelEx: b => { rtDraft.items.splice(+b.dataset.n, 1); drawRt(); },
  rtSave: () => { const i = S.routines.findIndex(x => x.id === rtDraft.id); rtDraft.name = rtDraft.name.trim() || 'Rutina'; if (i >= 0) S.routines[i] = rtDraft; else S.routines.push(rtDraft); save(); closeSheet(); render(); toast('Rutina guardada'); },
  rtDel: b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Seguro?'; return; } S.routines = S.routines.filter(x => x.id !== rtDraft.id); Object.keys(S.routineWeek).forEach(k => { if (S.routineWeek[k] === rtDraft.id) delete S.routineWeek[k]; }); save(); closeSheet(); render(); },
  delAct: b => { dayOf(cur, true).garmin.acts.splice(+b.dataset.i, 1); save(); render(); },
  applySug: () => { Object.assign(S.goals, suggest()); save(); render(); toast('Objetivos actualizados'); },
  betaPull: () => { const raw = localStorage.getItem('forja.beta.v1');
    if (!raw) return toast('Desde aquí no se ve Forja β (en iPhone cada app guarda sus datos aparte). Usa «Añadir desde una copia».');
    try { toast(mergeFrom(JSON.parse(raw))); render(); } catch (e) { toast('No se pudo leer Forja β'); } },
  export: () => { const blob = new Blob([JSON.stringify(S)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `forja-copia-${todayKey()}.json`; document.body.appendChild(a); a.click(); a.remove(); },
  reset: b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Toca otra vez: se borrará todo'; return; } S = fresh(); save(); render(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && ACT[b.dataset.a]) { e.preventDefault(); ACT[b.dataset.a](b, e); } });

/* Entradas */
document.addEventListener('change', e => {
  const t = e.target, i = t.dataset.i; if (!i) return;
  if (i === 'planWeek') { if (t.value) S.planWeek[t.dataset.d] = t.value; else delete S.planWeek[t.dataset.d]; }
  else if (i === 'remind') { S.remind = t.value === '1'; save(); remindSync(true); toast(S.remind ? 'Recordatorios activados: 10:00 y 17:00' : 'Recordatorios desactivados'); return; }
  else if (i === 'rtWeek') { remindSync(); if (t.value) S.routineWeek[t.dataset.d] = t.value; else delete S.routineWeek[t.dataset.d]; }
  else if (i === 'prof') { S.profile[t.dataset.k] = t.type === 'number' ? num(t.value) : t.value; save(); return render(); }
  else if (i === 'store') { S.store = t.value; }
  else if (i === 'warmups') { S.warmups = num(t.value); syncWarmups(true); }
  else if (i === 'showProg') { S.showProg = t.value === '1'; }
  else if (i === 'sound') { S.sound = t.value; loudEl = null; loudReady = false; audioUnlock(); save(); setTimeout(() => beep(true), 300); return; }
  else if (i === 'loudRest') { S.loudRest = t.value === '1'; if (S.loudRest) { loudReady = false; loudUnlock(); } }
  else if (i === 'goal') { S.goals[t.dataset.k] = num(t.value); }
  else if (i === 'rcg') { return drawRecipe(); }
  else if (i === 'gar') { const g = dayOf(cur, true).garmin; if (t.value === '') delete g[t.dataset.k]; else g[t.dataset.k] = num(t.value); save(); return render(); }
  save();
});
document.addEventListener('input', e => {
  const t = e.target, i = t.dataset.i;
  if (i === 'set') { const e = +t.dataset.e, it = S.active.items[e]; it.sets[+t.dataset.s][t.dataset.k] = t.value.replace(',', '.'); save();
    // al escribir el peso de trabajo, actualiza al momento el peso sugerido de las aproximaciones
    if (t.dataset.k === 'w' && it.sets[+t.dataset.s] === it.sets.find(x => !x.wu)) { const prev = lastSetsOf(it.exId, S.active.id, S.active.date);
      it.sets.forEach((x, k) => { if (!x.wu) return; const el = document.querySelector(`[data-i="set"][data-e="${e}"][data-s="${k}"][data-k="w"]`); if (el) el.placeholder = setInfo(it, k, prev).wPh; }); } }
  else if (i === 'rcg') { rc.items[+t.dataset.n].g = num(t.value); }
  else if (i === 'rt') { rtDraft.items[+t.dataset.n][t.dataset.k] = t.dataset.k === 'reps' ? t.value : num(t.value); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

// iPhone: al cerrar el teclado a veces deja la barra de abajo y el descanso a media pantalla.
// Mientras el teclado está abierto los ocultamos y, al cerrarse, los recolocamos a la fuerza.
(() => { const vv = window.visualViewport; let kb = false;
  const fix = () => { window.scrollTo(window.scrollX, window.scrollY);
    document.querySelectorAll('nav.tabs, .timer').forEach(el => { el.style.display = 'none'; void el.offsetHeight; el.style.display = ''; }); };
  const chk = () => { const open = !!vv && (window.innerHeight - vv.height - vv.offsetTop) > 120;
    if (open !== kb) { kb = open; document.body.classList.toggle('kb', open); if (!open) { fix(); setTimeout(fix, 250); } } };
  if (vv) { vv.addEventListener('resize', chk); vv.addEventListener('scroll', chk); }
  document.addEventListener('focusout', e => { if (e.target.matches?.('input,textarea,select')) setTimeout(() => { if (!document.activeElement?.matches?.('input,textarea,select')) { chk(); fix(); } }, 120); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(fix, 100); });
})();
/* Arranque */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  // Busca versión nueva al abrir y al volver a la app; si la hay, recarga sola (los datos no se tocan)
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => { reg.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }); }).catch(() => {});
  let reloaded = false, hadCtl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadCtl || reloaded) { hadCtl = true; return; } reloaded = true; location.reload(); });
}
// Comprueba en el servidor si hay versión nueva (saltándose cachés) y, si la hay, borra la caché de la app y recarga. Los datos no se tocan.
async function checkUpdate(manual) {
  try {
    const t = await (await fetch('app.js?_v=' + Date.now(), { cache: 'no-store' })).text(), m = t.match(/const APPV = '(\d+)'/);
    if (m && +m[1] > +APPV) {
      const last = +sessionStorage.getItem('forja.upd') || 0; if (!manual && Date.now() - last < 3e5) return; sessionStorage.setItem('forja.upd', Date.now());
      toast('Actualizando a la versión ' + m[1] + '…');
      try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch (e) {}
      try { const ks = await caches.keys(); await Promise.all(ks.filter(k => k.startsWith(BETA ? 'forja-beta-' : 'forja-v')).map(k => caches.delete(k))); } catch (e) {}
      setTimeout(() => location.reload(), 700);
    } else if (manual) toast('Ya tienes la última versión (' + APPV + ')');
  } catch (e) { if (manual) toast('Sin conexión: no se pudo comprobar'); }
}
setTimeout(() => checkUpdate(false), 2500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(false); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && cur !== todayKey() && viewName() === 'hoy') { cur = todayKey(); render(); } });
syncWarmups(); render(); resumeRest(); pushCheck().then(() => remindSync());
}
