// Una persona sola col corpo nuovo (gt56) attaccata a una figura a blocchi di js/foot.js: commessi, clienti, baristi, parrucchieri,
// il meccanico, i manichini. La figura a blocchi resta come burattino invisibile (pose, gesti, punti d'attacco): chi la muove non cambia
// niente. Le mosse vere vengono da js/gente.js; quello che è appeso al burattino (tazze, forbici, riviste, mantelline, cappelli da
// cuoco) segue le ossa. Se i corpi nuovi non ci sono, resta la figura a blocchi.
import * as THREE from 'three';
import { GENTE, genteReady, Folla, Anima, boneTo, BONE, placeScale, baseLook, wear, shoes, socks, lum, lookPed, lookOutfit, cuoci } from './gente.js?v=gt102';

const _p = new THREE.Vector3(), _o = new THREE.Vector3(), _z = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _x = new THREE.Vector3(1, 0, 0);
const PALM = 0.075, OLD_SH = 0.43, OLD_FORE = 0.3, HB = ['hips', 'sp3', 'head', 'handR', 'handL', 'foreR', 'foreL'];
export class Figura {
  // HM: makeHero(...); L: aspetto (js/gente.js); la scala della figura (HM.group) resta quella di chi la usa
  constructor(HM, L, o = {}) {
    const J = HM.J, g = HM.group; this.HM = HM; this.L = L; this.B = GENTE.D.S[L.s].B[L.b]; this.s = o.scale || placeScale(L.s, 1); this.w = null; this.dt = 0;
    // il burattino non si disegna più: restano i pezzi segnati (userData.keep) e quello che gli si attacca dopo
    g.traverse((m) => { if (m.isMesh && !m.userData.keep) m.layers.mask = 0; });
    const F = this.fo = new Folla(1, { lod: [o.near || 9, 99] }); F.dress(0, L); F.root(0, 0, 0, 0, 0, 0, 0, 1, this.s); F.slot[0].r = 1.5; g.add(F);
    const A = this.an = new Anima(); A.reset(this.B, this.s, L.s, L.b === 3); A.tel = !!L.phone; if (o.seed !== undefined) { A.t = o.seed * 7; A.ph = o.seed % 1; }
    // ossa a cui si agganciano le cose
    this.bm = {}; for (const k of HB) this.bm[k] = new THREE.Matrix4(); const sc = new THREE.Matrix4().makeScale(this.s, this.s, this.s), T = (x, y, z, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
    const S = (p, b, K) => { const M = this.bm[b]; p.updateMatrixWorld = function () { this.matrixWorld.multiplyMatrices(g.matrixWorld, sc).multiply(M).multiply(K); this.matrixWorldNeedsUpdate = false; for (const c of this.children) c.updateMatrixWorld(true); }; };
    const sk = this.B.skull, kx = sk.r[0] / 0.112, ky = sk.r[1] / 0.132, kz = sk.r[2] / 0.118; this.soc = [J.hips, J.chest, J.head, J.la, J.ra, J.lf, J.rf];
    S(J.hips, 'hips', T(0, 0, 0)); S(J.chest, 'sp3', T(...this.B.chest)); S(J.head, 'head', T(sk.c[0], sk.c[1] - 0.17 * ky, sk.c[2] - 0.005 * kz, kx, ky, kz));
    S(J.la, 'foreR', T(0, 0, 0)); S(J.ra, 'foreL', T(0, 0, 0)); S(J.lf, 'handR', T(0, OLD_FORE - PALM, 0.012)); S(J.rf, 'handL', T(0, OLD_FORE - PALM, 0.012));
    // quello che si tiene in mano per bere o mangiare resta dritto, e si inclina alla bocca (w.tilt)
    this.hold = (c) => { c.updateMatrixWorld = function () {  _p.set(-0.042, -OLD_FORE - 0.02, 0.022).applyMatrix4(J.rf.matrixWorld); g.matrixWorld.decompose(_o, _q, _z); _q2.setFromAxisAngle(_x, me.tilt || 0); c.matrixWorld.compose(_p, _q.multiply(_q2), _z); for (const k of c.children) k.updateMatrixWorld(true); }; };
    // la posa si calcola quando three.js aggiorna le matrici: così contano i ritocchi al burattino fatti dopo pose()
    const me = this, pose = HM.pose; this.pose0 = pose; HM.pose = (w, dt) => { pose(w, dt); me.w = w; me.dt += dt; };
    g.updateMatrixWorld = function (f) { if (me.w) me.step(); THREE.Group.prototype.updateMatrixWorld.call(this, f); };
    if (o.still) { this.step({ speed: 0 }, 0.05, o.still); }
  }
  step(w = this.w, dt = this.dt) {
    this.w = null; this.dt = 0; const A = this.an; A.step(w, Math.max(dt, 1e-4), this.HM.J, 1 / this.s); A.write(this.fo.T, 0); this.fo.touch(); for (const k of HB) boneTo(this.bm[k], k);
  }
  dress(L) { this.L = L; this.an.tel = !!L.phone; this.fo.dress(0, L); }
  dispose() { const g = this.HM.group; delete g.updateMatrixWorld; for (const p of this.soc) delete p.updateMatrixWorld; this.HM.pose = this.pose0; g.remove(this.fo); this.fo.dispose(); }
}
// quando i corpi nuovi ci sono (subito, se ci sono già): una Figura per HM con l'aspetto che dà f()
export function figura(HM, f, o) { let F = null; genteReady(() => { F = new Figura(HM, f(), o); HM.fig = F; }); return F; }

// ---------------------------------------------------------------- aspetti per chi sta nelle stanze
const pk = (a, R) => a[Math.floor(R() * a.length)], hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296; };
const LONG = /^(lunghi|coda|chignon|caschetto)$/, grey = (h) => { const n = parseInt(h.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return Math.max(r, g, b) - Math.min(r, g, b) < 26 && r > 84; };
const HM1 = { corti: 'corti', spettinati: 'spettinati', riga: 'riga', ricci: 'ricci', rasati: 'corta', cresta: 'corta' }, HF1 = { lunghi: 'lunghi', coda: 'coda', chignon: 'chignon', caschetto: 'carre', ricci: 'ricci' };
const body = (s, R, C, hair, beard) => { if (lum(C.skin || '#dcb18e') < 0.12 && !grey(C.hair || '#3a2a20') && lum(C.hair || '#3a2a20') > 0.08) C = Object.assign({}, C, { hair: '#1f1712' }); if (grey(C.hair || '#3a2a20') && R() < 0.55) C = Object.assign({}, C, { hair: pk(['#3a2a20', '#1b1512', '#5a3b26', '#7b5537'], R) }); const old = grey(C.hair || '#3a2a20') && R() < 0.85, bald = s === 'm' && C.hair === C.skin; return baseLook(s, { skin: C.skin || '#dcb18e', hairC: bald ? '#4a3a2e' : C.hair || '#3a2a20', bald: bald || hair === 'calvo', old, hair: s === 'f' ? HF1[hair] || (hair ? 'corta' : undefined) : HM1[hair], beard }, R); };
// dall'aspetto dei negozi (js/look.js): vestiti veri dello stesso tipo e colore
export function lookWear(K, R, sex) {
  const s = sex || (K.beard && K.beard !== 'nessuna' ? 'm' : LONG.test(K.hair) ? 'f' : R() < 0.35 ? 'f' : 'm'), f = s === 'f', L = body(s, R, { skin: K.skin, hair: K.hairC }, K.hair, f ? undefined : K.beard !== 'nessuna');
  const T = (p, x) => wear(L, p, { 1: K.topC, 2: x || '#e9e8e3' }), low = (k) => wear(L, [k], { 4: K.bottomC });
  switch (K.top) { case 'canotta': T(['canotta']); break; case 'polo': T(f ? ['maglietta'] : ['maglietta', 'collo'], K.topC); break; case 'camicia': T(['camicia']); break; case 'felpa': T(['felpa']); break;
    case 'giacca': case 'pelle': T(f ? ['giacca'] : ['giacca', 'sotto'], K.top2C); break; case 'elegante': T(f ? ['giacca'] : ['elegante', 'cravatta'], K.top2C); L.c[3] = K.tieC; break; default: T(['maglietta']); }
  if (f && /^(jeans|pantaloni|eleganti)$/.test(K.bottom) && R() < 0.3) { low('gonna'); if (R() < 0.5) L.tights = '#2a2426'; } else low(K.bottom === 'jeans' || K.bottom === 'bermuda' ? K.bottom : 'pantaloni');
  if (K.shoes === 'ginnastica') { shoes(L, 'ginnastica', K.shoesC); if (K.bottom === 'bermuda') socks(L, '#e4e2dc'); } else if (K.shoes === 'sandali') shoes(L, 'sandali', K.shoesC); else shoes(L, f ? 'ballerine' : 'scarpe', K.shoesC);
  if (K.hat === 'paglia') { L.straw = K.hatC; L.band = K.hat2C; } else if (K.hat && K.hat !== 'nessuno') L.cap = K.hatC; if (K.glasses === 'sole') L.glasses = K.glassesC;
  return L;
}
// dai colori di una divisa e dai pezzi in più di js/rooms.js (funzioni con .ex): restituisce l'aspetto e i pezzi che restano a blocchi
export function lookStaff(C, extra, o) {
  const R = hash([o.kind, o.x, o.z, C.shirt, C.hair, C.skin].join()), ex = {}, rest = []; for (const f of extra) if (f.ex && !f.ex[0].startsWith('_')) ex[f.ex[0]] = f.ex; else rest.push(f);
  for (const f of rest) if (f.ex && f.ex[0] === '_hat') ex.toque = 1;
  if (C.look) { const L = lookWear(C.look, R, o.sex); if (ex.apron) apron(L, ex.apron); return { L, rest }; }
  const s = o.sex || (ex.hair || ex.skirt ? 'f' : R() < (o.kind === 'armiere' ? 0.2 : 0.42) ? 'f' : 'm'), f = s === 'f', client = !o.staff && o.kind === 'cliente', L = body(s, R, C, f && !client ? pk(['coda', 'chignon', 'caschetto'], R) : undefined, client ? undefined : R() < 0.35), top = C.shirt || '#d8d2c4', J = ex.jacket;
  const T = (p, x, c = top) => wear(L, p, { 1: c, 2: x || '#f2f0ea' });
  if (J) { if (J[3]) { T(f ? ['giacca'] : ['elegante', 'cravatta'], J[2], J[1]); L.c[3] = J[3]; } else T(f ? ['giacca'] : ['giacca', 'sotto'], J[2], J[1]); }
  else if (ex.vest || ex.bowtie) T(['camicia']); else if (ex.sleeves) T([client ? pk(['felpa', 'camicia'], R) : 'camicia']); else if (client && R() < 0.35) { T([f ? 'camicia' : 'giacca'].concat(f ? [] : ['sotto'])); } else T(['maglietta'].concat(!f && !client && R() < 0.6 ? ['collo'] : []), top);
  if (ex.vest) wear(L, ['gilet'], { 11: ex.vest[1] });
  if (ex.skirt) { wear(L, ['gonna'], { 4: ex.skirt[1] }); L.tights = ex.skirt[2] || null; } else wear(L, [client && R() < 0.6 ? 'jeans' : 'pantaloni'], { 4: C.pants || '#2b3140' });
  const sh = C.shoe || '#2a2a2c'; shoes(L, lum(sh) > 0.4 || (client && R() < 0.5) ? 'ginnastica' : f ? 'ballerine' : 'scarpe', sh);
  if (ex.apron) apron(L, ex.apron); if (ex.cap) L.cap = ex.cap[1]; if (ex.toque) L.toque = 1;
  return { L, rest };
}
const apron = (L, e) => { L.parts = L.parts.filter((k) => k !== 'gilet'); wear(L, e[2] ? ['grembiule'] : ['grembiule', 'pettorina'], { 11: e[1] }); };
export const lookStreet = (R = Math.random) => { const f = R() < 0.45, sk = pk(['#f2d0b1', '#e8b996', '#d9a37c', '#c08560'], R); return lookPed('casual', f ? 'f' : 'm', { skin: sk, hair: pk(['#1b1512', '#4a2f1d', '#7a5537', '#9a7044'], R), shirt: pk(['#b5482f', '#3f7a4a', '#d9d4c7', '#7a4a8a', '#c9a227', '#2b2f38'], R), fore: sk, pants: pk(['#2b3140', '#3a3f4a', '#5a4a3a', '#1e2a44'], R), thigh: sk, shin: sk, shoe: pk(['#eeeeea', '#1c1c1e'], R), bagC: '#5a3d28', capC: '#2b2f38' }, {}, R); };
// il pilota cotto nei mezzi del traffico (js/bikes.js, PILOTI): stesso corpo e stessi vestiti di quello vero che ne prende il posto da vicino.
// HM un burattino, T la posa da seduto, C i colori (riderLook), z la sella. Le moto si vedono cotte anche da vicino: livello pieno
export function pilota(HM, T, C, z, seed) {
  const R = hash(['pilota', seed, C.jacket].join()), f = !C.bici && R() < 0.2, sk = C.skin || pk(['#f2d0b1', '#e8b996', '#d9a37c'], R), J = C.jacket, P = { shirt: J, sleeve: J, fore: C.bici && C.helmet ? sk : J, pants: C.pants, thigh: C.pants, shin: C.pants, shoe: C.shoe || '#1a1a1a', skin: sk, hair: C.hair || '#3a2a20' };
  if (C.bici) P.capC = C.helmet || undefined; else { P.helmC = C.helmet; P.visorC = '#101215'; }
  const L = lookOutfit(lookPed('casual', f ? 'f' : 'm', P, {}, R), P, { helm: C.bici ? 0 : 1 }), w = { speed: 0, ground: true, ph: 0, stun: 0, y: 0, a: 0, vy: 0, clip: () => T, held: true }; HM.pose(w, 1);
  const G = cuoci(L, C.bici ? 1 : 0, w, HM.J, placeScale(L.s, 1)); for (let i = 2; i < G.pos.length; i += 3) G.pos[i] += z; return G;
}
void BONE;
