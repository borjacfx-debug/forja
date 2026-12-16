// Forja · figura anatómica 3D propia (modelada por código, sin imágenes de terceros).
// Un único renderizador WebGL dibuja en:
//   <canvas class="fx3" data-n="nombre" data-mu="músculo">   → animación del ejercicio
//   <img class="fx3i" data-n data-mu>                         → miniatura fija (se genera una vez y se guarda)
//   <canvas class="fx3" data-k="map" data-view="front|back" data-hl='{"chest":3,...}'> → mapa de músculos
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, SphereGeometry, CapsuleGeometry, CylinderGeometry, BoxGeometry, PlaneGeometry,
  MeshStandardMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, Vector3, Vector2, CanvasTexture, ACESFilmicToneMapping, SRGBColorSpace,
  Line, BufferGeometry, LineBasicMaterial, Float32BufferAttribute, RepeatWrapping, Color, Quaternion } from 'three';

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
  M.yel = mat('#e8c21a', { roughness: .5, metalness: .2 });
  M.band = mat('#e0662a', { roughness: .7 });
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
const ez = () => grp(cyl(.012, 1.2, M.steel, [0, 0, 0], [0, 0, 90]), cyl(.1, .03, M.plate, [.44, 0, 0], [0, 0, 90]), cyl(.1, .03, M.plate, [-.44, 0, 0], [0, 0, 90]), cyl(.02, .2, M.steel, [.5, 0, 0], [0, 0, 90]), cyl(.02, .2, M.steel, [-.5, 0, 0], [0, 0, 90]));
const hornPlate = (r = .16, side = 1) => grp(cyl(.022, .2, M.steel, [side * .1, 0, 0], [0, 0, 90]), cyl(r, .04, M.plate, [side * .08, 0, 0], [0, 0, 90]), cyl(r * .9, .035, M.plate, [side * .125, 0, 0], [0, 0, 90]));
/* Piezas que se mueven con el cuerpo (palancas de máquinas de discos, rodillos, almohadillas) */
const UPV = new Vector3(0, 1, 0), XV = new Vector3(1, 0, 0), T1 = new Vector3(), T2 = new Vector3(), T3 = new Vector3(), T4 = new Vector3();
const bm = (r = .026, m) => new Mesh(new CylinderGeometry(r, r, 1, 14), m || M.dark); // barra de longitud 1 a lo largo de y
function setBeam(o, a, b) { T3.subVectors(b, a); const L = Math.max(1e-4, T3.length()); o.position.addVectors(a, b).multiplyScalar(.5); o.scale.set(1, L, 1); o.quaternion.setFromUnitVectors(UPV, T3.divideScalar(L)); }
function alignX(o, a, b) { T3.subVectors(b, a).normalize(); o.position.addVectors(a, b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(XV, T3); }
const v3 = a => new Vector3(...a);
const gp = (s, out = new Vector3()) => J['ha' + s].localToWorld(out.set(0, -.062, .016)); // punto de agarre (centro del puño)
const jw = (n, out = new Vector3()) => J[n].getWorldPosition(out);
// palanca de una máquina de discos: empuñadura en la mano → brazo hasta el eje → cuerno con discos
function mkLever(o, s, opt = {}) {
  const L = { grip: bm(.017, M.pad), stub: bm(.02), arm: bm(.03), pl: hornPlate(opt.r || .15, s), opt, s };
  o.add(L.grip, L.stub, L.arm, L.pl); (o.userData.levers ||= []).push(L); return L;
}
function updLever(L, G) {
  const { opt, s } = L, X = s * opt.x, P = v3(opt.pivot).setX(X);
  const H = T1.set(X, G.y, G.z); if (opt.gripAxis === 'z') { setBeam(L.grip, T2.copy(G).setZ(G.z - .07), T4.copy(G).setZ(G.z + .07)); } else if (opt.gripAxis === 'y') { setBeam(L.grip, T2.copy(G).setY(G.y - .08), T4.copy(G).setY(G.y + .08)); } else setBeam(L.grip, T2.copy(G).setX(G.x - s * .07), T4.copy(G).setX(G.x + s * .07));
  setBeam(L.stub, G, H); setBeam(L.arm, H, P);
  const f = opt.plateAt ?? .3; L.pl.position.copy(H).lerp(P, f); L.pl.quaternion.identity();
}
let DB, BAR, HANDLE, GRIP, CABLE, cableGeo, SLED, EZ, LAT, CARRY = {};
function buildTools() {
  DB = { L: dumbbell(), R: dumbbell() }; J.haL.add(DB.L); J.haR.add(DB.R); DB.L.position.y = DB.R.position.y = -.04;
  GRIP = { L: cyl(.016, .13, M.dark, [0, -.04, .01]), R: cyl(.016, .13, M.dark, [0, -.04, .01]) }; J.haL.add(GRIP.L); J.haR.add(GRIP.R);
  GRIP.L.rotation.x = GRIP.R.rotation.x = 90 * D2R;
  BAR = barbell(); HANDLE = grp(cyl(.014, .3, M.steel, [0, 0, 0], [0, 0, 90]));
  cableGeo = new BufferGeometry(); cableGeo.setAttribute('position', new Float32BufferAttribute(new Float32Array(6), 3));
  CABLE = new Line(cableGeo, new LineBasicMaterial({ color: '#4a5059' }));
  SLED = grp(box(.55, .04, .4, M.dark, [0, 0, 0]), (() => { const h = hornPlate(.17, 1); h.position.set(.3, .1, -.05); return h; })(), (() => { const h = hornPlate(.17, -1); h.position.set(-.3, .1, -.05); return h; })());
  EZ = ez();
  CARRY.hackpad = grp(box(.42, .62, .07, M.pad, [0, .12, -.15]), box(.12, .07, .16, M.pad, [.15, .31, -.06]), box(.12, .07, .16, M.pad, [-.15, .31, -.06]));
  for (const sd of [1, -1]) { const h = hornPlate(.17, sd); h.position.set(sd * .22, .25, -.15); CARRY.hackpad.add(h); }
  CARRY.calfpad = grp(box(.11, .07, .24, M.pad, [.12, .325, 0]), box(.11, .07, .24, M.pad, [-.12, .325, 0]));
  CARRY.chestpad = grp(box(.36, .48, .07, M.pad, [0, .1, .16]));
  for (const c of ['hackpad', 'calfpad', 'chestpad']) { J.ch.add(CARRY[c]); CARRY[c].visible = false; }
  CARRY.belt = grp(box(.5, .05, .17, M.pad, [0, 0, 0])); CARRY.belt.position.set(0, -.02, .125); CARRY.belt.rotation.x = -20 * D2R; root.add(CARRY.belt); CARRY.belt.visible = false;
  for (const sd of [1, -1]) { const c = CARRY[sd > 0 ? 'abdL' : 'abdR'] = grp(box(.045, .17, .13, M.pad, [0, 0, 0])); c.position.set(sd * .1, -.33, .01); J[sd > 0 ? 'hipL' : 'hipR'].add(c); c.visible = false; }
  LAT = grp(cyl(.014, 1.1, M.steel, [0, 0, 0], [0, 0, 90]), cyl(.019, .16, M.pad, [.46, 0, 0], [0, 0, 90]), cyl(.019, .16, M.pad, [-.46, 0, 0], [0, 0, 90]));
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
  scene.add(shadow, body, BAR, HANDLE, CABLE, SLED, EZ, LAT);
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
// mover el brazo para que la mano llegue a un punto (apoyo de la mano libre)
function reach(side, target, p) {
  const sg = side === 'L' ? 1 : -1, sh = p['sh' + side].slice(), tg = new Vector3(...target); let el = p['el' + side];
  const set = () => { J['sh' + side].rotation.set(-sh[0] * D2R, sg * (sh[2] || 0) * D2R, sg * sh[1] * D2R); J['el' + side].rotation.x = -el * D2R; J['sh' + side].updateMatrixWorld(true); return gp(side, V2).distanceTo(tg); };
  body.updateMatrixWorld(true); let e = set(), step = 10;
  const vars = [[() => sh[0], v => sh[0] = v], [() => sh[1], v => sh[1] = Math.max(0, v)], [() => el, v => el = Math.min(150, Math.max(0, v))]];
  for (let it = 0; it < 60 && step > .4 && e > .005; it++) { let imp = false;
    for (const [g, st] of vars) for (const d of [step, -step]) { const old = g(); st(old + d); const e2 = set(); if (e2 < e - 1e-5) { e = e2; imp = true; } else st(old); }
    if (!imp) step /= 2; }
  set();
}
function anchorTo(what, side, target) {
  body.updateMatrixWorld(true);
  if (side) J[what + side].getWorldPosition(V); else { J[what + 'L'].getWorldPosition(V); J[what + 'R'].getWorldPosition(V2); V.add(V2).multiplyScalar(.5); }
  root.position.add(new Vector3(...target).sub(V));
}

/* ---------- Tipos de ejercicio ----------
 m: músculos principales, s: secundarios, cam: [ángulo alrededor (0 = de frente, 180 = de espaldas), altura, distancia, mirar a y] */
const SIT = [0, .59, 0, 0, 0, 0];
let SH_FWD = 20, RAISE_POUR = 120;
const K = {
  pressH: { m: ['chest'], s: ['fdelt', 'tri'], tool: 'bar', scene: () => bench(), cam: [62, .95, 3, .55],
    a: { root: [0, .6, -.1, -90, 0], sh: [-8, 55, 0], el: 92, hip: [-5, 10], kn: 85, hd: -4 }, b: { root: [0, .6, -.1, -90, 0], sh: [86, 24, 0], el: 6, hip: [-5, 10], kn: 85, hd: -4 } },
  pressI: { m: ['chest', 'fdelt'], s: ['tri'], tool: 'db', scene: () => grp(box(.3, .07, .72, M.pad, [0, .69, -.27], [35, 0, 0]), box(.3, .07, .36, M.pad, [0, .45, .2]), box(.06, .42, .06, M.dark, [0, .21, 0]), box(.5, .03, .6, M.dark, [0, .015, 0])), cam: [55, 1, 3.1, .8],
    a: { root: [0, .645, .08, -55, 0], sh: [10, 70, 0], el: 100, hip: [55, 10], kn: 80 }, b: { root: [0, .645, .08, -55, 0], sh: [92, 18, 0], el: 6, hip: [55, 10], kn: 80 } },
  pressO: { m: ['fdelt', 'sdelt'], s: ['tri', 'traps'], tool: 'db', dbRot: 50, shOrder: 'ZYX', scene: () => seat(), cam: [30, 1.1, 3.1, .95],
    a: { root: SIT, sh: [SH_FWD, 70, 90], el: 100, hip: [88, 10], kn: 88 }, b: { root: SIT, sh: [SH_FWD, 160, 90], el: 12, hip: [88, 10], kn: 88 } },
  pull: { m: ['lats'], s: ['bic', 'upb', 'rdelt'], tool: 'handle', cable: [0, 2.15, .05], scene: () => grp(seat(.42, false), tower(.55, 2.3), box(.08, .08, .55, M.dark, [0, 2.22, .3]), box(.36, .08, .12, M.pad, [0, .77, .22])), cam: [-150, 1.25, 3.3, 1.05],
    a: { root: [0, .59, 0, -8, 0], sh: [172, 28, 0], el: 8, hip: [95, 10], kn: 95 }, b: { root: [0, .59, 0, -14, 0], sh: [40, 62, 0], el: 120, hip: [95, 10], kn: 95, hd: -8 } },
  row: { m: ['upb', 'lats'], s: ['bic', 'rdelt'], tool: 'grip', scene: () => grp(seat(.42, false), box(.32, .5, .08, M.pad, [0, .98, .3], [8, 0, 0]), box(.06, .9, .06, M.dark, [0, .5, .4]), box(.6, .03, .7, M.dark, [0, .015, .15])), cam: [-135, 1.2, 3.1, .85],
    a: { root: SIT, sp: 14, sh: [82, 14, 0], el: 6, hip: [92, 12], kn: 85, an: 5 }, b: { root: SIT, sp: 10, sh: [-8, 32, 0], el: 105, hip: [92, 12], kn: 85, an: 5 } },
  // curl predicador: sentado, axilas en el borde, brazos apoyados en el atril inclinado (45°) con barra Z
  curl: { m: ['bic'], s: ['fore'], tool: 'ez', cam: [60, 1.05, 3, .9],
    scene: () => { const o = grp(box(.4, .07, .3, M.pad, [0, .42, -.05]), cyl(.03, .42, M.dark, [0, .21, -.05]), box(.5, .03, .9, M.dark, [0, .015, .2]), box(.06, .75, .06, M.dark, [0, .375, .42])); o.userData.pad = box(.46, .06, .4, M.pad, [0, 0, 0], [45, 0, 0]); o.add(o.userData.pad); return o; },
    upd: (o) => { // el atril va justo debajo de los brazos (parte de atrás del brazo apoyada)
      const sh = jw('shL', new Vector3()).add(jw('shR', T2)).multiplyScalar(.5), el = jw('elL', new Vector3()).add(jw('elR', T2)).multiplyScalar(.5);
      const d = el.clone().sub(sh).normalize(), n = new Vector3(0, -d.z, d.y).normalize(); // normal hacia arriba-delante
      o.userData.pad.position.copy(sh).lerp(el, .6).addScaledVector(n, .08); o.userData.pad.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), d); },
    a: { root: SIT, sp: 12, ch: 4, sh: [50, 9, 0], el: 12, hip: [88, 10], kn: 88, hd: -6 }, b: { root: SIT, sp: 12, ch: 4, sh: [50, 9, 0], el: 128, hip: [88, 10], kn: 88, hd: -6 } },
  triceps: { m: ['tri'], tool: 'handle', cable: [0, 2.1, .45], scene: () => tower(.5), cam: [-110, 1.15, 3.2, 1.05],
    a: { sp: 12, sh: [8, 8, 0], el: 95, hip: [8, 6], kn: 12 }, b: { sp: 12, sh: [-6, 8, 0], el: 6, hip: [8, 6], kn: 12 }, anchor: ['an', 0, [0, .075, 0]] },
  tricepsOH: { m: ['tri'], tool: 'handle', cable: [0, .4, -.55], scene: () => tower(-.6, 1.8), cam: [-110, 1.15, 3.2, 1.05],
    a: { sp: 25, sh: [165, 10, 0], el: 140, hip: [20, 6], kn: 15, hipL: [40, 6], knL: 30 }, b: { sp: 25, sh: [165, 10, 0], el: 10, hip: [20, 6], kn: 15, hipL: [40, 6], knL: 30 }, anchor: ['an', 0, [0, .095, 0]] },
  // de pie, brazo algo adelantado (plano del omóplato), codo un poco flexionado; al subir la mancuerna se inclina «como regando»
  raise: { m: ['sdelt'], s: ['traps', 'fdelt'], tool: 'db', dbRot: [90, RAISE_POUR], scene: () => grp(), cam: [25, 1.15, 3.2, 1.05],
    a: { sp: 4, sh: [0, 10, -25], el: 14, hip: [0, 5], hd: -4 }, b: { sp: 4, sh: [0, 86, -25], el: 18, hip: [0, 5], hd: -4 }, anchor: ['an', 0, [0, .075, 0]] },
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
    reach: { L: () => [.2, 1.14, .55], R: () => [-.2, 1.14, .55] },
    a: { root: [0, 1.0, -.05, 28, 0], sp: 0, hd: -20, sh: [80, 10, 0], el: 30, hipL: [95, 6], knL: 110, hipR: [40, 6], knR: 45, an: 10 }, b: { root: [0, 1.0, -.05, 28, 0], hd: -20, sh: [80, 10, 0], el: 30, hipL: [40, 6], knL: 45, hipR: [95, 6], knR: 110, an: 10 } },
  map: { m: [], scene: () => grp(), cam: [0, 1, 3.9, .9], still: true,
    a: { sh: [2, 16, 0], el: 12, hip: [0, 5], hd: 0 }, b: { sh: [2, 16, 0], el: 12, hip: [0, 5] }, anchor: ['an', 0, [0, .075, 0]] },
};


