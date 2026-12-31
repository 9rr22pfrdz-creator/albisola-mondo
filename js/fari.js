// Fari dei veicoli: fasci calcolati nel materiale, senza luci di three.js. Anabbagliante: largo, basso, fin verso 46 m a sinistra e 76 a destra (il gradino
// dei fari veri: non abbaglia chi viene incontro), sfumato ai lati. Abbagliante (gt95): dritto e lungo, ma sale solo un paio di metri sopra la strada: bordi,
// guardrail e segnali, non le facciate. Dove i lampioni fanno già luce i fari pesano meno, come per l'occhio abituato alla luce. Il primo della lista è quello
// di chi gioca. I muri fermano il fascio: tre distanze misurate da chi chiama (js/main.js), a sinistra, davanti e a destra
import * as THREE from 'three';
export const FASCI = { n: 0, k: 1, P: null, D: null, C: null, L: null };
// fari dal basso su chiese e torri (data/monumenti.json, tools/monumenti.py): i più in vista. A: centro x e z, verso; B: mezzi lati, piede, forza 0…1 (negativa: luce bianca)
export const MONUMENTI = { n: 0, L: [], A: null, B: null, F: new Float32Array(1), x: 1e9, z: 0 };

// prima di luceSetup (js/luce.js), che calcola il punto nel mondo (luP) anche per loro
export function fariSetup(n, nm) {
  const Q = MONUMENTI; Q.n = nm; Q.A = new Float32Array(nm * 4); Q.B = new Float32Array(nm * 4);
  const F = FASCI; F.n = n; F.P = new Float32Array(n * 4); F.D = new Float32Array(n * 4); F.C = new Float32Array(n * 4); F.L = new Float32Array(n * 4);
  for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon']) { const S = THREE.ShaderLib[k]; S.uniforms.uFaroP = { value: F.P }; S.uniforms.uFaroD = { value: F.D }; S.uniforms.uFaroC = { value: F.C }; S.uniforms.uFaroL = { value: F.L }; S.uniforms.uMonA = { value: Q.A }; S.uniforms.uMonB = { value: Q.B }; S.uniforms.uMonF = { value: Q.F }; }
  THREE.ShaderChunk.lights_pars_begin += `
uniform vec4 uFaroP[ ${n} ];   // dove sono i fari, forza (0 = fine della lista)
uniform vec4 uFaroD[ ${n} ];   // direzione x e z, pendenza, abbagliante 0…1
uniform vec4 uFaroC[ ${n} ], uFaroL[ ${n} ];   // colore; 1 / distanza del muro davanti, a sinistra e a destra
uniform vec4 uMonA[ ${nm} ], uMonB[ ${nm} ]; uniform float uMonF[ 1 ];
`;
}
// dopo il pezzo di luceSetup
export function fariFine() {
  THREE.ShaderChunk.lights_fragment_end += `
#ifndef SENZA_LUCI
if ( uFaroP[ 0 ].w > 0.0 ) {
	vec3 faS = vec3( 0.0 ), faN = geometryNormal * luV; float faM = 0.35 + 0.65 * abs( faN.y );   // (gt95) la misura fra due raggi può venire corta: su una parete lunga (gallerie) la luce finiva con un taglio, le superfici in piedi hanno più margine
	for ( int i = 0; i < ${FASCI.n}; i ++ ) {
		vec4 fp = uFaroP[ i ], fd = uFaroD[ i ]; if ( fp.w <= 0.0 ) break;
		vec3 fv = luP - fp.xyz; float fa = dot( fv.xz, fd.xy ), fm = mix( 76.0, 170.0, fd.w );   // quanto è avanti
		if ( fa < 0.0 || fa > fm ) continue;
		float fb = fv.x * fd.y - fv.z * fd.x, fe = fv.y - fa * fd.z, fi = 1.0 / ( fa + 1.5 ), fs = fb * fi;   // di lato (sinistra positiva), sopra l'asse
		float fw = abs( fb ) / ( 1.6 + fa * mix( 0.74, 0.46, fd.w ) ); if ( fw > 1.0 ) continue;
		float ft = clamp( fs * 2.8, - 1.0, 1.0 ), fl = max( 0.0, fa - 3.0 ) * faM * mix( uFaroL[ i ].x, ft > 0.0 ? uFaroL[ i ].y : uFaroL[ i ].z, abs( ft ) ); if ( fl > 1.3 ) continue;   // fra due misure cambia dritto l'inverso della distanza: su un muro piano è esatto
		float de = 1.0 - smoothstep( -0.20, 0.10, fs );   // la parte destra dell'anabbagliante va più lontano
		float fr = fa / mix( mix( 46.0, 76.0, de ), fm, fd.w ), fg = max( 0.0, 1.0 - fr * fr ); fg *= fg * mix( 0.5, 1.0, smoothstep( 2.0, 14.0, fa ) );
		float fj = mix( ( 0.05 * de - 0.01 ) * fa, 0.5 + 0.010 * fa, fd.w ), fk = 1.0 - smoothstep( fj, fj + mix( 0.4 + 0.10 * fa, 2.1 + 0.026 * fa, fd.w ), fe );   // il taglio in alto; quello dell'abbagliante corre quasi parallelo alla strada
		float fq = 1.0 - fw * fw; fq *= fq * fq;
		vec3 fL = normalize( vec3( - fd.x * fa - fv.x * 0.15, 0.24 * fa + 0.8, - fd.y * fa - fv.z * 0.15 ) );
		float fd1 = dot( faN, fL ), fn = clamp( ( fd1 + 0.45 ) * 2.0, 0.0, 1.0 ) * ( 0.29 + 0.11 * abs( faN.y ) + 0.22 * fd1 );   // un muro di fronte prende poco più della strada
		faS += uFaroC[ i ].rgb * ( fp.w * fg * fk * fq * fn * smoothstep( 0.0, 3.5, fa ) * ( 1.0 - smoothstep( 0.95, 1.3, fl ) ) * ( 1.0 + fd.w * 0.5 ) );
	}
	faS *= 1.0 / ( ( 1.0 + 0.16 * faS.r ) * ( 1.0 + 1.3 * luK ) );   // due fasci sullo stesso punto non bruciano; sotto un lampione si notano meno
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
// lista: { x, y, z, sx, sz, p (pendenza), I, abb, c: [r, g, b], M: [1 / distanza del muro davanti, a sinistra, a destra] }. null: spenti (stanze, miniature, mappe)
export function fariUpdate(lista) {
  const { n, P, D, C, L } = FASCI; if (!n) return; let w = 0;
  if (lista) for (const o of lista) { if (w === n) break; if (!(o.I > 0.004)) continue; const j = w++ * 4; P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = o.I; D[j] = o.sx; D[j + 1] = o.sz; D[j + 2] = o.p; D[j + 3] = o.abb; C[j] = o.c[0]; C[j + 1] = o.c[1]; C[j + 2] = o.c[2]; L[j] = o.M[0]; L[j + 1] = o.M[1]; L[j + 2] = o.M[2]; }
  if (w < n) P[w * 4 + 3] = 0;
}

// k: quanto sono accesi (0: spenti). Si rifà la scelta ogni 15 m: contano altezza e vicinanza
export function monumentiPasso(x, z, k) {
  const Q = MONUMENTI; Q.F[0] = Q.L.length ? k * 4.2 : 0; if (!Q.F[0] || Math.hypot(x - Q.x, z - Q.z) < 15) return; Q.x = x; Q.z = z;
  const S = Q.L.map((m) => [m[7] * Math.min(2, 1 + m[4] * 0.02) / Math.max(25, Math.hypot(m[0] - x, m[1] - z)), m]).sort((a, b) => b[0] - a[0]);
  const cut = S[Q.n] ? S[Q.n][0] : 0;   // chi sta per uscire dalla lista si spegne piano, chi entra si accende piano: mai una chiesa che si accende di colpo
  for (let i = 0; i < Q.n; i++) { const m = S[i] && S[i][1], j = i * 4; if (!m) { Q.B[j + 3] = 0; break; } const f = cut ? Math.min(1, (S[i][0] / cut - 1) * 3 + 0.002) : 1; Q.A.set(m.slice(0, 4), j); Q.B.set([m[4], m[5], m[6], m[8] ? f : -f], j); }
}
