// Forja · figura anatómica 3D propia (modelada por código, sin imágenes de terceros).
// Un único renderizador WebGL dibuja en:
//   <canvas class="fx3" data-n="nombre" data-mu="músculo">   → animación del ejercicio
//   <img class="fx3i" data-n data-mu>                         → miniatura fija (se genera una vez y se guarda)
//   <canvas class="fx3" data-k="map" data-view="front|back" data-hl='{"chest":3,...}'> → mapa de músculos
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, SphereGeometry, CapsuleGeometry, CylinderGeometry, BoxGeometry, PlaneGeometry,
  MeshStandardMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, Vector3, Vector2, CanvasTexture, ACESFilmicToneMapping, SRGBColorSpace,
  Line, BufferGeometry, LineBasicMaterial, Float32BufferAttribute, RepeatWrapping, Color } from 'three';

const D2R = Math.PI / 180;

/* ---------- Texturas y materiales ---------- */
function fiberMap() { // relieve de fibras musculares (mapa de normales hecho a mano)
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H), h = new Float32Array(W);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const waves = [...Array(9)].map(() => [2 + rnd() * 40, rnd() * 6.28, .3 + rnd()]);
  for (let i = 0; i < W; i++) { let v = 0; for (const [f, p, a] of waves) v += Math.sin(i / W * 6.283 * f + p) * a / Math.sqrt(f); h[i] = v + (rnd() - .5) * .25; }
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) {
    const sh = Math.sin(y / H * 6.283 * 2 + i * .02) * 1.5, a = Math.floor(i + sh + W) % W, b = (a + 1) % W, d = (h[b] - h[a]) * 6;
    const o = (y * W + i) * 4; img.data[o] = 128 + Math.max(-110, Math.min(110, d * 60)); img.data[o + 1] = 128; img.data[o + 2] = 255; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(3, 1); return t;
}
let FIB = null;
const mat = (color, o = {}) => new MeshStandardMaterial({ color, roughness: .5, metalness: .02, ...o });
const M = {};
function makeMats() {
  FIB = fiberMap();
  const fib = { normalMap: FIB, normalScale: new Vector2(.55, .55) };
  M.core = mat('#c4c9d0', { roughness: .55 });
  M.skin = mat('#c8ccd3', { roughness: .55 });
  M.mus = mat('#e4e6ea', { ...fib, roughness: .48 });
  M.prim = mat('#e01b1b', { ...fib, emissive: new Color('#600303'), roughness: .42 });
  M.sec = mat('#f4a3a0', { ...fib, emissive: new Color('#2a0505'), roughness: .45 });
  M.lv = [M.mus, mat('#f6d3d0', fib), mat('#f28a85', fib), mat('#e8443f', fib), M.prim]; // mapa: 0 a 4+ series
  M.steel = mat('#8a919b', { roughness: .3, metalness: .7 });
  M.dark = mat('#3b4048', { roughness: .4, metalness: .4 });
  M.pad = mat('#2a2e35', { roughness: .85 });
  M.plate = mat('#24272c', { roughness: .45, metalness: .3 });
}

/* ---------- Geometrías ---------- */
function shaped(kind) {
  const g = new SphereGeometry(1, 36, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i); let s = 1;
    if (kind === 'spindle') s = Math.pow(Math.max(0, 1 - y * y), .28);
    if (kind === 'tearDown') s = 1 + .35 * y;   // fino abajo
    if (kind === 'tearUp') s = 1 - .35 * y;     // fino arriba
    p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s);
  }
  g.computeVertexNormals(); return g;
}
const G = {};
const muscles = []; // {mesh, g}
function blob(parent, g, pos, r, rot, shape = 'egg', material) {
  const m = new Mesh(G[shape], material || (g ? M.mus : M.skin));
  m.position.set(...pos); m.scale.set(...r); if (rot) m.rotation.set(...rot.map(v => v * D2R));
  parent.add(m); if (g) muscles.push({ mesh: m, g }); return m;
}
function limb(parent, r, len, from = 0) { const m = new Mesh(new CapsuleGeometry(r, len, 6, 18), M.core); m.position.y = from - len / 2; parent.add(m); return m; }
function joint(parent, pos) { const g = new Group(); g.position.set(...pos); parent.add(g); return g; }

