// Luce dei lampioni precalcolata (gt91). Una trama sola attorno alla camera, 8 x 8 riquadri da 128 punti (1,56 m l'uno), che si ripete: ogni riquadro ha il
// suo posto fisso (i mod 8, j mod 8) e lo si scrive una volta quando arriva, quindi muoversi non costa niente. Per ogni punto della città:
//   T  rosso: quanta luce (già divisa per la risposta del suolo), verde e blu: da che parte viene (x e z, lunghi 1 se è una lampada sola e bassa,
//      corti se arriva da tutte le parti), alfa: quota media delle lampade
//   C  rosso: tinta (0 ambra, 1 bianca), verde: luce che esce dalle vetrine
// I palazzi fanno ombra. I lampioni non stanno più nella lista delle luci vive (js/daynight.js): lì restano fari, neon, sirene, piani coperti e impalcati alti.
// Dove il riquadro vero non c'è ancora si usa l'elenco dei lampioni lontani (data/lontano.bin), senza ombre.
import * as THREE from 'three';
export const NB = 8, LATO = 128, TT = 200, FINE = 700;
const P = TT / LATO, DIR = 96, ORLO = 42, EPS = 2e-4, NP = LATO * LATO;
export const AMBRA = [1.0, 0.6, 0.26], BIANCA = [0.86, 0.92, 0.88], VETRINA = [1.0, 0.8, 0.55];
export const LUCE = { M: new Float32Array(4), k: 1.35, T: null, C: null, posti: [], fatti: 0, ms: 0 };   // M: angolo del mondo x e z, 1 / lato della trama, forza (0 = spenta)

const A = new Float32Array(NP), DX = new Float32Array(NP), DZ = new Float32Array(NP), H = new Float32Array(NP), W = new Float32Array(NP), TI = new Float32Array(NP), VE = new Float32Array(NP), PF = new Float32Array(DIR + 1);
const CO = Float32Array.from({ length: DIR }, (_, i) => Math.cos((i + 0.5) / DIR * 2 * Math.PI)), SI = Float32Array.from({ length: DIR }, (_, i) => Math.sin((i + 0.5) / DIR * 2 * Math.PI));
const lim = (v, a, b) => (v < a ? a : v > b ? b : v);

