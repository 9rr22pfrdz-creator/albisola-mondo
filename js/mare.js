// Il mare (gt59). Un solo piano con uno shader suo: colore secondo la profondità (data/fondale.webp, tools/fondale.py),
// onde lente vere nella geometria vicino alla camera (le stesse di seaWave in js/car.js, che muovono barche e idrovolante),
// increspature da una piccola trama ripetibile fatta in codice, riflesso del cielo del momento (js/daynight.js), scintillio
// del sole e della luna, schiuma sulla riva, luci della costa di notte. Nessuna passata in più, nessuna lettura dello schermo.
// Tre versioni fissate all'avvio con una costante (Q 0 bassa, 1 media, 2 alta): mai ricompilato in gioco.
// Precisione (iPhone): tutto in coordinate relative a un'origine vicina alla camera, tempo e origine ridotti al periodo qui in CPU.
//   new Mare(scene, { q, far }) → .follow(p) camera, .update(t, p) ogni fotogramma, .light(sunDir) dopo dnUpdate, .high(x, z) quota disegnata
import * as THREE from 'three';
import { SEAW } from './car.js?v=gt101';
import { DN } from './daynight.js?v=gt101';
import { Orizzonte } from './riflessi.js?v=gt101';
import { ARIA, ARIA_GLSL, ARIA_VELO } from './aria.js?v=gt101';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const CELL = 2, SNAP = 8, NEAR0 = 80, NEAR1 = 135, FINE0 = 34, FINE1 = 60;   // celle della griglia (m), passo con cui segue la camera, dove le onde vere lasciano il posto alla sola trama
// strati di increspature: lato della piastrella (m), rotazione, velocità (m/s)
const LAY = [[6.1, 0.35, 0.62], [37, -0.42, 1.5], [870, 0.9, 2.6], [1.9, 2.2, 0.3], [3400, 0.5, 5]];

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
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapNearestFilter; t.generateMipmaps = false;
  // i livelli più piccoli si fanno qui, col contrasto un po' rialzato: di sbieco la trama resta incisa invece di impastarsi, senza filtro
  // anisotropo e con una lettura sola per volta (il passaggio da un livello all'altro non si nota perché cambia poco)
  const M = [0, 0, 0, 0]; for (let q = 0; q < D.length; q++) M[q & 3] += D[q] / (n * n);
  t.mipmaps = [{ data: D, width: n, height: n }]; let S = Float32Array.from(D);
  for (let m = n / 2, L = 1; m >= 1; m /= 2, L++) {
    const T = new Float32Array(m * m * 4), O = new Uint8Array(m * m * 4), g = Math.min(1.7, 1 + 0.2 * L);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) for (let c = 0; c < 4; c++) { const a = (j * 4 * m + i * 2) * 4 + c, b = a + m * 8, q = (j * m + i) * 4 + c; T[q] = (S[a] + S[a + 4] + S[b] + S[b + 4]) / 4; O[q] = clamp(M[c] + (T[q] - M[c]) * g, 0, 255) + 0.5; }
    t.mipmaps.push({ data: O, width: m, height: m }); S = T;
  }
  t.needsUpdate = true; t.userData.mb = M[2] / 255; return t;   // mb: altezza media, quella a cui tende la trama lontana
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
// Scala: quanti metri copre un punto dello schermo (log2) si calcola nei vertici e decide sia il livello di ogni trama sia QUALE trama
// leggere: da vicino la piccola (6 m), da lontano e dall'alto, dove quella è ormai una tinta unita, una da 870 m. Sempre due letture
// in tutto, sempre qualcosa di nitido da vedere, e nel punto di scambio valgono tutte e due la loro media: nessuna giunta (gt59, revisione).
const VERT = `
uniform sampler2D tMap, tRip; uniform vec4 uMapA, uL2, uL4, uPh; uniform vec2 uMapO, uO2, uO4; uniform vec3 uEye, uTint; uniform float uSw, uHaze;
varying highp vec4 vA; varying vec4 vW, vM, vHz, vK; varying vec3 vG;
${ARIA_GLSL}${ARIA_VELO}${AMP}
void main(){
  vec2 p = position.xz; vA = vec4(p, uMapO + vec2(dot(p, uMapA.xy), dot(p, uMapA.zw)));
  vec3 V = uEye - vec3(p.x, 0.0, p.y); float d = length(V), up = max(abs(V.y) / d, 0.001);
  float t = log2(max(d, 1.0) * PIX) - 0.62 * log2(up);   // fra il lato corto e il lato lungo di quello che copre un punto
  // quanto contano: 6 m (y), 870 m (z), 37 m (w); x: quanta aria c'è di mezzo
  vK = vec4(d / (d + 260.0), clamp(-0.67 * t - 0.4, 0.0, 1.0), clamp(0.5 * t + 0.3, 0.0, 1.0), clamp(0.55 - 0.45 * t, 0.0, 1.0));
  vec4 m = textureLod(tMap, vA.zw, max(0.0, log2(position.y * 0.25))); vM = m; float am = seaAmp(m), k0 = am * (1.0 - smoothstep(${NEAR0}.0, ${NEAR1}.0, d)), k1 = am * (1.0 - smoothstep(${FINE0}.0, ${FINE1}.0, d));
  vec4 f = vec4(${SEAW.F.map(f3).join(', ')}), A = vec4(${SEAW.A.map(f3).join(', ')}) * vec4(k0, k0, k1, k1);
  vec4 dx = vec4(${SEAW.D.map((q) => f3(q[0])).join(', ')}), dz = vec4(${SEAW.D.map((q) => f3(q[1])).join(', ')});
  vec4 ph = (dx * p.x + dz * p.y) * f + uPh, c = A * f * cos(ph); float h = dot(A, sin(ph));
  float s = m.g * 64.0 - 6.0;
  // chiazze di vento, grandi e morbide: due grandezze insieme, uguali vicino e lontano (il livello della trama non scende mai sotto quello
  // che regge anche la cella grande, altrimenti sotto la camera si vedeva un quadrato più disegnato del resto)
  float g1 = textureLod(tRip, vec2(dot(p, uL2.xy), dot(p, uL2.zw)) + uO2, max(3.5, log2(position.y * 0.3))).b, g2 = textureLod(tRip, vec2(dot(p, uL4.xy), dot(p, uL4.zw)) + uO4, max(2.0, log2(position.y * 0.1))).b;
  vG = vec3(clamp(0.5 + (g1 - MB) * 1.9 + (g2 - MB) * 2.1, 0.0, 1.0), 0.0, m.r * m.g * m.b < 0.97 && position.y > 4.5 ? 1.0 : 0.0);
  vW = vec4(h, dot(c, dx), dot(c, dz), am);
  float y = h + (0.2 + 0.13 * uSw) * m.b * (1.0 - smoothstep(3.0, 14.0, s)) * (1.0 - smoothstep(60.0, ${NEAR1}.0, d));   // risacca: l'acqua sale e scende sulla battigia (un po' più alta, così il bordo lo fa la sfumatura e non lo spigolo del terreno)
  // foschia: verso l'orizzonte il mare prende il colore del cielo (con l'alone del sole), ma da bassa quota resta la sua linea. Il mare va ben oltre
  // la terra che si disegna (40 km): in volo finisce all'orizzonte vero, dritto, non in un cerchio di nebbia. Fuori dalla mappa, dalla parte di terra, solo foschia
  // La distanza è quella lungo lo sguardo, come nella foschia della terra: la fine del mare resta parallela all'orizzonte, non un arco
  vec4 mv = viewMatrix * vec4(p.x + modelMatrix[3].x, y, p.y + modelMatrix[3].z, 1.0); float av = -mv.z;
  float g = (1.0 - ariaPassa(-V, d)) * uHaze; g +=   // (gt91) lo stesso velo della terra (js/aria.js)
    (1.0 - g) * 0.85 * smoothstep(FAR * 0.9, FAR * 5.0, av);
  g = max(g, max((1.0 - smoothstep(-0.06, 0.0, vA.w)), smoothstep(0.0, 0.06, max(-vA.z, vA.z - 0.95)) * (1.0 - smoothstep(0.5, 0.62, vA.w))));
  vHz = vec4(ariaCielo(-V / d) * mix(uTint * uTint * uTint, vec3(1.0), g), g);   // il velo d'aria sull'acqua è azzurro, solo in fondo è chiaro come il cielo
  gl_Position = projectionMatrix * mv; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.999999);
}`;
const FRAG = `
uniform sampler2D tMap, tRip; uniform highp sampler2D tAz; uniform vec4 uL0, uL1, uL2, uL3; uniform vec2 uO0, uO1, uO2, uO3; uniform vec3 uEye, uSun, uHor, uGlow, uTint; uniform mediump vec3 uTop, uDeep, uMid, uTurq, uSunC, uFoam, uLamp; uniform float uT, uSw, uNear, uSrgb;
varying highp vec4 vA; varying vec4 vW; varying mediump vec4 vM, vHz, vK; varying mediump vec3 vG;
void main(){
  // colori, pesi e letture di trama in mezza precisione (sui telefoni costano meno); posizioni, normale e luccichio restano in precisione piena
  // la mappa si rilegge solo dove le celle sono più grandi dei suoi 4 m e il fondale cambia (vG.z); altrimenti basta quella dei vertici
  mediump vec4 m = vM; if (vG.z > 0.0) m = texture2D(tMap, vA.zw);
  float dep = m.r * m.r * 20.0, s = m.g * 64.0 - 6.0, E = m.b;
  vec2 p = vA.xy; vec3 V = uEye - vec3(p.x, vW.x, p.y); float d = length(V); vec3 v = V / d; mediump float gust = vG.x, far = vK.x, w0 = vK.y, w1 = vK.w;
  const mediump vec4 ME = vec4(0.5, 0.5, MB, 0.5);
  bool vic = w0 > 0.0; vec4 La = vic ? uL0 : uL2;   // si sceglie la coordinata, non la lettura: nessun salto nel livello della trama
  mediump vec4 ra = (texture2D(tRip, vec2(dot(p, La.xy), dot(p, La.zw)) + (vic ? uO0 : uO2)) - ME) * (vic ? w0 : vK.z), r1 = ME;
#if Q > 0
  vec2 u1 = vec2(dot(p, uL1.xy), dot(p, uL1.zw)) + uO1; if (w1 > 0.0) r1 += (texture2D(tRip, u1) - ME) * w1;
#endif
  mediump vec4 r0 = ME; if (vic) r0 += ra; else { gust = clamp(gust + ra.b * 0.55, 0.0, 1.0); }
  float amp = (0.35 + 0.65 * E) * (0.6 - 0.35 * far + (0.8 + 0.6 * far) * gust);   // dove passa il vento l'acqua si increspa, altrove resta liscia
#if Q > 0
  vec2 sl = ra.xy * (vic ? 0.42 : 0.2) + (r1.xy - 0.5) * (0.46 - 0.3 * far);
#else
  vec2 sl = ra.xy * (vic ? 0.62 : 0.24);
#endif
#if Q > 1
  if (d < 32.0) sl += (texture2D(tRip, vec2(dot(p, uL3.xy), dot(p, uL3.zw)) + uO3).xy - 0.5) * (0.34 - 0.0106 * d);
#endif
  sl = sl * amp + vW.yz;
  vec3 n = vec3(-sl.x, 1.0, -sl.y) * inversesqrt(1.0 + dot(sl, sl));
  // riflesso del cielo: di sbieco è quasi uno specchio, ma le onde lontane si coprono a vicenda e mostrano il cielo più alto
  float nv = dot(n, v), ns = dot(n, uSun), vs = dot(v, uSun); nv = max(nv, 0.05);   // faccette girate dall'altra parte: non si vedono, si raddrizzano
  float q = 1.0 - nv, q2 = q * q, F = 0.02 + (0.98 - 0.36 * far) * q2 * q2 * q;
  float ry = min(max(2.0 * nv * n.y - v.y, 0.0) + 0.07 * far, 1.0), rs = max(2.0 * nv * ns - vs, 0.0);
  mediump vec3 sky = mix(uHor, uTop, sqrt(ry)) * uTint + uGlow * (rs * rs * rs * (1.0 - ry) * (1.0 - ry));
  // acqua: turchese sul fondo basso, verde azzurra, poi blu (in porto è più scura e verde); quanto si vede il fondo dipende dalla strada che fa la luce
  float t1 = exp(-0.2 * dep - 0.75 * (1.0 - E)), t2 = t1 * t1; t2 *= t2;
  float hh = vW.x * 1.6 + (r1.b - MB) * 0.42 * amp * (1.0 - 0.6 * far);
  mediump vec3 body = (uDeep + uMid * t1 + uTurq * t2) * (0.85 + 0.32 * gust + hh) * (1.0 + far * (0.45 + (gust - 0.5) * 0.68));
  // sole (o luna): le faccette girate nel verso giusto; più larga lontano, dove le increspature non si distinguono più
  float ih = inversesqrt(2.0 + 2.0 * vs), c2 = max((nv + ns) * ih, 0.0); c2 *= c2; float m2 = 0.006 + 0.022 * far, fh = 1.0 - max((1.0 + vs) * ih, 0.0), fh2 = fh * fh, gl = 0.0;
  if (c2 > 0.8) { gl = exp((c2 - 1.0) / (c2 * m2)) / m2 * (0.02 + 0.98 * fh2 * fh2 * fh);
#if Q > 0
  float sp = r0.b * (0.5 + r1.b); gl *= mix(smoothstep(0.26, 0.7, sp) * 2.6, 0.35 + 1.5 * sp, clamp(far * 2.0 + 0.6 - uSun.y, 0.0, 1.0));   // da vicino e col sole alto punti di luce staccati, da lontano o col sole (la luna) basso una striscia
#endif
  gl = min(gl, 14.0 - 12.3 * far); }
  vec3 spec = mix(uSunC.ggg * vec3(0.55, 1.0, 1.25), uSunC, min(gl * gl * 0.07, 1.0)) * gl, c;   // dove il luccichio è diffuso (dall'alto) schiarisce l'acqua d'argento, non la ingrigisce
  float a = 1.0;
  if (m.g < 0.995 || dep < 14.0) {
    // il fondo si vede solo fin dove ci sono i riquadri veri (uNear): oltre, quello del terreno lontano ha un altro colore e si vedeva la giunta
    float see = exp(-dep * 0.85 / (0.3 + max(v.y, 0.0))) * (1.0 - smoothstep(uNear * 0.5, uNear, d)); a = 1.0 - (1.0 - F) * see;
    c = (sky * F + body * ((1.0 - F) * (1.0 - see))) / max(a, 0.001) + spec; a = min(1.0, a + spec.r);
#if Q > 1
    // increspature di luce sul fondo basso
    float ca = r0.a * r1.b * see * smoothstep(0.15, 0.6, dep) * max(0.0, 1.0 - d * 0.012) * 0.5; c = mix(c, uFoam, ca * 0.6); a = min(1.0, a + ca * 0.45);
#endif
    // schiuma: onde che si frangono verso riva (sulla costa a intervalli, mai una riga unica) e orlo della risacca
    if (s < 24.0) {
#if Q > 0
    float lf = gust * 1.3 + r1.b * 0.9 - 0.06, lace = r0.a * 0.8 + r1.a * 0.2;
#else
    float lf = gust * 1.5 + r0.b * 0.5, lace = r0.a;
#endif
    float sw = s + 1.3 * uSw + (lf - 1.0) * 1.5, ph = fract(s * 0.085 + uT + lf * 0.6), tail = 1.0 - ph, lon = 1.0 - w0;   // lon: da lontano il fronte dell'onda si allarga e cala, se no attorno ai moli resta un anello a denti
    float cov = E * smoothstep(0.0, 0.05 + 0.4 * lon, ph) * tail * tail * tail * (1.0 - smoothstep(5.0, 22.0, s)) * smoothstep(0.5, 1.3, lf) * (0.8 - 0.35 * lon)
      + (0.15 + 0.85 * E) * (1.0 - smoothstep(0.0, 2.3, sw)) * smoothstep(-3.0, -0.6, sw) * 0.78;
    float fo = mix(cov, smoothstep(1.0 - cov, 1.3 - cov * 0.62, lace), w0) * min(1.0, 0.45 + cov);   // lontano il merletto non si distingue: resta la sua media
    a *= smoothstep(-1.0, 1.8, s);   // sulla sabbia l'acqua finisce sfumando, non lungo i triangoli del terreno
    c = mix(c, uFoam, fo); a = max(a, fo); }
  } else c = sky * F + body * (1.0 - F) + spec;
#if Q > 0
  if (vic) { float cr = E * smoothstep(0.7, 0.95, r1.b * (0.6 + 0.5 * gust) + 0.12 * r0.b) * smoothstep(20.0, 58.0, s) * 0.7 * max(0.0, 1.0 - 2.8 * far); c = mix(c, uFoam, cr * smoothstep(0.42, 0.72, r0.a) * w0); }   // creste bianche al largo
#endif
  // di notte le luci della costa tremolano sull'acqua (sotto i piedi no: lì sarebbero chiazze marroni)
#if Q > 0
  if (uLamp.r > 0.0) {   // (gt91) ogni lampione della riva fa la sua striscia (js/riflessi.js)
    vec3 R = 2.0 * nv * n - v; float a1 = abs(R.x) + abs(R.z) + 1e-4, pa = R.x / a1;
    highp vec4 Lz = texture2D(tAz, vec2((R.z >= 0.0 ? 1.0 - pa : 3.0 + pa) * 0.25, 0.25));   // forza, forza * bianco, distanza, quota della lampada
    float ds = Lz.b - length(V.xz), e = R.y / max(length(R.xz), 0.05) - Lz.a / max(ds, 3.0), lo = max(0.0, 1.0 - 7.7 * e * e); lo *= lo * smoothstep(-2.0, 6.0, ds);
    mediump vec3 lu = (vec3(1.0, 0.6, 0.26) * Lz.r + vec3(-0.2, 0.3, 0.74) * Lz.g) * (uLamp.r * 1.9 * lo * F * (0.2 + 1.9 * smoothstep(0.25, 0.6, r0.b * (0.5 + r1.b))));
    c += lu + uLamp * (0.35 * m.a * smoothstep(0.1, 0.5, r0.b * r1.b) * (0.03 + F) * min(4.6, far * 13.0)); a = min(1.0, a + lu.r);
  }
#else
  if (uLamp.r > 0.0) c += uLamp * (m.a * smoothstep(0.1, 0.5, r0.b * r1.b) * (0.03 + F) * min(4.6, far * 13.0));
#endif
  { mediump float mx = max(c.r, max(c.g, c.b)); if (mx > 0.6) c *= (1.0 - 0.16 / (mx - 0.2)) / mx; }   // (gt91) i luccichi forti tengono la tinta, come nel cielo (js/aria.js, ariaSpalla)
  c = mix(c, vHz.rgb, vHz.a);
  // allo schermo in sRGB con due radici al posto delle tre potenze (scarto sotto 1/255, all'orizzonte combacia col cielo); nelle viste dalle finestre resta lineare
  if (uSrgb > 0.0) { c = min(c, vec3(1.0)); vec3 c1 = sqrt(c); c = max(c1 * 1.04021 + sqrt(c1) * 0.14242 - c * 0.13736 - 0.04826, vec3(0.0)) + (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) - 0.5) / 255.0; }
  gl_FragColor = vec4(c, mix(a, 1.0, vHz.a));
}`;

