// Mondo a riquadri: carica i riquadri vicini (data/t/i_j.json + .png), costruisce terreno, edifici,
// strisce, alberi, auto, arredo; tiene il mondo lontano (js/lontano.js) e fornisce altezze e collisioni.
import { alleggerisci } from './leggera.js?v=gt101';
import { pedonale, ALTO } from './pedonale.js?v=gt101';
import { TIPO0, FERMI, fontiUrti, buildFonti } from './fonti.js?v=gt101';
import { appendi, arredoUrti, prepara, Fuso, cavi, LAMPADE, ARREDO_FERMI } from './arredo.js?v=gt101';
import { buildScale } from './scale.js?v=gt101';
import * as THREE from 'three';
import { solidaA } from './solida.js?v=gt101';
import { gemella, viaGemella, ombraDi } from './uniti.js?v=gt101';
import { Sosta } from './sosta.js?v=gt101';
import { propGeos, umbrellaGeos } from './models.js?v=gt101';
import { materialiAlberi, piantaAlberi, piantaVerde, alberiLod } from './alberi.js?v=gt101';
import { mediaDi } from './medie.js?v=gt101';
import { VEHICLES, RARE, vehHi, vehLo, vicinaPronta, loKey, vehicleFor, vehicleColor, chiusa } from './vehicles.js?v=gt101';
import { autoDi } from './auto.js?v=gt101';
import { tintaIstanza } from './tinte.js?v=gt101';
import { planEdge, makeStyle, ShopBuilder, matInsegna } from './signs.js?v=gt101';
import { PorticoBuilder, porticoMaterials } from './portici.js?v=gt101';
import { findGarages, garLocal, WT as GWT, DOORH } from './garages.js?v=gt101';
import { garageRoom } from './workshop.js?v=gt101';
import { pendenza } from './ombre.js?v=gt101';
import { campione } from './provini.js?v=gt101';
import { DN, glow, Aloni, SUOLO } from './daynight.js?v=gt101';
import { LUCE, lucePronto, luceSpenta, luceLontana, tintaDi } from './luce.js?v=gt101';
import { Lontano } from './lontano.js?v=gt101';
import { senzaDi, corpiDi, luogo, murata, sgombra, buildLuoghi } from './luoghi.js?v=gt101';
import { tagli, salto, riempi, normali } from './salti.js?v=gt101';
import { buildCaselli } from './caselli.js?v=gt101';
import { conSpigoli } from './spigoli.js?v=gt101';
import { matMuri, TR as TRAMA } from './trame.js?v=gt101';
import { buildAutostrada, imbocco } from './autostrada.js?v=gt101';
import { Muri, materialeMuri, quoteMuri, leggiMuro, fraLesene, ATTRIBUTI } from './muri.js?v=gt101';
import { Facciate, TINTA, GLSL as FGLSL, GLSL_CELLA, GLSL_BALCONE, U as FU_, seme, semeDi } from './facciate.js?v=gt101';
import { lastrico, matMarciapiede, GLSL as GSUOLI, GLSL_MAPPA, mappaMateriali, foglioSegni, posaSegni, consuma, unisci, marciapiediA, rialzo, CARTELLI, cartelli } from './suoli.js?v=gt101';
import { solai, solaioAt, solaiGrid, buildComplesso } from './complesso.js?v=gt101';

const V = 'gt101';
const LC_COL = [[163, 159, 149], [74, 96, 54], [116, 120, 74], [140, 134, 86], [214, 198, 158], [140, 136, 128], [152, 130, 98], [196, 196, 186], [170, 160, 140], [122, 136, 78]];

function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
function noise(g, w, h, base, amp, n, seed = 1, sz = 3) {
  const r = rnd(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const v = (r() - .5) * amp; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(r() * w, r() * h, 1 + r() * sz, 1 + r() * sz); }
}
export function makeTextures() {
  const T = {};
  // asfalto (gt62): 5,9 m per ripetizione a 6 mm per pixel: grana fine e nitida, sassolini chiari e scuri, niente macchie che si ripetono (quelle larghe le mette il terreno)
  { const n = (new URLSearchParams(location.search).get('q') || 'mid') === 'low' ? 512 : 1024;
    T.asphalt = canvasTex(n, n, (g) => {
      const im = g.createImageData(n, n), D = new Uint32Array(im.data.buffer), r = rnd(3), K = new Float32Array(n * n);
      const onda = (P, a) => { const L = new Float32Array(P * P); for (let q = 0; q < P * P; q++) L[q] = (r() - 0.5) * a; const k = P / n; for (let y = 0; y < n; y++) { const v = y * k, j = v | 0, f = v - j, fy = f * f * (3 - 2 * f), A = j * P, B = ((j + 1) % P) * P; for (let x = 0; x < n; x++) { const u = x * k, i = u | 0, e = u - i, fx = e * e * (3 - 2 * e), i1 = (i + 1) % P; K[y * n + x] += (L[A + i] * (1 - fx) + L[A + i1] * fx) * (1 - fy) + (L[B + i] * (1 - fx) + L[B + i1] * fx) * fy; } } };
      onda(9, 7); onda(34, 6); onda(n >> 2, 9);
      for (let q = 0; q < n * n; q++) K[q] += (r() - 0.5) * 30;
      for (let e = n * n >> 5; e--;) { const x = r() * n | 0, y = r() * n | 0, v = r() < 0.55 ? 20 + r() * 26 : -14 - r() * 18; K[y * n + x] += v; K[y * n + ((x + 1) % n)] += v * 0.7; if (r() < 0.6) K[((y + 1) % n) * n + x] += v * 0.7; }
      for (let q = 0; q < n * n; q++) { const v = Math.max(0, Math.min(255, 122 + K[q])); D[q] = 0xff000000 | (v * 0.955 | 0) << 16 | (v * 0.985 | 0) << 8 | (v | 0); }
      g.putImageData(im, 0, 0); });
    T.asphalt.anisotropy = 8; }
  T.pave = canvasTex(256, 256, (g, w, h) => {
    noise(g, w, h, '#999893', 0.14, 6000, 5);
    g.strokeStyle = 'rgba(55,56,58,.35)'; g.lineWidth = 2;
    for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x <= w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
  });
  // lastricato: cubetti di porfido bruno posati ad archi (coda di pavone); 512 px = 2.56 m
  T.sett = canvasTex(512, 512, (g, w, h) => {
    const im = g.createImageData(w, h), d = im.data, FW = 128, RH = 64, R = 92, CS = 10.5;
    const hash = (a, b, c) => { let x = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; x = (x ^ (x >>> 13)) * 1274126177 | 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      // ventagli a squame: vince la fila più bassa il cui cerchio contiene il punto
      let fi = 0, fj = 0, fr = 0, ft = 0, found = false;
      for (let j = Math.floor(y / RH) + 2; j >= Math.floor(y / RH) - 1 && !found; j--) {
        const cy = j * RH + RH, off = (((j % 2) + 2) % 2) * FW / 2, i0 = Math.round((x - off) / FW);
        for (const i of [i0, i0 - 1, i0 + 1]) { const cx = i * FW + off, dx = x - cx, dy = cy - y, rr = Math.hypot(dx, dy); if (dy >= 0 && rr < R) { fi = i; fj = j; fr = rr; ft = Math.atan2(dx, dy); found = true; break; } }
      }
      const ring = Math.floor(fr / CS), rr0 = (ring + .5) * CS, arc = ft * rr0, cube = Math.floor(arc / CS + 100);
      const er = Math.abs(fr / CS - ring - .5) * 2, ea = Math.abs(arc / CS + 100 - cube - .5) * 2, joint = Math.max(er, ea);
      const hv = hash(((fi % 4) + 4) % 4 * 31 + ring, ((fj % 8) + 8) % 8 * 17 + cube, 7), h2 = hash(x >> 1, y >> 1, 3);
      let r = 112 + hv * 42, gg = 93 + hv * 34, b = 80 + hv * 28;                  // bruno (gt62: meno rosso, come in piazza della stazione)
      if (hv > .8) { r -= 22; gg -= 8; b += 6; } else if (hv < .14) { r += 14; gg += 12; b += 10; }   // qualche cubetto viola o grigio
      const k = joint > .8 ? .5 : joint > .62 ? .8 : 1.02 - joint * .1, n = .92 + h2 * .16, q = (y * w + x) * 4;
      d[q] = r * k * n; d[q + 1] = gg * k * n; d[q + 2] = b * k * n; d[q + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
  T.grass = canvasTex(256, 256, (g, w, h) => { noise(g, w, h, '#ffffff', 0.35, 16000, 7, 2); });
  T.ground = canvasTex(256, 256, (g, w, h) => { noise(g, w, h, '#ffffff', 0.3, 9000, 13, 4); const r = rnd(4); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(0,0,0,${r() * .12})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 8, 0, 7); g.fill(); } });
  T.roofTile = canvasTex(128, 128, (g, w, h) => { // coppi / tegole: file parallele alla gronda (v)
    noise(g, w, h, '#ffffff', 0.12, 2000, 21);
    for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y + 12, w, 4); for (let x = (y / 16) % 2 ? 0 : 8; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y, 2, 14); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x + 4, y + 2, 5, 9); } }
  });
  T.wallNoise = canvasTex(128, 128, (g, w, h) => { noise(g, w, h, '#808080', 0.25, 3000, 33, 3); });
  return T;
}

// ---------------------------------------------------------------- materiali
export function makeMaterials(T, atlas, atlasTint, atlasMuri, atlasMuriM) {
  const M = {}; M.tLast = lastrico(T, new URLSearchParams(location.search).get('q') || 'mid');   // (gt62) js/suoli.js
  // terreno: colore di base (copertura del suolo) + mappa superfici (asfalto/pavimentazione/prato/sterrato)
  M.terrainBase = new THREE.MeshLambertMaterial({ vertexColors: true });
  M.terrainBase.onBeforeCompile = (sh) => {
    sh.uniforms.tSplat = { value: null }; sh.uniforms.tAsph = { value: T.asphalt }; sh.uniforms.tPave = { value: T.pave }; sh.uniforms.tGrass = { value: T.grass }; sh.uniforms.tGround = { value: T.ground }; sh.uniforms.tSett = { value: T.sett }; sh.uniforms.tLast = { value: M.tLast }; sh.uniforms.tMat = { value: null };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n#ifdef LONTANO\nuniform vec4 wBox;\n#else\nattribute vec2 suv;\n#endif\nvarying vec2 vSuv; varying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(position,1.0)).xyz;\n#ifdef LONTANO\nvSuv = vec2(vWp.x - wBox.x, wBox.w - vWp.z + wBox.y) / wBox.zw;\n#else\nvSuv = suv;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tSplat, tAsph, tPave, tGrass, tGround, tSett; varying vec2 vSuv; varying vec3 vWp;
      #ifdef LONTANO
      uniform sampler2D tBase;
      #else
      ${GSUOLI}${GLSL_MAPPA}
      #endif`)
      .replace('#include <color_fragment>', `${/[?&]terreno=vecchio\b/.test(location.search) ? '\n      #define TERRENO_VECCHIO' : ''}
      #ifdef LONTANO   // 2,5 m per pixel invece di 0,4: bordi più morbidi
      #define SOGLIA 0.2
      #else
      #define SOGLIA 0.006
      #endif
      vec3 sp = texture2D(tSplat, vSuv).rgb;
      vec2 w = vWp.xz;
      #ifdef LONTANO   // (gt60) il mondo lontano (js/lontano.js) passa di qui con gli stessi colori: il fondo viene da un'immagine
      vec3 vColor = texture2D(tBase, vSuv).rgb;
      #endif
      #ifdef TERRENO_VECCHIO   // tutti gli strati in ogni punto, come fino alla gt73: solo con ?terreno=vecchio nell'indirizzo, per confrontare i tempi
      vec3 base = vColor * (0.82 + 0.36 * texture2D(tGround, w * 0.11).r) * (0.9 + 0.2 * texture2D(tGround, w * 0.013).g);
      base *= 1.0 - 0.34 * (1.0 - smoothstep(0.1, 0.42, vWp.y)) * smoothstep(-1.6, -0.2, vWp.y);   // bagnasciuga: sabbia bagnata a pelo d'acqua (gt59)
      // asfalto e pavimentazione: distanza con segno dal bordo (0.5 = bordo, 1.2 m per parte). La soglia larga un
      // pixel dello schermo dà un bordo netto da vicino e pulito da lontano.
      float fa = clamp(fwidth(sp.r) * 0.75, SOGLIA, 0.5), fp = clamp(fwidth(sp.g) * 0.75, SOGLIA, 0.5);
      float a = smoothstep(0.5 - fa, 0.5 + fa, sp.r);
      float p = smoothstep(0.5 - fp, 0.5 + fp, sp.g);
      float gr = smoothstep(0.81, 0.925, sp.b);         // B: 0.5 niente, verso 1 prato, verso 0 sterrato
      float di = 1.0 - smoothstep(0.06, 0.27, sp.b);
      #ifdef LONTANO
      gr = smoothstep(0.6, 0.9, sp.b); di = 1.0 - smoothstep(0.1, 0.4, sp.b);
      #endif
      vec3 asph = texture2D(tAsph, w * 0.17).rgb * 0.92;
      #ifdef LONTANO
      // (gt62) sotto la pavimentazione B dice la tinta media dei materiali (tools/lontano.py, LIVM): ardesia, asfalto, pietra grigia, arancioni, rossi
      const vec3 PAVL[5] = vec3[5](vec3(0.14, 0.156, 0.176), vec3(0.235, 0.236, 0.245), vec3(0.362, 0.358, 0.325), vec3(0.295, 0.145, 0.1), vec3(0.212, 0.106, 0.083));
      float lp = clamp((sp.b - 0.5) * 8.0, 0.0, 3.999); int il = int(lp); vec3 pave = mix(PAVL[il], PAVL[il + 1], fract(lp)) * texture2D(tPave, w * 0.42).g * 2.63;
      gr *= 1.0 - smoothstep(0.2, 0.5, sp.g);
      #else   // (gt62) il materiale di quel pezzo di marciapiede o di piazza; nell'asfalto rappezzi e crepe larghi, che da lontano spariscono
      vec2 wdx = dFdx(w), wdy = dFdy(w), mt = matAt(vSuv); vec3 pave = lastrico(w, wdx, wdy, mt.x, mt.y, sp.g > 0.998 ? 9.0 : (sp.g - 0.5) * 2.4);
      vec4 q14 = trama4(w, wdx, wdy, 14); vec2 on = sin(w * vec2(0.041, 0.037) + 1.7 * sin(w.yx * vec2(0.029, 0.023)));   // dove il fondo è rappezzato e dove è crepato: a zone, senza ripetersi
      asph *= (0.42 + 1.16 * q14.r) * (1.0 + 0.035 * on.x * on.y + 0.03 * sin(w.x * 0.21 + 2.0 * sin(w.y * 0.17))) * mix(1.0, 0.42 + 1.16 * q14.g, smoothstep(0.0, 0.25, on.x)) * (1.0 - 0.5 * q14.a * smoothstep(-0.1, 0.5, on.y));
      #endif
      vec3 grass = vec3(0.2, 0.285, 0.105) * (0.75 + 0.5 * texture2D(tGrass, w * 0.3).r);   // (gt62) verde prato: prima era un menta chiaro che faceva chiazze stagliate sui campi
      vec3 dirt = vec3(0.56, 0.48, 0.36) * (0.8 + 0.4 * texture2D(tGround, w * 0.21).r);
      vec3 c = base;
      c = mix(c, dirt, di); c = mix(c, grass, gr); c = mix(c, pave, p);
      float kerb = p * (1.0 - smoothstep(0.56, 0.56 + 2.0 * fp, sp.g)) * (1.0 - a);   // cordolo: 15 cm chiari lungo il bordo
      c = mix(c, pave * 1.15, kerb * 0.6);
      float edge = a * (1.0 - smoothstep(0.5, 0.62 + fa, sp.r));   // sporco lungo il bordo dell'asfalto, 30 cm verso l'interno
      #ifdef LONTANO
      kerb = 0.0; edge = 0.0;
      #endif
      c = mix(c, asph, a); c *= 1.0 - edge * 0.16;
      // lastricato: sotto asfalto e pavimentazione il canale B a zero vuol dire cubetti di porfido
      float st = di * max(a, p);
      if (st > 0.01) c = mix(c, texture2D(tSett, w * 0.390625).rgb * (1.0 - edge * 0.12), st);
      #else
      // asfalto e pavimentazione: distanza con segno dal bordo (0.5 = bordo, 1.2 m per parte). La soglia larga un
      // pixel dello schermo dà un bordo netto da vicino e pulito da lontano.
      float fa = clamp(fwidth(sp.r) * 0.75, SOGLIA, 0.5), fp = clamp(fwidth(sp.g) * 0.75, SOGLIA, 0.5);
      float a = smoothstep(0.5 - fa, 0.5 + fa, sp.r);
      float p = smoothstep(0.5 - fp, 0.5 + fp, sp.g);
      float gr = smoothstep(0.81, 0.925, sp.b);         // B: 0.5 niente, verso 1 prato, verso 0 sterrato
      float di = 1.0 - smoothstep(0.06, 0.27, sp.b);
      float edge = a * (1.0 - smoothstep(0.5, 0.62 + fa, sp.r));   // sporco lungo il bordo dell'asfalto, 30 cm verso l'interno
      #ifdef LONTANO
      gr = smoothstep(0.6, 0.9, sp.b) * (1.0 - smoothstep(0.2, 0.5, sp.g)); di = 1.0 - smoothstep(0.1, 0.4, sp.b); edge = 0.0;
      #endif
      float st = di * max(a, p);   // lastricato: sotto asfalto e pavimentazione il canale B a zero vuol dire cubetti di porfido
      // (gt74) ogni strato si legge solo dove si vede. Dentro un ramo la scheda non sa più quanto è fitta la trama: glielo dicono i gradienti di w, calcolati una
      // volta sola qui. Su certe schede quelle letture costano di più, quindi l'asfalto, che è quasi sempre il più esteso, si legge prima dei rami: gliene resta una
      vec2 wdx = dFdx(w), wdy = dFdy(w); vec3 c = vec3(0.0);
      #define TRAMA(t, k) textureGrad(t, w * k, wdx * k, wdy * k)
      #ifndef LONTANO
      vec3 asph = texture2D(tAsph, w * 0.17).rgb * 0.92;
      #endif
      if (a < 1.0 && st < 1.0) {
        if (p < 1.0) {
          if (gr < 1.0 && di < 1.0) {
            c = vColor * (0.82 + 0.36 * TRAMA(tGround, 0.11).r) * (0.9 + 0.2 * TRAMA(tGround, 0.013).g);
            c *= 1.0 - 0.34 * (1.0 - smoothstep(0.1, 0.42, vWp.y)) * smoothstep(-1.6, -0.2, vWp.y);   // bagnasciuga: sabbia bagnata a pelo d'acqua (gt59)
          }
          if (di > 0.0) c = mix(c, vec3(0.56, 0.48, 0.36) * (0.8 + 0.4 * TRAMA(tGround, 0.21).r), di);
          if (gr > 0.0) c = mix(c, vec3(0.2, 0.285, 0.105) * (0.75 + 0.5 * TRAMA(tGrass, 0.3).r), gr);   // (gt62) verde prato: prima era un menta chiaro che faceva chiazze stagliate sui campi
        }
        if (p > 0.0) {
          #ifdef LONTANO
          // (gt62) sotto la pavimentazione B dice la tinta media dei materiali (tools/lontano.py, LIVM): ardesia, asfalto, pietra grigia, arancioni, rossi
          const vec3 PAVL[5] = vec3[5](vec3(0.14, 0.156, 0.176), vec3(0.235, 0.236, 0.245), vec3(0.362, 0.358, 0.325), vec3(0.295, 0.145, 0.1), vec3(0.212, 0.106, 0.083));
          float lp = clamp((sp.b - 0.5) * 8.0, 0.0, 3.999); int il = int(lp); vec3 pave = mix(PAVL[il], PAVL[il + 1], fract(lp)) * TRAMA(tPave, 0.42).g * 2.63;
          #else   // (gt62) il materiale di quel pezzo di marciapiede o di piazza
          vec2 mt = matAt(vSuv); vec3 pave = lastrico(w, wdx, wdy, mt.x, mt.y, sp.g > 0.998 ? 9.0 : (sp.g - 0.5) * 2.4);
          #endif
          c = mix(c, pave, p); c = mix(c, pave * 1.15, p * (1.0 - smoothstep(0.56, 0.56 + 2.0 * fp, sp.g)) * (1.0 - a) * 0.6);   // cordolo: 15 cm chiari lungo il bordo
        }
      }
      if (a > 0.0 && st < 1.0) {
        #ifdef LONTANO
        vec3 asph = TRAMA(tAsph, 0.17).rgb * 0.92;
        #else   // rappezzi e crepe larghi, a zone, che da lontano spariscono
        vec4 q14 = trama4(w, wdx, wdy, 14); vec2 on = sin(w * vec2(0.041, 0.037) + 1.7 * sin(w.yx * vec2(0.029, 0.023)));
        asph *= (0.42 + 1.16 * q14.r) * (1.0 + 0.035 * on.x * on.y + 0.03 * sin(w.x * 0.21 + 2.0 * sin(w.y * 0.17))) * mix(1.0, 0.42 + 1.16 * q14.g, smoothstep(0.0, 0.25, on.x)) * (1.0 - 0.5 * q14.a * smoothstep(-0.1, 0.5, on.y));
        #endif
        c = mix(c, asph, a) * (1.0 - edge * 0.16);
      }
      if (st > 0.01) c = mix(c, texture2D(tSett, w * 0.390625).rgb * (1.0 - edge * 0.12), st);
      #endif
      diffuseColor.rgb *= c;`);
  };
  M.terrainBase.customProgramCacheKey = () => 'terrain4b';
  // stesso asfalto del terreno (stessa texture e tinta) per impalcati dei ponti; marciapiedi rialzati
  M.deckAsph = new THREE.MeshLambertMaterial({ map: T.asphalt, color: new THREE.Color(0.92, 0.92, 0.92), side: THREE.DoubleSide });
  M.swGrey = new THREE.MeshLambertMaterial({ map: T.pave });
  M.marciapiede = matMarciapiede(M.tLast);

  // facciate: atlante + colori per palazzo; uv = (campate, piani)
  M.facade = new THREE.MeshLambertMaterial({});
  M.facade.onBeforeCompile = (sh) => {
    sh.uniforms.tAtlas = { value: atlas }; sh.uniforms.tTint = { value: atlasTint }; sh.uniforms.tNoise = { value: T.wallNoise }; sh.uniforms.uWin = DN.u.uWin; sh.uniforms.uShop = DN.u.uShop; sh.uniforms.uLevel = DN.u.uLevel; sh.uniforms.uLampK = DN.u.uLampK; sh.uniforms.uBalR = FU_.uBalR;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 fuv; attribute vec4 finfo; attribute vec3 cwall; attribute vec3 cgf; attribute vec3 csh; attribute vec3 csign;
      varying vec2 vF; varying vec4 vI; varying vec3 vCw; varying vec3 vCg; varying vec3 vCs; varying vec3 vCn;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vF = fuv; vI = finfo; vCw = cwall; vCg = cgf; vCs = csh; vCn = csign;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tAtlas, tTint, tNoise; uniform float uWin, uShop;
      varying vec2 vF; varying vec4 vI; varying vec3 vCw; varying vec3 vCg; varying vec3 vCs; varying vec3 vCn;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }${FGLSL}${TINTA}
      uniform float uLevel, uLampK;`)
      .replace('#include <color_fragment>', `
      vec3 nGlow = vec3(0.0);
      vec2 q = vF; float fl = floor(q.y); float bay = floor(q.x);
      float upper = floor(vI.x + 0.5); float ground = floor(vI.y + 0.02); float gcol = floor(fract(vI.y + 0.02) * 20.0); float vTop = vI.z;
      // (gt62) seme del palazzo (stile), campate del lato, lato: js/facciate.js; lo zero-nove di ground in su è il rivestimento a lastre
      float spg = floor((vI.w + 0.5) / 65536.0), sw = floor(vI.w + 0.5) - spg * 65536.0, sotto = step(32767.5, sw); sw -= sotto * 32768.0; float ql = floor(sw / 8192.0), nb = floor((sw - ql * 8192.0) / 256.0), sd = sw - ql * 8192.0 - nb * 256.0, seed = (sd + ql * 13.0) * 0.173;
      float gm = floor(ground / 10.0 + 0.001); ground -= gm * 10.0; float bal = 0.0, ring = 0.0; int tinte = 0; bool bsx = false, bdx = false;
      vec3 wall = (q.y < 1.0) ? vCg : vCw;
      float nz = texture2D(tNoise, vec2(q.x * 0.37, q.y * 0.53)).r;
      wall *= 0.9 + 0.2 * nz;
      if (gm > 0.5 && q.y < 1.0 && q.y > -0.5) { wall = facLastre(wall, gm, q, tNoise); if (ground > 0.5 && ground < 4.5) { float pi = abs(fract(q.x) - 0.5); wall *= 1.0 + 0.1 * smoothstep(0.445, 0.45, pi) - 0.35 * smoothstep(0.43, 0.445, pi) * (1.0 - smoothstep(0.445, 0.45, pi)); } }
      wall *= mix(0.8, 1.0, smoothstep(-0.6, 0.9, q.y));
      wall *= mix(1.0, 0.8, smoothstep(vTop - 0.3, vTop, q.y));
      vec3 col = wall; bool terra8 = q.y < 1.0 && ground > 0.5 && ground < 4.5;   // sotto una facciata a vetri i negozi e i garage restano (gt62)
      float row = -1.0; float cc = 0.0;
      float hb = h21(vec2(bay + seed * 7.0, fl * 3.1 + seed));
      if (q.y < 0.0) { col = vec3(0.62, 0.59, 0.53) * (0.85 + 0.25 * nz); }
      else if (q.y > vTop + 0.001) { col = mix(wall, vec3(0.9, 0.87, 0.8), 0.25); }
      else if (q.y > vTop - 0.09) { col = mix(wall, vec3(0.93, 0.9, 0.84), 0.75); }
      else if (upper > 6.5 && !(upper > 7.5 && terra8)) { }
      else if (q.y < 1.0) {
        row = 8.0 + ground;
        float hb2 = h21(vec2(bay * 1.7 + seed, seed * 3.3));
        cc = gcol > 0.5 ? gcol - 1.0 : ground > 5.5 && ground < 6.5 || ground > 2.5 && ground < 3.5 ? 0.0 : ground > 4.5 && ground < 5.5 ? floor(hb2 * 2.0) : floor(hb2 * 8.0);   // vetrina scelta campata per campata (js/signs.js) oppure a caso, fra quelle della sua riga
      } else if (vTop - fl > 0.62) {
        ${GLSL_CELLA}
      }
      if (upper > 7.5 && !terra8 && q.y >= 0.0 && q.y < vTop - 0.09) {   // facciata continua: lastre di vetro, montanti sottili, soletta chiara a ogni piano
        vec2 g = vec2(fract(q.x * 3.0), fract(q.y)), aa = fwidth(vec2(q.x * 3.0, q.y)) * 0.75;
        float pane = h21(vec2(floor(q.x * 3.0) + seed * 3.0, fl * 1.7));
        vec3 nv = normalize(vNormal), vv = normalize(vViewPosition); float fr = pow(1.0 - abs(dot(nv, vv)), 3.0);
        vec3 gl = mix(vec3(0.075, 0.15, 0.18), vec3(0.16, 0.27, 0.31), pane * 0.7 + 0.3 * nz);
        gl = mix(gl, vec3(0.42, 0.56, 0.64), clamp(0.22 + 0.25 * q.y / max(vTop, 1.0) + 0.55 * fr, 0.0, 0.85));   // riflesso del cielo, di più in alto e di sbieco
        float mull = 1.0 - smoothstep(0.035, 0.035 + aa.x + 0.01, min(g.x, 1.0 - g.x));
        float slab = 1.0 - smoothstep(0.11, 0.11 + aa.y + 0.01, min(g.y, 1.0 - g.y));
        mull *= 1.0 - smoothstep(0.3, 1.0, aa.x); col = mix(gl, vec3(0.55, 0.57, 0.58), mull * 0.8); col = mix(col, vCw, slab * (1.0 - smoothstep(0.5, 1.5, aa.y)));
        nGlow = vec3(1.0, 0.8, 0.52) * step(h21(vec2(floor(q.x) * 3.7 + seed * 11.0, fl * 5.3 + seed)), uWin) * (1.0 - slab) * (1.0 - mull) * 0.42;
        row = -1.0;
      }
      if (row >= 0.0) {
        vec2 cu = vec2(fract(q.x), fract(q.y));
        if (row > 7.5) cu.y = clamp(q.y, 0.0, 1.0);
        vec2 auv = vec2((cc + cu.x) / 8.0, 1.0 - (row + 1.0 - cu.y) / 16.0);
        vec2 dx = dFdx(q) / vec2(8.0, 16.0), dy = dFdy(q) / vec2(8.0, 16.0);
        vec4 t = textureGrad(tAtlas, auv, dx, dy);
        float tm = textureGrad(tTint, auv, dx, dy).r;
        vec3 tc = (row > 7.5) ? vCn : vCs;
        vec3 el = mix(t.rgb, tc * (row > 7.5 ? 0.35 + 1.1 * t.r : 0.5 + 1.25 * t.r), tm);   // persiane e tapparelle più chiare delle fessure: al sole non sono buchi neri (gt62)
        col = mix(col, el, t.a);
        // di sera: i vetri (scuri e azzurrini nell'atlante) si accendono, finestra per finestra; nelle vetrine si vede la merce
        if (uWin + uShop > 0.001) {
          float glass = t.a * (1.0 - tm) * (1.0 - smoothstep(0.08, 0.22, dot(t.rgb, vec3(0.3, 0.5, 0.2)))) * smoothstep(0.002, 0.012, t.b - t.r);
          if (row > 8.5) {   // (gt62) solo i negozi: finestre e portoni delle case al piano terra fanno come ai piani, garage spenti; cornici, soglie e zoccoli chiari non brillano più
            float open = step(h21(vec2(bay * 2.3 + seed * 5.0, seed + 1.7)), uShop) * step(0.5, abs(row - 10.0));
            float sat = max(t.r, max(t.g, t.b)) - min(t.r, min(t.g, t.b));
            nGlow = (vec3(1.0, 0.82, 0.55) * glass * 0.95 + t.rgb * t.a * (1.0 - tm) * smoothstep(0.19, 0.32, sat) * 0.8) * open;
          } else {
            float lit = step(h21(vec2(bay * 3.7 + seed * 11.0, fl * 5.3 + seed * 2.0)), uWin);
            nGlow = tintaCasa(h21(vec2(bay * 1.9 + seed, fl * 2.7 + seed * 3.0))) * glass * lit * (0.3 + 0.85 * h21(vec2(fl + seed, bay * 0.7))) * mix(0.7, 1.2, fract(q.y));
          }
        }
      }
      ${GLSL_BALCONE}
      diffuseColor.rgb = col;
      nGlow += col * vec3(1.0, 0.74, 0.42) * (sotto * 0.55 * uLampK * (1.0 - uLevel));   // (gt91) muro di fondo di un portico`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += nGlow;');
    conSpigoli(sh, { o: 'vec2(vF.x / max(nb, 1.0) * (step(0.5, mod(spg, 2.0)) + step(1.5, spg)) - step(0.5, mod(spg, 2.0)), 0.0)' });   // spg: quali dei due capi del lato sono spigoli in fuori (1 il primo, 2 il secondo)
  };
  M.facade.customProgramCacheKey = () => 'facade9';
  M.muri = materialeMuri(atlasMuri, atlasMuriM, atlas, atlasTint, T.wallNoise, DN);
  // tende, cassonetti e staffe delle insegne: tinta per vertice
  M.shopSolid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

  M.roof = new THREE.MeshLambertMaterial({ vertexColors: true, map: T.roofTile });
  M.vcol = new THREE.MeshLambertMaterial({ vertexColors: true });
  M.vcolDS = matMuri(DN.u.uWin);   // (gt62) muri, luoghi simbolo e caselli: stesso materiale, con le trame di js/trame.js dove servono
  M.decal = consuma(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: foglioSegni(), alphaTest: 0.4 }), T.grass);   // la mappa: segni a terra (gt62); le righe usano la casella bianca
  M.water = new THREE.MeshLambertMaterial({ color: '#3d7fa8', transparent: true, opacity: 0.85, side: THREE.DoubleSide, forceSinglePass: true });   // (gt67) uno specchio d'acqua è piatto: disegnarlo due volte (dietro e davanti) non cambia niente
  // torrenti: acqua verde-grigia poco profonda, sempre sopra il letto (polygonOffset contro lo z-fighting nei rii stretti)
  M.river = new THREE.MeshLambertMaterial({ color: '#4f7f86', transparent: true, opacity: 0.88, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.pool = new THREE.MeshLambertMaterial({ color: '#4fc3d6', side: THREE.DoubleSide });
  M.concrete = new THREE.MeshLambertMaterial({ color: '#b5b0a6' });
  M.inst = new THREE.MeshLambertMaterial({ vertexColors: true });
  materialiAlberi(M);   // M.tree, M.treeV, M.treeO (js/alberi.js)
  return M;
}

// ---------------------------------------------------------------- utilità geometria
function geo(pos, nor, col, idx, extra) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (extra) for (const k in extra) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k][0], extra[k][1]));
  if (idx) g.setIndex(idx);
  if (!nor) g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
