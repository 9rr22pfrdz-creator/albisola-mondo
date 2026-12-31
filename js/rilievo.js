// Materiali veri (gt77, gt79 e gt81): nella zona rifatta dai rilievi, ad Albisola Capo, e solo da vicino, le superfici prendono grana, rilievo e lucentezza da scansioni
// CC0 di Poly Haven (tools/materiali.py). Il colore resta quello del gioco. Si accende dalle impostazioni della grafica, in qualità Alta: finché è spento non
// si scarica niente e gli shader della città sono quelli di sempre. Acceso, le mesh dei riquadri attorno alla piazza passano a materiali gemelli con il
// pezzo in più; gli originali non si toccano, e spegnendo tornano al loro posto.
// Chi prende che cosa (vale ovunque, non solo nella zona): terreno, marciapiedi e strisce dal tipo di suolo; facciate dallo shader delle facciate, con lo
// sporco che dipende dal numero del palazzo; facciate rilevate (js/muri.js) dal materiale e dallo sporco della loro scheda; muri fatti a mano dalla trama scritta nei vertici (js/trame.js: pietra, coppi, doghe, legno, metallo,
// ceramica, lastre…); portici, balconi, arredo, tende e tetti dal loro materiale.
// Il peso è tenuto basso così: una lettura sola per punto (tinta, due pendenze e ruvidità stanno in un'immagine), che da vicino prende il posto della
// trama di prima; oltre 38 metri (60 sui muri) si torna a quella; il luccichio si conta solo dove la superficie è liscia, e il cielo che si specchia in
// vetri, smalti e pavimenti è un colore solo, senza immagini.
import * as THREE from 'three';

export const ZONA = { x0: -1960, x1: 830, z0: -2800, z1: 990 };   // la zona rifatta dai rilievi (gt81, gt85, gt86, gt87), in metri del mondo; ai bordi i materiali sfumano in 15 metri
const N = 6, Q = 1024;   // 0 asfalto, 1 mattoncini, 2 cemento, 3 intonaco, 4 lastre di granito, 5 legno

