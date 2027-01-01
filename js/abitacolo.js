// L'interno di un veicolo visto da chi guida (gt89), stilizzato: le regole valgono per tutto il catalogo, niente è disegnato modello per modello.
//  - rivestimento: è la scocca stessa vista dal rovescio, rientrata di due dita (portiere, montanti e cielo combaciano coi vetri di quel modello,
//    e se una portiera si ammacca o si apre anche il suo rivestimento)
//  - sedili, plancia, tappeto: gli stessi che si vedono da fuori (js/cabin.js), senza il volante cotto lì dentro
//  - volante che gira con le mani (js/drivers.js), leva del cambio o palette, quadro con lancette, specchi
// Niente di questo sta nella scena: lo disegna js/prima.js in un passaggio suo, prima del mondo.
import * as THREE from 'three';
import { VEHICLES, cambioDi } from './vehicles.js?v=gt101';
import { seatFit, wheelAt, levaAt, specchioAt, cabinGeo } from './cabin.js?v=gt101';
import { formOf } from './drivers.js?v=gt101';
import { manopole } from './bikes.js?v=gt101';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FINE = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(3.2, 3.2, 3.2) }), NERO = new THREE.MeshLambertMaterial({ color: '#34373d' }), GOMMA = new THREE.MeshLambertMaterial({ color: '#4a4e57' }), CROMO = new THREE.MeshLambertMaterial({ color: '#9aa0a6' });
// quanto si vede comunque di notte (gli strumenti accesi): lo tiene js/prima.js
export const NOTTE = { value: 0 };
const luce = (m, k) => { m.onBeforeCompile = (sh) => { sh.uniforms.uNo = NOTTE; sh.fragmentShader = 'uniform float uNo;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uNo;'); }; m.customProgramCacheKey = () => 'dentro' + k; return m; };
for (const m of [FINE, NERO, GOMMA, CROMO]) luce(m, 0);
// il rovescio della scocca: in alto il cielo chiaro, i montanti, sotto i vetri il pannello della portiera (bordo, tessuto, fascia bassa)
function fodera(P, tinte) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.BackSide }), lin = (h) => new THREE.Color(h), S = seatFit(P);
  const u = { uQ: { value: new THREE.Vector4(Math.max(P.hb, 0.6), P.hr, S.h, S.zf + 0.02) }, uA: { value: lin(tinte[0]).multiplyScalar(4.6) }, uB: { value: lin(tinte[1]).multiplyScalar(4) }, uC: { value: lin('#d8d3c8') }, uNo: NOTTE, uG: { value: new THREE.Matrix4() }, uSp: { value: new THREE.Vector4(9, 9, 9, 9) } }; m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    // via vetri, luci e abitacolo cotto (pm oltre 1); il resto rientra di 2,5 cm: davanti alla lamiera di fuori
    sh.vertexShader = 'attribute float pm;\nuniform mat4 uG;\nvarying vec3 vQ;\nvarying float vS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvQ = ( uG * modelMatrix * vec4( position, 1.0 ) ).xyz; vS = normal.y; transformed -= normal * 0.025; if ( pm > 1.5 ) transformed = vec3( 0.0 );');
    sh.fragmentShader = 'uniform vec4 uQ, uSp;\nuniform vec3 uA, uB, uC;\nuniform float uNo;\nvarying vec3 vQ;\nvarying float vS;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
	if ( abs( vQ.x ) > uSp.x && vQ.y > uSp.y && vQ.z > uSp.z && vQ.z < uSp.w ) discard;   // il guscio dello specchietto si vede solo da fuori
	{ float y = vQ.y, b = uQ.x; vec3 porta = mix( uB, uA, smoothstep( b - 0.36, b - 0.355, y ) * ( 1.0 - smoothstep( b - 0.085, b - 0.08, y ) ) );
	porta *= mix( 0.45, 1.0, smoothstep( uQ.z - 0.35, b, y ) ); porta *= 1.0 - 0.5 * ( 1.0 - smoothstep( 0.0, 0.008, abs( y - b + 0.36 ) ) );
	diffuseColor.rgb = mix( porta, uC * mix( 0.72, 1.0, smoothstep( 0.3, 0.7, vS ) ), smoothstep( b + 0.012, b + 0.02, y ) * ( 1.0 - smoothstep( uQ.w, uQ.w + 0.03, vQ.z ) ) ); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uNo;');
  };
  m.customProgramCacheKey = () => 'fodera2'; return m;
}
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const asta = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B); return new THREE.CylinderGeometry(0.006, 0.006, l, 5).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate(...a); };
const pezzo = (G, g, m) => { const o = new THREE.Mesh(g, m); G.add(o); return o; };

