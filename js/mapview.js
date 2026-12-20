// Disegno della mappa, per la minimappa (girata col veicolo) e per la mappa grande.
// Sotto: l'immagine ricavata dai riquadri del gioco (tools/mappa.py), a pezzi da 1600 m caricati quando servono, e una
// panoramica di tutta l'area per gli ingrandimenti bassi e mentre i pezzi arrivano. Sopra: le strade della rete
// (data/net.json) disegnate come linee, larghe quanto la carreggiata e mai meno di un minimo, colorate per importanza;
// le gallerie velate; da vicino i nomi delle vie lungo la strada. Poi il percorso del navigatore.
const CELL = 400;
// stile per rango: [riempimento, bordo, larghezza minima in px]
const STY = {
  10: ['#eba64a', '#5c3a0c', 3.4], 8: ['#f2d27a', '#5a4818', 2.8], 7: ['#f1e5b4', '#4a4434', 2.4], 6: ['#f2f0e8', '#3e3e3a', 2.1],
  5: ['#e8e6de', '#3a3a36', 1.7], 4: ['#e8e6de', '#3a3a36', 1.5], 3: ['#c8c5bc', '#34342f', 1.1], 2: ['#a8977a', null, 1.0],
};
const ORDER = [2, 3, 4, 5, 6, 7, 8, 10];

