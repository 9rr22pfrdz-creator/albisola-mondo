// Giorno e notte. Tiene l'ora del gioco e ne ricava tutto quello che cambia con la luce: direzione e colore del sole
// (o della luna), cielo, nebbia, luce diffusa, e i valori condivisi con cui il resto del mondo accende di sera
// finestre, vetrine, insegne, lampioni e fari. Nessun caso particolare: chi vuole "accendersi" usa glow() o DN.u.
import * as THREE from 'three';

const C = (h) => new THREE.Color(h);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// tre tavolozze: giorno, tramonto (o alba), notte
// la notte (gt45) è blu e leggibile anche lontano dai lampioni: cielo blu notte, luce diffusa e luna più forti
const PAL = {
  top: [C('#3f7fc4'), C('#39508f'), C('#0b1730')],
  hor: [C('#c9dbe8'), C('#eab08a'), C('#22324f')],
  sun: [C('#fff1dc'), C('#ff9a55'), C('#9fb6e6')],
  hs: [C('#dfeeff'), C('#c2abc6'), C('#7286bd')],
  hg: [C('#8a7f6a'), C('#6b5a52'), C('#44444f')],   // di notte da terra sale un po' della luce della città
  sea: [C('#9ec2e0'), C('#d79a7c'), C('#0f1d36')],
};
export const RISE = 6.0, SET = 20.75;   // alba e tramonto (ore): giornate lunghe, il sole va giù verso le 20:45

export const DN = {
  hour: 10, speed: 1 / 60,       // un'ora di gioco al minuto: il giorno dura 24 minuti
  mode: 'auto',                  // auto | day | night (dalle impostazioni)
  day: 1, night: 0, lamps: 0,    // quanto è giorno, quanto è notte, quanto sono accese le luci (0…1)
  sunDir: new THREE.Vector3(0, 1, 0), moonDir: new THREE.Vector3(0, 1, 0), dir: new THREE.Vector3(0, 1, 0),
  top: C('#3f7fc4'), hor: C('#c9dbe8'), light: C('#fff1dc'), lightI: 2.6, hemiSky: C('#dfeeff'), hemiGround: C('#8a7f6a'), hemiI: 1.25,
  seaSky: C('#9ec2e0'), sunGlow: 1, moonGlow: 0, stars: 0, level: 1,
  // uniformi condivise dagli shader del mondo
  u: { uWin: { value: 0 }, uShop: { value: 0 }, uGlow: { value: 0 }, uLevel: { value: 1 }, uLampK: { value: 0 } },
};

const mix3 = (out, P, wd, ws, wn) => out.setRGB(P[0].r * wd + P[1].r * ws + P[2].r * wn, P[0].g * wd + P[1].g * ws + P[2].g * wn, P[0].b * wd + P[1].b * ws + P[2].b * wn);

