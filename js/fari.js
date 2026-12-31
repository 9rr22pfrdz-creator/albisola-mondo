// Fari dei veicoli: fasci calcolati nel materiale, senza luci di three.js. Anabbagliante: largo, basso, fin verso 46 m a sinistra e 76 a destra (il gradino
// dei fari veri: non abbaglia chi viene incontro), sfumato ai lati. Abbagliante (gt95): dritto e lungo, ma sale solo un paio di metri sopra la strada: bordi,
// guardrail e segnali, non le facciate. Dove i lampioni fanno già luce i fari pesano meno, come per l'occhio abituato alla luce. Il primo della lista è quello
// di chi gioca. I muri fermano il fascio (gt97): ogni faro ha 24 direzioni,
// e per ognuna la distanza del primo muro (raccogli e ombra, qui sotto). Prima erano tre misure sole e i muri di sostegno non contavano: la luce passava dietro gli angoli
import * as THREE from 'three';
export const FASCI = { n: 0, k: 1, P: null, D: null, C: null, S: null, Q: null };
const RAG = 24, SM = 0.8, IND = 1.5;   // direzioni per fascio; quanto si allarga (lato / avanti); da quanto dietro al faro si misura
const PIA = 24, PF = Array.from({ length: 8 }, (_, u) => 40 * u / (8 - u));   // (gt98) il piano più basso che il faro vede: tre linee (destra, centro, sinistra), otto distanze l'una, più fitte da vicino
// fari dal basso su chiese e torri (data/monumenti.json, tools/monumenti.py): i più in vista. A: centro x e z, verso; B: mezzi lati, piede, forza 0…1 (negativa: luce bianca)
export const MONUMENTI = { n: 0, L: [], A: null, B: null, F: new Float32Array(1), x: 1e9, z: 0 };