/* ---------- Cuerpo ---------- */
const J = {}; let root, body;
function buildBody() {
  G.egg = shaped('egg'); G.spindle = shaped('spindle'); G.tearDown = shaped('tearDown'); G.tearUp = shaped('tearUp');
  root = new Group(); root.rotation.order = 'YXZ';
  const pelvis = joint(root, [0, 0, 0]);
  blob(pelvis, null, [0, -.01, 0], [.15, .105, .104], null, 'egg', M.core);
  J.sp = joint(pelvis, [0, .05, 0]);
  blob(J.sp, null, [0, .1, 0], [.13, .145, .093], null, 'egg', M.core);
  for (const s of [1, -1]) {
    for (const [y, ry] of [[.175, .026], [.118, .027], [.06, .028]]) blob(J.sp, 'abs', [s * .031, y, .078], [.029, ry, .02], [0, s * 6, 0]);
    blob(J.sp, 'abs', [s * .029, -.005, .074], [.028, .042, .02], null, 'tearUp');
    blob(J.sp, 'obl', [s * .1, .085, .03], [.038, .105, .066], [0, 0, s * -6]);
    blob(J.sp, 'lowb', [s * .036, .1, -.07], [.028, .135, .03], null, 'spindle');
  }
  J.ch = joint(J.sp, [0, .2, 0]);
  blob(J.ch, null, [0, .1, 0], [.158, .168, .108], null, 'egg', M.core);
  for (const s of [1, -1]) {
    blob(J.ch, 'chest', [s * .07, .158, .078], [.078, .062, .036], [0, s * 20, s * -10]);
    blob(J.ch, 'chest', [s * .062, .2, .07], [.06, .032, .03], [0, s * 15, s * -18]);
    for (let i = 0; i < 3; i++) blob(J.ch, 'obl', [s * .128, .045 + i * .034, .05], [.018, .013, .022], [0, 0, s * -25]);
    blob(J.ch, 'lats', [s * .1, .07, -.042], [.06, .15, .046], [0, s * -10, s * 14], 'tearDown');
    blob(J.ch, 'upb', [s * .095, .175, -.08], [.05, .05, .03], [0, s * -20, 0]);
    blob(J.ch, 'traps', [s * .075, .262, -.028], [.032, .078, .043], [0, 0, s * 58], 'spindle');
  }
  blob(J.ch, 'upb', [0, .16, -.092], [.07, .1, .03], null, 'tearDown');
  blob(J.ch, 'traps', [0, .21, -.085], [.06, .07, .03], null, 'tearUp');
  const neck = joint(J.ch, [0, .27, 0]); limb(neck, .045, .04, .06);
  for (const s of [1, -1]) blob(neck, null, [s * .025, .035, .028], [.013, .05, .014], [-20, 0, s * -15], 'spindle');
  J.hd = joint(neck, [0, .075, 0]);
  blob(J.hd, null, [0, .08, -.005], [.074, .094, .088]);
  blob(J.hd, null, [0, .03, .03], [.056, .045, .052]);
  blob(J.hd, null, [0, .065, .088], [.011, .019, .013]);
  for (const s of [1, -1]) blob(J.hd, null, [s * .074, .068, -.005], [.012, .022, .014]);
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    const sh = J['sh' + L] = joint(J.ch, [s * .192, .225, 0]);
    blob(sh, 'fdelt', [s * .002, -.048, .036], [.034, .078, .033], [12, 0, 0], 'tearDown');
    blob(sh, 'sdelt', [s * .036, -.055, 0], [.032, .082, .041], [0, 0, s * 6], 'tearDown');
    blob(sh, 'rdelt', [s * .002, -.048, -.036], [.034, .076, .033], [-12, 0, 0], 'tearDown');
    limb(sh, .038, .24);
    blob(sh, 'bic', [0, -.158, .027], [.035, .098, .037], null, 'spindle');
    blob(sh, 'bic', [s * .022, -.2, .012], [.022, .052, .024], null, 'spindle');
    blob(sh, 'tri', [s * -.008, -.135, -.03], [.034, .115, .034], null, 'tearDown');
    blob(sh, 'tri', [s * .026, -.11, -.02], [.025, .085, .03], null, 'spindle');
    const el = J['el' + L] = joint(sh, [0, -.29, 0]);
    limb(el, .03, .2);
    blob(el, 'fore', [s * .016, -.065, .012], [.028, .095, .029], null, 'tearDown');
    blob(el, 'fore', [s * -.014, -.085, .004], [.025, .1, .027], null, 'tearDown');
    const ha = J['ha' + L] = joint(el, [0, -.248, 0]);
    blob(ha, null, [0, -.038, .004], [.028, .04, .014]);
    for (let f = 0; f < 4; f++) { const fg = joint(ha, [(f - 1.5) * .014 * s, -.07, .004]); fg.rotation.x = -60 * D2R; const m = new Mesh(new CapsuleGeometry(.0065, .035, 4, 8), M.skin); m.position.y = -.02; fg.add(m); }
    const th = joint(ha, [s * -.03, -.03, .012]); th.rotation.set(-40 * D2R, 0, s * 30 * D2R); { const m = new Mesh(new CapsuleGeometry(.008, .03, 4, 8), M.skin); m.position.y = -.02; th.add(m); }
    const hip = J['hip' + L] = joint(pelvis, [s * .086, -.045, 0]);
    limb(hip, .062, .36);
    blob(hip, 'quad', [0, -.2, .048], [.037, .17, .035], null, 'spindle');
    blob(hip, 'quad', [s * .04, -.21, .016], [.04, .175, .045], null, 'spindle');
    blob(hip, 'quad', [s * -.03, -.33, .036], [.035, .075, .036], null, 'tearUp');
    blob(hip, 'add', [s * -.04, -.12, 0], [.04, .135, .046], [0, 0, s * 8], 'tearDown');
    blob(hip, 'ham', [s * .022, -.21, -.04], [.031, .17, .035], null, 'spindle');
    blob(hip, 'ham', [s * -.02, -.21, -.04], [.03, .17, .035], null, 'spindle');
    blob(pelvis, 'glute', [s * .074, -.045, -.055], [.082, .09, .07], [0, 0, s * -6]);
    blob(pelvis, 'gmed', [s * .128, .008, -.02], [.045, .066, .055], [0, 0, s * -15]);
    const kn = J['kn' + L] = joint(hip, [0, -.43, 0]);
    blob(kn, null, [0, .005, .047], [.025, .03, .015]);
    limb(kn, .04, .36);
    blob(kn, 'calf', [s * -.02, -.11, -.036], [.03, .1, .035], null, 'tearDown');
    blob(kn, 'calf', [s * .02, -.1, -.033], [.026, .09, .03], null, 'tearDown');
    blob(kn, 'calf', [0, -.21, -.024], [.034, .09, .027], null, 'spindle');
    blob(kn, null, [s * .018, -.15, .03], [.018, .12, .02], null, 'spindle', M.mus);
    const an = J['an' + L] = joint(kn, [0, -.42, 0]);
    blob(an, null, [0, -.04, .055], [.04, .03, .112]);
    blob(an, null, [0, -.03, -.01], [.032, .035, .04]);
    J['toe' + L] = joint(an, [0, -.06, .17]);
  }
  body = new Group(); body.add(root);
}