export function dnUpdate(dt) {
  if (DN.mode === 'auto') DN.hour = (DN.hour + dt * DN.speed) % 24;
  const h = DN.mode === 'day' ? 13 : DN.mode === 'night' ? 23.5 : DN.hour;
  // di giorno il sole fa mezzo giro da RISE a SET, di notte l'altra metà fino all'alba (senza salti a mezzanotte)
  const th = h >= RISE && h <= SET ? (h - RISE) / (SET - RISE) * Math.PI : Math.PI + ((h - SET + 24) % 24) / (24 - SET + RISE) * Math.PI;
  DN.sunDir.set(Math.cos(th), Math.sin(th) * 0.95, Math.sin(th) * 0.45 + 0.18).normalize();
  const e = DN.sunDir.y;
  // la luna: dalla parte opposta, sempre abbastanza alta da dare ombre leggibili
  DN.moonDir.set(-DN.sunDir.x, Math.abs(DN.sunDir.y) * 0.7 + 0.3, -DN.sunDir.z * 0.6 + 0.25).normalize();
  const wd = ss(0.02, 0.3, e), wn = 1 - ss(-0.22, -0.03, e), ws = Math.max(0, 1 - wd - wn);
  DN.day = wd; DN.night = wn; DN.lamps = ss(0.07, -0.05, e);
  mix3(DN.top, PAL.top, wd, ws, wn); mix3(DN.hor, PAL.hor, wd, ws, wn); mix3(DN.hemiSky, PAL.hs, wd, ws, wn); mix3(DN.hemiGround, PAL.hg, wd, ws, wn); mix3(DN.seaSky, PAL.sea, wd, ws, wn);
  DN.hemiI = 1.25 * wd + 0.85 * ws + 1.35 * wn;
  const sunUp = ss(-0.03, 0.1, e), moonUp = ss(-0.06, -0.2, e);
  if (e > -0.045) { DN.dir.copy(DN.sunDir); if (DN.dir.y < 0.07) { DN.dir.y = 0.07; DN.dir.normalize(); } DN.lightI = (2.6 * wd + 1.5 * ws) * sunUp; mix3(DN.light, PAL.sun, wd, 1 - wd, 0); }
  else { DN.dir.copy(DN.moonDir); DN.lightI = 1.0 * moonUp; DN.light.copy(PAL.sun[2]); }
  DN.sunGlow = ss(-0.12, 0.02, e); DN.moonGlow = moonUp; DN.stars = ss(-0.05, -0.25, e);
  DN.level = wd + 0.6 * ws + 0.26 * wn;                                  // quanta luce c'è in giro rispetto al giorno pieno
  // finestre accese: tante la sera, poche a notte fonda, qualcuna prima dell'alba; vetrine fino a tardi; insegne tutta la notte
  const L = DN.lamps, late = h >= SET - 1 ? Math.max(0, h - 22.5) : h + 1.5;   // ore dopo le 22:30 (0 = sera)
  DN.u.uWin.value = L * (h < 12 && h > 5 ? 0.22 : Math.max(0.07, 0.5 - late * 0.17));
  DN.u.uShop.value = L * (h < 12 ? 0.3 : Math.max(0.3, 1 - late * 0.3));
  DN.u.uGlow.value = L; DN.u.uLampK.value = L; DN.u.uLevel.value = DN.level;
}
export function dnClock() { const h = DN.mode === 'day' ? 13 : DN.mode === 'night' ? 23.5 : DN.hour; const m = Math.floor(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }

// Fa "accendere" un materiale di sera: aggiunge al suo colore una luce propria, regolata da una delle uniformi condivise.
//   glow(mat, 0.9)             insegne, vetrine dipinte: si illuminano con le luci della città (uGlow)
//   glow(mat, 0.5, 'fill')     gallerie, portici: luce artificiale che compensa il buio (1 - uLevel) * lampioni
//   glow(mat, 0.55, 'level')   fogliame: traslucenza che segue la luce che c'è (uLevel)
export function glow(mat, k, kind = 'glow') {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  const expr = kind === 'fill' ? '( 1.0 - uLevel ) * uLampK' : kind === 'level' ? 'uLevel' : 'uGlow';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uGlow = DN.u.uGlow; sh.uniforms.uLevel = DN.u.uLevel; sh.uniforms.uLampK = DN.u.uLampK;
    sh.fragmentShader = 'uniform float uGlow, uLevel, uLampK;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * ' + k.toFixed(3) + ' * ' + expr + ';');
  };
  mat.customProgramCacheKey = () => key + '|glow' + kind + k.toFixed(3);
  return mat;
}

