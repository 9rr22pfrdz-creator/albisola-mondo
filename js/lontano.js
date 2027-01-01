// Mondo lontano (gt60): tutto quello che si vede oltre i riquadri costruiti. I dati li fa tools/lontano.py dagli stessi riquadri di
// data/t e gli shader sono quelli del mondo vicino (js/world.js makeMaterials, con LONTANO definito): colori, finestre, tetti e strade
// hanno una fonte sola, quindi quando un riquadro vero prende il posto di quello lontano la differenza è solo il dettaglio.
//   suolo      terreno a 20 m con le superfici di data/suolo.webp, a pezzi di 2 km (si disegnano solo quelli in vista)
//   muri       le facciate dei palazzi, con lo stesso atlante; tetti, ponti e moli in una seconda mesh a tinta unita
//   alberi     un punto per albero, tondo come la sua chioma (data/alberi.bin, scaricato a gioco avviato); aloni dei lampioni di sera
// Passaggio: segna(i, j, true) fa sparire il riquadro lontano a retino in mezzo secondo sopra quello vero già pronto (this.data, un byte per
// riquadro: 0 si vede, 255 non c'è più). Le mesh gemelle che sfumano si disegnano solo in quel mezzo secondo: il resto del tempo niente discard.
import * as THREE from 'three';
import { ARIA, ARIA_VELO } from './aria.js?v=gt102';
import { DN } from './daynight.js?v=gt102';
import { soloScheda } from './leggera.js?v=gt102';
import { lontani, senzaDi, corpiDi, sgombra } from './luoghi.js?v=gt102';
import { chiomaDi, SPECIE } from './alberi.js?v=gt102';
import { seme } from './facciate.js?v=gt102';
import { scomprimi } from './comprimi.js?v=gt102';

const SFUMA = 450, PX = 10, PZ = 9, AP = 5;   // ms di passaggio; riquadri per pezzo (terreno e palazzi, alberi)
const crcT = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c; } return t; })();
const TIPI = { '<u4': Uint32Array, '<i2': Int16Array, '<u2': Uint16Array, '<f4': Float32Array, u1: Uint8Array };
// retino 4x4 (soglie 1/32 … 31/32): m = quanto è già sparito il lontano
const RETINO = `
float retino(vec2 p) { vec2 q = floor(mod(p, 4.0)), a = floor(q * 0.5), b = q - 2.0 * a; float hi = mod(a.x * 2.0 + a.y * 3.0, 4.0), lo = mod(b.x * 2.0 + b.y * 3.0, 4.0); return (lo * 4.0 + hi + 0.5) / 16.0; }
`;

// legge data/lontano.bin: { step, nx, nz, h, b (palazzi, per chi vola: js/quota.js), S (sezioni) }
export async function leggiLontano(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('lontano.bin ' + r.status);
  const buf = await scomprimi(await r.arrayBuffer()), n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), S = {};
  for (const k in H.sez) { const [t, off, cnt] = H.sez[k]; S[k] = new TIPI[t](buf, 4 + n + off, cnt); }
  const F = { step: H.step, nx: H.nx, nz: H.nz, S, H, h: S.h }; let b = null;
  Object.defineProperty(F, 'b', { get: () => b || (b = [...palazzi(F)].map((p) => [p.r, p.y0, p.y1 + (p.fl & 1 ? 0.7 : 0.8), p.c, p.rc, p.i, p.j])) });
  return F;
}
function* palazzi(F) {
  const { bf, bid, bc, bn, ring, edge } = F.S; let e = 0, v = 0, t = 0;
  for (let q = 0; q < bid.length; q++) {
    const f = q * 6, n = q * 8, c = q * 4, x0 = bf[f], z0 = bf[f + 1], W = bf[f + 2], m = bn[n + 2], r = new Array(m * 2);
    for (let k = 0; k < m; k++) { r[k * 2] = x0 + ring[(e + k) * 2] / 255 * W; r[k * 2 + 1] = z0 + ring[(e + k) * 2 + 1] / 255 * W; }
    yield { r, x0, z0, W, y0: bf[f + 3], y1: bf[f + 4], fh: bf[f + 5], id: bid[q], c: bc[c], g: bc[c + 1], s: bc[c + 2], rc: bc[c + 3], i: bn[n], j: bn[n + 1], nv: bn[n + 3], nt: bn[n + 4], u: bn[n + 5], fl: bn[n + 6], seed: bn[n + 7], e, v, t, edge };
    e += m; v += bn[n + 3]; t += bn[n + 4];
  }
}
// colore medio (lineare) di una trama fatta su canvas
function media(tex) {
  const c = tex.image, g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, o = [0, 0, 0], L = new Float32Array(256); let n = 0;
  for (let i = 0; i < 256; i++) L[i] = i < 10.3 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4;
  for (let i = 0; i < d.length; i += 20) { o[0] += L[d[i]]; o[1] += L[d[i + 1]]; o[2] += L[d[i + 2]]; n++; }
  return o.map((v) => v / n);
}
const byte = (l) => l.map((v) => Math.max(0, Math.min(255, Math.round(v ** (1 / 2.2) * 255))));   // da lineare al byte che lo shader rialza a 2.2

// lista che cresce, scritta direttamente in memoria compatta: spazio(n) fa posto a n valori e dice da dove cominciano
class Lista { constructor(T, n) { this.a = new T(n); this.n = 0; } spazio(k) { const o = this.n; this.n += k; if (this.n > this.a.length) { const b = new this.a.constructor(Math.max(this.n, this.a.length * 2)); b.set(this.a); this.a = b; } return o; } push(...v) { let o = this.spazio(v.length); for (const x of v) this.a[o++] = x; } fine() { return this.a.slice(0, this.n); } }