export function palazzo(b) {
  const r = b.r; let s = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let q = 0; q < r.length; q += 2) { const j = (q + 2) % r.length; s += r[q] * r[j + 1] - r[j] * r[q + 1]; x0 = Math.min(x0, r[q]); x1 = Math.max(x1, r[q]); z0 = Math.min(z0, r[q + 1]); z1 = Math.max(z1, r[q + 1]); }
  return { r, s: s > 0 ? 1 : -1, y1: b.y1, x0, x1, z0, z1 };
}
// fin dove arriva la luce in ognuna delle DIR direzioni: il primo muro girato verso la lampada (una lampada finita dentro un palazzo per un errore dei dati lo ignora)
function muri(x, y, z, R, B) {
  PF.fill(1e9); const K = DIR / (2 * Math.PI); let n = 0;
  for (const b of B) {
    if (b.y1 < y + 0.5 || b.x0 > x + R || b.x1 < x - R || b.z0 > z + R || b.z1 < z - R) continue; const r = b.r, m = r.length;
    for (let q = 0; q < m; q += 2) {
      const j = q + 2 < m ? q + 2 : 0, ax = r[q] - x, az = r[q + 1] - z, bx = r[j] - x, bz = r[j + 1] - z, c = (ax * bz - az * bx) * b.s; if (c >= -1e-3) continue;
      let a0 = Math.atan2(az, ax) * K, a1 = Math.atan2(bz, bx) * K; if (b.s > 0) { const s = a0; a0 = a1; a1 = s; } if (a1 < a0) a1 += DIR; n++;
      const ex = bx - ax, ez = bz - az, k = ax * ez - az * ex;
      for (let i = Math.ceil(a0 - 0.5); i <= a1 - 0.5; i++) { const g = ((i % DIR) + DIR) % DIR, d = k / (CO[g] * ez - SI[g] * ex); if (d > 0 && d < PF[g]) PF[g] = d; }
    }
  }
  PF[DIR] = PF[0]; return n;
}
const velo = (w) => (w <= 0 ? 1 : w >= 1 ? 0 : 1 - w * w * (3 - 2 * w));
// La luce di un lampione stradale non è una pozza tonda: l'ottica la stende lungo la via, dove arriva quasi fino al palo dopo, un po' in avanti sulla carreggiata
// e poco dietro (gt91, chiesto guardando le vie vere). g = [x, z, verso]: da che parte guarda il braccio; verso 1 palo a lato, 2 appesa in mezzo (uguale dai due lati)
const FORMA = { lungo: 2.0, largo: 1.35, dietro: 0.85, piazza: 1.65, forza: 0.36 };
// un riquadro. lampade: [x, y, z, altezza sulla strada, tinta, g]; vetrine: [xa, za, xb, zb, normale x, normale z, piede]. Si ferma ogni tanto (yield)
export function* cuoci(ox, oz, lampade, palazzi, vetrine, out, tin) {
  for (const a of [A, DX, DZ, H, W, TI, VE]) a.fill(0); let n = 0;
  for (const [x, y, z, h, t, g] of lampade) {
    if (!(h > 0)) continue; const R = Math.min(ORLO, (g ? 6.4 : 5.2) * h), R2 = R * R, I = FORMA.forza * h, h2 = h * h, gx = g ? g[0] : 0, gz = g ? g[1] : 1, av = g && g[2] === 1 ? 0.3 * h : 0, kl = 1 / (FORMA[g ? 'lungo' : 'piazza'] * h) ** 2, ka = 1 / (FORMA[g ? 'largo' : 'piazza'] * h) ** 2, kd = g && g[2] === 1 ? 1 / (FORMA.dietro * h) ** 2 : ka;
    const i0 = Math.max(0, Math.ceil((x - R - ox) / P - 0.5)), i1 = Math.min(LATO - 1, Math.floor((x + R - ox) / P - 0.5)), j0 = Math.max(0, Math.ceil((z - R - oz) / P - 0.5)), j1 = Math.min(LATO - 1, Math.floor((z + R - oz) / P - 0.5));
    if (i0 > i1 || j0 > j1) continue; const chiuso = muri(x, y, z, R, palazzi) > 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = x - (ox + (i + 0.5) * P), dz = z - (oz + (j + 0.5) * P), d2 = dx * dx + dz * dz; if (d2 >= R2) continue;
      const l0 = dx * gz - dz * gx, b0 = -(dx * gx + dz * gz) - av, u = 1 + l0 * l0 * kl + b0 * b0 * (b0 < 0 ? kd : ka), f = 1 - d2 / R2; let a = I * f * f / (u * Math.sqrt(u)); const e = EPS * f * f;   // la pozza di un lampione vero (coseno per inverso del quadrato, un po' allargata), spenta piano al bordo
      if (chiuso) { const d = Math.sqrt(d2) - 1.6, g = (Math.atan2(-dz, -dx) / (2 * Math.PI) * DIR + DIR - 0.5) % DIR, k = g | 0, q = g - k; a *= velo((d - PF[k]) / 2) * (1 - q) + velo((d - PF[k + 1]) / 2) * q; }   // 1,6 m dentro il muro è ancora luce: la faccia del muro sta sul punto giusto
      const o = j * LATO + i, w = a + e, l = w / Math.sqrt(d2 + h2); A[o] += a; W[o] += w; DX[o] += dx * l; DZ[o] += dz * l; H[o] += y * w; TI[o] += t * w;
    }
    if (++n % 6 === 0) yield;
  }
  for (const [xa, za, xb, zb, nx, nz, y] of vetrine) {
    const L = Math.hypot(xb - xa, zb - za) || 1, ux = (xb - xa) / L, uz = (zb - za) / L, R = 6;
    const i0 = Math.max(0, Math.floor((Math.min(xa, xb) - R - ox) / P)), i1 = Math.min(LATO - 1, Math.ceil((Math.max(xa, xb) + R - ox) / P)), j0 = Math.max(0, Math.floor((Math.min(za, zb) - R - oz) / P)), j1 = Math.min(LATO - 1, Math.ceil((Math.max(za, zb) + R - oz) / P));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = ox + (i + 0.5) * P - xa, dz = oz + (j + 0.5) * P - za, s = dx * ux + dz * uz, p = dx * nx + dz * nz, q = s - lim(s, 0, L); if (p < -1.7) continue;
      const d2 = (q * q * 1.6 + Math.max(0, p) ** 2) / (R * R); if (d2 >= 1) continue; const o = j * LATO + i, v = (1 - d2) ** 2; VE[o] = Math.max(VE[o], v); W[o] += EPS * v; H[o] += (y + 6) * EPS * v;
    }
  }
  yield;
  for (let o = 0, q = 0; o < NP; o++, q += 4) {
    const w = W[o]; if (!w) { out[q] = out[q + 1] = out[q + 2] = out[q + 3] = 0; if (tin) tin[o * 2] = tin[o * 2 + 1] = 0; continue; }
    const dx = DX[o] / w, dz = DZ[o] / w, e = A[o] / (0.6 + Math.sqrt(Math.max(0, 1 - dx * dx - dz * dz))); out[q] = e / (1 + e * 0.12); out[q + 1] = dx; out[q + 2] = dz; out[q + 3] = H[o] / w;   // tante lampade vicine non bruciano
    if (tin) { tin[o * 2] = TI[o] / w * 255 + 0.5; tin[o * 2 + 1] = VE[o] * 255 + 0.5; }
  }
  // attorno alle macchie la quota si prende dal punto accanto: sfumando fra due punti non si passa per quota zero
  for (const [s, r] of [[1, 1], [-1, 1], [LATO, 0], [-LATO, 0]]) for (let k = 1; k < NP; k++) { const o = s > 0 ? k : NP - 1 - k, p = o - s; if (p < 0 || p >= NP || out[o * 4 + 3] || !out[p * 4 + 3] || r && (o / LATO | 0) !== (p / LATO | 0)) continue; out[o * 4 + 3] = out[p * 4 + 3]; }
}