// macchia di luce morbida (lampioni, fari): bianca al centro, nera al bordo, da usare con fusione additiva
let _spot = null;
export function spotTexture() {
  if (_spot) return _spot;
  const n = 64, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#9a9a9a'); gr.addColorStop(0.55, '#3a3a3a'); gr.addColorStop(0.8, '#101010'); gr.addColorStop(1, '#000000');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  _spot = new THREE.CanvasTexture(cv); _spot.colorSpace = THREE.SRGBColorSpace; return _spot;
}
// Le macchie di luce si sommano al suolo, non a quello che ci sta sopra (gt66). L'ordine di disegno è uno solo per tutto il gioco: prima il
// mondo fermo (SUOLO: terreno, marciapiedi, segni a terra, impalcati, muri), poi le macchie (MACCHIE), poi il resto (0 e oltre: auto, persone,
// arredo, alberi), che le copre perché non scrivono la profondità. Per questo il materiale sta fra gli opachi (transparent: false) pur sommando.
// Chi aggiunge un suolo nuovo su cui deve cadere la luce gli dà renderOrder = SUOLO; una mesh con lightMaterial ha renderOrder = MACCHIE
export const SUOLO = -2, MACCHIE = -1;
// materiale additivo delle macchie di luce: si spegne da solo di giorno (colore = quanto sono accese le luci)
const _lm = [];
export function lightMaterial(tint = '#ffffff', k = 1) {
  const m = new THREE.MeshBasicMaterial({ map: spotTexture(), vertexColors: true, transparent: false, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: true,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });
  m.userData.tint = new THREE.Color(tint); m.userData.k = k; _lm.push(m); m.visible = false; return m;
}
export function dnMaterials() { for (const m of _lm) { const v = DN.lamps * m.userData.k; m.visible = v > 0.01; m.color.copy(m.userData.tint).multiplyScalar(v); } }