export class Lontano {
  constructor(world, F, V, q) {
    this.w = world; this.scene = world.scene; this.V = V; this.q = q; this.data = world.maskData; this.tex = world.maskTex; this.vive = new Map(); this.pezzi = []; this.boschi = [];
    const { ntx, ntz, TILE, x0, z0 } = world;
    this.u = { tMask: { value: world.maskTex }, wBox: { value: new THREE.Vector4(x0, z0, ntx * TILE, ntz * TILE) }, nt: { value: new THREE.Vector2(ntx, ntz) }, uAlza: { value: 0 } };
    this.suolo(F); this.edifici(F); this.lampioni(F);
  }
  img(f, srgb, extra = {}) { const t = new THREE.TextureLoader().load(`data/${f}?v=${this.V}`); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return Object.assign(t, extra); }
  // ---- terreno
  suolo(F) {
    const W = this.w, { nx, nz, h, step: s } = F, u = this.u, B = W.M.terrainBase, g = {};
    const m = B.clone(); m.vertexColors = false; m.defines = { LONTANO: 1 }; m.userData.bucato = true;
    // (gt90) l'immagine più grande del gioco: a 16 bit per punto invece di 32 sono 44 MB in meno, e i suoi canali sono soglie, non colori
    const tS = this.img('suolo.webp', false, { format: THREE.RGBFormat, type: 'UNSIGNED_SHORT_5_6_5', internalFormat: 'RGB565' }), src = `data/suolo.webp?v=${this.V}`; soloScheda(tS, () => { const im = new Image(); im.onload = () => { tS.image = im; tS.needsUpdate = true; }; im.src = src; });
    const tB = this.img('fondo.jpg', true), tL = this.img('luci.png', false, { anisotropy: 1 }), uFine = this.uFine = { value: { low: 900, mid: 1300, high: 1700 }[this.q] || 1300 };
    const acqua = {}; if (W.M.river && W.M.river.userData.wet) { const f = { uniforms: {}, vertexShader: '', fragmentShader: '' }; W.M.river.onBeforeCompile(f); for (const k of ['uHor', 'uTop', 'uTint']) acqua[k] = f.uniforms[k]; }   // i colori del cielo di js/mare.js
    m.onBeforeCompile = (sh, r) => {
      B.onBeforeCompile(sh, r); Object.assign(sh.uniforms, u, acqua, { tBase: { value: tB }, tLuci: { value: tL }, uLampK: DN.u.uLampK, uLevel: DN.u.uLevel, uFine }); sh.uniforms.tSplat.value = tS;
      const tn = this.chiome().tinta, f3 = (v) => [v.x, v.y, v.z].map((q) => q.toFixed(4)).join(', ');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMask, tLuci; uniform vec4 wBox; uniform float uLampK, uLevel, uFine;' + (acqua.uHor ? '\nuniform vec3 uHor, uTop, uTint;' : '') + RETINO)
        .replace('void main() {', 'void main() {\n float mk = texture2D(tMask, (vWp.xz - wBox.xy) / wBox.zw).r; if (mk > 0.0 && mk > retino(gl_FragCoord.xy)) discard;').replace(/^/, `#define BOSCO_A ${f3(tn[4])}\n#define BOSCO_B ${f3(tn[6])}\n`)
        // oltre uFine gli alberi non sono più punti ma una tinta: quanto coprono dipende da quanto di sbieco si guarda (G quanto sono fitti, B dal pino all'olivo)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec3 lu = texture2D(tLuci, vSuv).rgb; { vec3 oc = cameraPosition - vWp; float d = length(oc), f = smoothstep(uFine * 0.6, uFine, d);
            if (f > 0.0 && lu.g > 0.0) { float cop = (1.0 - exp(-lu.g * 2.0 / max(0.12, dot(normal, normalize(vViewPosition))))) * f; vec3 al = mix(vec3(BOSCO_A), vec3(BOSCO_B), lu.b); diffuseColor.rgb = mix(diffuseColor.rgb, al, cop); totalEmissiveRadiance += al * (0.5 * uLevel * cop); } }`)
        // torrenti (si riconoscono dal fondo: blu senza rosso): lo stesso specchio di cielo e la stessa tinta che cambia con la distanza dell'acqua vera (js/mare.js wet), se no a metà fiume c'era un gradino
        .replace('#include <opaque_fragment>', acqua.uHor ? `{ float ac = (1.0 - smoothstep(0.25, 0.5, vColor.r / max(vColor.b, 1e-3))) * smoothstep(-0.3, 0.1, vWp.y); if (ac > 0.0) { vec3 wv = cameraPosition - vWp; float lon = smoothstep(60.0, 380.0, length(wv)), up = clamp(normalize(wv).y, 0.05, 1.0), q = 1.0 - up, F = (0.03 + 0.42 * q * q * q * q) * (1.0 - 0.75 * lon); const vec3 TT = vec3(0.55, 0.94, 0.9);
          outgoingLight = mix(outgoingLight, mix(outgoingLight / TT, mix(uHor, uTop, sqrt(up)) * uTint, F) * mix(vec3(1.0), TT, lon), ac); } }\n#include <opaque_fragment>` : '#include <opaque_fragment>')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse += vec3(1.0, 0.6, 0.26) * (lu.r * 8.0 * uLuceM.w * (1.0 - clamp((490000.0 - dot(geometryPosition, geometryPosition)) * 7.7e-6, 0.0, 1.0))) * BRDF_Lambert(material.diffuseColor);');   // (gt91) oltre 600-700 m la luce dei lampioni viene da qui, più vicino dalla trama di js/luce.js
    };
    m.customProgramCacheKey = () => 'suoloLontano';
    // normali dalle differenze centrali, uguali di qua e di là dai pezzi
    const alt = (i, j) => h[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))] / 10;
    const cx = PX * Math.round(W.TILE / s), cz = PZ * Math.round(W.TILE / s);
    for (let j0 = 0; j0 < nz - 1; j0 += cz) for (let i0 = 0; i0 < nx - 1; i0 += cx) {
      const a = Math.min(cx, nx - 1 - i0), b = Math.min(cz, nz - 1 - j0), k = a + '_' + b, pos = new Float32Array((a + 1) * (b + 1) * 3), nor = new Int16Array((a + 1) * (b + 1) * 4); let q = 0, top = -99;
      for (let j = j0; j <= j0 + b; j++) for (let i = i0; i <= i0 + a; i++, q++) {
        const y = alt(i, j); top = Math.max(top, y); pos[q * 3] = W.x0 + i * s; pos[q * 3 + 1] = y < -0.3 ? y - 0.5 : y - 0.25; pos[q * 3 + 2] = W.z0 + j * s;
        const X = alt(i - 1, j) - alt(i + 1, j), Z = alt(i, j - 1) - alt(i, j + 1), l = 32767 / Math.hypot(X, 2 * s, Z); nor[q * 4] = X * l; nor[q * 4 + 1] = 2 * s * l; nor[q * 4 + 2] = Z * l;
      }
      if (!g[k]) { const I = new Uint16Array(a * b * 6); let e = 0; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = j * (a + 1) + i, t = p + a + 1; I[e++] = p; I[e++] = t; I[e++] = p + 1; I[e++] = p + 1; I[e++] = t; I[e++] = t + 1; } g[k] = new THREE.BufferAttribute(I, 1); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); G.setIndex(g[k]); G.computeBoundingSphere();
      const M = new THREE.Mesh(G, m); M.name = 'suolo lontano'; M.matrixAutoUpdate = false; this.scene.add(M); this.w.inFila(M);
    }
  }
  // materiali dei palazzi: quello di sempre (toglie i riquadri appena cominciano a sfumare) e il gemello che si vede solo mentre sfumano
  materiali(base, prima, chiave) {
    const u = this.u, fa = (sf) => {
      const m = base.clone(); if (sf) { m.defines = { ...(m.defines || {}), SFUMA: 1 }; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; }
      m.onBeforeCompile = (sh, r) => {
        prima(sh, r); Object.assign(sh.uniforms, u);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMask; uniform vec2 nt;\n#ifdef SFUMA\nvarying float vMk;\n#endif')
          .replace('#include <project_vertex>', `#include <project_vertex>
          float mk = texture2D(tMask, (casella() + 0.5) / nt).r;
          #ifdef SFUMA
          vMk = mk; if (mk <= 0.0 || mk >= 1.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
          #else
          if (mk > 0.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
          #endif`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#ifdef SFUMA\nvarying float vMk;' + RETINO + '#endif').replace('void main() {', 'void main() {\n#ifdef SFUMA\n if (vMk > retino(gl_FragCoord.xy)) discard;\n#endif');
      };
      m.customProgramCacheKey = () => chiave + (sf ? 'S' : ''); return m;
    };
    return [fa(false), fa(true)];
  }
  edifici(F) {
    const W = this.w, S = F.S, P = new Map(), M = W.M;
    // un pezzo: muri (v = vertici) e tinte unite
    const pezzo = (i, j) => { const k = Math.floor(i / PX) + '_' + Math.floor(j / PZ); let p = P.get(k); if (!p) P.set(k, (p = { v: 0, w: 0, pos: new Lista(Float32Array, 6e4), nor: new Lista(Int8Array, 6e4), uv: new Lista(Float32Array, 4e4), inf: new Lista(Int16Array, 6e4), cw: new Lista(Uint8Array, 6e4), cg: new Lista(Uint8Array, 6e4), cs: new Lista(Uint8Array, 6e4), ix: new Lista(Uint32Array, 6e4), tp: new Lista(Float32Array, 4e4), tc: new Lista(Uint8Array, 4e4), tt: new Lista(Uint8Array, 4e4), ti: new Lista(Uint32Array, 6e4) })); return p; };
    const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255, 255];
    // lato di muro: a e b in ordine antiorario visti da fuori (normale ox, oz)
    const muro = (p, a, b, y0, y1, ox, oz, u0, u1, v0, v1, inf, cw, cg, cs) => {
      const v = p.v; p.v += 4; let o = p.pos.spazio(12); const P = p.pos.a; P[o] = P[o + 9] = a[0]; P[o + 2] = P[o + 11] = a[1]; P[o + 3] = P[o + 6] = b[0]; P[o + 5] = P[o + 8] = b[1]; P[o + 1] = P[o + 4] = y0; P[o + 7] = P[o + 10] = y1;
      o = p.uv.spazio(8); const U = p.uv.a; U[o] = U[o + 6] = u0; U[o + 2] = U[o + 4] = u1; U[o + 1] = U[o + 3] = v0; U[o + 5] = U[o + 7] = v1;
      o = p.ix.spazio(6); const I = p.ix.a; I[o] = I[o + 3] = v; I[o + 1] = v + 1; I[o + 2] = I[o + 4] = v + 2; I[o + 5] = v + 3;
      o = p.nor.spazio(16); p.inf.spazio(16); p.cw.spazio(16); p.cg.spazio(16); p.cs.spazio(16); const N = p.nor.a, F = p.inf.a, W1 = p.cw.a, G1 = p.cg.a, S1 = p.cs.a, nx = Math.round(ox * 127), nz = Math.round(oz * 127);
      for (const e = o + 16; o < e; o += 4) { N[o] = nx; N[o + 2] = nz; for (let k = 0; k < 4; k++) { F[o + k] = inf[k]; W1[o + k] = cw[k]; G1[o + k] = cg[k]; S1[o + k] = cs[k]; } }
    };
    const punto = (p, x, y, z, c, i, j) => { let o = p.tp.spazio(3); const P = p.tp.a; P[o] = x; P[o + 1] = y; P[o + 2] = z; o = p.tc.spazio(4); p.tt.spazio(4); const C = p.tc.a, T = p.tt.a; for (let k = 0; k < 4; k++) C[o + k] = c[k]; T[o] = i; T[o + 1] = j; return p.w++; };
    const piano = (p, r, y, c, i, j) => { const pts = []; for (let q = 0; q < r.length; q += 2) pts.push(new THREE.Vector2(r[q], r[q + 1])); const b = p.w; for (const v of pts) punto(p, v.x, y, v.y, c, i, j); for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) p.ti.push(b + t[0], b + t[1], b + t[2]); };
    const kT = media(M.roof.map), rl = (c) => { const v = rgb(c); for (let e = 0; e < 3; e++) v[e] = Math.round(v[e] * kT[e] ** (1 / 2.2)); return v; };   // tetto: tinta del palazzo per la media delle tegole
    const strisce = (p, r, y0, y1, ge, o, i, j, lati) => {   // tutti i muri di una pianta
      const n = r.length / 2; let A = 0; for (let q = 0; q < n; q++) { const k = (q + 1) % n; A += r[q * 2] * r[k * 2 + 1] - r[k * 2] * r[q * 2 + 1]; } const sg = A > 0 ? 1 : -1, cw = rgb(o.c), cg = rgb(o.g), cs = rgb(o.s);
      for (let q = 0; q < n; q++) {
        const k = (q + 1) % n, a = [r[q * 2], r[q * 2 + 1]], b = [r[k * 2], r[k * 2 + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), L_ = lati ? lati(q) : null; if (L < 0.05 || (L_ && L_.via)) continue;
        const ox = sg * dz / L, oz = -sg * dx / L, nb = Math.max(1, Math.round(L / (o.nb || 3.3))), g = L_ ? L_.ge : ge, yb = L_ && L_.yb !== undefined ? L_.yb : y0, sw = !(ox * -dz + oz * dx > 0), u = (o.u !== 8 && L < 2.2) || (L_ && L_.cieco) ? 7 : o.u;
        muro(p, sw ? b : a, sw ? a : b, yb, y1, ox, oz, sw ? nb : 0, sw ? 0 : nb, (yb - g) / o.fh + (o.v0 || 0), (y1 - g) / o.fh + (o.v0 || 0), [u + 16 * (L_ ? L_.gf : 0), i + 64 * j, Math.round(((o.yT ?? y1) - g) / o.fh * 500 + (o.v0 || 0) * 500), seme(o.seed, nb, q)], cw, cg, cs);
      }
    };
    for (const b of palazzi(F)) {
      const { i, j } = b, p = pezzo(i, j), e0 = [b.r, b.y0, b.y1 + (b.fl & 1 ? 0.7 : 0.8), b.c, b.rc, i, j], lo = lontani([e0]);
      if (lo.length !== 1 || lo[0] !== e0) {   // luogo simbolo coi volumi suoi (js/luoghi.js)
        for (const [r, y0, y1, c, rc, , , u = 1] of lo) if (lo.length > 1 || r !== b.r) { strisce(p, r, y0, y1, y0, { c, g: c, s: 0x5b6468, u, fh: 3.2, seed: b.seed }, i, j); piano(p, r, y1, rl(rc), i, j); }
          else { b.c = b.g = c; b.rc = rc; b.y1 = y1 - (b.fl & 1 ? 0.7 : 0.8); }
        if (lo.length > 1 || lo[0][0] !== b.r) continue;
      }
      const L = this.luogo(b.id); let corpi = null;
      if (L) { const o = { ...b, id: L, rv: [], ed: b.r.filter((_, q) => q % 2).map((_, q) => [b.edge[(b.e + q) * 2 + 1] & 7, 0, 0]) }; try { senzaDi(o); Object.assign(b, { c: o.c, g: o.g, s: o.s, u: o.u, fh: o.fh, rc: o.rc, ed: o.ed }); corpi = corpiDi(o); } catch (e) { console.warn('lontano', L, e.message); } }
      if (corpi) for (const w of corpi) { const r = w.r.flat(); strisce(p, r, w.y0, w.y1, w.y0, { c: w.c, g: w.g ?? w.c, s: w.s ?? 0x5b6468, u: w.u, fh: w.fh, nb: w.nb, v0: w.v0, seed: w.seed ?? b.seed }, i, j, w.lati ? (q) => ({ via: !w.lati.includes(q), ge: w.y0, gf: 0 }) : null); piano(p, r, w.y1, rl(b.rc), i, j); }
      const E = b.edge, flat = b.fl & 1, yt = b.y1 + (flat && !(b.fl & 2) ? 0.7 : 0);
      strisce(p, b.r, b.fl & 4 ? b.y0 : b.y0 - 0.4, yt, b.y0, { c: b.c, g: b.g, s: b.s, u: b.u, fh: b.fh, seed: b.seed, yT: b.y1 }, i, j, (q) => { const k = (b.e + q) * 2, ge = b.y0 + (E[k] - 40) / 10, f = E[k + 1]; return { ge, gf: b.ed ? b.ed[q][0] & 7 : f & 7, via: f & 8, cieco: f & 16, yb: f & 16 ? Math.min(ge, b.y0) - 0.4 : undefined }; });
      const c = rl(b.rc), v0 = p.w; for (let q = 0; q < b.nv; q++) { const k = (b.v + q) * 3; punto(p, b.x0 + S.rv[k] / 255 * b.W, b.y1 - 0.1 + S.rv[k + 1] / 20, b.z0 + S.rv[k + 2] / 255 * b.W, c, i, j); }
      { let o = p.ti.spazio(b.nt * 3); const I = p.ti.a; for (let q = b.t * 3; q < (b.t + b.nt) * 3; q++) I[o++] = v0 + S.ri[q]; }
    }
    // ponti: impalcato (asfalto e cordoli), fianchi coi parapetti, sotto, piloni
    const asf = media(M.deckAsph.map).map((v) => v * 0.92), cem = new THREE.Color('#8f8c86').toArray(), kc = [...byte(cem), 255]; let o = 0;
    for (let q = 0; q * 6 < S.brn.length; q++) {
      const [i, j, m, , f, np] = S.brn.subarray(q * 6, q * 6 + 6), [w, sl] = S.brf.subarray(q * 2, q * 2 + 2), p = pezzo(i, j), hw = w / 2 + (f & 1 ? 0.6 : 0.8), A = S.brp.subarray(o, o + m * 3), I = S.brp.subarray(o + m * 3, o + (m + np) * 3); o += (m + np) * 3;
      const kt = f & 1 ? kc : [...byte(asf.map((v, e) => v * w / 2 / hw + cem[e] * (1 - w / 2 / hw))), 255]; let pr = null;
      for (let k = 0; k < m; k++) {
        const a = Math.max(0, k - 1), b = Math.min(m - 1, k + 1), dx = A[b * 3] - A[a * 3], dz = A[b * 3 + 2] - A[a * 3 + 2], l = hw / (Math.hypot(dx, dz) || 1), nx = -dz * l, nz = dx * l, x = A[k * 3], y = A[k * 3 + 1], z = A[k * 3 + 2], h = 0.95;
        const c = [[x - nx, y, z - nz, kt], [x + nx, y, z + nz, kt], [x - nx, y + h, z - nz, kc], [x - nx, y - sl, z - nz, kc], [x + nx, y + h, z + nz, kc], [x + nx, y - sl, z + nz, kc]].map((v) => punto(p, v[0], v[1], v[2], v[3], i, j));
        if (pr) for (const [d, e] of [[0, 1], [2, 3], [4, 5], [3, 5]]) p.ti.push(pr[d], c[d], c[e], pr[d], c[e], pr[e]);
        pr = c;
      }
      const s = sl < 0.9 ? 0.4 : f & 1 ? 1.1 : 0.8;
      for (let k = 0; k < np; k++) { const x = I[k * 3], y = I[k * 3 + 1] - sl, z = I[k * 3 + 2], g = W.farHeight(x, z) - 3, v = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([a, b]) => [punto(p, x + a, g, z + b, kc, i, j), punto(p, x + a, y, z + b, kc, i, j)]); for (let e = 0; e < 4; e++) { const n = v[(e + 1) % 4]; p.ti.push(v[e][0], n[0], n[1], v[e][0], n[1], v[e][1]); } }
    }
    // moli e scogliere (stesse tinte di molo() in js/world.js)
    o = 0;
    for (let q = 0; q * 6 < S.pin.length; q++) {
      const [i, j, kd, nr, nt] = S.pin.subarray(q * 6, q * 6 + 5), R = S.pip.subarray(o, o + nr), t = S.pip.subarray(o + nr, o + nr + nt), p = pezzo(i, j), top = kd ? 0.9 : 1.3, n = nr / 2, c = [...byte(kd ? [0.27, 0.245, 0.205] : [0.48, 0.445, 0.37]), 255]; o += nr + nt;
      let v = p.w; for (let k = 0; k < nt; k += 2) punto(p, t[k], top, t[k + 1], c, i, j); for (let k = 0; k < nt / 2; k++) p.ti.push(v + k);
      v = p.w; for (let k = 0; k < n; k++) { punto(p, R[k * 2], -3, R[k * 2 + 1], c, i, j); punto(p, R[k * 2], top, R[k * 2 + 1], c, i, j); } for (let k = 0; k < n; k++) { const a = v + k * 2, b = v + (k + 1) % n * 2; p.ti.push(a, b, b + 1, a, b + 1, a + 1); }
    }
    // complessi su più livelli (js/complesso.js): triangoli già pronti, a tinta unita; asfalto, cemento e lastre prendono la media della loro trama
    if (S.cxc && S.cxc.length) {
      const chiaro = [2.1, 2.02, 1.86], am = media(M.deckAsph.map), trame = [null, asf, am.map((v, e) => v * chiaro[e]), media(M.swGrey.map)].map((c) => c && [...byte(c), 255]);
      for (let q = 0; q * 6 < S.cxc.length; q++) { const c = S.cxc.subarray(q * 6, q * 6 + 6), p = pezzo(c[0], c[1]), col = trame[c[5]] || [c[2], c[3], c[4], 255]; for (let k = 0; k < 3; k++) p.ti.push(punto(p, S.cxp[q * 9 + k * 3], S.cxp[q * 9 + k * 3 + 1], S.cxp[q * 9 + k * 3 + 2], col, c[0], c[1])); }
    }
    // stesso shader delle facciate vicine, coi dati in forma compatta
    const FA = M.facade, mm = this.materiali(FA, (sh, r) => {
      FA.onBeforeCompile(sh, r);
      const v0 = sh.vertexShader; sh.vertexShader = v0.replace('vF = fuv; vI = finfo; vCw = cwall; vCg = cgf; vCs = csh; vCn = csign;', 'vF = fuv; { float gf = floor(finfo.x / 16.0 + 0.001); vI = vec4(finfo.x - gf * 16.0, gf, finfo.z * 0.002, finfo.w); } vCw = pow(cwall, vec3(2.2)); vCg = pow(cgf, vec3(2.2)); vCs = pow(csh, vec3(2.2)); vCn = vec3(0.021, 0.108, 0.342);')
        .replace('varying vec2 vF;', 'vec2 casella() { float j = floor(finfo.y / 64.0 + 0.001); return vec2(finfo.y - j * 64.0, j); }\n varying vec2 vF;');
      if (!sh.vertexShader.includes('casella') || !sh.vertexShader.includes('vCw = pow')) console.error('lontano: lo shader delle facciate (js/world.js) è cambiato, vanno aggiornate le sostituzioni in js/lontano.js');
    }, 'facciataLontana');
    const TB = new THREE.MeshLambertMaterial({ flatShading: true, side: THREE.DoubleSide }), mt = this.materiali(TB, (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tin, cas; varying vec3 vTin; vec2 casella() { return cas.xy; }').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTin = pow(tin.rgb, vec3(2.2));');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTin;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTin;');
    }, 'tintaLontana');
    const metti = (k, G, mat, nome) => {
      G.computeBoundingSphere(); const a = new THREE.Mesh(G, mat[0]), b = new THREE.Mesh(G, mat[1]); a.name = nome; b.name = nome + ' che sfuma'; b.visible = false; b.renderOrder = -1;
      for (const m of [a, b]) { m.matrixAutoUpdate = false; this.scene.add(m); } this.w.inFila(a); this.pezzi.push({ k, b });
      const c = G.boundingSphere.center; (this.volumi || (this.volumi = [])).push({ g: G, f: G.attributes.finfo ? 2 : 3, x: c.x, z: c.z });   // (gt71) chi vola urta quello che vede, anche dove il riquadro vero non c'è ancora (js/contatto.js)
    };
    for (const [k, p] of P) {
      const att = (G, n, l, s, nz) => G.setAttribute(n, new THREE.BufferAttribute(l.fine(), s, nz)), ind = (l, n) => new THREE.BufferAttribute(n < 65536 ? new Uint16Array(l.fine()) : l.fine(), 1);
      if (p.v) { const G = new THREE.BufferGeometry(); att(G, 'position', p.pos, 3); att(G, 'normal', p.nor, 4, true); att(G, 'fuv', p.uv, 2); att(G, 'finfo', p.inf, 4); att(G, 'cwall', p.cw, 4, true); att(G, 'cgf', p.cg, 4, true); att(G, 'csh', p.cs, 4, true); G.setIndex(ind(p.ix, p.v)); metti(k, G, mm, 'muri lontani'); }
      if (p.w) { const G = new THREE.BufferGeometry(); att(G, 'position', p.tp, 3); att(G, 'tin', p.tc, 4, true); att(G, 'cas', p.tt, 4); G.setIndex(ind(p.ti, p.w)); metti(k, G, mt, 'tetti lontani'); }
    }
    P.clear();   // (gt90) le funzioni dei materiali qui sopra tengono in vita tutto quello che le circonda: erano 50 MB
  }
  // l'id scritto nei dati è l'impronta (crc32) di quello dei riquadri: qui si ritrova quello dei luoghi simbolo
  luogo(id) { if (!this._id) { this._id = new Map(); for (const k of senzaDi.ids || []) { let c = -1; for (let q = 0; q < k.length; q++) c = crcT[(c ^ k.charCodeAt(q)) & 255] ^ (c >>> 8); this._id.set((c ^ -1) >>> 0, k); } } return this._id.get(id); }
  // ---- punti: alberi e aloni dei lampioni
  punti(G, m, nome) {
    const P = new THREE.Points(G, m); P.name = nome; const u = m.uniforms;
    P.onBeforeRender = (r, s, c) => { const h = r.getCurrentViewport(this._vp || (this._vp = new THREE.Vector4())).w; u.uPx.value = h * 0.5 * c.projectionMatrix.elements[5]; m.uniformsNeedUpdate = true; };
    this.scene.add(P); return P;
  }
  lampioni(F) {
    const L = F.S.lam; if (!L.length) return; const pos = new Float32Array(L.length / 4 * 3); for (let q = 0; q * 4 < L.length; q++) for (let e = 0; e < 3; e++) pos[q * 3 + e] = L[q * 4 + e];
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.computeBoundingSphere();
    const m = new THREE.ShaderMaterial({ uniforms: { ...this.u, uPx: { value: 500 }, uLampK: DN.u.uLampK, uAria: { value: ARIA } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform vec4 uAria[ 6 ];${ARIA_VELO}uniform sampler2D tMask; uniform vec4 wBox; uniform float uPx; varying float vK; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float s = 3.0 * uPx / -mv.z; vec3 aw = position - cameraPosition; vK = min(1.0, s * s / 6.0) * sqrt(ariaPassa(aw, length(aw)));   // nella nebbia una luce si perde più tardi di un muro
        gl_PointSize = clamp(s, 2.45, 64.0); if (texture2D(tMask, (position.xz - wBox.xy) / wBox.zw).r > 0.5 || mv.z > -1.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0); }`,
      fragmentShader: `uniform float uLampK; varying float vK; void main() { float r = 1.0 - min(1.0, length(gl_PointCoord * 2.0 - 1.0)); gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * (r * r * vK * uLampK * 1.8), 1.0); }` });   // 1.8: l'alone vero sono tre quadrati incrociati che si sommano
    this.luciP = this.punti(G, m, 'lampioni lontani'); this.luciP.renderOrder = 2; this.luciP.visible = false;
  }
  // gli alberi: ogni specie prende misure e tinte medie dal modello vero (js/alberi.js)
  chiome() {
    if (this._ch) return this._ch; const forma = [], tinta = [], tronco = [];
    SPECIE.forEach((_, t) => { const c = chiomaDi(t); forma.push(new THREE.Vector4(c.r * (t === 2 || t === 10 ? 0.75 : 0.9), (c.y1 - c.y0) / 2 * 0.94, c.cy - 0.1, c.rt)); tinta.push(new THREE.Vector3(...c.tinta)); tronco.push(new THREE.Vector3(...c.tronco)); });   // mezza larghezza, mezza altezza, centro della chioma, raggio del tronco
    return (this._ch = { forma, tinta, tronco });
  }
  async alberi() {
    if (this._al) return; this._al = true; const W = this.w; let buf;
    try { const r = await fetch(`data/alberi.bin?v=${this.V}`); if (!r.ok) throw new Error(r.status); buf = await scomprimi(await r.arrayBuffer()); } catch (e) { this._al = false; console.warn('alberi lontani', e && e.message); return; }
    const v2 = new DataView(buf).getUint32(0, true) > 1, nt = new DataView(buf).getUint32(4, true), num = new Uint16Array(buf, 8, nt), o = 8 + nt * 2, n = (buf.byteLength - o) / 3, X = new Uint8Array(buf, o, n), Z = new Uint8Array(buf, o + n, n), K = new Uint8Array(buf, o + 2 * n, n);
    const { forma, tinta, tronco } = this.chiome();
    const uSole = { value: new THREE.Vector3() }, uCielo = { value: new THREE.Vector3() }, uTerra = { value: new THREE.Vector3() }, uDir = { value: DN.dir }; this.uA = { uSole, uCielo, uTerra };
    const m = this.mA = new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...this.u, uPx: { value: 500 }, forma: { value: forma }, tinta: { value: tinta }, tronco: { value: tronco }, uSole, uCielo, uTerra, uDir, uLevel: DN.u.uLevel, uFine: this.uFine },
      vertexShader: `attribute vec4 info; uniform sampler2D tMask; uniform vec4 wBox, forma[${SPECIE.length}]; uniform vec3 tinta[${SPECIE.length}], tronco[${SPECIE.length}]; uniform float uPx, uFine;
        varying vec4 vF; varying vec3 vC, vT; varying float vS, vMk, vE;
        #include <common>
        #include <fog_pars_vertex>
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0); int ty = int(info.x + 0.5); float s = info.y * 0.05, k = 0.92 + 0.2 * fract(wp.x * 7.3); vec4 f = forma[ty] * vec4(s, s * k, s * k, s);
          vec3 v = normalize(cameraPosition - wp.xyz); float se = clamp(abs(v.y), 0.0, 1.0), ce = sqrt(1.0 - se * se), d = distance(cameraPosition, wp.xyz);
          float b = sqrt(f.y * f.y * ce * ce + f.x * f.x * se * se), top = f.z * ce + b, bas = min(0.0, f.z * ce - b), al = max(f.x * 2.0, top - bas);   // la chioma è un ellissoide: visto da sopra diventa tondo
          vec4 mv = viewMatrix * vec4(wp.x, wp.y + 0.0, wp.z, 1.0); mv.y += (top + bas) * 0.5; mv.z += f.x * 0.4;
          vF = vec4(f.x, b, f.z * ce - (top + bas) * 0.5, f.w); vS = al; vE = se; float t = 0.86 + 0.28 * fract(wp.x * 3.7 + wp.z * 1.3); vC = tinta[ty] * t * mix(vec3(0.92, 1.0, 1.06), vec3(1.1, 1.0, 0.86), fract(wp.x * 0.713 + wp.z * 2.391)); vT = tronco[ty] * t;
          vec4 mvPosition = mv; gl_Position = projectionMatrix * mv; float px = al * uPx / -mv.z; gl_PointSize = clamp(px, 1.0, 400.0);
          vMk = texture2D(tMask, (wp.xz - wBox.xy) / wBox.zw).r;   // verso uFine si diradano, un albero alla volta e ognuno alla sua distanza, mentre il terreno sotto ne prende la tinta
          if (vMk >= 1.0 || mv.z > -1.0 || smoothstep(uFine * 0.6, uFine, d) > fract(wp.x * 5.13 + wp.z * 8.71)) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform vec3 uSole, uCielo, uTerra, uDir; uniform float uLevel; varying vec4 vF; varying vec3 vC, vT; varying float vS, vMk, vE;
        #include <common>
        #include <fog_pars_fragment>
        ${RETINO}
        void main() {
          vec2 p = vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y) * vS, q = vec2(p.x / vF.x, (p.y - vF.z) / vF.y); float r2 = dot(q, q);
          vec3 c = vC, n = vec3(0.0, 1.0, 0.0);
          if (r2 > 1.0) { if (abs(p.x) > vF.w || p.y > vF.z) discard; c = vT; n = normalize(vec3(viewMatrix[0][2], 0.0, viewMatrix[2][2]) + 1e-4); }
          else { float w = sqrt(1.0 - r2); vec3 ve = vec3(q.x / vF.x, q.y / vF.y, w / vF.x); n = normalize((vec4(normalize(ve), 0.0) * viewMatrix).xyz); }
          if (vMk > 0.0 && vMk > retino(gl_FragCoord.xy)) discard;
          vec3 luce = uSole * max(dot(n, uDir), 0.0) + mix(uTerra, uCielo, 0.5 + 0.5 * n.y);
          gl_FragColor = vec4(c * (0.62 + 0.45 * clamp(q.y * 0.5 + 0.5, 0.0, 1.0)) * 1.18 * (luce * RECIPROCAL_PI + 0.5 * uLevel), 1.0);   // chiara sopra e scura sotto, con la traslucenza delle chiome vere (js/alberi.js)
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }` });
    this.luce();
    // a pezzi di un chilometro, uno per fotogramma: niente scatti mentre si gioca
    const T = W.meta.tiles, off = new Uint32Array(nt + 1), P = new Map(); for (let q = 0; q < nt; q++) { off[q + 1] = off[q] + num[q]; const k = Math.floor(T[q][0] / AP) + '_' + Math.floor(T[q][1] / AP); if (!P.has(k)) P.set(k, []); P.get(k).push(q); }
    const st = W.TILE / 256;
    for (const [k, L] of P) {
      await new Promise((ok) => requestAnimationFrame(ok)); const [pi, pj] = k.split('_').map(Number), ox = W.x0 + pi * AP * W.TILE, oz = W.z0 + pj * AP * W.TILE; let c = 0; for (const q of L) c += num[q];
      const pos = new Int16Array(c * 4), inf = new Uint8Array(c * 4); let v = 0, y0 = 1e9, y1 = -1e9;
      for (const q of L) {
        const [i, j] = T[q], bx = (i - pi * AP) * 256, bz = (j - pj * AP) * 256; let ok = null;
        { const d = { ox: W.x0 + i * W.TILE, oz: W.z0 + j * W.TILE, trees: [] }, m0 = d.trees; sgombra(d); if (d.trees !== m0) ok = d; }   // un luogo simbolo sgombera degli alberi: si guarda uno per uno
        for (let e = off[q]; e < off[q + 1]; e++) {
          const x = bx + X[e] + 0.5, z = bz + Z[e] + 0.5, wx = ox + x * st, wz = oz + z * st; if (ok) { ok.trees = [[wx, wz]]; sgombra(ok); if (!ok.trees.length) continue; }
          const y = W.farHeight(wx, wz) - 0.25; y0 = Math.min(y0, y); y1 = Math.max(y1, y); pos[v * 4] = x * 4; pos[v * 4 + 1] = Math.round(y * 20); pos[v * 4 + 2] = z * 4; inf[v * 4] = K[e] >> (v2 ? 4 : 5); inf[v * 4 + 1] = v2 ? 8 + (K[e] & 15) * 2 : 6 + (K[e] & 31); v++;
        }
      }
      if (!v) continue;
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, v * 4), 4)); G.setAttribute('info', new THREE.BufferAttribute(inf.subarray(0, v * 4), 4));
      const lato = AP * W.TILE, sx = st / 4, h = lato / 2 / sx; G.boundingSphere = new THREE.Sphere(new THREE.Vector3(h, (y0 + y1) * 10, h), 1);
      const Pt = this.punti(G, m, 'alberi lontani'); Pt.position.set(ox, 0, oz); Pt.scale.set(sx, 0.05, sx); Pt.updateMatrix(); Pt.matrixAutoUpdate = false; G.boundingSphere.radius = Math.hypot(lato * 0.7072, (y1 - y0) / 2 + 10) / Math.max(sx, 0.05);
      this.boschi.push({ P: Pt, x: ox + lato / 2, z: oz + lato / 2 });
    }
    this.fatto = true;
  }
  luce() { const U = this.uA; if (!U) return; const v = (c, k, o) => o.value.set(c.r * k, c.g * k, c.b * k); v(DN.light, DN.lightI, U.uSole); v(DN.hemiSky, DN.hemiI, U.uCielo); v(DN.hemiGround, DN.hemiI, U.uTerra); }
  // ---- passaggio fra lontano e vicino
  segna(i, j, on, secco) {
    const k = j * this.w.ntx + i; if (!on) { this.vive.delete(k); this.data[k] = 0; } else if (secco) { this.vive.delete(k); this.data[k] = 255; } else { this.vive.set(k, performance.now()); this.data[k] = 1; }
    this.tex.needsUpdate = true; this._b = true;
  }
  // ogni fotogramma (World.update)
  passo(x, z, now = performance.now()) {
    if (this.vive.size || this._b) {
      const qui = new Set();
      for (const [k, t0] of this.vive) { const f = (now - t0) / SFUMA; if (f >= 1) { this.vive.delete(k); this.data[k] = 255; } else { this.data[k] = Math.max(1, Math.min(254, Math.round(f * 255))); qui.add(Math.floor(k % this.w.ntx / PX) + '_' + Math.floor(Math.floor(k / this.w.ntx) / PZ)); } }
      this.tex.needsUpdate = true; for (const p of this.pezzi) p.b.visible = qui.has(p.k); this._b = false;
    }
    if (this.luciP) this.luciP.visible = DN.lamps > 0.01; this.luce();
    if (this.uFine) { const R = this.uFine.value + 720; for (const b of this.boschi) b.P.visible = Math.hypot(b.x - x, b.z - z) < R; }
  }
}
