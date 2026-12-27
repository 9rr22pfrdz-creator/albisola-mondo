// Interni dei negozi (gt46): i pezzi comuni delle stanze che si vedono dopo lo stacco (js/interior.js) e le persone dentro.
// Ogni stanza sta in coordinate sue: porta d'ingresso al centro del lato z = 0, stanza verso +z, x di traverso, pavimento a
// y = 0; non dipende dalla pianta del palazzo. Un costruttore per categoria (ROOMS, in js/interior.js) fa
//   build(def, R) -> { group, coll, size: { w, d, h }, door: { x, z, w }, counter: { buy: [x, z], clerk: [x, z] }, lamps, npc, out }
// R è il generatore col seme del negozio (rng(def.id)): stesso negozio, stessa stanza; negozi dello stesso tipo, varianti
// (colori, pavimento, disposizione specchiata, arredi). Gli ingombri sono quelli del Walker: muri { seg, y }, banconi e
// tavoli poligoni pieni { r }, sgabelli e piante cerchi { c }; senza quote, così non si scavalcano nemmeno saltando.
import * as THREE from 'three';
import { Geo } from './workshop.js?v=gt74b';
import { makeHero } from './foot.js?v=gt74b';
import { GENTE } from './gente.js?v=gt74b';
import { Figura, lookStaff } from './figura.js?v=gt74b';
import { DN } from './daynight.js?v=gt74b';
import { DOORH } from './garages.js?v=gt74b';

// ---- caso col seme: lo stesso nome dà sempre gli stessi numeri
export function rng(key) {
  let h = 2166136261; for (const ch of String(key)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  let s = h >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const pick = (R, a) => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
export const span = (R, a, b) => a + (b - a) * R();
const _c = new THREE.Color();
export const shade = (hex, k) => '#' + _c.set(hex).multiplyScalar(k).getHexString();

// materiali degli interni: solo loro, mai condivisi col mondo di fuori (niente glow, niente nebbia)
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const LIT = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });                 // plafoniere, insegne accese
const GLASS = new THREE.MeshLambertMaterial({ color: '#d6ecf2', transparent: true, opacity: 0.16, depthWrite: false, fog: false, side: THREE.DoubleSide });
const WGLASS = GLASS.clone();   // vetri delle vetrine e della porta: la sera riflettono un po' la sala (Exterior.update)
export const WT = 0.25;   // spessore del muro d'ingresso (spalle della porta e delle vetrine)