/* ---------- Máquinas del gimnasio (palancas de discos que siguen a las manos y a las piernas) ---------- */
const Q1 = new Quaternion();
const dirOf = (jn, lx, ly, lz, out) => out.set(lx, ly, lz).applyQuaternion(J[jn].getWorldQuaternion(Q1)).normalize();
const legLevers = (o) => { o.userData.roll = bm(.055, M.pad); o.userData.armL = bm(.026); o.userData.armR = bm(.026); o.userData.plL = hornPlate(.15, 1); o.userData.plR = hornPlate(.15, -1); o.add(o.userData.roll, o.userData.armL, o.userData.armR, o.userData.plL, o.userData.plR); return o; };
// rodillo sobre los tobillos (por delante: front=1; por detrás: front=-1) con brazos hasta el eje de la rodilla
function updRoll(o, front, sides = ['L', 'R'], half = .26) {
  const u = o.userData, A = T1.set(0, 0, 0), n = sides.length;
  for (const sd of sides) { A.add(jw('an' + sd, T2)); } A.divideScalar(n);
  A.add(dirOf('kn' + sides[0], 0, 0, front, T2).multiplyScalar(.088)).add(dirOf('kn' + sides[0], 0, 1, 0, T4).multiplyScalar(front > 0 ? .1 : .05));
  const cx = n === 2 ? 0 : A.x, a = T2.set(cx + half, A.y, A.z), b = T4.set(cx - half, A.y, A.z);
  if (n === 2) setBeam(u.roll, a, b); else setBeam(u.roll, T2.set(A.x + .1, A.y, A.z), T4.set(A.x - .1, A.y, A.z));
  const K0 = jw('kn' + sides[0], new Vector3());
  const ends = n === 2 ? [[u.armL, u.plL, half], [u.armR, u.plR, -half]] : [[u.armR, u.plR, sides[0] === 'R' ? -.16 : .16]];
  u.armL.visible = u.plL.visible = n === 2 || sides[0] === 'L';
  for (const [arm, pl, dx] of ends) { const e = new Vector3(cx + dx, A.y, A.z); if (n === 1) e.x = A.x + dx; const piv = new Vector3(e.x, K0.y, K0.z); setBeam(arm, e, piv); pl.position.copy(piv).lerp(e, .15); pl.position.y -= 0; }
  if (n === 2) { u.plL.visible = u.plR.visible = true; } else { u.plR.visible = true; u.armR.visible = true; }
}
const frame = (...parts) => grp(...parts);
const deckScene = (front) => { // máquina de aperturas / pájaro (contactor)
  const o = grp(seat(.42, !front), box(.5, 1.75, .08, M.dark, [0, .875, front ? .6 : -.42]), box(.56, .06, .08, M.dark, [0, 1.76, front ? .6 : -.42]), box(.3, 1.1, .14, M.plate, [0, .6, front ? .72 : -.55]));
  if (front) o.add(box(.34, .48, .07, M.pad, [0, .92, .27], [8, 0, 0]), box(.06, .5, .06, M.dark, [0, .55, .34]));
  o.userData.deck = { front, parts: [1, -1].map(sd => { const g = bm(.017, M.pad), a1 = bm(.024), a2 = bm(.024); o.add(g, a1, a2); return { sd, g, a1, a2 }; }) }; return o;
};
function updDeck(o) {
  const { front, parts } = o.userData.deck;
  for (const { sd, g, a1, a2 } of parts) { const G = gp(sd > 0 ? 'L' : 'R', new Vector3()); setBeam(g, T1.copy(G).setY(G.y - .09), T2.copy(G).setY(G.y + .09)); const top = G.clone().setY(G.y + .1), Qp = new Vector3(sd * .21, top.y, front ? .6 : -.08); setBeam(a1, top, Qp); setBeam(a2, Qp, new Vector3(sd * .21, 1.76, front ? .6 : -.42)); }
}
const STAND = [0, .95, 0, 0, 0, 0];
const LEAN = { root: [0, .95, 0, 42, 0], hip: [42, 7], kn: 12, an: 4, hd: -25 };
Object.assign(K, {
  pressH: { ...K.pressH, scene: () => grp(bench(), ...[1, -1].flatMap(sd => [box(.07, 1.25, .07, M.dark, [sd * .56, .625, -.8]), box(.07, .05, .45, M.dark, [sd * .56, .025, -.75]), box(.06, .09, .1, M.yel, [sd * .56, 1.0, -.73]), box(.06, .09, .1, M.yel, [sd * .56, .7, -.73])]), box(1.19, .06, .06, M.dark, [0, 1.25, -.8])) },
  // press de banca con mancuernas: banco plano, codos a 45–60°, mancuernas a los lados del pecho
  pressHD: { m: ['chest'], s: ['fdelt', 'tri'], tool: 'db', scene: () => bench(), cam: [62, .95, 3, .55],
    a: { root: [0, .6, -.1, -90, 0], sh: [10, 55, 0], el: 98, hip: [-5, 10], kn: 85, hd: -4 }, b: { root: [0, .6, -.1, -90, 0], sh: [88, 5, 0], el: 6, hip: [-5, 10], kn: 85, hd: -4 } },
  pressIM: { m: ['chest', 'fdelt'], s: ['tri'], levers: true, cam: [55, 1.05, 3.3, .85],
    scene: () => { const o = grp(box(.34, .07, .72, M.pad, [0, .69, -.27], [35, 0, 0]), box(.34, .07, .36, M.pad, [0, .45, .2]), box(.06, .42, .06, M.dark, [0, .21, 0]), box(1.1, .03, .7, M.dark, [0, .015, -.2]),
      ...[1, -1].map(sd => box(.07, 1.85, .07, M.dark, [sd * .52, .925, -.48])), box(1.1, .07, .07, M.dark, [0, 1.85, -.48]));
      for (const sd of [1, -1]) mkLever(o, sd, { x: .52, pivot: [0, 1.82, -.46], plateAt: .22, r: .16 }); return o; },
    a: { root: [0, .645, .08, -55, 0], sh: [22, 55, 0], el: 105, hip: [55, 10], kn: 80 }, b: { root: [0, .645, .08, -55, 0], sh: [88, 22, 0], el: 8, hip: [55, 10], kn: 80 } },
  row: { ...K.row, levers: true, tool: null, scene: () => { const o = grp(seat(.42, false), box(.32, .5, .08, M.pad, [0, .98, .3], [8, 0, 0]), box(.06, .9, .06, M.dark, [0, .5, .4]), box(1.1, .03, 1.2, M.dark, [0, .015, .3]), ...[1, -1].map(sd => box(.08, 1.62, .08, M.dark, [sd * .5, .81, .78])), box(1.08, .08, .08, M.dark, [0, 1.62, .78]));
      for (const sd of [1, -1]) mkLever(o, sd, { x: .5, pivot: [0, 1.58, .78], plateAt: .18, gripAxis: 'y' }); return o; } },
  rowT: { m: ['upb', 'lats'], s: ['bic', 'rdelt'], carry: 'chestpad', cam: [-125, 1.15, 3.3, .75],
    // como la del gimnasio: estribos atrás (eje de la palanca), apoyo de pecho, palanca hacia delante con los discos al final y barra ancha sobre una horquilla
    scene: () => { const o = grp(box(.22, .05, .3, M.plate, [.17, .025, -.02]), box(.22, .05, .3, M.plate, [-.17, .025, -.02]), box(.1, .14, .12, M.dark, [0, .07, -.2]), box(.08, .06, 1.4, M.dark, [0, .03, .5])); const u = o.userData;
      u.post = bm(.035); u.bar = bm(.032); u.yoke = bm(.026); u.cross = bm(.018, M.pad); u.gl = bm(.017, M.pad); u.gr = bm(.017, M.pad); u.pl = grp(hornPlate(.2, 1), hornPlate(.2, -1)); o.add(u.post, u.bar, u.yoke, u.cross, u.gl, u.gr, u.pl); return o; },
    upd: (o) => { const u = o.userData, P = CARRY.chestpad.localToWorld(T1.set(0, -.05, .05)).clone(); setBeam(u.post, P, T2.set(P.x, .05, P.z)); const gL = gp('L', new Vector3()), gR = gp('R', new Vector3()), H = gL.clone().add(gR).multiplyScalar(.5);
      setBeam(u.cross, T2.copy(gR).lerp(gL, -.18), T4.copy(gL).lerp(gR, -.18)); u.gl.visible = u.gr.visible = false; // agarre abierto prono sobre la barra
      const piv = new Vector3(0, .14, -.2), A = new Vector3(0, H.y - .42, H.z), F = piv.clone().lerp(A, 1.38); setBeam(u.bar, piv, F); setBeam(u.yoke, A, H); u.pl.position.copy(F); },
    a: { ...LEAN, sh: [55, 17, 0], el: 6 }, b: { ...LEAN, sh: [0, 46, 0], el: 108 }, anchor: ['an', 0, [0, .1, 0]] },
  rowC: { m: ['upb', 'lats'], s: ['bic', 'rdelt'], tool: 'handle', cable: [0, .55, 1.05], cam: [-130, 1.1, 3.3, .7],
    scene: () => grp(seat(.42, false), box(.4, .04, .25, M.pad, [0, .2, .5], [-60, 0, 0]), box(.1, .25, .06, M.dark, [0, .1, .58]), box(.3, .03, 1.2, M.dark, [0, .015, .45]), box(.09, 1.3, .09, M.dark, [0, .65, 1.1]), cyl(.045, .03, M.steel, [0, .55, 1.06], [0, 0, 90])),
    a: { root: SIT, sp: 14, sh: [82, 6, 0], el: 6, hip: [92, 12], kn: 70, an: 5 }, b: { root: SIT, sp: 4, sh: [-12, 16, 0], el: 112, hip: [92, 12], kn: 70, an: 5 } },
  pull: { ...K.pull, tool: 'lat', cable: null, scene: () => { const o = grp(seat(.42, false), box(.36, .08, .12, M.pad, [0, .77, .22]), box(.08, 2.3, .08, M.dark, [0, 1.15, .72]), box(.6, .03, 1.3, M.dark, [0, .015, .3]), box(.08, .06, .3, M.dark, [0, 2.27, .6])); const u = o.userData; u.arm = bm(.03); u.pl = grp(hornPlate(.16, 1), hornPlate(.16, -1)); o.add(u.arm, u.pl); return o; },
    upd: (o) => { const u = o.userData, H = gp('L', new Vector3()).add(gp('R', T2)).multiplyScalar(.5), P = new Vector3(0, 2.25, .62); setBeam(u.arm, H, P); u.pl.position.copy(P).lerp(H, -.25); } },
  pullU: { m: ['lats'], s: ['bic', 'upb', 'rdelt'], levers: true, cam: [-150, 1.25, 3.4, 1.05],
    scene: () => { const o = grp(seat(.42, false), box(.36, .08, .12, M.pad, [0, .77, .22]), ...[1, -1].map(sd => box(.08, 2.1, .08, M.dark, [sd * .48, 1.05, -.5])), box(1.04, .08, .08, M.dark, [0, 2.08, -.5]), box(1.1, .03, 1.2, M.dark, [0, .015, -.1]));
      for (const sd of [1, -1]) mkLever(o, sd, { x: .48, pivot: [0, 2.05, -.5], plateAt: .3, gripAxis: 'z' }); return o; },
    a: { root: [0, .59, 0, -6, 0], sh: [170, 18, 0], el: 10, hip: [95, 10], kn: 95 }, b: { root: [0, .59, 0, -12, 0], sh: [28, 34, 0], el: 128, hip: [95, 10], kn: 95, hd: -6 } },
  hammer: { m: ['bic', 'fore'], s: [], tool: 'db', dbRot: 90, scene: () => grp(), cam: [40, 1.15, 3.2, 1.05],
    a: { sh: [4, 8, 0], el: 8, hip: [0, 5] }, b: { sh: [10, 8, 0], el: 132, hip: [0, 5] }, anchor: ['an', 0, [0, .075, 0]] },
  bayes: { m: ['bic'], s: ['fore'], grip: 'R', cable: [-.22, .5, -.6], cableHand: 'R', scene: () => grp(box(.09, 1.9, .09, M.dark, [-.22, .95, -.66]), cyl(.045, .03, M.steel, [-.22, .5, -.61], [0, 0, 90]), box(.5, .03, .4, M.dark, [-.22, .015, -.66])), cam: [-75, 1.15, 3.2, 1.05],
    a: { sp: -2, shR: [-30, 10, 0], elR: 8, shL: [0, 8, 0], elL: 12, hipL: [16, 5], knL: 10, hipR: [-8, 5], knR: 4 }, b: { sp: -2, shR: [-24, 10, 0], elR: 128, shL: [0, 8, 0], elL: 12, hipL: [16, 5], knL: 10, hipR: [-8, 5], knR: 4 }, anchor: ['an', 0, [0, .075, .05]] },
  legcurlL: { ...K.legcurlL, scene: () => legLevers(grp(bench(1.4, .1, .5), box(.5, .04, .06, M.dark, [0, .62, .85]), box(.06, .5, .06, M.dark, [0, .3, .85]))), upd: o => updRoll(o, -1) },
  legext: { ...K.legext, scene: () => legLevers(seat(.42, true, -.02)), upd: o => updRoll(o, 1) },
  legextU: { m: ['quad'], s: [], scene: () => legLevers(seat(.42, true, -.02)), upd: o => updRoll(o, 1, ['R']), cam: [-70, 1, 3, .75],
    a: { root: [0, .6, 0, -6, 0], sh: [10, 22, 0], el: 15, hip: [88, 8], kn: 92, an: -15 }, b: { root: [0, .6, 0, -6, 0], sh: [10, 22, 0], el: 15, hip: [88, 8], knL: 92, knR: 5, anR: -20, anL: -15 } },
  calf: { m: ['calf'], carry: 'calfpad', cam: [-120, 1.1, 3.7, .95],
    scene: () => { const o = grp(box(.6, .08, .24, M.plate, [0, .04, .24]), box(.36, .46, .07, M.pad, [0, 1.12, .27]), box(.07, 1.1, .07, M.dark, [0, .55, .36]), box(.07, .07, .5, M.dark, [0, .05, .5]), box(.6, .07, .07, M.dark, [0, .95, .62]), ...[1, -1].map(sd => box(.07, .95, .07, M.dark, [sd * .27, .475, .62])));
      const u = o.userData; u.arms = [1, -1].map(sd => { const a = bm(.03), pl = hornPlate(.16, sd), h = bm(.016, M.pad); o.add(a, pl, h); return { sd, a, pl, h }; }); return o; },
    upd: (o) => { for (const { sd, a, pl, h } of o.userData.arms) { const S0 = CARRY.calfpad.localToWorld(new Vector3(sd * .12, .33, .12)), P = new Vector3(sd * .27, .98, .62); setBeam(a, S0, P); pl.position.copy(S0).lerp(P, .55); pl.position.x = sd * .27; setBeam(h, S0, T2.copy(S0).setY(S0.y + .14)); } },
    reach: { L: () => CARRY.calfpad.localToWorld(new Vector3(.12, .45, .12)).toArray(), R: () => CARRY.calfpad.localToWorld(new Vector3(-.12, .45, .12)).toArray() },
    a: { sh: [60, 30, 0], el: 120, an: -15 }, b: { sh: [60, 30, 0], el: 120, an: 30 }, anchor: ['toe', 0, [0, .1, .22]] },
  calfS: { ...K.calfS, reach: { L: () => { const k = jw('knL', new Vector3()); return [.2, k.y + .15, k.z - .02]; }, R: () => { const k = jw('knR', new Vector3()); return [-.2, k.y + .15, k.z - .02]; } }, scene: () => { const o = grp(seat(.39, false, -.1), box(.45, .06, .25, M.dark, [0, .03, .42])); const u = o.userData; u.pad = box(.45, .06, .2, M.pad, [0, 0, 0]); u.arms = [1, -1].map(sd => { const a = bm(.026), pl = hornPlate(.15, sd); o.add(a, pl); return { sd, a, pl }; }); o.add(u.pad); return o; },
    upd: (o) => { const u = o.userData, Kn = jw('knL', new Vector3()).add(jw('knR', T2)).multiplyScalar(.5); u.pad.position.set(0, Kn.y + .1, Kn.z - .03); for (const { sd, a, pl } of u.arms) { const e = new Vector3(sd * .25, Kn.y + .1, Kn.z - .03), P = new Vector3(sd * .25, .25, .62); setBeam(a, e, P); pl.position.copy(e).lerp(P, .3); } } },
  calfU: { m: ['calf'], carry: 'calfpad', cam: [-120, 1.1, 3.7, .95], scene: (...x) => K.calf.scene(...x), upd: o => K.calf.upd(o), reach: K.calf.reach,
    a: { sh: [60, 30, 0], el: 120, anR: -15, hipL: [12, 3], knL: 75, anL: 20 }, b: { sh: [60, 30, 0], el: 120, anR: 30, hipL: [12, 3], knL: 75, anL: 20 }, anchor: ['toe', 'R', [-.12, .1, .22]] },
  thrust: { ...K.thrust, tool: null, carry: 'belt', scene: () => { const o = grp(box(.9, .4, .25, M.pad, [0, .2, -.5]), box(1.2, .03, 1.6, M.dark, [0, .015, .1]), box(.9, .05, .5, M.plate, [0, .045, .5])); const u = o.userData; u.arms = [1, -1].map(sd => { const a = bm(.03), pl = hornPlate(.17, sd), h = bm(.017, M.pad); o.add(a, pl, h); return { sd, a, pl, h }; }); return o; },
    upd: (o) => { for (const { sd, a, pl, h } of o.userData.arms) { const e = CARRY.belt.localToWorld(new Vector3(sd * .3, 0, 0)), P = new Vector3(sd * .34, .2, .62); setBeam(a, e, P); pl.position.copy(e); pl.position.x = sd * .36; const g = gp(sd > 0 ? 'L' : 'R', new Vector3()); setBeam(h, T2.copy(g).setZ(g.z - .07), T4.copy(g).setZ(g.z + .07)); } } },
  abd: { ...K.abd, carry: ['abdL', 'abdR'], scene: () => { const o = seat(); o.userData.arms = [1, -1].map(sd => { const a = bm(.024); o.add(a); return { sd, a }; }); return o; },
    upd: (o) => { for (const { sd, a } of o.userData.arms) setBeam(a, CARRY[sd > 0 ? 'abdL' : 'abdR'].localToWorld(new Vector3(0, -.06, 0)), T2.set(sd * .14, .2, .3)); } },
  walk: { m: ['gmed'], s: ['glute', 'quad'], scene: () => grp(), cam: [10, 1.05, 3.2, .8],
    scene2: 1, upd: (o) => { const u = o.userData; if (!u.bf) { u.bf = bm(.008, M.band); u.bb = bm(.008, M.band); o.add(u.bf, u.bb); }
      setBeam(u.bf, J.hipL.localToWorld(new Vector3(.02, -.35, .06)), J.hipR.localToWorld(T2.set(-.02, -.35, .06))); setBeam(u.bb, J.hipL.localToWorld(new Vector3(.02, -.35, -.06)), J.hipR.localToWorld(T2.set(-.02, -.35, -.06))); },
    a: { root: [0, .95, 0, 12, 0], sp: 4, hd: -10, sh: [25, 12, 0], el: 70, hip: [30, 6], kn: 42, an: -12 }, b: { root: [0, .95, 0, 12, 0], sp: 4, hd: -10, sh: [25, 12, 0], el: 70, hipL: [30, 22], hipR: [30, 6], kn: 42, an: -12 }, anchor: ['an', 'R', [-.12, .075, 0]] },
  hinge: { ...K.hinge, cam: [-70, 1, 3.2, .75], dbSide: 'R', reach: { L: t => [.45, 1.02 - .3 * t, .32] }, scene: () => grp(box(.06, 1.15, .06, M.dark, [.45, .575, .32]), box(.35, .03, .35, M.dark, [.45, .015, .32])) },
  hinge0: { m: ['ham', 'glute'], s: ['gmed', 'lowb'], cam: [-70, 1, 3.2, .75], a: K.hinge.a, b: K.hinge.b, anchor: K.hinge.anchor, reach: { L: t => [.45, 1.02 - .3 * t, .32] }, scene: () => grp(box(.06, 1.15, .06, M.dark, [.45, .575, .32]), box(.35, .03, .35, M.dark, [.45, .015, .32])) },
  kick: { m: ['glute'], s: ['ham'], carry: 'chestpad', cam: [-80, 1.05, 3.4, .75],
    scene: () => { const o = grp(box(.7, .05, .55, M.plate, [0, .025, .1]), box(.5, .04, .06, M.pad, [0, 1.05, .78])); const u = o.userData; u.post = bm(.035); u.fp = box(.16, .025, .28, M.pad, [0, 0, 0]); u.arm = bm(.028); u.pl = hornPlate(.16, -1); o.add(u.post, u.fp, u.arm, u.pl); return o; },
    upd: (o) => { const u = o.userData, P = CARRY.chestpad.localToWorld(T1.set(0, -.05, .05)).clone(); setBeam(u.post, P, T2.set(P.x, .05, P.z));
      J.anR.localToWorld(u.fp.position.set(0, -.09, .06)); u.fp.quaternion.copy(J.anR.getWorldQuaternion(Q1)); const e = u.fp.position.clone(), piv = new Vector3(-.34, jw('hipR', T2).y, jw('hipR', T2).z); e.x = -.3; setBeam(u.arm, e, piv); u.pl.position.copy(piv).lerp(e, .3); u.pl.position.x = -.36; },
    a: { ...LEAN, sh: [70, 18, 0], el: 40, hipL: [42, 7], knL: 12, hipR: [92, 5], knR: 95, anR: 0 }, b: { ...LEAN, sh: [70, 18, 0], el: 40, hipL: [42, 7], knL: 12, hipR: [18, 5], knR: 40, anR: 10 }, anchor: ['an', 'L', [.1, .12, 0]] },
  fly: { ...K.fly, tool: null, scene: () => deckScene(false), upd: updDeck },
  rear: { ...K.rear, tool: null, scene: () => deckScene(true), upd: updDeck },
});