/* ---------- Material de gimnasio ---------- */
const box = (w, h, d, m, pos, rot) => { const o = new Mesh(new BoxGeometry(w, h, d), m); o.position.set(...pos); if (rot) o.rotation.set(...rot.map(v => v * D2R)); return o; };
const cyl = (r, h, m, pos, rot) => { const o = new Mesh(new CylinderGeometry(r, r, h, 24), m); o.position.set(...pos); if (rot) o.rotation.set(...rot.map(v => v * D2R)); return o; };
const grp = (...ms) => { const g = new Group(); ms.forEach(m => g.add(m)); return g; };
const dumbbell = () => grp(cyl(.013, .2, M.steel, [0, 0, 0], [0, 0, 90]), cyl(.045, .035, M.plate, [.075, 0, 0], [0, 0, 90]), cyl(.045, .035, M.plate, [-.075, 0, 0], [0, 0, 90]));
const barbell = () => grp(cyl(.013, 1.5, M.steel, [0, 0, 0], [0, 0, 90]), cyl(.16, .04, M.plate, [.6, 0, 0], [0, 0, 90]), cyl(.16, .04, M.plate, [-.6, 0, 0], [0, 0, 90]), cyl(.025, .2, M.steel, [.7, 0, 0], [0, 0, 90]), cyl(.025, .2, M.steel, [-.7, 0, 0], [0, 0, 90]));
const bench = (len = 1.15, z = -.35, y = .44) => grp(box(.3, .07, len, M.pad, [0, y, z]), box(.06, y - .03, .06, M.dark, [0, (y - .03) / 2, z - len / 2 + .12]), box(.06, y - .03, .06, M.dark, [0, (y - .03) / 2, z + len / 2 - .12]), box(.5, .03, .06, M.dark, [0, .015, z - len / 2 + .12]), box(.5, .03, .06, M.dark, [0, .015, z + len / 2 - .12]));
const seat = (y = .42, back = true, z = 0) => grp(box(.36, .07, .4, M.pad, [0, y, z]), cyl(.03, y, M.dark, [0, y / 2, z]), box(.5, .03, .5, M.dark, [0, .015, z]), ...(back ? [box(.36, .6, .07, M.pad, [0, y + .35, z - .23], [-8, 0, 0])] : []));
const tower = (z = .55, y = 2.1) => grp(box(.09, y, .09, M.dark, [0, y / 2, z]), cyl(.045, .03, M.steel, [0, y - .05, z - .06], [0, 0, 90]), box(.5, .03, .4, M.dark, [0, .015, z]));
const mat2 = (w = .8, d = 1.8, z = 0) => grp(box(w, .025, d, M.pad, [0, .012, z]));
let DB, BAR, HANDLE, GRIP, CABLE, cableGeo, SLED, CARRY = {};
function buildTools() {
  DB = { L: dumbbell(), R: dumbbell() }; J.haL.add(DB.L); J.haR.add(DB.R); DB.L.position.y = DB.R.position.y = -.04;
  GRIP = { L: cyl(.016, .13, M.dark, [0, -.04, .01]), R: cyl(.016, .13, M.dark, [0, -.04, .01]) }; J.haL.add(GRIP.L); J.haR.add(GRIP.R);
  GRIP.L.rotation.x = GRIP.R.rotation.x = 90 * D2R;
  BAR = barbell(); HANDLE = grp(cyl(.014, .3, M.steel, [0, 0, 0], [0, 0, 90]));
  cableGeo = new BufferGeometry(); cableGeo.setAttribute('position', new Float32BufferAttribute(new Float32Array(6), 3));
  CABLE = new Line(cableGeo, new LineBasicMaterial({ color: '#4a5059' }));
  SLED = grp(box(.55, .04, .4, M.dark, [0, 0, 0]));
  CARRY.hackpad = grp(box(.42, .62, .07, M.pad, [0, .12, -.15]), box(.12, .07, .16, M.pad, [.15, .31, -.06]), box(.12, .07, .16, M.pad, [-.15, .31, -.06]));
  J.ch.add(CARRY.hackpad); CARRY.hackpad.visible = false;
}

