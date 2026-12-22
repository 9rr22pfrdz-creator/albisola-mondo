// Il mare (gt59). Un solo piano con uno shader suo: colore secondo la profondità (data/fondale.webp, tools/fondale.py),
// onde lente vere nella geometria vicino alla camera (le stesse di seaWave in js/car.js, che muovono barche e idrovolante),
// increspature da una piccola trama ripetibile fatta in codice, riflesso del cielo del momento (js/daynight.js), scintillio
// del sole e della luna, schiuma sulla riva, luci della costa di notte. Nessuna passata in più, nessuna lettura dello schermo.
// Tre versioni fissate all'avvio con una costante (Q 0 bassa, 1 media, 2 alta): mai ricompilato in gioco.
// Precisione (iPhone): tutto in coordinate relative a un'origine vicina alla camera, tempo e origine ridotti al periodo qui in CPU.
//   new Mare(scene, { q, far }) → .follow(p) camera, .update(t, p) ogni fotogramma, .light(sunDir) dopo dnUpdate, .high(x, z) quota disegnata
import * as THREE from 'three';
import { SEAW } from './car.js?v=gt58';
import { DN } from './daynight.js?v=gt58';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const CELL = 2, SNAP = 8, NEAR0 = 80, NEAR1 = 135, FINE0 = 34, FINE1 = 60;   // celle della griglia (m), passo con cui segue la camera, dove le onde vere lasciano il posto alla sola trama
// strati di increspature: lato della piastrella (m), rotazione, velocità (m/s)
const LAY = [[6.1, 0.35, 0.62], [27.7, -0.42, 1.35], [430, 1.1, 1.9], [1.9, 2.2, 0.3], [3400, 0.5, 5]];

// ---- trama delle increspature: 256 × 256, si ripete; RG pendenza, B altezza, A merletto di schiuma.
// Somma di onde con numeri interi di cicli per lato (quindi si ripete senza giunta), per lo più nel verso del vento, poi creste appuntite.
function rippleTex() {
  const n = 256, H = new Float32Array(n * n), sinT = new Float32Array(n); for (let i = 0; i < n; i++) sinT[i] = Math.sin(i / n * TAU);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let w = 0; w < 72; w++) {
    const k = 4 + 28 * (w / 72) ** 1.6, a = (rnd() + rnd() - 1) * 1.5, kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k); if (!kx && !kz) continue;
    const A = Math.hypot(kx, kz) ** -1.3 * (0.7 + 0.6 * rnd()), ph = Math.floor(rnd() * n);
    for (let j = 0, q = 0; j < n; j++) for (let i = 0, p = kz * j + ph; i < n; i++, q++, p += kx) H[q] += A * sinT[p & 255];
  }
  let v = 0; for (let q = 0; q < n * n; q++) v += H[q] * H[q]; v = 1 / Math.sqrt(v / (n * n));
  let lo = 9, hi = -9; for (let q = 0; q < n * n; q++) { const h = H[q] = Math.exp(H[q] * v * 0.34); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  const SX = new Float32Array(n * n), SZ = new Float32Array(n * n); let s2 = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i, x = H[j * n + ((i + 1) & 255)] - H[j * n + ((i + 255) & 255)], z = H[((j + 1) & 255) * n + i] - H[((j + 255) & 255) * n + i]; SX[q] = x; SZ[q] = z; s2 += x * x + z * z;
  }
  const kS = 127 / (3.4 * Math.sqrt(s2 / (n * n)));   // pendenza quadratica media = 1 / 3,4 del fondo scala
  // schiuma: bolle di grandezze diverse che si aprono in un velo bianco (distanza dal bordo della bolla più vicina), tre grane, coi bordi
  // mossi dalle increspature: con poca schiuma restano fili, con tanta un velo coi buchi
  const bubbles = (m) => { const P = []; for (let k = 0; k < m * m; k++) P.push(rnd(), rnd(), 0.25 + 0.75 * rnd() ** 1.5);
    return (x, y) => { const X = x * m, Y = y * m, ix = Math.floor(X), iy = Math.floor(Y); let a = 9;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const c = (((iy + dj + 2 * m) % m) * m + (ix + di + 2 * m) % m) * 3; a = Math.min(a, Math.hypot(ix + di + P[c] - X, iy + dj + P[c + 1] - Y) / P[c + 2]); }
      return ss(0.12, 1.15, a); }; };
  const B1 = bubbles(9), B2 = bubbles(23), B3 = bubbles(53), D = new Uint8Array(n * n * 4);
  for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) {
    const q2 = ((j + 90) & 255) * n + ((i + 37) & 255), x = i / n + (H[q] - 1) * 0.05, y = j / n + (H[q2] - 1) * 0.05;
    const f = clamp((0.5 * B1(x, y) + 0.3 * B2(x + (H[q2] - 1) * 0.02, y) + 0.2 * B3(x, y)) * 0.8 + 0.2 * (H[(j * 3 & 255) * n + (i * 3 & 255)] - 0.4), 0, 1);
    D[q * 4] = clamp(127.5 + SX[q] * kS, 0, 255); D[q * 4 + 1] = clamp(127.5 + SZ[q] * kS, 0, 255); D[q * 4 + 2] = 255 * (H[q] - lo) / (hi - lo); D[q * 4 + 3] = 255 * f;
  }
  // il canale della schiuma si pareggia: il valore f è il posto in classifica, così "copertura 0,3" vuol dire davvero il 30% bianco
  { const c = new Uint32Array(257); for (let q = 3; q < D.length; q += 4) c[D[q] + 1]++; for (let k = 1; k < 257; k++) c[k] += c[k - 1]; for (let q = 3; q < D.length; q += 4) D[q] = 255 * c[D[q]] / (n * n); }
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true; return t;
}