/* ---------- Revisión de técnica (comparado con las indicaciones de cada ejercicio) ---------- */
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const handles = (o, pts) => { o.userData.hd = pts.map(() => { const g = bm(.017, M.pad); o.add(g); return g; }); };
const updHandles = (o, pts, axis = 'z') => o.userData.hd.forEach((g, i) => { const P = v3(pts[i]), A = P.clone(), B = P.clone(); A[axis] -= .07; B[axis] += .07; setBeam(g, A, B); });
const LEGEXT_H = [[.28, .5, .02], [-.28, .5, .02]];
const KICK_UPD = K.kick.upd, KICK_SCENE = K.kick.scene;
Object.assign(K, {
  // jalón al pecho: barra hasta el pecho alto, codos hacia las costillas
  // jalón al pecho (Torso A): máquina unilateral de discos (brazos separados), agarre lo más prono posible, codos hacia las costillas y agarres al pecho alto
  pull: { m: ['lats'], s: ['bic', 'upb', 'rdelt'], tool: null, cable: null, shOrder: 'ZYX', cam: [-120, 1.2, 3.9, 1.1],
    // como la del gimnasio: miras a los discos; ejes delante a media altura, brazos en V que suben hasta las empuñaduras
    scene: () => { const o = grp(seat(.42, false), box(.36, .08, .12, M.pad, [0, .77, .22]), box(1.1, .03, 1.5, M.dark, [0, .015, .25]),
        ...[1, -1].flatMap(sd => [box(.09, 1.05, .09, M.dark, [sd * .36, .525, .8]), box(.06, .06, .06, M.steel, [sd * .3, 1.0, .74])]), box(.8, .08, .08, M.dark, [0, 1.0, .8]), box(.8, .08, .08, M.dark, [0, .45, .8]));
      o.userData.arms = [1, -1].map(sd => { const a = bm(.034), g = bm(.02, M.pad), hk = bm(.016), pl = hornPlate(.17, sd), hn = bm(.022, M.steel); o.add(a, g, hk, pl, hn); return { sd, a, g, hk, pl, hn }; }); return o; },
    upd: (o) => { for (const { sd, a, g, hk, pl, hn } of o.userData.arms) { const G = gp(sd > 0 ? 'L' : 'R', new Vector3()), P = new Vector3(sd * .3, 1.0, .74);
        const d = new Vector3(-sd * .7, 0, .7).normalize(), A = G.clone().addScaledVector(d, -.1), B = G.clone().addScaledVector(d, .1), O = A.clone(); O.x += sd * .07;
        setBeam(g, A, B); setBeam(hk, A, O); setBeam(a, O, P); const F = P.clone().lerp(O, -.32); setBeam(hn, P, F); pl.position.copy(F); pl.position.x = sd * .42; } },
    a: { root: [0, .59, 0, -6, 0], sh: [-14, 160, 90], el: 10, hip: [95, 10], kn: 95 },
    b: { root: [0, .59, 0, -16, 0], sh: [-10, 22, 10], el: 130, hip: [95, 10], kn: 95, hd: -4 } },
  // jalón neutro (Torso B): máquina de discos con barra larga, agarrado a los tacos que cuelgan de la barra (palmas enfrentadas), codos hacia abajo
  pullU: { m: ['lats'], s: ['bic', 'upb', 'rdelt'], tool: null, cable: null, levers: false, cam: [-115, 1.2, 3.9, 1.1],
    scene: () => { const o = grp(seat(.42, false), box(.36, .08, .12, M.pad, [0, .77, .22]), box(1.3, .03, 1.5, M.dark, [0, .015, -.15]),
        ...[1, -1].flatMap(sd => [box(.09, 1.5, .09, M.dark, [sd * .6, .75, -.72]), box(.06, .06, .6, M.dark, [sd * .6, .03, -.5]), box(.06, .06, .06, M.steel, [sd * .64, 1.45, -.72])]), box(1.29, .08, .08, M.dark, [0, .9, -.72]));
      const u = o.userData; u.lb = bm(.017, M.dark); u.pegs = [bm(.018, M.pad), bm(.018, M.pad)]; o.add(u.lb, ...u.pegs);
      u.arms = [1, -1].map(sd => { const a = bm(.032), h = bm(.022), pl = hornPlate(.17, sd); o.add(a, h, pl); return { sd, a, h, pl }; }); return o; },
    upd: (o) => { const u = o.userData, gL = gp('L', new Vector3()), gR = gp('R', new Vector3()), C = gL.clone().add(gR).multiplyScalar(.5).add(T1.set(0, .14, 0)), dir = gL.clone().sub(gR).setY(0).normalize();
      setBeam(u.lb, C.clone().addScaledVector(dir, -.55), C.clone().addScaledVector(dir, .55));
      [gL, gR].forEach((g, i) => setBeam(u.pegs[i], T2.copy(g).add(T4.set(0, -.06, .02)), T4.copy(g).setY(C.y)));
      for (const { sd, a, h, pl } of u.arms) { const E = C.clone().addScaledVector(dir, sd * .53), U = E.clone(); U.y += .1; U.x = sd * .6; const P = new Vector3(sd * .6, 1.45, -.72);
        setBeam(h, E, U); setBeam(a, U, T2.copy(P).lerp(U, -.38)); pl.position.copy(P).lerp(U, -.33); pl.position.x = sd * .7; } },
    a: { root: [0, .59, 0, -6, 0], sh: [168, 14, 0], el: 10, hip: [95, 10], kn: 95 },
    b: { root: [0, .59, 0, -14, 0], sh: [-6, 12, 0], el: 135, hip: [95, 10], kn: 95, hd: -4 } },
  // press inclinado con mancuernas: brazos a 30–60° del torso
  pressI: { ...K.pressI, a: { ...K.pressI.a, sh: [12, 52, 0], el: 100 }, b: { ...K.pressI.b, sh: [92, 14, 0] } },
  hammer: { ...K.hammer, a: { ...K.hammer.a, sh: [4, 3, 0] }, b: { ...K.hammer.b, sh: [10, 3, 0] } },
  // prensa unilateral: trabaja una pierna, la otra apoyada fuera en el marco
  legpressU: { ...K.legpress, m: ['quad', 'glute'], s: ['add', 'ham'], sledToe: 'L', scene: () => { const o = K.legpress.scene(); o.add(box(.16, .04, .34, M.dark, [-.2, .13, .38]), box(.05, .13, .05, M.dark, [-.2, .065, .38])); return o; },
    a: { ...K.legpress.a, hipR: [62, 12], knR: 95, anR: -10 }, b: { ...K.legpress.b, hipR: [62, 12], knR: 95, anR: -10 } },
  // curl femoral tumbado: rodillas justo fuera del borde, agarrado a las empuñaduras
  legcurlL: { ...K.legcurlL, scene: () => { const o = legLevers(grp(bench(1.25, .2, .5), box(.06, .62, .06, M.dark, [0, .31, .95]), box(.6, .05, .05, M.dark, [0, .6, .95]))); handles(o, [0, 1]); return o; },
    upd: o => { updRoll(o, -1); updHandles(o, [[.26, .62, .95], [-.26, .62, .95]], 'y'); }, reach: { L: () => [.26, .62, .95], R: () => [-.26, .62, .95] } },
  legext: { ...K.legext, scene: () => { const o = legLevers(seat(.42, true, -.02)); handles(o, [0, 1]); return o; }, upd: o => { updRoll(o, 1); updHandles(o, LEGEXT_H); }, reach: { L: () => LEGEXT_H[0], R: () => LEGEXT_H[1] } },
  legextU: { ...K.legextU, scene: () => { const o = legLevers(seat(.42, true, -.02)); handles(o, [0, 1]); return o; }, upd: o => { updRoll(o, 1, ['R']); updHandles(o, LEGEXT_H); }, reach: { L: () => LEGEXT_H[0], R: () => LEGEXT_H[1] } },
  // patada: torso en el acolchado, agarrado a las empuñaduras
  kick: { ...K.kick, scene: () => { const o = KICK_SCENE(); handles(o, [0, 1]); return o; },
    upd: (o, d) => { KICK_UPD(o, d); updHandles(o, [0, 1].map(i => CARRY.chestpad.localToWorld(new Vector3(i ? -.25 : .25, .2, .2)).toArray()), 'y'); },
    reach: { L: () => CARRY.chestpad.localToWorld(new Vector3(.25, .2, .2)).toArray(), R: () => CARRY.chestpad.localToWorld(new Vector3(-.25, .2, .2)).toArray() } },
  // extensión de espalda 45°: piernas fijas, se mueve el tronco desde la cadera; apoyo bajo el pliegue de la cadera; brazos cruzados
  backext: { m: ['lowb', 'glute'], s: ['ham'], cam: [-120, 1, 3.4, .7],
    scene: () => { const o = grp(box(.3, .08, .2, M.pad, [0, .3, -.52], [-45, 0, 0]), box(.5, .03, .7, M.dark, [0, .015, -.2]), box(.06, .06, 1.1, M.dark, [0, .45, -.05], [-45, 0, 0])); o.userData.pad = box(.42, .3, .08, M.pad, [0, 0, 0]); o.userData.post = bm(.03); o.add(o.userData.pad, o.userData.post); return o; },
    upd: (o) => { const u = o.userData, H = jw('hipL', new Vector3()).add(jw('hipR', T2)).multiplyScalar(.5);
      H.addScaledVector(dirOf('hipL', 0, -1, 0, T2), .1).addScaledVector(dirOf('hipL', 0, 0, 1, T4), .115); u.pad.position.copy(H); u.pad.quaternion.copy(J.hipL.getWorldQuaternion(Q1)); setBeam(u.post, H.clone().addScaledVector(dirOf('hipL', 0, 0, 1, T4), .05), T2.set(0, .03, H.z + .2)); },
    a: { root: [0, .9, .05, 88, 0], sp: 8, ch: 4, hd: -10, shL: [70, -25, 0], shR: [80, -25, 0], el: 125, hip: [43, 6], kn: 2, an: 0 },
    b: { root: [0, .9, .05, 45, 0], sp: 0, ch: 0, hd: 0, shL: [70, -25, 0], shR: [80, -25, 0], el: 125, hip: [0, 6], kn: 2, an: 0 }, anchor: ['an', 0, [0, .27, -.45]] },
  // sentadilla hack: espalda entera en el respaldo que baja por los raíles
  squat: { ...K.squat, scene: () => { const o = grp(box(.7, .05, .5, M.dark, [0, .05, .14], [-12, 0, 0])); o.userData.rails = [1, -1].map(sd => { const r = bm(.03); o.add(r); return { sd, r }; }); return o; },
    upd: (o) => { const P = CARRY.hackpad.localToWorld(new Vector3(0, .12, -.2)), D = dirOf('ch', 0, 1, 0, new Vector3()); for (const { sd, r } of o.userData.rails) setBeam(r, P.clone().setX(sd * .3).addScaledVector(D, -2), P.clone().setX(sd * .3).addScaledVector(D, 1.1)); } },
  abdL: { ...K.abdL, b: { ...K.abdL.b, hipL: [-5, 36] }, a: { ...K.abdL.a, hipL: [-5, 4] } },
  // movilidad: estiramiento de flexores de cadera en zancada con rodilla en el suelo
  gen: { m: [], cam: [75, 1, 3.3, .6], scene: () => mat2(.8, 1.8, 0),
    a: { root: [0, .9, 0, 0, 0], sp: 0, hipL: [88, 4], knL: 88, anL: 0, hipR: [-4, 4], knR: 92, anR: 45, shL: [20, 10, 0], elL: 40, shR: [10, 10, 0], elR: 20 },
    b: { root: [0, .9, 0, 0, 0], sp: -4, hipL: [86, 4], knL: 93, anL: -16, hipR: [-18, 4], knR: 82, anR: 45, shL: [20, 10, 0], elL: 40, shR: [168, 12, 0], elR: 8 }, anchor: ['kn', 'R', [-.09, .1, -.12]] },
});