/* ---------- Escena ---------- */
let R, scene, cam, shadow, key;
function init() {
  const c = document.createElement('canvas');
  R = new WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.toneMapping = ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = SRGBColorSpace; R.setClearColor(0, 0);
  makeMats(); buildBody(); buildTools();
  scene = new Scene(); cam = new PerspectiveCamera(28, 1, .05, 20);
  scene.add(new HemisphereLight('#ffffff', '#59606a', 1.5));
  key = new DirectionalLight('#ffffff', 2.3); scene.add(key);
  const fill = new DirectionalLight('#dfe8ff', .8); fill.position.set(-3, 1, 1.5); scene.add(fill);
  const rim = new DirectionalLight('#ffffff', 1.2); rim.position.set(-1.5, 2, -3); scene.add(rim);
  const back = new DirectionalLight('#ffffff', .9); back.position.set(1.5, 1, -3); scene.add(back);
  const t = document.createElement('canvas'); t.width = t.height = 128; const x = t.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  shadow = new Mesh(new PlaneGeometry(1.5, 1.5), new MeshBasicMaterial({ map: new CanvasTexture(t), transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .002;
  scene.add(shadow, body, BAR, HANDLE, CABLE, SLED);
}

/* ---------- Posturas ----------
 root: [x, y, z, inclinación (+ boca abajo, − boca arriba), giro, de lado]; sp/ch: flexión de tronco; hd: cabeza;
 sh: [elevación al frente, separación lateral, rotación]; el: codo; hip: [flexión, separación]; kn: rodilla; an: punta del pie (+ estira).
 shL, shR, hipL… para cada lado; si no, igual en los dos. */
const N0 = { root: [0, .95, 0, 0, 0, 0], sp: 0, ch: 0, hd: 0, sh: [0, 7, 0], el: 10, hip: [0, 3], kn: 2, an: 0 };
const get = (P, k) => P[k] ?? (/[LR]$/.test(k) ? P[k.slice(0, -1)] : undefined) ?? N0[k] ?? N0[k.slice(0, -1)];
const KEYS = ['root', 'sp', 'ch', 'hd', ...['sh', 'el', 'hip', 'kn', 'an'].flatMap(k => [k + 'L', k + 'R'])];
function lerpP(A, B, t) { const o = {}; for (const k of KEYS) { const a = get(A, k), b = get(B, k); o[k] = Array.isArray(a) ? a.map((v, i) => v + ((b[i] ?? 0) - v) * t) : a + (b - a) * t; } return o; }
function apply(p) {
  const r = p.root;
  root.position.set(r[0], r[1], r[2]); root.rotation.set(r[3] * D2R, r[4] * D2R, (r[5] || 0) * D2R);
  J.sp.rotation.x = p.sp * D2R; J.ch.rotation.x = p.ch * D2R; J.hd.rotation.x = p.hd * D2R;
  for (const L of ['L', 'R']) {
    const s = L === 'L' ? 1 : -1, sh = p['sh' + L], hip = p['hip' + L];
    J['sh' + L].rotation.set(-sh[0] * D2R, s * (sh[2] || 0) * D2R, s * sh[1] * D2R);
    J['el' + L].rotation.x = -p['el' + L] * D2R;
    J['hip' + L].rotation.set(-hip[0] * D2R, 0, s * (hip[1] || 0) * D2R);
    J['kn' + L].rotation.x = p['kn' + L] * D2R;
    J['an' + L].rotation.x = p['an' + L] * D2R;
  }
}
const V = new Vector3(), V2 = new Vector3();
function anchorTo(what, side, target) {
  body.updateMatrixWorld(true);
  if (side) J[what + side].getWorldPosition(V); else { J[what + 'L'].getWorldPosition(V); J[what + 'R'].getWorldPosition(V2); V.add(V2).multiplyScalar(.5); }
  root.position.add(new Vector3(...target).sub(V));
}

/* ---------- Tipos de ejercicio ----------
 m: músculos principales, s: secundarios, cam: [ángulo alrededor (0 = de frente, 180 = de espaldas), altura, distancia, mirar a y] */
const SIT = [0, .59, 0, 0, 0, 0];
const K = {
  pressH: { m: ['chest'], s: ['fdelt', 'tri'], tool: 'bar', scene: () => bench(), cam: [62, .95, 3, .55],
    a: { root: [0, .6, -.1, -90, 0], sh: [-5, 72, 0], el: 95, hip: [-5, 10], kn: 85, hd: -4 }, b: { root: [0, .6, -.1, -90, 0], sh: [88, 12, 0], el: 5, hip: [-5, 10], kn: 85, hd: -4 } },
  pressI: { m: ['chest', 'fdelt'], s: ['tri'], tool: 'db', scene: () => grp(box(.3, .07, .72, M.pad, [0, .69, -.27], [35, 0, 0]), box(.3, .07, .36, M.pad, [0, .45, .2]), box(.06, .42, .06, M.dark, [0, .21, 0]), box(.5, .03, .6, M.dark, [0, .015, 0])), cam: [55, 1, 3.1, .8],
    a: { root: [0, .645, .08, -55, 0], sh: [10, 70, 0], el: 100, hip: [55, 10], kn: 80 }, b: { root: [0, .645, .08, -55, 0], sh: [92, 18, 0], el: 6, hip: [55, 10], kn: 80 } },
  pressO: { m: ['fdelt', 'sdelt'], s: ['tri', 'traps'], tool: 'db', scene: () => seat(), cam: [30, 1.1, 3.1, .95],
    a: { root: SIT, sh: [10, 85, 0], el: 125, hip: [88, 10], kn: 88 }, b: { root: SIT, sh: [12, 168, 0], el: 10, hip: [88, 10], kn: 88 } },
  pull: { m: ['lats'], s: ['bic', 'upb', 'rdelt'], tool: 'handle', cable: [0, 2.15, .05], scene: () => grp(seat(.42, false), tower(.55, 2.3), box(.08, .08, .55, M.dark, [0, 2.22, .3]), box(.36, .08, .12, M.pad, [0, .77, .22])), cam: [-150, 1.25, 3.3, 1.05],
    a: { root: [0, .59, 0, -8, 0], sh: [172, 28, 0], el: 8, hip: [95, 10], kn: 95 }, b: { root: [0, .59, 0, -14, 0], sh: [40, 62, 0], el: 120, hip: [95, 10], kn: 95, hd: -8 } },
  row: { m: ['upb', 'lats'], s: ['bic', 'rdelt'], tool: 'grip', scene: () => grp(seat(.42, false), box(.32, .5, .08, M.pad, [0, .98, .3], [8, 0, 0]), box(.06, .9, .06, M.dark, [0, .5, .4]), box(.6, .03, .7, M.dark, [0, .015, .15])), cam: [-135, 1.2, 3.1, .85],
    a: { root: SIT, sp: 14, sh: [82, 14, 0], el: 6, hip: [92, 12], kn: 85, an: 5 }, b: { root: SIT, sp: 10, sh: [-8, 32, 0], el: 105, hip: [92, 12], kn: 85, an: 5 } },
  curl: { m: ['bic'], s: ['fore'], tool: 'db', scene: () => grp(box(.36, .42, .07, M.pad, [0, 1.0, .32], [-50, 0, 0]), box(.4, .07, .3, M.pad, [0, .42, -.05]), cyl(.03, .42, M.dark, [0, .21, -.05]), box(.5, .03, .5, M.dark, [0, .015, 0])), cam: [50, 1.1, 3, .95],
    a: { root: [0, .59, -.05, 0, 0], sp: 10, sh: [45, 10, 0], el: 10, hip: [88, 10], kn: 90 }, b: { root: [0, .59, -.05, 0, 0], sp: 10, sh: [45, 10, 0], el: 125, hip: [88, 10], kn: 90 } },
  triceps: { m: ['tri'], tool: 'handle', cable: [0, 2.1, .45], scene: () => tower(.5), cam: [-110, 1.15, 3.2, 1.05],
    a: { sp: 12, sh: [8, 8, 0], el: 95, hip: [8, 6], kn: 12 }, b: { sp: 12, sh: [-6, 8, 0], el: 6, hip: [8, 6], kn: 12 }, anchor: ['an', 0, [0, .075, 0]] },
  tricepsOH: { m: ['tri'], tool: 'handle', cable: [0, .4, -.55], scene: () => tower(-.6, 1.8), cam: [-110, 1.15, 3.2, 1.05],
    a: { sp: 25, sh: [165, 10, 0], el: 140, hip: [20, 6], kn: 15, hipL: [40, 6], knL: 30 }, b: { sp: 25, sh: [165, 10, 0], el: 10, hip: [20, 6], kn: 15, hipL: [40, 6], knL: 30 }, anchor: ['an', 0, [0, .095, 0]] },
  raise: { m: ['sdelt'], s: ['traps', 'fdelt'], tool: 'db', scene: () => grp(), cam: [15, 1.15, 3.2, 1.05],
    a: { sh: [8, 8, 0], el: 15, hip: [0, 5] }, b: { sh: [8, 88, 0], el: 15, hip: [0, 5] }, anchor: ['an', 0, [0, .075, 0]] },
  fly: { m: ['chest'], s: ['fdelt'], tool: 'grip', scene: () => grp(seat(), box(.08, 1.8, .08, M.dark, [.85, .9, -.1]), box(.08, 1.8, .08, M.dark, [-.85, .9, -.1])), cam: [22, 1.3, 3.2, 1],
    a: { root: SIT, sh: [80, 80, 0], el: 20, hip: [90, 12], kn: 90 }, b: { root: SIT, sh: [88, 8, 0], el: 15, hip: [90, 12], kn: 90 } },
  rear: { m: ['rdelt'], s: ['upb', 'traps'], tool: 'grip', scene: () => grp(box(.36, .07, .4, M.pad, [0, .42, 0]), box(.36, .5, .07, M.pad, [0, .95, .25], [8, 0, 0]), cyl(.03, .42, M.dark, [0, .21, 0]), box(.08, 1.8, .08, M.dark, [.85, .9, .3]), box(.08, 1.8, .08, M.dark, [-.85, .9, .3])), cam: [-160, 1.3, 3.2, 1],
    a: { root: SIT, sp: 5, sh: [88, 10, 0], el: 10, hip: [90, 12], kn: 90 }, b: { root: SIT, sp: 5, sh: [88, 95, 0], el: 10, hip: [90, 12], kn: 90 } },
  squat: { m: ['quad', 'glute'], s: ['add', 'ham'], carry: 'hackpad', scene: () => grp(box(.7, .05, .5, M.dark, [0, .05, .14], [-12, 0, 0]), box(.3, .05, .05, M.dark, [0, .3, -.45])), cam: [70, 1.05, 3.4, .8],
    a: { root: [0, .95, 0, -16, 0], sh: [150, 40, 0], el: 135, hip: [16, 14], kn: 18, an: -4 }, b: { root: [0, .6, 0, -26, 0], sh: [150, 40, 0], el: 135, hip: [104, 18], kn: 112, an: -14 }, anchor: ['an', 0, [0, .15, .2]] },
  legpress: { m: ['quad', 'glute'], s: ['add', 'ham'], tool: 'sled', scene: () => grp(box(.45, .07, .5, M.pad, [0, .45, -.1]), box(.45, .65, .07, M.pad, [0, .72, -.4], [-30, 0, 0]), box(.06, .44, .06, M.dark, [0, .22, -.1]), box(.08, .08, 1.6, M.dark, [.33, .75, .65], [-40, 0, 0]), box(.08, .08, 1.6, M.dark, [-.33, .75, .65], [-40, 0, 0])), cam: [75, 1.1, 3.4, .75],
    a: { root: [0, .665, -.13, -30, 0], sh: [10, 22, 0], el: 40, hip: [130, 8], kn: 110, an: -15 }, b: { root: [0, .665, -.13, -30, 0], sh: [10, 22, 0], el: 40, hip: [80, 8], kn: 15, an: -25 } },
  hinge: { m: ['ham', 'glute'], s: ['lowb'], tool: 'db', scene: () => grp(), cam: [70, 1, 3.2, .75],
    a: { sh: [0, 4, 0], el: 0, hipL: [0, 3], knL: 5, hipR: [0, 3], knR: 5 }, b: { root: [0, .95, 0, 78, 0], sh: [78, 5, 0], el: 0, hipL: [72, 3], knL: 18, hipR: [-4, 3], knR: 4, anL: -2, anR: 10 }, anchor: ['an', 'L', [.09, .1, 0]] },
  thrust: { m: ['glute'], s: ['ham', 'quad'], tool: 'bar', scene: () => grp(box(.9, .4, .25, M.pad, [0, .2, -.5]), box(1, .03, 1.4, M.pad, [0, .015, .1])), cam: [70, .85, 3.2, .4],
    a: { root: [0, .3, 0, -55, 0], hd: 25, sh: [28, 22, 0], el: 35, hip: [78, 14], kn: 100, an: -10 }, b: { root: [0, .4, 0, -95, 0], hd: 50, sh: [28, 22, 0], el: 35, hip: [4, 14], kn: 96, an: -10 }, anchor: ['sh', 0, [0, .565, -.45]] },
  bridge: { m: ['glute'], s: ['ham'], scene: () => mat2(.8, 1.8, -.1), cam: [65, .9, 3, .3],
    a: { root: [0, .2, 0, -90, 0], sh: [-10, 18, 0], el: 0, hipR: [45, 8], knR: 99, anR: -5, hipL: [110, 8], knL: 120, hd: 8 }, b: { root: [0, .15, 0, -110, 0], sh: [-22, 18, 0], el: 0, hipR: [-6, 8], knR: 99, anR: -5, hipL: [70, 8], knL: 120, hd: 22 }, anchor: ['an', 'R', [-.09, .14, .5]] },
  legext: { m: ['quad'], scene: () => seat(.42, true, -.02), cam: [70, 1, 3, .75],
    a: { root: [0, .6, 0, -6, 0], sh: [10, 22, 0], el: 15, hip: [88, 8], kn: 92, an: -15 }, b: { root: [0, .6, 0, -6, 0], sh: [10, 22, 0], el: 15, hip: [88, 8], kn: 5, an: -20 } },
  legcurl: { m: ['ham'], s: ['calf'], scene: () => seat(.42, true, -.02), cam: [-110, 1, 3, .75],
    a: { root: [0, .6, 0, -6, 0], sh: [10, 22, 0], el: 15, hip: [88, 8], kn: 5, an: -20 }, b: { root: [0, .6, 0, -6, 0], sh: [10, 22, 0], el: 15, hip: [88, 8], kn: 100, an: -10 } },
  legcurlL: { m: ['ham'], s: ['calf', 'glute'], scene: () => bench(1.4, .1, .5), cam: [-115, 1.1, 3.4, .5],
    a: { root: [0, .67, -.05, 90, 0], sh: [150, 20, 0], el: 70, hip: [-3, 6], kn: 5, an: -10, hd: -25 }, b: { root: [0, .67, -.05, 90, 0], sh: [150, 20, 0], el: 70, hip: [-3, 6], kn: 105, an: -10, hd: -25 } },
  calf: { m: ['calf'], scene: () => grp(box(.5, .08, .2, M.pad, [0, .04, .26])), cam: [-120, 1, 3.7, .85],
    a: { sh: [0, 7, 0], el: 10, an: -15 }, b: { sh: [0, 7, 0], el: 10, an: 30 }, anchor: ['toe', 0, [0, .1, .22]] },
  calfS: { m: ['calf'], scene: () => grp(seat(.39, false, -.1), box(.45, .06, .2, M.pad, [0, .7, .24]), box(.45, .06, .25, M.dark, [0, .03, .42])), cam: [-110, 1, 3.1, .6],
    a: { root: [0, .59, -.1, 0, 0], sh: [40, 15, 0], el: 50, hip: [88, 8], kn: 92, an: -10 }, b: { root: [0, .59, -.1, 0, 0], sh: [40, 15, 0], el: 50, hip: [85, 8], kn: 90, an: 22 }, anchor: ['toe', 0, [0, .085, .42]] },
  abd: { m: ['gmed'], s: ['glute'], scene: () => seat(), cam: [18, 1.2, 3.1, .75],
    a: { root: SIT, sh: [20, 25, 0], el: 30, hip: [88, 4], kn: 88 }, b: { root: SIT, sh: [20, 25, 0], el: 30, hip: [88, 40], kn: 88 } },
  abdL: { m: ['gmed'], s: ['glute'], scene: () => grp(box(1.9, .025, .8, M.pad, [0, .012, 0])), cam: [10, 1.1, 3.1, .3],
    a: { root: [0, .16, 0, 0, 0, 90], shR: [170, 0, 0], elR: 120, shL: [10, 15, 0], elL: 20, hipL: [0, 2], kn: 3, hipR: [25, 0], knR: 40 }, b: { root: [0, .16, 0, 0, 0, 90], shR: [170, 0, 0], elR: 120, shL: [10, 15, 0], elL: 20, hipL: [0, 42], kn: 3, hipR: [25, 0], knR: 40 }, anchor: ['hip', 'R', [.04, .165, 0]] },
  kick: { m: ['glute'], s: ['ham'], scene: () => mat2(.8, 1.6, 0), cam: [75, 1, 3.2, .45],
    a: { root: [0, .6, 0, 74, 0], sh: [74, 8, 0], el: 0, hip: [80, 6], kn: 88, an: 70, hd: -20 }, b: { root: [0, .6, 0, 74, 0], sh: [74, 8, 0], el: 0, hipL: [80, 6], knL: 88, hipR: [-20, 6], knR: 25, an: 70, hd: -20 }, anchor: ['kn', 'L', [.09, .095, -.18]] },
  crunch: { m: ['abs'], s: ['obl'], tool: 'handle', cable: [0, 2.1, .55], scene: () => grp(tower(.6), box(.5, .03, .5, M.pad, [0, .015, -.15])), cam: [70, 1.1, 3.2, .7],
    a: { root: [0, .55, -.3, 0, 0], sp: 15, sh: [150, 25, 0], el: 140, hip: [10, 8], kn: 95, an: 60, hd: 10 }, b: { root: [0, .55, -.3, 0, 0], sp: 62, ch: 38, sh: [150, 25, 0], el: 140, hip: [10, 8], kn: 99, an: 60, hd: 20 }, anchor: ['kn', 0, [0, .085, -.2]] },
  revcrunch: { m: ['abs'], s: ['obl'], thumbPh: 0, scene: () => mat2(.8, 1.8, -.1), cam: [130, 1.9, 3, .2],
    a: { root: [0, .17, 0, -90, 0], sh: [-5, 15, 0], el: 0, hip: [70, 6], kn: 90, hd: 10 }, b: { root: [0, .2, .03, -108, 0], sp: 18, sh: [-5, 15, 0], el: 0, hip: [125, 6], kn: 95, hd: 20 } },
  backext: { m: ['lowb', 'glute'], s: ['ham'], scene: () => grp(box(.4, .08, .3, M.pad, [0, .78, .3], [-45, 0, 0]), box(.3, .08, .2, M.pad, [0, .3, -.52], [-45, 0, 0]), box(.5, .03, .6, M.dark, [0, .015, -.3])), cam: [-120, 1, 3.4, .7],
    a: { root: [0, .9, .05, 45, 0], sp: 60, ch: 20, sh: [0, 10, 0], el: 100, hip: [40, 6], kn: 0 }, b: { root: [0, .9, .05, 45, 0], sh: [0, 10, 0], el: 100, hip: [0, 6], kn: 0 }, anchor: ['an', 0, [0, .25, -.45]] },
  gen: { m: [], scene: () => grp(), cam: [30, 1.1, 3.2, 1],
    a: { sh: [0, 7, 0], el: 10 }, b: { sh: [170, 20, 0], el: 5 }, anchor: ['an', 0, [0, .075, 0]] },
  plank: { m: ['obl'], s: ['abs', 'gmed'], scene: () => grp(box(1.9, .025, .8, M.pad, [0, .012, 0])), cam: [8, 1, 3.1, .35],
    a: { root: [0, .3, 0, 0, 0, 80], shR: [0, 85, 0], elR: 90, shL: [0, 10, 0], elL: 60, hip: [0, 2], kn: 2 }, b: { root: [0, .38, 0, 0, 0, 82], shR: [0, 85, 0], elR: 90, shL: [0, 10, 0], elL: 60, hip: [0, 2], kn: 2 }, anchor: ['el', 'R', [-.35, .04, 0]] },
  bike: { m: ['quad'], s: ['glute', 'calf', 'ham'], dur: 1.2, scene: () => grp(box(.26, .06, .3, M.pad, [0, .9, -.05]), cyl(.025, .9, M.dark, [0, .45, -.05]), box(.06, .7, .06, M.dark, [0, .72, .48], [-15, 0, 0]), box(.5, .04, .06, M.dark, [0, 1.1, .55]), cyl(.17, .05, M.dark, [0, .38, .22], [0, 0, 90]), box(.5, .03, 1, M.dark, [0, .015, .2])), cam: [75, 1.1, 3.2, .85],
    a: { root: [0, 1.0, -.05, 35, 0], sp: 0, hd: -25, sh: [80, 10, 0], el: 30, hipL: [95, 6], knL: 110, hipR: [40, 6], knR: 45, an: 10 }, b: { root: [0, 1.0, -.05, 35, 0], hd: -25, sh: [80, 10, 0], el: 30, hipL: [40, 6], knL: 45, hipR: [95, 6], knR: 110, an: 10 } },
  map: { m: [], scene: () => grp(), cam: [0, 1, 3.9, .9], still: true,
    a: { sh: [2, 16, 0], el: 12, hip: [0, 5], hd: 0 }, b: { sh: [2, 16, 0], el: 12, hip: [0, 5] }, anchor: ['an', 0, [0, .075, 0]] },
};

/* ---------- Qué figura corresponde a cada ejercicio ---------- */
const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const RULES = [
  [/bici|cicl|spinning/, 'bike'], [/plancha/, 'plank'], [/caminata lateral|monster walk|banda/, 'abd'], [/movilidad|estiramiento/, 'gen'],
  [/patada/, 'kick'], [/hip thrust/, 'thrust'], [/puente/, 'bridge'], [/abduccion lateral|lateral tumbado/, 'abdL'], [/abduc/, 'abd'],
  [/crunch inverso|elevacion(es)? de piernas/, 'revcrunch'], [/crunch|abdominal|rueda/, 'crunch'], [/extension lumbar|extension de espalda|lumbar|hiperext/, 'backext'],
  [/femoral tumbado|curl femoral tumbado/, 'legcurlL'], [/curl femoral|femoral/, 'legcurl'], [/extension de cuadriceps|cuadriceps/, 'legext'],
  [/gemelo.*sentad|soleo/, 'calfS'], [/gemelo|pantorrilla/, 'calf'], [/prensa/, 'legpress'], [/rumano|peso muerto/, 'hinge'], [/sentadilla|hack|zancada|bulgara|goblet/, 'squat'],
  [/(tricep|frances).*(cabeza|overhead|encima)/, 'tricepsOH'], [/tricep|frances|fondos/, 'triceps'], [/curl|bayesiano/, 'curl'],
  [/deltoides posterior|pajaro|face pull|posterior/, 'rear'], [/apertura|mariposa|pec deck|cruce/, 'fly'], [/elevacion(es)? lateral|lateral/, 'raise'],
  [/jalon|dominada|pulldown/, 'pull'], [/remo/, 'row'], [/inclinad/, 'pressI'], [/banca|bench|flexion|press de pecho/, 'pressH'], [/militar|press de hombro|hombro/, 'pressO'],
];
const BY_MUSCLE = [[/pecho/, 'pressH'], [/hombro/, 'raise'], [/biceps/, 'curl'], [/tricep/, 'triceps'], [/espalda|dorsal/, 'row'], [/gluteo/, 'thrust'], [/isquio|femoral/, 'legcurl'], [/cuadriceps|pierna/, 'squat'], [/gemelo/, 'calf'], [/abdom|core/, 'crunch']];
function kindOf(name, muscle) { const s = nrm(name); const r = RULES.find(([re]) => re.test(s)) || BY_MUSCLE.find(([re]) => re.test(nrm(muscle))); return r ? r[1] : 'gen'; }
const LABEL = { chest: 'Pecho', fdelt: 'Hombro frontal', sdelt: 'Hombro lateral', rdelt: 'Hombro posterior', bic: 'Bíceps', tri: 'Tríceps', fore: 'Antebrazos', lats: 'Dorsales', upb: 'Espalda superior', traps: 'Trapecio', lowb: 'Espalda baja', abs: 'Abdominales', obl: 'Oblicuos', glute: 'Glúteos', gmed: 'Abductores', quad: 'Cuádriceps', ham: 'Isquiotibiales', add: 'Aductores', calf: 'Gemelos' };

/* ---------- Poner la escena de un fotograma ---------- */
const easeT = ph => (1 - Math.cos(ph * 2 * Math.PI)) / 2;
let curScene = null;
function pose(kind, ph, hl, mm) {
  const d = K[kind] || K.gen; mm = mm || { m: d.m, s: d.s || [] };
  if (!d.obj) { d.obj = d.scene(); scene.add(d.obj); }
  if (curScene !== d.obj) { if (curScene) curScene.visible = false; d.obj.visible = true; curScene = d.obj; }
  apply(lerpP(d.a, d.b, easeT(ph)));
  if (d.anchor) anchorTo(...d.anchor);
  body.updateMatrixWorld(true);
  for (const { mesh, g } of muscles) mesh.material = hl ? M.lv[Math.min(4, hl[g] || 0)] : mm.m.includes(g) ? M.prim : mm.s.includes(g) ? M.sec : M.mus;
  for (const c in CARRY) CARRY[c].visible = d.carry === c;
  DB.L.visible = DB.R.visible = d.tool === 'db'; GRIP.L.visible = GRIP.R.visible = d.tool === 'grip';
  J.haL.getWorldPosition(V); J.haR.getWorldPosition(V2); const mid = V.clone().add(V2).multiplyScalar(.5);
  BAR.visible = d.tool === 'bar';
  if (BAR.visible) { if (kind === 'thrust') { J.hipL.getWorldPosition(V); J.hipR.getWorldPosition(V2); BAR.position.copy(V).add(V2).multiplyScalar(.5); BAR.position.y += .13; } else BAR.position.copy(mid); }
  HANDLE.visible = d.tool === 'handle'; if (HANDLE.visible) HANDLE.position.copy(mid);
  CABLE.visible = !!d.cable; if (d.cable) { const a = cableGeo.attributes.position; a.setXYZ(0, ...d.cable); a.setXYZ(1, mid.x, mid.y, mid.z); a.needsUpdate = true; cableGeo.computeBoundingSphere(); }
  SLED.visible = d.tool === 'sled'; if (SLED.visible) { J.toeL.getWorldPosition(V); J.toeR.getWorldPosition(V2); SLED.position.copy(V).add(V2).multiplyScalar(.5); SLED.rotation.x = -50 * D2R; SLED.position.add(new Vector3(0, -.64, .77).multiplyScalar(.11)); }
  const [az0, h, dist, ty] = d.cam, az = kind === 'map' && d.view === 'back' ? 180 : az0;
  cam.position.set(Math.sin(az * D2R) * dist, h + .25, Math.cos(az * D2R) * dist); cam.lookAt(0, ty, 0); cam.updateProjectionMatrix();
  key.position.set(Math.sin((az + 35) * D2R) * 3, 3.5, Math.cos((az + 35) * D2R) * 3); // la luz principal sigue a la cámara: lo que se ve, bien iluminado
  shadow.visible = kind !== 'map'; shadow.position.set(root.position.x, .002, root.position.z);
}
function renderTo(w, h, kind, ph, hl, view, mm) {
  if (R.domElement.width !== w || R.domElement.height !== h) R.setSize(w, h, false);
  cam.aspect = w / h; (K[kind] || K.gen).view = view; pose(kind, ph, hl, mm); R.render(scene, cam); return R.domElement;
}

/* ---------- En la página ---------- */
const PERIOD = 3, live = new Set(), thumbs = {};
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? live.add(e.target) : live.delete(e.target))) : null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const kOf = el => el.dataset.k || (el.dataset.k = kindOf(el.dataset.n, el.dataset.mu));
function drawCanvas(cv, ph) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (!w || !h) return false;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  let hl = null; if (cv.dataset.hl) try { hl = JSON.parse(cv.dataset.hl); } catch (e) {}
  const src = renderTo(w, h, kOf(cv), ph, hl, cv.dataset.view, cv.dataset.n !== undefined ? musclesFor(cv.dataset.n, cv.dataset.mu) : null);
  const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(src, 0, 0); return true;
}
const thumbKey = (n, mu) => kindOf(n, mu) + JSON.stringify(musclesFor(n, mu));
function thumb(img) {
  const k = kOf(img), mm = musclesFor(img.dataset.n, img.dataset.mu), key = thumbKey(img.dataset.n, img.dataset.mu);
  if (!thumbs[key]) { renderTo(192, 192, k, K[k]?.thumbPh ?? .5, null, null, mm); thumbs[key] = R.domElement.toDataURL('image/png'); }
  img.src = thumbs[key];
}
let last = 0;
function loop(t) {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  document.querySelectorAll('img.fx3i:not([src])').forEach(thumb);
  if (t - last < 33) return; last = t; paint(t);
}
function paint(t) {
  document.querySelectorAll('canvas.fx3').forEach(cv => {
    if (io && !cv._obs) { io.observe(cv); cv._obs = 1; live.add(cv); }
    const still = reduce.matches || cv.dataset.still !== undefined || (K[kOf(cv)] || {}).still;
    if (still) { const sig = cv.dataset.hl + cv.dataset.view + cv.clientWidth; if (cv._sig !== sig && drawCanvas(cv, .5)) cv._sig = sig; return; }
    if (io && !live.has(cv)) return;
    drawCanvas(cv, ((t / 1000) / PERIOD) % 1);
  });
}
// Ajustes por nombre (cuando la figura es la misma pero cambia el músculo) y por grupo muscular si no hay figura propia
const BY_NAME = [[/martillo/, { m: ['bic', 'fore'], s: [] }], [/inclinad/, { m: ['chest', 'fdelt'], s: ['tri'] }], [/remo/, { m: ['upb', 'lats'], s: ['bic', 'rdelt'] }],
  [/movilidad/, { m: ['glute', 'add'], s: ['lowb', 'calf', 'upb'] }], [/caminata lateral|banda/, { m: ['gmed'], s: ['glute', 'quad'] }], [/unilateral sin carga/, { m: ['ham', 'glute'], s: ['gmed', 'lowb'] }]];