// ---- in gioco
let R3 = null, Q = null, VER = 0;   // VER: un numero nuovo a ogni cambiamento, mai lo stesso due volte (un riquadro ricostruito non deve sembrare quello di prima)
const out = new Float32Array(NP * 4), tin = new Uint8Array(NP * 2), LIV = 5;   // LIV: livelli ridotti, 128…8 punti per riquadro: da lontano e di sbieco le pozze non tremano
const SCALE = Array.from({ length: LIV }, (_, l) => { const n = LATO >> l; return { n, f: l ? new Float32Array(n * n * 4) : out, m: new Uint16Array(n * n * 4), c: l ? new Uint8Array(n * n * 2) : tin }; });
for (const s of SCALE) { s.T = new THREE.DataTexture(s.m, s.n, s.n, THREE.RGBAFormat, THREE.HalfFloatType); s.C = new THREE.DataTexture(s.c, s.n, s.n, THREE.RGFormat, THREE.UnsignedByteType); }
const riduci = (a, b, n, k) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let e = 0; e < k; e++) { const o = (j * 2 * n * 2 + i * 2) * k + e, r = n * 2 * k; b[(j * n + i) * k + e] = (a[o] + a[o + k] + a[o + r] + a[o + r + k]) / 4; } };
const tela = (f, t) => { const n = NB * LATO, x = new THREE.DataTexture(null, n, n, f, t); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.mipmaps = SCALE.map((_, l) => ({ data: null, width: n >> l, height: n >> l })); x.source.dataReady = false; x.needsUpdate = true; return x; };   // si riserva vuota (nera): la riempie passo()