const c3 = (v) => [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
const srgb2lin = (x) => Math.pow(x, 2.2);
for (const c of LC_COL) for (let e = 0; e < 3; e++) c.push(srgb2lin(c[e] / 255));   // lineari, pronti per il terreno
const cl = (v) => c3(v).map(srgb2lin);

// ---------------------------------------------------------------- mondo
// oggetti abbattibili: tipo di arredo -> [modo, raggio urto, rallentamento dell'auto, metà altezza, lunghezza]
const BREAKABLE = {
  0: ['topple', 0.2, 0.05, 0, 6.5], 1: ['fly', 0.8, 0.04, 0.4, 0], 2: ['fly', 0.3, 0.02, 0.4, 0],
  3: ['topple', 0.15, 0.02, 0, 2.5], 4: ['topple', 0.15, 0.02, 0, 2.5], 5: ['topple', 0.15, 0.02, 0, 2.5], 6: ['topple', 0.15, 0.02, 0, 2.5],
  7: ['topple', 0.15, 0.02, 0, 2.5], 8: ['topple', 0.15, 0.02, 0, 2.5], 9: ['topple', 0.15, 0.02, 0, 2.5], 10: ['fly', 0.15, 0.02, 0.45, 0],
  12: ['topple', 0.2, 0.04, 0, 3.6], 16: ['fly', 0.6, 0.02, 0.5, 0], 17: ['fly', 0.8, 0.05, 0.6, 0], 18: ['fly', 0.4, 0.01, 1.1, 0],
  21: ['topple', 0.15, 0.02, 0, 1.5], 31: ['fly', 0.12, 0.01, 0.6, 0], 24: ['fly', 1.0, 0.03, 0.5, 0], 27: ['fly', 0.9, 0.05, 0.7, 0], 29: ['topple', 0.15, 0.03, 0, 8], 30: ['topple', 0.25, 0.06, 0, 8.2],
};
for (let k = 32; k <= 42; k++) BREAKABLE[k] = ['topple', 0.15, 0.02, 0, 2.5];
fontiUrti(BREAKABLE); arredoUrti(BREAKABLE);
const SVANE = [6, 3.5], VIA = new THREE.Matrix4().makeScale(0, 0, 0);   // alberi a terra: secondi prima di svanire, secondi per svanire
const brk = (tile, mode, mass, hc, len) => ({ tile, mode, mass, hc, len, parts: [], dead: false });

const NOROOM = [], NODOOR = [], clampW = (v, a, b) => Math.max(a, Math.min(b, v));
// l'ingombro c (poligono con riquadro, cerchio o segmento) può toccare il cerchio (x, z, r)?
function collNear(c, x, z, r) {
  if (c.b && c.b.dead) return false;
  if (c.bb) return !(x + r < c.bb[0] || x - r > c.bb[2] || z + r < c.bb[1] || z - r > c.bb[3]);
  if (c.c) return !(Math.abs(c.c[0] - x) > r + c.c[2] || Math.abs(c.c[1] - z) > r + c.c[2]);
  if (c.seg) { const s = c.seg; return !(Math.min(s[0], s[2]) > x + r || Math.max(s[0], s[2]) < x - r || Math.min(s[1], s[3]) > z + r || Math.max(s[1], s[3]) < z - r); }
  return true;
}

// ---- terreno attorno agli imbocchi delle gallerie: le celle segnate aperte (d.ho) si ritagliano, tolta l'impronta del tubo
// (per ogni tratto il quadrilatero tra le pareti, con le stesse normali a mitra delle pareti). Ogni triangolo della cella
// meno ogni quadrilatero = pezzi convessi (Sutherland-Hodgman); i vertici nuovi prendono posizione, colore e coordinate
// della mappa dal triangolo (stesso piano), la normale da quella dei due vertici più vicini (k: a, b, peso).
// (gt60) Le celle non segnate in cui il terreno passa fra la carreggiata e la volta (un telo verde di traverso nella bocca) finiscono in
// "velo": si toglie solo la parte dentro il tubo, quel che sta sopra la volta resta
function* tunnelFill(d, hole, velo, C, n, pos, col, suv) {
  const Q = [], GS = pos[3] - pos[0];
  for (const tu of d.tu) {
    const p = tu.p, np = p.length / 3, hw = tu.w / 2 + 1.0, sn = [];
    for (let k = 0; k + 1 < np; k++) { const dx = p[k * 3 + 3] - p[k * 3], dz = p[k * 3 + 5] - p[k * 3 + 2], L = Math.hypot(dx, dz) || 1; sn.push([-dz / L, dx / L]); }
    const VN = [];
    for (let k = 0; k < np; k++) { const a = sn[Math.max(0, k - 1)], b = sn[Math.min(sn.length - 1, k)]; let mx = a[0] + b[0], mz = a[1] + b[1]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml; const cs = Math.max(0.5, mx * b[0] + mz * b[1]); VN.push([mx / cs, mz / cs]); }
    for (let k = 0; k + 1 < np; k++) {
      const ax = p[k * 3], az = p[k * 3 + 2], bx = p[k * 3 + 3], bz = p[k * 3 + 5]; if (Math.hypot(bx - ax, bz - az) < 0.05) continue;
      const q = [[ax + VN[k][0] * hw, az + VN[k][1] * hw], [bx + VN[k + 1][0] * hw, bz + VN[k + 1][1] * hw], [bx - VN[k + 1][0] * hw, bz - VN[k + 1][1] * hw], [ax - VN[k][0] * hw, az - VN[k][1] * hw]];
      // orientato in senso antiorario (area positiva nel piano x-z) per avere i lati con la normale verso fuori
      let ar = 0; for (let e = 0; e < 4; e++) { const [x1, z1] = q[e], [x2, z2] = q[(e + 1) % 4]; ar += x1 * z2 - x2 * z1; } if (ar < 0) q.reverse();
      const H = []; for (let e = 0; e < 4; e++) { const [x1, z1] = q[e], [x2, z2] = q[(e + 1) % 4], ex = x2 - x1, ez = z2 - z1; H.push([ez, -ex, -(ez * x1 - ex * z1)]); }   // f > 0 fuori dal lato
      const u = { H, x0: Math.min(...q.map((v) => v[0])), x1: Math.max(...q.map((v) => v[0])), z0: Math.min(...q.map((v) => v[1])), z1: Math.max(...q.map((v) => v[1])) }; Q.push(u);
      const l2 = (bx - ax) ** 2 + (bz - az) ** 2, pia = (ya, yb) => { const g = (yb - ya) / l2, gx = g * (bx - ax), gz = g * (bz - az); return [gx, gz, ya - gx * ax - gz * az]; };   // piano y = gx·x + gz·z + c lungo il tratto
      const ya = p[k * 3 + 1], yb = p[k * 3 + 4], ta = ya + (tu.vh ? Math.min(6.2, tu.vh[k]) : 6.2), tb = yb + (tu.vh ? Math.min(6.2, tu.vh[k + 1]) : 6.2); u.F = pia(ya, yb); u.T = pia(ta, tb);
      const f = (v) => Math.floor((v) / GS), i0 = Math.max(0, f(u.x0 - pos[0])), i1 = Math.min(C - 1, f(u.x1 - pos[0])), j0 = Math.max(0, f(u.z0 - pos[2])), j1 = Math.min(C - 1, f(u.z1 - pos[2]));
      for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) {
        const c = jj * C + ii; if (hole && hole.has(c)) continue; const a = (jj * n + ii) * 3, m = n * 3, h = [pos[a + 1], pos[a + 4], pos[a + m + 1], pos[a + m + 4]];
        if (Math.max(...h) > Math.min(ya, yb) + 0.1 && Math.min(...h) < Math.max(ta, tb)) velo.add(c);
      }
    }
  }
  const out = { p: [], c: [], u: [], k: [], n: 0 };
  const V = (i) => ({ x: pos[i * 3], y: pos[i * 3 + 1], z: pos[i * 3 + 2], r: col[i * 3], g: col[i * 3 + 1], b: col[i * 3 + 2], u: suv[i * 2], v: suv[i * 2 + 1], a: i, bb: i, w: 0 });
  const lerp = (A, B, t) => { const near = t < 0.5 ? A : B; return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, z: A.z + (B.z - A.z) * t, r: A.r + (B.r - A.r) * t, g: A.g + (B.g - A.g) * t, b: A.b + (B.b - A.b) * t, u: A.u + (B.u - A.u) * t, v: A.v + (B.v - A.v) * t, a: near.a, bb: near.bb, w: near.w }; };
  const clip = (poly, h, sgn) => {   // tiene la parte con sgn * f >= 0
    const o = [];
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i], B = poly[(i + 1) % poly.length], fa = sgn * (h[0] * A.x + h[1] * A.z + h[2]), fb = sgn * (h[0] * B.x + h[1] * B.z + h[2]);
      if (fa >= 0) o.push(A); if ((fa >= 0) !== (fb >= 0)) o.push(lerp(A, B, fa / (fa - fb)));
    }
    return o;
  };
  const taglia = (poly, P, sgn) => {   // come clip, sopra (sgn 1) o sotto un piano
    const o = [], f = (V) => sgn * (V.y - P[0] * V.x - P[1] * V.z - P[2]);
    for (let i = 0; i < poly.length; i++) { const A = poly[i], B = poly[(i + 1) % poly.length], fa = f(A), fb = f(B); if (fa >= 0) o.push(A); if ((fa >= 0) !== (fb >= 0)) o.push(lerp(A, B, fa / (fa - fb))); }
    return o;
  };
  const sub = (poly, q, v) => { const res = []; let rest = poly; for (let e = 0; e < 4 && rest.length >= 3; e++) { const piece = clip(rest, q.H[e], 1); if (piece.length >= 3) res.push(piece); rest = clip(rest, q.H[e], -1); }
    if (v && rest.length >= 3) for (const pc of [taglia(rest, q.T, 1), taglia(rest, q.F, -1)]) if (pc.length >= 3) res.push(pc); return res; };
  let fatte = 0; for (const S of [hole || [], velo]) for (const cell of S) {
    if (++fatte % 120 === 0) yield;   // (gt74) dove le gallerie sono tante, 15 ms tutti insieme
    const jj = Math.floor(cell / C), ii = cell - jj * C, a = jj * n + ii, b = a + 1, c = a + n, e = c + 1;
    const cx0 = pos[a * 3], cz0 = pos[a * 3 + 2], cx1 = pos[e * 3], cz1 = pos[e * 3 + 2];
    for (const tri of [[a, c, b], [b, c, e]]) {
      let polys = [tri.map(V)];
      for (const q of Q) { if (q.x1 < cx0 || q.x0 > cx1 || q.z1 < cz0 || q.z0 > cz1) continue; const nx = []; for (const pp of polys) nx.push(...sub(pp, q, S === velo)); polys = nx; if (!polys.length) break; }
      for (const pp of polys) for (let t = 1; t + 1 < pp.length; t++) {
        const A = pp[0], B = pp[t], D = pp[t + 1]; if (Math.abs((B.x - A.x) * (D.z - A.z) - (B.z - A.z) * (D.x - A.x)) < 1e-3) continue;   // schegge senza area
        for (const W of [A, B, D]) { out.p.push(W.x, W.y, W.z); out.c.push(W.r, W.g, W.b); out.u.push(W.u, W.v); out.k.push(W.a, W.bb, W.w); out.n++; }
      }
    }
  }
  return out;
}

// punto dentro un anello [x0, z0, x1, z1, …]
function inRing(x, z, r) {
  let ins = false; const n = r.length / 2;
  for (let a = 0, b = n - 1; a < n; b = a++) { const xa = r[a * 2], za = r[a * 2 + 1], xb = r[b * 2], zb = r[b * 2 + 1]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) ins = !ins; }
  return ins;
}
// insegna a lettere sopra la porta di un negozio rimasto senza nome in vista: sta fra le insegne vicine, che si stringono
// (dalla loro parte) se passano sopra la porta
function insegnaPorta(plan, o, c, L, fh, cima) {
  const h = 0.5, y0 = fh * 0.79, y1 = Math.min(fh * 0.985, y0 + 0.72);
  let yc = Math.max((y0 + y1) / 2, DOORH + 0.18 + h / 2), a = Math.max(0.1, c - 1.6), b = Math.min(L - 0.1, c + 1.6);
  if (yc > cima - h / 2 - 0.05) yc = Math.max(DOORH + 0.05 + h / 2, cima - h / 2 - 0.05);
  const m = o.w / 2 + 0.15;
  for (const it of plan.items) {
    if (it.t !== 'sign' || Math.abs(it.yc - yc) > (h + (it.h || 0.5)) / 2) continue;
    const w = it.maxW || 0.9; let s0 = it.s - w / 2, s1 = it.s + w / 2;
    if (s1 < a || s0 > b) continue;
    if (s0 < c + m && s1 > c - m) {   // passa sopra la porta: tiene la parte più larga, se ci sta ancora
      const sx = c - m - s0, dx = s1 - c - m; if (Math.max(sx, dx) < 0.9) { it.via = 1; continue; }
      if (sx >= dx) s1 = c - m; else s0 = c + m; it.s = (s0 + s1) / 2; it.maxW = s1 - s0;
    }
    if (it.s < c) a = Math.max(a, s1 + 0.1); else b = Math.min(b, s0 - 0.1);
  }
  plan.items = plan.items.filter((it) => !it.via);
  const w = 2 * Math.min(c - a, b - c); if (w < 0.8) return;
  plan.items.push({ t: 'sign', type: 'lettere', s: c, maxW: w, yc, h, text: o.n, st: makeStyle(o.k, o.n + '|' + o.id), fit: true, vero: 1 });
}
// moli e scogliere (gt59): piano e fianchi, coi fianchi scuri d'alghe a pelo d'acqua; barriere e pennelli sono di massi, uno diverso
// dall'altro, in due file sfalsate lungo il bordo e sparsi sul piano. Tutto in una geometria sola: un disegno per molo come prima
function molo(P, C, ring, tri, top, massi, pochi) {
  let sd = Math.abs(Math.round(ring[0] * 7 + ring[1] * 13)) % 2147483646 + 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const base = massi ? [0.27, 0.245, 0.205] : [0.48, 0.445, 0.37], n = ring.length / 2, v = (x, y, z, k) => { const w = y < 0.4 ? 0.42 : 1; P.push(x, y, z); C.push(base[0] * k * w, base[1] * k * (y < 0.4 ? 0.5 : 1), base[2] * k * w); };
  const quad = (a, b, c, d, k) => { for (const q of [a, b, c, a, c, d]) v(q[0], q[1], q[2], k); };
  for (let k = 0; k + 1 < tri.length; k += 2) v(tri[k], top, tri[k + 1], 1);
  let A = 0; for (let q = 0; q < n; q++) { const r = (q + 1) % n; A += ring[q * 2] * ring[r * 2 + 1] - ring[r * 2] * ring[q * 2 + 1]; }
  for (let q = 0; q < n; q++) { const xa = ring[q * 2], za = ring[q * 2 + 1], xb = ring[((q + 1) % n) * 2], zb = ring[((q + 1) % n) * 2 + 1];
    quad([xa, -3, za], [xb, -3, zb], [xb, 0.39, zb], [xa, 0.39, za], 0.9); quad([xa, 0.4, za], [xb, 0.4, zb], [xb, top, zb], [xa, top, za], 0.9); }
  if (!massi) return;
  const masso = (x, y, z, r) => { const a = rnd() * 6.3, V = [], k = 0.75 + 0.5 * rnd();
    for (let i = 0; i < 8; i++) { const t = a + (i & 3) * 1.571 + (rnd() - 0.5) * 0.7, R = r * (i < 4 ? 1 : 0.62) * (0.8 + 0.4 * rnd()); V.push([x + Math.cos(t) * R, i < 4 ? y - r * 0.9 : y + r * (0.25 + 0.35 * rnd()), z + Math.sin(t) * R]); }
    for (let i = 0; i < 4; i++) quad(V[i], V[i + 4], V[(i + 1 & 3) + 4], V[i + 1 & 3], k * (0.88 + 0.08 * i)); quad(V[4], V[7], V[6], V[5], k * 1.12); };
  const passo = pochi ? 3.8 : 2.5; let s = passo / 2;
  for (let q = 0; q < n; q++) { const xa = ring[q * 2], za = ring[q * 2 + 1], dx = ring[((q + 1) % n) * 2] - xa, dz = ring[((q + 1) % n) * 2 + 1] - za, L = Math.hypot(dx, dz), sg = A > 0 ? 1 / L : -1 / L;
    for (; s < L; s += passo * (0.8 + 0.4 * rnd())) { const x = xa + dx / L * s, z = za + dz / L * s, o = 0.2 + 0.6 * rnd(), i = -0.5 - 0.7 * rnd(), r = pochi ? 1.7 : 1.15;
      masso(x + dz * sg * o, rnd() * 0.35 - 0.05, z - dx * sg * o, r * (0.85 + 0.5 * rnd())); masso(x + dz * sg * i + dx / L, top - 0.15, z - dx * sg * i + dz / L, r * (0.65 + 0.4 * rnd())); }
    s -= L; }
  for (let k = 0; k + 5 < tri.length; k += 6) { const x = tri[k], z = tri[k + 1], ax = tri[k + 2] - x, az = tri[k + 3] - z, bx = tri[k + 4] - x, bz = tri[k + 5] - z;
    for (let m = Math.abs(ax * bz - az * bx) / 2 / (pochi ? 90 : 34) + rnd() - 0.5; m > 0; m--) { let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } masso(x + ax * a + bx * b, top - 0.2, z + az * a + bz * b, 0.7 + 0.6 * rnd()); } }
}

const _pr = [0, 0];
// ---- piano di guida su ponti e gallerie (gt60). Prima si prendeva il primo tratto del tubo (o il più alto del ponte) entro la
// semilarghezza, fermo alla quota del suo capo: con tratti di 4 m la strada in pendenza era una scala, un gradino a ogni tratto
// (42 cm nella galleria Cantalupo), più 3-5 cm fissi a ogni testata. Ora: il tratto giusto è quello fra i due piani bisettori
// in cui si sta, la quota è una curva a tangente continua, e alle estremità il piano sfuma nella strada che arriva
const VIAC = 8, SOPRA = 0.02, IMB = 8, TES = 4;   // cella dell'indice, piano sopra i vertici, quanto prosegue oltre l'imbocco e la testata
const liscio = (f) => (f <= 0 ? 0 : f >= 1 ? 1 : f * f * (3 - 2 * f));
function viaDi(u, tubo) {
  const X = [], Y = [], Z = [], p = u.p; for (let k = 0; k + 2 < p.length; k += 3) { const n = X.length; if (n && Math.hypot(p[k] - X[n - 1], p[k + 2] - Z[n - 1]) < 0.05) continue; X.push(p[k]); Y.push(p[k + 1]); Z.push(p[k + 2]); }
  const n = X.length; if (n < 2) return null; const TX = [], TZ = [], M = [], L = [];
  for (let k = 0; k + 1 < n; k++) L.push(Math.hypot(X[k + 1] - X[k], Z[k + 1] - Z[k]));
  for (let k = 0; k < n; k++) {
    const a = Math.max(0, k - 1), b = Math.min(n - 2, k); let x = (X[a + 1] - X[a]) / L[a] + (X[b + 1] - X[b]) / L[b], z = (Z[a + 1] - Z[a]) / L[a] + (Z[b + 1] - Z[b]) / L[b]; const l = Math.hypot(x, z) || 1; TX.push(x / l); TZ.push(z / l);
    const ga = (Y[a + 1] - Y[a]) / L[a], gb = (Y[b + 1] - Y[b]) / L[b]; M.push(a === b ? ga : (ga * L[b] + gb * L[a]) / (L[a] + L[b]));   // pendenza nel vertice: parabola per i tre punti
  }
  const c = u.cp || [0, 0]; return { X, Y, Z, TX, TZ, M, L, n, tubo, hw: u.w / 2 + (tubo ? 1.5 : 0.3), mr: u.mr || null, ped: u.ped || 0, E: tubo ? IMB : /foot|step|path|pedes|cycle/.test(u.hw || '') ? 0.6 : TES, cp: c, proibito: !tubo && /^(rail|motorway|trunk)/.test(u.hw || ''), r: { d: 0, y: 0, w: 0, e: 0 } };
}
// quota dell'impalcato v in (x, z) → v.r: distanza dall'asse, quota, peso (1 dentro, sfuma a 0 oltre i capi); false se non ci si sta sopra
function sullaVia(v, K, x, z) {
  const { X, Y, Z, TX, TZ, M, L, n, E } = v, R = v.r; R.d = 1e9;
  for (const k of K) {
    const ax = x - X[k], az = z - Z[k], ux = (X[k + 1] - X[k]) / L[k], uz = (Z[k + 1] - Z[k]) / L[k], d = Math.abs(ax * uz - az * ux); if (d > v.hw || d >= R.d) continue; let e = 0;
    const a = ax * TX[k] + az * TZ[k], b = (X[k + 1] - x) * TX[k + 1] + (Z[k + 1] - z) * TZ[k + 1]; let y, w = 1;
    if (a < 0) { if (k || a < -E) continue; e = -a; y = Y[0] + M[0] * a; w = v.tubo ? 1 - liscio((-a - 3.6) / (E - 3.6)) : 1 - liscio(-a / E); }
    else if (b < 0) { if (k < n - 2 || b < -E) continue; e = -b; y = Y[n - 1] - M[n - 1] * b; w = v.tubo ? 1 - liscio((-b - 3.6) / (E - 3.6)) : 1 - liscio(-b / E); }
    else {
      const f = a / (a + b || 1), g = 1 - f, l = L[k];
      y = Y[k] * g * g * (1 + 2 * f) + Y[k + 1] * f * f * (3 - 2 * f) + l * f * g * (M[k] * g - M[k + 1] * f);
    }
    if (v.mr) { const c = ax * uz - az * ux, o = c > 0 ? c - v.mr[0] : -c - v.mr[1]; if (o > 0) y += v.mr[2] * Math.min(1, o / 0.08); }   // (gt85) marciapiedi rialzati sul ponte
    R.d = d; R.y = y + SOPRA; R.w = w; R.e = e;
  }
  return R.d < 1e8;
}
// superficie nel punto fra gli impalcati della cella V e il suolo g: { y, tubo }. Più impalcati quasi alla stessa quota fanno
// una media pesata dalla distanza dal bordo (rampe che si staccano, canne che si toccano): spostandosi non si salta mai
const _sv = { y: 0, tubo: false };
// chi sta sul suolo sopra una galleria poco profonda, o ci salta, non cade nel tubo (gt60): l'auto dà la quota vera delle ruote, gli
// altri una quota con un margine (da -0,6 a +0,6 m). Dove il terreno è aperto (imbocco) la volta non c'è e vale il tubo. Su oltre 1,6:
// la telecamera, che in galleria sta in alto dietro l'auto e deve restare nel tubo
function sullaVolta(ty, x, z, y, g, su, t) {
  if (su < 1 && ty < y - 0.8 && g < y + 0.4 && g > y - 0.4) return true;
  if (su > 1.6 || g < ty + 1.2 || y < g - 0.65 || (su < 1 ? y < g : y > g + 0.9)) return false;
  return !bucato(t, x, z);
}
const VOLTA = 6.2, bucato = (t, x, z) => !!(t && t.ho && t.ho.has(Math.floor((z - t.oz) / t.gs) * t.cpt + Math.floor((x - t.ox) / t.gs)));   // altezza della volta (buildTunnels); dove il terreno è aperto per l'imbocco
function suVia(V, x, z, y, g, su, t) {
  let top = -1e9, tb = 0, ty = 0, alta = -1e9;
  for (const q of V) { const v = q.v; v.on = sullaVia(v, q.k, x, z); if (!v.on) continue; if (v.tubo) { v.on = y < 1e8 && y < v.r.y + 3.5 && y > v.r.y - 3 && !sullaVolta(v.r.y, x, z, y, g, su, t);
    if (!v.on && y > v.r.y && y < v.r.y + VOLTA && v.r.y > alta && (g > y + 0.4 && v.r.e <= 0 || bucato(t, x, z))) alta = v.r.y; }   // (gt71) fra la carreggiata e la volta, col monte sopra la testa: ci sta chi vola, e sotto ha la strada
    else if (v.r.y >= y + su) v.on = false; else if (v.r.y > top && v.r.y > g - 0.6) top = v.r.y; }
  if (top > -1e8) {
    let W = 0, S = 0, m = 0; for (const q of V) { const v = q.v; if (!v.on || v.tubo || v.r.y < top - 0.7) continue; const w = v.r.w * Math.min(1, 0.05 + (v.hw - v.r.d) / 1.5) + 1e-6; W += w; S += w * v.r.y; if (v.r.w > m) m = v.r.w; }
    const d = S / W - g; if (d > 0) g += d * (m + (1 - m) * Math.min(1, Math.max(0, (d - 0.15) / 0.3)));   // dove il suolo cade via l'impalcato regge da solo
  }
  let W = 0, S = 0; for (const q of V) { const v = q.v; if (!v.on || !v.tubo) continue; const w = v.r.w * Math.min(1, 0.05 + (v.hw - v.r.d) / 2) + 1e-6, yv = v.r.e > 0 && g < v.r.y ? v.r.y + (g - v.r.y) * liscio(v.r.e / 3) : v.r.y,   // uscita in cima a una salita: fuori dal tubo il piano non continua a salire in aria, scende con la strada (in Via Tissoni si cadeva da 2 m)
    dy = Math.abs(yv - y) + 0.3; W += w / dy; S += w / dy * yv; if (v.r.w > tb) tb = v.r.w; }
  if (!W && alta > -1e8) { _sv.y = alta; _sv.tubo = true; return _sv; }
  if (W) { ty = S / W; const d = g - ty; _sv.tubo = tb > 0.999; _sv.y = tb > 0.999 || Math.abs(d) > 0.8 ? ty : ty + d * (1 - tb); if (Math.abs(d) > 0.8) _sv.tubo = true; return _sv; }
  _sv.y = g; _sv.tubo = false; return _sv;
}
// spicchi sul fianco esterno dove una spezzata [x, y, z...] curva (gt60): fra un pezzo d'impalcato e il successivo restava un triangolo aperto e si
// vedeva il prato sotto. f(centro x, y, z, due angoli esterni a distanza hw dall'asse)
function spicchi(p, hw, f) {
  let u = null;
  for (let k = 0; k + 5 < p.length; k += 3) {
    const dx = p[k + 3] - p[k], dz = p[k + 5] - p[k + 2], L = Math.hypot(dx, dz); if (L < 0.05) continue; const nx = -dz / L, nz = dx / L;
    if (u) { const c = u[0] * nz - u[1] * nx; if (Math.abs(c) > 0.004) { const s = c > 0 ? -hw : hw, a = [p[k] + u[0] * s, p[k + 2] + u[1] * s], b = [p[k] + nx * s, p[k + 2] + nz * s]; if (c > 0) f(p[k], p[k + 1], p[k + 2], b, a); else f(p[k], p[k + 1], p[k + 2], a, b); } }
    u = [nx, nz];
  }
}
// due veicoli in sosta uno dentro l'altro, o a meno di 25 cm in fila: a e b [x, z, verso], A e B misure del catalogo (gt62)
const sopra = (a, A, b, B, m = 0.25) => {
  const dx = b[0] - a[0], dz = b[1] - a[1]; if (dx * dx + dz * dz > 49) return false;
  const s = Math.sin(a[2]), k = Math.cos(a[2]), S = Math.abs(Math.sin(b[2] - a[2])), K = Math.abs(Math.cos(b[2] - a[2]));
  return Math.abs(dx * s + dz * k) < (A.L + B.L * K + B.W * S) / 2 + (A.two ? -0.1 : m) && Math.abs(dx * k - dz * s) < (A.W + B.W * K + B.L * S) / 2 - 0.1;
};
const cambia = (m, g) => { const v = m.geometry; m.geometry = gemella(g); viaGemella(v); };   // forma nuova a una mesh a istanze
const FERMO = function (forza) { if (forza) THREE.Object3D.prototype.updateMatrixWorld.call(this, true); };
// cartelli stradali e dei caselli, illuminati di sera
const matCartello = (map) => glow(new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, emissive: 0x222222 }), 0.75);
export class World {
  constructor(scene, meta, far, M, opts) {
    this.scene = scene; this.meta = meta; this.M = M; this.opts = opts; this.aloni = new Aloni(scene);
    this.TILE = meta.tile; this.GS = meta.gs; this.CPT = Math.round(meta.tile / meta.gs);
    this.tolls = [];   // caselli nei riquadri presenti (js/caselli.js)
    this.x0 = meta.x0; this.z0 = meta.z0; this.ntx = meta.ntx; this.ntz = meta.ntz;
    this.exists = new Set(meta.tiles.map(t => t[0] + '_' + t[1]));
    this.tiles = new Map(); this.sosta = new Sosta(scene, this.tiles); this.loading = new Map(); this.fails = new Map(); this.buildQueue = []; this.debris = []; this.svanenti = []; this.taken = new Set(); this.vetrine = opts.vetrine || []; this.dyn = []; this.dynT = [];
    this.spC = new Map(); this.spR = new Map(); this._q = 0;   // ingombri e stanze sconfinati nei riquadri vicini (spillOut)
    this.nearR = opts.nearR || 420;
    // porte dei negozi in cui si entra (data/negozi.json, js/interior.js), per riquadro del file e palazzo: la facciata le lascia libere
    this.porte = (opts.doors || []).map((o) => [o.x + Math.sin(o.a) * 1.5, o.z + Math.cos(o.a) * 1.5]);
    this.doorT = new Map(); for (const o of opts.doors || []) { let m = this.doorT.get(o.t); if (!m) this.doorT.set(o.t, m = new Map()); if (!m.has(o.b)) m.set(o.b, []); m.get(o.b).push(o); }
    this.alberiR = { low: 0, mid: 62, high: 100 }[opts.q] ?? 62;   // fin dove i gruppi hanno gli alberi ricchi (js/alberi.js)
    this.pg = propGeos(); prepara(this.pg); this.ug = umbrellaGeos();
    this.cambi = 0;   // (gt71) quante volte è cambiato quello che c'è attorno: js/contatto.js rilegge
    this.arrivi = []; this.inArrivo = []; this.corsa = false;
    this.maskData = new Uint8Array(this.ntx * this.ntz);   // 0 riquadro lontano in vista, 255 sostituito da quello vero, in mezzo sta sfumando
    this.maskTex = new THREE.DataTexture(this.maskData, this.ntx, this.ntz, THREE.RedFormat); this.maskTex.unpackAlignment = 1;
    this.maskTex.magFilter = this.maskTex.minFilter = THREE.NearestFilter; this.maskTex.needsUpdate = true;
    this.fac = new Facciate(this, opts.q);   // (gt62) balconi veri vicino alla camera
    this.buildFar(far);
  }
  // ---------- mondo lontano (js/lontano.js): si vede dove non c'è un riquadro pronto, e sfuma quando arriva
  buildFar(F) { this.far = F; this.lon = F.S ? new Lontano(this, F, V, this.opts.q) : { segna() {}, passo() {}, alberi() {} }; if (F.S && F.S.lam) luceLontana(F.S.lam, this.x0, this.z0, (x, z) => this.farHeight(x, z)); }   // senza lontano.bin (prove in Node coi soli dati di far.json) non si disegna
  setMask(i, j, on, secco) { this.lon.segna(i, j, on, secco); }
  // le balze di bordo di questo riquadro e dei quattro accanto: ognuna accesa finché di là non c'è un riquadro pronto
  orlo(i, j) {
    const V4 = [[0, -1], [0, 1], [-1, 0], [1, 0]], pronto = (a, b) => { const t = this.tiles.get(a + '_' + b); return !!t && !!t.ready; };
    for (const [a, b] of [[0, 0], ...V4]) { const t = this.tiles.get((i + a) + '_' + (j + b)); if (t && t.balze) V4.forEach(([c, d], q) => { t.balze[q].visible = !pronto(i + a + c, j + b + d); }); }
  }