const MU_GROUP = [[/pecho/, ['chest']], [/hombro/, ['sdelt', 'fdelt']], [/biceps/, ['bic']], [/tricep/, ['tri']], [/espalda|dorsal/, ['lats', 'upb']], [/gluteo/, ['glute']], [/isquio|femoral/, ['ham']], [/cuadriceps|pierna/, ['quad', 'glute']], [/gemelo/, ['calf']], [/abdom|core/, ['abs', 'obl']], [/cardio/, ['quad', 'calf']], [/movilidad/, ['glute', 'add']]];
function musclesFor(n, mu) {
  const byName = BY_NAME.find(([re]) => re.test(nrm(n))); if (byName) return byName[1];
  const d = K[kindOf(n, mu)]; if (d.m.length) return { m: d.m, s: d.s || [] };
  const g = MU_GROUP.find(([re]) => re.test(nrm(mu))); return { m: g ? g[1] : ['abs'], s: [] };
}
const F = window.Forja3D = { kindOf, LABEL, muscles: musclesFor, kinds: Object.keys(K), ok: false, thumbSrc: (n, mu) => thumbs[thumbKey(n, mu)] || '' };
try { init(); F.ok = true; for (const k in J) J[k].name = k; F._dbg = { K, J, body, pose, DB, GRIP, CARRY }; F.render = (cv, ph) => drawCanvas(cv, ph); F.paintNow = () => { document.querySelectorAll('img.fx3i:not([src])').forEach(thumb); paint(performance.now()); }; requestAnimationFrame(loop); } catch (e) { F.err = String(e); }