// ---- la stanza: guscio (pavimento, muri, soffitto, porta, vetrine con la strada finta dietro, luci) più quello che ci mette
// il costruttore (B: geometria a colori, L: parti accese, group: altri oggetti, coll: ingombri)
export class Room {
  constructor(o) {
    this.w = o.w; this.d = o.d; this.h = o.h; this.hw = o.w / 2; this.dw = (o.door || 1.3) / 2;
    this.B = new Geo(); this.L = new Geo(); this.group = new THREE.Group(); this.coll = []; this.lamps = []; this.npc = []; this.own = [];
    this.wins = []; this.backs = [];
    const hw = this.hw, d = this.d;   // i quattro muri (facce interne): non si passano
    for (const s of [[-hw, 0, hw, 0], [hw, 0, hw, d], [hw, d, -hw, d], [-hw, d, -hw, 0]]) this.coll.push({ seg: s, y: 0 });
  }
  // ingombri: rettangolo pieno, cerchio
  // (box e top servono alla camera: non entra nei mobili alti, js/interior.js)
  solid(x0, z0, x1, z1, top = 1.1) { this.coll.push({ r: [x0, z0, x1, z0, x1, z1, x0, z1], box: [x0, z0, x1, z1], top }); }
  round(x, z, r) { this.coll.push({ c: [x, z, r] }); }
  // pavimento: 'planks' listoni, 'tiles' piastrelle (a scacchi se c2 è diverso), 'terrazzo' lastre grandi con un po' di variazione
  floor(kind, c1, c2 = c1, R = Math.random, size = 0.5) {
    const { B, hw, d } = this;
    if (kind === 'planks') {
      const pw = 0.19, cs = [c1, c2, shade(c1, 0.92)];
      for (let i = 0, x = -hw; x < hw - 1e-3; i++, x += pw) {
        const x1 = Math.min(hw, x + pw); let z = -((i * 0.73) % 1) * 1.6;   // giunti sfalsati
        for (let k = 0; z < d; k++, z += 1.6) B.quad([[x, 0, Math.max(0, z)], [x1, 0, Math.max(0, z)], [x1, 0, Math.min(d, z + 1.6)], [x, 0, Math.min(d, z + 1.6)]], [0, 1, 0], shade(cs[(i + k) % 3], 1 + (R() - 0.5) * 0.06));
      }
    } else {
      const n = Math.ceil(this.w / size), m = Math.ceil(d / size);
      for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
        const x = -hw + i * size, z = k * size, x1 = Math.min(hw, x + size), z1 = Math.min(d, z + size), c = (i + k) % 2 ? c2 : c1;
        B.quad([[x + 0.004, 0, z + 0.004], [x1 - 0.004, 0, z + 0.004], [x1 - 0.004, 0, z1 - 0.004], [x + 0.004, 0, z1 - 0.004]], [0, 1, 0], kind === 'terrazzo' ? shade(c, 1 + (R() - 0.5) * 0.08) : c);
      }
      B.quad([[-hw, -0.004, 0], [hw, -0.004, 0], [hw, -0.004, d], [-hw, -0.004, d]], [0, 1, 0], shade(c1, 0.55));   // fughe
    }
  }
  // vetrine sul muro d'ingresso: [x0, x1, y0, y1]; grate: sbarre davanti (armerie)
  window(x0, x1, y0, y1, grate = false) { this.wins.push({ x0, x1, y0, y1, grate }); }
  // apertura nel muro di fondo con una nicchia profonda dep dietro (il passe della cucina, una porta sul retro): fianchi,
  // fondo, cielo e davanzale col colore c; il costruttore ci mette dentro quello che serve
  recess(x0, x1, y0, y1, dep, c = '#e4e6e2') { this.backs.push({ x0, x1, y0, y1, dep, c }); }
  // muri: zoccolo fino a bandH (colore band), sopra wall; battiscopa, e il muro d'ingresso con porta e vetrine
  walls(wall, band, bandH = 1.0, o = {}) {
    const { B, hw, d, h, dw } = this, rail = o.rail || shade(band, 0.7);
    const rect = (x0, z0, x1, z1, n, y0, y1) => {   // pezzo di muro da y0 a y1, con lo zoccolo
      const b = Math.max(y0, Math.min(bandH, y1));
      if (b > y0) B.quad([[x0, y0, z0], [x1, y0, z1], [x1, b, z1], [x0, b, z0]], n, band);
      if (y1 > b) B.quad([[x0, b, z0], [x1, b, z1], [x1, y1, z1], [x0, y1, z0]], n, wall);
    };
    rect(-hw, 0, -hw, d, [1, 0, 0], 0, h); rect(hw, 0, hw, d, [-1, 0, 0], 0, h);
    // muro di fondo a pezzi attorno alle nicchie
    { const xs = [-hw]; for (const q of [...this.backs].sort((a, b) => a.x0 - b.x0)) xs.push(q.x0, q.x1); xs.push(hw);
      for (let i = 0; i + 1 < xs.length; i++) {
        const x0 = xs[i], x1 = xs[i + 1]; if (x1 - x0 < 1e-3) continue; const q = this.backs.find((p) => p.x0 <= x0 + 1e-4 && p.x1 >= x1 - 1e-4);
        if (!q) rect(x1, d, x0, d, [0, 0, -1], 0, h); else { if (q.y0 > 0) rect(x1, d, x0, d, [0, 0, -1], 0, q.y0); rect(x1, d, x0, d, [0, 0, -1], q.y1, h); }
      }
      for (const q of this.backs) {
        const z1 = d + q.dep, c = q.c, cs = shade(c, 0.86);
        B.quad([[q.x0, q.y0, d], [q.x0, q.y0, z1], [q.x0, q.y1, z1], [q.x0, q.y1, d]], [1, 0, 0], cs); B.quad([[q.x1, q.y0, d], [q.x1, q.y0, z1], [q.x1, q.y1, z1], [q.x1, q.y1, d]], [-1, 0, 0], cs);
        B.quad([[q.x0, q.y1, d], [q.x1, q.y1, d], [q.x1, q.y1, z1], [q.x0, q.y1, z1]], [0, -1, 0], shade(c, 0.8)); B.quad([[q.x0, q.y0, d], [q.x1, q.y0, d], [q.x1, q.y0, z1], [q.x0, q.y0, z1]], [0, 1, 0], shade(c, 0.9));
        B.quad([[q.x0, q.y0, z1], [q.x1, q.y0, z1], [q.x1, q.y1, z1], [q.x0, q.y1, z1]], [0, 0, -1], c);
        const JC = o.jamb || shade(wall, 0.85); B.box(q.x0 - 0.06, q.x0, q.y0, q.y1 + 0.06, d - 0.03, d, JC, '-y+x'); B.box(q.x1, q.x1 + 0.06, q.y0, q.y1 + 0.06, d - 0.03, d, JC, '-y-x'); B.box(q.x0 - 0.06, q.x1 + 0.06, q.y1, q.y1 + 0.06, d - 0.03, d, JC, '-y');
      }
    }
    // muro d'ingresso a pezzi attorno alle aperture (la porta e le vetrine), con lo spessore del muro nelle spalle
    const open = [{ x0: -dw, x1: dw, y0: 0, y1: DOORH, door: true }, ...this.wins].sort((a, b) => a.x0 - b.x0), xs = [-hw];
    for (const q of open) xs.push(q.x0, q.x1); xs.push(hw);
    for (let i = 0; i + 1 < xs.length; i++) {
      const x0 = xs[i], x1 = xs[i + 1]; if (x1 - x0 < 1e-3) continue;
      const q = open.find((p) => p.x0 <= x0 + 1e-4 && p.x1 >= x1 - 1e-4);
      if (!q) rect(x0, 0, x1, 0, [0, 0, 1], 0, h);
      else { if (q.y0 > 0) rect(x0, 0, x1, 0, [0, 0, 1], 0, q.y0); rect(x0, 0, x1, 0, [0, 0, 1], q.y1, h); }
    }
    const JC = o.jamb || '#b9b6ae';
    for (const q of open) {
      B.quad([[q.x0, q.y0, 0], [q.x0, q.y0, -WT], [q.x0, q.y1, -WT], [q.x0, q.y1, 0]], [1, 0, 0], JC);
      B.quad([[q.x1, q.y0, 0], [q.x1, q.y0, -WT], [q.x1, q.y1, -WT], [q.x1, q.y1, 0]], [-1, 0, 0], JC);
      B.quad([[q.x0, q.y1, 0], [q.x1, q.y1, 0], [q.x1, q.y1, -WT], [q.x0, q.y1, -WT]], [0, -1, 0], JC);
      if (q.y0 > 0) B.box(q.x0 - 0.03, q.x1 + 0.03, q.y0 - 0.03, q.y0, -WT, 0.06, o.sill || '#d8d4ca', '-y');   // davanzale
      if (q.door) continue;
      // telaio d'alluminio e vetro; sbarre davanti se è un'armeria
      const F = o.frame || '#3b3e42';
      for (const x of [q.x0 + 0.03, q.x1 - 0.03]) B.box(x - 0.03, x + 0.03, q.y0, q.y1, -0.16, -0.08, F);
      for (const y of [q.y0 + 0.03, q.y1 - 0.03]) B.box(q.x0, q.x1, y - 0.03, y + 0.03, -0.16, -0.08, F);
      const nm = Math.round((q.x1 - q.x0) / 1.6); for (let k = 1; k < nm; k++) { const x = q.x0 + (q.x1 - q.x0) * k / nm; B.box(x - 0.025, x + 0.025, q.y0, q.y1, -0.16, -0.08, F); }
      this.pane(q.x0, q.x1, q.y0, q.y1);
      if (q.grate) { for (let x = q.x0 + 0.12; x < q.x1 - 0.06; x += 0.13) B.box(x - 0.011, x + 0.011, q.y0 + 0.02, q.y1 - 0.02, -0.05, -0.028, '#26282b'); for (const y of [q.y0 + 0.25, q.y1 - 0.25]) B.box(q.x0 + 0.05, q.x1 - 0.05, y - 0.015, y + 0.015, -0.06, -0.02, '#26282b'); }
    }
    // battiscopa e cornice
    const sk = o.skirt || shade(band, 0.6);
    B.box(-hw, -hw + 0.015, 0, 0.09, 0, d, sk, '-y-x'); B.box(hw - 0.015, hw, 0, 0.09, 0, d, sk, '-y+x');
    const backRun = (y0, y1, f) => { let x = -hw; for (const q of [...this.backs].sort((a, b) => a.x0 - b.x0)) { if (q.y0 < y1 && q.y1 > y0) { if (q.x0 > x) f(x, q.x0); x = q.x1; } } if (hw > x) f(x, hw); };   // il fondo, saltando le nicchie
    backRun(0, 0.09, (x0, x1) => B.box(x0, x1, 0, 0.09, d - 0.015, d, sk, '-y+z'));
    if (bandH > 0.3 && bandH < h - 0.3) { B.box(-hw, -hw + 0.025, bandH - 0.02, bandH + 0.02, 0, d, rail, '-x'); B.box(hw - 0.025, hw, bandH - 0.02, bandH + 0.02, 0, d, rail, '+x'); backRun(bandH - 0.02, bandH + 0.02, (x0, x1) => B.box(x0, x1, bandH - 0.02, bandH + 0.02, d - 0.025, d, rail, '+z')); }
    this.doorLeaf(o.frame || '#3b3e42');
  }
  // vetro (trasparente) in un'apertura del muro d'ingresso
  pane(x0, x1, y0, y1) { this.glass((x0 + x1) / 2, (y0 + y1) / 2, -0.12, x1 - x0, y1 - y0).material = WGLASS; }
  // lastra di vetro w × h centrata in (x, y, z): in piedi (di fronte a z) o, con flat, orizzontale (piani delle vetrine);
  // ry la gira attorno alla verticale (vetrine di un bancone lungo x), rx la inclina (vetro curvo dei banchi dei gelati)
  glass(x, y, z, w, h, flat = false, ry = 0, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), GLASS); m.position.set(x, y, z); m.rotation.set(flat ? -Math.PI / 2 : rx, ry, 0, 'YXZ'); m.renderOrder = 2; this.group.add(m); return m; }
  // la porta a vetri chiusa, vista da dentro: telaio, vetro, maniglione; zerbino davanti
  doorLeaf(F) {
    const { B, dw } = this, z0 = -0.15, z1 = -0.07, top = DOORH;
    B.box(-dw, -dw + 0.07, 0, top, z0, z1, F); B.box(dw - 0.07, dw, 0, top, z0, z1, F); B.box(-dw, dw, top - 0.09, top, z0, z1, F); B.box(-dw, dw, 0, 0.2, z0, z1, F);
    this.pane(-dw + 0.07, dw - 0.07, 0.2, top - 0.09);
    const hx = dw - 0.2; B.box(hx - 0.018, hx + 0.018, 0.85, 1.35, z1 + 0.05, z1 + 0.085, '#c9ccd0'); for (const y of [0.9, 1.3]) B.box(hx - 0.012, hx + 0.012, y - 0.012, y + 0.012, z1, z1 + 0.05, '#c9ccd0');
    B.box(-0.7, 0.7, 0, 0.012, 0.08, 0.98, '#2c2c2e', '-y');   // zerbino
  }
  ceiling(c, o = {}) {
    const { B, hw, d, h } = this;
    B.quad([[-hw, h, 0], [hw, h, 0], [hw, h, d], [-hw, h, d]], [0, -1, 0], c);
    const cr = o.cornice || shade(c, 0.9);
    B.box(-hw, -hw + 0.06, h - 0.06, h, 0, d, cr, '+y-x'); B.box(hw - 0.06, hw, h - 0.06, h, 0, d, cr, '+y+x'); B.box(-hw, hw, h - 0.06, h, d - 0.06, d, cr, '+y+z'); B.box(-hw, hw, h - 0.06, h, 0, 0.06, cr, '+y-z');
  }
  // luce a soffitto: 'panel' plafoniera quadrata, 'pendant' paralume appeso, 'tube' neon lungo x, 'globe' sfera; col colore della luce
  lamp(x, z, kind = 'panel', col = [1.0, 0.85, 0.64], o = {}) {
    const { B, L, h } = this, I = o.I ?? 0.7, Rl = o.R ?? 7.2, shadeC = o.shade || '#2f4a3a';
    let y = h - 0.3;
    if (kind === 'panel') { B.box(x - 0.36, x + 0.36, h - 0.05, h, z - 0.36, z + 0.36, '#e8e6e0', '+y'); L.box(x - 0.31, x + 0.31, h - 0.065, h - 0.05, z - 0.31, z + 0.31, '#ffffff', '+y'); y = h - 0.25; }
    else if (kind === 'tube') { B.box(x - 0.7, x + 0.7, h - 0.07, h, z - 0.09, z + 0.09, '#dedede', '+y'); L.box(x - 0.64, x + 0.64, h - 0.095, h - 0.07, z - 0.04, z + 0.04, '#ffffff', '+y'); y = h - 0.3; }
    else {
      const hang = o.hang ?? Math.min(1.0, h - 2.45);
      B.box(x - 0.008, x + 0.008, h - hang, h, z - 0.008, z + 0.008, '#1c1c1c');   // filo
      if (kind === 'pendant') { B.cyl(x, h - hang - 0.1, z, 0.24, 0.2, shadeC, false, 14); L.cyl(x, h - hang - 0.205, z, 0.2, 0.01, '#fff4d8', false, 14); }
      else { L.cyl(x, h - hang - 0.12, z, 0.14, 0.24, '#fff1d0', false, 12); }
      y = h - hang - 0.35;
    }
    this.lamps.push({ x, y, z, R: Rl, I, r: col[0], g: col[1], b: col[2], k: this.lamps.length * 0.1, a: true });
  }
  // la strada vista dalle vetrine e dal vetro della porta: marciapiede, carreggiata, palazzi di fronte e cielo, con l'ora del
  // giorno (di notte blu, con le finestre e i lampioni accesi). Non illuminata: è "fuori".
  outside(R) {
    const ext = new Exterior(R, this.w); this.group.add(ext.group); this.own.push(ext); this.ext = ext;
  }
  finish(extra = {}) {
    const m = this.B.mesh(MAT), n = this.L.mesh(LIT); this.group.add(m, n);
    return Object.assign({ group: this.group, coll: this.coll, size: { w: this.w, d: this.d, h: this.h }, door: { x: 0, z: 0, w: this.dw * 2 }, lamps: this.lamps, npc: this.npc, own: this.own, ext: this.ext }, extra);
  }
}

