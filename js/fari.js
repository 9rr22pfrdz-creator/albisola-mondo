// Fari dei veicoli (gt91): fasci calcolati nel materiale, senza luci di three.js. Anabbagliante: largo, basso, fin verso 45 m a sinistra e 75 a destra (il
// gradino dei fari veri: non abbaglia chi viene incontro); abbagliante: dritto, fin verso 170 m, prende anche muri e chiome. Il primo della lista è quello di
// chi gioca. Un muro ferma il fascio alla distanza misurata da chi chiama (js/main.js).
import * as THREE from 'three';
export const FASCI = { n: 0, k: 1, P: null, D: null, C: null };
// fari dal basso su chiese e torri (data/monumenti.json, tools/monumenti.py): i più in vista. A: centro x e z, verso; B: mezzi lati, piede, altezza (negativa: luce bianca)
export const MONUMENTI = { n: 0, L: [], A: null, B: null, F: new Float32Array(1), x: 1e9, z: 0 };

// prima di luceSetup (js/luce.js), che calcola il punto nel mondo (luP) anche per loro
export function fariSetup(n, nm) {
  const Q = MONUMENTI; Q.n = nm; Q.A = new Float32Array(nm * 4); Q.B = new Float32Array(nm * 4);
  const F = FASCI; F.n = n; F.P = new Float32Array(n * 4); F.D = new Float32Array(n * 4); F.C = new Float32Array(n * 4);
  for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon']) { const S = THREE.ShaderLib[k]; S.uniforms.uFaroP = { value: F.P }; S.uniforms.uFaroD = { value: F.D }; S.uniforms.uFaroC = { value: F.C }; S.uniforms.uMonA = { value: Q.A }; S.uniforms.uMonB = { value: Q.B }; S.uniforms.uMonF = { value: Q.F }; }
  THREE.ShaderChunk.lights_pars_begin += `
uniform vec4 uFaroP[ ${n} ];   // dove sono i fari, forza (0 = fine della lista)
uniform vec4 uFaroD[ ${n} ];   // direzione x e z, pendenza, abbagliante 0…1
uniform vec4 uFaroC[ ${n} ];   // colore, distanza del muro davanti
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
		vec3 fv = luP - fp.xyz; float fa = dot( fv.xz, fd.xy ), fl = uFaroC[ i ].w;   // quanto è avanti
		if ( fa < 0.0 || fa > fl ) continue;
		float fb = fv.x * fd.y - fv.z * fd.x, fe = fv.y - fa * fd.z, fi = 1.0 / ( fa + 1.5 ), fs = fb * fi;   // di lato (sinistra positiva), sopra l'asse
		float fw = abs( fb ) / ( 1.3 + fa * mix( 0.52, 0.30, fd.w ) ); if ( fw > 1.0 ) continue;
		float de = 1.0 - smoothstep( -0.10, 0.03, fs );   // la parte destra dell'anabbagliante va più lontano
		float fr = fa / mix( mix( 46.0, 76.0, de ), 170.0, fd.w ), fg = max( 0.0, 1.0 - fr * fr ); fg *= fg;
		float fc = mix( 0.02 + 0.05 * de, 0.16, fd.w ), fk = 1.0 - 0.94 * smoothstep( fc, fc + mix( 0.07, 0.22, fd.w ), fe * fi );   // il taglio in alto
		float fq = ( 1.0 - fw * fw ); fq *= fq;
		vec3 fL = normalize( vec3( - fd.x * fa - fv.x * 0.15, 0.24 * fa + 0.8, - fd.y * fa - fv.z * 0.15 ) );
		float fn = clamp( ( dot( faN, fL ) + 0.45 ) * 0.7, 0.0, 1.0 );
		faS += uFaroC[ i ].rgb * ( fp.w * fg * fk * fq * fn * smoothstep( 0.0, 3.5, fa ) * ( 1.0 - smoothstep( fl * 0.9, fl, fa ) ) * ( 1.0 + fd.w * 0.5 ) );
	}
	reflectedLight.directDiffuse += faS * BRDF_Lambert( material.diffuseColor );
}
if ( uMonF[ 0 ] > 0.0 ) for ( int i = 0; i < ${MONUMENTI.n}; i ++ ) {
	vec4 ma = uMonA[ i ], mb = uMonB[ i ]; if ( mb.w == 0.0 ) break;
	vec2 md = luP.xz - ma.xy; if ( abs( dot( md, ma.zw ) ) > mb.x + 0.9 || abs( md.y * ma.z - md.x * ma.w ) > mb.y + 0.9 ) continue;
	float mh = luP.y - mb.z, mn = dot( geometryNormal, viewMatrix[ 1 ].xyz ), mw = ( 0.3 + 0.7 * exp( - max( mh, 0.0 ) * 0.075 ) ) * smoothstep( 0.6, 3.0, mh ) * clamp( 0.75 - 0.75 * mn, 0.0, 1.3 );   // forte al piede, piano verso l'alto; le facce in su restano al buio
	mw *= 1.0 + 0.35 * exp( - mh * 0.2 ) * cos( ( luP.x + luP.z ) * 1.2 );   // un cono per ogni faro
	reflectedLight.directDiffuse += ( mb.w < 0.0 ? vec3( 0.86, 0.93, 1.0 ) : vec3( 1.0, 0.72, 0.42 ) ) * ( mw * uMonF[ 0 ] ) * BRDF_Lambert( material.diffuseColor );
}
#endif
`;
}
// lista: { x, y, z, sx, sz, p (pendenza), I, abb, c: [r, g, b], L (muro davanti) }. null: spenti (stanze, miniature, mappe)
export function fariUpdate(lista) {
  const { n, P, D, C } = FASCI; if (!n) return; let w = 0;
  if (lista) for (const o of lista) { if (w === n) break; if (!(o.I > 0.004)) continue; const j = w++ * 4; P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = o.I; D[j] = o.sx; D[j + 1] = o.sz; D[j + 2] = o.p; D[j + 3] = o.abb; C[j] = o.c[0]; C[j + 1] = o.c[1]; C[j + 2] = o.c[2]; C[j + 3] = o.L; }
  if (w < n) P[w * 4 + 3] = 0;
}

// k: quanto sono accesi (0: spenti). Si rifà la scelta ogni 15 m: contano altezza e vicinanza
export function monumentiPasso(x, z, k) {
  const Q = MONUMENTI; Q.F[0] = Q.L.length ? k * 4.2 : 0; if (!Q.F[0] || Math.hypot(x - Q.x, z - Q.z) < 15) return; Q.x = x; Q.z = z;
  const S = Q.L.map((m) => [m[7] * Math.min(2, 1 + m[4] * 0.02) / Math.max(25, Math.hypot(m[0] - x, m[1] - z)), m]).sort((a, b) => b[0] - a[0]);
  for (let i = 0; i < Q.n; i++) { const m = S[i] && S[i][1], j = i * 4; if (!m) { Q.B[j + 3] = 0; break; } Q.A.set(m.slice(0, 4), j); Q.B.set([m[4], m[5], m[6], m[8] ? m[7] : -m[7]], j); }
}