const PARS = `
  uniform highp sampler2DArray tRil; uniform vec4 uRil; uniform vec3 uAsf;   // uRil: centro (x, z) e mezzi lati della zona
  vec3 rilD = vec3(0.0), rilV = vec3(0.0); float rilR = 0.0, rilF = 0.0, rilL = 0.0, rilS = 0.0;   // quanto si piega la normale (mondo e vista), ruvidità, peso, luccichio, cielo che si specchia
  float rilK(vec3 P){ vec2 b = abs(P.xz - uRil.xy) - uRil.zw; return (1.0 - smoothstep(24.0, 38.0, length(vViewPosition))) * (1.0 - smoothstep(-15.0, 0.0, max(b.x, b.y))); }
  vec4 rilT(vec2 p, vec2 dx, vec2 dy, int m, float s){ vec4 t = textureGrad(tRil, vec3(p * s, float(m)), dx * s, dy * s); return vec4(t.r * 2.0, t.gb * 2.0 - 1.0, t.a); }
  void rilPiu(vec3 d, float r, float k){ rilD += d * k; rilR += r * k; rilF += k; }
`;
// solo dove rilL dice che la superficie luccica: sull'intonaco non si vede e costa
const LUCIDO = `
  // luce diretta (sole, lampioni, fari): oltre alla diffusa di sempre, il riflesso di una superficie opaca
  void RE_Direct_Rilievo( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
    RE_Direct_Lambert( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    if (rilL > 0.01) {
      vec3 h = normalize(directLight.direction + geometryViewDir); float nl = saturate(dot(geometryNormal, directLight.direction)), nh = saturate(dot(geometryNormal, h)), lh = saturate(dot(directLight.direction, h)), r = clamp(rilR / rilF, 0.2, 1.0), a = r * r, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0;
      reflectedLight.directDiffuse += directLight.color * (nl * min(rilL, 1.0) * a2 * (0.04 + 0.96 * pow(1.0 - lh, 5.0)) / (PI * d * d * max(0.1, lh * lh) * (r + 0.5) * 4.0));
    }
  }
`;
// rappezzi: rettangoli più scuri nel verso della via, col bordo di bitume; rari, uno ogni tanti metri
const ASFALTO = `
  float rilCaso(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 rilAsfalto(vec3 c, vec2 w, vec2 dx, vec2 dy, float k, float peso){
    vec4 t = rilT(w, dx, dy, 0, 0.2475); vec2 v = vec2(0.8 * w.x + 0.6 * w.y, 0.8 * w.y - 0.6 * w.x) / vec2(9.0, 5.0), id = floor(v), f = fract(v), l = vec2(0.22 + 0.24 * rilCaso(id + 3.1), 0.16 + 0.26 * rilCaso(id + 8.7)), e = l - abs(f - 0.5); e *= vec2(9.0, 5.0);
    float b = min(e.x, e.y), aa = max(length(dx), length(dy)) * 0.5 + 0.004, q = step(rilCaso(id), 0.38) * smoothstep(-aa, aa, b), o = q * (1.0 - smoothstep(0.025, 0.025 + 2.0 * aa, b)) * clamp(0.03 / aa, 0.0, 1.0);
    c = mix(c, uAsf * t.r, k) * mix(1.0, 0.8, q * k) * mix(1.0, 0.72, o * k);
    rilPiu(vec3(t.y, 0.0, t.z) * 1.5, t.a - 0.17 - 0.08 * q, k * peso); rilL += k * peso; return c;
  }
`;
const LASTRICO = `
  vec3 lastricoR(vec2 w, vec2 dx, vec2 dy, float mf, float a, float d, float k, float peso){
    if (k <= 0.0) return lastrico(w, dx, dy, mf, a, d);
    int m = int(mf + 0.5); a = radians(a); if (m == 6 && d > 0.5) a += 0.7854; float c = cos(a), s = sin(a); mat2 R = mat2(c, -s, s, c); vec2 p = R * w;
    if (m == 2) { if (d < 0.66) m = 13; } else if (m == 6 || m == 8) { if (d < 0.5) m = 7; }
    else if (m == 14) { float l = fract(p.x / 11.0); m = d > 0.15 && d < 1.35 && l < 0.8 ? (d > 0.26 && d < 1.24 && l > 0.01 && l < 0.79 ? 12 : 15) : 3; }
    vec2 px = R * dx, py = R * dy; int L = m == 3 || m == 4 || m == 10 || m == 16 ? 1 : m == 9 || m == 11 || m == 17 ? 0 : m == 7 || m == 8 || m == 12 || m == 18 || m > 19 ? -1 : 2;
    if (L < 0) return trama(p, px, py, m);   // ciottoli, ghiaia e terra: restano come sono
    bool gira = L == 1; vec4 t = gira ? rilT(p.yx, px.yx, py.yx, 1, 0.5348) : rilT(p, px, py, L, L == 0 ? 0.2475 : 0.3333);   // i mattoncini a file dritte, di traverso alla via
    vec2 o = gira ? t.zy : t.yz; o = o * R; rilPiu(vec3(o.x, 0.0, o.y) * (L == 2 ? 2.2 : 1.7), t.a - (L == 1 ? 0.12 : L == 0 ? 0.12 : -0.12), k * peso); rilL += k * peso;
    vec3 n = L == 2 ? trama(p, px, py, m) * mix(1.0, t.r, 0.8) : textureLod(tLast, vec3(0.5, 0.5, float(m)), 8.0).rgb * mix(1.1, 1.06 * t.r, 0.82);   // il colore medio di prima, con la grana vera
    return k < 1.0 ? mix(trama(p, px, py, m), n, k) : n;
  }
`;
// muri e pezzi: vRm dice dove si è sulla faccia (lungo il muro e in su; sulle facce in piano est e sud) e da che parte guarda
const MURO = `
  bool rilPiano(){ return vRm.z > 1.5; }
  vec3 rilDir(vec2 o){ return rilPiano() ? vec3(o.x, 0.0, o.y) : vec3(vRm.z * o.x, o.y, vRm.w * o.x); }
  float rilVia(float a, float b){ return 1.0 - smoothstep(a, b, length(vViewPosition)); }
  float rilLum(vec3 c){ return dot(c, vec3(0.3, 0.6, 0.1)); }
  // un materiale delle scansioni: s ripetizioni al metro, forza del rilievo, tinta (quanto si vede il disegno), ru ruvidità in più, luce (luccica) e cielo (si specchia)
  vec3 rilPezzo(vec3 c, float k, int L, float s, float forza, float tinta, float ru, float luce, float cielo){
    k *= rilVia(20.0, 32.0); if (k <= 0.0) return c; bool gira = L == 5; vec2 p = gira ? vRm.yx : vRm.xy; vec4 t = rilT(p, dFdx(p), dFdy(p), L, s);
    rilPiu(rilDir(gira ? t.zy : t.yz) * forza, clamp(t.a + ru, 0.12, 1.0), k); rilL += luce * k; rilS += cielo * k; return c * mix(1.0, t.r, tinta * k);
  }
  // liscio e lucido, senza disegno: vernice, metallo, smalto
  void rilLiscio(float k, float ru, float luce, float cielo){ k *= rilVia(20.0, 32.0); rilPiu(vec3(0.0), ru, k); rilL += luce * k; rilS += cielo * k; }
  // rilievo ricavato da una quota h (metri) già disegnata: conci, coppi, doghe
  void rilOnda(float h, float k){
    k *= rilVia(14.0, 26.0); vec3 P = -vViewPosition, n = normalize(vNormal), a = dFdx(P), b = dFdy(P), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1), hx = dFdx(h), hy = dFdy(h);
    if (k <= 0.0 || abs(d) < 1e-12) return; vec3 g = (hx * r1 + hy * r2) / d; g *= min(1.0, 1.1 / max(length(g), 1e-4)); rilV -= g * k; rilF += k; rilR += 0.9 * k;
  }
  // intonaco: grana entro 28 metri; sporco (0 pulito, 1 molto) porta macchie larghe e, dove alto lo dice (sotto cornicioni e davanzali), qualche colatura
  vec3 rilMuro(vec3 c, float k, float sporco, float alto){
    vec2 p = vRm.xy, dx = dFdx(p), dy = dFdy(p); float v = k * rilVia(18.0, 28.0), g = 1.0;
    if (v > 0.0) { vec4 t = rilT(p, dx, dy, 3, 0.5); g = mix(1.0, t.r, (0.45 + 0.4 * sporco) * v); rilPiu(rilDir(t.yz), 0.9, v); }
    if (sporco * k > 0.01) { const float S = 0.1429; float m = textureGrad(tRil, vec3(p * S + 0.37, 3.0), dx * S, dy * S).a; c *= mix(vec3(1.0), vec3(0.62, 0.59, 0.54), k * sporco * (0.1 * m + 0.75 * alto * smoothstep(0.52, 0.86, m))); }
    return c * g;
  }
`;
// muri rilevati (gt81, js/muri.js): il materiale è quello della scheda, giunti e lastre stanno dove li disegna mMuro
const RILEVATI = `
  // una pendenza sul lato (lungo il muro, in su) nel mondo: verso dice da che parte crescono i metri
  vec3 mDir(vec2 o, float verso){ return vec3(-verso * vRm.z * o.x, o.y, -verso * vRm.w * o.x); }
  // rilievo di stecche, doghe e pannelli dell'atlante: dalla differenza col punto appena sopra
  float mPend(float n, vec2 u, vec2 dx, vec2 dy, float g){ vec3 m; return clamp((g - mCasella(n, u + vec2(0.0, 0.007), dx, dy, m).g) * 2.4, -0.9, 0.9); }
  // giunti: gli spigoli dei pezzi scendono verso la fuga, e ogni pezzo sta un filo storto
  void mGiunti(vec2 p, vec2 l, float z, float px, float forza, float storto, float k, float verso){
    k *= 1.0 - smoothstep(0.3, 1.1, px / min(l.x, l.y)); if (k <= 0.0) return; vec2 id = floor(p / l), f = p - id * l, a = vec2(z + px), o = -0.7 * (smoothstep(vec2(0.0), a, l - f) - smoothstep(vec2(0.0), a, f)); rilPiu(mDir(o * forza + storto * (vec2(h21(id * 0.37 + 1.7), h21(id * 0.41 + 5.3)) - 0.5), verso), 0.5, k);
  }
  vec3 mMacchie(vec3 c, float k, float sporco, float alto){ if (sporco * k <= 0.0) return c; vec2 p = vRm.xy; const float S = 0.1429; float m = textureGrad(tRil, vec3(p * S + 0.37, 3.0), dFdx(p) * S, dFdy(p) * S).a; return c * mix(vec3(1.0), vec3(0.62, 0.59, 0.54), k * sporco * (0.12 * m + 0.75 * alto * smoothstep(0.52, 0.86, m))); }
  vec3 mVero(vec3 c, float mat, vec2 P, float px, float k, float sporco, float alto, float verso){
    if (mat < 0.5) return rilMuro(c, k, sporco, alto);
    if (mat > 7.5) { c = rilMuro(c, k, sporco, alto); rilOnda(rilLum(mMuro(vec3(1.0), 8.0, P, px, 0.215)) * 0.028, k); return c; }   // graffiato: i solchi che si vedono
    if (mat < 1.5) { c = rilPezzo(c, k, 2, 0.6, 0.7, 0.4, -0.35, 0.7, 0.7); vec2 p = P; p.x += 0.3 * mod(floor(P.y / 0.4), 2.0); mGiunti(p, vec2(0.6, 0.4), 0.004, px, 0.55, 0.02, k, verso); }   // travertino levigato
    else if (mat < 2.5) { rilLiscio(k, 0.14, 1.0, 1.7); mGiunti(P, vec2(0.72, 1.02), 0.004, px, 0.5, 0.02, k, verso); }
    else if (mat < 3.5) { c = rilPezzo(c, k, 2, 1.1, 1.0, 0.5, 0.0, 0.0, 0.0); vec2 p = P; p.x += 0.13 * mod(floor(P.y / 0.075), 2.0); mGiunti(p, vec2(0.26, 0.075), 0.012, px, 1.25, 0.16, k, verso); }
    else if (mat < 4.5) { c = rilPezzo(c, k, 2, 0.7, 1.7, 0.8, 0.0, 0.0, 0.0); float r = floor(P.y / 0.32); vec2 p = P; p.x += 0.31 * mod(r, 2.0) + 0.13 * sin(r * 2.7); mGiunti(p, vec2(0.62, 0.32), 0.03, px, 1.2, 0.2, k, verso); }
    else if (mat < 5.5) { c = rilMuro(c, k, 0.0, 0.0); mGiunti(P + vec2(31.0, 0.0), vec2(6000.0, 0.46), 0.045, px, 1.6, 0.0, k, verso); }
    else if (mat < 6.5) { rilLiscio(k, 0.12, 1.0, 1.6); vec2 p = P; p.x += 0.1 * mod(floor(P.y / 0.1), 2.0); mGiunti(p, vec2(0.2, 0.1), 0.006, px, 0.9, 0.1, k, verso); }
    else { c = rilPezzo(c, k, 2, 0.3333, 1.6, 0.9, 0.0, 0.0, 0.0); mGiunti(P, vec2(2.4, 1.2), 0.008, px, 0.8, 0.0, k, verso); }
    return mMacchie(c, k, sporco, alto);
  }
`;
const cambia = (sh, L) => { for (const [a, b] of L) { const t = sh.fragmentShader.replace(a, () => b); if (t === sh.fragmentShader) console.error('rilievo: lo shader è cambiato', a.slice(0, 60)); sh.fragmentShader = t; } };
// il cielo che si specchia: chiaro in alto, le case scure in basso; di sbieco di più
const CIELO = `
  #if NUM_HEMI_LIGHTS > 0
  if (rilS > 0.01) { vec3 v = normalize(vViewPosition); float y = dot(reflect(-v, normal), mat3(viewMatrix) * vec3(0.0, 1.0, 0.0)), f = rilS * (0.04 + 0.96 * pow(1.0 - saturate(abs(dot(normal, v))), 5.0));
    reflectedLight.indirectDiffuse += mix(hemisphereLights[0].groundColor * 0.16, hemisphereLights[0].skyColor * 0.62, smoothstep(-0.12, 0.45, y)) * min(f, 0.8); }
  #endif
`;
const comune = (sh, u, extra, luc = LUCIDO) => {
  Object.assign(sh.uniforms, u);
  cambia(sh, [['#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + PARS + luc + extra], ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  if (rilF > 0.0) normal = normalize(normal + mat3(viewMatrix) * rilD + rilV);']]);
  // (gt92) il luccichio solo dal sole: scoppi e lampi (luci a punto) restano con la luce di sempre, e il programma è più corto
  if (luc) cambia(sh, [['#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 )', '#undef RE_Direct\n#define RE_Direct RE_Direct_Rilievo\n#if ( NUM_DIR_LIGHTS > 0 )')]]);
  if (extra.includes(MURO)) cambia(sh, [['#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + CIELO]]);
};
const varia = (sh) => {   // vRm: lungo il muro, quota, direzione del muro (2, 0: faccia in piano); vRk: dentro la piazza (1) o fuori (0)
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vRm; varying float vRk; uniform vec4 uRil;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec2 h = normalize(vec2(-normal.z, normal.x) + 1e-5); vRm = abs(normal.y) > 0.72 ? vec4(position.xz, 2.0, 0.0) : vec4(dot(position.xz, h), position.y, h); vec2 b = abs(position.xz - uRil.xy) - uRil.zw; vRk = 1.0 - smoothstep(-15.0, 0.0, max(b.x, b.y)); }');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRm; varying float vRk;');
};
const RK = 'float rk = vRk * (1.0 - smoothstep(38.0, 60.0, length(vViewPosition)));';
// un pezzo che sta tutto in poche righe: dopo che il colore è pronto (a), si passa di qui
const semplice = (a, fai) => (sh, u) => { comune(sh, u, MURO); cambia(sh, [[a, a + `\n  { ${RK} if (rk > 0.0) { ${fai} } }`]]); varia(sh); };
const TIPI = {
  terreno: (sh, u) => { comune(sh, u, ASFALTO + LASTRICO); cambia(sh, [
    ['vec3 asph = texture2D(tAsph, w * 0.17).rgb * 0.92;\n      #endif\n      if (a <', 'float rk = rilK(vWp); vec3 asph = vec3(0.0); if (rk < 1.0) asph = TRAMA(tAsph, 0.17).rgb * 0.92;\n      #endif\n      if (a <'],
    ['vec2 mt = matAt(vSuv); vec3 pave = lastrico(w, wdx, wdy, mt.x, mt.y, sp.g > 0.998 ? 9.0 : (sp.g - 0.5) * 2.4);', 'vec2 mt = matAt(vSuv); vec3 pave = lastricoR(w, wdx, wdy, mt.x, mt.y, sp.g > 0.998 ? 9.0 : (sp.g - 0.5) * 2.4, rk, p * (1.0 - a));'],
    ['// rappezzi e crepe larghi, a zone, che da lontano spariscono\n', '\n        if (rk > 0.0) asph = rilAsfalto(asph, w, wdx, wdy, rk, a * (1.0 - st));\n']]); },
  marciapiede: (sh, u) => { comune(sh, u, LASTRICO); cambia(sh, [['lastrico(wm, dFdx(wm), dFdy(wm), vMa.x, vMa.y, vMd);', 'lastricoR(wm, dFdx(wm), dFdy(wm), vMa.x, vMa.y, vMd, rilK(vWm), 1.0);']]); },
  facciata: (sh, u) => { comune(sh, u, MURO, ''); cambia(sh, [
    ['vec3 nGlow = vec3(0.0);', 'vec3 nGlow = vec3(0.0); float rilM = 1.0, rilG = 0.0, rilU = 0.0;'],
    ['col = mix(col, el, t.a);', `col = mix(col, el, t.a); rilM = 1.0 - t.a;
        if (vRk > 0.0 && t.a > 0.3 && length(vViewPosition) < 45.0) {   // vetri: si specchia il cielo; il resto (stecche, telai, serrande): rilievo dalla differenza col punto appena sopra
          rilG = t.a * (1.0 - tm) * (1.0 - smoothstep(0.08, 0.22, dot(t.rgb, vec3(0.3, 0.5, 0.2)))) * smoothstep(0.002, 0.012, t.b - t.r);
          if (rilG < 0.5) { float e = 1.5 / float(textureSize(tAtlas, 0).y); rilU = (t.g - textureGrad(tAtlas, auv + vec2(0.0, e), dx, dy).g) * t.a * (1.0 - rilG); }
        }`],
    ['vec3 gl = mix(vec3(0.075, 0.15, 0.18)', 'rilM = 0.0; vec3 gl = mix(vec3(0.075, 0.15, 0.18)'],
    ['diffuseColor.rgb = col;', `${RK} rk *= 1.0 - clamp(bal, 0.0, 1.0); if (rk > 0.0) {
        // più di metà dei palazzi è pulita, qualcuno è vissuto, uno su otto è sporco: lo dice il numero del palazzo, sempre lo stesso
        float hs = h21(vec2(sd * 1.31, sd * 0.47 + 5.0)), sp = hs < 0.56 ? 0.0 : hs < 0.87 ? 0.35 : 1.0, fy = fract(q.y), fx = abs(fract(q.x) - 0.5);
        float al = max(smoothstep(vTop - 0.9, vTop - 0.1, q.y), q.y > 1.0 ? (1.0 - smoothstep(0.2, 0.34, fx)) * (1.0 - smoothstep(0.02, 0.3, fy)) : 0.0);
        col = rilMuro(col, rk * rilM, sp, al) * mix(1.0, 0.9 - 0.08 * sp, rk * rilM * (1.0 - smoothstep(0.0, 0.18, q.y)));
        float kv = rk * rilVia(30.0, 45.0); rilPiu(vec3(0.0, clamp(rilU * 2.2, -0.9, 0.9), 0.0), 0.6, kv * step(rilM, 0.5));
        if (rilG > 0.0) { vec2 pz = vec2(floor(q.x * 2.0), floor(q.y)); rilD += rilG * kv * 0.05 * vec3(h21(pz + sd) - 0.5, h21(pz.yx + sd * 1.7) - 0.5, h21(pz + 3.3) - 0.5); rilR -= 0.42 * rilG * kv; rilS += 2.6 * rilG * kv; } }
      diffuseColor.rgb = col;`]]); varia(sh); },
  muro: (sh, u) => { comune(sh, u, MURO + RILEVATI); cambia(sh, [
    ['/*R0*/', `\n  ${RK} float kv = rk * rilVia(30.0, 45.0);`],
    ['/*R1*/', ' if (kv > 0.0) { rilPiu(mDir(vec2(0.0, mPend(9.0, u, dx * e, dy * e, t.g)), verso), 0.5, kv * c); rilL += 0.15 * kv * c; rilS += 0.3 * kv * c; }'],
    ['/*R2*/', `if (kv > 0.0 && tipo < 10.5 && casella > -0.5) {   // quel che non è vetro: portoni di legno, lamiera verniciata, telai
            float kp = kv * cop * fondo * (1.0 - m.g); bool legno = (casella == 12.0 || casella == 13.0) && vC.x < 15.5 && !alto, ferro = !alto && casella > 13.5 && casella < 22.5;
            if (casella < 31.5 && kp > 0.0) rilPiu(vec3(0.0, mPend(casella, u, gx, gy, m.r > 0.5 ? (el.g / max(tin.g, 0.02) - 0.03) / 1.6 : el.g), 0.0), ferro ? 0.32 : 0.42, kp); else rilPiu(vec3(0.0), 0.4, kp);
            if (legno) el = rilPezzo(el, kp, 5, 0.9, 1.1, 0.7, 0.0, 0.6, 0.4); else { rilL += (ferro ? 0.6 : 0.15) * kp; rilS += (ferro ? 0.9 : 0.4) * kp; } }`],
    ['/*R3*/', ` if (kv > 0.0) { float r = 1.0 - dentro; rilD *= r; rilR *= r; rilF *= r; rilL *= r; rilS *= r; rilPiu(vec3(0.0, mix(0.5, -0.8, f) * vic, 0.0), 0.5, kv * dentro * cop); rilL += 0.18 * kv * dentro * cop; rilS += 0.4 * kv * dentro * cop; }`],
    ['/*R4*/', `
    if (rk > 0.0) {
      if (mMu > 0.0) col = mVero(col, mat, P, px, rk * mMu, spo < 0.5 ? 0.0 : spo < 1.5 ? 0.18 : spo < 2.5 ? 0.5 : 1.0, alto ? smoothstep(cima - 0.9, cima - 0.1, P.y) : 0.0, verso);
      if (mVe * kv > 0.0) { vec2 pz = vec2(floor(P.x * 1.7), floor(P.y * 0.6)); float g = mVe * kv; rilPiu(0.05 * (vec3(h21(pz * 0.31 + seme * 0.01), h21(pz.yx * 0.37 + 1.7), h21(pz * 0.29 + 3.3)) - 0.5), 0.1, g); rilL += 0.3 * g; rilS += 1.7 * g; } }`]]); varia(sh); },
  muri: (sh, u) => { comune(sh, u, MURO); cambia(sh, [['if (vTr > 0.5) diffuseColor.rgb = trama(diffuseColor.rgb, trL);', `vec3 c0 = diffuseColor.rgb; if (vTr > 0.5) diffuseColor.rgb = trama(diffuseColor.rgb, trL);
  { ${RK} float k = floor(vTr + 0.004); if (rk > 0.0) { vec3 c = diffuseColor.rgb; float l0 = rilLum(c0);
      if (k < 0.5) {   // senza etichetta: le tinte molto scure sono ferro verniciato, il resto intonaco; in piano cemento
        if (l0 < 0.05) rilLiscio(rk, 0.45, 0.6, 0.6); else if (rilPiano()) c = rilPezzo(c, rk, 2, 0.3333, 1.4, 0.6, 0.0, 0.0, 0.0);
        else c = rilMuro(c, rk, 0.55 * smoothstep(0.62, 0.84, tn(vTp.xz * 0.05 + 3.1)), 0.5); }
      else if (k < 1.5 || k == 6.0) { if (!rilPiano()) { vec2 h = vRm.zw, p = vRm.xy, r = p / (k < 1.5 ? vec2(0.26, 0.075) : vec2(0.075, 0.24)), aa = fwidth(r); if (k < 1.5) r.x += 0.5 * mod(floor(r.y), 2.0); else r.y += 0.5 * mod(floor(r.x), 2.0) + 0.3 * th(vec2(floor(r.x), 2.0));
        vec2 f = fract(r), id = floor(r), z = k < 1.5 ? vec2(0.06, 0.18) : vec2(0.18, 0.06), o = smoothstep(vec2(0.0), z + aa, vec2(1.0) - f) - smoothstep(vec2(0.0), z + aa, f); o = -0.7 * o + 0.12 * (vec2(th(id + 1.7), th(id + 5.3)) - 0.5);   // i bordi scendono verso la fuga, e ogni pezzo sta un po' storto
        float kb = rk * (1.0 - smoothstep(0.3, 1.1, max(aa.x, aa.y))); rilPiu(vec3(h.x * o.x, o.y, h.y * o.x), k < 1.5 ? 0.62 : 0.3, kb); if (k > 1.5) { rilL += 0.8 * kb; rilS += 0.7 * kb; } } }
      else if (k < 4.5) { rilOnda(rilLum(c) / max(l0, 0.02) * (k == 4.0 ? 0.05 : 0.022), rk); if (k < 3.5) c = rilPezzo(c, rk, 2, 0.6, 1.2, 0.6, 0.0, 0.0, 0.0); }
      else if (k == 5.0) { float w = vRm.y / 0.11, a = fwidth(w), f = fract(w), kd = rk * (1.0 - smoothstep(0.35, 1.0, a)); if (!rilPiano()) rilPiu(vec3(0.0, 0.3 - 1.1 * (1.0 - smoothstep(0.05, 0.3 + a, f)), 0.0), 0.5, kd); rilL += 0.4 * kd; rilS += 0.3 * kd; }   // stecche inclinate verso l'alto, col labbro di sotto in ombra
      else if (k == 7.0) rilLiscio(rk, 0.15, 0.8, 1.2);
      else if (k == 10.0) c = rilPezzo(c, rk, 0, 0.2475, 1.5, 0.8, -0.17, 1.0, 0.0);
      else if (k == 12.0) rilLiscio(rk, 0.22, 1.0, 1.6);
      else if (k == 13.0) c = rilPezzo(c, rk, 5, 0.9, 1.3, 0.75, 0.0, 0.5, 0.3);
      else if (k == 14.0) rilLiscio(rk, 0.4, 0.9, 0.8);
      else if (k == 15.0) c = rilPezzo(c, rk, 4, 0.5549, 1.0, 0.8, 0.0, 0.7, 0.8);
      else if (k == 16.0 || k == 17.0) c = rilPezzo(c, rk, 2, 0.3333, 1.6, 0.8, 0.0, 0.0, 0.0);
      diffuseColor.rgb = c; } }`]]); varia(sh); },
  // portici: pilastri e architravi scuri di pietra levigata a lastre, volte e pareti chiare d'intonaco, soffitti di cemento
  portico: semplice('#include <color_fragment>', 'vec3 c = diffuseColor.rgb; diffuseColor.rgb = rilPiano() ? rilPezzo(c, rk, 2, 0.3333, 1.4, 0.6, 0.0, 0.0, 0.0) : rilLum(c) < 0.28 ? rilPezzo(c, rk, 4, 0.5549, 1.0, 0.85, -0.45, 0.7, 0.5) : rilMuro(c, rk, 0.0, 0.0);'),
  pavimento: semplice('#include <map_fragment>', 'diffuseColor.rgb = rilPezzo(diffuseColor.rgb, rk, 2, 0.3333, 0.5, 0.45, -0.25, 0.9, 0.2);'),
  // balconi: soletta e parapetti pieni d'intonaco, il resto (bacchette, correnti, griglie) ferro verniciato; le foglie restano come sono
  balcone: semplice('vColor.rgb * lu * 1.12, tb.g);', 'float rg = floor(vMapUv.y * 8.0); if (rg == 6.0 || rg == 2.0) diffuseColor.rgb = rilPezzo(diffuseColor.rgb, rk, 3, 0.5, 1.0, 0.7, 0.0, 0.0, 0.0); else if (rg < 6.0) rilLiscio(rk, 0.4, 0.8, 0.6);'),
  // arredo: le doghe marroni sono legno, il resto lamiera verniciata
  arredo: semplice('#include <map_fragment>', 'vec3 c = diffuseColor.rgb; if (c.r > 1.4 * c.g && c.r < 6.0 * c.g && c.g > 1.5 * c.b) diffuseColor.rgb = rilPezzo(c, rk, 5, 0.9, 1.2, 0.8, 0.0, 0.5, 0.3); else rilLiscio(rk, 0.38, 0.9, 0.8);'),
  tenda: semplice('#include <color_fragment>', 'diffuseColor.rgb = rilPezzo(diffuseColor.rgb, rk, 3, 2.6, 0.6, 0.6, 0.0, 0.0, 0.0);'),
  // strisce e segni a terra: la grana dell'asfalto passa sotto la vernice
  segni: semplice('#include <color_fragment>', 'diffuseColor.rgb = rilPezzo(diffuseColor.rgb, rk, 0, 0.2475, 1.3, 0.45, -0.25, 1.0, 0.0);'),
  tetto: semplice('#include <color_fragment>', 'rilOnda(rilLum(diffuseColor.rgb) / max(rilLum(vColor.rgb), 0.02) * 0.05, rk);'),
};

