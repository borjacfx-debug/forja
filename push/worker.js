// Forja · avisos de descanso
// La app pide "avísame a tal hora"; este servidor guarda la petición en un Durable Object
// y, a esa hora, manda una notificación push (Web Push con VAPID, cifrada aes128gcm).
// Solo guarda la suscripción push y la hora: nada de entrenos ni datos personales.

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
async function sendPush(sub, msg, env) {
  const body = await encrypt(sub, JSON.stringify(msg));
  return fetch(sub.endpoint, { method: 'POST', body, headers: {
    authorization: await vapidAuth(sub.endpoint, env), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream',
    ttl: '120', urgency: 'high', topic: 'descanso' } });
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

export default {
  async fetch(req, env) {
    const h = cors(req, env), url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    if (req.method === 'GET' && url.pathname === '/') return new Response('Forja avisos OK', { headers: h });
    if (req.method !== 'POST' || !['/schedule', '/cancel', '/status'].includes(url.pathname)) return new Response('no', { status: 404, headers: h });
    let d; try { d = await req.json(); } catch (e) { return new Response('json', { status: 400, headers: h }); }
    if (!validSub(d.sub || {}, env)) return new Response('sub', { status: 400, headers: h });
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