// ---- la strada finta dietro le vetrine (due tele: il piano della strada e la fila di palazzi di fronte col cielo)
const NIGHT = new THREE.Color('#0d1424');   // il blu della notte, verso cui tirano i colori di fuori
const FAC = ['#d9a35b', '#e2b27a', '#d98c7a', '#e8c770', '#c56a4a', '#e6d6b8', '#d7b9a0', '#c9a27e', '#e0c9a6', '#b8695a'];
class Exterior {
  constructor(R, w) {
    this.R = R; this.seed = Math.floor(R() * 1e9); this.w = w + 28; this.group = new THREE.Group(); this.k = -1;
    const mk = (cw, ch) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [c, t]; };
    [this.cg, this.tg] = mk(512, 512); [this.cb, this.tb] = mk(1024, 512);
    this.mg = new THREE.MeshBasicMaterial({ map: this.tg, fog: false }); this.mb = new THREE.MeshBasicMaterial({ map: this.tb, fog: false });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(this.w, 12).rotateX(-Math.PI / 2), this.mg); ground.position.set(0, -0.03, -WT - 6);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(this.w, 18), this.mb); back.position.set(0, 7.5, -WT - 12);
    this.group.add(ground, back); this.draw();
  }
  // si ridisegna quando la luce cambia parecchio (alba, tramonto); di sera i vetri riflettono un po' la sala (più opachi)
  update() { const k = Math.round(DN.level * 8) + Math.round(DN.lamps * 4) * 16; if (k !== this.k) this.draw(); WGLASS.opacity = 0.16 + 0.12 * DN.lamps; }
  draw() {
    this.k = Math.round(DN.level * 8) + Math.round(DN.lamps * 4) * 16;
    // colori della notte: più scuri e tirati verso il blu (la luce della luna), mentre vetrine, finestre e lampioni restano caldi
    const R = rng(this.seed), night = DN.lamps, lv = 0.3 + 0.7 * DN.level, nk = 1 - 0.55 * night;
    const dim = (hex, k = 1) => '#' + _c.set(hex).multiplyScalar(lv * k * nk).lerp(NIGHT, 0.45 * night).getHexString();
    // strada: marciapiede (davanti alla porta), cordolo, asfalto con la mezzeria, l'altro marciapiede
    let g = this.cg.getContext('2d'); const W = 512, H = 512, zpx = H / 12;
    g.fillStyle = dim('#b9b3a8'); g.fillRect(0, 0, W, 2.4 * zpx);
    g.strokeStyle = dim('#9d978c'); g.lineWidth = 1; for (let y = 0; y < 2.4 * zpx; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let x = 0; x < W; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 2.4 * zpx); g.stroke(); }
    g.fillStyle = dim('#dad6cd'); g.fillRect(0, 2.4 * zpx, W, 0.25 * zpx);
    g.fillStyle = dim('#45474b'); g.fillRect(0, 2.65 * zpx, W, 6.6 * zpx);
    for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(R() * W, 2.65 * zpx + R() * 6.6 * zpx, 2, 2); }
    g.fillStyle = dim('#e8e4da'); for (let x = 0; x < W; x += 46) g.fillRect(x, 5.9 * zpx, 26, 0.12 * zpx);
    g.fillStyle = dim('#dad6cd'); g.fillRect(0, 9.25 * zpx, W, 0.25 * zpx); g.fillStyle = dim('#b3ada2'); g.fillRect(0, 9.5 * zpx, W, 2.5 * zpx);
    if (night > 0.05) {   // pozze di luce dei lampioni, e la luce delle vetrine sul marciapiede di là
      g.globalCompositeOperation = 'lighter';
      for (let x = 40 + R() * 60; x < W; x += 150 + R() * 40) for (const y of [2.0 * zpx, 10 * zpx]) {
        const gr = g.createRadialGradient(x, y, 0, x, y, 90); gr.addColorStop(0, `rgba(255,180,100,${0.4 * night})`); gr.addColorStop(1, 'rgba(255,180,100,0)'); g.fillStyle = gr; g.fillRect(x - 90, y - 90, 180, 180);
      }
      const sp = g.createLinearGradient(0, 12 * zpx, 0, 10.6 * zpx); sp.addColorStop(0, `rgba(255,170,90,${0.22 * night})`); sp.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = sp; g.fillRect(0, 10.6 * zpx, W, 1.4 * zpx);
      g.globalCompositeOperation = 'source-over';
    }
    this.tg.needsUpdate = true;
    // palazzi di fronte e cielo: 18 m di tela alta, i palazzi partono da 0.5 m sotto la strada
    g = this.cb.getContext('2d'); const BW = 1024, BH = 512, px = BW / this.w, py = BH / 18, Y = (y) => BH - (y + 0.5) * py;
    const sky = g.createLinearGradient(0, 0, 0, BH); sky.addColorStop(0, '#' + DN.top.getHexString()); sky.addColorStop(0.7, '#' + DN.hor.getHexString()); g.fillStyle = sky; g.fillRect(0, 0, BW, BH);
    for (let x = -R() * 4; x < this.w;) {
      const bw = 7 + R() * 8, bh = 9 + R() * 7, c = pick(R, FAC), x0 = x * px, x1 = (x + bw) * px - 1;
      g.fillStyle = dim(c); g.fillRect(x0, Y(bh), x1 - x0, Y(0) - Y(bh) + 8);
      g.fillStyle = dim(shade(c, 0.8)); g.fillRect(x0, Y(bh), x1 - x0, 4);   // gronda
      const sh = R() < 0.7 ? '#3f6b48' : '#7a5236', fl = 3.1;
      for (let y = 3.6; y + 1.3 < bh; y += fl) for (let wx = x + 0.9; wx + 0.9 < x + bw - 0.5; wx += 2.1) {
        const lit = night > 0.3 && R() < 0.3, op = R();
        g.fillStyle = lit ? `rgb(255,${190 + Math.floor(R() * 30)},${110 + Math.floor(R() * 40)})` : dim('#2b2f35'); g.fillRect(wx * px, Y(y + 1.5), 0.9 * px, 1.5 * py);
        if (op < 0.55 && !lit) { g.fillStyle = dim(sh); g.fillRect(wx * px, Y(y + 1.5), 0.9 * px, 1.5 * py); }   // persiane chiuse
        else { g.fillStyle = dim(sh); g.fillRect(wx * px - 0.45 * px, Y(y + 1.5), 0.42 * px, 1.5 * py); g.fillRect(wx * px + 0.93 * px, Y(y + 1.5), 0.42 * px, 1.5 * py); }
      }
      // piano terra: vetrine (la sera qualcuna è accesa: luce calda più forte in alto, la sagoma degli scaffali, il telaio) e qualche tenda
      for (let wx = x + 0.6; wx + 2 < x + bw; wx += 3.2) {
        const X0 = wx * px, X1 = (wx + 2.2) * px, T = Y(2.6), B = Y(0.1);
        if (night > 0.3 && R() < 0.45) {
          const gr = g.createLinearGradient(0, T, 0, B); gr.addColorStop(0, 'rgb(255,206,138)'); gr.addColorStop(1, 'rgb(196,120,62)'); g.fillStyle = gr; g.fillRect(X0, T, X1 - X0, B - T);
          g.fillStyle = 'rgba(70,40,20,.55)'; for (let k = 0; k < 3; k++) g.fillRect(X0 + 3, Y(0.5 + k * 0.6), X1 - X0 - 6, 3);
        } else { g.fillStyle = dim('#30363c'); g.fillRect(X0, T, X1 - X0, B - T); }
        g.fillStyle = dim('#2a2c2e'); g.fillRect(X0, T, X1 - X0, 2); g.fillRect((X0 + X1) / 2 - 1, T, 2, B - T);
        if (R() < 0.4) { g.fillStyle = dim(pick(R, ['#a8322a', '#2f5d8a', '#3d6b3a', '#c9a227'])); g.fillRect(X0 - 4, Y(3.0), X1 - X0 + 8, 0.45 * py); }
      }
      x += bw;
    }
    if (night > 0.05) {   // lampioni: palo e lanterna accesa
      for (let x = 3 + R() * 5; x < this.w; x += 13 + R() * 5) { g.fillStyle = '#121418'; g.fillRect(x * px - 1, Y(4.6), 3, 4.6 * py); const gx = x * px, gy = Y(4.7), gr = g.createRadialGradient(gx, gy, 0, gx, gy, 26); gr.addColorStop(0, `rgba(255,220,160,${night})`); gr.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = gr; g.fillRect(gx - 26, gy - 26, 52, 52); }
    }
    this.tb.needsUpdate = true;
  }
  dispose() { this.tg.dispose(); this.tb.dispose(); this.mg.dispose(); this.mb.dispose(); }
}

