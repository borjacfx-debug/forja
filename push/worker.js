// Forja · avisos de descanso
// La app pide "avísame a tal hora"; este servidor guarda la petición en un Durable Object
// y, a esa hora, manda una notificación push (Web Push con VAPID, cifrada aes128gcm).
// Solo guarda la suscripción push y la hora: nada de entrenos ni datos personales.
// Recordatorios de racha (/remind): guarda además los nombres de rutina de cada día de la semana,
// la racha y si ya entrenaste hoy, para avisar a las 10:00 y 17:00 los días que toca entrenar.

const ORIGINS = ['https://borjacfx-debug.github.io'];
const PUSH_HOSTS = /(^|\.)(push\.apple\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const MAX_AHEAD = 30 * 60e3;

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; a.forEach(x => { o.set(x, i); i += x.length; }); return o; };

function cors(req, env) {
  const o = req.headers.get('origin') || '';
  const ok = ORIGINS.includes(o) || (env.ALLOW_LOCAL === '1' && /^http:\/\/localhost(:\d+)?$/.test(o));
  return { 'access-control-allow-origin': ok ? o : ORIGINS[0], 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'vary': 'origin' };
}
function validSub(sub, env) {
  try { const u = new URL(sub.endpoint);
    if (env.ALLOW_LOCAL === '1' && u.hostname === 'localhost') return !!(sub.keys?.p256dh && sub.keys?.auth);
    return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname) && !!(sub.keys?.p256dh && sub.keys?.auth);
  } catch (e) { return false; }
}