export class Rilievo {
  constructor(G) { this.G = G; this.on = false; this.pronto = false; this.no = ''; this.U = null; this.V = new Map(); this.S = new Map(); this.t = 0; }
  puo() { return this.G.OPT().q === 'high'; }
  // vero o falso se è riuscito; si può richiamare
  async accendi() {
    if (!this.puo()) return false; this.on = true; if (this.pronto) { this.passo(9); return true; }
    try {
      this.carico = this.carico || this.carica(); await this.carico; this.pronto = true; this.passo(9); if (this.G.VERS) this.G.VERS.rifai(); return true;
    } catch (e) { console.warn('materiali', e); this.carico = null; this.on = false; return false; }
  }
  async carica() {
    const A = new Uint8Array(Q * Q * 4 * N), cv = document.createElement('canvas'); cv.width = cv.height = Q * 2; const g = cv.getContext('2d', { willReadFrequently: true }), v = import.meta.url.split('?')[1] || '';
    for (let n = 0; n < N; n++) {
      const r = await fetch(`data/materiali/${n}.webp?${v}`); if (!r.ok) throw new Error('manca ' + n); const im = await createImageBitmap(await r.blob()); g.drawImage(im, 0, 0); im.close();
      for (let k = 0; k < 4; k++) { const D = g.getImageData((k & 1) * Q, (k >> 1) * Q, Q, Q).data; for (let i = 0, o = n * Q * Q * 4 + k; i < D.length; i += 4, o += 4) A[o] = D[i]; await new Promise((ok) => setTimeout(ok, 0)); }
    }
    cv.width = cv.height = 0; const t = new THREE.DataArrayTexture(A, Q, Q, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; };   // in memoria resta solo la copia della scheda
    this.U = { tRil: { value: t }, uRil: { value: new THREE.Vector4((ZONA.x0 + ZONA.x1) / 2, (ZONA.z0 + ZONA.z1) / 2, (ZONA.x1 - ZONA.x0) / 2, (ZONA.z1 - ZONA.z0) / 2) }, uAsf: { value: this.media(this.G.world.M.deckAsph.map.image) } };
    if (!this.guarda) { this.guarda = true; this.G.renderer.domElement.addEventListener('webglcontextrestored', () => { const on = this.on; this.spegni(); for (const m of this.V.values()) m.dispose(); this.V.clear(); this.pronto = false; this.carico = null; if (on) this.accendi(); }); }   // la scheda ha perso tutto (telefono in secondo piano): si riprendono i file
  }
  media(im) {   // colore medio (lineare) dell'asfalto di sempre
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 64, 64); const D = g.getImageData(0, 0, 64, 64).data, s = [0, 0, 0]; for (let i = 0; i < D.length; i += 4) for (let e = 0; e < 3; e++) s[e] += ((D[i + e] / 255) ** 2.2) * 0.92; return new THREE.Vector3(...s.map((v) => v / 4096));
  }
  gemello(m, k) {
    const c = m.clone(), chiave = 'ril-' + k; c.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); TIPI[k](sh, this.U); }; c.customProgramCacheKey = () => chiave; c.vero = m; if (this.G.VERS) this.G.VERS.segna(c); return c;
  }
  // materiali della città che hanno un gemello; alcuni nascono solo col primo portico o col primo balcone, quindi si riguarda ogni volta
  tipi() {
    const W = this.G.world, M = W.M, m = W.fac.mesh; for (const [b, k] of [[M.marciapiede, 'marciapiede'], [M.facade, 'facciata'], [M.muri, 'muro'], [M.vcolDS, 'muri'], [M.porWall, 'portico'], ...(M.porFloor || []).map((b) => [b, 'pavimento']), [W.fac.mat, 'balcone'], [M.shopSolid, 'tenda'], [M.decal, 'segni'], [M.roof, 'tetto']])
      if (b && !this.V.has(b)) this.V.set(b, this.gemello(b, k)); return m;
  }
  dato(o) { return Array.isArray(o.material) ? o.material[0] : o.material; }
  metti(o, m) { if (Array.isArray(o.material)) o.material = [m]; else o.material = m; }
  // mezza volta al secondo: i riquadri della zona che si sono caricati passano ai gemelli, a shader già pronti
  passo(dt) {
    if (!this.on || !this.pronto || (this.t += dt) < 0.5) return; this.t = 0; if (!this.puo()) { this.spegni(); return; } const G = this.G, W = G.world, C = G.camera.position; if (Math.max(ZONA.x0 - C.x, C.x - ZONA.x1, ZONA.z0 - C.z, C.z - ZONA.z1) > 260) { const f = W.fac.mesh, q = f && this.S.get(f); if (q) { this.metti(f, q.m.vero); this.S.delete(f); } return; }   // i balconi sono una mesh sola per tutta la città: lontano dalla zona tornano quelli di sempre
    const L = [], cerca = (o, t) => { let b = o.isMesh && this.dato(o); if (b && b.name === 'arredo' && !b.vero && !this.V.has(b)) this.V.set(b, this.gemello(b, 'arredo')); const m = b && this.V.get(b); if (m) L.push([o, m, t]); };
    const fac = this.tipi(); if (fac) cerca(fac, null);
    const lon = (t) => { const x = W.x0 + t.i * W.TILE, z = W.z0 + t.j * W.TILE; return Math.hypot(Math.max(0, x - C.x, C.x - x - W.TILE), Math.max(0, z - C.z, C.z - z - W.TILE), Math.max(0, C.y - 60)); };   // (gt92) il pezzo in più non si vede oltre i 60 metri: i riquadri più lontani tengono il loro materiale, che costa meno
    for (const t of W.tiles.values()) {
      if (!t.ready || !t.group || !t.d && !t.tmat || lon(t) > (t._ril ? 80 : 68)) { if (t._ril) t._ril = false; continue; } t._ril = true; const x = W.x0 + t.i * W.TILE, z = W.z0 + t.j * W.TILE; if (x > ZONA.x1 || x + W.TILE < ZONA.x0 || z > ZONA.z1 || z + W.TILE < ZONA.z0) continue;
      if (t.tmat && !this.V.has(t.tmat)) { const m = this.gemello(t.tmat, 'terreno'), b = t.tmat; this.V.set(b, m); b.addEventListener('dispose', () => { this.V.delete(b); m.dispose(); }); }
      t.group.traverse((o) => cerca(o, t));
    }
    for (const [o, q] of this.S) if (q.t ? W.tiles.get(q.t.k) !== q.t || !o.parent : o !== fac) this.S.delete(o); else if (q.t && !q.t._ril) { if (this.dato(o) === q.m) this.metti(o, q.m.vero); this.S.delete(o); }   // riquadri scaricati, o rimasti indietro
    if (!L.length || this.compila) return; const S = new THREE.Scene(); for (const [o, m] of L) { const p = new THREE.Mesh(o.geometry, m); p.receiveShadow = o.receiveShadow; S.add(p); }
    this.compila = true; const via = () => { this.compila = false; if (!this.on) return; for (const [o, m, t] of L) if (this.dato(o) === m.vero && (!t || W.tiles.get(t.k) === t)) { this.metti(o, m); this.S.set(o, { m, t }); } G.ST.ridisegna = true; }; G.renderer.compileAsync(S, G.camera, G.scene).then(via, via);
  }
  posati() { return this.pronto && !this.compila && this.S.size > 0; }
  spegni() { this.on = false; for (const [o, q] of this.S) if (this.dato(o) === q.m) this.metti(o, q.m.vero); this.S.clear(); this.G.ST.ridisegna = true; }
}