// ---- persone dentro: commessi e clienti. Oggetti con salute e stato (gt48: si potranno colpire e rapinare); la mesh è
// quella di makeHero, coi colori della divisa e qualche pezzo in più (extra: grembiule, gilet, maniche lunghe, papillon,
// cappello, capelli lunghi, gonna), alta s volte il normale. In piedi si girano verso chi si avvicina (non oltre turn dal loro
// posto), seduti (seat: SIT, PERCH) restano seduti. Tutti si guardano un po' intorno (chi passa vicino, il compagno di tavolo
// nella direzione face) e ogni tanto fanno un gesto (acts): 'sip' bere o mangiare quello che hanno in mano (hold), 'talk'
// chiacchierare seduti, 'wipe' passare lo straccio sul bancone. Il commesso (staff) gesticola quando parla col cliente.
const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export class Person {
  constructor(o) {
    const R = (this.R = o.R || Math.random), C = o.colors || {}, s = o.s || 1;
    this.HM = makeHero(C); this.mats = []; const J = this.HM.J, had = new Set();
    this.HM.group.traverse((m) => had.add(m));
    const mat = (c) => { const m = new THREE.MeshLambertMaterial({ color: c }); this.mats.push(m); return m; };
    // col corpo nuovo (js/figura.js) divise e capelli sono vestiti veri: a blocchi restano solo i cappelli da cuoco, le cose in mano…
    const F = GENTE.ready ? lookStaff(C, [].concat(o.extra || []), o) : null; if (F) this.HM.fig = new Figura(this.HM, F.L, { seed: (o.x * 3.7 + o.z * 1.9 + 40) % 9 }); this.fig = this.HM.fig || null;
    for (const f of F ? F.rest : [].concat(o.extra || [])) f(J, mat, C);
    this.cup = o.hold ? holdItem(J, o.hold, mat) : null;
    // geometrie da buttare all'uscita: i pezzi in più e il casco (fatto apposta da makeHero); quelle del corpo sono condivise
    this.geos = []; this.HM.group.traverse((m) => { if (m.isMesh && !had.has(m) && !m.userData.gente) this.geos.push(m.geometry); });
    const hel = J.head.children.find((c) => c.isGroup && !c.visible); if (hel) hel.traverse((m) => { if (m.isMesh) this.geos.push(m.geometry); });
    this.kind = o.kind || 'cliente'; this.staff = !!o.staff; this.hp = 100; this.state = 'idle'; this.r = 0.3; this.h = 1.85 * s;
    this.x = o.x; this.z = o.z; this.seat = o.seat || null; this.y = this.seat ? this.seat.h + 0.09 - 0.5 * s : 0;
    this.a0 = o.a ?? 0; this.yaw = this.a0; this.turn = o.turn ?? 1.1; this.face = o.face ?? null;
    this.w = { speed: 0, ground: true, ph: 0, stun: 0, y: 0, stoop: 0, talk: false, ride: this.seat ? this.seat.pose : null, idleT: R() * 5, calm: true, rest: !!this.seat, mR: 0, mL: 0, mU: 0, sitk: 0, sitm: !!o.hold };
    this.rest = o.rest || (this.seat ? [-this.seat.pose.arm, -this.seat.pose.el] : null);   // il braccio che tiene la tazza, appoggiato
    this.acts = o.acts || []; this.act = ''; this.actT = 1 + R() * 6; this.u = 0; this.D = 1; this.t = R() * 10;
    this.lookT = R() * 2; this.look = 0; this.hy = 0; this.talkT = 0;
    if (this.fig) { if (this.seat) this.w.desk = (this.seat.h + (this.seat.h > 0.6 ? 0.32 : 0.29) - this.y) / s; if (this.cup) this.fig.hold(this.cup); }   // il piano davanti: tavolino o bancone
    this.G = this.HM.group; this.G.scale.setScalar(s); this.G.position.set(o.x, this.y, o.z); this.G.rotation.y = this.yaw;
  }
  get group() { return this.G; }
  update(dt, hero, talk) {
    const R = this.R, J = this.HM.J, dx = hero ? hero.x - this.x : 99, dz = hero ? hero.z - this.z : 99, dh = Math.hypot(dx, dz);
    if (!this.seat && this.turn > 0) {
      let want = this.a0;
      if (dh < 6.5) want = this.a0 + clamp(wrapA(Math.atan2(dx, dz) - this.a0), -this.turn, this.turn);
      this.yaw += wrapA(want - this.yaw) * Math.min(1, dt * 4); this.G.rotation.y = this.yaw;
    }
    this.talkT -= dt; const tk = !!talk || this.talkT > 0; this.w.talk = tk && !this.seat;
    this.HM.pose(this.w, dt); this.t += dt;
    // la testa: ogni tanto guarda altrove, chi passa vicino o il compagno di tavolo
    if ((this.lookT -= dt) <= 0) {
      this.lookT = 1.6 + R() * 3.5; const r = R();
      this.look = dh < 3.2 && r < 0.5 ? 'hero' : this.face !== null && r < 0.8 ? wrapA(this.face - this.yaw) : (R() - 0.5) * 1.3;
    }
    const want = clamp(this.look === 'hero' ? wrapA(Math.atan2(dx, dz) - this.yaw) : this.look, -1.15, 1.15);
    this.hy += (want - this.hy) * Math.min(1, dt * 2.5); J.head.rotation.y = this.hy;
    // il braccio con la tazza appoggiato al tavolo o al bancone; poi il gesto in corso
    if (this.rest) { J.ra.rotation.x = this.rest[0]; J.rf.rotation.x = this.rest[1]; }
    if (!this.act && !tk && this.acts.length && (this.actT -= dt) <= 0) { this.act = pick(R, this.acts); this.u = 0; this.D = this.act === 'sip' ? 2.6 : this.act === 'talk' ? 3 + R() * 3 : 3.5 + R() * 2; }
    let k = 0;
    if (this.act) { this.u += dt / this.D; if (this.u >= 1 || tk) { this.act = ''; this.actT = 2.5 + R() * 7; } else k = this.act === 'sip' ? ss(0, 0.28, this.u) * (1 - ss(0.72, 1, this.u)) : ss(0, 0.12, this.u) * (1 - ss(0.88, 1, this.u)); }
    J.la.rotation.y = 0;
    if (this.act === 'talk') { const q = this.t * 5.5; J.lf.rotation.x -= k * (0.45 + 0.3 * Math.sin(q)); J.la.rotation.x -= k * 0.22 * (1 + Math.sin(q * 0.7)); J.la.rotation.z -= k * 0.12; J.head.rotation.x += 0.07 * Math.sin(q * 0.8) * k; }
    else if (this.act === 'wipe') { const q = this.t * 5; J.la.rotation.x += (-0.5 + 0.08 * Math.cos(q) - J.la.rotation.x) * k; J.lf.rotation.x += (-0.95 - J.lf.rotation.x) * k; J.la.rotation.y = 0.3 * Math.sin(q) * k; J.hips.rotation.x += 0.14 * k; J.head.rotation.x += 0.3 * k; }
    sipArm(J, this.act === 'sip' ? k : 0, this.cup);
    if (this.fig) { const w = this.w; w.gaze = this.hy; w.mL = this.rest ? 1 : this.act === 'sip' ? k : 0; w.mU = this.act === 'wipe' ? k : 0; w.sitk = this.seat ? (this.act === 'talk' ? k : 0) : 0; w.mg = this.cup || this.act === 'wipe' ? 0.75 : 0; w.sip = this.act === 'sip' ? k : 0; this.fig.tilt = this.cup ? -(this.cup.userData.drink ? 0.95 : 0.25) * ss(0.55, 1, w.sip) : 0; }
  }
  // via: tutti i materiali (makeHero li fa apposta), le geometrie dei pezzi in più
  dispose() { if (this.fig) this.fig.dispose(); const ms = new Set(this.mats); this.G.traverse((o) => { if (o.isMesh) ms.add(o.material); }); for (const m of ms) m.dispose(); for (const g of this.geos) g.dispose(); }
}
// il gesto di bere o mangiare (k 0..1, al massimo la mano è alla bocca) col braccio che tiene la cosa (J.ra, quello senza armi);
// la cosa in mano (cup: il perno di holdItem) resta dritta finché non arriva alla bocca, poi si inclina se si beve.
// Serve ai clienti e all'eroe al bancone (main.js).
export function sipArm(J, k, cup) {
  const a = J.ra.rotation.x, e = J.rf.rotation.x;
  if (k > 0) {
    J.ra.rotation.x = a + (-1.5 - a) * k; J.rf.rotation.x = e + (-1.9 - e) * k; J.ra.rotation.y = -0.5 * k; J.ra.rotation.z += (-0.5 - J.ra.rotation.z) * k;
    J.head.rotation.x += (cup && cup.userData.drink ? -0.2 : 0.06) * k;
  } else J.ra.rotation.y = 0;
  if (cup) { cup.visible = true; cup.rotation.x = -(J.ra.rotation.x + J.rf.rotation.x) - (cup.userData.drink ? 0.95 : 0.25) * ss(0.55, 1, k); }
}
// la cosa in mano: tazzina, bicchiere (di birra, di vino, di bibita), cono gelato, panino o pasta, fetta di pizza, patatine,
// forchettata. Un perno nel pugno di J.ra (la sua y è l'asse della cosa), da girare con sipArm; le geometrie e i materiali sono
// suoi (li butta Person.dispose, o chi la stacca: dropItem)
export const DRINKS = new Set(['cup', 'beer', 'wine', 'glass']);
export function holdItem(J, kind, mat = (c) => new THREE.MeshLambertMaterial({ color: c })) {
  const p = new THREE.Group(); p.position.set(-0.045, -0.3, 0.02); J.rf.add(p); p.userData.drink = DRINKS.has(kind);
  const add = (g, c, y, z = 0) => { const m = new THREE.Mesh(g, mat(c)); m.position.set(0, y, z); p.add(m); return m; };
  if (kind === 'cup') { add(new THREE.CylinderGeometry(0.034, 0.026, 0.055, 10), '#f6f4ef', 0.0); add(new THREE.CylinderGeometry(0.029, 0.029, 0.004, 10), '#3a2416', 0.026); }
  else if (kind === 'beer') { add(new THREE.CylinderGeometry(0.042, 0.036, 0.15, 10), '#e0a032', 0.02); add(new THREE.CylinderGeometry(0.043, 0.042, 0.03, 10), '#f4efe2', 0.105); }
  else if (kind === 'wine') { add(new THREE.CylinderGeometry(0.035, 0.02, 0.07, 10), '#7a1630', 0.04); add(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 6), '#dfe6ea', -0.03); }
  else if (kind === 'glass') { add(new THREE.CylinderGeometry(0.033, 0.029, 0.11, 10), '#f0a030', 0.02); }
  else if (kind === 'cone') { add(new THREE.CylinderGeometry(0.036, 0.004, 0.12, 10), '#d8a35a', -0.01); add(new THREE.SphereGeometry(0.042, 10, 8), '#f0d9e8', 0.07); }
  else if (kind === 'slice') { const g = new THREE.CylinderGeometry(0.16, 0.16, 0.014, 10, 1, false, 0, 0.7); add(g, '#d9a04a', 0, -0.1); add(new THREE.CylinderGeometry(0.15, 0.15, 0.006, 10, 1, false, 0.03, 0.64), '#c9302c', 0.009, -0.1); }
  else if (kind === 'fries') { add(new THREE.BoxGeometry(0.08, 0.09, 0.05), '#d32f2f', 0); add(new THREE.BoxGeometry(0.065, 0.06, 0.035), '#f2c94c', 0.07); }
  else if (kind === 'fork') { add(new THREE.BoxGeometry(0.012, 0.005, 0.17), '#c9ccd0', 0.0, 0.07); add(new THREE.SphereGeometry(0.022, 8, 6), '#e8c060', 0.012, 0.15); }
  else { add(new THREE.BoxGeometry(0.13, 0.055, 0.08), '#d9a45a', 0.0); add(new THREE.BoxGeometry(0.135, 0.012, 0.085), '#5f8f3a', 0.0); }
  return p;
}
export function dropItem(p) { if (!p) return; if (p.parent) p.parent.remove(p); p.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); }
// divise e altri pezzi (extra di Person): gilet sul busto, grembiule sul davanti (dalla vita alle ginocchia, con la pettorina;
// corto: solo in vita), maniche lunghe sugli avambracci, papillon, cappelli, capelli lunghi, gonna (gambe col colore delle calze)
const ex = (f, ...a) => { f.ex = a; return f; };   // che pezzo è, per i corpi nuovi (js/figura.js lookStaff); con _ davanti resta anche a blocchi
export function vest(c) { return ex((J, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.445, 0.36, 0.25), mat(c)); m.position.set(0, 0.21, 0); J.chest.add(m); }, 'vest', c); }
export function apron(c, short = false) {
  return ex((J, mat) => {
    const M = mat(c), a = new THREE.Mesh(new THREE.BoxGeometry(0.38, short ? 0.36 : 0.6, 0.014), M); a.position.set(0, short ? -0.08 : -0.2, 0.118); J.hips.add(a);
    if (!short) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.014), M); b.position.set(0, 0.17, 0.122); J.chest.add(b); }
  }, 'apron', c, short);
}
export function sleeves(c) { return ex((J, mat) => { const M = mat(c); for (const f of [J.lf, J.rf]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.2, 0.096), M); m.position.y = -0.1; f.add(m); } }, 'sleeves', c); }
export function bowtie(c = '#141416') { return ex((J, mat) => { const M = mat(c); for (const x of [-0.03, 0.03]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.02), M); m.position.set(x, 0.425, 0.123); m.rotation.z = x * 6; J.chest.add(m); } }, 'bowtie', c); }
export function hat(kind, c) {
  return ex((J, mat) => {
    const M = mat(c), add = (g, x, y, z) => { const m = new THREE.Mesh(g, M); m.position.set(x, y, z); J.head.add(m); return m; };
    if (kind === 'toque') { add(new THREE.CylinderGeometry(0.13, 0.125, 0.16, 14), 0, 0.31, -0.01); add(new THREE.SphereGeometry(0.155, 14, 8), 0, 0.41, -0.01).scale.set(1, 0.55, 1); }
    else if (kind === 'cap') { add(new THREE.SphereGeometry(0.132, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.2, 0); add(new THREE.BoxGeometry(0.2, 0.018, 0.12), 0, 0.212, 0.13); }
    else if (kind === 'paper') { add(new THREE.BoxGeometry(0.25, 0.075, 0.2), 0, 0.29, -0.005); }
    else add(new THREE.SphereGeometry(0.13, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.4), 0, 0.195, -0.01);   // bandana
  }, kind === 'cap' ? 'cap' : '_hat', c);
}
export function hairLong(J, mat, C) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.09), mat(C.hair || '#3a2a20')); m.position.set(0, 0.1, -0.1); J.head.add(m); }
ex(hairLong, 'hair');
export function skirt(c, legs) {
  return ex((J, mat, C) => {
    const M = mat(c); M.side = THREE.DoubleSide; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.29, 0.4, 10, 1, true), M); m.position.set(0, -0.17, 0); J.hips.add(m);
    const L = mat(legs || C.skin || '#dcb18e'); for (const j of [J.ll, J.rl, J.lk, J.rk]) j.children[0].material = L;
  }, 'skirt', c, legs);
}
// seduti: SIT su una sedia (cosce in avanti, ginocchia piegate, avambracci sul tavolo), PERCH su uno sgabello alto (piedi
// sul poggiapiedi, gomiti sul bancone); h è l'altezza della seduta
export const SIT = (h = 0.46) => ({ h, pose: { seat: 0.5, lean: 0.05, arm: 0.55, el: 0.9, thigh: 1.45, knee: 1.45 } });
export const PERCH = (h = 0.74) => ({ h, pose: { seat: 0.5, lean: 0.1, arm: 0.62, el: 0.95, thigh: 1.15, knee: 1.75 } });