export class Mare {
  constructor(scene, o) {
    this.O = { x: 0, z: 0 }; this.eye = { x: 0, y: 2, z: 0 }; this.t = 0; this.map = null; this.q = { low: 0, mid: 1, high: 2 }[o.q] ?? 1;
    const deep = new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1, THREE.RGBAFormat); deep.needsUpdate = true;   // finché la mappa non arriva (o se manca): mare aperto
    const v2 = () => ({ value: new THREE.Vector2() }), v3 = () => ({ value: new THREE.Vector3() }), v4 = () => ({ value: new THREE.Vector4() }), co = () => ({ value: new THREE.Color() });
    this.rip = rippleTex();
    this.oriz = this.q ? new Orizzonte(512) : null;
    const U = this.u = { tAz: { value: this.oriz && this.oriz.tex }, tMap: { value: deep }, tRip: { value: this.rip }, uMapA: v4(), uMapO: v2(), uPh: v4(), uEye: v3(), uSun: v3(), uT: { value: 0 }, uSw: { value: 0 }, uHaze: { value: 0.8 }, uAria: { value: ARIA }, uSrgb: { value: 1 },
      uHor: co(), uTop: co(), uGlow: co(), uDeep: co(), uMid: co(), uTurq: co(), uSunC: co(), uFoam: co(), uLamp: co(), uTint: co(), fogColor: co(), fogNear: { value: 250 }, fogFar: { value: 3000 }, uNear: { value: 300 } };
    U.uMapA.value.set(0, 0, 0, 0); U.uMapO.value.set(0.5, 0.7);   // senza mappa si legge sempre un punto di mare aperto (il vettore di serie finiva in 1 e mezzo mare era foschia)
    if (!this.q) LAY[0][0] = 9.3;   // con una trama sola la piastrella è più grande: la ripetizione si nota meno
    LAY.forEach(([L, a], i) => { U['uO' + i] = v2(); U['uL' + i] = v4(); U['uL' + i].value.set(Math.cos(a) / L, Math.sin(a) / L, -Math.sin(a) / L, Math.cos(a) / L); });
    this.mat = new THREE.ShaderMaterial({ defines: { Q: this.q, FAR: (o.far * 0.94).toFixed(1), PIX: ['0.0021', '0.0015', '0.001'][this.q], MB: f3(this.rip.userData.mb) }, uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, fog: true, toneMapped: false });
    this.mesh = new THREE.Mesh(seaGrid(40000, this.q > 1 ? 32 : 24), this.mat); this.mesh.frustumCulled = false;
    this.mesh.onBeforeRender = (R) => { U.uSrgb.value = R.getRenderTarget() ? 0 : 1; }; this.mesh.renderOrder = -1; scene.add(this.mesh);   // la prima delle cose trasparenti: vetri, fumo e scie si disegnano sopra
  }
  async load(q = '', prove = 3) {
    try {
      const [J, im] = await Promise.all([fetch('data/fondale.json' + q).then((r) => r.json()), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data/fondale.webp' + q; })]);
      const { w, h } = J, cv = document.createElement('canvas'); cv.width = w; cv.height = h * 4; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const D = new Uint8Array(w * h * 4); for (let b = 0; b < 4; b++) { const S = g.getImageData(0, h * b, w, h).data; for (let i = 0, n = w * h * 4; i < n; i += 4) D[i + b] = S[i]; }
      cv.width = cv.height = 0;
      const t = new THREE.DataTexture(D, w, h, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapNearestFilter; t.generateMipmaps = true; t.needsUpdate = true;
      this.map = { ...J, D }; this.u.tMap.value = t; const kx = 1 / (J.s * w), kz = 1 / (J.s * h); this.u.uMapA.value.set(J.u[0] * kx, J.u[1] * kx, -J.u[1] * kz, J.u[0] * kz);
      SEAW.calm = (x, z) => this.calm(x, z); this.follow(this.eye);
    } catch (e) { if (prove > 1) return new Promise((ok) => setTimeout(ok, 4000)).then(() => this.load(q, prove - 1)); console.warn('mare: mappa del fondale non caricata', e); }   // rete che salta un attimo: si riprova
  }
  dentro(x, z) { const M = this.map; if (!M) return false; const dx = (x - M.o[0]) / M.s, dz = (z - M.o[1]) / M.s, a = dx * M.u[0] + dz * M.u[1], b = -dx * M.u[1] + dz * M.u[0]; return a >= 0 && a < M.w - 1 && b >= 0 && b < M.h - 1; }
  costa(x, z) {   // metri dalla riva, positivi in acqua (fra -6 e 58)
    const M = this.map; if (!M || !this.dentro(x, z)) return -6; const dx = (x - M.o[0]) / M.s, dz = (z - M.o[1]) / M.s, a = dx * M.u[0] + dz * M.u[1], b = -dx * M.u[1] + dz * M.u[0], i = a | 0, j = b | 0, fa = a - i, fb = b - j, k = (j * M.w + i) * 4 + 1, k2 = k + M.w * 4, D = M.D;
    return ((D[k] * (1 - fa) + D[k + 4] * fa) * (1 - fb) + (D[k2] * (1 - fa) + D[k2 + 4] * fa) * fb) / 255 * 64 - 6;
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
    U.uNear.value = [310, 390, 500][this.q] * (1 - 0.98 * ss(30, 110, p.y));   // salendo i riquadri veri si stringono (js/quota.js): dall'alto il fondo lo fa solo il colore
    if (this.oriz && DN.lamps > 0.01) this.oriz.passo(p.x, p.z, 0, 1500);
    U.uHaze.value = 0.78 + 0.12 * ss(8, 90, p.y);   // dal basso l'orizzonte ha la sua riga, dall'alto sfuma nel cielo
  }
  update(t, p) { this.t = t; this.u.uT.value = (t * 0.085) % 1; this.u.uSw.value = Math.sin(t * 0.62 % TAU) * 0.75 + Math.sin(t * 0.41 % TAU) * 0.25; if (this.uFl) this.uFl.value.set((t * 0.09) % 1, (t * 0.05) % 1); this.follow(p); }
  // torrenti, laghetti e piscine (materiali Lambert di js/world.js): stesse increspature e stesso riflesso del cielo, con un campionamento solo.
  // Va chiamata prima del primo disegno. L: lato della piastrella (m), k: quanto riflettono, foce: sfuma scendendo a livello del mare (niente gradino alla foce)
  wet(mat, L = 3.3, k = 0.42, foce = 0) {
    const U = this.u, f = this.uFl || (this.uFl = { value: new THREE.Vector2() }); mat.userData.wet = 1;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tRip = U.tRip; sh.uniforms.uHor = U.uHor; sh.uniforms.uTop = U.uTop; sh.uniforms.uFl = f; sh.uniforms.uTint = U.uTint; sh.uniforms.tAz = U.tAz; sh.uniforms.uLamp = U.uLamp;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying highp vec2 vWq; varying vec4 vWv; uniform vec2 uFl;').replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 wq = modelMatrix * vec4(transformed, 1.0); vWq = wq.xz / ${L.toFixed(2)} + uFl; vWv = vec4(cameraPosition - wq.xyz, ${foce ? 'smoothstep(-0.1, 0.5, wq.y)' : '1.0'}); }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying highp vec2 vWq; varying vec4 vWv; uniform sampler2D tRip; uniform vec3 uHor, uTop, uTint, uLamp; uniform highp sampler2D tAz;')
        .replace('#include <opaque_fragment>', `{ vec4 rp = texture2D(tRip, vWq); vec3 wn = normalize(vec3((0.5 - rp.x) * 0.5, 1.0, (0.5 - rp.y) * 0.5)), wv = normalize(vWv.xyz); float q = 1.0 - clamp(dot(wn, wv), 0.05, 1.0), F = 0.03 + ${k.toFixed(2)} * q * q * q * q, up = reflect(-wv, wn).y, lon = smoothstep(60.0, 380.0, length(vWv.xyz)); F *= 1.0 - 0.75 * lon;   // da lontano (in volo) prende il colore del torrente dipinto sul terreno lontano: niente gradino dove finiscono i riquadri veri
          outgoingLight = mix(outgoingLight * (0.82 + 0.45 * rp.z), mix(uHor, uTop, sqrt(clamp(up, 0.0, 1.0))) * uTint, F); ${this.q ? `if (uLamp.r > 0.0) { vec3 R = reflect(-wv, wn); float a1 = abs(R.x) + abs(R.z) + 1e-4, pa = R.x / a1; highp vec4 Lz = texture2D(tAz, vec2((R.z >= 0.0 ? 1.0 - pa : 3.0 + pa) * 0.25, 0.75));
          float ds = Lz.b - length(vWv.xz), h = max(Lz.a - cameraPosition.y + vWv.y, 0.5), e = R.y / max(length(R.xz), 0.05) - h / max(ds, 3.0), lo = max(0.0, 1.0 - 7.7 * e * e);
          outgoingLight += (vec3(1.0, 0.6, 0.26) * Lz.r + vec3(-0.2, 0.3, 0.74) * Lz.g) * (uLamp.r * 1.6 * lo * lo * F * smoothstep(-1.0, 3.0, ds) * (0.4 + 1.2 * rp.z)); }` : ''}
          outgoingLight *= mix(vec3(1.0), vec3(0.55, 0.94, 0.9), lon); diffuseColor.a = mix(diffuseColor.a, 1.0, lon * 0.85) * vWv.w; }\n#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'acqua2' + L + '|' + k + '|' + foce;
  }
  // colori dal cielo del momento (js/daynight.js)
  light(sun) {
    const U = this.u, L = DN.level, k = 0.035 + 0.965 * DN.day + 0.3 * (1 - DN.day) * (1 - DN.night), sunset = clamp(1 - DN.day - DN.night, 0, 1);
    U.uSun.value.copy(sun); U.uHor.value.copy(DN.hor); U.uTop.value.copy(DN.top);
    U.uGlow.value.copy(DN.fascia).multiplyScalar(0.78);   // (gt91) la fascia del sole basso, la stessa del cielo (js/daynight.js)
    U.uDeep.value.setRGB(0.013, 0.09, 0.185).multiplyScalar(k); U.uMid.value.setRGB(0.004, 0.115, 0.14).multiplyScalar(k); U.uTurq.value.setRGB(0.06, 0.3, 0.28).multiplyScalar(k);
    U.uSunC.value.copy(DN.light).multiplyScalar(0.16 * Math.min(1, DN.lightI / 2.2 + 0.5 * sunset) + 0.085 * DN.moonGlow);
    U.uTint.value.setRGB(1 - 0.2 * DN.day, 1 - 0.05 * DN.day, 1);   // di giorno il riflesso prende un filo dell'azzurro dell'acqua: senza, da lontano il mare tira al viola
    U.uFoam.value.copy(DN.hemiSky).lerp(DN.light, 0.25).multiplyScalar(0.1 + 0.8 * L); U.uLamp.value.setRGB(1, 0.56, 0.22).multiplyScalar(0.9 * DN.lamps);
  }
}