export class MapView {
  constructor(meta, V) {
    this.V = V; this.x0 = meta.x0; this.z0 = meta.z0; this.WW = meta.ntx * meta.tile; this.HH = meta.ntz * meta.tile;
    this.cs = 1600; this.ncx = 8; this.ncz = 6; this.poi = { farmacia: [], benzina: [] };
    this.chunks = new Map(); this.use = 0; this.onload = null;
    this.all = new Image(); this.all.onload = () => this.onload && this.onload(); this.all.src = `data/map/all.jpg?v=${V}`;
    this.R = []; this.grid = new Map(); this.stamp = new Uint32Array(0); this.st = 0;
    fetch(`data/map/map.json?v=${V}`).then((r) => r.json()).then((j) => { this.cs = j.chunk; this.ncx = j.ncx; this.ncz = j.ncz; this.poi = j.poi || this.poi; }).catch(() => {});
  }
  setNet(j) {
    for (const e of j.edges) {
      const [, , ni, rank, hw, , , f, , P] = e, n = P.length / 3; if (n < 2 || (f & 64)) continue;   // niente corsie dei parcheggi
      const X = new Float32Array(n), Z = new Float32Array(n); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, L = 0;
      for (let i = 0; i < n; i++) { X[i] = P[i * 3]; Z[i] = P[i * 3 + 1]; x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); if (i) L += Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); }
      const r = { X, Z, rank: STY[rank] ? rank : rank > 8 ? 10 : 5, hw: hw || 2.5, tun: !!(f & 2), name: j.names[ni] || '', L, x0, z0, x1, z1 };
      const id = this.R.length; this.R.push(r);
      for (let gi = Math.floor(x0 / CELL); gi <= Math.floor(x1 / CELL); gi++) for (let gj = Math.floor(z0 / CELL); gj <= Math.floor(z1 / CELL); gj++) {
        const k = gi * 4096 + gj; let c = this.grid.get(k); if (!c) this.grid.set(k, c = []); c.push(id);
      }
    }
    this.stamp = new Uint32Array(this.R.length);
  }
  roadsIn(x0, z0, x1, z1, minRank, out) {
    out.length = 0; this.st++;
    for (let gi = Math.floor(x0 / CELL); gi <= Math.floor(x1 / CELL); gi++) for (let gj = Math.floor(z0 / CELL); gj <= Math.floor(z1 / CELL); gj++) {
      const c = this.grid.get(gi * 4096 + gj); if (!c) continue;
      for (const id of c) { if (this.stamp[id] === this.st) continue; this.stamp[id] = this.st; const r = this.R[id]; if (r.rank < minRank || r.x1 < x0 || r.x0 > x1 || r.z1 < z0 || r.z0 > z1) continue; out.push(r); }
    }
    return out;
  }
  chunk(ci, cj) {
    const k = ci + ',' + cj; let o = this.chunks.get(k);
    if (!o) {
      o = { im: new Image(), ok: false, t: 0 }; o.im.onload = () => { o.ok = true; this.onload && this.onload(); };
      o.im.src = `data/map/c_${ci}_${cj}.jpg?v=${this.V}`; this.chunks.set(k, o);
      if (this.chunks.size > 18) {   // tengo solo i pezzi usati di recente
        let old = null; for (const [kk, q] of this.chunks) if (q !== o && (!old || q.t < old[1].t)) old = [kk, q];
        if (old) { old[1].im.onload = null; old[1].im.src = ''; this.chunks.delete(old[0]); }
      }
    }
    o.t = ++this.use; return o.ok ? o.im : null;
  }
  // v = { cx, cz, s (px per m), rot, w, h, names, route, from, me: [x, z] del giocatore } ; il contesto ha già la trasformazione dello schermo (dpr)
  draw(c, v) {
    const { cx, cz, s, rot = 0, w, h } = v;
    const rad = Math.hypot(w, h) / 2 / s, x0 = cx - rad, x1 = cx + rad, z0 = cz - rad, z1 = cz + rad;
    c.save(); c.translate(w / 2, h / 2); c.rotate(rot); c.scale(s, s); c.translate(-cx, -cz);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = s > 0.6 ? 'high' : 'medium';
    // panoramica (8 m per pixel) sotto, pezzi (2 m) sopra se l'ingrandimento lo merita
    if (this.all.complete && this.all.naturalWidth) {
      const k = this.all.naturalWidth / this.WW, sx = Math.max(0, (x0 - this.x0) * k), sy = Math.max(0, (z0 - this.z0) * k);
      const sw = Math.min(this.all.naturalWidth - sx, (x1 - x0) * k + 2), sh = Math.min(this.all.naturalHeight - sy, (z1 - z0) * k + 2);
      if (sw > 0 && sh > 0) c.drawImage(this.all, sx, sy, sw, sh, this.x0 + sx / k, this.z0 + sy / k, sw / k, sh / k);
    }
    if (s >= 0.16) {
      const cs = this.cs;
      for (let cj = Math.max(0, Math.floor((z0 - this.z0) / cs)); cj <= Math.min(this.ncz - 1, Math.floor((z1 - this.z0) / cs)); cj++)
        for (let ci = Math.max(0, Math.floor((x0 - this.x0) / cs)); ci <= Math.min(this.ncx - 1, Math.floor((x1 - this.x0) / cs)); ci++) {
          const im = this.chunk(ci, cj); if (im) c.drawImage(im, this.x0 + ci * cs, this.z0 + cj * cs, cs + 0.6 / s, cs + 0.6 / s);
        }
    }
    // strade: prima i bordi poi i riempimenti, dalle minori alle maggiori; una sola linea per stile
    const minRank = s < 0.1 ? 8 : s < 0.2 ? 6 : s < 0.45 ? 5 : s < 0.9 ? 3 : 2;
    const L = this.roadsIn(x0, z0, x1, z1, minRank, this._r || (this._r = []));
    c.lineCap = 'round'; c.lineJoin = 'round';
    const path = (r) => { c.moveTo(r.X[0], r.Z[0]); for (let i = 1; i < r.X.length; i++) c.lineTo(r.X[i], r.Z[i]); };
    const wid = (r) => Math.max(r.hw * 2, STY[r.rank][2] / s);
    for (const pass of [0, 1]) for (const rk of ORDER) {
      const st = STY[rk]; if (rk < minRank || (pass === 0 && !st[1])) continue;
      for (const tun of [false, true]) {
        let any = false, w0 = 0; c.beginPath();
        for (const r of L) { if (r.rank !== rk || r.tun !== tun) continue; any = true; w0 = Math.max(w0, wid(r)); path(r); }
        if (!any) continue;
        c.globalAlpha = tun ? 0.35 : 1;
        if (pass === 0) { c.strokeStyle = st[1]; c.lineWidth = w0 + 1.6 / s; }
        else { c.strokeStyle = st[0]; c.lineWidth = w0; if (rk === 2) c.setLineDash([3 / s, 2.5 / s]); }
        c.stroke(); c.setLineDash([]);
      }
    }
    c.globalAlpha = 1;
    // percorso del navigatore, dal punto in cui sei
    const R = v.route;
    if (R && R.P.length >= 4) {
      const P = R.P, C = R.C, from = v.from || 0; c.beginPath(); let started = false;
      for (let i = 0; i < C.length; i++) {
        if (C[i] < from && i < C.length - 1 && C[i + 1] < from) continue;
        if (!started) { started = true; if (C[i] < from && i < C.length - 1) { const u = (from - C[i]) / ((C[i + 1] - C[i]) || 1); c.moveTo(P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * u, P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * u); continue; } c.moveTo(P[i * 2], P[i * 2 + 1]); continue; }
        c.lineTo(P[i * 2], P[i * 2 + 1]);
      }
      c.strokeStyle = 'rgba(20,8,40,.75)'; c.lineWidth = 9 / s; c.stroke();
      c.strokeStyle = '#c45cff'; c.lineWidth = 5.5 / s; c.stroke();
      // fuori strada: tratteggio da te alla strada e dalla fine della strada al posto
      const dash = (x0, z0, x1, z1) => { if (Math.hypot(x1 - x0, z1 - z0) < 12) return; c.beginPath(); c.moveTo(x0, z0); c.lineTo(x1, z1); c.setLineDash([7 / s, 6 / s]); c.strokeStyle = '#c45cff'; c.lineWidth = 3 / s; c.stroke(); c.setLineDash([]); };
      if (v.me && from < 1) dash(v.me[0], v.me[1], P[0], P[1]);
      if (R.to) dash(P[P.length - 2], P[P.length - 1], R.to.x, R.to.z);
    }
    c.restore();
    if (v.names && s >= 0.75) this.labels(c, v, L);
  }
  // nomi delle vie lungo il loro tratto più lungo sullo schermo, senza sovrapporsi
  labels(c, v, L) {
    const { cx, cz, s, w, h } = v, placed = [], seen = new Map();
    c.font = '600 12px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const sx = (x) => w / 2 + (x - cx) * s, sy = (z) => h / 2 + (z - cz) * s;
    const list = L.filter((r) => r.name && r.rank >= 3 && !r.tun && r.L * s > 60).sort((a, b) => b.rank - a.rank || b.L - a.L);
    for (const r of list) {
      // il tratto quasi dritto più lungo: segmenti di fila che non girano più di 20° rispetto al primo
      let b0 = 0, b1 = 0, bl = 0;
      for (let i = 0; i < r.X.length - 1;) {
        const a0 = Math.atan2(r.Z[i + 1] - r.Z[i], r.X[i + 1] - r.X[i]); let j = i + 1, l = 0;
        for (; j < r.X.length; j++) { const aj = Math.atan2(r.Z[j] - r.Z[j - 1], r.X[j] - r.X[j - 1]); let da = Math.abs(aj - a0); if (da > Math.PI) da = 2 * Math.PI - da; if (da > 0.35) break; l += Math.hypot(r.X[j] - r.X[j - 1], r.Z[j] - r.Z[j - 1]); }
        if (l * s > bl) { bl = l * s; b0 = i; b1 = j - 1; }
        i = Math.max(i + 1, j - 1);
      }
      const tw = c.measureText(r.name).width; if (bl < tw + 16) continue;
      const mx = sx((r.X[b0] + r.X[b1]) / 2), my = sy((r.Z[b0] + r.Z[b1]) / 2);
      if (mx < 20 || my < 20 || mx > w - 20 || my > h - 20) continue;
      const prev = seen.get(r.name); if (prev && prev.some((q) => Math.hypot(q[0] - mx, q[1] - my) < 380)) continue;
      let a = Math.atan2(r.Z[b1] - r.Z[b0], r.X[b1] - r.X[b0]); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
      const ex = Math.abs(Math.cos(a)) * tw / 2 + 8, ey = Math.abs(Math.sin(a)) * tw / 2 + 8;
      if (placed.some((q) => Math.abs(q[0] - mx) < q[2] + ex && Math.abs(q[1] - my) < q[3] + ey)) continue;
      placed.push([mx, my, ex, ey]); if (prev) prev.push([mx, my]); else seen.set(r.name, [[mx, my]]);
      c.save(); c.translate(mx, my); c.rotate(a);
      c.lineWidth = 3.5; c.strokeStyle = 'rgba(10,14,18,.85)'; c.strokeText(r.name, 0, 0.5); c.fillStyle = '#fff'; c.fillText(r.name, 0, 0.5);
      c.restore();
    }
  }
}