// ---- arredi che servono a più negozi
// tavolino tondo (gamba centrale) o quadro (quattro gambe), con l'ingombro
export function table(room, x, z, o = {}) {
  const { B } = room, r = o.r ?? 0.38, top = o.top ?? 0.75, c = o.c || '#5a3c26', leg = o.leg || '#2a2a2c';
  if (o.square) {
    const s = o.s ?? 0.4; B.box(x - s, x + s, top - 0.04, top, z - s, z + s, c);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(x + a * (s - 0.06) - 0.025, x + a * (s - 0.06) + 0.025, 0, top - 0.04, z + b * (s - 0.06) - 0.025, z + b * (s - 0.06) + 0.025, leg, '-y');
    // tovaglia che ricade sui lati; o.check: a quadretti (o.cloth e o.check alternati, a righe sui lati)
    if (o.cloth) {
      const e = s + 0.03, n = o.check ? 7 : 1, c = 2 * e / n, col = (i) => (o.check && i % 2 ? o.check : o.cloth), y = top + 0.006;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) B.quad([[x - e + i * c, y, z - e + j * c], [x - e + (i + 1) * c, y, z - e + j * c], [x - e + (i + 1) * c, y, z - e + (j + 1) * c], [x - e + i * c, y, z - e + (j + 1) * c]], [0, 1, 0], col(i + j));
      for (const [ax, az, bx, bz, nn] of [[-1, -1, 1, -1, [0, 0, -1]], [1, 1, -1, 1, [0, 0, 1]], [-1, 1, -1, -1, [-1, 0, 0]], [1, -1, 1, 1, [1, 0, 0]]]) for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, P = (t, yy) => [x + (ax + (bx - ax) * t) * e, yy, z + (az + (bz - az) * t) * e];
        B.quad([P(t0, top - 0.25), P(t1, top - 0.25), P(t1, y), P(t0, y)], nn, col(i));
      }
    }
    room.solid(x - s, z - s, x + s, z + s, top);
  } else {
    B.cyl(x, top - 0.02, z, r, 0.04, c, false, 18); B.cyl(x, (top - 0.04) / 2, z, 0.035, top - 0.04, leg, false, 8); B.cyl(x, 0.012, z, 0.22, 0.024, leg, false, 12);
    room.round(x, z, r);
  }
}
// sedia: seduta, schienale dalla parte opposta ad a (direzione in cui guarda chi siede); o.kind 'wood' di legno a quattro
// gambe (o.leg diverso: telaio di metallo), 'bistro' tonda da caffè col telaio sottile, 'shell' di plastica in un pezzo
export function chair(room, x, z, a, o = {}) {
  const { B } = room, c = o.c || '#6b4a30', s = 0.21, sy = o.y ?? 0.46, cs = Math.cos(a), sn = Math.sin(a);
  if (o.kind === 'bistro') {
    const fx = Math.sin(a), fz = Math.cos(a), lg = o.leg || '#26282b';
    B.cyl(x, sy - 0.02, z, 0.2, 0.04, c, false, 14);
    for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + Math.PI / 4, lx = x + Math.sin(t) * 0.15, lz = z + Math.cos(t) * 0.15; B.cyl(lx, (sy - 0.04) / 2, lz, 0.012, sy - 0.04, lg, false, 5); }
    B.cyl(x, 0.2, z, 0.15, 0.012, lg, false, 12);
    for (const k of [-1, 1]) { const t = a + Math.PI + k * 0.55, px = x + Math.sin(t) * 0.18, pz = z + Math.cos(t) * 0.18; B.cyl(px, sy + 0.2, pz, 0.011, 0.4, lg, false, 5); }
    const bx = x - fx * 0.2, bz = z - fz * 0.2; B.bar([bx - fz * 0.17, sy + 0.32, bz + fx * 0.17], [bx + fz * 0.17, sy + 0.32, bz - fx * 0.17], 0.03, 0.08, c);
    room.round(x, z, 0.23); return;
  }
  const P = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  // seduta e gambe come scatole orientate: le faccio con quattro quadrilateri per faccia
  const box = (lx0, lx1, y0, y1, lz0, lz1, col) => {
    const p = [P(lx0, lz0), P(lx1, lz0), P(lx1, lz1), P(lx0, lz1)];
    B.quad([[p[0][0], y1, p[0][1]], [p[1][0], y1, p[1][1]], [p[2][0], y1, p[2][1]], [p[3][0], y1, p[3][1]]], [0, 1, 0], col);
    for (let i = 0; i < 4; i++) { const q = p[i], r = p[(i + 1) % 4], nx = (q[0] + r[0]) / 2 - x - ((p[0][0] + p[2][0]) / 2 - x), nz = (q[1] + r[1]) / 2 - z - ((p[0][1] + p[2][1]) / 2 - z), l = Math.hypot(nx, nz) || 1; B.quad([[q[0], y0, q[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [q[0], y1, q[1]]], [nx / l, 0, nz / l], col); }
  };
  box(-s, s, sy - 0.04, sy, -s, s, c);
  for (const [a2, b2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(a2 * (s - 0.03) - 0.018, a2 * (s - 0.03) + 0.018, 0, sy - 0.04, b2 * (s - 0.03) - 0.018, b2 * (s - 0.03) + 0.018, o.leg || shade(c, 0.7));
  box(-s, s, sy, sy + 0.42, -s - 0.02, -s + 0.02, c);
  room.round(x, z, 0.24);
}
// sgabello alto da bancone
export function stool(room, x, z, o = {}) {
  const { B } = room, y = o.y ?? 0.72;
  B.cyl(x, y - 0.03, z, 0.17, 0.06, o.c || '#7a2a22', false, 14); B.cyl(x, y / 2, z, 0.025, y - 0.06, '#8a8d91', false, 8); B.cyl(x, 0.3, z, 0.15, 0.02, '#8a8d91', false, 12); B.cyl(x, 0.012, z, 0.18, 0.024, '#3a3c40', false, 12);
  room.round(x, z, 0.2);
}
// pianta in vaso
export function plant(room, x, z, o = {}) {
  const { B } = room, s = o.s ?? 1;
  B.cyl(x, 0.2 * s, z, 0.2 * s, 0.4 * s, o.pot || '#a0522d', false, 12);
  const G = ['#2f6b34', '#3c7d3c', '#285c2c'];
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.12 * s, y = 0.55 * s + (i % 3) * 0.18 * s; B.box(x + Math.sin(a) * r - 0.12 * s, x + Math.sin(a) * r + 0.12 * s, y, y + 0.26 * s, z + Math.cos(a) * r - 0.12 * s, z + Math.cos(a) * r + 0.12 * s, G[i % 3]); }
  room.round(x, z, 0.26 * s);
}
// scritta su una tavola (nome del negozio, listino): una tela con il testo, appesa a un muro
export function board(room, text, x, y, z, w, h, n = [0, 0, -1], o = {}) {
  const c = document.createElement('canvas'), k = 256 / h; c.width = Math.min(2048, Math.ceil(w * k)); c.height = 256; const g = c.getContext('2d');
  g.fillStyle = o.bg || '#2a1d14'; g.fillRect(0, 0, c.width, c.height);
  if (o.frame) { g.strokeStyle = o.frame; g.lineWidth = 10; g.strokeRect(8, 8, c.width - 16, c.height - 16); }
  g.fillStyle = o.fg || '#e8d7a8'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = o.size || 120; g.font = `${o.weight || 800} ${fs}px ${o.font || 'Georgia, serif'}`; while (g.measureText(text).width > c.width - 60 && fs > 30) { fs -= 6; g.font = `${o.weight || 800} ${fs}px ${o.font || 'Georgia, serif'}`; }
  g.fillText(text, c.width / 2, c.height / 2 + 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }));
  m.position.set(x, y, z); m.lookAt(x + n[0], y + n[1], z + n[2]); room.group.add(m); room.own.push({ dispose: () => { t.dispose(); m.material.dispose(); } });
  return m;
}
// una tela disegnata (listino, quadro, insegna accesa) appesa in (x, y, z) guardando verso n; lit: si vede uguale con ogni luce
export function canvasPanel(room, c, x, y, z, w, h, n = [0, 0, -1], lit = false) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const M = lit ? new THREE.MeshBasicMaterial({ map: t, fog: false }) : new THREE.MeshLambertMaterial({ map: t });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M); m.position.set(x, y, z); m.lookAt(x + n[0], y + n[1], z + n[2]);
  room.group.add(m); room.own.push({ dispose: () => { t.dispose(); M.dispose(); } }); return m;
}
// una geometria di three (sfera, cono…) nella geometria a colori della stanza, già messa a posto; vary: un po' di variazione
// di colore a ogni triangolo (mosaico, mattoni)
export function addGeo(B, g, hex, vary = 0, R = Math.random) {
  const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position.array, n = q.attributes.normal.array, c = new THREE.Color();
  for (let i = 0; i < p.length; i += 3) {
    if (i % 9 === 0) c.set(vary ? shade(hex, 1 + (R() - 0.5) * vary) : hex);
    B.P.push(p[i], p[i + 1], p[i + 2]); B.N.push(n[i], n[i + 1], n[i + 2]); B.C.push(c.r, c.g, c.b);
  }
  if (q !== g) q.dispose(); g.dispose();
}