// prima di luceSetup (js/luce.js), che calcola il punto nel mondo (luP) anche per loro
export function fariSetup(n, nm) {
  const Q = MONUMENTI; Q.n = nm; Q.A = new Float32Array(nm * 4); Q.B = new Float32Array(nm * 4);
  const F = FASCI; F.n = n; F.P = new Float32Array(n * 4); F.D = new Float32Array(n * 4); F.C = new Float32Array(n * 4); F.S = new Float32Array(n * RAG); F.Q = new Float32Array(n * PIA);
  for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon']) { const S = THREE.ShaderLib[k]; S.uniforms.uFaroP = { value: F.P }; S.uniforms.uFaroD = { value: F.D }; S.uniforms.uFaroC = { value: F.C }; S.uniforms.uFaroS = { value: F.S }; S.uniforms.uFaroQ = { value: F.Q }; S.uniforms.uMonA = { value: Q.A }; S.uniforms.uMonB = { value: Q.B }; S.uniforms.uMonF = { value: Q.F }; }
  THREE.ShaderChunk.lights_pars_begin += `
uniform vec4 uFaroP[ ${n} ];   // dove sono i fari, forza (0 = fine della lista)
uniform vec4 uFaroD[ ${n} ];   // direzione x e z, pendenza, abbagliante 0…1
uniform vec4 uFaroC[ ${n} ], uFaroS[ ${n * RAG / 4} ];   // colore, quanto lo spegne un lampione; 1 / distanza del primo muro nelle 24 direzioni
uniform vec4 uFaroQ[ ${n * PIA / 4} ];   // quota del piano più basso che si vede dal faro: 3 linee per 8 distanze
uniform vec4 uMonA[ ${nm} ], uMonB[ ${nm} ]; uniform float uMonF[ 1 ];
`;
}
// dopo il pezzo di luceSetup
export function fariFine() {
  THREE.ShaderChunk.lights_fragment_end += `
#ifndef SENZA_LUCI
if ( uFaroP[ 0 ].w > 0.0 ) {
	vec3 faS = vec3( 0.0 ), faN = geometryNormal * luV;
	for ( int i = 0; i < ${FASCI.n}; i ++ ) {
		vec4 fp = uFaroP[ i ], fd = uFaroD[ i ]; if ( fp.w <= 0.0 ) break;
		vec3 fv = luP - fp.xyz; float fa = dot( fv.xz, fd.xy ), fm = mix( 76.0, 170.0, fd.w );   // quanto è avanti
		if ( fa < 0.0 || fa > fm ) continue;
		float fb = fv.x * fd.y - fv.z * fd.x, fe = fv.y - fa * fd.z, fi = 1.0 / ( fa + 1.5 ), fs = fb * fi;   // di lato (sinistra positiva), sopra l'asse
		float fw = abs( fb ) / ( 1.6 + fa * mix( 0.74, 0.46, fd.w ) ); if ( fw > 1.0 ) continue;
		float fx = clamp( fs * ${(0.5 * (RAG - 1) / SM).toFixed(4)} + ${(0.5 * (RAG - 1)).toFixed(2)}, 0.0, ${(RAG - 1.001).toFixed(3)} ); int f0 = int( fx ), f1 = f0 + 1;
		float fl = mix( uFaroS[ i * ${RAG / 4} + f0 / 4 ][ f0 % 4 ], uFaroS[ i * ${RAG / 4} + f1 / 4 ][ f1 % 4 ], fract( fx ) );   // fra due direzioni cambia dritto l'inverso della distanza: su un muro piano è esatto
		float fo = 1.0 - clamp( ( ( fa + ${IND.toFixed(1)} ) * fl - 1.0 - ( 0.25 + 0.03 * fa ) * fl ) / max( ( 0.6 + 0.04 * fa ) * fl, 1e-4 ), 0.0, 1.0 ); if ( fo <= 0.0 ) continue;
		float de = 1.0 - smoothstep( -0.20, 0.10, fs );   // la parte destra dell'anabbagliante va più lontano
		float fr = fa / mix( mix( 46.0, 76.0, de ), fm, fd.w ), fg = max( 0.0, 1.0 - fr * fr ); fg *= fg * mix( 0.5, 1.0, smoothstep( 2.0, 14.0, fa ) );
		float fj = mix( ( 0.05 * de - 0.01 ) * fa, 0.5 + 0.010 * fa, fd.w ), fk = 1.0 - smoothstep( fj, fj + mix( 0.4 + 0.10 * fa, 2.1 + 0.026 * fa, fd.w ), fe );   // il taglio in alto; quello dell'abbagliante corre quasi parallelo alla strada
		float gu = 8.0 * fa / ( fa + 40.0 ), gz = clamp( fs * 2.0 + 1.0, 0.0, 1.999 ); int g0 = int( gu ), g1 = g0 + 1, h0 = i * 6 + int( gz ) * 2, h1 = h0 + 2; float gw = gz < 1.0 ? 1.0 - smoothstep( 0.35, 1.0, 1.0 - gz ) : smoothstep( 0.35, 1.0, gz - 1.0 );   // la linea di mezzo vale per quasi tutta la carreggiata, quelle ai lati solo sul bordo
		//   // (gt98) sotto l'impalcato su cui viaggia, e dietro un dosso o una collina, la luce non arriva
		float gy = luP.y - mix( mix( uFaroQ[ h0 + g0 / 4 ][ g0 % 4 ], uFaroQ[ h0 + g1 / 4 ][ g1 % 4 ], fract( gu ) ), mix( uFaroQ[ h1 + g0 / 4 ][ g0 % 4 ], uFaroQ[ h1 + g1 / 4 ][ g1 % 4 ], fract( gu ) ), gw );
		fk *= smoothstep( - 1.7 - 0.02 * fa, - 0.4 - 0.01 * fa, gy ); if ( fk <= 0.0 ) continue;
		float fq = 1.0 - fw * fw; fq *= fq * fq;
		vec3 fL = normalize( vec3( - fd.x * fa - fv.x * 0.15, 0.24 * fa + 0.8, - fd.y * fa - fv.z * 0.15 ) );
		float fd1 = dot( faN, fL ), fn = clamp( ( fd1 + 0.45 ) * 2.0, 0.0, 1.0 ) * ( 0.29 + 0.11 * abs( faN.y ) + 0.22 * fd1 );   // un muro di fronte prende poco più della strada
		fn *= 1.0 - smoothstep( 0.02, 0.10, dot( faN, fv ) / ( fa + 1.0 ) );   // le facce girate dall'altra parte (la strada sopra un cavalcavia, vista da sotto) no
		faS += uFaroC[ i ].rgb * ( fp.w * fg * fk * fq * fn * smoothstep( 0.0, 3.5, fa ) * fo / ( 1.0 + uFaroC[ i ].w * luK ) * ( 1.0 + fd.w * 0.5 ) );
	}
	faS *= 1.0 / ( 1.0 + 0.16 * faS.r );   // due fasci sullo stesso punto non bruciano
	reflectedLight.directDiffuse += faS * BRDF_Lambert( material.diffuseColor );
}
if ( uMonF[ 0 ] > 0.0 ) for ( int i = 0; i < ${MONUMENTI.n}; i ++ ) {
	vec4 ma = uMonA[ i ], mb = uMonB[ i ]; if ( mb.w == 0.0 ) break;
	vec2 md = luP.xz - ma.xy; if ( abs( dot( md, ma.zw ) ) > mb.x + 0.9 || abs( md.y * ma.z - md.x * ma.w ) > mb.y + 0.9 ) continue;
	float mh = luP.y - mb.z, mn = dot( geometryNormal, viewMatrix[ 1 ].xyz ), mw = ( 0.3 + 0.7 * exp( - max( mh, 0.0 ) * 0.075 ) ) * smoothstep( 0.6, 3.0, mh ) * clamp( 0.75 - 0.75 * mn, 0.0, 1.3 );   // forte al piede, piano verso l'alto; le facce in su restano al buio
	mw *= 1.0 + 0.35 * exp( - mh * 0.2 ) * cos( ( luP.x + luP.z ) * 1.2 );   // un cono per ogni faro
	reflectedLight.directDiffuse += ( mb.w < 0.0 ? vec3( 0.86, 0.93, 1.0 ) : vec3( 1.0, 0.72, 0.42 ) ) * ( mw * uMonF[ 0 ] * abs( mb.w ) ) * BRDF_Lambert( material.diffuseColor );
}
#endif
`;
}
// lista: { x, y, z, sx, sz, p (pendenza), I, abb, c: [r, g, b], lam (quanto lo spegne un lampione), S: le 24 direzioni, Q: il piano sotto }. null: spenti (stanze, miniature, mappe)
export function fariUpdate(lista) {
  const { n, P, D, C, S } = FASCI; if (!n) return; let w = 0;
  if (lista) for (const o of lista) { if (w === n) break; if (!(o.I > 0.004)) continue; S.set(o.S, w * RAG); FASCI.Q.set(o.Q, w * PIA); const j = w++ * 4; P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = o.I; D[j] = o.sx; D[j + 1] = o.sz; D[j + 2] = o.p; D[j + 3] = o.abb; C[j] = o.c[0]; C[j + 1] = o.c[1]; C[j + 2] = o.c[2]; C[j + 3] = o.lam; }
  if (w < n) P[w * 4 + 3] = 0;
}