/* ---------- Ritmo de cada ejercicio, sacado de la técnica escrita ----------
 [ir de a→b, pausa en b, volver b→a, pausa en a] en segundos (a = postura inicial, b = postura final del dibujo) */
const TEMPO = {
  pressO: [1, .25, 2, .3],          // baja 2 s, sube rápido
  pull: [1.5, .3, 2, .3],           // baja 1–2 s, retorna 2 s
  pullU: [1.5, .3, 2, .3],          // retorno 2 s
  pressI: [1, .25, 2.5, .3],        // baja 2–3 s, sube 1 s
  pressIM: [1, .3, 2, .3],          // baja 2 s
  pressH: [1, .3, 2, .2],           // baja 2 s, sin rebote
  pressHD: [1, .3, 2, .2],
  row: [1.5, .4, 2, .3], rowT: [1.5, .4, 2, .3], rowC: [1.5, .4, 2, .3], // tira 1–2 s, retorna 2 s
  curl: [1.5, .25, 2.5, .3],        // baja 2–3 s, sube 1–2 s
  raise: [1.5, .25, 2, .3],         // baja 2 s, sube 1–2 s
  hammer: [1.5, .25, 2, .3],
  bayes: [1.5, .25, 2.5, .3],       // baja 2–3 s
  triceps: [1, .3, 2, .3],          // extensión 1 s, retorno 2 s
  tricepsOH: [1, .3, 2, .3],        // baja 2 s
  fly: [1.5, .3, 2.5, .3],          // abre 2–3 s
  rear: [1.5, .3, 2, .3],           // retorna 2 s
  hinge: [2.5, .3, 1.5, .6], hinge0: [2.5, .3, 1.5, .6], // baja 2–3 s, sube apretando el glúteo
  legpress: [1.2, .2, 2.5, .3], legpressU: [1.2, .2, 2.5, .3], // baja 2–3 s, sube con fuerza
  squat: [2, .2, 1.2, .3],          // sube enérgico y controlado
  legcurlL: [1.2, .3, 2.5, .3], legcurl: [1.2, .3, 2.5, .3], // vuelve en 2–3 s
  legext: [1.2, 1, 2.5, .3], legextU: [1.2, 1, 2.5, .3],     // aprieta 1 s arriba, baja 2–3 s
  kick: [1.2, 1, 2.5, .3],          // aprieta 1 s, vuelve 2–3 s
  abdL: [1.2, 1, 2.5, .2],          // aguanta 1 s, baja 2–3 s
  abd: [1.2, 1, 2.5, .3],           // aguanta 1 s, vuelve 2–3 s
  thrust: [1, 1, 2.5, .2],          // sube enérgico, aprieta 1 s, baja 2–3 s
  bridge: [1.2, 1, 2.5, .3],        // aprieta 1 s, baja 2–3 s
  backext: [1.5, .3, 2.5, .3],      // baja 2–3 s
  calf: [1.5, 1, 2, .3], calfU: [1.5, 1, 2, .3], calfS: [1.5, 1, 2, .3], // baja 2 s, sube 1–2 s, pausa arriba
  crunch: [1, .3, 2, .3],           // contrae 1 s, vuelve 2 s
  revcrunch: [1.2, .3, 2, .3],      // baja 2 s
  gen: [2.5, 2, 2.5, 1],            // estiramiento lento
};
for (const k in TEMPO) if (K[k]) K[k].tempo = TEMPO[k];
const smooth = v => v * v * (3 - 2 * v);
const periodOf = d => d.tempo ? d.tempo.reduce((a, b) => a + b, 0) : PERIOD;
function tOf(d, ph) { // de la fase (0–1 del ciclo) a cuánto se ha ido de a hacia b
  if (!d.tempo) return easeT(ph);
  const [u, h1, dn] = d.tempo; let x = ph * periodOf(d);
  if (x < u) return smooth(x / u); x -= u; if (x < h1) return 1; x -= h1; if (x < dn) return 1 - smooth(x / dn); return 0;
}
const peakPh = d => d.tempo ? (d.tempo[0] + d.tempo[1] / 2) / periodOf(d) : .5; // momento de máxima contracción (miniatura)