  // ---------- altezze
  farHeight(x, z) {
    const F = this.far, s = F.step; let i = (x - this.x0) / s, j = (z - this.z0) / s;
    const i0 = Math.max(0, Math.min(F.nx - 2, Math.floor(i))), j0 = Math.max(0, Math.min(F.nz - 2, Math.floor(j)));
    const fi = Math.max(0, Math.min(1, i - i0)), fj = Math.max(0, Math.min(1, j - j0)); const h = F.h, n = F.nx;
    return (h[j0 * n + i0] * (1 - fi) * (1 - fj) + h[j0 * n + i0 + 1] * fi * (1 - fj) + h[(j0 + 1) * n + i0] * (1 - fi) * fj + h[(j0 + 1) * n + i0 + 1] * fi * fj) / 10;
  }
  groundAt(x, z) {
    const ti = Math.floor((x - this.x0) / this.TILE), tj = Math.floor((z - this.z0) / this.TILE);
    const t = this.tiles.get(ti + '_' + tj);
    if (!t) return this.farHeight(x, z);
    const C = this.CPT, n = C + 1; let i = (x - t.ox) / this.GS, j = (z - t.oz) / this.GS;
    const i0 = Math.max(0, Math.min(C - 1, Math.floor(i))), j0 = Math.max(0, Math.min(C - 1, Math.floor(j)));
    const fi = i - i0, fj = j - j0; const h = t.h;
    if (t.sa) { const s = t.sa.m.get(j0 * C + i0); if (s) return salto(t.sa, s, x, z, fi, fj); }   // (gt87) muri dei terrazzamenti
    const a = h[j0 * n + i0], b = h[j0 * n + i0 + 1], c = h[(j0 + 1) * n + i0], d = h[(j0 + 1) * n + i0 + 1];
    // stessi triangoli della mesh (diagonale b-c)
    if (fi + fj <= 1) return a + (b - a) * fi + (c - a) * fj;
    return d + (c - d) * (1 - fi) + (b - d) * (1 - fj);
  }
  // superficie guidabile: terreno o impalcato di un ponte (il più alto sotto y+tolleranza)
  surfaceAt(x, z, y = 1e9, su = 1.6, veri = 0) {   // veri: senza i piani di comodo che non si vedono, 1 le terrazze finte, 2 anche i tetti su cui si è atterrati (chi vola tocca le facce disegnate, gt71). su: di quanto si sale su un impalcato (l'auto poco: il ciglio della via di sopra non la solleva, gt60)
    let g = this.groundAt(x, z);
    const ti = Math.floor((x - this.x0) / this.TILE), tj = Math.floor((z - this.z0) / this.TILE);
    const k = ti + '_' + tj, t = this.tiles.get(k);
    for (const g of this.roomsK(k, t)) {   // dentro un'officina: pavimento in piano, rampa corta sulla soglia
      if (!g.out || y < g.fl - 3) continue; const p = garLocal(g, x, z); if (!p) continue;
      return p[1] < 1.2 ? g.out + (g.fl - g.out) * Math.max(0, p[1]) / 1.2 : g.fl;
    }
    if (t && t.swGrid) g += this.sidewalkLift(t, x, z);
    const V = this.vie && this.vie.get(Math.floor((x - this.x0) / VIAC) * 65536 + Math.floor((z - this.z0) / VIAC));
    if (V) {
      const s = suVia(V, x, z, y, g, su, t); if (s.tubo) return s.y;   // dentro una galleria conta l'impalcato, non il monte sopra
      g = s.y;
    }
    // moli, dighe e pennelli (gt50): il piano di sopra si calpesta (a piedi e in auto) se ci si arriva da sopra o di lato
    const pk = this.pierK && this.pierK.get(k);
    if (pk) for (const p of pk.values()) if (!(veri && p.finto) && x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1 && p.top > g && p.top < y + (p.finto ? 0.5 : 1.6) && inRing(x, z, p.r)) g = p.top;   // la terrazza finta non solleva chi sta sul tetto vero, più basso (gt71)
    if (t && t.piani) g = solaioAt(t.piani, x, z, y, g);   // (gt60) piazze pensili, parcheggi sopra e sotto (js/complesso.js)
    const rp = this.ramps && this.ramps.get(k);
    if (rp) for (const r of rp) {   // rampe dei salti (js/stunts.js): cuneo pieno che sale lungo la sua direzione
      if (r.y === null) continue; const ex = x - r.x, ez = z - r.z, a = ex * r.dx + ez * r.dz, b = ex * r.dz - ez * r.dx;
      if (a < 0 || a > r.L || Math.abs(b) > r.W / 2) continue;
      const top = r.y + r.H * a / r.L; if (top > g && top < y + 1.6) g = top;
    }
    // (gt59) tetti piani su cui si è atterrati (js/para.js, js/velivoli.js): si calpestano; pochi e solo quando ci sono
    if (veri < 2 && this.tetti && this.tetti.length) for (const p of this.tetti) if (p.top > g && p.top < y + 1.6 && x > p.bb[0] && x < p.bb[2] && z > p.bb[1] && z < p.bb[3] && inRing(x, z, p.r)) g = p.top;
    return g;
  }
  // dove sta chi va a piedi in (x, z) senza sapere altro (gt60): la superficie più alta, ma mai sui binari né in autostrada: sotto quei
  // ponti si passa, sopra no
  suolo(x, z) {
    const y = this.surfaceAt(x, z), V = this.vie && this.vie.get(Math.floor((x - this.x0) / VIAC) * 65536 + Math.floor((z - this.z0) / VIAC)); let b = 1e9;
    if (V) for (const q of V) if (q.v.proibito && sullaVia(q.v, q.k, x, z) && q.v.r.y > y - 1 && q.v.r.y < b) b = q.v.r.y;
    return b < 1e9 ? this.surfaceAt(x, z, b - 1.7) : y;
  }
  // (gt72) il soffitto sopra chi sta in (x, z) su un piano a quota y circa: la volta di una galleria o il sotto dell'impalcato più basso; 1e9 all'aperto
  soffitto(x, z, y) {
    const V = this.vie && this.vie.get(Math.floor((x - this.x0) / VIAC) * 65536 + Math.floor((z - this.z0) / VIAC)); if (!V) return 1e9; let c = 1e9, g = null;
    for (const q of V) {
      const v = q.v, r = v.r; if (!sullaVia(v, q.k, x, z)) continue;
      if (!v.tubo) { if (r.w > 0.5 && r.y > y + 1.6 && r.y - 0.9 < c) c = r.y - 0.9; continue; }
      if (r.e > 0 || y > r.y + 3.5 || y < r.y - 3) continue; if (g === null) g = this.groundAt(x, z); if (sullaVolta(r.y, x, z, y, g, 0.6, null)) continue; const h = v.ped ? r.y + ALTO : r.y + 4.6 + Math.min(1.6, Math.max(0, v.hw - 0.5 - r.d)); if (h < c) c = h;
    }
    return c;
  }
  // ponti e gallerie di un riquadro nell'indice del piano di guida (una volta sola: ogni riquadro toccato li ripete)
  impalca(t) {
    const V = this.vie || (this.vie = new Map()), S = this.vieN || (this.vieN = new Set());
    for (const [L, tubo] of [[t.tunnels, true], [t.bridges, false]]) for (const u of L) {
      const n = (tubo ? 'g' : 'p') + u.id + '_' + u.p[0] + '_' + u.p[2]; if (S.has(n)) continue; S.add(n);
      const v = viaDi(u, tubo); if (!v) continue; const m = v.hw + v.E;
      for (let k = 0; k + 1 < v.n; k++) {
        const x0 = Math.min(v.X[k], v.X[k + 1]) - m, x1 = Math.max(v.X[k], v.X[k + 1]) + m, z0 = Math.min(v.Z[k], v.Z[k + 1]) - m, z1 = Math.max(v.Z[k], v.Z[k + 1]) + m;
        for (let i = Math.floor((x0 - this.x0) / VIAC); i <= Math.floor((x1 - this.x0) / VIAC); i++) for (let j = Math.floor((z0 - this.z0) / VIAC); j <= Math.floor((z1 - this.z0) / VIAC); j++) {
          const c = i * 65536 + j; if (!V.has(c)) V.set(c, []); const A = V.get(c); if (A.length && A[A.length - 1].v === v) A[A.length - 1].k.push(k); else A.push({ v, k: [k] });
        }
      }
    }
  }
  // rampa: piede in (x, z) alla quota y (null finché non si sa), lunga L verso a, larga W, alta H in cima; vale in tutti i riquadri che tocca
  addRamp(r) {
    r.dx = Math.sin(r.a); r.dz = Math.cos(r.a); if (!this.ramps) this.ramps = new Map();
    const xs = [r.x, r.x + r.dx * r.L], zs = [r.z, r.z + r.dz * r.L], m = r.W;
    for (let i = Math.floor((Math.min(...xs) - m - this.x0) / this.TILE); i <= Math.floor((Math.max(...xs) + m - this.x0) / this.TILE); i++)
      for (let j = Math.floor((Math.min(...zs) - m - this.z0) / this.TILE); j <= Math.floor((Math.max(...zs) + m - this.z0) / this.TILE); j++) {
        const k = i + '_' + j; if (!this.ramps.has(k)) this.ramps.set(k, []); this.ramps.get(k).push(r);
      }
    return r;
  }
  tunnelAt(x, z, y) {   // nome della galleria in cui si trova il punto (o null)
    const t = this.tiles.get(Math.floor((x - this.x0) / this.TILE) + '_' + Math.floor((z - this.z0) / this.TILE));
    if (!t) return null;
    for (const tu of t.tunnels) {
      const p = tu.p, hw = tu.w / 2 + 1;
      for (let k = 0; k + 5 < p.length; k += 3) {
        const ax = p[k], az = p[k + 2], dx = p[k + 3] - ax, dz = p[k + 5] - az, L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        if ((x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2 < hw * hw && y - p[k + 1] - (p[k + 4] - p[k + 1]) * u < 1.6 && p[k + 1] + (p[k + 4] - p[k + 1]) * u - y < 3) return tu.n || 'Galleria';
      }
    }
    return null;
  }
  // (gt71) quota della carreggiata se (x, y, z) è dentro una galleria, se no null: per chi ci vola
  canna(x, z, y) {
    const V = this.vie && this.vie.get(Math.floor((x - this.x0) / VIAC) * 65536 + Math.floor((z - this.z0) / VIAC)); if (!V) return null;
    const s = suVia(V, x, z, y, this.groundAt(x, z), 0.85, this.tileAt(x, z)); return s.tubo ? s.y : null;
  }
  isWater(x, z) { return this.groundAt(x, z) < -0.6; }
  // moli, dighe e pennelli entro r (per le barche: sono muri): [{ r: anello, top }]
  piersNear(x, z, r) {
    const out = [];
    for (let i = Math.floor((x - r - this.x0) / this.TILE); i <= Math.floor((x + r - this.x0) / this.TILE); i++)
      for (let j = Math.floor((z - r - this.z0) / this.TILE); j <= Math.floor((z + r - this.z0) / this.TILE); j++) {
        const pk = this.pierK && this.pierK.get(i + '_' + j); if (!pk) continue;
        for (const p of pk.values()) if (x + r > p.x0 && x - r < p.x1 && z + r > p.z0 && z - r < p.z1 && !out.includes(p)) out.push(p);
      }
    return out;
  }
  // ---------- dove si cammina (per i pedoni): la mappa delle superfici del riquadro letta una volta, a metà risoluzione.
  // G pavimentazione e R asfalto: 0,5 sul bordo, 1 a 1,2 m dentro, 0 a 1,2 m fuori. -1 se il riquadro non c'è.
  walkGrid(t) { if (t.wg) return t.wg; const g = this.walkGridA(t); for (;;) { const r = g.next(); if (r.done) return r.value; } }
  // (gt67) a fette, ultima tappa della costruzione di un riquadro: fatta tutta quando serviva fermava il gioco 4-14 ms
  *walkGridA(t) {
    if (t.wg) return t.wg;
    const N = 256, cv = this._wcv || (this._wcv = Object.assign(document.createElement('canvas'), { width: N, height: N }));
    const cx = this._wcx || (this._wcx = cv.getContext('2d', { willReadFrequently: true }));
    cx.clearRect(0, 0, N, N); cx.drawImage(t.im, 0, 0, N, N); const px = cx.getImageData(0, 0, N, N).data;
    const G = new Uint8Array(N * N), R = new Uint8Array(N * N), B = new Uint8Array(N * N); yield; if (t.wg) return t.wg;
    for (let q = 0; q < N * N; q++) { R[q] = px[q * 4]; G[q] = px[q * 4 + 1]; B[q] = px[q * 4 + 2]; }
    if (t.cor) { const [pal, r] = t.cor; let q = 0; for (let e = 0; e < r.length; e += 2) { const n = r[e + 1]; if (pal[r[e]][2]) for (let k = q; k < q + n; k++) if (G[k] < 150) G[k] = 0; q += n; } }   // (gt62) cortili e spiazzi: il fondo è pavimentato ma per chi cammina restano terra
    // sotto i portici è tutto pavimento
    yield; const cs = this.TILE / N;
    for (const r of t.porF || []) {
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0, r[k]); x1 = Math.max(x1, r[k]); z0 = Math.min(z0, r[k + 1]); z1 = Math.max(z1, r[k + 1]); }
      const i0 = Math.max(0, Math.floor((x0 - t.ox) / cs)), i1 = Math.min(N - 1, Math.floor((x1 - t.ox) / cs)), j0 = Math.max(0, Math.floor((z0 - t.oz) / cs)), j1 = Math.min(N - 1, Math.floor((z1 - t.oz) / cs));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = t.ox + (i + 0.5) * cs, z = t.oz + (j + 0.5) * cs; let inside = false;
        for (let k = 0, m = r.length - 2; k < r.length; m = k, k += 2) { const xa = r[k], za = r[k + 1], xb = r[m], zb = r[m + 1]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) inside = !inside; }
        if (inside) { G[j * N + i] = 255; R[j * N + i] = 0; }
      }
    }
    if (t.piani) yield* solaiGrid(t, G, R, N, cs);
    // passerelle dove vanno i passanti (br.cm): l'impalcato è pavimento, sfumato sui bordi come nella mappa
    for (const br of t.bridges) {
      if (!br.cm && !br.mr) continue; yield; const p = br.p, hw = br.w / 2 + 0.3, mr = br.mr;
      for (let k = 0; k + 5 < p.length; k += 3) {
        const ax = p[k], az = p[k + 2], dx = p[k + 3] - ax, dz = p[k + 5] - az, L2 = dx * dx + dz * dz || 1, m = hw + 1.2;
        const i0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - m - t.ox) / cs)), i1 = Math.min(N - 1, Math.floor((Math.max(ax, ax + dx) + m - t.ox) / cs)), j0 = Math.max(0, Math.floor((Math.min(az, az + dz) - m - t.oz) / cs)), j1 = Math.min(N - 1, Math.floor((Math.max(az, az + dz) + m - t.oz) / cs));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = t.ox + (i + 0.5) * cs - ax, z = t.oz + (j + 0.5) * cs - az, u = Math.max(0, Math.min(1, (x * dx + z * dz) / L2)), d = Math.hypot(x - dx * u, z - dz * u), v = 255 * Math.min(1, 0.5 + (mr ? Math.min(hw - 0.3 - d, d - Math.min(mr[0], mr[1])) : hw - d) / 2.4);
          if (v > G[j * N + i]) G[j * N + i] = v;
        }
      }
    }
    return t.wg || (t.wg = { G, R, B, N });
  }
  _wq(x, z, ch) {
    const t = this.tiles.get(Math.floor((x - this.x0) / this.TILE) + '_' + Math.floor((z - this.z0) / this.TILE)); if (!t) return -1;
    const W = this.walkGrid(t), N = W.N, A = W[ch], u = (x - t.ox) / this.TILE * N - 0.5, v = (z - t.oz) / this.TILE * N - 0.5;
    const i = Math.max(0, Math.min(N - 2, Math.floor(u))), j = Math.max(0, Math.min(N - 2, Math.floor(v))), fu = Math.max(0, Math.min(1, u - i)), fv = Math.max(0, Math.min(1, v - j)), q = j * N + i;
    return ((A[q] * (1 - fu) + A[q + 1] * fu) * (1 - fv) + (A[q + N] * (1 - fu) + A[q + N + 1] * fu) * fv) / 255;
  }
  paveAt(x, z) { return this._wq(x, z, 'G'); }
  roadAt(x, z) { return this._wq(x, z, 'R'); }
  esiste(x, z) { return this.exists.has(Math.floor((x - this.x0) / this.TILE) + '_' + Math.floor((z - this.z0) / this.TILE)); }
  tileAt(x, z) { return this.tiles.get(Math.floor((x - this.x0) / this.TILE) + '_' + Math.floor((z - this.z0) / this.TILE)) || null; }
  // che zona è (per i tipi di pedoni): 'mare' vicino alla riva, 'centro' dove ci sono tanti negozi, 'periferia' tra le case, 'collina' altrove
  zoneAt(x, z) {
    const t = this.tileAt(x, z); if (!t) return 'collina';
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; for (const r of [40, 80, 130]) if (this.groundAt(x + Math.sin(a) * r, z + Math.cos(a) * r) < -0.5) return 'mare'; }
    if (t.zk === undefined) {
      let shops = 0, bld = 0, all = true;
      for (let j = t.j - 1; j <= t.j + 1; j++) for (let i = t.i - 1; i <= t.i + 1; i++) {
        const q = this.tiles.get(i + '_' + j);
        if (q) { shops += (q.shops ? q.shops.length : 0) * (q === t ? 2 : 1); bld += q.b.length * (q === t ? 2 : 1); } else if (this.exists.has(i + '_' + j)) all = false;
      }
      const zk = shops >= 190 ? 'centro' : shops >= 50 || bld >= 220 ? 'periferia' : 'collina';
      if (!all) return zk;   // vicini ancora da caricare: la risposta vale per ora, non la ricordo
      t.zk = zk;
    }
    return t.zk;
  }

  // ---------- streaming
  // distanza che conta per l'ordine: (gt60) prima i riquadri dalla parte verso cui si va, che valgono fino a 200 m di meno
  distanza(cx, cz, px, pz) {
    const vm = this._vm, va = Math.hypot(vm[0], vm[1]), d = Math.hypot(cx - px, cz - pz);
    return va < 1 ? d : d - 200 * Math.min(1, va / 14) * ((cx - px) * vm[0] + (cz - pz) * vm[1]) / (va * (d + 80));
  }
  // quali riquadri tenere, lasciare e chiedere
  cerca(px, pz, R, tieni, now) {
    const T = this.TILE, want = [], i0 = Math.floor((px - R - this.x0) / T), i1 = Math.floor((px + R - this.x0) / T), j0 = Math.floor((pz - R - this.z0) / T), j1 = Math.floor((pz + R - this.z0) / T);
    for (const [k, t] of this.tiles) if (Math.hypot(t.ox + T / 2 - px, t.oz + T / 2 - pz) > tieni) this.unload(k);
    // un caricamento che non serve più (riquadro lasciato indietro) o che resta appeso (rete che cambia) libera il posto agli altri
    for (const ctl of this.loading.values()) {
      const far = Math.hypot(this.x0 + (ctl.i + 0.5) * T - px, this.z0 + (ctl.j + 0.5) * T - pz) > tieni;
      if (ctl.ready) { if (far) this.loading.delete(ctl.k); continue; }
      if (far) this.cancel(ctl);
      else if (now - ctl.t0 > ctl.tmax) { this.cancel(ctl); this.failed(ctl.k, 'tempo scaduto'); }
    }
    if (this.loading.size >= 4) return;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = i + '_' + j; if (!this.exists.has(k) || this.tiles.has(k) || this.loading.has(k)) continue; const f = this.fails.get(k); if (f && now < f.at) continue;
      const cx = this.x0 + (i + 0.5) * T, cz = this.z0 + (j + 0.5) * T, q = Math.hypot(cx - px, cz - pz); if (q < R) want.push([this.distanza(cx, cz, px, pz), i, j, k]);
    }
    want.sort((a, b) => a[0] - b[0]); for (const [, i, j, k] of want) { if (this.loading.size >= 4) break; this.load(i, j, k); }
  }
  update(px, pz, budgetMs = 6) {
    const R = this.nearR, T = this.TILE, tieni = this.keepR || R + 160;   // (gt59) keepR: in volo si tengono i riquadri più a lungo di quanto se ne chiedano (js/quota.js)
    const now = performance.now(), Q = this._qui, dt = Q ? (now - this._quiT) / 1000 : 0, vm = this._vm || (this._vm = [0, 0]); this._quiT = now;
    if (!Q) { this._qui = [px, pz]; this.salto = true; }
    else {
      const dx = px - Q[0], dz = pz - Q[1], f = Math.min(1, dt * 2); Q[0] = px; Q[1] = pz;
      if (Math.hypot(dx, dz) > 60) { this.salto = true; vm[0] = vm[1] = 0; } else if (dt > 0) { vm[0] += (dx / dt - vm[0]) * f; vm[1] += (dz / dt - vm[1]) * f; }
    }
    if (this.salto || budgetMs >= 40 || !(now < this._cerca)) { this._cerca = now + 90; this.cerca(px, pz, R, tieni, now); }   // (gt74) dieci volte al secondo bastano: a ogni fotogramma erano un centinaio di oggetti da buttare
    this.lon.passo(px, pz, now); this.aloni.passo(this.tiles);
    alberiLod(this, px, pz);
    // auto parcheggiate: modello completo entro ~55 m, semplificato oltre (si ricalcola ogni 3 m percorsi)
    if (!this._lodP || Math.hypot(px - this._lodP[0], pz - this._lodP[1]) > 3) {
      this._lodP = [px, pz];
      for (const t of this.tiles.values()) {
        if (!t.cars) continue;
        const near = Math.hypot(Math.max(0, Math.abs(px - t.ox - T / 2) - T / 2), Math.max(0, Math.abs(pz - t.oz - T / 2) - T / 2)) < this.medio + 12;
        if (near || t.carNear) { this.carLod(t, near ? px : 1e9, near ? pz : 1e9); t.carNear = near; }
      }
    }
    const t0 = performance.now(); let lim = 0, fatto = false; this.speso = 0;
    // di filato finché manca il riquadro nel punto chiesto, che per chi guida è fino a 110 m più avanti: è la rete di sicurezza dei telefoni lenti, senza la quale andando forte ci si
    // arriva sopra prima che sia costruito. (gt74) Non quando lì un riquadro non c'è mai, come in mare: sul lungomare tutto si costruiva in fotogrammi da 40-70 ms
    this.salto = false; if (!this.keepR && this.esiste(px, pz)) { const h = this.tileAt(px, pz); if (!h || !h.ready) { this.salto = true; budgetMs = Math.max(budgetMs, 40); } }
    this.corsa = budgetMs >= 40; lim = budgetMs; while ((this._job || this.buildQueue.length) && performance.now() - t0 < lim) {
      let J = this._job;
      if (!J) {
        const di = (a) => this.distanza(a.ox + T / 2, a.oz + T / 2, px, pz); this.buildQueue.sort((a, b) => di(a) - di(b));
        const job = this.buildQueue.shift();
        if (this.loading.get(job.k) !== job.ctl) continue;
        J = this._job = { job, it: this.buildSteps(job) };
      }
      const job = J.job; lim = budgetMs * (Math.hypot(job.ox + T / 2 - px, job.oz + T / 2 - pz) < 140 ? 1.5 : 1);   // (gt67) quello che si ha davanti ha più tempo
      try { fatto = true; const o = J.it.next(); if (o.done) this._job = null; else if (o.value === 1 && budgetMs < 40) break; } catch (e) {   // un riquadro che non si costruisce non deve bloccare gli altri: si butta e si riprova più tardi
        this._job = null;
        console.warn('tile', job.k, 'costruzione', e && e.message); this.loading.delete(job.k);
        if (this.tiles.has(job.k)) this.unload(job.k);
        const f = this.fails.get(job.k) || { n: 0, at: 0 }; f.n++; f.at = performance.now() + 5000 * f.n; this.fails.set(job.k, f); if (f.n >= 3) this.exists.delete(job.k);
      }
    }
    if (fatto) this.speso = performance.now() - t0;
  }
  // (gt67) prima di disegnare: i pezzi in fila si mandano alla scheda grafica, fino a max byte a fotogramma
  arriva(max) {
    const V = this.inArrivo; for (const o of V) o.frustumCulled = true; V.length = 0; if (!this.arrivi.length) return;
    let w = 0; while (this.arrivi.length && w < max) { const [o, t, p] = this.arrivi.shift(); if (t.dead || !o.parent) continue; o.frustumCulled = false; V.push(o); w += p; }
  }
  // (gt74) le immagini di un riquadro vanno alla scheda grafica prima degli oggetti che le portano, al più 700 KB a fotogramma: l'atlante delle insegne del centro ne fa 6 MB e tutto
  // insieme fermava il gioco. Il quadro si riserva vuoto e si riempie a strisce; mipmap alla fine. dataReady torna vero: se il contesto grafico si perde, three.js la rimanda intera
  *invia(t, L) {
    const R = this.opts.renderer; if (!R) return; let w = 0;
    for (const x of L) {
      const I = x.image, K = I.width * I.height * 4; if (w && w + Math.min(K, 7e5) > 7e5) { w = 0; yield 1; if (t.dead) return; }
      if (K < 1.2e6 || !x.isCanvasTexture) { R.initTexture(x); w += K; continue; }
      const h = Math.max(8, Math.floor(7e5 / 4 / I.width)), cv = document.createElement('canvas'), g = (cv.width = I.width, cv.height = h, cv.getContext('2d')), q = new THREE.Texture(cv), M = x.generateMipmaps;
      x.source.dataReady = false; R.initTexture(x); x.generateMipmaps = false; const T0 = R.properties.get(x).__webglTexture;
      for (let y = 0; y < I.height; y += h) {
        const n = Math.min(h, I.height - y); if (n < h) cv.height = n; else g.clearRect(0, 0, I.width, h); g.drawImage(I, 0, -y);
        if (y + n >= I.height) { x.generateMipmaps = M; x.source.dataReady = true; }
        R.copyTextureToTexture(q, x, null, { x: 0, y: I.height - y - n }); yield 1; if (t.dead) return;
      }
      w = 0; if (R.properties.get(x).__webglTexture !== T0) x.needsUpdate = true;   // contesto perso a metà: si rimanda tutta
    }
  }
  inFila(o, t = o) { const g = o.geometry; let p = g.index ? g.index.array.byteLength : 0; for (const k in g.attributes) p += g.attributes[k].array.byteLength; this.arrivi.push([o, t, p]); }   // anche le case e i terreni lontani
  pending() { return this.loading.size + (this._job ? 1 : 0); }
  load(i, j, k) {
    // più tentativi falliti, più tempo per finire (rete lenta ma viva)
    const n = (this.fails.get(k) || { n: 0 }).n, ctl = { k, i, j, cancelled: false, ready: false, t0: performance.now(), tmax: 20000 + 10000 * n, ac: new AbortController(), im: null };
    this.loading.set(k, ctl);
    const jp = fetch(`data/t/${k}.json?v=${V}`, { signal: ctl.ac.signal }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    const ip = new Promise((res, rej) => { const im = ctl.im = new Image(); im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im));   // decodificata prima, fuori dal filo del gioco
      im.onerror = () => rej(new Error('png')); im.src = `data/t/${k}.png?v=${V}`; });
    Promise.all([jp, ip]).then(([d, im]) => { if (ctl.cancelled) return; ctl.ready = true; this.fails.delete(k); this.buildQueue.push({ k, i, j, d, im, ox: d.ox, oz: d.oz, ctl }); })
      .catch((e) => { if (ctl.cancelled) return; ctl.cancelled = true; ctl.ac.abort(); if (this.loading.get(k) === ctl) this.loading.delete(k); this.failed(k, e && e.message); });
  }
  cancel(ctl) {
    ctl.cancelled = true; ctl.ac.abort();
    if (ctl.im && !ctl.im.complete) { ctl.im.onload = ctl.im.onerror = null; ctl.im.src = ''; }
    if (this.loading.get(ctl.k) === ctl) this.loading.delete(ctl.k);
  }
  // rete che singhiozza: si riprova dopo un po' (sempre più a lungo); solo dopo tanti tentativi il riquadro resta quello lontano
  failed(k, why) {
    const f = this.fails.get(k) || { n: 0, at: 0 }; f.n++; f.at = performance.now() + Math.min(30000, 1500 * 2 ** (f.n - 1)); this.fails.set(k, f);
    console.warn('tile', k, 'tentativo', f.n, why); if (f.n >= 8) this.exists.delete(k);
  }
  // riempie le istanze vicine (complete) di ogni modello e dice chi è lontano (semplici: js/sosta.js); le auto abbattute restano dove sono
  carLod(t, px, pz) {
    const d = this._lodD || (this._lodD = new THREE.Object3D()), col = this._lodC || (this._lodC = new THREE.Color());
    for (const S of t.cars) {
      const cur = new Map();
      for (const c of S.items) if (c._b && c._b.dead && c._b.parts.length) { const [m, i] = c._b.parts[0]; const mm = new THREE.Matrix4(); m.getMatrixAt(i, mm); cur.set(c, mm); }
      const nh = new Map(); S.lontane.length = 0;
      for (const c of S.items) {
        if (c._gone) continue;
        const dd = Math.hypot(c[0] - px, c[1] - pz), dis = autoDi(VEHICLES[c._v].P), near = c._near = vicinaPronta(c._v) && dd < (dis ? (c._near ? 41 : 35) : c._near ? 62 : 52) - (this.opts.bassa ? 18 : 0);   // (gt62) qualità bassa: le auto in sosta sono di più, modello intero fino a 34 m. (gt64) le auto disegnate da 35 m reggono il modello semplice, e la vicina ha più triangoli. (gt67) Finché la vicina non è pronta resta la lontana
        if (!near) { const mm = cur.get(c); c._f = dis && !c._b.dead && dd < this.medio + (c._f && c._f.media ? 6 : 0) && mediaDi(c._v) ? this.sosta.forma(c._v, true) : S.f; if (mm) c._f.setMatrixAt(c, mm); S.lontane.push(c); c._b.parts = [[c._f, c]]; continue; }
        let set = S.hi.get(c._v);
        if (!set) {   // primo veicolo di questo tipo vicino: creo il suo modello completo
          const n = S.items.reduce((q, o) => q + (o._v === c._v ? 1 : 0), 0);
          set = vehHi(c._v).map((part) => { const m = new THREE.InstancedMesh(gemella(part.geo), part.mat, n); m.castShadow = true; m.receiveShadow = true; m.count = 0;
            m.boundingSphere = S.sfera; m.matrixAutoUpdate = false; S.group.add(m); return m; });
          if (set[0].geometry.index !== vehLo(c._v)[0].geo.index) { const m = set.ombra = ombraDi(set[0], vehLo(c._v)[0].geo); for (const q of set) q.castShadow = false; S.group.add(m); }
          S.hi.set(c._v, set);
        }
        const slot = nh.get(c._v) || 0; nh.set(c._v, slot + 1); if (!slot) { set.auto = []; set.nv = undefined; } set.auto.push(c);
        let mm = cur.get(c); if (!mm) { d.position.set(c[0], c._y, c[1]); d.rotation.set(-c._p, c[2], -c._r, 'YXZ'); d.scale.set(1, 1, 1); d.updateMatrix(); mm = d.matrix; }
        for (const m of set) { m.setMatrixAt(slot, mm); tintaIstanza(col, c[3], VEHICLES[c._v]); m.setColorAt(slot, col); }
        c._b.parts = set.map((m) => [m, slot]);
      }
      const fin = (L, n) => { if (!n) L.auto = null; for (const m of L) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } if (L.ombra) { L.ombra.count = n; L.ombra.visible = n > 0; } };
      for (const [v, L] of S.hi) fin(L, nh.get(v) || 0);
    }
    this.sosta.vecchia = true;
  }
  // fin dove le auto in sosta disegnate hanno il modello vicino (carLod): chi le chiede guarda un po' più in là
  get vicino() { return this.opts.bassa ? 23 : 41; }
  get medio() { return this.opts.bassa ? 50 : 95; }   // (gt92) fin dove hanno quello di mezzo (js/medie.js)
  // (gt64) le forme disegnate sono arrivate a riquadri già fatti: stesse istanze, geometria nuova
  // k: è pronta solo la vicina di quel veicolo
  rifaiAuto(k) { this._lodP = null; if (k === undefined) this.sosta.rifai(); for (const t of this.tiles.values()) for (const S of t.cars || []) for (const [v, L] of S.hi) if (k === undefined || k === v) { vehHi(v).forEach((p, i) => { cambia(L[i], p.geo); }); if (L.ombra) L.ombra.forma(vehLo(v)[0].geo); } }
  // f(auto) per ogni auto in sosta entro r da un punto
  parkedIn(x, z, r, f) { let dd;   // f(auto, distanza)
    for (const t of this.tiles.values()) {
      if (!t.cars || x < t.ox - r || z < t.oz - r || x > t.ox + this.TILE + r || z > t.oz + this.TILE + r) continue;
      for (const S of t.cars) for (const c of S.items) if (!c._gone && !(c._b && c._b.dead) && (dd = Math.hypot(c[0] - x, c[1] - z)) < r) f(c, dd);
    }
  }
  // auto in sosta entro r da un punto (per salirci): la più vicina non abbattuta, o null
  parkedNear(x, z, r) {
    let best = null, bd = r;
    for (const t of this.tiles.values()) {
      if (!t.cars || x < t.ox - r || z < t.oz - r || x > t.ox + this.TILE + r || z > t.oz + this.TILE + r) continue;
      for (const S of t.cars) for (const c of S.items) { if (c._gone || (c._b && c._b.dead)) continue; const dd = Math.hypot(c[0] - x, c[1] - z); if (dd < bd) { bd = dd; best = c; } }
    }
    return best;
  }
  // toglie un'auto in sosta dal mondo (qualcuno l'ha presa): sparisce il modello e i suoi ingombri
  takeParked(c) {
    const t = c._t; c._gone = true; this.taken.add(c._k);
    if (c._b) { c._b.dead = true; c._b.parts = []; }
    if (!t.cars) return;   // (gt74) il riquadro si sta ancora facendo: ci sono già gli ingombri ma non le auto, e chi non c'è più non la si mette
    const P = this._lodP; this.carLod(t, t.carNear && P ? P[0] : 1e9, t.carNear && P ? P[1] : 1e9);   // appena caricato un riquadro il punto non c'è: lo rifà il prossimo giro
  }
  // (gt90) la scheda grafica ha perso tutto (il telefono era passato a un'altra app): i riquadri non hanno più la loro copia e si rifanno
  rifai() { for (const k of [...this.tiles.keys()]) this.unload(k); }
  unload(k) {
    const t = this.tiles.get(k); if (!t) return;
    t.dead = true; this.sosta.vecchia = true; this.cambi++; this.aloni.vecchi = true; this.scene.remove(t.group);
    t.group.traverse((o) => { if (o.isInstancedMesh) { o.dispose(); viaGemella(o.geometry); } else if (o.geometry) o.geometry.dispose(); });   // (gt62) alberi, auto e ombrelloni hanno il modello in comune con gli altri riquadri: buttarlo voleva dire rimandarlo tutto alla scheda grafica al fotogramma dopo; si liberano solo le matrici
    if (t.splat) t.splat.dispose(); if (t.tmat) t.tmat.dispose();
    for (const r of t.own || []) r.dispose();
    for (const [M, key, it] of t.spill || []) { const L = M.get(key); if (!L) continue; const i = L.indexOf(it); if (i >= 0) L.splice(i, 1); if (!L.length) M.delete(key); }
    this.tiles.delete(k); this.setMask(t.i, t.j, false); this.orlo(t.i, t.j);
  }

  // ---------- costruzione di un riquadro
  // (gt52) la costruzione va a tappe, così un riquadro pesante si spalma su più fotogrammi invece di bloccarne uno solo:
  // il riquadro entra subito nella mappa (quote e collisioni), ma va in scena e conta come pronto (t.ready) solo alla fine
  build(job) { for (const _ of this.buildSteps(job)); }
  *buildSteps(job) {
    const { d, im, k, i, j } = job; this.loading.delete(k);
    const M = this.M, C = this.CPT, n = C + 1, GS = this.GS;
    const group = new THREE.Group(); group.name = 'tile' + k;
    unisci(d); if (CARTELLI.L) cartelli(d, CARTELLI.L[d.k || i + '_' + j]); sgombra(d);   // prima di tutto: da qui in poi alberi, arredi, ombrelloni e auto ferme non occupano più i luoghi simbolo (e il piazzale a mare ha il suo piano)
    const h = new Float32Array(n * n); for (let q = 0; q < n * n; q++) h[q] = d.h[q] / 20;
    const t = { k, i, j, ox: d.ox, oz: d.oz, h, group, bridges: d.br, tunnels: d.tu || [], coll: [], roads: d.rd, b: d.b, im, zeb: d.zeb || [], umb: d.umb || [], lc: d.lc, props: d.props || [], ho: d.ho ? new Set(d.ho) : null, gs: GS, cpt: C };   // lc e props: js/passi.js (sabbia, fermate, panchine)
    if (d.cx) t.piani = solai(t, d.cx);   // (gt60) solai dei complessi su più livelli
    t.sa = tagli(d); this.tiles.set(k, t); this.impalca(t); yield; if (t.dead) return;
    this.clearWays(d);
    // terreno (gt67: anche lui a tappe)
    yield; if (t.dead) return; const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), suv = new Float32Array(n * n * 2);
    for (let jj = 0; jj < n; jj++) { if (jj % 27 === 26) { yield; if (t.dead) return; } for (let ii = 0; ii < n; ii++) {
      const q = jj * n + ii; const y = h[q];
      pos[q * 3] = d.ox + ii * GS; pos[q * 3 + 1] = y; pos[q * 3 + 2] = d.oz + jj * GS;
      let c = LC_COL[d.lc.charCodeAt(q) - 48];
      suv[q * 2] = ii / C; suv[q * 2 + 1] = 1 - jj / C;
      if (y >= 0.45 || y >= 0 && d.lc[q] === '4') { col[q * 3] = c[3]; col[q * 3 + 1] = c[4]; col[q * 3 + 2] = c[5]; continue; }   // quasi tutto: il colore è già pronto
      let r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
      if (y < 0.45 && d.lc[q] !== '4') { const f = Math.min(1, (0.45 - y) / 0.45) * 0.85; r += (0.66 - r) * f; g += (0.62 - g) * f; b += (0.53 - b) * f; }   // a pelo d'acqua e sotto: ghiaia e sassi, mai prato (gt59)
      if (y < 0) { const f = Math.min(1, -y / 7); r = r * (1 - f) + 0.08 * f; g = g * (1 - f) + 0.25 * f; b = b * (1 - f) + 0.32 * f; }
      col[q * 3] = srgb2lin(r); col[q * 3 + 1] = srgb2lin(g); col[q * 3 + 2] = srgb2lin(b);
    } }
    yield; if (t.dead) return; const idx = [];
    const hole = t.ho, velo = new Set(); let fill = d.tu && d.tu.length ? yield* tunnelFill(d, hole, velo, C, n, pos, col, suv) : null;   // imbocchi delle gallerie: lì il terreno si apre
    if (d.tz) fill = riempi(d, fill, velo, C, n, pos, col, suv);
    if (fill) { yield; if (t.dead) return; }
    for (let jj = 0; jj < C; jj++) for (let ii = 0; ii < C; ii++) { if ((hole && hole.has(jj * C + ii)) || velo.has(jj * C + ii)) continue; const a = jj * n + ii, b = a + 1, c = a + n, e = c + 1; idx.push(a, c, b, b, c, e); }
    // le celle aperte per le gallerie si richiudono fuori dal tubo: resta aperta solo la parte sopra la carreggiata e i
    // marciapiedi, tra le pareti e fino al portale (prima tutta la cella restava vuota e dai buchi si vedeva il mare sotto)
    const tg = new THREE.BufferGeometry();
    if (fill && fill.n) {
      const N0 = n * n, N = N0 + fill.n, P2 = new Float32Array(N * 3), C2 = new Float32Array(N * 3), U2 = new Float32Array(N * 2);
      P2.set(pos); C2.set(col); U2.set(suv); P2.set(fill.p, N0 * 3); C2.set(fill.c, N0 * 3); U2.set(fill.u, N0 * 2);
      for (let q = 0; q < fill.n; q++) idx.push(N0 + q);
      tg.setAttribute('position', new THREE.BufferAttribute(P2, 3)); tg.setAttribute('color', new THREE.BufferAttribute(C2, 3)); tg.setAttribute('suv', new THREE.BufferAttribute(U2, 2));
    } else { tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setAttribute('suv', new THREE.BufferAttribute(suv, 2)); }
    tg.setIndex(idx); yield; if (t.dead) return;
    // normali coerenti tra riquadri: differenze centrali con le altezze globali
    const nor = new Float32Array(n * n * 3);
    for (let jj = 0; jj < n; jj++) { if (jj % 27 === 26) { yield; if (t.dead) return; } for (let ii = 0; ii < n; ii++) {
      const q = jj * n + ii; const x = d.ox + ii * GS, z = d.oz + jj * GS;
      const hl = ii > 0 ? h[q - 1] : this.groundAtOr(x - GS, z, h[q]), hr = ii < C ? h[q + 1] : this.groundAtOr(x + GS, z, h[q]);
      const hu = jj > 0 ? h[q - n] : this.groundAtOr(x, z - GS, h[q]), hd = jj < C ? h[q + n] : this.groundAtOr(x, z + GS, h[q]);
      let nx_ = hl - hr, ny_ = 2 * GS, nz_ = hu - hd; const L = Math.hypot(nx_, ny_, nz_); nor[q * 3] = nx_ / L; nor[q * 3 + 1] = ny_ / L; nor[q * 3 + 2] = nz_ / L;
    } }
    if (fill && fill.n) { const N2 = new Float32Array((n * n + fill.n) * 3); N2.set(nor); for (let q = 0; q < fill.n; q++) { const a = fill.k[q * 3], b = fill.k[q * 3 + 1], w = fill.k[q * 3 + 2]; for (let e = 0; e < 3; e++) N2[(n * n + q) * 3 + e] = nor[a * 3 + e] * (1 - w) + nor[b * 3 + e] * w; } if (d.tz) normali(fill, N2, n * n); tg.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); }
    else tg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    tg.computeBoundingSphere(); yield; if (t.dead) return;
    const splat = new THREE.Texture(im); splat.needsUpdate = true; splat.flipY = true; splat.colorSpace = THREE.NoColorSpace;
    splat.wrapS = splat.wrapT = THREE.ClampToEdgeWrapping; splat.anisotropy = 4;
    const tmat = M.terrainBase.clone();
    const tMat = mappaMateriali(d); t.cor = d.su && d.su.mt; tmat.onBeforeCompile = (sh, r) => { M.terrainBase.onBeforeCompile(sh, r); sh.uniforms.tSplat.value = splat; sh.uniforms.tMat.value = tMat; }; if (d.su && d.su.mt) (t.own || (t.own = [])).push(tMat);
    tmat.customProgramCacheKey = () => 'terrain4';
    t.splat = splat; t.tmat = tmat; if (this.segna) this.segna(tmat);
    const tm = new THREE.Mesh(tg, tmat); tm.receiveShadow = true; group.add(tm);
    // (gt60) il terreno lontano ha maglie di 20 m e questo di 2,5: sul bordo scartano anche di metri (in su o in giù) e fra i due restava una
    // fessura da cui si vedeva il cielo. Una balza per lato va dall'uno all'altro; si vede solo finché di là c'è quello lontano (orlo)
    const balze = []; for (const [q0, dq] of [[0, 1], [n * C, 1], [0, n], [C, n]]) {
      yield; if (t.dead) return;
      const P = [], K = [], U = [], N = [], I = [];
      for (let e = 0; e <= C; e++) {
        const q = q0 + dq * e, x = pos[q * 3], z = pos[q * 3 + 2], F = this.farHeight(x, z), f = F < -0.3 ? F - 0.5 : F - 0.25;   // come lo disegna js/lontano.js suolo
        for (const y of [f > h[q] ? f + 0.05 : h[q], Math.min(f, h[q]) - 1.5]) { P.push(x, y, z); for (let c = 0; c < 3; c++) { K.push(col[q * 3 + c]); N.push(nor[q * 3 + c]); } U.push(suv[q * 2], suv[q * 2 + 1]); }
        if (e < C) { const v = e * 2; I.push(v, v + 1, v + 2, v + 2, v + 1, v + 3, v, v + 2, v + 1, v + 2, v + 3, v + 1); }   // tutte e due le facce
      }
      const g = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', P, 3], ['color', K, 3], ['suv', U, 2], ['normal', N, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); g.setIndex(I); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, tmat); o.name = 'balza'; o.visible = false; group.add(o); balze.push(o);
    }
    t.balze = balze;
    const steps = [
      () => this.buildBuildings(t, d, group), () => this.buildPorticoes(t, group), () => this.buildDecals(t, d, group),
      () => this.buildSidewalks(t, d, group, true), () => (t.rooms ? this.buildRooms(t, group) : null), () => this.buildInstances(t, d, group),
      () => this.buildBridges(t, d, group), () => (d.tu ? this.buildTunnels(t, d, group) : null), () => this.buildWater(t, d, group),
      () => this.buildWalls(t, d, group), () => { if (d.cx) buildComplesso(this, t, d.cx, group); }, () => this.buildSports(t, d, group), () => this.buildShopSigns(t, d, group), () => this.spillOut(t), () => (im.naturalWidth ? this.walkGridA(t) : null)];
    // (gt60) le tappe lunghe (portici, insegne) si fermano anche in mezzo; poi il riquadro finito entra in scena a pezzi, uno o due per
    // fotogramma: è lì che la scheda grafica riceve geometrie e trame, e tutte insieme facevano uno scatto. Intanto si vede quello lontano
    for (const f of steps) { yield; if (t.dead) return; const g = f(); if (g && g.next) for (const _ of g) { yield; if (t.dead) return; } }
    for (const o of group.children) if (o.isMesh && !o.isInstancedMesh && !o.renderOrder && o.name !== 'arredo' && !o.material.transparent) o.renderOrder = SUOLO;   // (gt66) prima il mondo fermo, poi le macchie di luce, poi quello che ci sta sopra
    for (const _ of this.invia(t, [splat, ...(t.own || []).filter((x) => x.isTexture && x.image)])) { yield 1; if (t.dead) return; }
    // (gt74) un materiale che i campioni non conoscono si compila prima che il riquadro si veda, senza fermare il gioco (con le immagini già mandate: il provino le usa)
    const pr = this.prova && !this.corsa && this.prova(group); if (pr) for (const a = performance.now(); !pr.pronto && !this.corsa && performance.now() - a < 2000;) { yield 1; if (t.dead) return; }
    const L = [...group.children], peso = (o) => { let n = 60000; const g = o.geometry;
      if (g) { for (const k in g.attributes) n += g.attributes[k].array.byteLength; if (g.index) n += g.index.array.byteLength; } return n; };
    group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.name !== 'arredo' && !o.geometry.userData.gemella) alleggerisci(o.geometry); });   // (gt90) js/leggera.js
    group.updateMatrixWorld(true); group.traverse((o) => { o.matrixAutoUpdate = false; }); group.updateMatrixWorld = FERMO;   // (gt67) niente in un riquadro si sposta: le matrici si fanno una volta sola, e chi le rifà a ogni fotogramma non ci passa nemmeno
    // (gt67) nel fotogramma in cui entra un pezzo si disegna anche se è alle spalle: se no la scheda grafica lo riceveva quando ci si girava, e a ogni
    // ottavo di giro arrivavano fino a 20 MB. Se si costruisce di corsa (avvio, teletrasporto) i pezzi si mettono in fila: arriva()
    const viste = [], posate = () => { for (const q of viste) if (this.corsa) this.arrivi.push(q); else q[0].frustumCulled = true; viste.length = 0; };
    for (const o of L) { o._vp = o.visible; o.visible = false; } this.scene.add(group); let w = 0;
    for (const o of L) {
      const p = peso(o); if (w && w + p > 900000) { w = 0; yield 1; posate(); if (t.dead) return; }
      o.visible = o._vp; if (o.visible && o.frustumCulled) { o.frustumCulled = this.corsa; viste.push([o, t, p]); } if ((w += p) > 700000) { w = 0; yield 1; posate(); if (t.dead) return; }
    }
    if (viste.length) { yield 1; posate(); if (t.dead) return; }
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const v = this.tiles.get((i + a) + '_' + (j + b)); if (v) this.posa(v); }
    t.ready = true; lucePronto(this, t); this.sosta.vecchia = true; this.cambi++; this.aloni.vecchi = true; this.orlo(i, j); { const q = this._qui || [d.ox, d.oz], T = this.TILE; this.setMask(i, j, true, Math.hypot(Math.max(0, d.ox - q[0], q[0] - d.ox - T), Math.max(0, d.oz - q[1], q[1] - d.oz - T)) < 110); }   // sotto i piedi (teletrasporto) niente sfumatura
  }
  // Autostrade e gallerie sgombre (regola generale sui dati del riquadro, prima di costruirlo): sulla carreggiata delle
  // (gt56) niente auto in sosta davanti a una porta in cui si entra: il punto d'ingresso (1,5 m davanti alla soglia) deve
  // restare fuori dal rettangolo dell'auto con 0,5 m di margine
  // (gt66) le auto rare in posti dove si sa di trovarle (opts.vetrine, js/main.js: porti, passeggiate, saloni di lusso): in ogni riquadro entro 190 m da
  // uno di questi, il posto auto più vicino prende una delle rare, a turno. Le altre in sosta restano quelle che erano
  inVetrina(t, d) {
    const M = new Map(), L = d.nc ?? d.cars.length; if (!RARE.length) return M;
    for (const [n, [x, z]] of this.vetrine.entries()) {
      if (Math.max(t.ox - x, x - t.ox - this.TILE, t.oz - z, z - t.oz - this.TILE) > 190) continue; let b = -1, bd = 190;
      for (let q = 0; q < L; q++) { const c = d.cars[q], e = Math.hypot(c[0] - x, c[1] - z); if (e < bd && c[4] < 10 && !M.has(q) && !this.sullaPorta(c) && !this.nelMuro(t, d, c)) { bd = e; b = q; } }
      if (b >= 0) { const [i, j] = t.k.split('_'); M.set(b, chiusa(RARE[(n * 2 + +i + 3 * +j) % RARE.length])); }
    }
    return M;
  }
  sullaPorta(c) {
    const s = Math.sin(c[2]), k = Math.cos(c[2]);
    for (const q of this.porte) {
      const dx = q[0] - c[0], dz = q[1] - c[1]; if (dx > 5 || dx < -5 || dz > 5 || dz < -5) continue;
      if (Math.abs(dx * s + dz * k) < 2.75 && Math.abs(dx * k - dz * s) < 1.5) return true;
    }
    return false;
  }
  // (gt67) un muretto, una siepe, un guardrail o il parapetto di un ponte, alla quota dell'auto, che le passa attraverso (più di una quarantina di
  // centimetri dentro l'ingombro di un'utilitaria). Tratti: [ax, az, bx, bz, semilarghezza, quota o niente se sta a terra]
  traMuri(d, c) {
    let S = d._muri; if (!S) {
      S = d._muri = []; const fila = (p, n, g, y) => { for (let i = 0; i + 2 * n <= p.length; i += n) S.push(y < 0 ? [p[i], p[i + 1], p[i + n], p[i + n + 1], g] : y === 2 ? [p[i], p[i + 1], p[i + n], p[i + n + 1], g, p[i + 2]] : [p[i], p[i + 2], p[i + n], p[i + n + 2], g, p[i + 1]]); };
      for (const w of d.wl || []) if (w[0] < 7 || w[0] > 13) fila(w[2], 2, w[0] === 2 || w[0] === 4 ? (w[3] || 0.3) / 2 : 0.1, -1); else if (w[0] === 9 || w[0] === 10) fila(w[2], 3, 0.1, 2);
      for (const b of d.br || []) for (const r of b.pa || []) fila(r, 3, 0.15, 1);
    }
    const [X, Z] = c, f = Math.sin(c[2]), k = Math.cos(c[2]); let y = null;
    for (const [ax, az, bx, bz, g, q] of S) {
      if ((ax < bx ? bx : ax) < X - 3 || (ax < bx ? ax : bx) > X + 3 || (az < bz ? bz : az) < Z - 3 || (az < bz ? az : bz) > Z + 3) continue;
      const a0 = (ax - X) * f + (az - Z) * k, a1 = (bx - X) * f + (bz - Z) * k, l0 = (ax - X) * k - (az - Z) * f, l1 = (bx - X) * k - (bz - Z) * f; let u = 0, v = 1;   // il tratto, per il lungo e di lato, tagliato sul rettangolo dell'auto
      for (const [p, e, m] of [[a0, a1 - a0, 1.6 + g], [l0, l1 - l0, 0.4 + g]]) { if (Math.abs(e) < 1e-6) { if (Math.abs(p) > m) v = -1; } else { const i = (-m - p) / e, j = (m - p) / e; u = Math.max(u, Math.min(i, j)); v = Math.min(v, Math.max(i, j)); } }
      if (u >= v) continue; if (y === null) y = c[5] ?? this.surfaceAt(X, Z, 1e9); if (Math.abs((q ?? this.groundAt(X, Z)) - y) < 1.3) return true;
    }
    return false;
  }
  // (gt60) auto in sosta col centro dentro un palazzo o a cavallo di un muro di sostegno (piante e strisce di sosta non combaciano al metro): non si mettono
  nelMuro(t, d, c) {
    const B = d.b; if (c[5] === undefined) {
      const f = Math.sin(c[2]), k = Math.cos(c[2]), D = this.TILE - 0.01, qui = (v, o) => (v < o ? o : v > o + D ? o + D : v); let mi = 1e9, ma = -1e9;   // sul bordo il riquadro accanto può non esserci ancora
      for (let i = 0; i < 4; i++) { const a = i & 1 ? 1.3 : -1.3, l = i & 2 ? 0.7 : -0.7, h = this.groundAt(qui(c[0] + f * a + k * l, t.ox), qui(c[1] + k * a - f * l, t.oz)); if (h < mi) mi = h; if (h > ma) ma = h; }
      if (ma - mi > 1.1) return true;
    }
    if (this.traMuri(d, c)) return true;
    let y = null; for (const b of B) { if (!inRing(c[0], c[1], b.r)) continue; if (y === null) y = c[5] === undefined ? this.groundAt(c[0], c[1]) : c[5]; if (b.y1 > y + 0.4 && !(b.y0 > y + 1.2)) return true; }
    return false;
  }
  // autostrade (rango 10, più 1.5 m per lato) e dentro le gallerie con 25 m d'imbocco niente alberi, cespugli, arredo,
  // ombrelloni, auto in sosta, strisce pedonali né muretti. Nelle gallerie resta quel che sta ben sopra il tubo (sul
  // monte); sotto i viadotti dell'autostrada resta tutto (l'auto passa sopra). Guardrail e New Jersey restano se non
  // stanno sulla carreggiata.
  clearWays(d) {
    const MW = [], MI = [], TU = [], TI = [], BR = [];
    const seg = (L, ax, az, bx, bz, hw, ya, yb) => { if (Math.hypot(bx - ax, bz - az) > 0.01) L.push([ax, az, bx, bz, hw, ya, yb]); };
    for (const r of d.rd || []) if (r[1] === 10) { const p = r[4]; for (let q = 0; q + 3 < p.length; q += 2) { seg(MW, p[q], p[q + 1], p[q + 2], p[q + 3], r[2] + 1.5, 0, 0); seg(MI, p[q], p[q + 1], p[q + 2], p[q + 3], r[2] - 0.5, 0, 0); } }
    for (const tu of d.tu || []) {
      const p = tu.p, np = p.length / 3; if (np < 2) continue;
      for (const [L, hw] of [[TU, tu.w / 2 + 1.5], [TI, tu.w / 2 - 0.5]]) {
        for (let k = 0; k + 1 < np; k++) seg(L, p[k * 3], p[k * 3 + 2], p[k * 3 + 3], p[k * 3 + 5], hw, p[k * 3 + 1], p[k * 3 + 4]);
        for (const [a, b] of [[0, 1], [np - 1, np - 2]]) {   // imbocchi: 25 m oltre il portale, alla sua quota
          const x = p[a * 3], z = p[a * 3 + 2], dx = x - p[b * 3], dz = z - p[b * 3 + 2], l = Math.hypot(dx, dz) || 1;
          seg(L, x, z, x + dx / l * 25, z + dz / l * 25, hw, p[a * 3 + 1], p[a * 3 + 1]);
        }
      }
    }
    // davanti ai portoni delle officine: 7,5 m sgombri, largo il portone e un poco di più (auto in sosta, piante, arredo, muretti)
    const GA = (this.opts.gars || []).filter((g) => g.length > 4 && g[0] > d.ox - 12 && g[0] < d.ox + this.TILE + 12 && g[1] > d.oz - 12 && g[1] < d.oz + this.TILE + 12);
    const varco = (x, z, m) => GA.some((g) => { const ox = -Math.sin(g[4]), oz = -Math.cos(g[4]), ex = x - g[0] + ox * 1.5, ez = z - g[1] + oz * 1.5, dd = ex * ox + ez * oz; return dd > -0.5 && dd < 7.5 + m && Math.abs(ex * oz - ez * ox) < 2 + m; });
    if (!MW.length && !TU.length && !GA.length) return;
    for (const b of d.br || []) if (b.hw === 'motorway' || b.hw === 'trunk') { const p = b.p; for (let k = 0; k + 1 < p.length / 3; k++) seg(BR, p[k * 3], p[k * 3 + 2], p[k * 3 + 3], p[k * 3 + 5], (b.w || 8) / 2 + 2, 0, 0); }
    const near = (L, x, z) => {   // quota della strada nel punto più vicino del primo tratto che contiene (x, z), o null
      for (const s of L) {
        const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz)));
        const ex = x - s[0] - dx * t, ez = z - s[1] - dz * t; if (ex * ex + ez * ez < s[4] * s[4]) return s[5] + (s[6] - s[5]) * t;
      }
      return null;
    };
    const free = (x, z, m = 0.2) => { if (GA.length && varco(x, z, m)) return false; const ty = near(TU, x, z); if (ty !== null) return this.groundAt(x, z) > ty + 7.5; return near(MW, x, z) === null || near(BR, x, z) !== null; };
    const freeRail = (x, z, y) => { const ty = near(TI, x, z); if (ty !== null) return Math.abs(y - ty) > 3; return near(MI, x, z) === null || near(BR, x, z) !== null; };
    // edifici attraversati dalla carreggiata alla sua quota (pensiline dei caselli disegnate come palazzi): resta il tetto
    // in alto, sotto si passa. Non quelli sul monte sopra una galleria né quelli sotto un viadotto
    for (const b of d.b || []) {
      if (!b.r || !(b.y1 - b.y0 > 2.2)) continue; let over = false;
      for (const s of MI) {
        const m = Math.ceil(Math.hypot(s[2] - s[0], s[3] - s[1]) / 2);
        for (let e = 0; e <= m && !over; e++) {
          const x = s[0] + (s[2] - s[0]) * e / m, z = s[1] + (s[3] - s[1]) * e / m; if (!inRing(x, z, b.r) || near(BR, x, z) !== null) continue;
          const ty = near(TI, x, z), ry = ty !== null ? ty : this.groundAt(x, z); if (b.y0 < ry + 4) over = true;
        }
        if (over) break;
      }
      if (over) { b.y0 = Math.max(b.y0, b.y1 - 1.2); b.roof = 1; }
    }
    const keep = (a, f) => { if (!a) return; let j = 0; for (const it of a) if (f(it)) a[j++] = it; a.length = j; };
    keep(d.trees, (it) => free(it[0], it[1])); keep(d.props, (it) => free(it[0], it[1])); keep(d.umb, (it) => free(it[0], it[1]));
    keep(d.cars, (it) => free(it[0], it[1], 1.6)); keep(d.zeb, (it) => free(it[0], it[1], -9));
    if (!d.wl) return;
    // muretti e siepi davanti a un portone: punti in più dove il tratto entra nel varco e dove ne esce (ogni 25 cm), così
    // sotto si toglie solo quel pezzo e non tutto il muro da un vertice all'altro
    const spezza = (p) => {
      const o = [p[0], p[1]];
      for (let q = 2; q < p.length; q += 2) {
        const x0 = p[q - 2], z0 = p[q - 1], dx = p[q] - x0, dz = p[q + 1] - z0, L = Math.hypot(dx, dz);
        if (GA.some((g) => { const t = Math.max(0, Math.min(1, ((g[0] - x0) * dx + (g[1] - z0) * dz) / (L * L || 1))); return Math.hypot(x0 + dx * t - g[0], z0 + dz * t - g[1]) < 12; })) {
          const m = Math.ceil(L / 0.25); let v0 = varco(x0, z0, 0.2);
          for (let e = 1; e < m; e++) { const v = varco(x0 + dx * e / m, z0 + dz * e / m, 0.2); if (v !== v0) { const f = (v ? e - 1 : e) / m; if (f > 0) o.push(x0 + dx * f, z0 + dz * f); } v0 = v; }
        }
        o.push(p[q], p[q + 1]);
      }
      return o;
    };
    const out = [];
    for (const w of d.wl) {
      if (w[0] >= 11 && w[0] <= 13) { out.push(w); continue; }   // bordi, coperture e portali dell'autostrada: già tenuti fuori dalle carreggiate dal costruttore
      const r3 = w[0] === 9 || w[0] === 10, st = r3 ? 3 : 2, p = r3 || !GA.length ? w[2] : spezza(w[2]), np = p.length / st, ok = (q) => r3 ? freeRail(p[q * 3], p[q * 3 + 1], p[q * 3 + 2]) : free(p[q * 2], p[q * 2 + 1]);
      let run = [], cut = false;
      const flush = () => { if (run.length >= st * 2) out.push([w[0], w[1], run, ...w.slice(3)]); run = []; };
      for (let q = 0; q < np; q++) {
        if (!ok(q)) { cut = true; flush(); continue; }
        if (run.length) {   // il tratto dal punto prima: controllato ogni 2 m (un muro lungo può attraversare la carreggiata)
          const x0 = p[(q - 1) * st], z0 = p[(q - 1) * st + 1], x1 = p[q * st], z1 = p[q * st + 1], y0 = r3 ? p[(q - 1) * 3 + 2] : 0, y1 = r3 ? p[q * 3 + 2] : 0, m = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2);
          for (let e = 1; e < m; e++) { const f = e / m, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; if (r3 ? !freeRail(x, z, y0 + (y1 - y0) * f) : !free(x, z)) { cut = true; flush(); break; } }
        }
        for (let e = 0; e < st; e++) run.push(p[q * st + e]);
      }
      if (!cut) { out.push(w); continue; }
      flush();
    }
    d.wl = out;
  }
  groundAtOr(x, z, def) {
    const ti = Math.floor((x - this.x0) / this.TILE), tj = Math.floor((z - this.z0) / this.TILE);
    if (!this.tiles.has(ti + '_' + tj)) return this.farHeight(x, z) || def;
    return this.groundAt(x, z);
  }

  *buildBuildings(t, d, group) {
    const P = [], N = [], FU = [], FI = [], CW = [], CG = [], CS = [], CN = [];
    const RP = [], RC = [], RU = [], SP = [];
    const UFAM = 7; let MU = null;
    // officine e gommisti col portone aperto (js/garages.js): porta nella facciata, stanza dentro, ingombri con la nicchia.
    // I negozi in cui si entra a piedi (armerie, bar, ristoranti) hanno solo la porta: dentro è un'altra scena (js/interior.js)
    const GAR = findGarages(d, this.GS), garB = new Map(), DB = this.doorT.get(t.k);
    for (const g of GAR) garB.has(g.bi) ? garB.get(g.bi).push(g) : garB.set(g.bi, [g]);
    t.gar = GAR.length ? GAR : null; t.rooms = t.gar;
    let bi = -1;
    for (const b of d.b) {
      if (++bi % 6 === 5) yield; const gb = garB.get(bi), bdoors = DB && DB.get(b.id);
      const senza = senzaDi(b), r = b.r, n = r.length / 2; if (n < 3) continue;
      let area = 0; for (let q = 0; q < n; q++) { const a = q * 2, c = ((q + 1) % n) * 2; area += r[a] * r[c + 1] - r[c] * r[a + 1]; }
      const sgn = area > 0 ? 1 : -1;
      const cw = cl(b.c), cg = cl(b.g), cs = cl(b.s); const flat = b.rk === 0;
      const ytop = b.y1 + (flat && b.k !== 'serra' && !(b.fa && b.fa.T && b.fa.T[1]) ? 0.7 : 0);   // (gt81) gronda piana sporgente: niente parapetto
      const seed = semeDi(b), gmat = (b.gm || 0) * 10;
      const fa = b.fa && !luogo(b) ? b.fa : null, QM = fa && quoteMuri(b, (q) => {   // (gt81) facciata rilevata dal vero (js/muri.js): va in una mesh sua
        const xa = r[q * 2], za = r[q * 2 + 1], xb = r[((q + 1) % n) * 2], zb = r[((q + 1) % n) * 2 + 1], l = Math.hypot(xb - xa, zb - za) || 1, ox = sgn * (zb - za) / l * 0.6, oz = -sgn * (xb - xa) / l * 0.6; return (this.groundAt(xa + ox, za + oz) + this.groundAt(xb + ox, zb + oz)) / 2; });
      const FC = { b, sd: seed, y1: b.y1, flat, wall: cw, cg, bb: null, lati: [] };   // per i balconi veri (js/facciate.js)
      const coll = []; let minx = 1e9, minz = 1e9, maxx = -1e9, maxz = -1e9;
      const fuori = (q) => { const a = ((q + n - 1) % n) * 2, c = ((q + 1) % n) * 2; q = (q % n) * 2; const ax = r[q] - r[a], az = r[q + 1] - r[a + 1], bx = r[c] - r[q], bz = r[c + 1] - r[q + 1]; return sgn * (ax * bz - az * bx) > 0.35 * Math.hypot(ax, az) * Math.hypot(bx, bz) ? 1 : 0; };   // (gt95) il vertice q è uno spigolo in fuori?
      const pz = b.pz;   // corpo sospeso sopra un portico: pilastri, archi e pavimento li fa PorticoBuilder
      if (pz) (t.porB || (t.porB = [])).push(b);
      if (b.k === 'torre' && senza !== 'tutto') (t.towB || (t.towB = [])).push(b);
      for (let q = 0; q < n; q++) {
        const xa = r[q * 2], za = r[q * 2 + 1], xb = r[((q + 1) % n) * 2], zb = r[((q + 1) % n) * 2 + 1];
        coll.push(xa, za); minx = Math.min(minx, xa); maxx = Math.max(maxx, xa); minz = Math.min(minz, za); maxz = Math.max(maxz, za);
        const gd = gb && gb.find((g) => g.q === q) || null;
        if (gd) {   // nicchia dell'officina negli ingombri: dal portone si entra nella stanza (il resto del palazzo resta pieno)
          const P = (s, dd) => coll.push(xa + gd.ux * s - gd.ox * dd, za + gd.uz * s - gd.oz * dd), cl = gd.c - gd.RW / 2, cr = gd.c + gd.RW / 2;
          P(gd.s0, 0); P(gd.s0, GWT); P(cl, GWT); P(cl, gd.RD); P(cr, gd.RD); P(cr, GWT); P(gd.s1, GWT); P(gd.s1, 0);
          // architrave sopra il portone: ferma solo i veicoli più alti del vano (camion, corriere)
          const lr = [], L2 = (s, dd) => lr.push(xa + gd.ux * s - gd.ox * dd, za + gd.uz * s - gd.oz * dd);
          L2(gd.s0, -0.05); L2(gd.s1, -0.05); L2(gd.s1, GWT + 0.05); L2(gd.s0, GWT + 0.05);
          t.coll.push({ r: lr, bb: [Math.min(lr[0], lr[2], lr[4], lr[6]), Math.min(lr[1], lr[3], lr[5], lr[7]), Math.max(lr[0], lr[2], lr[4], lr[6]), Math.max(lr[1], lr[3], lr[5], lr[7])], y0: gd.yTop, y1: b.y1, lin: true });
        }
        const dx = xb - xa, dz = zb - za, L = Math.hypot(dx, dz); if (L < 0.05) continue;
        const ox = sgn > 0 ? dz / L : -dz / L, oz = sgn > 0 ? -dx / L : dx / L;   // normale esterna
        let e = b.ed[q] || [0, 0, 0];
        // portico: 2 = lato verso il corpo pieno (niente muro), 0 = cieco fino a terra, 1 e 3 = aperto sotto, muro dal soffitto in su
        const pcl = pz ? (pz[2][q] ?? 1) : -1; if (pcl === 2) continue;
        const gEnds = (this.groundAt(xa + ox * 0.6, za + oz * 0.6) + this.groundAt(xb + ox * 0.6, zb + oz * 0.6)) / 2;
        const ge = pz ? pz[1] : Math.max(b.y0, gEnds);
        // l'insegna dell'officina va sul muro sopra il portone, senza vetrina né tenda
        if (gd) {
          const own = [gd.sh[0] || gd.name, gd.c / L, gd.sh[2], gd.kind + '!'];
          e = e.slice(); e[3] = gd.moved ? [...(e[3] || []), own] : e[3].map((sh) => (sh === gd.sh ? own : sh));   // portone su un altro lato: insegna anche lì
          if (e[4] === undefined) e[4] = 30;
        }
        // porte dei negozi su questo lato; chi non ha qui la sua insegna (armerie inventate, porte spostate da un muro in comune)
        // ce l'ha sopra la porta, larga quanto il suo fronte (le armerie come prima: 4,6 m dove c'è posto)
        const dq = bdoors ? bdoors.filter((o) => o.q === q) : NODOOR;
        for (const o of dq) if (o.s) { if (e === (b.ed[q] || e)) e = e.slice(); e[3] = [...(e[3] || []), [o.n, o.f, 0, o.k + '!', clampW(L - 1.5, o.w + 0.4, o.c === 'armi' ? 4.6 : 3.2), DOORH + 0.04]]; }
        const fh = b.fh; const nb = Math.max(1, Math.round(L / 3.3));
        const ufam = b.u !== 8 && L < 2.2 || pcl === 0 ? UFAM : e.u ?? b.u;   // e.u: un lato di un'altra famiglia (js/luoghi_capo.js)
        const giu = pz ? 0 : Math.min(this.groundAt(xa + ox * 0.3, za + oz * 0.3), this.groundAt((xa + xb) / 2 + ox * 0.3, (za + zb) / 2 + oz * 0.3), this.groundAt(xb + ox * 0.3, zb + oz * 0.3));   // (gt88) su un pendio il muro scende fino a terra
        const ybot = pz ? (pcl === 0 ? Math.min(pz[1], gEnds) - 0.4 : b.y0) : (giu < b.y0 && giu > b.y0 - 5 ? giu : b.y0) - 0.4;
        const yt = e[5] ? Math.min(ytop, e[5] / 10 + 0.06) : senza > 0 ? Math.min(ytop, ge + senza) : ytop;   // muro di fondo di un portico: si ferma al soffitto
        const spg = pcl === 0 && b.y1 - b.y0 < 0.5 ? 0 : fuori(q) + 2 * fuori(q + 1), vb = (ybot - ge) / fh, vt = (yt - ge) / fh, vTop = (b.y1 - ge) / fh;
        // ordine dei vertici: faccia rivolta verso l'esterno
        const swap = !(ox * -dz + oz * dx > 0);
        const gfam = e[0] | 0;
        // lati con negozi: una striscia per campata, ognuna con la sua vetrina e il colore dei suoi serramenti
        const mu = fa && fa.l[q] && L >= 0.6 ? leggiMuro(b, q, e, L, pz ? b.y0 : ge, QM, dq, gd, pz) : null;
        const plan = mu ? (mu.plan.items.length ? mu.plan : null) : (e.length > 3 || gfam === 1 || gfam === 4) && L >= 0.6 ? planEdge(b, q, e, L, nb, dq) : null;
        if (plan && gd) {   // davanti al portone niente tende, targhe o vetrine finte
          const yr = gd.yTop - ge + 0.05, suoi = new Set((e[3] || []).map((sh) => sh[0]).filter(Boolean));
          plan.items = plan.items.filter((it) => {
            const a = it.s0 ?? it.s - (it.maxW || 0.9) / 2, bq = it.s1 ?? it.s + (it.maxW || 0.9) / 2, ylo = it.yc !== undefined ? it.yc - (it.h || 0.5) / 2 : (it.y ?? 0) - 0.6;
            if (it.t === 'sign' && it.text === (gd.sh[0] || gd.name)) return true;   // la sua insegna resta sempre, anche se tocca l'architrave
            if (it.t === 'sign' && it.yc !== undefined && !suoi.has(it.text) && bq > gd.s0 - 0.25 && a < gd.s1 + 0.25) return false;   // sopra il portone niente insegne di negozi inventati
            return bq < gd.s0 - 0.25 || a > gd.s1 + 0.25 || ylo > yr;
          });
        }
        // palazzi bassi: l'insegna non supera la cima del muro (più il parapetto dei tetti piani) e resta sopra il portone
        if (plan) for (const it of plan.items) if (it.t === 'sign' && it.yc !== undefined) {
          const hh = (it.h || 0.5) / 2, top = ytop - ge - hh - 0.05;
          if (it.yc > top) it.yc = Math.min(it.yc, Math.max(top, gd ? gd.yTop - ge + hh + 0.05 : 2 + hh));
        }
        if (plan && dq.length) for (const o of dq) {   // davanti alla porta niente targhe o scritte sul vetro; sotto e accanto all'insegna aggiunta niente altro
          const c = o.f * L, mine = o.s && plan.items.find((it) => it.t === 'sign' && it.text === o.n && Math.abs(it.s - c) < it.maxW / 2 + 0.1);
          plan.items = plan.items.filter((it) => {
            if (it === mine) return true;
            const a = it.s0 ?? it.s - (it.maxW || 0.9) / 2, bq = it.s1 ?? it.s + (it.maxW || 0.9) / 2, ylo = it.t === 'awning' ? it.y - (it.val || 0.15) - 0.05 : it.yc !== undefined ? it.yc - (it.h || 0.5) / 2 : (it.y ?? 0) - 0.6;
            if (mine && !(bq < mine.s - mine.maxW / 2 - 0.1 || a > mine.s + mine.maxW / 2 + 0.1)) return false;
            return bq < c - o.w / 2 - 0.2 || a > c + o.w / 2 + 0.2 || ylo > DOORH + 0.05;
          });
          // chi resta senza nome in vista (era una targa o una scritta sul vetro, o la sua insegna sta su un'altra campata) lo ha
          // sopra la porta, largo quanto lascia libero il vicino
          if (o.n && o.c !== 'casa' && !plan.items.some((it) => it.text === o.n && Math.abs((it.s ?? (it.s0 + it.s1) / 2) - c) < Math.max(1, (it.maxW ?? (it.s1 - it.s0 || 0)) / 2 + 0.3))) {
            if (dq.filter((k) => k.n === o.n).length < 2) plan.items = plan.items.filter((it) => it.text !== o.n || it.t === 'awning');   // non due volte lo stesso nome
            insegnaPorta(plan, o, c, L, fh, ytop - ge);
          }
        }
        if (plan && mu) fraLesene(plan, mu);
        // (gt91) da dove esce la luce delle vetrine: facciate misurate da mu.giu (metri), le altre da plan.bays (campate)
        if (!pz && LUCE.C) {
          const V = t.luceV || (t.luceV = []), ux = dx / L, uz = dz / L, tratto = (a, b) => V.push([xa + ux * a, za + uz * a, xa + ux * b, za + uz * b, ox, oz, ge]);
          if (mu) { for (const g of mu.giu) if (g.t === 4 || g.t === 10) tratto(g.s0, g.s1); }
          else if (plan && plan.bays) for (let nb = plan.bays.length, a = 0; a < nb; a++) { if (!plan.bays[a]) continue; let c = a; while (c + 1 < nb && plan.bays[c + 1]) c++; tratto(L * a / nb, L * (c + 1) / nb); a = c; }
        }
        if (plan && plan.items.length) (t.shopEdges || (t.shopEdges = [])).push({ plan, porte: dq.map((o) => o.f * L), G: { xa, za, ux: dx / L, uz: dz / L, ox, oz, ge, L } });
        // ogni negozio sul marciapiede davanti alla sua porta, col suo tipo (farmacia, bar, …): per raccolte e servizi
        if (!pz && e[3]) for (const sh of e[3]) { const f = Math.max(0.1, Math.min(0.9, +sh[1] || 0.5)); (t.pois || (t.pois = [])).push([xa + dx * f + ox * 1.4, za + dz * f + oz * 1.4, String(sh[3] || '').replace('!', ''), Math.atan2(ox, oz)]); }
        if (plan && plan.items.length && !pz && (e.length > 3 || gfam === 1 || gfam === 4)) (t.shops || (t.shops = [])).push([(xa + xb) / 2 + ox * 0.9, (za + zb) / 2 + oz * 0.9, Math.atan2(-ox, -oz), L]);   // davanti alla vetrina (per chi passeggia)
        if (mu) (MU || (MU = new Muri())).lato(mu, { xa, za, ux: dx / L, uz: dz / L, ox, oz, L, q, swap, ybot, yt, y1: QM.cima, sd: seed, gd, spg });
        if (senza !== 'tutto' && (mu || ufam < 4)) FC.lati.push({ a: [xa, za], u: [dx / L, dz / L], n: [ox, oz], L, nb, ge, fh, yt, mu, fam: mu ? 2 : ufam, gm: mu ? 0 : b.gm || 0, vetrine: gfam === 1 || gfam === 4, chiuse: [...dq.map((o) => [o.f * L - o.w / 2 - 0.3, o.f * L + o.w / 2 + 0.3]), ...(gd ? [[gd.s0 - 0.35, gd.s1 + 0.35]] : [])],
          alte: [...(gd ? [[gd.s0, gd.s1, gd.yTop]] : []), ...(plan ? plan.items.filter((it) => it.yc !== undefined).map((it) => [it.s0 ?? it.s - (it.maxW || 0.9) / 2, it.s1 ?? it.s + (it.maxW || 0.9) / 2, ge + it.yc + (it.h || 0.5) / 2]) : [])] });
        for (let k = 0, nk = plan ? nb : 1; k < nk; k++) {
          const f0 = k / nk, f1 = (k + 1) / nk, bay = plan && plan.bays[k];
          const csign = cl(bay ? bay.tint : (e[1] || 0x2b5c9e));
          const gcode = bay ? bay.row - 8 + (bay.col + 1) / 20 : gfam === 5 && b.k === 'centro' ? 5.05 : gfam;   // complessi: lato cieco, solo muro e zoccolo
          if (senza === 'tutto' || mu) break;
          const strip = (fa, fb, ya, va) => {   // striscia di facciata da fa a fb (frazioni del lato), da ya alla cima
            let A = [xa + dx * fa, za + dz * fa], B = [xa + dx * fb, za + dz * fb], u0 = nb * fa, u1 = nb * fb;
            if (swap) { [A, B] = [B, A]; [u0, u1] = [u1, u0]; }
            const quad = [[A, ya, u0, va], [B, ya, u1, va], [B, yt, u1, vt], [A, ya, u0, va], [B, yt, u1, vt], [A, yt, u0, vt]];
            for (const [[x, z], y, u, v] of quad) {
              P.push(x, y, z); N.push(ox, 0, oz); FU.push(u, v); FI.push(ufam, gcode + gmat, vTop, seme(seed, nb, q) + (e[5] ? 32768 : 0) + 65536 * spg);
              CW.push(...cw); CG.push(...cg); CS.push(...cs); CN.push(...csign);
            }
          };
          const da = gd ? gd.s0 / L : 2, db = gd ? gd.s1 / L : 2;
          if (f1 <= da || f0 >= db) strip(f0, f1, ybot, vb);
          else {   // il portone: sopra resta l'architrave
            if (f0 < da) strip(f0, da, ybot, vb);
            strip(Math.max(f0, da), Math.min(f1, db), gd.yTop, (gd.yTop - ge) / fh);
            if (f1 > db) strip(db, f1, ybot, vb);
          }
        }
      }
      const CO = corpiDi(b); if (CO) for (const w of CO) {   // luoghi simbolo: pareti con finestre su un'altra pianta (js/luoghi.js)
        const wr = w.r, m = wr.length, C4 = [w.c, w.g ?? w.c, w.s ?? 0x5b6468].map(cl); let A2 = 0;
        for (let q = 0; q < m; q++) { const a = wr[q], c = wr[(q + 1) % m]; A2 += a[0] * c[1] - c[0] * a[1]; }
        for (const q of w.lati || wr.keys()) {
          let A = wr[q], B = wr[(q + 1) % m]; const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
          const a0 = A, k = A2 > 0 ? 1 : -1, ox = k * dz / L, oz = -k * dx / L, nb = Math.max(1, Math.round(L / (w.nb || 3.3))), vt = (w.y1 - w.y0) / w.fh; if (k < 0) [A, B] = [B, A];
          if (w.u < 4) FC.corpi = (FC.corpi || []).concat({ sd: (w.seed ?? seed) % 256, y1: w.y1, l: { a: a0, u: [dx / L, dz / L], n: [ox, oz], L, nb, ge: w.y0 - (w.v0 || 0) * w.fh, fh: w.fh, yt: w.y1 - 0.02, fam: w.u, gm: 0, vetrine: false, chiuse: [], alte: [] } });
          for (const [p, y, u, v] of [[A, w.y0, 0, 0], [B, w.y1, nb, vt], [B, w.y0, nb, 0], [A, w.y0, 0, 0], [A, w.y1, 0, vt], [B, w.y1, nb, vt]]) {
            P.push(p[0], y, p[1]); N.push(ox, 0, oz); FU.push(u, v + (w.v0 || 0)); FI.push(w.u, 0, vt + (w.v0 || 0), seme(w.seed ?? seed, nb, q));
            CW.push(...C4[0]); CG.push(...C4[1]); CS.push(...C4[2]); CN.push(...C4[0]);
          }
        }
      }
      FC.bb = [minx, minz, maxx, maxz]; this.fac.registra(t, FC);
      for (const c of FC.corpi || []) this.fac.registra(t, { ...FC, sd: c.sd, y1: c.y1, lati: [c.l] });
      // yr = colmo del tetto: chi arriva a piedi da monte, col terreno alto come la gronda, si ferma contro la falda
      let yr = b.y1; for (let q = 1; q < b.rv.length; q += 5) if (b.rv[q] > yr) yr = b.rv[q];
      const PO = b.fa && b.fa.P;   // (gt82) portico vero: al piano terra il muro sta dietro ai pilastri, sopra c'è tutto il palazzo
      if (PO) { const giro = (r, y0, y1) => { const X = r.filter((v, i) => i % 2 < 1), Z = r.filter((v, i) => i % 2); t.coll.push({ r, bb: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], y0, y1, yr: y1 }); }; giro(PO.r, b.y0, b.y1); for (const p of PO.p) giro(p, b.y0, b.y0 + PO.h); }
      t.coll.push({ r: coll, bb: [minx, minz, maxx, maxz], y1: b.y1, y0: PO ? b.y0 + PO.h : b.y0, yr, ed: senza ? null : b, par: ytop - b.y1, ...(PO ? { lin: true } : {}) });   // ed, par: tetto vero e parapetto, per chi ci sale (js/parkour.js, gt60)
      if (b.lf && !pz) {   // corpo sospeso sopra un passaggio (portico carrabile): soffitto visto da sotto
        const ctr = []; for (let q = 0; q < n; q++) ctr.push(new THREE.Vector2(r[q * 2], r[q * 2 + 1]));
        for (const [a, bq, c] of THREE.ShapeUtils.triangulateShape(ctr, [])) for (const v of [a, bq, c]) SP.push(ctr[v].x, b.y0 - 0.4, ctr[v].y);
      }
      // tetto
      const rv = senza ? NODOOR : b.rv, rc = cl(b.rc);
      if (pz && !b.rv.length && b.y1 - b.y0 < 2.2) {   // (gt83) terrazza bassa sopra un portico: i dati non hanno il tetto, si pavimenta
        const ctr = [], tc = cl(0xa39a8c); for (let q = 0; q < n; q++) ctr.push(new THREE.Vector2(r[q * 2], r[q * 2 + 1]));
        for (const f of THREE.ShapeUtils.triangulateShape(ctr, [])) {
          const [A, B, C] = f.map((v) => ctr[v]), giu = (B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y) < 0;
          for (const v of giu ? [A, C, B] : [A, B, C]) { RP.push(v.x, b.y1 + 0.08, v.y); RC.push(...tc); RU.push(v.x / 2.2, v.y / 1.6); }
        }
      }
      for (let q = 0; q + 14 < rv.length + 1; q += 15) {
        const ax = rv[q], ay = rv[q + 1], az = rv[q + 2], bx = rv[q + 5], by = rv[q + 6], bz = rv[q + 7], cx = rv[q + 10], cy = rv[q + 11], cz = rv[q + 12];
        const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        const yo = flat ? (b.k === 'serra' ? 0 : 0.05) : 0;
        const vs = ny >= 0 ? [0, 1, 2] : [0, 2, 1];
        for (const s of vs) { const o = q + s * 5; RP.push(rv[o], rv[o + 1] + yo, rv[o + 2]); RC.push(...rc); RU.push(rv[o + 3] / 2.2, rv[o + 4] / 1.6); }
      }
    }
    yield; if (P.length) {
      const g = yield* solidaA({ position: [P, 3], normal: [N, 3], fuv: [FU, 2], finfo: [FI, 4], cwall: [CW, 3], cgf: [CG, 3], csh: [CS, 3], csign: [CN, 3] });
      const m = new THREE.Mesh(g, this.M.facade); m.castShadow = true; m.receiveShadow = true; group.add(m);
      if (SP.length) {
        const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); gs.computeVertexNormals();
        group.add(new THREE.Mesh(gs, this.M.soffit || (this.M.soffit = new THREE.MeshLambertMaterial({ color: '#b8b0a3', side: THREE.DoubleSide }))));
      }
    }
    if (MU) { yield; const m = MU.mesh(this.M.muri); if (m) group.add(m); }
    if (RP.length) { yield;
      const g = yield* solidaA({ position: [RP, 3], color: [RC, 3], uv: [RU, 2] });
      const m = new THREE.Mesh(g, this.M.roof); m.castShadow = true; m.receiveShadow = true; group.add(m);
    }
  }

  // officine: la quota del marciapiede davanti alla porta decide il pavimento; poi la stanza arredata (js/workshop.js)
  *buildRooms(t, group) {
    for (const g of t.rooms) {
      yield;
      const x = g.x + g.ox * 0.8, z = g.z + g.oz * 0.8;
      g.out = this.groundAt(x, z) + this.sidewalkLift(t, x, z); g.fl = Math.max(g.fl, g.out + 0.01); g.t = t;
      group.add(garageRoom(g));
    }
  }
  // stanza (officina) in cui sta il punto, con le coordinate nella stanza
  roomAt(x, z, y) {
    const k = Math.floor((x - this.x0) / this.TILE) + '_' + Math.floor((z - this.z0) / this.TILE);
    for (const g of this.roomsK(k, this.tiles.get(k))) {
      if (!g.out || Math.abs(y - g.fl) > 2.5) continue;
      const p = garLocal(g, x, z); if (p) return { g, s: p[0], dd: p[1] };
    }
    return null;
  }
  // stanze che possono stare sul riquadro k: le sue e quelle dei palazzi vicini che ci sconfinano
  roomsK(k, t) {
    const a = t && t.rooms, b = this.spR.get(k);
    return b ? (a ? a.concat(b) : b) : a || NOROOM;
  }
  // officina in cui sta il punto (x, z, quota y), con le coordinate nella stanza: { g, s, dd } o null
  garageAt(x, z, y = 0) { return this.roomAt(x, z, y); }
  // officine dei riquadri caricati entro r da (x, z)
  garagesNear(x, z, r, out = []) {
    out.length = 0;
    for (const t of this.tiles.values()) if (t.gar) for (const g of t.gar) if (g.out && Math.hypot(g.x - x, g.z - z) < r) out.push(g);
    return out;
  }

  // portici veri e torri (js/portici.js): pilastri, archi, volte, pavimenti; i pilastri fermano l'auto
  *buildPorticoes(t, group) {
    if (!t.porB && !t.towB) return;
    const pb = new PorticoBuilder((x, z) => this.groundAt(x, z), { x0: this.x0, z0: this.z0, gs: this.GS });
    for (const b of t.porB || []) { yield* pb.add(b); yield; }
    for (const b of t.towB || []) { pb.addTower(b); yield; }
    yield* pb.finish(group, this.M);
    for (const c of pb.coll) t.coll.push(c);
    t.porF = (t.porB || []).map((b) => b.r);   // pianta dei portici: sotto si cammina (per i pedoni)
    t.porB = t.towB = null;
  }

  *buildDecals(t, d, group) {
    const P = [], C = []; let fatti = 0;
    const COL = [[0.88, 0.88, 0.86], [0.2, 0.37, 0.7], [0.88, 0.71, 0.2], [0.43, 0.40, 0.37], [0.36, 0.30, 0.25], [0.55, 0.53, 0.5], [0.52, 0.40, 0.31], [0.36, 0.27, 0.2]].map(a => a.map(srgb2lin));
    const YO = [0.035, 0.035, 0.035, 0.03, 0.06, 0.13, 0.022, 0.027];   // 6-7 cubetti e fughe delle strade lastricate   // massicciata, traversine, rotaie un po' più su
    let hf = (x, z) => this.groundAt(x, z);   // a terra; sull'impalcato solo i segni marcati 'dk'
    const strip = (pts, w, col, y0 = 0.035) => {   // striscia drappeggiata sul terreno
      for (let k = 0; k + 3 < pts.length; k += 2) {
        const ax = pts[k], az = pts[k + 1], bx = pts[k + 2], bz = pts[k + 3];
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.01) continue;
        const nx = -dz / L * w / 2, nz = dx / L * w / 2; const ns = Math.max(1, Math.ceil(L / 2));
        for (let s = 0; s < ns; s++) {
          const t0 = s / ns, t1 = (s + 1) / ns;
          const x0 = ax + dx * t0, z0 = az + dz * t0, x1 = ax + dx * t1, z1 = az + dz * t1;
          const h0 = hf(x0, z0) + y0, h1 = hf(x1, z1) + y0; if (!t.dkO && !(this.tileAt(x0, z0) && this.tileAt(x1, z1))) (t.fuori || (t.fuori = [])).push([P.length / 3, x0, z0, x1, z1, y0]);   // (gt60) sul riquadro accanto, che non c'è ancora: vedi posa
          P.push(x0 - nx, h0, z0 - nz, x1 + nx, h1, z1 + nz, x1 - nx, h1, z1 - nz, x0 - nx, h0, z0 - nz, x0 + nx, h0, z0 + nz, x1 + nx, h1, z1 + nz);   // normale in su
          for (let q = 0; q < 6; q++) C.push(...col);
        }
      }
    };
    for (const [ci, w, dl, gl, ph, pts, dk] of d.dec) {
      if (P.length - fatti > 9000) { fatti = P.length; yield; }
      const col = COL[ci] || COL[0], y0 = YO[ci] || 0.035; t.dkO = dk;
      hf = dk ? (x, z) => this.surfaceAt(x, z) : (x, z) => this.groundAt(x, z);
      if (!dl) { strip(pts, w, col, y0); continue; }
      // tratteggio
      let acc = ph; const per = dl + gl;
      for (let k = 0; k + 3 < pts.length; k += 2) {
        const ax = pts[k], az = pts[k + 1], bx = pts[k + 2], bz = pts[k + 3]; const L = Math.hypot(bx - ax, bz - az);
        let s = 0;
        while (s < L) {
          const ph2 = acc % per; const inDash = ph2 < dl; const rem = Math.max(1e-3, inDash ? dl - ph2 : per - ph2); const e = Math.min(L, s + rem);
          if (inDash && e - s > 0.05) { const t0 = s / L, t1 = e / L; strip([ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1], w, col, y0); }
          acc += e - s; s = e;
        }
      }
    }
    hf = (x, z) => this.groundAt(x, z); t.dkO = 0;
    for (const [x, z, a, w, r4, ns] of d.zeb) {   // strisce pedonali
      if (P.length - fatti > 9000) { fatti = P.length; yield; }
      if (r4) { const n = ns || Math.max(1, Math.round(w)), [ax, az, bx, bz, cx, cz, ex, ez] = r4; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; strip([ax + (bx - ax) * u, az + (bz - az) * u, ex + (cx - ex) * u, ez + (cz - ez) * u], 0.5 * w / n, COL[0], 0.04); } continue; }   // (gt81) ricalcate: dove e storte come sono
      const fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx;
      for (let o = -w / 2 + 0.35; o <= w / 2 - 0.3; o += 1.0) {
        const cx = x + rx * o, cz = z + rz * o;
        strip([cx - fx * 1.5, cz - fz * 1.5, cx + fx * 1.5, cz + fz * 1.5], 0.5, COL[0], 0.04);
      }
    }
    yield; const UV = []; posaSegni(d.su && d.su.sg, P, C, UV, (x, z) => this.groundAt(x, z)); if (!P.length) return;
    yield; const g = yield* solidaA({ position: [P, 3], color: [C, 3], uv: [UV, 2] }, !!t.fuori);
    const m = new THREE.Mesh(g, this.M.decal); m.receiveShadow = true; group.add(m); t.dec = g;
  }
  // (gt60) binari, strisce e cubetti che sporgono sul riquadro accanto quando quello non c'era ancora stavano alla quota grossolana del
  // terreno lontano (fino a metri di scarto: binari interrotti): arrivato il vicino, si posano sul suo terreno
  posa(t) {
    if (!t.fuori || !t.dec) return; const A = t.dec.attributes.position, K = t.dec.userData.dove, n = t.fuori.length;
    t.fuori = t.fuori.filter(([v, x0, z0, x1, z1, y0]) => { if (!this.tileAt(x0, z0) || !this.tileAt(x1, z1)) return true; const h0 = this.groundAt(x0, z0) + y0, h1 = this.groundAt(x1, z1) + y0; for (const q of [0, 3, 4]) A.setY(K[v + q], h0); for (const q of [1, 2, 5]) A.setY(K[v + q], h1); return false; });
    if (t.fuori.length !== n) A.needsUpdate = true;
  }

  *buildInstances(t, d, group) {
    const dummy = new THREE.Object3D(); const col = new THREE.Color();
    const inst = (geoList, items, place, castShadow = true, colorFn = null) => {
      // geoList: [{geo, mat?, colored}] ; items: array
      if (!items.length) return []; const made = [];
      for (const part of geoList) {
        const m = new THREE.InstancedMesh(gemella(part.geo), part.mat || this.M.inst, items.length);
        items.forEach((it, k) => {
          place(it, dummy); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); if (part.colored && colorFn) { colorFn(it, col); m.setColorAt(k, col); }
          const b = it._b; if (b) { b.parts.push([m, k]); if (b.parts.length === 1) { b.p0 = dummy.position.clone(); b.q0 = dummy.quaternion.clone(); b.s0 = dummy.scale.clone(); } }
        });
        m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.castShadow = castShadow; m.receiveShadow = true; m.computeBoundingSphere();
        if (items[0]._b) m.boundingSphere.radius += 30;   // gli oggetti abbattuti possono volare fuori
        group.add(m); made.push(m);
      }
      return made;
    };
    piantaAlberi(this, t, d, group, brk); yield;
    // auto parcheggiate
    // ogni auto ha il suo veicolo del catalogo (scelto dalla posizione, secondo la rarità); da lontano i veicoli della
    // stessa forma condividono un modello semplice, da vicino ognuno ha il suo (creato alla prima occorrenza, in carLod)
    const byLo = new Map(), vetrina = this.inVetrina(t, d), nr = Math.round(((t.ox - this.x0) * 211 + t.oz - this.z0) / this.TILE);
    const auto = (c, ci) => {
      if (this.taken.has(t.k + ':' + ci) || this.sullaPorta(c) || this.nelMuro(t, d, c)) return;
      const h = Math.floor(Math.abs(c[0] * 7.31 + c[1] * 3.17)), ci0 = d.nc ?? 1e9; let v = vehicleFor(c[4], h, nr);
      if (vetrina.has(ci)) v = vetrina.get(ci);
      else if (ci >= ci0 && c[4] < 10) for (let q = 1; q < 9 && !byLo.has(loKey(v)); q++) v = vehicleFor(c[4], h + q * 97, nr);   // (gt62) le auto della sosta nuova riprendono le forme che il riquadro ha già: niente chiamate di disegno in più
      // (gt69) due auto non stanno mai una dentro l'altra: se il mezzo scelto entra in uno già in sosta (un furgone lungo dove ci stava un'utilitaria) ne va uno più corto, e se non ci sta nessuno il posto resta vuoto
      else if (c[4] < 10) { const dentro = (w) => { for (let q = 0; q < ci; q++) { const o = d.cars[q]; if (o._v !== undefined && sopra(c, VEHICLES[w], o, VEHICLES[o._v], -0.1)) return true; } return false; }; if (dentro(v)) { let e = -1; for (let q = 1; q < 9 && e < 0; q++) { const w = vehicleFor(c[4], h + q * 97, nr); if (VEHICLES[w].L < VEHICLES[v].L && !dentro(w)) e = w; } if (e < 0) return; v = e; } }
      if (ci >= ci0) for (let q = 0; q < ci; q++) { const o = d.cars[q]; if (o._v !== undefined && sopra(c, VEHICLES[v], o, VEHICLES[o._v])) return; }   // (gt62) dove il posto è già preso da una sosta di prima resta quella
      c._n = ci >= ci0;   // la sosta nuova sta sul terreno, anche sotto un viadotto
      c._v = v; c[3] = vehicleColor(v, c[3], h); c._k = t.k + ':' + ci; c._t = t;
      const lk = loKey(v); if (!byLo.has(lk)) byLo.set(lk, []); byLo.get(lk).push(c);
      const fx = Math.sin(c[2]), fz = Math.cos(c[2]), V = VEHICLES[v], cr = V.two ? V.W / 2 + 0.08 : 0.95, hl = V.two ? V.L / 2 - cr : Math.max(0.55, V.L / 2 - 1.05);   // scooter e moto: ingombri stretti
      c._b = brk(t, 'fly', 0.16, 0.75, 0); c._b.car = 1; c._b.item = c; t.coll.push(c._c1 = { c: [c[0] + fx * hl, c[1] + fz * hl, cr], b: c._b }, c._c2 = { c: [c[0] - fx * hl, c[1] - fz * hl, cr], b: c._b });
    };
    for (let ci = 0; ci < d.cars.length; ci++) { auto(d.cars[ci], ci); if (ci % 12 === 11) yield; }
    const cars = [];
    for (const items of byLo.values()) {
      yield;
      for (const c of items) { const y = c._y = this.surfaceAt(c[0], c[1], c[5] !== undefined ? c[5] + 0.3 : c._n ? this.groundAt(c[0], c[1]) + 0.3 : 1e9); c._c1.y0 = c._c2.y0 = y; const V = VEHICLES[c._v]; pendenza(this, c[0], c[1], y, c[2], V.L, V.W, _pr); c._p = _pr[0]; c._r = V.two ? 0 : _pr[1];   // (gt60) in sosta si sta sulla pendenza della strada
        const b = c._b; b.p0 = new THREE.Vector3(c[0], y, c[1]); b.q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-c._p, c[2], -c._r, 'YXZ')); b.s0 = new THREE.Vector3(1, 1, 1); }
      const sfera = new THREE.Sphere().setFromPoints(items.map((c) => c._b.p0)); sfera.radius += 34;   // le auto abbattute possono volare fuori
      cars.push({ f: this.sosta.forma(items[0]._v), hi: new Map(), items, lontane: [], sfera, group });
    }
    t.cars = cars; for (const S of cars) S.f = this.sosta.forma(S.items[0]._v);   // (gt67) le forme disegnate possono essere arrivate mentre questo riquadro si faceva: rifaiAuto non lo vedeva
    this.carLod(t, 1e9, 1e9); t.carNear = false; this._lodP = null; yield;
    // arredo: un oggetto solo per tutto il riquadro (gt62, js/arredo.js), coi cavi tesi e le loro lampade
    const luci = [], tesi = cavi(d.ca, luci, (x, z) => this.surfaceAt(x, z));
    for (const c of d.ca || []) (t.cavi || (t.cavi = [])).push(['C', c[0], c[1], c[2] - c[6] / 2, c[3], c[4], c[5] - c[6] / 2, 1, 0, 0]);   // chi vola ci può finire contro
    appendi(d.props);
    let np = 0; for (const p of d.props) {
      if (++np % 60 === 0) yield; const k = p[3], g = this.pg[k]; if (!g) continue; p._y = this.surfaceAt(p[0], p[1]);
      const fm = k >= 60 ? ARREDO_FERMI[k] : FERMI[k - TIPO0]; if (fm) t.coll.push(p._c = { c: [p[0], p[1], fm] });   // edicole, lapidi, fanali, fioriere: fermano
      const bk = BREAKABLE[k]; if (bk) { p._b = brk(t, bk[0], bk[2], bk[3], bk[4]); t.coll.push(p._c = { c: [p[0], p[1], bk[1]], b: p._b }); }
      if (p._c) { p._c.o = this.misure(k, g); p._c.a = p[2]; p._c.y0 = p._y; }   // (gt60) misure vere, per scavalcarlo
      if (bk && bk[5]) {   // (gt62) lungo e stretto (transenna): due cerchi piccoli in fila invece di uno grande che sporge in strada; le misure restano quelle
        const q = p._c, D = bk[5], ux = Math.cos(p[2]), uz = -Math.sin(p[2]), o = q.o, y0 = p._y; q.c = [p[0] + ux * D, p[1] + uz * D, bk[1]]; q.o = [o[0] - D, o[1] - D, o[2], o[3], o[4]];
        t.coll.push({ c: [p[0] - ux * D, p[1] - uz * D, bk[1]], b: p._b, o: [o[0] + D, o[1] + D, o[2], o[3], o[4]], a: p[2], y0 });
      }
      if (LAMPADE[k]) { const s = Math.sin(p[2]), c = Math.cos(p[2]); for (const [x, y, z] of LAMPADE[k]) { const hx = p[0] + x * c + z * s, hz = p[1] - x * s + z * c; const l = [hx, p._y + y, hz, this.surfaceAt(hx, hz, p._y + 1.2)]; if (z) { const q = Math.sign(z); l.g = [s * q, c * q, 1]; } luci.push(l); if (p._b) (p._b.luci || (p._b.luci = [])).push(l); } }
    }
    yield; if (d.props.length || tesi) group.add(new Fuso(d.props, tesi, [t.ox, t.oz, t.ox + this.TILE, t.oz + this.TILE]).mesh);
    yield; if (luci.length) this.lampLights(t, luci);
    t.umb = d.umb = d.umb.filter((u) => this.groundAt(u[0], u[1]) > 0.15);   // ombrelloni e lettini stanno all'asciutto, mai sull'acqua
    for (const u of d.umb) u._b = brk(t, 'fly', 0.02, 1.1, 0), t.coll.push({ c: [u[0], u[1], 0.35], b: u._b, y0: Math.max(0, this.groundAt(u[0], u[1])) });
    if (d.umb.length) inst(this.ug, d.umb, (u, o) => { o.position.set(u[0], Math.max(0, this.groundAt(u[0], u[1])), u[1]); o.rotation.set(0, u[0] % 6.28, 0); o.scale.set(1, 1, 1); }, true, (u, c) => { c.setHex(u[2]); });
  }

  // riquadro di un oggetto dell'arredo ricavato dal disegno: [x0, x1, z0, z1, altezza] attorno al suo centro (js/parkour.js)
  misure(k, g) {
    const M = this._mis || (this._mis = new Map()); let m = M.get(k); if (m) return m;
    m = [1e9, -1e9, 1e9, -1e9, 0]; for (const { geo } of g) { if (!geo.boundingBox) geo.computeBoundingBox(); const a = geo.boundingBox; m = [Math.min(m[0], a.min.x), Math.max(m[1], a.max.x), Math.min(m[2], a.min.z), Math.max(m[3], a.max.z), Math.max(m[4], a.max.y)]; }
    M.set(k, m); return m;
  }
  // Lampioni accesi (gt91): t.fisse sono le lampade che js/luce.js cuoce nella trama della luce (x, y, z, altezza sulla strada, tinta); t.lamps tutte quante
  // (x, y, z, raggio, intensità), per l'alone attorno (Aloni), i coni e i riflessi sulle auto; t.vive quelle che restano luci vive (lampsNear)
  lampLights(t, lampade) {   // [x, y, z, quota a terra]
    const L = t.lamps = []; t.fisse = [];
    for (const l of lampade) {
      const [x, y, z, gy] = l, h = y - gy, k = L.length; L.push(x, y, z, 4.6 * h, 0.2 * h); l.t = t; l.k = k;   // più alta la lampada, più larga e forte la luce
      if (gy > this.groundAt(x, z) + 4) { l.v = (t.vive || (t.vive = [])).length; t.vive.push(x, y, z, 4.6 * h, 0.2 * h); }   // su un impalcato alto: nella trama illuminerebbe anche chi sta sotto
      else t.fisse.push(l.f = [x, y, z, h, tintaDi(x, z), l.g]);
    }
  }
  // un palo abbattuto si porta via la sua luce
  spegni(b) { for (const l of b.luci) { if (!l.t) continue; if (l.f) luceSpenta(this, l.f); l.t.lamps[l.k + 1] = -1e4; l.t.lamps[l.k + 4] = 0; if (l.v !== undefined) l.t.vive[l.v + 4] = 0; } b.luci = null; this.aloni.vecchi = true; }

  // gallerie: tubo (pareti, volta smussata), carreggiata con le righe, luci in volta, portali agli imbocchi.
  // Ogni tratto lo disegna il riquadro che ne contiene il punto medio (le gallerie lunghe attraversano più riquadri).
  *buildTunnels(t, d, group) {
    let prossima = 9000; const P = [], C = [], E = [], AS = [], ASU = [];   // AS, ASU: asfalto (stessa texture e coordinate del mondo delle strade e dei ponti)
    const asph = (a, b, c, e) => { AS.push(...a, ...b, ...c, ...a, ...c, ...e); for (const v of [a, b, c, a, c, e]) ASU.push(v[0] * 0.17, v[2] * 0.17); };
    const CONC = [0.78, 0.77, 0.73], ROAD = [0.09, 0.095, 0.10], LINE = [0.85, 0.85, 0.82], PORT = [0.70, 0.68, 0.63];
    const push = (a, b, c, e, col, P_ = P, C_ = C) => { P_.push(...a, ...b, ...c, ...a, ...c, ...e); for (let q = 0; q < 6; q++) C_.push(...col); };
    const T = this.TILE, mine = (x, z) => Math.floor((x - this.x0) / T) === t.i && Math.floor((z - this.z0) / T) === t.j;
    for (const tu of d.tu) {
      if (tu.ped) { pedonale(tu, mine, push, E, t.coll); continue; }   // (gt87) sottopassi pedonali
      const p = tu.p, hw = tu.w / 2 + 1.0, HW = 4.6, HR = 6.2, ch = 1.6;   // semilarghezza, altezza pareti, altezza volta, smusso
      const prof = [[-hw, -3], [-hw, HW], [-hw + ch, HR], [hw - ch, HR], [hw, HW], [hw, -3]];   // pareti fin sotto la strada: fuori il terreno può essere più basso
      const np = p.length / 3;
      // due gallerie una sopra l'altra: la volta di quella sotto si abbassa per non spuntare dall'asfalto di quella sopra, e le
      // pareti di quella sopra non scendono in quella sotto
      const PF = [];
      for (let k = 0; k < np; k++) {
        if (k % 12 === 11) yield; const x = p[k * 3], y = p[k * 3 + 1], z = p[k * 3 + 2]; let top = tu.vh ? Math.min(HR, tu.vh[k]) : HR, lo = -3;   // vh (gt60): volta più bassa dove sopra passa una via o il terreno è vicino
        for (const u of d.tu) {
          if (u === tu || u.ped) continue; const q = u.p; let bd = (tu.w + u.w) / 2 + 3, by = null;
          for (let i = 0; i + 5 < q.length; i += 3) { const dx = q[i + 3] - q[i], dz = q[i + 5] - q[i + 2], f = Math.max(0, Math.min(1, ((x - q[i]) * dx + (z - q[i + 2]) * dz) / (dx * dx + dz * dz || 1))), e = Math.hypot(x - q[i] - dx * f, z - q[i + 2] - dz * f); if (e < bd) { bd = e; by = q[i + 1] + (q[i + 4] - q[i + 1]) * f; } }
          if (by === null) continue;
          if (by - y > 3 && by - y < HR + 0.2) top = Math.min(top, by - y - 0.2); else if (y - by > 3 && y - by < HR + 3) lo = -0.1;
        }
        PF.push(top === HR && lo === -3 ? prof : [[-hw, lo], [-hw, Math.min(HW, top - 0.4)], [-hw + ch, top], [hw - ch, top], [hw, Math.min(HW, top - 0.4)], [hw, lo]]);
      }
      // normale "a mitra" in ogni vertice: le pareti di due tratti consecutivi si raccordano senza sporgere in carreggiata
      const segN = [];
      for (let k = 0; k + 1 < np; k++) { const dx = p[k * 3 + 3] - p[k * 3], dz = p[k * 3 + 5] - p[k * 3 + 2], L = Math.hypot(dx, dz) || 1; segN.push([-dz / L, dx / L]); }
      const VN = [];
      for (let k = 0; k < np; k++) {
        const a = segN[Math.max(0, k - 1)], b = segN[Math.min(segN.length - 1, k)];
        let mx = a[0] + b[0], mz = a[1] + b[1]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
        const cs = Math.max(0.5, mx * b[0] + mz * b[1]); VN.push([mx / cs, mz / cs]);
      }
      for (let k = 0; k + 1 < np; k++) {
        if (P.length + AS.length + E.length > prossima) { yield; prossima = P.length + AS.length + E.length + 9000; }
        const ax = p[k * 3], ay = p[k * 3 + 1], az = p[k * 3 + 2], bx = p[k * 3 + 3], by = p[k * 3 + 4], bz = p[k * 3 + 5];
        if (!mine((ax + bx) / 2, (az + bz) / 2)) continue;
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.05) continue;
        const nx = -dz / L, nz = dx / L;   // sinistra
        const [anx, anz] = VN[k], [bnx, bnz] = VN[k + 1];
        const A = (o, h) => [ax + anx * o, ay + h, az + anz * o], B = (o, h) => [bx + bnx * o, by + h, bz + bnz * o];
        // pareti presenti solo dove non cadono su un'altra carreggiata (dato dal build: wl lato +, wr lato -)
        const wL = !tu.wl || (tu.wl[k] !== '0' && tu.wl[k + 1] !== '0'), wR = !tu.wr || (tu.wr[k] !== '0' && tu.wr[k + 1] !== '0');
        for (let q = 0; q + 1 < prof.length; q++) {
          if ((q === 0 || q === 1) && !wR) continue; if ((q === prof.length - 2 || q === prof.length - 3) && !wL) continue;
          const [o0, h0] = PF[k][q], [o1, h1] = PF[k][q + 1]; push(A(o0, h0), B(o0, PF[k + 1][q][1]), B(o1, PF[k + 1][q + 1][1]), A(o1, h1), CONC);
        }
        // dove la parete manca (due canne affiancate) la volta arriva piana fino al bordo: prima in mezzo restava uno spacco da cui si vedevano cielo e alberi (gt60)
        for (const [no, o0, o1] of [[wR, -hw, -hw + ch], [wL, hw, hw - ch]]) if (!no) { const h0 = PF[k][2][1], h1 = PF[k + 1][2][1]; push(A(o0, h0), B(o0, h1), B(o1, h1), A(o1, h0), CONC); }
        asph(A(-hw, 0.02), A(hw, 0.02), B(hw, 0.02), B(-hw, 0.02));   // carreggiata
        for (const o of [-tu.w / 2 + 0.2, tu.w / 2 - 0.2]) push(A(o - 0.08, 0.04), A(o + 0.08, 0.04), B(o + 0.08, 0.04), B(o - 0.08, 0.04), LINE);
        const nl = Math.max(1, Math.round(tu.w / 3.5));   // tratteggio tra le corsie
        for (let l = 1; l < nl; l++) { const o = -tu.w / 2 + tu.w * l / nl;
          for (let s = 0; s < L; s += 12) { const f0 = s / L, f1 = Math.min(1, (s + 4.5) / L), X = (f, oo, h) => [ax + dx * f + nx * oo, ay + (by - ay) * f + h, az + dz * f + nz * oo];
            push(X(f0, o - 0.07, 0.04), X(f0, o + 0.07, 0.04), X(f1, o + 0.07, 0.04), X(f1, o - 0.07, 0.04), LINE); } }
        for (let s = 3; s < L; s += 9) {   // plafoniere in volta
          const f = s / L, HR = Math.min(PF[k][2][1], PF[k + 1][2][1]), X = (oo, h, ff) => [ax + dx * ff + nx * oo, ay + (by - ay) * ff + h, az + dz * ff + nz * oo], f1 = Math.min(1, (s + 1.6) / L);
          for (const o of [-hw + ch + 0.6, hw - ch - 0.6]) push(X(o - 0.18, HR - 0.03, f), X(o + 0.18, HR - 0.03, f), X(o + 0.18, HR - 0.03, f1), X(o - 0.18, HR - 0.03, f1), [1, 0.85, 0.55], E, []);
        }
        // pareti: non si esce dal tubo
        if (wL) t.coll.push({ seg: [ax + anx * hw, az + anz * hw, bx + bnx * hw, bz + bnz * hw], y: (ay + by) / 2, tun: true });
        if (wR) t.coll.push({ seg: [ax - anx * hw, az - anz * hw, bx - bnx * hw, bz - bnz * hw], y: (ay + by) / 2, tun: true });
        // portali agli imbocchi
        for (const [end, ex, ey, ez, sg, ci] of [[k === 0, ax, ay, az, -1, 0], [k === np - 2, bx, by, bz, 1, 1]]) {
          if (!end) continue;
          const F = (o, h) => [ex + nx * o + dx / L * sg * 0.3, ey + h, ez + nz * o + dz / L * sg * 0.3], W2 = hw + 2.2, TOP = HR + 1.8;
          if (tu.cp && tu.cp[ci]) {   // galleria che prosegue fuori dal mondo: muro di fondo che ferma l'auto
            const F2 = (o, h) => [ex + nx * o - dx / L * sg * 0.2, ey + h, ez + nz * o - dz / L * sg * 0.2];
            push(F2(-hw, -0.3), F2(hw, -0.3), F2(hw, HW), F2(-hw, HW), [0.55, 0.53, 0.5]); push(F2(-hw, HW), F2(hw, HW), F2(hw - ch, HR), F2(-hw + ch, HR), [0.55, 0.53, 0.5]);
            for (let q = -1; q <= 1; q += 2) push(F2(q * 1.4 - 0.9, 2.2), F2(q * 1.4 + 0.9, 2.2), F2(q * 1.4 + 0.9, 2.5), F2(q * 1.4 - 0.9, 2.5), [0.95, 0.75, 0.1]);
            const [x0, , z0] = F2(-hw - 0.5, 0), [x1, , z1] = F2(hw + 0.5, 0); t.coll.push({ seg: [x0, z0, x1, z1], y: ey, tun: true });
            continue;
          }
          // soglia: piano scuro appena sotto il terreno davanti all'imbocco. Le celle di terreno aperte per il tubo
          // sporgono un poco oltre il portale: prima lì si vedeva il cielo attraverso il "pavimento"
          const G = (o, f) => { const x = ex + nx * o + dx / L * sg * f, z = ez + nz * o + dz / L * sg * f; return [x, Math.min(ey, this.groundAtOr(x, z, ey)) - 0.12, z]; };
          asph(G(-W2 - 1, -1), G(W2 + 1, -1), G(W2 + 1, 6), G(-W2 - 1, 6));
          // fra il portale (30 cm fuori) e la bocca del tubo restava una fessura da cui si vedeva il cielo: raccordo, e fronte dove la volta è più bassa (gt60)
          { const f = PF[ci ? np - 1 : 0], vn = ci ? VN[k + 1] : VN[k], R = (o, h, d) => [ex + vn[0] * o + dx / L * sg * d, ey + h, ez + vn[1] * o + dz / L * sg * d];
            for (let q = 0; q < 5; q++) { if (q < 2 ? !wR : q > 2 && !wL) continue; const [o0, h0] = f[q], [o1, h1] = f[q + 1], b0 = Math.max(-0.6, h0), b1 = Math.max(-0.6, h1); push(R(o0, b0, 0), R(o0, b0, 0.32), R(o1, b1, 0.32), R(o1, b1, 0), CONC);
              if (f !== prof && q > 0 && q < 4) push(R(o0, h0, 0.3), R(o1, h1, 0.3), R(q === 1 ? -hw : hw, HR + 0.1, 0.3), R(q === 3 ? hw : -hw, HR + 0.1, 0.3), PORT); } }
          if (tu.st) { imbocco(tu.st, push, (o, h, f) => [ex + nx * o + dx / L * sg * (0.3 + f), ey + h, ez + nz * o + dz / L * sg * (0.3 + f)], { hw, HR, W2, TOP, wL, wR }); continue; }   // portale in pietra o in cemento (js/autostrada.js)
          if (wR) push(F(-W2, -0.6), F(-hw, -0.6), F(-hw, TOP), F(-W2, TOP), PORT);
          if (wL) push(F(hw, -0.6), F(W2, -0.6), F(W2, TOP), F(hw, TOP), PORT);
          push(F(-hw, HR), F(hw, HR), F(hw, TOP), F(-hw, TOP), PORT);
          push(F(-hw, HW), F(-hw + ch, HR), F(-hw + ch, HR), F(-hw, HR), PORT); push(F(hw - ch, HR), F(hw, HW), F(hw, HR), F(hw, HR), PORT);
        }
      }
    }
    if (P.length) {
      yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, this.matTunnel()); m.castShadow = true; m.receiveShadow = true; group.add(m);
    }
    if (AS.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(AS, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(ASU, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, this.M.deckAsph); m.receiveShadow = true; group.add(m); }
    if (E.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(E, 3));
      group.add(new THREE.Mesh(g, this.matLampada()));
    }
  }

  // (gt67) un campione di ogni combinazione di materiale e attributi che si incontra nei riquadri, comprese quelle rare (gallerie, ponti, portici, moli,
  // piscine): si provano sulla schermata d'inizio (js/provini.js) e la scheda grafica non le scopre a 130 all'ora
  campioni() {
    const M = this.M, G = new THREE.Group(), L = (o) => new THREE.MeshLambertMaterial(o), P = 'position:f3', N = P + ' normal:f3', B = P + ' normal:b3n', U = ' uv:f2', K = ' color:u3n', C = ' color:f3', T = M.deckAsph.map, D = THREE.DoubleSide; porticoMaterials(M);
    for (const [m, a, o, i] of [[this.matSuolo(), P + C + ' suv:f2 normal:f3', 'r'], [this.matTunnel(), N + C, 'rc'], [this.matLampada(), P], [M.porWall, B + C + ' luce:f1', 'rc'], [M.porWall, B + K + ' luce:f1', 'rc'], ...M.porFloor.map((m) => [m, B + U, 'r']), [M.river, N, 'r'], [M.pool, N], [M.water, N], [M.deckAsph, N + U, 'r'], [M.shopSolid, B + K, 'rc'], [M.vcolDS, B + K, 'rc'], [M.vcolDS, B + K + ' trama:f1', 'rc'],
      [M.roof, B + K + U, 'rc'], [M.decal, B + K + U, 'r'], [L({ map: T }), B + U, 'r'], [L({ map: T }), N + U, 'r'], [L({ map: T, alphaTest: 0.5 }), N + U, 'r'], [L({ map: T, side: D }), B + U, 'r'], [L({ map: T, side: D }), N + U], [L({ side: D }), N, 'rc'], [L({ side: D }), N], [matCartello(T), P + U + ' normal:f3', 'r'], [matCartello(T), P + U + ' normal:f3'],
      [matInsegna(T), B + U, 'r'], [M.facade, B + ' fuv:f2 finfo:f4 cwall:u3n cgf:u3n csh:u3n csign:u3n', 'rc'], [M.muri, B + ATTRIBUTI, 'rc'], [M.marciapiede, B + ' aM:f3', 'r'], [this.matLampada(), B, 'r'], [M.decal, B + K, 'r'], [M.vcolDS, N + C],
      [L({ vertexColors: true, side: D }), N + C, 'rc'], [L({ vertexColors: true, side: D }), N + C, 'rc', 2], [M.inst, N + C, 'rc', 1], [L({ vertexColors: true }), N + C, 'rc'], [new THREE.MeshBasicMaterial({ color: '#ffffff' }), N + C]]) G.add(campione(m, a, o, i));
    return G;
  }
  // (gt99) il terreno: ogni riquadro ha il suo materiale, tutti con lo stesso programma
  matSuolo() { const m = this.M.terrainBase.clone(); m.onBeforeCompile = this.M.terrainBase.onBeforeCompile; m.customProgramCacheKey = () => 'terrain4'; return this.segna ? this.segna(m) : m; }
  matTunnel() { return this.M.tunnel || (this.M.tunnel = glow(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: new THREE.Color(0.06, 0.055, 0.05) }), 0.3, 'fill')); }
  matLampada() { return this.M.tlamp || (this.M.tlamp = new THREE.MeshBasicMaterial({ color: '#ffd98a', side: THREE.DoubleSide })); }

  *buildBridges(t, d, group) {
    const P = [];
    for (const br of d.br) {
      if (br.mano) continue;   // (gt85) lo disegna js/ponti.js
      yield; const p = br.p; const hw = br.w / 2 + (br.hw === 'rail' ? 0.6 : 0.8);
      for (let k = 0; k + 5 < p.length; k += 3) {
        const ax = p[k], ay = p[k + 1], az = p[k + 2], bx = p[k + 3], by = p[k + 4], bz = p[k + 5];
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.05) continue;
        const nx = -dz / L, nz = dx / L;
        const box = (o0, o1, y0a, y1a, y0b, y1b) => {   // prisma lungo il segmento tra offset o0..o1
          const q = [[ax + nx * o0, az + nz * o0], [ax + nx * o1, az + nz * o1], [bx + nx * o1, bz + nz * o1], [bx + nx * o0, bz + nz * o0]];
          const ya = [y0a, y1a], yb = [y0b, y1b];
          const v = (i, top) => [q[i][0], (i < 2 ? (top ? ya[1] : ya[0]) : (top ? yb[1] : yb[0])), q[i][1]];
          const f = (a, b, c, e) => P.push(...a, ...c, ...b, ...a, ...e, ...c);   // (gt62) facce rivolte in fuori: al rovescio finivano nella propria ombra, quasi nere anche al sole
          f(v(0, 1), v(3, 1), v(2, 1), v(1, 1)); f(v(0, 0), v(1, 0), v(2, 0), v(3, 0));
          f(v(0, 0), v(3, 0), v(3, 1), v(0, 1)); f(v(1, 0), v(1, 1), v(2, 1), v(2, 0));
        };
        const pieno = br.pn && br.pn[k / 3] === '1', sl = br.sl || br.sp || 0.9;   // spessore della soletta (passerelle sull'acqua: sottile); la rampa bassa a terra è piena fino al suolo
        let da = ay - sl, db = by - sl;
        if (br.sl) { const ga = this.groundAt(ax, az), gb = this.groundAt(bx, bz); if (Math.min(ga, gb) > 0.1 && Math.max(ay - ga, by - gb) < 2) { da = Math.min(da, ga - 0.3); db = Math.min(db, gb - 0.3); } }
        if (pieno) {   // rilevato fra due muri di sostegno (gt60): pieno fino a terra
          const f = [[-hw, 1], [hw, 1], [0, 1], [-hw, 0], [hw, 0], [0, 0]].map(([o, e]) => this.groundAt((e ? bx : ax) + nx * o, (e ? bz : az) + nz * o)), g0 = Math.min(...f); da = Math.min(da, g0 - 0.5); db = Math.min(db, g0 - 0.5);
          const r = [ax + nx * hw, az + nz * hw, ax - nx * hw, az - nz * hw, bx - nx * hw, bz - nz * hw, bx + nx * hw, bz + nz * hw], X = [r[0], r[2], r[4], r[6]], Z = [r[1], r[3], r[5], r[7]];
          t.coll.push({ r, bb: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], y0: g0 - 0.5, y1: Math.min(ay, by) - 0.3 });
        }
        box(-hw, hw, da, ay - 0.02, db, by - 0.02);
        if (!br.pa) {   // dati vecchi: parapetti lungo tutto il ponte
          box(-hw, -hw + 0.3, ay - 0.02, ay + 0.95, by - 0.02, by + 0.95);
          box(hw - 0.3, hw, ay - 0.02, ay + 0.95, by - 0.02, by + 0.95);
          t.coll.push({ seg: [ax + nx * (hw - 0.15), az + nz * (hw - 0.15), bx + nx * (hw - 0.15), bz + nz * (hw - 0.15)], y: Math.min(ay, by), h: 0.95, ya: ay, yb: by }, { seg: [ax - nx * (hw - 0.15), az - nz * (hw - 0.15), bx - nx * (hw - 0.15), bz - nz * (hw - 0.15)], y: Math.min(ay, by), h: 0.95, ya: ay, yb: by });
        }
      }
      { const sl = br.sl || br.sp || 0.9; spicchi(p, hw, (x, y, z, a, b) => { const t = y - 0.02, g = y - sl; P.push(x, t, z, a[0], t, a[1], b[0], t, b[1], x, g, z, b[0], g, b[1], a[0], g, a[1], a[0], g, a[1], b[0], g, b[1], b[0], t, b[1], a[0], g, a[1], b[0], t, b[1], a[0], t, a[1]); }); }
      // parapetti calcolati in costruzione: interrotti dove c'è un'altra carreggiata alla stessa quota
      for (const run of br.pa || []) {
        for (let k = 0; k + 5 < run.length; k += 3) {
          const ax = run[k], ay = run[k + 1], az = run[k + 2], bx = run[k + 3], by = run[k + 4], bz = run[k + 5];
          const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.02) continue;
          const nx = -dz / L * 0.15, nz = dx / L * 0.15;
          const q = [[ax + nx, az + nz], [ax - nx, az - nz], [bx - nx, bz - nz], [bx + nx, bz + nz]];
          const v = (i, top) => [q[i][0], (i < 2 ? ay : by) + (top ? 0.95 : -0.02), q[i][1]];
          const f = (a, b, c, e) => P.push(...a, ...b, ...c, ...a, ...c, ...e);
          f(v(0, 1), v(3, 1), v(2, 1), v(1, 1)); f(v(0, 0), v(3, 0), v(3, 1), v(0, 1)); f(v(1, 0), v(1, 1), v(2, 1), v(2, 0));
          if (k === 0) f(v(1, 0), v(0, 0), v(0, 1), v(1, 1));
          if (k + 6 >= run.length) f(v(3, 0), v(2, 0), v(2, 1), v(3, 1));
          // su una rampa l'ingombro va a pezzi, ognuno alla sua quota: con uno solo alla quota più bassa la passerella in salita
          // fermava le auto che ci passano sotto
          for (let i = 0, n = Math.max(1, Math.ceil(Math.abs(by - ay))); i < n; i++) { const X = (f) => ax + dx * f / n, Z = (f) => az + dz * f / n, ya = ay + (by - ay) * i / n, yb = ay + (by - ay) * (i + 1) / n; t.coll.push({ seg: [X(i), Z(i), X(i + 1), Z(i + 1)], y: Math.min(ya, yb), sl: br.sl || br.sp || 0.9, h: 0.95, ya, yb }); }
        }
      }
    }
    // piloni: posizioni calcolate in costruzione, mai in carreggiata né sui binari
    for (const br of d.br) {
      const pl = br.pl || [];
      for (let k = 0; k + 2 < pl.length; k += 3) {
        const cx = pl[k], top = pl[k + 1] - (br.sl || br.sp || 0.9), cz = pl[k + 2], gm = this.groundAt(cx, cz), s = br.sl ? 0.4 : br.hw === 'rail' ? 1.1 : 0.8;
        const q0 = [[cx - s, cz - s], [cx + s, cz - s], [cx + s, cz + s], [cx - s, cz + s]];
        for (let e = 0; e < 4; e++) { const [x1, z1] = q0[e], [x2, z2] = q0[(e + 1) % 4]; P.push(x1, gm - 1, z1, x2, top, z2, x2, gm - 1, z2, x1, gm - 1, z1, x1, top, z1, x2, top, z2); }
        t.coll.push({ c: [cx, cz, s * 1.2], y1: top });
      }
    }
    if (P.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#8f8c86', side: THREE.DoubleSide })); m.castShadow = true; m.receiveShadow = true; group.add(m);
    }
    yield; // asfalto sull'impalcato: stessa texture del terreno, coordinate dal mondo (nessuno stacco salendo sul ponte)
    const A = [], AU = [];
    for (const br of d.br) {
      if (br.hw === 'rail' || br.mano && br.cm) continue;
      const p = br.p, hw = br.w / 2;
      for (let k = 0; k + 5 < p.length; k += 3) {
        const ax = p[k], ay = p[k + 1] + 0.03, az = p[k + 2], bx = p[k + 3], by = p[k + 4] + 0.03, bz = p[k + 5]; const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < .05) continue; const nx = -dz / L * hw, nz = dx / L * hw;
        A.push(ax - nx, ay, az - nz, bx + nx, by, bz + nz, bx - nx, by, bz - nz, ax - nx, ay, az - nz, ax + nx, ay, az + nz, bx + nx, by, bz + nz);
        for (const [ux, uz] of [[ax - nx, az - nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz], [ax + nx, az + nz], [bx + nx, bz + nz]]) AU.push(ux * 0.17, uz * 0.17);
      }
      spicchi(p, hw, (x, y, z, a, b) => { y += 0.03; A.push(x, y, z, a[0], y, a[1], b[0], y, b[1]); AU.push(x * 0.17, z * 0.17, a[0] * 0.17, a[1] * 0.17, b[0] * 0.17, b[1] * 0.17); });
    }
    if (A.length) { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(AU, 2)); g2.computeVertexNormals(); const m2 = new THREE.Mesh(g2, this.M.deckAsph); m2.receiveShadow = true; group.add(m2); }
  }

  // muri di cinta, recinzioni, siepi (DB Topografico, OSM, ortofoto) e tettoie
  *buildWalls(t, d, group) {
    const P = [], C = [], TR = [];   // TR: da quale vertice comincia ogni trama (js/trame.js)
    let fatti = 0; const quad = (a, b, c, e, col) => { P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], e[0], e[1], e[2]); const [r, g, z] = col; C.push(r, g, z, r, g, z, r, g, z, r, g, z, r, g, z, r, g, z); };
    // prisma lungo un segmento: semilarghezza hw, quote basso/alto ai due estremi
    const prism = (ax, az, bx, bz, hw, y0a, y1a, y0b, y1b, col, top, capA, capB) => {
      const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * hw, nz = (bx - ax) / L * hw;
      const A0 = [ax + nx, y0a, az + nz], A1 = [ax - nx, y0a, az - nz], B0 = [bx + nx, y0b, bz + nz], B1 = [bx - nx, y0b, bz - nz];
      const A0t = [ax + nx, y1a, az + nz], A1t = [ax - nx, y1a, az - nz], B0t = [bx + nx, y1b, bz + nz], B1t = [bx - nx, y1b, bz - nz];
      quad(A0, B0, B0t, A0t, col); quad(B1, A1, A1t, B1t, col); quad(A0t, B0t, B1t, A1t, top);
      if (capA) quad(A1, A0, A0t, A1t, col);
      if (capB) quad(B0, B1, B1t, B0t, col);
    };
    const post = (x, z, s, y0, y1, col) => prism(x - s, z, x + s, z, s, y0, y1, y0, y1, col, col, true, true);
    const siepe = (...a) => { TR.push(P.length / 3, TRAMA.foglie ?? TRAMA.prato); prism(...a, true, true); TR.push(P.length / 3, 0); };   // (gt62) le siepi hanno il fogliame, non più scatole lisce
    const shade = (c, v) => [c[0] * v, c[1] * v, c[2] * v];
    const STUCCO = [[0.42, 0.39, 0.34], [0.47, 0.41, 0.32], [0.36, 0.345, 0.315], [0.44, 0.36, 0.28], [0.32, 0.31, 0.29]];   // (gt82) intonaco e cemento segnati dal tempo: prima erano bianchi come gesso
    const muro = (...a) => { TR.push(P.length / 3, TRAMA.consumato); prism(...a, true, true); TR.push(P.length / 3, 0); }, PIETRA = [0.36, 0.31, 0.25];
    const SASSI = [[0.40, 0.36, 0.30], [0.43, 0.37, 0.28], [0.35, 0.33, 0.30], [0.38, 0.32, 0.25]], ZINCO = [0.38, 0.40, 0.41], muroP = (...a) => { TR.push(P.length / 3, TRAMA.incerta); prism(...a, true, true); TR.push(P.length / 3, 0); };
    const IRON = [0.17, 0.19, 0.19], FENCE = [0.22, 0.30, 0.26], HEDGE = [0.24, 0.38, 0.19], CEM = [0.30, 0.285, 0.25], LAM = [0.20, 0.21, 0.22], LAM2 = [0.27, 0.28, 0.29], pieces = [];
    for (const w of (d.wl || [])) {
      if (Array.isArray(w[2]) && !w[2].length) continue;   // (gt88) muretto passato a tools/muraglie.py: resta il posto nell'elenco
      if (P.length - fatti > 12000) { fatti = P.length; yield; }   // (gt62) una tappa ogni qualche migliaio di facce
      if (w[0] >= 11 && w[0] <= 13) { buildAutostrada(this, t, w, { quad, prism, post }); continue; }   // bordi dell'autostrada dal vero (js/autostrada.js)
      if (w[0] === 9 || w[0] === 10) {   // guardrail (paletti + nastro a doppia onda) e New Jersey in cemento, alla quota della strada (x, z, y): bloccano
        const k = w[0], p3 = w[2], n3 = p3.length / 3; let acc = 0;
        for (let q = 0; q + 1 < n3; q++) {
          if (P.length - fatti > 12000) { fatti = P.length; yield; }
          const ax = p3[q * 3], az = p3[q * 3 + 1], ga = p3[q * 3 + 2], bx = p3[q * 3 + 3], bz = p3[q * 3 + 4], gb = p3[q * 3 + 5], L = Math.hypot(bx - ax, bz - az);
          if (L < 0.05) continue;
          if (k === 9) {
            const ST = [0.38, 0.40, 0.41], STt = [0.48, 0.50, 0.51], PO = [0.27, 0.29, 0.30];   // zinco opaco, come nelle foto
            prism(ax, az, bx, bz, 0.06, ga + 0.42, ga + 0.58, gb + 0.42, gb + 0.58, ST, STt, false, false);
            prism(ax, az, bx, bz, 0.05, ga + 0.58, ga + 0.74, gb + 0.58, gb + 0.74, STt, STt, false, false);
            for (let s = (2 - (acc % 2)) % 2; s <= L; s += 2) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L, g = ga + (gb - ga) * s / L; post(x, z, 0.06, Math.max(g - 0.9, Math.min(g, this.groundAt(x, z)) - 0.3), g + 0.7, PO); }
            for (let s = (12 - (acc % 12)) % 12; s <= L; s += 12) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L, g = ga + (gb - ga) * s / L; post(x, z, 0.065, g + 0.62, g + 0.7, [1, 0.62, 0.1]); }
          } else {
            const CO = [0.74, 0.73, 0.70], COt = [0.82, 0.81, 0.78];
            prism(ax, az, bx, bz, 0.3, ga - 0.3, ga + 0.12, gb - 0.3, gb + 0.12, CO, CO, true, true);
            prism(ax, az, bx, bz, 0.22, ga + 0.12, ga + 0.3, gb + 0.12, gb + 0.3, CO, CO, true, true);
            prism(ax, az, bx, bz, 0.1, ga + 0.3, ga + 0.82, gb + 0.3, gb + 0.82, CO, COt, true, true);
          }
          t.coll.push({ seg: [ax, az, bx, bz], y: Math.min(ga, gb), h: k === 9 ? 0.74 : 0.82, ya: ga, yb: gb });   // h, ya, yb: altezza e quote vere, per scavalcarlo (js/parkour.js, gt60)
          acc += L;
        }
        continue;
      }
      const [k, h, pts] = w, wd = w[3] || 0.3, n = pts.length / 2, mur = k === 7 || k === 8 ? murata(w) : 1; if (!mur) continue;
      const hv = ((pts[0] * 3.1 + pts[1] * 1.7) % 1 + 1) % 1, v = 0.9 + hv * 0.18;
      const stucco = shade(STUCCO[Math.floor(hv * 5) % 5], v), cap = shade(stucco, 1.1), hedge = shade(HEDGE, 0.85 + hv * 0.3), htop = shade(hedge, 1.15);
      let acc = 0;
      for (let q = 0; q + 1 < n; q++) {
        if (P.length - fatti > 12000) { fatti = P.length; yield; }
        const sx = pts[q * 2], sz = pts[q * 2 + 1], ex = pts[q * 2 + 2], ez = pts[q * 2 + 3];
        const SL = Math.hypot(ex - sx, ez - sz); if (SL < 0.05) continue;
        // a pezzi di ~2.5 m: ognuno si sfascia da solo quando l'auto ci passa attraverso
        const np = Math.max(1, Math.ceil(SL / 2.5));
        for (let pi = 0; pi < np; pi++) {
          const ax = sx + (ex - sx) * pi / np, az = sz + (ez - sz) * pi / np, bx = sx + (ex - sx) * (pi + 1) / np, bz = sz + (ez - sz) * (pi + 1) / np, L = SL / np;
          if (k === 7) {   // merlatura sul tetto (monumenti): parapetto e merli alla quota assoluta wd, nel colore della facciata
            const c1 = cl(mur || 0x9a6646), c2 = shade(c1, 1.12);
            prism(ax, az, bx, bz, 0.25, wd - 0.15, wd + 0.45, wd - 0.15, wd + 0.45, c1, c2, true, true);
            for (let s = (1.3 - (acc % 1.3)) % 1.3; s < L - 0.2; s += 1.3) {
              const s1 = Math.min(L, s + 0.75), x0 = ax + (bx - ax) * s / L, z0 = az + (bz - az) * s / L, x1 = ax + (bx - ax) * s1 / L, z1 = az + (bz - az) * s1 / L;
              prism(x0, z0, x1, z1, 0.25, wd + 0.45, wd + h, wd + 0.45, wd + h, c1, c2, true, true);
            }
            acc += L; continue;
          }
          if (k === 8) {   // muraglione di fortezza: scarpa larga in basso, cortina fino alla quota wd, blocca
            const ga = this.groundAt(ax, az), gb = this.groundAt(bx, bz);
            if (wd - Math.max(ga, gb) > 1) {
              const c1 = cl(mur || 0x8f5f42), c0 = shade(c1, 0.85), c2 = shade(c1, 1.1);
              const ma = ga + (wd - ga) * 0.35, mb = gb + (wd - gb) * 0.35;
              prism(ax, az, bx, bz, 1.5, ga - 0.5, ma, gb - 0.5, mb, c0, c0, true, true);
              prism(ax, az, bx, bz, 0.9, ma - 0.2, wd, mb - 0.2, wd, c1, c2, true, true);
              t.coll.push({ seg: [ax, az, bx, bz], y: Math.min(ga, gb), h: 0, ya: wd, yb: wd, hw: 0.9 });
            }
            acc += L; continue;
          }
          const ga = this.groundAt(ax, az), gb = this.groundAt(bx, bz), v0 = P.length / 3;
          if (k === 0) muro(ax, az, bx, bz, 0.15, ga - 0.3, ga + h, gb - 0.3, gb + h, stucco, cap);
          else if (k === 14) { muro(ax, az, bx, bz, 0.14, ga - 0.3, ga + h - 0.07, gb - 0.3, gb + h - 0.07, CEM, CEM); muro(ax, az, bx, bz, 0.19, ga + h - 0.07, ga + h, gb + h - 0.07, gb + h, CEM, CEM); }   // (gt82) muro alto di cemento consumato, con la copertina
          else if (k === 16) { const c = shade(SASSI[Math.floor(hv * 4) % 4], v); muroP(ax, az, bx, bz, 0.22, ga - 0.3, ga + h, gb - 0.3, gb + h, c, shade(c, 1.12)); }   // (gt85) muro di pietra vecchio, a vista
          else if (k === 17) {   // (gt85) guard-rail a terra, lungo le vie di collina
            for (const [a, b, c] of [[0.38, 0.52, ZINCO], [0.52, 0.68, shade(ZINCO, 1.2)]]) prism(ax, az, bx, bz, 0.05, ga + a, ga + b, gb + a, gb + b, c, c, false, false);
            for (let s = (2 - (acc % 2)) % 2; s <= L; s += 2) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L, g = this.groundAt(x, z); post(x, z, 0.055, g - 0.2, g + 0.64, shade(ZINCO, 0.7)); }
          }
          else if (k === 15) {   // (gt82) cancello scorrevole a doghe fra due pilastri di pietra con la palla in cima
            prism(ax, az, bx, bz, 0.025, ga + 0.08, ga + h, gb + 0.08, gb + h, LAM, LAM, true, true); for (let s = 0.12; s < L; s += 0.36) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L, g = ga + (gb - ga) * s / L; post(x, z, 0.035, g + 0.08, g + h + 0.04, LAM2); }
            for (const [x, z, g, si] of [[ax, az, ga, q === 0 && pi === 0], [bx, bz, gb, q + 2 === n && pi === np - 1]]) if (si) { TR.push(P.length / 3, TRAMA.pietra); post(x, z, 0.24, g - 0.3, g + h + 0.12, PIETRA); TR.push(P.length / 3, 0); post(x, z, 0.29, g + h + 0.12, g + h + 0.2, CEM); post(x, z, 0.12, g + h + 0.2, g + h + 0.42, CEM); }
          }
          else if (k === 2) siepe(ax, az, bx, bz, wd / 2, ga - 0.2, ga + h, gb - 0.2, gb + h, hedge, htop);
          else if (k === 4) { muro(ax, az, bx, bz, 0.16, ga - 0.3, ga + 0.8, gb - 0.3, gb + 0.8, stucco, cap); siepe(ax, az, bx, bz, wd / 2, ga + 0.8, ga + h, gb + 0.8, gb + h, hedge, htop); }
          else if (k === 6) {   // sbarra abbassata: asta a strisce bianche e rosse su un colonnino con contrappeso
            if (q === 0 && pi === 0) { post(ax, az, 0.09, ga, ga + 1.1, [0.85, 0.86, 0.84]); prism(ax - (bx - ax) / L * 0.5, az - (bz - az) / L * 0.5, ax, az, 0.12, ga + 0.85, ga + 1.12, ga + 0.85, ga + 1.12, [0.8, 0.1, 0.1], [0.85, 0.12, 0.12], true, true); }
            for (let s0 = 0; s0 < L - 0.01; s0 += 0.5) {
              const s1 = Math.min(L, s0 + 0.5), x0 = ax + (bx - ax) * s0 / L, z0 = az + (bz - az) * s0 / L, x1 = ax + (bx - ax) * s1 / L, z1 = az + (bz - az) * s1 / L;
              const c = Math.floor((acc + s0) / 0.5 + 1e-3) % 2 ? [0.95, 0.95, 0.93] : [0.82, 0.08, 0.08];
              prism(x0, z0, x1, z1, 0.04, ga + 0.98, ga + 1.08, ga + 0.98, ga + 1.08, c, c, s0 === 0, s1 >= L);
            }
            if (q + 2 === n && pi === np - 1) post(bx, bz, 0.035, gb, gb + 1.0, [0.85, 0.86, 0.84]);   // forcella d'appoggio
          }
          else {   // 1 recinzione (paletti + 3 correnti), 3 muretto con ringhiera
            const base = k === 3 ? h : 0, top = k === 3 ? h + 0.95 : h, col = k === 3 ? IRON : FENCE;
            if (k === 3) muro(ax, az, bx, bz, 0.17, ga - 0.3, ga + h, gb - 0.3, gb + h, stucco, cap);
            for (const f of (k === 3 ? [0.08, 0.92] : [0.12, 0.55, 0.97])) { const y = base + (top - base) * f; prism(ax, az, bx, bz, 0.025, ga + y - 0.03, ga + y + 0.03, gb + y - 0.03, gb + y + 0.03, col, col, false, false); }
            const step = k === 3 ? 0.13 * 8 : 2.0;   // ringhiera: montanti ogni metro (le sbarre fitte costerebbero troppi triangoli)
            for (let s = (step - (acc % step)) % step; s <= L; s += step) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; post(x, z, 0.03, this.groundAt(x, z) + base, this.groundAt(x, z) + top, col); }
          }
          acc += L;
          // di solito niente blocco: solo i palazzi fermano l'auto. Muretti, recinzioni e siepi si sfasciano al passaggio;
          // quelli segnati come bloccanti (sbarre, recinti di aree private) invece fermano come un muro
          // le sbarre bianche e rosse (tipo 6) no: si sfondano facilmente, come una recinzione leggera
          const mis = { h: k === 3 ? h + 0.95 : k === 6 ? 1.08 : h, ya: ga, yb: gb, hw: k === 2 || k === 4 ? wd / 2 : k === 1 ? 0.04 : 0.16 };   // misure vere (js/parkour.js, gt60)
          if ((w[4] || k === 14 || k > 15) && k !== 6) { t.coll.push({ seg: [ax, az, bx, bz], y: Math.min(ga, gb), ...mis }); continue; }
          const wb = { k, v0, v1: P.length / 3, h: k === 6 ? 1.1 : h, g: null, dead: false, col: k === 6 ? [0.82, 0.08, 0.08] : k === 2 ? hedge : k === 1 ? FENCE : k === 15 ? LAM : stucco, col2: k === 6 ? [0.95, 0.95, 0.93] : k === 4 ? hedge : k === 3 ? IRON : null };
          pieces.push(wb); t.coll.push({ seg: [ax, az, bx, bz], y: Math.min(ga, gb), w: wb, ...mis });
        }
      }
    }
    // tettoie: lastra a 2.7 m sul punto più alto del terreno, con quattro montanti sottili agli angoli
    for (const [y, ring, tri] of (d.cn || [])) {
      const col = [0.55, 0.56, 0.58], und = [0.42, 0.43, 0.45];
      for (let q = 0; q + 5 < tri.length; q += 6) {
        P.push(tri[q], y + 0.12, tri[q + 1], tri[q + 2], y + 0.12, tri[q + 3], tri[q + 4], y + 0.12, tri[q + 5]);
        P.push(tri[q], y, tri[q + 1], tri[q + 4], y, tri[q + 5], tri[q + 2], y, tri[q + 3]);
        for (let i = 0; i < 3; i++) C.push(...col); for (let i = 0; i < 3; i++) C.push(...und);
      }
      const n = ring.length / 2, cx = ring.reduce((a, v, i) => a + (i % 2 ? 0 : v), 0) / n, cz = ring.reduce((a, v, i) => a + (i % 2 ? v : 0), 0) / n;
      for (let q = 0; q < n; q++) {
        const xa = ring[q * 2], za = ring[q * 2 + 1], xb = ring[((q + 1) % n) * 2], zb = ring[((q + 1) % n) * 2 + 1];
        quad([xa, y, za], [xb, y, zb], [xb, y + 0.12, zb], [xa, y + 0.12, za], col);
        if (n <= 8) { const px = xa + (cx - xa) * 0.04, pz = za + (cz - za) * 0.04; post(px, pz, 0.06, this.groundAt(px, pz), y, und); }
      }
    }
    yield; buildCaselli(this, t, d, group, { quad, prism, post });   // caselli autostradali (js/caselli.js)
    yield; this.buildFuel(t, d, quad, prism, post, group);
    yield; buildFonti(t, d, { quad, prism, post, tri: (a, b, c, col) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(...col); }, ground: (x, z) => this.groundAt(x, z), lin: cl });
    buildScale((this.opts.scale || {})[t.k], { quad, post, ground: (x, z) => this.groundAt(x, z) });   // scalinate all'aperto
    const verde = yield* buildLuoghi(t, d, { quad, prism, post, tri: (a, b, c, col) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(...col); }, ground: (x, z) => this.groundAt(x, z), lin: cl, trama: (k) => TR.push(P.length / 3, k), gruppo: group, mat: this.M.vcolDS, mondo: this });   // luoghi simbolo
    yield; piantaVerde(this, t, verde, group); yield;
    TR.push(P.length / 3, 0);
    // sculture in ceramica (piedistallo + forme colorate) e statue (piedistallo + figura chiara)
    for (const [x, z, a, ty, c] of (d.ar || [])) {
      const g = this.groundAt(x, z), col = cl(c), stone = [0.78, 0.76, 0.72];
      post(x, z, 0.45, g - 0.2, g + 0.9, stone);
      if (ty === 1) { post(x, z, 0.22, g + 0.9, g + 2.5, [0.86, 0.85, 0.82]); post(x, z, 0.14, g + 2.5, g + 2.85, [0.86, 0.85, 0.82]); }
      else {
        const ca = Math.cos(a), sa = Math.sin(a);
        post(x, z, 0.28, g + 0.9, g + 1.9, col);
        post(x + ca * 0.25, z + sa * 0.25, 0.18, g + 1.9, g + 2.6, cl(0xf2f2ee));
        post(x - sa * 0.2, z + ca * 0.2, 0.14, g + 1.6, g + 2.2, cl(0xe8b020));
      }
      t.coll.push({ c: [x, z, 0.55] });
    }
    if (!P.length) return;
    yield; const V = { position: [P, 3], color: [C, 3] };
    if (TR.length > 2) { const A = new Float32Array(P.length / 3); for (let q = 0; q < TR.length; q += 2) if (TR[q + 1]) A.fill(TR[q + 1], TR[q], TR[q + 2]); V.trama = [A, 1]; }
    const g = yield* solidaA(V, true, true), K = g.userData.dove; g.userData.dove = null;
    const m = new THREE.Mesh(g, this.M.vcolDS);
    m.castShadow = true; m.receiveShadow = true; group.add(m);
    for (const wb of pieces) { wb.g = g; wb.v0 = K[wb.v0]; wb.v1 = K[wb.v1]; }
  }

  // distributori: pensilina con fascia della marca, isole con colonnine, totem; testo disegnato su canvas
  buildFuel(t, d, quad, prism, post, group) {
    // cartelli verdi di uscita dell'autostrada: pannello su due pali, nome dello svincolo e distanza
    for (const [ex, ez, ea, ey, name, sub] of (d.ex || [])) {
      const nx = Math.sin(ea), nz = Math.cos(ea), rx = Math.cos(ea), rz = -Math.sin(ea), W = 4.6, H = 2.5, y0 = ey + 2.8;
      const GREEN = [0.06, 0.36, 0.16], GREY = [0.55, 0.56, 0.58];
      prism(ex - rx * W / 2 - nx * 0.06, ez - rz * W / 2 - nz * 0.06, ex + rx * W / 2 - nx * 0.06, ez + rz * W / 2 - nz * 0.06, 0.05, y0, y0 + H, y0, y0 + H, GREY, GREY, true, true);
      for (const s of [-1.7, 1.7]) { const px = ex + rx * s - nx * 0.2, pz = ez + rz * s - nz * 0.2; post(px, pz, 0.09, Math.min(ey, this.groundAt(px, pz)) - 0.3, y0 + H - 0.1, GREY); t.coll.push({ c: [px, pz, 0.25] }); }
      const panel = (tex, u0, u1, v0, v1, off = 0.03) => {
        const P_ = (u, v) => [ex + rx * u + nx * off, y0 + v, ez + rz * u + nz * off];
        const pts = [...P_(u0, v0), ...P_(u1, v0), ...P_(u1, v1), ...P_(u0, v0), ...P_(u1, v1), ...P_(u0, v1)];
        const gq = new THREE.BufferGeometry(); gq.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); gq.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); gq.computeVertexNormals();
        group.add(new THREE.Mesh(gq, tex.mat));
      };
      const bg = this._signTex(' ', 0x0f6b2e, 0xffffff); panel(bg, -W / 2, W / 2, 0, H, 0.0);
      const t1 = this._signTex(name, 0x0f6b2e, 0xffffff), w1 = Math.min(W - 0.4, 1.0 * t1.asp); panel(t1, -w1 / 2, w1 / 2, 1.15, 2.15);
      const t2 = this._signTex('USCITA ' + sub, 0x0f6b2e, 0xffffff), w2 = Math.min(W - 0.6, 0.62 * t2.asp); panel(t2, -w2 / 2, w2 / 2, 0.3, 0.92);
    }
    for (const f of (d.fu || [])) {
      const [cx, cz, a, L, W, y, c1, c2, txt, isl, tot] = f;
      const ux = Math.sin(a), uz = Math.cos(a), vx = Math.cos(a), vz = -Math.sin(a);
      const P0 = (u, v, yy) => [cx + ux * u + vx * v, yy, cz + uz * u + vz * v];
      const white = [0.93, 0.93, 0.92], col = cl(c1), conc = [0.7, 0.69, 0.66];
      // lastra: sotto bianca, sopra grigia, fascia colorata alta 0.7 m
      const hL = L / 2, hW = W / 2;
      quad(P0(-hL, -hW, y), P0(-hL, hW, y), P0(hL, hW, y), P0(hL, -hW, y), white);
      quad(P0(-hL, -hW, y + 0.7), P0(hL, -hW, y + 0.7), P0(hL, hW, y + 0.7), P0(-hL, hW, y + 0.7), [0.6, 0.6, 0.6]);
      const corners = [[-hL, -hW], [hL, -hW], [hL, hW], [-hL, hW]];
      for (let q = 0; q < 4; q++) { const [u0, v0] = corners[q], [u1, v1] = corners[(q + 1) % 4]; quad(P0(u0, v0, y), P0(u1, v1, y), P0(u1, v1, y + 0.7), P0(u0, v0, y + 0.7), col); }
      // isole: cordolo, colonnine ai due lati del pilastro, pilastro fino alla pensilina
      for (let q = 0; q + 2 < isl.length; q += 3) {
        const ix = isl[q], iz = isl[q + 1], ia = isl[q + 2], ex = Math.sin(ia), ez = Math.cos(ia);
        const g = this.groundAt(ix, iz), half = Math.min(1.9, hW - 0.8);
        prism(ix - ex * half, iz - ez * half, ix + ex * half, iz + ez * half, 0.55, g - 0.2, g + 0.18, g - 0.2, g + 0.18, conc, conc, true, true);
        post(ix, iz, 0.18, g, y, white);
        for (const s of [-1, 1]) {
          const px = ix + ex * s * 1.05, pz = iz + ez * s * 1.05;
          prism(px - ex * 0.25, pz - ez * 0.25, px + ex * 0.25, pz + ez * 0.25, 0.32, g + 0.18, g + 1.85, g + 0.18, g + 1.85, white, col, true, true);
          prism(px - ex * 0.27, pz - ez * 0.27, px + ex * 0.27, pz + ez * 0.27, 0.34, g + 1.55, g + 1.85, g + 1.55, g + 1.85, col, col, true, true);
        }
        t.coll.push({ c: [ix, iz, 0.7] }, { c: [ix + ex * 1.3, iz + ez * 1.3, 0.55] }, { c: [ix - ex * 1.3, iz - ez * 1.3, 0.55] });
      }
      // insegna col nome della marca: sulla fascia (lato lungo) e sul totem
      const tex = this._signTex(txt, c1, c2);
      const sign = (pts) => { const gq = new THREE.BufferGeometry(); gq.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); gq.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); gq.computeVertexNormals(); const m = new THREE.Mesh(gq, tex.mat); group.add(m); };
      const sw = Math.min(L * 0.5, 7, 0.6 * tex.asp), sh = sw / tex.asp, th = Math.min(1.2, 1.5 / tex.asp) / 2, yt = 5.2;   // le lettere non si allargano né si schiacciano (gt64)
      for (const s of [-1, 1]) {   // due facce lunghe, testo leggibile da fuori
        const v0 = s * (hW + 0.03), u0 = s * sw / 2, u1 = -s * sw / 2, y0 = y + 0.35 - sh / 2, y1 = y + 0.35 + sh / 2;
        sign([...P0(u0, v0, y0), ...P0(u1, v0, y0), ...P0(u1, v0, y1), ...P0(u0, v0, y0), ...P0(u1, v0, y1), ...P0(u0, v0, y1)]);
      }
      if (tot && tot.length) {
        const [tx, tz] = tot, g = this.groundAt(tx, tz);
        prism(tx - ux * 0.8, tz - uz * 0.8, tx + ux * 0.8, tz + uz * 0.8, 0.2, g - 0.2, g + 6.0, g - 0.2, g + 6.0, col, col, true, true);
        for (const s of [-1, 1]) {
          const ox = vx * s * 0.22, oz = vz * s * 0.22, a0 = s * 0.75, a1 = -s * 0.75;
          sign([tx + ux * a0 + ox, g + yt - th, tz + uz * a0 + oz, tx + ux * a1 + ox, g + yt - th, tz + uz * a1 + oz, tx + ux * a1 + ox, g + yt + th, tz + uz * a1 + oz,
            tx + ux * a0 + ox, g + yt - th, tz + uz * a0 + oz, tx + ux * a1 + ox, g + yt + th, tz + uz * a1 + oz, tx + ux * a0 + ox, g + yt + th, tz + uz * a0 + oz]);
        }
        t.coll.push({ c: [tx, tz, 0.8] });
      }
    }
  }

  // marciapiedi rialzati di 13 cm col cordolo di pietra (js/suoli.js): l'auto ci sale e scende (surfaceAt), senza urto
  buildSidewalks(t, d, group, tappe = false) { const g = this.marciapiedi(t, d, group); if (tappe) return g; while (!g.next().done); }
  *marciapiedi(t, d, group) { const f = yield* marciapiediA(t, d.sw, (x, z) => this.groundAt(x, z), this.M.marciapiede, undefined, d.pv); if (!f) return; const m = yield* f(); m.receiveShadow = true; group.add(m); }
  sidewalkLift(t, x, z) { return rialzo(t, x, z); }

  // insegna testuale (cache per testo e colori): fondo c1, scritta c2
  _signTex(txt, c1, c2) {
    this._signs = this._signs || new Map();
    const key = txt + '|' + c1 + '|' + c2; if (this._signs.has(key)) return this._signs.get(key);
    const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); const H = 64;
    g.font = `bold ${H * 0.62}px Inter, Helvetica, Arial, sans-serif`;
    const w = Math.min(1024, Math.max(H * 2, Math.ceil(g.measureText(txt).width + H * 0.8)));
    cv.width = w; cv.height = H;
    g.fillStyle = hex(c1); g.fillRect(0, 0, w, H);
    g.fillStyle = hex(c2); g.font = `bold ${H * 0.62}px Inter, Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, w / 2, H * 0.54);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const r = { mat: matCartello(tex), asp: w / H };
    this._signs.set(key, r); if (this._signs.size > 400) { const k0 = this._signs.keys().next().value; const o = this._signs.get(k0); o.mat.map.dispose(); o.mat.dispose(); this._signs.delete(k0); }
    return r;
  }

  // insegne, tende e bandiere dei negozi (js/signs.js): un solo atlante di insegne e due mesh per riquadro
  *buildShopSigns(t, d, group) {
    if (!t.shopEdges) return;
    const sb = new ShopBuilder(), ground = (x, z) => this.groundAt(x, z);
    let n = 0; for (const { plan, G } of t.shopEdges) { G.ground = ground; G.wallL = plan.wallL; sb.addEdge(plan, G); if (++n % 8 === 0) yield; }
    t.shopEdges = null;
    const own = yield* sb.finish(group, this.M.shopSolid); (t.own || (t.own = [])).push(...own);
  }

  // campi sportivi: superficie col colore misurato e righe del loro sport, disegnate su canvas
  buildSports(t, d, group) {
    let rank = 0;
    for (const [kind, cx, cz, a, L, W, c1, c2, lanes] of (d.sp || [])) {
      rank++;
      const ux = Math.sin(a), uz = Math.cos(a), vx = Math.cos(a), vz = -Math.sin(a);
      const K = Math.min(1024, Math.max(128, Math.round(L * 6))) / L;   // pixel per metro
      const cw = Math.max(16, Math.round(L * K)), ch = Math.max(16, Math.round(W * K));
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d');
      const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
      g.setTransform(K, 0, 0, K, cw / 2, ch / 2);   // coordinate in metri, origine al centro, x lungo L
      const lw = Math.max(0.1, 1.5 / K); g.lineWidth = lw; g.strokeStyle = '#f4f4f0';
      const R = (x, y, w, h) => g.strokeRect(x - w / 2, y - h / 2, w, h);
      const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
      const circ = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
      const stadium = (l, w) => { const r = w / 2, s = Math.max(0, l / 2 - r); g.beginPath(); g.moveTo(-s, -r); g.lineTo(s, -r); g.arc(s, 0, r, -Math.PI / 2, Math.PI / 2); g.lineTo(-s, r); g.arc(-s, 0, r, Math.PI / 2, Math.PI * 1.5); g.closePath(); };
      const soccer = (l, w) => {
        R(0, 0, l, w); line(0, -w / 2, 0, w / 2); const k = Math.min(1, w / 68); circ(0, 0, 9.15 * k);
        for (const s of [-1, 1]) { R(s * (l / 2 - 16.5 * k / 2), 0, 16.5 * k, Math.min(40.3 * k, w)); R(s * (l / 2 - 5.5 * k / 2), 0, 5.5 * k, Math.min(18.3 * k, w)); }
      };
      if (kind !== 'ring') { g.fillStyle = hex(c1); g.fillRect(-L / 2, -W / 2, L, W); }
      const fit = (l, w) => { const k = Math.min(1, (L - 1) / l, (W - 1) / w); return [l * k, w * k]; };
      if (kind === 'ring') {
        const rw = Math.min(W * 0.22, (lanes || 6) * 1.22);
        stadium(L, W); g.fillStyle = hex(c1); g.fill();
        stadium(L - 2 * rw, W - 2 * rw); g.fillStyle = hex(c2 || 0x4f8f3a); g.fill();
        for (let i = 0; i <= (lanes || 6); i++) { const o = rw * i / (lanes || 6); stadium(L - 2 * o, W - 2 * o); g.stroke(); }
        const [sl, swd] = fit(Math.min(105, (L - 2 * W * 0.5) + (W - 2 * rw) * 0.6), Math.min(68, (W - 2 * rw) * 0.88)); soccer(sl, swd);
        for (const s of [-1, 1]) line(s * (L / 2 - W / 2), -W / 2, s * (L / 2 - W / 2), -W / 2 + rw);   // traguardo
      } else if (kind === 'soccer') { const [l, w] = fit(Math.max(30, L - 3), Math.max(18, W - 3)); soccer(l, w); }
      else if (kind === 'tennis') {
        const [l, w] = fit(23.77, 10.97), k = l / 23.77; R(0, 0, l, w); R(0, 0, l, 8.23 * k);
        line(-6.4 * k, -4.115 * k, -6.4 * k, 4.115 * k); line(6.4 * k, -4.115 * k, 6.4 * k, 4.115 * k); line(-6.4 * k, 0, 6.4 * k, 0);
        g.strokeStyle = '#2a2a2a'; g.lineWidth = lw * 2; line(0, -w / 2 - 0.5, 0, w / 2 + 0.5);
      } else if (kind === 'padel' || kind === 'pickleball') {
        const [l, w] = kind === 'padel' ? fit(20, 10) : fit(13.4, 6.1), k = l / (kind === 'padel' ? 20 : 13.4), sv = kind === 'padel' ? 6.95 : 2.13;
        R(0, 0, l, w); line(-sv * k, -w / 2, -sv * k, w / 2); line(sv * k, -w / 2, sv * k, w / 2); line(-sv * k, 0, sv * k, 0);
        g.strokeStyle = '#2a2a2a'; g.lineWidth = lw * 2; line(0, -w / 2, 0, w / 2);
        if (kind === 'padel') { g.strokeStyle = 'rgba(200,220,230,0.9)'; g.lineWidth = Math.max(lw, 0.25); R(0, 0, l + 0.3, w + 0.3); }
      } else if (kind === 'basketball') {
        const [l, w] = fit(28, 15), k = l / 28; R(0, 0, l, w); line(0, -w / 2, 0, w / 2); circ(0, 0, 1.8 * k);
        for (const s of [-1, 1]) { R(s * (l / 2 - 2.9 * k), 0, 5.8 * k, 4.9 * k); g.beginPath(); g.arc(s * (l / 2 - 1.575 * k), 0, 6.75 * k, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); }
      } else if (kind === 'volleyball') { const [l, w] = fit(18, 9); R(0, 0, l, w); line(0, -w / 2, 0, w / 2); }
      else if (kind === 'runway') { const n = Math.max(1, Math.floor(W / 1.22)); for (let i = 0; i <= n; i++) { const y = -W / 2 + (W / n) * i; line(-L / 2, y, L / 2, y); } }
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: false, alphaTest: kind === 'ring' ? 0.5 : 0, polygonOffset: true, polygonOffsetFactor: -2 - rank, polygonOffsetUnits: -2 - rank });
      (t.own = t.own || []).push(tex, mat);
      const nu = Math.max(2, Math.ceil(L / 4) + 1), nv = Math.max(2, Math.ceil(W / 4) + 1), pos = [], uv = [], idx = [];
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const u = i / (nu - 1), v = j / (nv - 1), x = cx + ux * (u - 0.5) * L + vx * (v - 0.5) * W, z = cz + uz * (u - 0.5) * L + vz * (v - 0.5) * W;
        pos.push(x, this.groundAt(x, z) + 0.05 + rank * 0.005, z); uv.push(u, 1 - v);
      }
      for (let j = 0; j + 1 < nv; j++) for (let i = 0; i + 1 < nu; i++) { const p = j * nu + i; idx.push(p, p + nu, p + 1, p + 1, p + nu, p + nu + 1); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
      if (gg.attributes.normal.getY(0) < 0) { gg.setIndex(idx.map((_, q) => idx[q - (q % 3) + [0, 2, 1][q % 3]])); gg.computeVertexNormals(); }
      const m = new THREE.Mesh(gg, mat); m.receiveShadow = true; group.add(m);
    }
  }

  *buildWater(t, d, group) {
    if (d.rv && d.rv.length) {
      // (gt62) dove l'alveo del terreno è quasi alla quota della strada l'acqua copriva i ponti bassi (Letimbro, Sansobbia): lì il pelo scende
      // mezzo metro sotto l'impalcato, senza andare sotto il fondo, e risale piano allontanandosi
      const R = d.rv; for (const b of d.br || []) { yield; for (let p = b.p, k = 0; k + 5 < p.length; k += 3) {
        const [ax, ay, az, bx, by, bz] = p.slice(k, k + 6), dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, m = b.w / 2 + 16, x0 = Math.min(ax, bx) - m, x1 = Math.max(ax, bx) + m, z0 = Math.min(az, bz) - m, z1 = Math.max(az, bz) + m;
        for (let q = 0; q < R.length; q += 3) { const x = R[q], z = R[q + 2]; if (x < x0 || x > x1 || z < z0 || z > z1) continue; const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), y = ay + (by - ay) * f - 0.5 + 0.06 * Math.max(0, Math.hypot(x - ax - dx * f, z - az - dz * f) - b.w / 2); if (R[q + 1] > y) { const gr = this.groundAt(x, z), sp = gr > ay + (by - ay) * f - 0.3; R[q + 1] = Math.min(R[q + 1], sp ? y : Math.max(y, gr + 0.04)); } }   // alle spalle il terreno è già la strada: l'acqua ci passa sotto
      } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.rv, 3)); g.computeVertexNormals();
      const nn = g.attributes.normal; for (let q = 0; q < nn.count; q++) { if (nn.getY(q) < 0) nn.setXYZ(q, -nn.getX(q), -nn.getY(q), -nn.getZ(q)); }
      const m = new THREE.Mesh(g, this.M.river); m.receiveShadow = true; group.add(m);
    }
    for (const [hq, pool, tri] of d.wa) {
      yield;       const P = []; for (let k = 0; k + 1 < tri.length; k += 2) P.push(tri[k], hq, tri[k + 1]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
      // forza la normale in su
      const nn = g.attributes.normal; for (let q = 0; q < nn.count; q++) nn.setXYZ(q, 0, 1, 0);
      const m = new THREE.Mesh(g, pool ? this.M.pool : this.M.water); group.add(m);
    }
    for (const [kind, ring, tri] of d.pi) {
      yield;       const P = [], C = [], top = kind === 'pier' ? 1.3 : 0.9, n = ring.length / 2;
      molo(P, C, ring, tri, top, kind !== 'pier', this.opts.bassa);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, this.M.molo || (this.M.molo = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.receiveShadow = true; m.castShadow = true; group.add(m);
      const coll = []; for (let q = 0; q < n; q++) coll.push(ring[q * 2], ring[q * 2 + 1]);
      // i moli sono percorribili a piedi ma bloccano l'auto dal mare: nessun collider. Per le barche sono muri (piersNear)
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let q = 0; q < n; q++) { x0 = Math.min(x0, ring[q * 2]); x1 = Math.max(x1, ring[q * 2]); z0 = Math.min(z0, ring[q * 2 + 1]); z1 = Math.max(z1, ring[q * 2 + 1]); }
      const pr = { r: ring, top, x0, x1, z0, z1 }; (t.piers || (t.piers = [])).push(pr);
      // indice per riquadro (anche quelli vicini che il molo tocca): il piano si calpesta anche oltre il bordo del riquadro
      if (!this.pierK) this.pierK = new Map();
      for (let i = Math.floor((x0 - this.x0) / this.TILE); i <= Math.floor((x1 - this.x0) / this.TILE); i++) for (let j = Math.floor((z0 - this.z0) / this.TILE); j <= Math.floor((z1 - this.z0) / this.TILE); j++) {
        const kk = i + '_' + j; if (!this.pierK.has(kk)) this.pierK.set(kk, new Map()); this.pierK.get(kk).set(x0.toFixed(1) + ',' + z0.toFixed(1), pr);
      }
    }
  }

  // ---------- query
  // ---------- oggetti abbattibili (auto in sosta, pali, cartelli, arredo, alberi)
  // (cx, cz) = punto dell'auto che urta: l'oggetto vola in alto e di lato, più lento dell'auto, così resta indietro
  smash(b, vx, vz, cx, cz) {
    if (b.dead || !b.p0) return; b.dead = true; if (b.luci) this.spegni(b);
    const sp = Math.max(3, Math.hypot(vx, vz)), dx = vx / sp || 0, dz = vz / sp || 1;
    const rnd = (a) => (Math.random() * 2 - 1) * a;
    const D = { b, mode: b.mode, t: 0, rest: 0, pos: b.p0.clone(), q: new THREE.Quaternion(), dir: new THREE.Vector3(dx, 0, dz) };
    if (b.mode === 'fly') {
      const heavy = b.mass > 0.1;
      let lat = cx === undefined ? (Math.random() < 0.5 ? -1 : 1) : Math.sign((b.p0.x - cx) * -dz + (b.p0.z - cz) * dx) || 1;
      const kf = heavy ? 0.32 : 0.42, ks = heavy ? 2 + sp * 0.1 : 1.5 + sp * 0.12, up = heavy ? Math.min(13, 5 + sp * 0.2) : Math.min(12, 4 + sp * 0.25);
      D.pos.y += b.hc;
      D.vel = new THREE.Vector3(dx * sp * kf - dz * lat * ks + rnd(1), up + rnd(1), dz * sp * kf + dx * lat * ks + rnd(1));
      D.w = new THREE.Vector3(dx, 0, dz).multiplyScalar(lat * Math.min(6, 1.5 + sp * 0.15)).add(new THREE.Vector3(-dz, 0, dx).multiplyScalar(Math.min(5, sp * 0.12))).add(new THREE.Vector3(rnd(1.5), rnd(2), rnd(1.5)));
    } else {
      D.axis = new THREE.Vector3(dz, 0, -dx);   // asse orizzontale: cade nel verso dell'urto
      D.th = 0; D.om = Math.min(5, 0.6 + sp / Math.max(1.5, b.len) * 1.2); D.vb = new THREE.Vector3(vx * 0.25, 0, vz * 0.25);
    }
    this.debris.push(D); if (this.debris.length > 48) this.posato(this.debris.shift());
  }
  // muretti, recinzioni e siepi: il pezzo urtato sparisce e al suo posto volano frammenti (pietre o foglie)
  smashWall(c, vx, vz) {
    const wb = c.w; if (wb.dead || !wb.g) return; wb.dead = true; this.cambi++;
    const pa = wb.g.attributes.position, a = pa.array, o = wb.v0 * 3;
    for (let q = o; q < wb.v1 * 3; q += 3) { a[q] = a[o]; a[q + 1] = a[o + 1] - 3; a[q + 2] = a[o + 2]; }
    if (pa.addUpdateRange) pa.addUpdateRange(o, (wb.v1 - wb.v0) * 3); pa.needsUpdate = true;
    const s = c.seg, L = Math.hypot(s[2] - s[0], s[3] - s[1]), leaf = wb.k === 2, n = Math.min(16, Math.round(L * (leaf ? 6 : 4)));
    const y0 = c.y, rnd = (r) => (Math.random() * 2 - 1) * r;
    for (let q = 0; q < n; q++) {
      const t = Math.random(), x = s[0] + (s[2] - s[0]) * t, z = s[1] + (s[3] - s[1]) * t;
      const col = wb.col2 && Math.random() < 0.45 ? wb.col2 : wb.col, lf = leaf || col === wb.col2 && wb.k === 4;
      this.chunk(x, y0 + 0.2 + Math.random() * Math.max(0.4, wb.h), z, vx * (lf ? 0.25 : 0.3) + rnd(2.2), (lf ? 2.5 : 3.5) + Math.random() * 4, vz * (lf ? 0.25 : 0.3) + rnd(2.2), lf ? 0.12 + Math.random() * 0.2 : 0.12 + Math.random() * 0.22, col, lf);
    }
  }
  chunk(x, y, z, vx, vy, vz, sz, col, leaf) {
    if (!this.chunks) {
      const N = 320, m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), N);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true;
      const Z = new THREE.Matrix4().makeScale(0, 0, 0); for (let q = 0; q < N; q++) { m.setMatrixAt(q, Z); m.setColorAt(q, new THREE.Color(1, 1, 1)); }
      this.scene.add(m); this.chunks = { m, N, i: 0, live: [] };
    }
    const C = this.chunks, id = C.i; C.i = (C.i + 1) % C.N;
    C.live = C.live.filter((p) => p.id !== id);
    C.m.setColorAt(id, new THREE.Color(col[0], col[1], col[2])); C.m.instanceColor.needsUpdate = true;
    C.live.push({ id, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0)),
      w: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12), s: sz, leaf, t: 0 });
  }
  updateChunks(dt) {
    const C = this.chunks; if (!C || !C.live.length) return;
    const M = new THREE.Matrix4(), S = new THREE.Vector3(), dq = new THREE.Quaternion(), ax = new THREE.Vector3();
    C.live = C.live.filter((p) => {
      p.t += dt; const life = p.leaf ? 2.6 : 3.2;
      p.v.y -= (p.leaf ? 5 : 9.81) * dt; if (p.leaf) p.v.multiplyScalar(Math.max(0, 1 - dt * 1.6));
      p.p.addScaledVector(p.v, dt);
      const g = this.groundAt(p.p.x, p.p.z) + p.s * 0.5;
      if (p.p.y < g) { p.p.y = g; p.v.y = Math.abs(p.v.y) * 0.25; p.v.x *= 0.5; p.v.z *= 0.5; p.w.multiplyScalar(0.5); }
      const wl = p.w.length(); if (wl > 1e-3) p.q.premultiply(dq.setFromAxisAngle(ax.copy(p.w).multiplyScalar(1 / wl), wl * dt));
      const k = p.t > life - 0.5 ? Math.max(0, (life - p.t) / 0.5) : 1, sc = p.s * k;
      S.set(sc, p.leaf ? sc * 0.35 : sc * 0.8, sc); M.compose(p.p, p.q, S); C.m.setMatrixAt(p.id, M);
      return p.t < life;
    });
    C.m.visible = C.live.length > 0; C.m.instanceMatrix.needsUpdate = true;   // finiti i pezzi restavano trecento cubi grandi zero, ombra compresa (gt74)
  }
  // (gt101) un albero a terra resta lì qualche secondo, poi si schiarisce e si sgrana fino a sparire (js/alberi.js)
  posato(D) { const b = D.b; if (b.mode === 'topple' && !b.tile.dead && b.parts.length && b.parts[0][0].name === 'alberi') this.svanenti.push({ b, t: 0 }); }
  svanisci(dt) {
    this.svanenti = this.svanenti.filter((S) => {
      const b = S.b; if (b.tile.dead) return false; S.t += dt; const f = (S.t - SVANE[0]) / SVANE[1]; if (f <= 0) return true;
      for (const [m, i] of b.parts) { const C = m.instanceColor, k = Math.floor(C.array[i * 3] + 0.5); C.array[i * 3] = k + 0.49 * Math.min(0.999, f); C.needsUpdate = true; if (f >= 1) { m.setMatrixAt(i, VIA); m.instanceMatrix.needsUpdate = true; } }
      return f < 1;
    });
  }
  updateDebris(dt) {
    this.updateChunks(dt); if (this.svanenti.length) this.svanisci(dt);
    if (!this.debris.length) return;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), dQ = new THREE.Quaternion(), off = new THREE.Matrix4();
    const touched = new Set(), AX = new THREE.Vector3();
    this.debris = this.debris.filter((D) => {
      const b = D.b; if (b.tile.dead) return false;
      D.t += dt;
      if (D.mode === 'fly') {
        D.vel.y -= 9.81 * dt; D.pos.addScaledVector(D.vel, dt);
        const wl = D.w.length(); if (wl > 1e-3) { AX.copy(D.w).multiplyScalar(1 / wl); D.q.premultiply(dQ.setFromAxisAngle(AX, wl * dt)); }
        const g = this.surfaceAt(D.pos.x, D.pos.z, D.pos.y) + b.hc * 0.55;
        if (D.pos.y < g) { D.pos.y = g; if (D.vel.y < 0) D.vel.y = -D.vel.y * 0.3; D.vel.x *= 0.55; D.vel.z *= 0.55; D.w.multiplyScalar(0.6); if (Math.hypot(D.vel.x, D.vel.y, D.vel.z) < 0.6) D.rest += dt; }
        M.compose(D.pos, Q.copy(D.q).multiply(b.q0), b.s0); off.makeTranslation(0, -b.hc / Math.max(1e-3, b.s0.y), 0); M.multiply(off);
      } else {
        const lim = Math.PI / 2 - 0.08;
        D.om += (9.81 * 1.5 / Math.max(1, b.len)) * Math.sin(D.th + 0.08) * dt; D.th += D.om * dt;
        if (D.th > lim) { D.th = lim; D.om = -D.om * 0.15; if (Math.abs(D.om) < 0.3) D.rest += 1; }
        D.vb.multiplyScalar(Math.max(0, 1 - dt * 2.5)); D.pos.addScaledVector(D.vb, dt); D.pos.y = this.groundAt(D.pos.x, D.pos.z) - 0.1;
        Q.setFromAxisAngle(D.axis, D.th).multiply(b.q0); M.compose(D.pos, Q, b.s0);
      }
      for (const [m, i] of b.parts) { m.setMatrixAt(i, M); touched.add(m); }
      if (D.rest < 0.6 && D.t < 8) return true; this.posato(D); return false;
    });
    for (const m of touched) m.instanceMatrix.needsUpdate = true;
  }

  // lampade accese entro r da (x, z): fn(x, y, z, raggio della luce, intensità, distanza)
  lampsNear(x, z, r, fn) { this._lampade(x, z, r, fn, true); }   // solo quelle che restano luci vive
  lampadeVicine(x, z, r, fn) { this._lampade(x, z, r, fn, false); }   // tutte
  _lampade(x, z, r, fn, vive) {
    const T = this.TILE; const i0 = Math.floor((x - r - this.x0) / T), i1 = Math.floor((x + r - this.x0) / T), j0 = Math.floor((z - r - this.z0) / T), j1 = Math.floor((z + r - this.z0) / T);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const t = this.tiles.get(i + '_' + j), L = t && (vive ? t.vive : t.lamps); if (!L) continue;
      for (let k = 0; k < L.length; k += 5) { const dx = L[k] - x, dz = L[k + 2] - z; if (!L[k + 4] || Math.abs(dx) > r || Math.abs(dz) > r) continue; const d = Math.hypot(dx, dz); if (d < r) fn(L[k], L[k + 1], L[k + 2], L[k + 3], L[k + 4], d, t); }
    }
  }
  // un palazzo sta nel riquadro del suo centro ma può sconfinare di parecchi metri nel vicino: i suoi ingombri e le sue stanze
  // (officine) si annotano anche nei riquadri in cui arrivano, così chi sta di là ci sbatte e ci entra lo stesso
  spillOut(t) {
    const T = this.TILE, X0 = t.ox, Z0 = t.oz, X1 = X0 + T, Z1 = Z0 + T; t.spill = [];
    const reg = (M, it, a, b, c, d, wrap) => {
      if (a >= X0 && c <= X1 && b >= Z0 && d <= Z1) return;
      const i0 = Math.floor((a - this.x0) / T), i1 = Math.floor((c - this.x0) / T), j0 = Math.floor((b - this.z0) / T), j1 = Math.floor((d - this.z0) / T);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (i === t.i && j === t.j) continue;
        const key = i + '_' + j, e = wrap ? { c: it, i: t.i, j: t.j } : it; let L = M.get(key); if (!L) M.set(key, L = []);
        L.push(e); t.spill.push([M, key, e]);
      }
    };
    for (const c of t.pie ? t.coll.concat(t.pie) : t.coll) {
      if (c.bb) reg(this.spC, c, c.bb[0], c.bb[1], c.bb[2], c.bb[3], true);
      else if (c.c) reg(this.spC, c, c.c[0] - c.c[2], c.c[1] - c.c[2], c.c[0] + c.c[2], c.c[1] + c.c[2], true);
      else if (c.seg) { const g = c.seg; reg(this.spC, c, Math.min(g[0], g[2]), Math.min(g[1], g[3]), Math.max(g[0], g[2]), Math.max(g[1], g[3]), true); }
    }
    for (const g of t.rooms || []) {   // la stanza: dalla porta in dentro per RD, larga RW
      let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
      for (const [s, dd] of [[-g.RW / 2, 0], [g.RW / 2, 0], [-g.RW / 2, g.RD], [g.RW / 2, g.RD]]) {
        const x = g.xa + g.ux * (s + g.c) - g.ox * dd, z = g.za + g.uz * (s + g.c) - g.oz * dd;
        a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z);
      }
      reg(this.spR, g, a - 0.2, b - 0.2, c + 0.2, d + 0.2, false);
    }
  }
  nearColliders(x, z, r, out = [], piedi = false) {   // piedi: anche ciò che ferma solo chi cammina (t.pie, js/autostrada.js)
    const T = this.TILE; const i0 = Math.floor((x - r - this.x0) / T), i1 = Math.floor((x + r - this.x0) / T), j0 = Math.floor((z - r - this.z0) / T), j1 = Math.floor((z + r - this.z0) / T);
    const q = ++this._q;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = i + '_' + j, t = this.tiles.get(k);
      if (t) for (const c of t.coll) if (collNear(c, x, z, r)) out.push(c);
      if (piedi && t && t.pie) for (const c of t.pie) if (collNear(c, x, z, r)) out.push(c);
      const S = this.spC.get(k); if (!S) continue;   // pezzi di palazzi dei riquadri accanto: se il loro riquadro è già nel giro li ha dati lui
      for (const e of S) if ((piedi || !e.c.pie) && !(e.i >= i0 && e.i <= i1 && e.j >= j0 && e.j <= j1) && e.c._q !== q && collNear(e.c, x, z, r)) { e.c._q = q; out.push(e.c); }
    }
    for (const c of this.dyn) if (Math.abs(c.c[0] - x) < r + c.c[2] && Math.abs(c.c[1] - z) < r + c.c[2]) out.push(c);   // veicoli lasciati in giro
    for (const c of this.dynT) if (Math.abs(c.c[0] - x) < r + c.c[2] && Math.abs(c.c[1] - z) < r + c.c[2]) out.push(c);   // auto del traffico vicine
    return out;
  }
  // via più vicina (nome, asse, larghezza) per HUD e riposizionamento
  nearestRoad(x, z, maxD = 60, needName = false) {
    let best = null;
    const T = this.TILE, ti = Math.floor((x - this.x0) / T), tj = Math.floor((z - this.z0) / T);
    for (let j = tj - 1; j <= tj + 1; j++) for (let i = ti - 1; i <= ti + 1; i++) {
      const t = this.tiles.get(i + '_' + j); if (!t) continue;
      for (const [name, rank, hw, oneway, pts] of t.roads) {
        if (needName && !name) continue;
        for (let k = 0; k + 3 < pts.length; k += 2) {
          const ax = pts[k], az = pts[k + 1], bx = pts[k + 2], bz = pts[k + 3]; const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
          let u = ((x - ax) * dx + (z - az) * dz) / L2; u = Math.max(0, Math.min(1, u)); const px = ax + dx * u, pz = az + dz * u; const dd = Math.hypot(x - px, z - pz);
          if (dd < maxD && (!best || dd < best.d)) best = { d: dd, name, rank, hw, oneway, x: px, z: pz, a: Math.atan2(dx, dz) };
        }
      }
    }
    return best;
  }
}