// (gt97) i muri che un faro può incontrare: lati in pianta, ogni tanto. (x, y, z) il faro, (sx, sz) dove guarda, p la pendenza, R fin dove; coll: gli ingombri lì attorno
const dentro = (r, x, z) => { let d = false; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) d = !d; return d; };
export function raccogli(c, coll, x, y, z, sx, sz, p, R) {
  const L = c.faL || (c.faL = []); let n = 0;
  const lato = (ax, az, bx, bz) => {
    const a1 = (ax - x) * sx + (az - z) * sz, a2 = (bx - x) * sx + (bz - z) * sz; if ((a1 < -4 && a2 < -4) || (a1 > R && a2 > R)) return;
    const b1 = (ax - x) * sz - (az - z) * sx, b2 = (bx - x) * sz - (bz - z) * sx, e1 = SM * Math.max(a1, 0) + 7, e2 = SM * Math.max(a2, 0) + 7; if ((b1 > e1 && b2 > e2) || (b1 < -e1 && b2 < -e2)) return;
    L[n++] = ax; L[n++] = az; L[n++] = bx; L[n++] = bz;
  };
  const alto = (px, pz) => y + p * Math.max(0, Math.min(R, (px - x) * sx + (pz - z) * sz));   // a che quota passa la luce lì
  for (const o of coll) {
    if (o.veh || o.lin || o.b) continue;   // auto, architravi e cose che si abbattono non fanno ombra
    if (o.r) {
      const r = o.r, b = o.bb; if (b && Math.max(b[2] - b[0], b[3] - b[1]) < 0.7) continue; const h = b ? alto((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) : alto(r[0], r[1]);
      if ((o.y0 !== undefined && o.y0 > h + 1.3) || (o.y1 !== undefined && o.y1 < h + 0.35) || dentro(r, x, z)) continue;   // sotto un portico o un impalcato non ci si fa ombra da soli
      for (let i = 0, m = r.length, j = m - 2; i < m; j = i, i += 2) lato(r[j], r[j + 1], r[i], r[i + 1]);
    } else if (o.seg) {
      const s = o.seg, h = alto((s[0] + s[2]) / 2, (s[1] + s[3]) / 2);
      if (o.ya !== undefined || o.h) { const su = o.ya !== undefined ? (o.ya + o.yb) / 2 : o.y + o.h; if (o.ya !== undefined && o.h && !o.hw ? o.y + o.h < h + 0.35 : su < h + 0.35) continue; if (o.y > h + 1) continue; } else if (Math.abs(o.y - h) > 4) continue;
      lato(s[0], s[1], s[2], s[3]);
    }
  }
  L.length = n;
}
// per ogni direzione 1 / distanza del primo muro. Un lato che finisce fra due direzioni conta in parte per quella dopo: l'ombra scorre e non va a passi
export function ombra(c, x, z, sx, sz) {
  const S = c.faS || (c.faS = new Float32Array(RAG)), L = c.faL, H = 0.5 * (RAG - 1), K = H / SM; S.fill(0); if (!L) return S;
  const segna = (i, w) => { if (i >= 0 && i < RAG && w > S[i]) S[i] = w; };
  for (let q = 0; q < L.length; q += 4) {
    let dx = L[q] - x, dz = L[q + 1] - z, a1 = dx * sx + dz * sz + IND, b1 = dx * sz - dz * sx; dx = L[q + 2] - x; dz = L[q + 3] - z; let a2 = dx * sx + dz * sz + IND, b2 = dx * sz - dz * sx;
    if (a1 < 0.6 && a2 < 0.6) continue;
    if (a1 < 0.6) { b1 += (b2 - b1) * (0.6 - a1) / (a2 - a1); a1 = 0.6; } else if (a2 < 0.6) { b2 += (b1 - b2) * (0.6 - a2) / (a1 - a2); a2 = 0.6; }
    let u1 = b1 / a1 * K + H, u2 = b2 / a2 * K + H, w1 = 1 / a1, w2 = 1 / a2; if (u1 > u2) { let t = u1; u1 = u2; u2 = t; t = w1; w1 = w2; w2 = t; }
    if (u2 <= -1 || u1 >= RAG) continue; const i1 = Math.ceil(u1), i2 = Math.floor(u2), m = (w2 - w1) / Math.max(1e-6, u2 - u1);
    for (let i = Math.max(0, i1); i <= i2 && i < RAG; i++) { const w = w1 + (i - u1) * m; if (w > S[i]) S[i] = w; }
    segna(i1 - 1, w1 * (1 - (u1 - i1 + 1))); segna(i2 + 1, w2 * (1 - (i2 + 1 - u2)));
  }
  return S;
}
// (gt98) Il pavimento davanti a un faro. Prima la luce non aveva limite in basso: chi passava su un cavalcavia, su un viadotto o in autostrada illuminava le vie di sotto.
// Su tre linee si segue la superficie (strada, impalcato, terreno) e si tiene il punto più basso che dal faro si vede: il piano stesso, o la retta che sfiora il ciglio o il
// dosso già passato. Oltre un ciglio si continua a cercare alla quota della strada, così un ponte che riprende si ritrova. y: il faro, y0: la strada sotto le ruote, R fin dove
const PASSI = [3, 6, 10, 14, 19, 24, 30, 37, 45, 55, 67, 80, 96, 114, 134, 155, 175], _s = new Float32Array(PASSI.length);
export function profilo(c, W, x, y, z, sx, sz, y0, R) {
  const Q = c.faT || (c.faT = new Float32Array(PIA)), tubo = W.groundAt(x, z) > y0 + 3; let n = 1; while (n < PASSI.length && PASSI[n - 1] < R) n++;
  for (let l = 0; l < 3; l++) {
    if (tubo && l !== 1) continue; const f = (l - 1) * 0.5; let rif = y0, a = 0;   // in galleria ai lati c'è il monte: vale la linea di mezzo
    for (let i = 0; i < n; i++) {
      const d = PASSI[i], b = f * (d + 1.5), p = d - a; let s = W.surfaceAt(x + sx * d + sz * b, z + sz * d - sx * b, rif + 0.12 * p, 1.2); a = d;
      if (tubo && s > rif + 2 + 0.25 * p) s = rif; _s[i] = s; if (s > rif - 0.8 - 0.25 * p) rif = s;
    }
    let m = -1e9, j = 0; Q[l * 8] = y0;
    for (let k = 1; k < 8; k++) {   // fra due distanze si va in linea retta: si tiene il minimo attorno e le creste più vicine del nodo prima, così il muro che ferma la luce resta acceso
      while (j < n && PASSI[j] <= PF[k - 1]) { m = Math.max(m, (_s[j] - y) / PASSI[j]); j++; }
      let b = 1e9; for (let i = j; i < n && PASSI[i] < (k < 7 ? PF[k + 1] : 1e9); i++) b = Math.min(b, _s[i]); if (k === 1) b = Math.min(b, y0); if (b > 1e8) b = _s[n - 1] - 2; Q[l * 8 + k] = Math.max(b, y + m * PF[k]);
    }
  }
  if (tubo) for (let k = 0; k < 8; k++) Q[k] = Q[16 + k] = Q[8 + k];
}
// si passa piano dal piano di prima a quello nuovo: k 1 subito
export function piano(c, k) { const T = c.faT, Q = c.faQ; if (!Q) return (c.faQ = Float32Array.from(T)); for (let i = 0; i < PIA; i++) Q[i] += (T[i] - Q[i]) * k; return Q; }
// quanta strada libera c'è davanti (per la luce semplice delle auto lontane, js/traffic.js)
export function libero(S) { let w = 0; for (let i = RAG / 2 - 3; i < RAG / 2 + 3; i++) if (S[i] > w) w = S[i]; return w > 0 ? 1 / w - IND : 99; }

// k: quanto sono accesi (0: spenti). Si rifà la scelta ogni 15 m: contano altezza e vicinanza
export function monumentiPasso(x, z, k) {
  const Q = MONUMENTI; Q.F[0] = Q.L.length ? k * 4.2 : 0; if (!Q.F[0] || Math.hypot(x - Q.x, z - Q.z) < 15) return; Q.x = x; Q.z = z;
  const S = Q.L.map((m) => [m[7] * Math.min(2, 1 + m[4] * 0.02) / Math.max(25, Math.hypot(m[0] - x, m[1] - z)), m]).sort((a, b) => b[0] - a[0]);
  const cut = S[Q.n] ? S[Q.n][0] : 0;   // chi sta per uscire dalla lista si spegne piano, chi entra si accende piano: mai una chiesa che si accende di colpo
  for (let i = 0; i < Q.n; i++) { const m = S[i] && S[i][1], j = i * 4; if (!m) { Q.B[j + 3] = 0; break; } const f = cut ? Math.min(1, (S[i][0] / cut - 1) * 3 + 0.002) : 1; Q.A.set(m.slice(0, 4), j); Q.B.set([m[4], m[5], m[6], m[8] ? f : -f], j); }
}