// ---- griglia: fitta sotto la camera e sempre più larga verso l'orizzonte, ad anelli con la cella che raddoppia; dove due anelli
// si toccano la cella grande prende anche il vertice di mezzo di quella piccola (niente fessure)
function seaGrid(R, N) {
  let cell = 0; const V = new Map(), P = [], I = [], at = (x, z) => { const k = x + ',' + z; let i = V.get(k); if (i === undefined) { V.set(k, i = P.length / 3); P.push(x, 0, z); } if (P[i * 3 + 1] < cell) P[i * 3 + 1] = cell; return i; };
  for (let L = 0, c = CELL; ; L++, c *= 2) {
    const h = N / 2 * c, q = h / 2; cell = c;   // la y di ogni vertice porta la grandezza della cella (serve a filtrare le chiazze di vento)
    for (let z = -h; z < h; z += c) for (let x = -h; x < h; x += c) {
      if (L && x >= -q && x < q && z >= -q && z < q) continue;
      const ring = [at(x, z)], m = c / 2, inX = x >= -q && x < q, inZ = z >= -q && z < q;   // giro del bordo in senso antiorario visto da sopra
      if (L && inZ && x + c === -q) ring.push(at(x, z + c), at(x + c, z + c), at(x + c, z + m), at(x + c, z));
      else if (L && inZ && x === q) ring.push(at(x, z + m), at(x, z + c), at(x + c, z + c), at(x + c, z));
      else if (L && inX && z + c === -q) ring.push(at(x, z + c), at(x + m, z + c), at(x + c, z + c), at(x + c, z));
      else if (L && inX && z === q) ring.push(at(x, z + c), at(x + c, z + c), at(x + c, z), at(x + m, z));
      else ring.push(at(x, z + c), at(x + c, z + c), at(x + c, z));
      if (ring.length === 5) { const k = L && inZ && x + c === -q ? 3 : L && inZ && x === q ? 1 : L && inX && z + c === -q ? 2 : 4; for (let a = 1; a < 4; a++) I.push(ring[k], ring[(k + a) % 5], ring[(k + a + 1) % 5]); }   // a ventaglio dal vertice di mezzo
      else I.push(ring[0], ring[1], ring[3], ring[3], ring[1], ring[2]);
    }
    if (h > R) break;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}

const f3 = (v) => v.toFixed(5), W = SEAW.F.length;
// ampiezza delle onde in un punto: piena al largo, smorzata sulla riva, quasi niente in porto e dietro i moli (uguale in calm() qui sotto)
const AMP = 'float seaAmp(vec4 m){ return (0.05 + 0.95 * m.b) * min(1.0, 0.1 + max(m.g * 64.0 - 6.0, 0.0) * 0.022); }';
const VERT = `
uniform sampler2D tMap, tRip; uniform vec4 uMapA, uL2, uL4, uPh; uniform vec2 uMapO, uO2, uO4; uniform vec3 uEye; uniform float uSw;
varying highp vec4 vA; varying vec4 vW; varying vec3 vG;
${AMP}
void main(){
  vec2 p = position.xz; vA = vec4(p, uMapO + vec2(dot(p, uMapA.xy), dot(p, uMapA.zw)));
  vec4 m = texture2D(tMap, vA.zw); float am = seaAmp(m), d = distance(p, uEye.xz), k0 = am * (1.0 - smoothstep(${NEAR0}.0, ${NEAR1}.0, d)), k1 = am * (1.0 - smoothstep(${FINE0}.0, ${FINE1}.0, d));
  vec4 f = vec4(${SEAW.F.map(f3).join(', ')}), A = vec4(${SEAW.A.map(f3).join(', ')}) * vec4(k0, k0, k1, k1);
  vec4 dx = vec4(${SEAW.D.map((q) => f3(q[0])).join(', ')}), dz = vec4(${SEAW.D.map((q) => f3(q[1])).join(', ')});
  vec4 ph = (dx * p.x + dz * p.y) * f + uPh, c = A * f * cos(ph); float h = dot(A, sin(ph));
  float s = m.g * 64.0 - 6.0;
  // chiazze di vento: grandi e morbide, bastano ai vertici (il livello della trama segue la cella: niente brulichio)
  vec3 g = textureLod(tRip, vec2(dot(p, uL2.xy), dot(p, uL2.zw)) + uO2, log2(position.y * 1.2)).rgb; 
  // da lontano e dall'alto quelle si confondono: restano le grandi, a strisce lunghe centinaia di metri (altrimenti in volo il mare era una tinta unita)
  float gb = textureLod(tRip, vec2(dot(p, uL4.xy), dot(p, uL4.zw)) + uO4, max(0.0, log2(position.y * 0.1))).b; g.z += (sqrt(gb) - 0.4) * 0.62 * smoothstep(120.0, 900.0, d);
  vG = vec3(g.xy - 0.5, clamp((g.z - 0.36) * 2.6 + 0.5, 0.0, 1.0));
  vW = vec4(h, dot(c, dx), dot(c, dz), am);
  float y = h + (0.2 + 0.13 * uSw) * m.b * (1.0 - smoothstep(3.0, 14.0, s)) * (1.0 - smoothstep(60.0, ${NEAR1}.0, d));   // risacca: l'acqua sale e scende sulla battigia (un po' più alta, così il bordo lo fa la sfumatura e non lo spigolo del terreno)
  gl_Position = projectionMatrix * viewMatrix * vec4(p.x + modelMatrix[3].x, y, p.y + modelMatrix[3].z, 1.0);
}`;
const FRAG = `
uniform sampler2D tMap, tRip; uniform vec4 uL0, uL1, uL3; uniform vec2 uO0, uO1, uO3; uniform vec3 uEye, uSun, uHor, uTop, uGlow, uDeep, uMid, uTurq, uSunC, uFoam, uLamp, uTint; uniform float uT, uSw, uHaze, fogNear, fogFar;
varying highp vec4 vA; varying vec4 vW; varying vec3 vG;
void main(){
  vec4 m = texture2D(tMap, vA.zw); float dep = m.r * m.r * 20.0, s = m.g * 64.0 - 6.0, E = m.b;
  vec2 p = vA.xy; vec3 V = uEye - vec3(p.x, vW.x, p.y); float d = length(V); vec3 v = V / d;
  float far = d / (d + 260.0);
  vec4 r0 = texture2D(tRip, vec2(dot(p, uL0.xy), dot(p, uL0.zw)) + uO0);
  float gust = vG.z, amp = (0.35 + 0.65 * E) * (0.6 + 0.8 * gust);   // dove passa il vento l'acqua si increspa, altrove resta liscia
#if Q > 0
  vec4 r1 = texture2D(tRip, vec2(dot(p, uL1.xy), dot(p, uL1.zw)) + uO1);
  vec2 sl = (r0.xy - 0.5) * (0.42 - 0.34 * far) + (r1.xy - 0.5) * (0.46 - 0.38 * far) + vG.xy * (0.5 * far);
#else
  vec4 r1 = r0; vec2 sl = (r0.xy - 0.5) * (0.62 - 0.32 * far) + vG.xy * (0.4 * far);
#endif
#if Q > 1
  sl += (texture2D(tRip, vec2(dot(p, uL3.xy), dot(p, uL3.zw)) + uO3).xy - 0.5) * 0.34 * max(0.0, 1.0 - d * 0.03);
#endif
  sl = sl * amp + vW.yz;
  vec3 n = normalize(vec3(-sl.x, 1.0, -sl.y));
  // riflesso del cielo: di sbieco è quasi uno specchio, ma le onde lontane si coprono a vicenda e mostrano il cielo più alto
  float nv = dot(n, v); if (nv < 0.05) { n += v * (0.05 - nv); nv = 0.05; }   // faccette girate dall'altra parte: non si vedono, si raddrizzano
  float q = 1.0 - nv, q2 = q * q, F = 0.02 + (0.98 - 0.36 * far) * q2 * q2 * q;
  vec3 R = reflect(-v, n); float ry = max(R.y, 0.0) + 0.07 * far; float rs = max(dot(R, uSun), 0.0);
  vec3 sky = mix(uHor, uTop, sqrt(min(ry, 1.0))) * uTint + uGlow * (rs * rs * rs * (1.0 - ry) * (1.0 - ry));
  // acqua: turchese sul fondo basso, verde azzurra, poi blu (in porto è più scura e verde); quanto si vede il fondo dipende dalla strada che fa la luce
  float t1 = exp(-0.2 * dep - 0.75 * (1.0 - E)), t2 = t1 * t1; t2 *= t2;
  float hh = vW.x * 1.6 + (r1.b - 0.4) * 0.5 * amp * (1.0 - far);
  vec3 body = (uDeep + uMid * t1 + uTurq * t2) * (0.85 + 0.32 * gust + hh) * (1.0 + far * (0.55 + (gust - 0.5) * 1.3));
  // il fondo si vede solo fin dove ci sono i riquadri veri (NEAR): oltre, quello del terreno lontano ha un altro colore e si vedeva la giunta
  float see = exp(-dep * 0.85 / (0.3 + max(v.y, 0.0))) * smoothstep(NEAR, NEAR * 0.5, d), a = 1.0 - (1.0 - F) * see;
  vec3 c = (sky * F + body * ((1.0 - F) * (1.0 - see))) / max(a, 0.001);
  // sole (o luna): le faccette girate nel verso giusto; più larga lontano, dove le increspature non si distinguono più
  vec3 h = normalize(v + uSun); float c2 = max(dot(n, h), 0.0); c2 *= c2; float m2 = 0.006 + 0.022 * far, fh = 1.0 - max(dot(v, h), 0.0);
  float gl = exp((c2 - 1.0) / (max(c2, 0.05) * m2)) / m2 * (0.02 + 0.98 * fh * fh * fh * fh * fh);
#if Q > 0
  float sp = r0.b * (0.5 + r1.b); gl *= mix(smoothstep(0.26, 0.7, sp) * 2.6, 0.35 + 1.5 * sp, clamp(far * 2.0 + 0.6 - uSun.y, 0.0, 1.0));   // da vicino e col sole alto punti di luce staccati, da lontano o col sole (la luna) basso una striscia
#endif
  vec3 spec = uSunC * min(gl, 14.0);
  c += spec; a = min(1.0, a + spec.r);
#if Q > 1
  // increspature di luce sul fondo basso
  float ca = r0.a * r1.b * see * smoothstep(0.15, 0.6, dep) * max(0.0, 1.0 - d * 0.012) * 0.5; c = mix(c, uFoam, ca * 0.6); a = min(1.0, a + ca * 0.45);
#endif
  // schiuma: onde che si frangono verso riva (sulla costa a intervalli, mai una riga unica), orlo della risacca, creste bianche al largo
#if Q > 0
  float lf = gust * 1.5 + r1.b * 0.5, lace = r0.a * 0.8 + r1.a * 0.2, lb = smoothstep(0.1, 0.5, r0.b * r1.b);
#else
  float lf = gust * 1.5 + r0.b * 0.5, lace = r0.a, lb = r0.b * r0.b * 0.7;   // con una trama sola i punti di luce verrebbero a scacchiera: resta un tremolio
#endif
  float sw = s + 1.3 * uSw + (lf - 1.0) * 1.5, ph = fract(s * 0.085 + uT + lf * 0.6), tail = 1.0 - ph;
  float cov = E * smoothstep(0.0, 0.05, ph) * tail * tail * tail * smoothstep(22.0, 5.0, s) * smoothstep(0.5, 1.3, lf) * 0.8
    + (0.15 + 0.85 * E) * smoothstep(2.3, 0.0, sw) * smoothstep(-3.0, -0.6, sw) * 0.78;
#if Q > 0
  cov += E * smoothstep(0.7, 0.95, r1.b * (0.6 + 0.5 * gust) + 0.12 * r0.b) * smoothstep(20.0, 58.0, s) * 0.7 * (1.0 - 0.6 * far);
#endif
  float fo = mix(smoothstep(1.0 - cov, 1.3 - cov * 0.62, lace), cov, smoothstep(50.0, 260.0, d)) * min(1.0, 0.45 + cov);   // lontano il merletto non si distingue: resta la sua media
  a *= smoothstep(-1.0, 1.8, s);   // sulla sabbia l'acqua finisce sfumando, non lungo i triangoli del terreno
  c = mix(c, uFoam, fo); a = max(a, fo);
  // di notte le luci della costa tremolano sull'acqua
  c += uLamp * (m.a * lb * (0.03 + F) * min(4.6, far * 13.0));   // sotto i piedi no: lì sarebbero chiazze marroni
  // foschia (piena prima di dove la camera smette di disegnare, anche quando in volo la nebbia si apre; oltre il bordo ovest della mappa il mare ci si perde):
  // verso l'orizzonte il mare prende il colore del cielo (con l'alone del sole), ma da bassa quota resta la sua linea
  float g = clamp((d - fogNear) / (min(fogFar * 1.4, FAR) - fogNear), 0.0, 1.0); g *= g * (3.0 - 2.0 * g) * uHaze; g = max(g, smoothstep(0.0, -0.09, vA.z)); float vs = max(-dot(v, uSun), 0.0);
  c = mix(c, uHor * mix(uTint * uTint * uTint, vec3(1.0), g) + uGlow * (vs * vs * vs), g);   // il velo d'aria sull'acqua è azzurro, solo in fondo è chiaro come il cielo
  a = mix(a, 1.0, g);
  gl_FragColor = vec4(c, a);
#include <colorspace_fragment>
}`;

export class Mare {
  constructor(scene, o) {
    this.O = { x: 0, z: 0 }; this.eye = { x: 0, y: 2, z: 0 }; this.t = 0; this.map = null; this.q = { low: 0, mid: 1, high: 2 }[o.q] ?? 1;
    const deep = new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1, THREE.RGBAFormat); deep.needsUpdate = true;   // finché la mappa non arriva (o se manca): mare aperto
    const v2 = () => ({ value: new THREE.Vector2() }), v3 = () => ({ value: new THREE.Vector3() }), v4 = () => ({ value: new THREE.Vector4() }), co = () => ({ value: new THREE.Color() });
    this.rip = rippleTex(); if (this.q > 1) this.rip.anisotropy = 4;
    const U = this.u = { tMap: { value: deep }, tRip: { value: this.rip }, uMapA: v4(), uMapO: v2(), uPh: v4(), uEye: v3(), uSun: v3(), uT: { value: 0 }, uSw: { value: 0 }, uHaze: { value: 0.8 },
      uHor: co(), uTop: co(), uGlow: co(), uDeep: co(), uMid: co(), uTurq: co(), uSunC: co(), uFoam: co(), uLamp: co(), uTint: co(), fogColor: co(), fogNear: { value: 250 }, fogFar: { value: 3000 } };
    if (!this.q) LAY[0][0] = 9.3;   // con una trama sola la piastrella è più grande: la ripetizione si nota meno
    LAY.forEach(([L, a], i) => { U['uO' + i] = v2(); U['uL' + i] = v4(); U['uL' + i].value.set(Math.cos(a) / L, Math.sin(a) / L, -Math.sin(a) / L, Math.cos(a) / L); });
    this.mat = new THREE.ShaderMaterial({ defines: { Q: this.q, NEAR: ['310.0', '390.0', '500.0'][this.q], FAR: (o.far * 0.94).toFixed(1) }, uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, fog: true, toneMapped: false });
    this.mesh = new THREE.Mesh(seaGrid(o.far * 1.05, this.q ? 32 : 24), this.mat); this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1; scene.add(this.mesh);   // la prima delle cose trasparenti: vetri, fumo e scie si disegnano sopra
  }
  async load(q = '') {
    try {
      const [J, im] = await Promise.all([fetch('data/fondale.json' + q).then((r) => r.json()), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data/fondale.webp' + q; })]);
      const { w, h } = J, cv = document.createElement('canvas'); cv.width = w; cv.height = h * 4; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const D = new Uint8Array(w * h * 4); for (let b = 0; b < 4; b++) { const S = g.getImageData(0, h * b, w, h).data; for (let i = 0, n = w * h * 4; i < n; i += 4) D[i + b] = S[i]; }
      cv.width = cv.height = 0;
      const t = new THREE.DataTexture(D, w, h, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapNearestFilter; t.generateMipmaps = true; t.needsUpdate = true;
      this.map = { ...J, D }; this.u.tMap.value = t; const kx = 1 / (J.s * w), kz = 1 / (J.s * h); this.u.uMapA.value.set(J.u[0] * kx, J.u[1] * kx, -J.u[1] * kz, J.u[0] * kz);
      SEAW.calm = (x, z) => this.calm(x, z); this.follow(this.eye);
    } catch (e) { console.warn('mare: mappa del fondale non caricata', e); }
  }
  // ampiezza delle onde (0..1) dalla mappa, come nel vertex (bilineare)
  calm(x, z) {
    const M = this.map; if (!M) return 1; const dx = (x - M.o[0]) / M.s, dz = (z - M.o[1]) / M.s, w = M.w, h = M.h, D = M.D;
    const a = clamp(dx * M.u[0] + dz * M.u[1], 0, w - 1.001), b = clamp(-dx * M.u[1] + dz * M.u[0], 0, h - 1.001), i = a | 0, j = b | 0, fa = a - i, fb = b - j, k = (j * w + i) * 4, k2 = k + w * 4;
    const at = (c) => ((D[k + c] * (1 - fa) + D[k + 4 + c] * fa) * (1 - fb) + (D[k2 + c] * (1 - fa) + D[k2 + 4 + c] * fa) * fb) / 255;
    return (0.05 + 0.95 * at(2)) * Math.min(1, 0.1 + Math.max(at(1) * 64 - 6, 0) * 0.022);
  }
  // quota dell'acqua come è disegnata (lontano dalla camera le onde vere svaniscono): per ciò che ci sta sopra, le scie
  high(x, z) {
    const d = Math.hypot(x - this.eye.x, z - this.eye.z); if (d > NEAR1) return 0;
    const k0 = 1 - ss(NEAR0, NEAR1, d), k1 = 1 - ss(FINE0, FINE1, d), c = SEAW.calm ? SEAW.calm(x, z) : 1; let h = 0;
    for (let i = 0; i < W; i++) h += SEAW.A[i] * (i < 2 ? k0 : k1) * Math.sin((x * SEAW.D[i][0] + z * SEAW.D[i][1]) * SEAW.F[i] + this.t * SEAW.W[i]);
    return h * c;
  }
  // il mare segue la camera p (anche quelle della vista dalle finestre)
  follow(p) {
    const U = this.u, O = this.O; this.eye = { x: p.x, y: p.y, z: p.z }; O.x = Math.round(p.x / SNAP) * SNAP; O.z = Math.round(p.z / SNAP) * SNAP;
    this.mesh.position.set(O.x, 0, O.z); this.mesh.updateMatrixWorld(); U.uEye.value.set(p.x - O.x, p.y, p.z - O.z);
    const ph = SEAW.F.map((f, i) => ((O.x * SEAW.D[i][0] + O.z * SEAW.D[i][1]) * f + this.t * SEAW.W[i]) % TAU); U.uPh.value.fromArray(ph);
    LAY.forEach(([L, a, sp], i) => { const c = Math.cos(a) / L, s = Math.sin(a) / L; U['uO' + i].value.set((O.x * c + O.z * s + this.t * sp / L) % 1, (-O.x * s + O.z * c + this.t * sp * 0.23 / L) % 1); });
    if (this.map) { const M = this.map, dx = (O.x - M.o[0]) / M.s, dz = (O.z - M.o[1]) / M.s; U.uMapO.value.set((dx * M.u[0] + dz * M.u[1] + 0.5) / M.w, (-dx * M.u[1] + dz * M.u[0] + 0.5) / M.h); }
    U.uHaze.value = 0.78 + 0.22 * ss(8, 90, p.y);   // dal basso l'orizzonte ha la sua riga, dall'alto sfuma nel cielo
  }
  update(t, p) { this.t = t; this.u.uT.value = (t * 0.085) % 1; this.u.uSw.value = Math.sin(t * 0.62 % TAU) * 0.75 + Math.sin(t * 0.41 % TAU) * 0.25; if (this.uFl) this.uFl.value.set((t * 0.09) % 1, (t * 0.05) % 1); this.follow(p); }
  // torrenti, laghetti e piscine (materiali Lambert di js/world.js): stesse increspature e stesso riflesso del cielo, con un campionamento solo.
  // Va chiamata prima del primo disegno. L: lato della piastrella (m), k: quanto riflettono, foce: sfuma scendendo a livello del mare (niente gradino alla foce)
  wet(mat, L = 3.3, k = 0.42, foce = 0) {
    const U = this.u, f = this.uFl || (this.uFl = { value: new THREE.Vector2() }); mat.userData.wet = 1;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tRip = U.tRip; sh.uniforms.uHor = U.uHor; sh.uniforms.uTop = U.uTop; sh.uniforms.uFl = f; sh.uniforms.uTint = U.uTint;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying highp vec2 vWq; varying vec4 vWv; uniform vec2 uFl;').replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 wq = modelMatrix * vec4(transformed, 1.0); vWq = wq.xz / ${L.toFixed(2)} + uFl; vWv = vec4(cameraPosition - wq.xyz, ${foce ? 'smoothstep(-0.1, 0.5, wq.y)' : '1.0'}); }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying highp vec2 vWq; varying vec4 vWv; uniform sampler2D tRip; uniform vec3 uHor, uTop, uTint;')
        .replace('#include <opaque_fragment>', `{ vec4 rp = texture2D(tRip, vWq); vec3 wn = normalize(vec3((0.5 - rp.x) * 0.5, 1.0, (0.5 - rp.y) * 0.5)), wv = normalize(vWv.xyz); float q = 1.0 - clamp(dot(wn, wv), 0.05, 1.0), F = 0.03 + ${k.toFixed(2)} * q * q * q * q, up = reflect(-wv, wn).y;
          outgoingLight = mix(outgoingLight * (0.82 + 0.45 * rp.z), mix(uHor, uTop, sqrt(clamp(up, 0.0, 1.0))) * uTint, F); diffuseColor.a *= vWv.w; }\n#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'acqua' + L + '|' + k + '|' + foce;
  }
  // colori dal cielo del momento (js/daynight.js)
  light(sun) {
    const U = this.u, L = DN.level, k = 0.06 + 0.94 * DN.day + 0.3 * (1 - DN.day) * (1 - DN.night), sunset = clamp(1 - DN.day - DN.night, 0, 1);
    U.uSun.value.copy(sun); U.uHor.value.copy(DN.hor); U.uTop.value.copy(DN.top);
    U.uGlow.value.setRGB(1, 0.42, 0.12).multiplyScalar(0.45 * DN.sunGlow * (1 - ss(0, 0.4, DN.sunDir.y)));
    U.uDeep.value.setRGB(0.013, 0.09, 0.185).multiplyScalar(k); U.uMid.value.setRGB(0.004, 0.115, 0.14).multiplyScalar(k); U.uTurq.value.setRGB(0.05, 0.33, 0.31).multiplyScalar(k);
    U.uSunC.value.copy(DN.light).multiplyScalar(0.16 * Math.min(1, DN.lightI / 2.2 + 0.5 * sunset) + 0.03 * DN.moonGlow);
    U.uTint.value.setRGB(1 - 0.2 * DN.day, 1 - 0.05 * DN.day, 1);   // di giorno il riflesso prende un filo dell'azzurro dell'acqua: senza, da lontano il mare tira al viola
    U.uFoam.value.copy(DN.hemiSky).lerp(DN.light, 0.4).multiplyScalar(0.1 + 0.8 * L); U.uLamp.value.setRGB(1, 0.7, 0.4).multiplyScalar(0.9 * DN.lamps);
  }
}