// ---- lo specchio: di solito un riflesso finto del cielo e della strada; quando serve ci si vede dietro per davvero (uK, js/prima.js). reg: quale fetta
// dell'immagine (u0, u1), già scambiata destra e sinistra come in uno specchio
const SPV = 'varying vec2 vU;\nvoid main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
const SPF = 'uniform sampler2D tMap;\nuniform vec2 uR;\nuniform float uK;\nuniform vec3 uS, uO;\nvarying vec2 vU;\nvoid main() { vec3 f = mix( uO * vec3( 0.32, 0.33, 0.34 ), mix( uO, uS, vU.y ) * 0.8, smoothstep( 0.4, 0.52, vU.y + 0.05 * vU.x ) );\n\tvec3 c = mix( f, texture2D( tMap, vec2( mix( uR.y, uR.x, vU.x ), vU.y ) ).rgb * 0.92, uK );\n\tgl_FragColor = vec4( c, 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
export const SPECCHI = { tMap: { value: null }, uK: { value: 0 }, uS: { value: new THREE.Color(0.4, 0.6, 0.9) }, uO: { value: new THREE.Color(0.8, 0.85, 0.9) } };
const vetroSp = (a, b) => new THREE.ShaderMaterial({ uniforms: { ...SPECCHI, uR: { value: new THREE.Vector2(a, b) } }, vertexShader: SPV, fragmentShader: SPF });
// guscio e vetro, rivolti a chi guida: +z verso l'occhio
function specchio(w, h, a, b, tondo) {
  const G = new THREE.Group(), g = tondo ? new THREE.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2).scale(w / 2 + 0.008, h / 2 + 0.008, 0.024) : box(w + 0.016, h + 0.016, 0.026); pezzo(G, g.translate(0, 0, -0.016), NERO);
  const p = new THREE.PlaneGeometry(w, h); G.vetro = pezzo(G, tondo ? new THREE.CircleGeometry(0.5, 24).scale(w, h, 1) : p, vetroSp(a, b)); return G;
}

// ---- il quadro: due lancette, marcia e velocità; si ridisegna solo quando cambia, al più quindici volte al secondo
class Quadro {
  constructor() {
    const c = this.cv = document.createElement('canvas'); c.width = 256; c.height = 96; this.x = c.getContext('2d'); this.tx = new THREE.CanvasTexture(c); this.tx.colorSpace = THREE.SRGBColorSpace; this.t = 0; this.k = '';
    this.mat = new THREE.MeshBasicMaterial({ map: this.tx, toneMapped: false });
  }
  passo(dt, car) {
    if ((this.t -= dt) > 0) return; this.t = 1 / 15; const v = Math.round(Math.abs(car.u) * 3.6), r = clamp(car.rpm / (car.S.redline || 7000), 0, 1.1), m = car.gear < 0 ? 'R' : car.S.ev ? 'D' : car.gear || 'N', k = v + '|' + Math.round(r * 60) + '|' + m; if (k === this.k) return; this.k = k;
    const c = this.x; c.fillStyle = '#0b0d11'; c.fillRect(0, 0, 256, 96);
    const giro = (cx, q, rosso) => { c.lineWidth = 5; c.strokeStyle = '#39424d'; c.beginPath(); c.arc(cx, 52, 36, 2.3, 7.1); c.stroke(); if (rosso) { c.strokeStyle = '#d2382c'; c.beginPath(); c.arc(cx, 52, 36, 6.5, 7.1); c.stroke(); }
      const a = 2.3 + 4.8 * clamp(q, 0, 1); c.lineWidth = 4; c.strokeStyle = '#ff8a3c'; c.beginPath(); c.moveTo(cx, 52); c.lineTo(cx + 33 * Math.cos(a), 52 + 33 * Math.sin(a)); c.stroke(); };
    giro(48, r, true); giro(208, v / 240, false); c.fillStyle = '#e8eef4'; c.textAlign = 'center'; c.font = '700 40px system-ui, sans-serif'; c.fillText(v, 128, 58); c.font = '600 22px system-ui, sans-serif'; c.fillText(m, 128, 86); this.tx.needsUpdate = true;
  }
}
let QUADRO = null;