/* ---------- Qué figura corresponde a cada ejercicio ---------- */
const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const RULES = [
  [/bici|cicl|spinning/, 'bike'], [/plancha/, 'plank'], [/caminata lateral|monster walk|banda/, 'walk'], [/movilidad|estiramiento/, 'gen'],
  [/curl femoral sentado|femoral sentado/, 'legcurl'], [/extension de cuadriceps unilateral|cuadriceps unilateral/, 'legextU'], [/gemelo unilateral/, 'calfU'], [/sin carga/, 'hinge0'],
  [/martillo/, 'hammer'], [/bayesiano/, 'bayes'], [/remo en t\b|remo t\b|barra t\b/, 'rowT'], [/remo sentado|remo en polea|remo polea|remo bajo/, 'rowC'], [/jalon neutro|jalon unilateral/, 'pullU'],
  [/inclinado en maquina|press inclinado maquina/, 'pressIM'], [/prensa unilateral|prensa a una pierna/, 'legpressU'],
  [/patada/, 'kick'], [/hip thrust/, 'thrust'], [/puente/, 'bridge'], [/abduccion lateral|lateral tumbado/, 'abdL'], [/abduc/, 'abd'],
  [/crunch inverso|elevacion(es)? de piernas/, 'revcrunch'], [/crunch|abdominal|rueda/, 'crunch'], [/extension lumbar|extension de espalda|lumbar|hiperext/, 'backext'],
  [/femoral tumbado|curl femoral tumbado/, 'legcurlL'], [/curl femoral|femoral/, 'legcurlL'], [/extension de cuadriceps|cuadriceps/, 'legext'],
  [/gemelo.*sentad|soleo/, 'calfS'], [/gemelo|pantorrilla/, 'calf'], [/prensa/, 'legpress'], [/rumano|peso muerto/, 'hinge'], [/sentadilla|hack|zancada|bulgara|goblet/, 'squat'],
  [/(tricep|frances).*(cabeza|overhead|encima)/, 'tricepsOH'], [/tricep|frances|fondos/, 'triceps'], [/curl|bayesiano/, 'curl'],
  [/deltoides posterior|pajaro|face pull|posterior/, 'rear'], [/apertura|mariposa|pec deck|cruce/, 'fly'], [/elevacion(es)? lateral|lateral/, 'raise'],
  [/jalon|dominada|pulldown/, 'pull'], [/remo/, 'row'], [/inclinad/, 'pressI'], [/banca.*mancuerna|mancuerna.*banca|dumbbell bench/, 'pressHD'], [/banca|bench|flexion|press de pecho/, 'pressH'], [/militar|press de hombro|hombro/, 'pressO'],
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
  J.shL.rotation.order = J.shR.rotation.order = d.shOrder || 'XYZ'; // ZYX: separar el brazo, girarlo sobre su eje y luego adelantarlo
  const t = tOf(d, ph), P = lerpP(d.a, d.b, t); apply(P);
  if (d.anchor) anchorTo(...d.anchor);
  if (d.reach) { body.updateMatrixWorld(true); for (const sd in d.reach) reach(sd, d.reach[sd](t), P); }
  body.updateMatrixWorld(true);
  for (const { mesh, g } of muscles) mesh.material = hl ? M.lv[Math.min(4, hl[g] || 0)] : mm.m.includes(g) ? M.prim : mm.s.includes(g) ? M.sec : M.mus;
  const cs = [].concat(d.carry || []); for (const c in CARRY) CARRY[c].visible = cs.includes(c);
  DB.L.visible = d.tool === 'db' && d.dbSide !== 'R'; DB.R.visible = d.tool === 'db' || d.dbSide === 'R'; { const r = d.dbRot || 0, dr = Array.isArray(r) ? r[0] + (r[1] - r[0]) * t : r; DB.R.rotation.y = dr * D2R; DB.L.rotation.y = (180 - dr) * D2R; }
  GRIP.L.visible = d.tool === 'grip' || d.grip === 'L'; GRIP.R.visible = d.tool === 'grip' || d.grip === 'R';
  body.updateMatrixWorld(true);
  const gL = gp('L', new Vector3()), gR = gp('R', new Vector3()), mid = gL.clone().add(gR).multiplyScalar(.5);
  for (const [o, n] of [[BAR, 'bar'], [EZ, 'ez'], [LAT, 'lat'], [HANDLE, 'handle']]) { o.visible = d.tool === n; if (o.visible) alignX(o, gR, gL); }
  CABLE.visible = !!d.cable; if (d.cable) { const e = d.cableHand ? (d.cableHand === 'L' ? gL : gR) : d.tool === 'lat' ? mid : mid, a = cableGeo.attributes.position; a.setXYZ(0, ...d.cable); a.setXYZ(1, e.x, e.y, e.z); a.needsUpdate = true; cableGeo.computeBoundingSphere(); }
  if (d.levers) for (const L of d.obj.userData.levers || []) updLever(L, L.s > 0 ? gL : gR);
  if (d.upd) d.upd(d.obj, d);
  SLED.visible = d.tool === 'sled'; if (SLED.visible) { J.toeL.getWorldPosition(V); J.toeR.getWorldPosition(V2); if (d.sledToe) V2.copy(V).setX(-V.x); SLED.position.copy(V).add(V2).multiplyScalar(.5); SLED.rotation.x = -50 * D2R; SLED.position.add(new Vector3(0, -.64, .77).multiplyScalar(.11)); }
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
const thumbKey = (n, mu, k) => (k || kindOf(n, mu)) + JSON.stringify(musclesFor(n, mu));
function thumb(img) {
  const k = kOf(img), mm = musclesFor(img.dataset.n, img.dataset.mu), key = thumbKey(img.dataset.n, img.dataset.mu, k);
  if (!thumbs[key]) { renderTo(192, 192, k, K[k]?.thumbPh ?? peakPh(K[k] || K.gen), null, null, mm); thumbs[key] = R.domElement.toDataURL('image/png'); }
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
    if (still) { const sig = cv.dataset.hl + cv.dataset.view + cv.clientWidth; if (cv._sig !== sig && drawCanvas(cv, peakPh(K[kOf(cv)] || K.gen))) cv._sig = sig; return; }
    if (io && !live.has(cv)) return;
    drawCanvas(cv, ((t / 1000) / periodOf(K[kOf(cv)] || K.gen)) % 1);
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
const F = window.Forja3D = { kindOf, LABEL, muscles: musclesFor, kinds: Object.keys(K), ok: false, thumbSrc: (n, mu, k) => thumbs[thumbKey(n, mu, k)] || '' };
try { init(); F.ok = true; for (const k in J) J[k].name = k; F._dbg = { K, J, body, pose, DB, GRIP, CARRY, set fwd(v) { K.pressO.a.sh[0] = K.pressO.b.sh[0] = v; } }; F.render = (cv, ph) => drawCanvas(cv, ph); F.paintNow = () => { document.querySelectorAll('img.fx3i:not([src])').forEach(thumb); paint(performance.now()); }; requestAnimationFrame(loop); } catch (e) { F.err = String(e); }