// ---- stanza semplice (per i negozi che non hanno ancora la loro): bancone in fondo, qualche tavolino, il commesso
export function buildBasic(def, R) {
  const w = Math.round(span(R, 8, 10) * 2) / 2, d = span(R, 7.5, 9), h = span(R, 3.3, 3.7), hw = w / 2, mir = R() < 0.5 ? -1 : 1;
  const room = new Room({ w, d, h, door: def.w || 1.3 });
  const WALL = pick(R, ['#e9e0cf', '#efe6d6', '#e3d6c0', '#f0ebe2']), BAND = pick(R, ['#7a3b2e', '#2f4f6b', '#5a6b3a', '#6b4a30']);
  room.floor(pick(R, ['tiles', 'terrazzo', 'planks']), '#c9bba3', pick(R, ['#c9bba3', '#8c3b2e', '#e8e2d6']), R);
  room.window(-hw + 0.6, -0.95, 0.5, 2.5); room.window(0.95, hw - 0.6, 0.5, 2.5);
  room.walls(WALL, BAND, 1.0); room.ceiling('#f1eee8'); room.outside(R);
  const cz0 = d - 2.3, cz1 = cz0 + 0.62, cx0 = -hw, cx1 = hw;
  room.B.box(cx0, cx1, 0, 1.0, cz0, cz1, shade(BAND, 0.85), '-y'); room.B.box(cx0, cx1, 1.0, 1.05, cz0 - 0.04, cz1 + 0.02, '#d8d2c4', '-y');
  room.solid(cx0, cz0, cx1, d);
  for (const [k, x] of [-hw + 1.6, hw - 1.6].entries()) { table(room, x * mir, 2.4 + k * 0.4); chair(room, x * mir - 0.62, 2.4 + k * 0.4, Math.PI / 2); chair(room, x * mir + 0.62, 2.4 + k * 0.4, -Math.PI / 2); }
  plant(room, (hw - 0.45) * mir, 0.6);
  for (const x of [-hw / 2, hw / 2]) for (const z of [1.6, cz0 - 0.4]) room.lamp(x, z, 'pendant', [1, 0.84, 0.6], { shade: BAND });
  const cl = new Person({ kind: 'commesso', staff: true, x: 0.8 * mir, z: cz1 + 0.6, a: Math.PI, colors: { shirt: '#f2f0ea', pants: '#24262b', shoe: '#1d1d1f', hair: '#3a2a20' }, extra: apron('#2b2b2e') });
  room.npc.push(cl);
  return room.finish({ counter: { buy: [cl.x, cz0 - 0.55], clerk: [cl.x, cl.z] } });
}