// prima di lampSetup e di ogni materiale. tinta: false con la qualità bassa (una lettura sola, tutto ambra)
export function luceSetup(tinta) {
  LUCE.M[2] = 1 / (NB * TT); LUCE.T = tela(THREE.RGBAFormat, THREE.HalfFloatType); LUCE.C = tinta ? tela(THREE.RGFormat, THREE.UnsignedByteType) : null; LUCE.uV = new Float32Array(1);
  for (let q = 0; q < NB * NB; q++) LUCE.posti.push({ i: 1e9, j: 0, v: -1 });
  for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon']) { const S = THREE.ShaderLib[k]; S.uniforms.uLuceM = { value: LUCE.M }; S.uniforms.uLuceT = { value: [LUCE.T] }; if (tinta) { S.uniforms.uLuceC = { value: [LUCE.C] }; S.uniforms.uLuceV = { value: LUCE.uV }; } }
  const v3 = (a) => `vec3( ${a.map((v) => v.toFixed(3)).join(', ')} )`, C = THREE.ShaderChunk;
  C.lights_pars_begin += `
uniform vec4 uLuceM;
uniform highp sampler2D uLuceT[ 1 ];
${tinta ? 'uniform mediump sampler2D uLuceC[ 1 ];\nuniform float uLuceV[ 1 ];' : ''}
`;
  C.lights_fragment_end += `
#ifndef SENZA_LUCI   // (gt92) js/versioni.js
vec3 luP = vec3( 0.0 ); mat3 luV = mat3( viewMatrix );
if ( uLuceM.w > 0.0 || uLampP[ 0 ].w > 0.0 || uFaroP[ 0 ].w > 0.0 || uMonF[ 0 ] > 0.0 ) luP = geometryPosition * luV + cameraPosition;   // il punto nel mondo: serve anche alle luci vive (js/daynight.js)
if ( uLuceM.w > 0.0 ) {
	float luD = dot( geometryPosition, geometryPosition ); vec2 luG = max( vec2( 1.0 ), fwidth( luP.xz ) * ${(1 / P).toFixed(3)} );   // quanti punti della trama copre un punto dello schermo (qui il ramo è uguale per tutti: la derivata vale)
	if ( luD < ${(FINE * FINE).toFixed(1)} ) {
		vec3 luN = geometryNormal * luV;
		vec2 luU = ( luP.xz + luN.xz * 0.9 - uLuceM.xy ) * uLuceM.z;
		float luL = 0.5 * log2( luG.x * luG.y ); vec4 lu4 = textureLod( uLuceT[ 0 ], luU, luL );${tinta ? ' vec2 luC = textureLod( uLuceC[ 0 ], luU, luL ).rg;' : ''}
		if ( lu4.x${tinta ? ' + luC.y' : ''} > 0.002 ) {   // al buio si finisce qui
		float luY = lu4.w - luP.y;   // quanto la lampada sta più su
		float luS = clamp( luY * 0.2 + 1.0, 0.0, 1.0 ); luS = 0.05 + 0.95 * luS * luS;   // sopra la lampada si va nel buio in 5 m
		float luA = clamp( 3.75 - luY * 0.25, 0.0, 1.0 );   // sotto un impalcato, o in galleria sotto una collina, non arriva
		float luE = lu4.x * luS * luA * max( 0.0, 0.6 + dot( luN, vec3( lu4.y, sqrt( max( 0.0, 1.0 - dot( lu4.yz, lu4.yz ) ) ) * clamp( luY * 0.33, - 1.0, 1.0 ), lu4.z ) ) );
		${tinta ? `vec3 luR = mix( ${v3(AMBRA)}, ${v3(BIANCA)}, luC.x ) * luE + ${v3(VETRINA)} * ( luC.y * uLuceV[ 0 ] * luA * clamp( luY * 0.4 - 0.8, 0.0, 1.0 ) * ( 0.75 + 0.25 * luN.y ) );`
    : `vec3 luR = ${v3(AMBRA)} * luE;`}
		reflectedLight.directDiffuse += luR * ( uLuceM.w * clamp( ( ${(FINE * FINE).toFixed(1)} - luD ) * 7.7e-6, 0.0, 1.0 ) ) * BRDF_Lambert( material.diffuseColor );
		}
	}
}
#endif
`;
}
// accesa (0…1) quando si disegna la città, 0 per le stanze, le miniature e le mappe
export function luceCitta(k, vetrine = 0) { LUCE.M[3] = k * LUCE.k; if (LUCE.uV) LUCE.uV[0] = vetrine * 0.9; }

// i lampioni lontani (sezione lam di data/lontano.bin: x, y, z, altezza se > 1), riquadro per riquadro
const LON = new Map();
export function luceLontana(L, x0, z0, quota) {
  const G = new Map();
  for (let q = 0; q < L.length; q += 4) { const x = L[q], y = L[q + 1], z = L[q + 2], k = Math.floor((x - x0) / TT) + '_' + Math.floor((z - z0) / TT), h = L[q + 3] > 1 ? L[q + 3] : lim(y - quota(x, z), 3.6, 9); if (!LON.has(k)) { LON.set(k, []); G.set(k, []); } const l = [x, y, z, h, tintaDi(x, z), null]; LON.get(k).push(l); G.get(k).push(l); }
  // di queste non si sa da che parte guarda il braccio: la via va verso il lampione più vicino della fila
  for (const T of G.values()) for (const a of T) { let m = 48, v = null; for (const b of T) { if (b === a) continue; const d = Math.hypot(b[0] - a[0], b[2] - a[2]); if (d > 7 && d < m) { m = d; v = b; } } if (v) a[5] = [-(v[2] - a[2]) / m, (v[0] - a[0]) / m, 2]; }
}
// qualche via ha le lampade bianche nuove: a zone di 120 m, sempre le stesse
export function tintaDi(x, z) { const a = Math.floor(x / 120), b = Math.floor(z / 120), s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) < 0.05 ? 1 : 0; }