export class Abitacolo {
  // M: il modello guidato. tipo 'chiuso' (auto, furgoni: rivestimento e plancia) o 'nudo' (due ruote, barche, velivoli: si vede il mezzo com'è, qui solo gli specchi)
  constructor(M) {
    this.M = M; this.g0 = M.group; const G = this.G = new THREE.Group(), v = VEHICLES[M.veh], P = this.P = formOf(M.veh); G.matrixAutoUpdate = false; this.fod = []; this.t = 0; this.sp = []; this.chiuso = !!P; this.cambio = cambioDi(M.veh);
    if (!P) { if (v.two && !v.bici) this.moto(v.P); return; }
    const S = seatFit(P), W = wheelAt(P), C = cabinGeo(P, P.tone || 0), alto = P.van || P.bus || P.cargo, [a, b, c, d] = C.mobili, n0 = C.n;
    { const senza = (A) => { const o = new Float32Array((n0 - (b - a) - (d - c)) * 3); let q = 0; for (const [i, j] of [[0, a], [b, c], [d, n0]]) { o.set(A.subarray(i * 3, j * 3), q); q += (j - i) * 3; } return new THREE.BufferAttribute(o, 3); }, g = new THREE.BufferGeometry(); g.setAttribute('position', senza(C.pos)); g.setAttribute('normal', senza(C.nor)); g.setAttribute('color', senza(C.col)); this.fisso = pezzo(G, g, FINE); }
    this.fodera = fodera(P, C.tinte);
    // volante: corona, mozzo e tre razze, nel suo piano (x a sinistra, y in su); palette dietro, che girano con lui
    const Wh = new THREE.Group(), V = this.volante = new THREE.Group(), r = W.r; Wh.position.set(W.x, W.y, W.z); Wh.rotation.x = W.tilt; Wh.add(V); G.add(Wh);
    pezzo(V, new THREE.TorusGeometry(r, 0.0155, 8, 28), NERO); pezzo(V, new THREE.CylinderGeometry(0.055, 0.062, 0.04, 14).rotateX(Math.PI / 2).translate(0, 0, 0.01), GOMMA); pezzo(V, box(r * 1.9, 0.034, 0.016, 0, 0, 0.012), GOMMA); pezzo(V, box(0.036, r * 0.95, 0.016, 0, -r * 0.48, 0.012), GOMMA); pezzo(V, new THREE.CylinderGeometry(0.016, 0.016, 0.006, 14).rotateX(Math.PI / 2).translate(0, 0, -0.012), CROMO);
    if (this.cambio === 'palette') this.pal = [-1, 1].map((s) => { const q = new THREE.Group(); q.position.set(s * r * 0.5, 0.035, 0.034); V.add(q); pezzo(q, box(r * 0.3, 0.075, 0.007, s * r * 0.24, 0.03, 0), GOMMA); return q; });
    // leva: soffietto e pomello, o il selettore corto delle automatiche
    if (this.cambio !== 'auto' || !v.two) {
      const L = levaAt(P), man = this.cambio === 'leva', l = man ? L.l : 0.11, H = this.leva = new THREE.Group(); H.position.set(L.x, L.y - L.l, L.z); G.add(H); this.ll = L.l;
      if (alto) pezzo(G, box(0.2, 0.16, 0.24, L.x, L.y - L.l - 0.07, L.z), GOMMA);
      pezzo(G, new THREE.CylinderGeometry(0.03, 0.055, 0.05, 10).translate(L.x, L.y - L.l + 0.02, L.z), GOMMA); pezzo(H, new THREE.CylinderGeometry(0.008, 0.01, l, 8).translate(0, l / 2, 0), CROMO); pezzo(H, man ? new THREE.SphereGeometry(0.026, 12, 9).translate(0, l, 0) : box(0.04, 0.05, 0.07, 0, l, 0), NERO);
    }
    // quadro sopra la plancia, rivolto all'occhio, con la sua palpebra
    const zq = Math.max(W.z + 0.16, S.zf - 0.2), yq = Math.min(W.y + r * 0.62, P.hb + 0.06), Q = this.quadro = new THREE.Group(); this.rv = r; Q.position.set(W.x, yq, zq); Q.rotation.set(-0.25, Math.PI, 0, 'YXZ'); G.add(Q);
    QUADRO = QUADRO || new Quadro(); pezzo(Q, new THREE.PlaneGeometry(0.26, 0.0975), QUADRO.mat); pezzo(Q, box(0.28, 0.115, 0.03, 0, 0, -0.017), NERO); pezzo(Q, box(0.29, 0.01, 0.05, 0, 0.06, 0.005), NERO);
    // braccioli e tasche delle portiere, alette parasole
    for (const s of [1, -1]) { pezzo(G, box(0.07, 0.045, 0.46, s * (P.W - 0.075), P.hb - 0.24, S.z + 0.26), GOMMA); pezzo(G, box(0.02, 0.018, 0.11, s * (P.W - 0.055), P.hb - 0.13, S.z + 0.42), CROMO); }
    // specchi: quello in cima al parabrezza prende il mezzo dell'immagine, quelli di fuori i lati; chi non ha il primo ha il suo più grande
    const X = specchioAt(P); if (X) { const q = specchio(0.23, 0.062, 0.2, 0.8); q.position.set(X.x, X.y, X.z); G.add(q); this.sp.push(q); this.centro = q; this.gambo = pezzo(G, new THREE.CylinderGeometry(0.007, 0.007, 0.1, 6).rotateX(0.5).translate(X.x, X.y + 0.055, X.z + 0.03), NERO); }
    for (const s of [1, -1]) { const q = specchio(alto ? 0.17 : 0.155, alto ? 0.27 : 0.1, X ? (s > 0 ? 0.7 : 0) : alto ? 0.19 : 0, X ? (s > 0 ? 1 : 0.3) : alto ? 0.81 : 1); q.position.set(s * (P.W + (alto ? 0.12 : 0.1)), P.hb + (alto ? 0.26 : 0.075), Math.max(S.zf - 0.16, S.z + 0.42)); q.s = s; q.w = alto ? 0.17 : 0.155; q.h = alto ? 0.27 : 0.1; (this.lati ||= []).push(q); G.add(q); this.sp.push(q); if (s > 0) this.lato = q; }
    this.solo = X ? 'centro' : 'lato'; this.mira = this.centro || this.lato;
  }
  moto(P) {   // due ruote: uno specchio tondo per parte, su un'asta dalla manopola
    const m = manopole(P), scoot = /scooter|vintage|maxi/.test(P.k); for (const s of [1, -1]) { const q = specchio(0.115, 0.085, 0, 1, true); q.position.set(...(scoot ? [s * 0.31, 1.262, m[2] + 0.012] : [s * (m[0] + 0.07), m[1] + 0.2, m[2] + 0.05])); this.G.add(q); if (!scoot) pezzo(this.G, asta([s * (m[0] - 0.03), m[1] + 0.01, m[2] + 0.03], [s * (m[0] + 0.07), m[1] + 0.19, m[2] + 0.07]), NERO); this.sp.push(q); if (s > 0) this.mira = this.lato = q; }
    this.solo = 'lato';
  }
  // i pezzi della scocca di cui serve il rovescio: quelli in tinta, portiere e cofano compresi, non le ruote né il corpo unico che li ridisegna (js/corpo.js)
  cerca() {
    const M = this.M, ruote = new Set(M.wheels.map((w) => w.steer)), L = [], giu = (o) => { for (const c of o.children) { if (ruote.has(c) || c.userData.fx) continue; if (c.isMesh && !c.userData.lente && c.geometry.attributes.pm && c.name !== 'abitacolo') L.push(c); giu(c); } }; giu(M.group);
    if (L.length === this.fod.length && L.every((m, i) => this.fod[i].m === m && this.fod[i].o.geometry === m.geometry)) return; for (const f of this.fod) this.G.remove(f.o);
    this.fod = L.map((m) => { const o = new THREE.Mesh(m.geometry, m.geometry.groups.length ? [this.fodera] : this.fodera); o.matrixAutoUpdate = false; o.frustumCulled = false; this.G.add(o); return { m, o }; }); this.gusci();
  }
  // dove quel modello ha gli specchietti: quello che sporge dai fianchi sopra la cintura, davanti. Il vetro va sul retro del guscio
  gusci() {
    if (this.messi) return; const P = this.P, B = new THREE.Box3(), z0 = seatFit(P).z + 0.2; _im.copy(this.M.group.matrixWorld).invert();
    for (const { m } of this.fod) { const p = m.geometry.attributes.position, k = m.geometry.attributes.pm; _m.multiplyMatrices(_im, m.matrixWorld); for (let i = 0; i < p.count; i++) if (k.getX(i) < 1.5) { _v.fromBufferAttribute(p, i).applyMatrix4(_m); if (_v.x > P.W + 0.012 && _v.y > P.hb - 0.08 && _v.z > z0 && _v.y < P.hr - 0.1) B.expandByPoint(_v); } }
    if (B.isEmpty() || B.max.z - B.min.z > 0.45 || B.max.y - B.min.y > 0.6) return; this.messi = true; this.fodera.userData.u.uSp.value.set(P.W - 0.06, B.min.y - 0.03, B.min.z - 0.03, B.max.z + 0.05);
    const c = B.getCenter(_v), w = clamp((B.max.x - P.W) * 0.95, 0.12, 0.22), h = clamp((B.max.y - B.min.y) * 0.85, 0.09, 0.34); for (const q of this.lati) { q.position.set(q.s * (c.x + 0.005), c.y, B.min.z - 0.012); q.scale.set(w / q.w, h / q.h, 1); }
  }
  // lo specchio di mezzo sta appeso al parabrezza appena sopra gli occhi, dove passa il vetro a quell'altezza
  appendi(e) {
    this.alto = true;
    // il quadro si legge dentro il volante, fra la corona e il mozzo, da dove sta l'occhio di chi guida quel modello
    { const W = this.volante.parent.position, Q = this.quadro, z = Math.max(W.z + 0.045, Math.min(W.z + 0.15, seatFit(this.P).zf - 0.25)), k = (z - e.z) / (W.z - e.z); Q.position.set(W.x, e.y + (W.y + this.rv * 0.47 - e.y) * k, z); Q.rotation.x = -Math.atan2(e.y - Q.position.y, z - e.z); Q.scale.setScalar(clamp(this.rv * 1.35 * k / 0.26, 0.7, 1.3)); }
    if (!this.centro) return; const P = this.P, S = seatFit(P), yc = P.hc ?? P.hb, y = Math.min(e.y + 0.055, P.hr - 0.075), t = clamp((P.hr - y - 0.03) / (P.hr - yc), 0, 1), z = Math.max(S.F - P.dB + (P.dB - P.dA) * t - 0.06, e.z + 0.4);
    this.gambo.position.set(0.05, y - this.centro.position.y, z - this.centro.position.z); this.centro.position.set(0.05, y, z);
  }
  // un fotogramma. car: chi guida; S: chi sta al volante (js/drivers.js, HeroSeat); occhio: dov'è nel sistema del veicolo
  passo(dt, car, S, occhio) {
    const G = this.G, M = this.M; G.matrix.copy(M.group.matrixWorld);
    if (this.chiuso && !this.alto) this.appendi(occhio);
    for (const q of this.sp) this.gira(q, occhio);
    if (this.chiuso) {
      if ((this.t -= dt) <= 0) { this.t = 0.4; this.cerca(); } this.volante.rotation.z = -clamp(S.st, -1.1, 1.1); QUADRO.passo(dt, car);
      if (this.leva && this.cambio === 'leva') { const L = S.leva, a = S.c ? L : S.posto(S.m, _p2); this.leva.rotation.set((a.z ?? a[1]) / this.ll, 0, -(a.x ?? a[0]) / this.ll); }
      this.fisso.visible = !this.leggero;
      if (this.pal) { this.pal[0].rotation.y = -0.2 * S.pal.su; this.pal[1].rotation.y = 0.2 * S.pal.giu; }
      _im.copy(M.group.matrixWorld).invert(); this.fodera.userData.u.uG.value.copy(_im); for (const { m, o } of this.fod) { o.visible = m.visible || !!m.userData.unito; for (let p = m.parent; p && p !== M.group; p = p.parent) if (!p.visible) o.visible = false; if (this.leggero) o.visible = false; if (o.visible) o.matrix.multiplyMatrices(_im, m.matrixWorld); }
    }
    G.updateMatrixWorld(true);
  }
  // lo specchio guarda a metà fra l'occhio e quello che sta dietro
  gira(q, e) { _v.set(e.x - q.position.x, e.y - q.position.y, e.z - q.position.z).normalize(); if (q !== this.centro) _v.x *= 0.7; q.rotation.set(-Math.asin(clamp(_v.y, -1, 1)), Math.atan2(_v.x, _v.z), 0, 'YXZ'); }
  // quanto si guarda in giù da fermi: le mani sul volante restano nell'inquadratura anche nelle auto basse
  giu(e) { const w = this.volante.parent.position; return clamp(Math.atan2(e.y - w.y, w.z - e.z) - 0.34, 0.07, 0.3); }
  butta() { this.G.traverse((o) => { if (o.isMesh && !this.fod.some((f) => f.o === o)) { o.geometry.dispose(); if (o.material.isShaderMaterial) o.material.dispose(); } }); if (this.fodera) this.fodera.dispose(); }
}
const _im = new THREE.Matrix4(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _p2 = [0, 0];