// JWT ES256 de VAPID
async function vapidAuth(endpoint, env) {
  const jwk = JSON.parse(env.VAPID_PRIVATE_JWK);
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${env.VAPID_PUBLIC}`;
}

// Cifrado del mensaje (RFC 8291, aes128gcm)
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
async function encrypt(sub, text) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
async function sendPush(sub, msg, env, topic = 'descanso') {
  const body = await encrypt(sub, JSON.stringify(msg));
  // Topic: Apple lo lee como base64url, así que debe tener una longitud válida (múltiplo de 4, máx. 32): 'descanso' y 'rachadia' valen, 'racha' no
  return fetch(sub.endpoint, { method: 'POST', body, headers: {
    authorization: await vapidAuth(sub.endpoint, env), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream',
    ttl: topic === 'descanso' ? '120' : '3600', urgency: 'high', topic } });
}

export class RestTimer {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch(req) {
    const d = await req.json();
    if (d.op === 'status') return Response.json((await this.state.storage.get('last')) || null);
    if (d.op === 'cancel') { await this.state.storage.deleteAlarm(); await this.state.storage.delete('job'); return new Response('ok'); }
    await this.state.storage.put('job', { sub: d.sub, msg: d.msg });
    await this.state.storage.setAlarm(d.at);
    return new Response('ok');
  }
  async alarm() {
    const job = await this.state.storage.get('job'); if (!job) return;
    await this.state.storage.delete('job');
    const r = await sendPush(job.sub, job.msg, this.env), text = r.ok ? '' : (await r.text()).slice(0, 200);
    await this.state.storage.put('last', { status: r.status, text, at: Date.now() }); // lo consulta la app (/status)
    if (!r.ok) console.log('push', r.status, text);
  }
}

// Fecha y hora locales de una zona horaria
function localParts(ts, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' }).formatToParts(new Date(ts)).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, h: +p.hour % 24, m: +p.minute, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
}
const addDay = (k, n) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dowOf = k => new Date(k + 'T12:00:00Z').getUTCDay();
// Próxima hora de aviso (en hora local de tz), en milisegundos UTC
function nextAt(now, tz, hours) {
  for (let step = 0; step < 50; step++) { // busca a saltos de hora en punto
    const t = Math.floor(now / 3600e3) * 3600e3 + (step + 1) * 3600e3, lp = localParts(t, tz);
    if (lp.m === 0 && hours.includes(lp.h)) return t;
    if (lp.m !== 0) { const t2 = t - lp.m * 60e3; if (t2 > now && hours.includes(localParts(t2, tz).h)) return t2; }
  }
  return now + 24 * 3600e3;
}
export class Reminder {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch(req) {
    const d = await req.json();
    if (d.op === 'status') return Response.json((await this.state.storage.get('last')) || null);
    if (d.op === 'test') { const r = await sendPush(d.sub, { title: '🔥 Prueba de recordatorio', body: 'Así te llegará el aviso de la racha a las 10:00 y 17:00' }, this.env, 'rachadia');
      const last = { status: r.status, text: r.ok ? '' : (await r.text()).slice(0, 200), at: Date.now(), test: true }; await this.state.storage.put('last', last); if (!r.ok) console.log('racha test', r.status, last.text); return Response.json(last); }
    if (!d.on) { await this.state.storage.deleteAll(); await this.state.storage.deleteAlarm(); return new Response('off'); }
    const cfg = { sub: d.sub, plan: d.plan, streak: d.streak, asOf: d.asOf, todayDone: d.todayDone, hours: d.hours, tz: d.tz };
    await this.state.storage.put('cfg', cfg);
    await this.state.storage.setAlarm(nextAt(Date.now(), cfg.tz, cfg.hours));
    return new Response('ok');
  }
  async alarm() {
    const c = await this.state.storage.get('cfg'); if (!c) return;
    const now = Date.now(), lp = localParts(now + 60e3, c.tz), today = lp.date;
    await this.state.storage.setAlarm(nextAt(now + 60e3, c.tz, c.hours));
    const name = c.plan[lp.dow] || '';
    if (!name) return; // día de descanso: no molesta
    // Racha a hoy: si desde la última vez que se abrió la app se saltó un día de entreno, se ha perdido
    let streak = c.streak, done = false;
    if (c.asOf === today) done = !!c.todayDone;
    else if (c.asOf < today) {
      for (let k = c.asOf; k < today; k = addDay(k, 1)) {
        const planned = !!c.plan[dowOf(k)], ok = k === c.asOf ? (c.todayDone || !planned) : !planned;
        if (!ok) { streak = 0; break; }
        if (!(k === c.asOf && c.todayDone)) streak++;
      }
    }
    if (done) return; // ya entrenaste hoy
    const msg = lp.h < 14
      ? { title: streak ? `🔥 Racha de ${streak} ${streak === 1 ? 'día' : 'días'}` : '🔥 Empieza hoy tu racha', body: `Hoy toca ${name}. ¡A por ello!` }
      : { title: '⏳ Aún no has entrenado hoy', body: streak ? `Toca ${name}. ¡No pierdas tu racha de ${streak} ${streak === 1 ? 'día' : 'días'}!` : `Toca ${name}. ¡Empieza tu racha hoy!` };
    const r = await sendPush(c.sub, msg, this.env, 'rachadia'), text = r.ok ? '' : (await r.text()).slice(0, 200);
    await this.state.storage.put('last', { status: r.status, text, at: Date.now() }); if (!r.ok) console.log('racha', r.status, text);
    if (r.status === 404 || r.status === 410) { await this.state.storage.deleteAll(); await this.state.storage.deleteAlarm(); } // suscripción caducada
  }
}

export default {
  async fetch(req, env) {
    const h = cors(req, env), url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    if (req.method === 'GET' && url.pathname === '/') return new Response('Forja avisos OK', { headers: h });
    if (req.method !== 'POST' || !['/schedule', '/cancel', '/status', '/remind'].includes(url.pathname)) return new Response('no', { status: 404, headers: h });
    let d; try { d = await req.json(); } catch (e) { return new Response('json', { status: 400, headers: h }); }
    if (!validSub(d.sub || {}, env)) return new Response('sub', { status: 400, headers: h });
    if (url.pathname === '/remind') {
      const rs = env.REMIND.get(env.REMIND.idFromName(d.sub.endpoint));
      if (d.op === 'status' || d.op === 'test') return new Response(await (await rs.fetch('https://do/', { method: 'POST', body: JSON.stringify({ op: d.op, sub: d.sub }) })).text(), { headers: { ...h, 'content-type': 'application/json' } });
      if (!d.on) { await rs.fetch('https://do/', { method: 'POST', body: JSON.stringify({ on: false }) }); return new Response('ok', { headers: h }); }
      let tz = 'Europe/Madrid'; try { new Intl.DateTimeFormat('en', { timeZone: d.tz }); tz = String(d.tz); } catch (e) {}
      const plan = {}; for (let i = 0; i < 7; i++) plan[i] = String(d.plan?.[i] || '').slice(0, 40);
      const hours = (Array.isArray(d.hours) ? d.hours : [10, 17]).map(Number).filter(x => x >= 0 && x < 24).slice(0, 4);
      const asOf = /^\d{4}-\d{2}-\d{2}$/.test(d.asOf) ? d.asOf : localParts(Date.now(), tz).date;
      await rs.fetch('https://do/', { method: 'POST', body: JSON.stringify({ on: true, sub: d.sub, plan, streak: Math.max(0, Math.min(9999, Number(d.streak) || 0)), asOf, todayDone: !!d.todayDone, hours, tz }) });
      return new Response('ok', { headers: h });
    }
    const stub = env.TIMER.get(env.TIMER.idFromName(d.sub.endpoint));
    if (url.pathname === '/status') return new Response(await (await stub.fetch('https://do/', { method: 'POST', body: JSON.stringify({ op: 'status' }) })).text(), { headers: { ...h, 'content-type': 'application/json' } });
    if (url.pathname === '/cancel') { await stub.fetch('https://do/', { method: 'POST', body: JSON.stringify({ op: 'cancel' }) }); return new Response('ok', { headers: h }); }
    const at = Number(d.at), now = Date.now();
    if (!(at > now - 5e3 && at < now + MAX_AHEAD)) return new Response('at', { status: 400, headers: h });
    const msg = { title: String(d.title || 'Descanso terminado').slice(0, 80), body: String(d.body || '¡A por la siguiente serie!').slice(0, 160) };
    await stub.fetch('https://do/', { method: 'POST', body: JSON.stringify({ sub: d.sub, at: Math.max(at, now), msg }) });
    return new Response('ok', { headers: h });
  }
};