// Aloni attorno alle lampade (gt66): un quadrato per lampada, sempre girato verso chi guarda, tutti in una chiamata sola per l'intera città.
// Stanno fra le cose trasparenti: velano quello che hanno dietro. Di giorno la mesh non si disegna
export class Aloni {
  constructor(scene) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('lampada', new THREE.InstancedBufferAttribute(new Float32Array(4), 4)); g.instanceCount = 0; this.max = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: spotTexture() }, uLampK: DN.u.uLampK }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 lampada; varying vec2 vU;   // centro, mezza larghezza
        void main() { vU = position.xy * 0.5 + 0.5; vec4 mv = viewMatrix * vec4(lampada.xyz, 1.0); mv.xy += position.xy * lampada.w;
          mv.xyz *= 1.0 - min(0.4, 0.5 * lampada.w / length(mv.xyz)); gl_Position = projectionMatrix * mv; }   // un po' verso chi guarda, sulla stessa linea: il muro o il palo dietro la lampada non lo tagliano`,
      fragmentShader: `uniform sampler2D map; uniform float uLampK; varying vec2 vU;
        void main() { gl_FragColor = vec4(texture2D(map, vU).rgb * vec3(1.0, 0.74, 0.42) * (2.4 * uLampK), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    this.m.name = 'aloni'; this.m.frustumCulled = false; this.m.renderOrder = 3; this.m.visible = false; scene.add(this.m); this.vecchi = true;
  }
  // riquadri: quelli in scena, con le loro lampade in t.lamps (5 numeri l'una). Si rifà solo quando ne arriva o se ne va uno (vecchi), e solo a luci accese
  passo(tiles) {
    this.m.visible = DN.lamps > 0.01 && (this.vecchi || this.g.instanceCount > 0); if (!this.m.visible || !this.vecchi) return; this.vecchi = false; const riquadri = [...tiles.values()];
    let n = 0; for (const t of riquadri) if (t.ready && t.lamps) n += t.lamps.length / 5;
    if (n > this.max) { this.max = Math.ceil(n * 1.5) + 64; this.g.dispose(); this.g.setAttribute('lampada', new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(THREE.DynamicDrawUsage)); }
    const a = this.g.attributes.lampada; this.g.instanceCount = n; if (!n) return;
    let o = 0; for (const t of riquadri) if (t.ready && t.lamps) for (let k = 0; k < t.lamps.length; k += 5) { const A = a.array, L = t.lamps; A[o++] = L[k]; A[o++] = L[k + 1]; A[o++] = L[k + 2]; A[o++] = Math.min(1.5, 0.35 + 0.16 * L[k + 3] / 4.6); }   // più piccolo attorno alle lanterne basse
    a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true;
  }
}

// ---- Luci della città. I lampioni (e i fari) più vicini alla camera fanno luce davvero: una luce diffusa e larga che
// illumina strada, marciapiedi e la parte bassa delle facciate (più forte verso il basso, sopra i lampioni si va nel buio),
// e anche auto e persone. È una regola sola dentro i pezzi di shader di three.js, uguale per ogni materiale illuminato:
// nessun materiale va toccato. Quelli più lontani restano con la loro macchia a terra e l'alone (lightMaterial).
// lampSetup(n) va chiamata prima del primo disegno; lampUpdate(camera, lista) prima di ogni disegno.
// (gt90) ogni punto dello schermo passava tutta la lista, 24 lampioni con la qualità alta, anche se ne riceveva due: di sera era la spesa più grossa. Ora una
// griglia attorno alla camera (LATO caselle da CASA metri) dice a ogni casella quali luci la raggiungono, nell'ordine della lista: il risultato è lo stesso
export const LAMPS = { n: 0, P: null, Q: null, O: new Float32Array(2), G: null };
const LATO = 32, CASA = 8, TANTE = 16, GR = new Uint8Array(LATO * LATO * TANTE), GQ = new Uint8Array(LATO * LATO);
// (gt67) una luce spenta (gli scoppi quasi sempre, i fari di giorno) non si calcola: colore nero, conto saltato per ogni punto dello schermo. Il risultato
// è lo stesso, erano fra il 12 e il 18% delle operazioni. Toglierla dalla scena costerebbe di più: tutti gli shader si rifarebbero
{ const C = THREE.ShaderChunk; for (const [k, l] of [['getPointLightInfo', 'pointLight'], ['getSpotLightInfo', 'spotLight']]) { const a = C.lights_fragment_begin; C.lights_fragment_begin = a.replace(new RegExp(k + '\\([\\s\\S]*?RE_Direct\\([^;]*;'), (t) => `if ( ${l}.color != vec3( 0.0 ) ) {\n\t\t${t}\n\t\t}`); if (a === C.lights_fragment_begin) console.error('luci spente: three.js è cambiato'); } }
// (gt74) Ombra del sole. Il confronto e la sfumatura li fa la scheda grafica (sampler2DShadow, filtro lineare): quattro letture al posto delle sedici di
// PCFSoftShadowMap, con gli stessi pesi per ogni punto. E una faccia girata dall'altra parte non prende sole: né ombra né luce diretta da calcolare
const SOLE = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); SOLE.compareFunction = THREE.LessEqualCompare; SOLE.minFilter = SOLE.magFilter = THREE.LinearFilter;
{
  const C = THREE.ShaderChunk, cambia = (k, a, b) => { const t = C[k].replace(a, b); if (t === C[k]) console.error('ombra del sole: three.js è cambiato', k); C[k] = t; };
  for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon']) THREE.ShaderLib[k].uniforms.uSole = { value: [SOLE] };   // in un elenco: ogni materiale copia l'elenco, la trama resta una
  for (const k of ['lights_fragment_begin', 'shadowmask_pars_fragment']) cambia(k, 'getShadow( directionalShadowMap[ i ], ', 'ombraSole( ');
  cambia('lights_fragment_begin', /(getDirectionalLightInfo\([^;]*;)([\s\S]*?RE_Direct\([^;]*;)/, `$1
		float versoSole = dot( geometryNormal, directLight.direction );
		#ifdef USE_CLEARCOAT
		versoSole = max( versoSole, dot( geometryClearcoatNormal, directLight.direction ) );
		#endif
		if ( versoSole > 0.0 ) {$2
		}`);
  // l'ombra arriva a 70 m: negli ultimi 10 si spegne piano invece di finire su una riga netta che corre davanti all'auto
  cambia('shadowmap_pars_fragment', 'vec2 cubeToUV(', `#if NUM_DIR_LIGHT_SHADOWS > 0
	uniform highp sampler2DShadow uSole[ 1 ];
	float ombraSole( vec2 lato, float forza, float scarto, float raggio, vec4 q ) {
		vec3 c = q.xyz / q.w; c.z += scarto; vec2 orlo = min( c.xy, 1.0 - c.xy ); float o = min( orlo.x, orlo.y );
		if ( o < 0.0 || c.z > 1.0 ) return 1.0;
		vec2 k = c.xy * lato + 0.5, f = fract( k ), w0 = 2.0 - f, w1 = 1.0 + f, b0 = ( floor( k ) - 1.5 + 1.0 / w0 ) / lato, b1 = ( floor( k ) + 0.5 + f / w1 ) / lato;
		float luce = ( texture( uSole[ 0 ], vec3( b0, c.z ) ) * w0.x * w0.y + texture( uSole[ 0 ], vec3( b1.x, b0.y, c.z ) ) * w1.x * w0.y
			+ texture( uSole[ 0 ], vec3( b0.x, b1.y, c.z ) ) * w0.x * w1.y + texture( uSole[ 0 ], vec3( b1, c.z ) ) * w1.x * w1.y ) / 9.0;
		return mix( 1.0, luce, forza * smoothstep( 0.0, 0.14, o ) );
	}
	#endif
	vec2 cubeToUV(`);
}
// la tela dell'ombra, n quadretti per lato (si può richiamare per cambiarla). Il colore non lo legge nessuno: un canale solo, un quarto dei dati da scrivere
export function telaOmbra(sun, n) {
  const s = sun.shadow; if (s.map) { SOLE.dispose(); s.map.dispose(); }
  s.mapSize.set(n, n); SOLE.image.width = SOLE.image.height = n; s.camera.updateProjectionMatrix(); s.needsUpdate = true;
  s.map = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: SOLE });
}
export function lampSetup(n) {
  if (LAMPS.n || !(n > 0)) return;
  LAMPS.n = n; LAMPS.P = new Float32Array(n * 4); LAMPS.Q = new Float32Array(n * 4);
  const G = LAMPS.G = new THREE.DataTexture(new Uint32Array(GR.buffer), LATO, LATO, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); G.internalFormat = 'RGBA32UI'; GR.fill(255); G.needsUpdate = true;
  // i Float32Array passano per riferimento nella copia delle uniformi di ogni materiale: aggiornarli qui basta per tutti
  for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon']) { const S = THREE.ShaderLib[k]; if (S) { S.uniforms.uLampP = { value: LAMPS.P }; S.uniforms.uLampQ = { value: LAMPS.Q }; S.uniforms.uLampO = { value: LAMPS.O }; S.uniforms.uLampG = { value: [G] }; } }
  const C = THREE.ShaderChunk;
  C.lights_pars_begin += `
uniform vec4 uLampP[ ${n} ];   // posizione (spazio della camera), intensità (0 = fine della lista)
uniform vec4 uLampQ[ ${n} ];   // colore, raggio (negativo: fari, senza preferenza verso il basso)
uniform vec2 uLampO;   // angolo della griglia, nel mondo
uniform highp usampler2D uLampG[ 1 ];   // per casella fino a ${TANTE} numeri d'ordine, 255 = fine
`;
  C.lights_fragment_end += `
if ( uLampP[ 0 ].w > 0.0 ) {
	vec2 lampC = ( vec2( dot( viewMatrix[ 0 ].xyz, geometryPosition ), dot( viewMatrix[ 2 ].xyz, geometryPosition ) ) + cameraPosition.xz - uLampO ) * ${(1 / CASA).toFixed(4)};
	if ( min( lampC.x, lampC.y ) >= 0.0 && max( lampC.x, lampC.y ) < ${LATO}.0 ) {
	uvec4 lampG = texelFetch( uLampG[ 0 ], ivec2( lampC ), 0 );
	vec3 lampUp = viewMatrix[ 1 ].xyz, lampSum = vec3( 0.0 );
	for ( int k = 0; k < ${TANTE}; k ++ ) {
		int i = int( ( lampG[ k >> 2 ] >> uint( 8 * ( k & 3 ) ) ) & 255u );
		if ( i == 255 ) break;
		vec4 lp = uLampP[ i ], lq = uLampQ[ i ];
		vec3 L = lp.xyz - geometryPosition;
		float d2 = dot( L, L ), R2 = lq.w * lq.w;
		if ( d2 >= R2 ) continue;
		L *= inversesqrt( d2 );
		float down = lq.w > 0.0 ? mix( 0.08, 1.0, smoothstep( -0.1, 0.8, dot( L, lampUp ) ) ) : 1.0;
		float wrap = clamp( ( dot( geometryNormal, L ) + 0.6 ) / 1.6, 0.0, 1.0 );   // morbida: arriva anche di sbieco
		float f = 1.0 - d2 / R2;   // cala piano fino al bordo del raggio: una luce aperta, non una pozza
		lampSum += lq.rgb * ( lp.w * down * wrap * f * f );
	}
	reflectedLight.directDiffuse += lampSum * BRDF_Lambert( material.diffuseColor );
	}
}
`;
}
// list: candidati { x, y, z, R, I, r, g, b, k } in ordine di k (distanza, pesata) crescente. Oltre i primi n si spengono
// piano piano verso il bordo (niente luci che saltano dentro e fuori); di giorno la lista si chiude subito.
const RSEL = 95, SCELTE = [];
export function lampUpdate(camera, list) {
  const n = LAMPS.n; if (!n) return;
  const P = LAMPS.P, Q = LAMPS.Q, on = DN.lamps; let w = 0;
  if (list.length) {   // o.a: luce sempre accesa (neon di un interno), le altre seguono l'accensione dei lampioni
    camera.updateMatrixWorld(); const e = camera.matrixWorldInverse.elements;
    const cut = list.length > n ? Math.min(RSEL, list[n].k) : RSEL;
    for (let i = 0; i < list.length && w < n; i++) {
      const o = list[i], fade = 1 - ss(cut * 0.7, cut, o.k), I = o.I * (o.a ? 1 : on) * fade; if (I < 0.005) continue;
      const j = w * 4; SCELTE[w++] = o;
      P[j] = e[0] * o.x + e[4] * o.y + e[8] * o.z + e[12]; P[j + 1] = e[1] * o.x + e[5] * o.y + e[9] * o.z + e[13]; P[j + 2] = e[2] * o.x + e[6] * o.y + e[10] * o.z + e[14]; P[j + 3] = I;
      Q[j] = o.r; Q[j + 1] = o.g; Q[j + 2] = o.b; Q[j + 3] = o.R;
    }
  }
  if (w < n) P[w * 4 + 3] = 0; if (w) griglia(camera, list, w);
}
const _dove = new Float32Array(256 * 3); let _ng = 0;
// le caselle toccate dal cerchio di ogni luce. Alla scheda grafica va solo se cambia: a lampioni fermi, quando la camera passa di casella
function griglia(camera, list, w) {
  const O = LAMPS.O, e = camera.matrixWorld.elements, ox = (Math.floor(e[12] / CASA) - LATO / 2) * CASA, oz = (Math.floor(e[14] / CASA) - LATO / 2) * CASA; let n = 0, uguale = O[0] === ox && O[1] === oz && _ng === w;
  for (let i = 0; i < w; i++) { const o = SCELTE[i], R = Math.abs(o.R); if (_dove[n] !== Math.fround(o.x) || _dove[n + 1] !== Math.fround(o.z) || _dove[n + 2] !== Math.fround(R)) uguale = false; _dove[n++] = o.x; _dove[n++] = o.z; _dove[n++] = R; }
  if (uguale) return; O[0] = ox; O[1] = oz; _ng = w; GR.fill(255); GQ.fill(0);
  for (let i = 0; i < w; i++) {
    const o = SCELTE[i], R = Math.abs(o.R) + 0.05, x = o.x - ox, z = o.z - oz, a = Math.max(0, Math.floor((x - R) / CASA)), b = Math.min(LATO - 1, Math.floor((x + R) / CASA)), c = Math.max(0, Math.floor((z - R) / CASA)), d = Math.min(LATO - 1, Math.floor((z + R) / CASA));
    for (let j = c; j <= d; j++) for (let k = a; k <= b; k++) { const dx = Math.max(k * CASA - x, 0, x - (k + 1) * CASA), dz = Math.max(j * CASA - z, 0, z - (j + 1) * CASA), q = j * LATO + k; if (dx * dx + dz * dz < R * R && GQ[q] < TANTE) GR[q * TANTE + GQ[q]++] = i; }
  }
  LAMPS.G.needsUpdate = true;
}