// un riquadro è pronto (js/world.js): si rifà lui e i vicini a cui arrivano le sue lampade
export function lucePronto(W, t) {
  t.vl = ++VER; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const v = W.tiles.get((t.i + a) + '_' + (t.j + b)); if (!v || !v.ready) continue; if ((t.fisse || []).some((l) => tocca(v, l))) v.vl = ++VER; }
}
const tocca = (t, l) => l[0] > t.ox - ORLO && l[0] < t.ox + TT + ORLO && l[2] > t.oz - ORLO && l[2] < t.oz + TT + ORLO;
// una lampada abbattuta: via dalla trama
export function luceSpenta(W, l) { l[3] = 0; const i = Math.floor((l[0] - W.x0) / TT), j = Math.floor((l[2] - W.z0) / TT); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const v = W.tiles.get((i + a) + '_' + (j + b)); if (v && v.ready && tocca(v, l)) v.vl = ++VER; } }
export function luceRifai() { Q = null; for (const s of LUCE.posti) { s.i = 1e9; s.v = -1; } if (LUCE.T) LUCE.T.needsUpdate = true; if (LUCE.C) LUCE.C.needsUpdate = true; }   // contesto grafico perso

function* lavoro(W, s, i, j, v) {
  const L = [], B = [], V = [], ox = W.x0 + i * TT, oz = W.z0 + j * TT, qui = { ox, oz };
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
    const k = (i + a) + '_' + (j + b), t = W.tiles.get(k), pr = t && t.ready; for (const l of (pr ? t.fisse : LON.get(k)) || []) if (tocca(qui, l)) L.push(l);
    if (!pr || !v) continue; if (!t._ombre) t._ombre = t.b.filter((q) => q.r.length > 5 && q.k !== 'serra' && !q.pz).map(palazzo);
    for (const p of t._ombre) if (p.x1 > ox - 2 * ORLO && p.x0 < ox + TT + 2 * ORLO && p.z1 > oz - 2 * ORLO && p.z0 < oz + TT + 2 * ORLO) B.push(p); if (LUCE.C) for (const w of t.luceV || []) V.push(w);
  }
  yield* cuoci(ox, oz, L, B, V, out, LUCE.C ? tin : null); yield;
  for (let l = 1; l < LIV; l++) { riduci(SCALE[l - 1].f, SCALE[l].f, SCALE[l].n, 4); if (LUCE.C) riduci(SCALE[l - 1].c, SCALE[l].c, SCALE[l].n, 2); }
  for (const { f, m } of SCALE) { for (let q = 0; q < m.length; q++) m[q] = THREE.DataUtils.toHalfFloat(f[q]); yield; }
  SCALE.forEach((c, l) => { const p = { x: (i & 7) * c.n, y: (j & 7) * c.n, z: 0 }; R3.copyTextureToTexture(c.T, LUCE.T, null, p, l); if (LUCE.C) R3.copyTextureToTexture(c.C, LUCE.C, null, p, l); });   // tutti insieme: mai un livello vecchio e uno nuovo nello stesso posto
  s.i = i; s.j = j; s.v = v; LUCE.fatti++;
}
// ogni fotogramma, prima di disegnare; ms: tempo che può spendere. Prima il riquadro più vicino fra quelli da rifare
export function lucePasso(W, renderer, x, z, ms) {
  if (!LUCE.T) return; if (!R3) { R3 = renderer; LUCE.M[0] = W.x0; LUCE.M[1] = W.z0; } const t0 = performance.now();
  do {
    if (!Q) {
      const i0 = Math.floor((x - W.x0) / TT - 3.5), j0 = Math.floor((z - W.z0) / TT - 3.5); let m = 1e9, g = null;
      for (let j = j0; j < j0 + NB; j++) for (let i = i0; i < i0 + NB; i++) {
        const s = LUCE.posti[(j & 7) * NB + (i & 7)], t = W.tiles.get(i + '_' + j), v = t && t.ready ? t.vl || 0 : 0; if (s.i === i && s.j === j && s.v === v) continue;
        const d = Math.hypot(W.x0 + (i + 0.5) * TT - x, W.z0 + (j + 0.5) * TT - z); if (d < m) { m = d; g = [s, i, j, v]; }
      }
      if (!g) break; Q = lavoro(W, ...g);
    }
    if (Q.next().done) Q = null;
  } while (performance.now() - t0 < ms);
  LUCE.ms = performance.now() - t0;
}
