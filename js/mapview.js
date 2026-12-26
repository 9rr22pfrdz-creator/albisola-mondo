// Rete stradale per chi la cerca (js/sviluppatore.js, i nomi delle vie), farmacie e distributori (data/map/map.json, tools/mappa.py) e una mappa
// di riserva fatta di sole strade: si vede nei primi secondi, finché quella in 3D (js/mappa3d.js) non è pronta, o se i suoi file non arrivano (gt73).
const CELL = 400;
// stile per rango: [riempimento, bordo, larghezza minima in px]
const G = '#e6d6a0', B = '#e4e4eb', O = '#8f97ab', STY = { 10: [G, O, 3.4], 8: [G, O, 2.8], 7: [G, O, 2.4], 6: [B, O, 2.1], 5: [B, O, 1.7], 4: [B, O, 1.5], 3: ['#d8d9e1', O, 1.1], 2: ['#d5cfc0', null, 1] };
const ORDER = [2, 3, 4, 5, 6, 7, 8, 10];

export class MapView {
  constructor(V) {
    this.poi = { farmacia: [], benzina: [] };
    this.R = []; this.grid = new Map(); this.stamp = new Uint32Array(0); this.st = 0;
    fetch(`data/map/map.json?v=${V}`).then((r) => r.json()).then((j) => { this.poi = j.poi || this.poi; }).catch(() => {});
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
  // v = { cx, cz, s (px per m), rot, w, h, route, from, me: [x, z] del giocatore } ; il contesto ha già la trasformazione dello schermo (dpr)
  draw(c, v) {
    const { cx, cz, s, rot = 0, w, h } = v;
    const rad = Math.hypot(w, h) / 2 / s, x0 = cx - rad, x1 = cx + rad, z0 = cz - rad, z1 = cz + rad;
    c.fillStyle = '#c0c4cc'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(rot); c.scale(s, s); c.translate(-cx, -cz);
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
      c.strokeStyle = '#08244f'; c.lineWidth = 9 / s; c.stroke();
      c.strokeStyle = '#1590ff'; c.lineWidth = 5.5 / s; c.stroke();
      // fuori strada: tratteggio da te alla strada e dalla fine della strada al posto
      const dash = (x0, z0, x1, z1) => { if (Math.hypot(x1 - x0, z1 - z0) < 12) return; c.beginPath(); c.moveTo(x0, z0); c.lineTo(x1, z1); c.setLineDash([7 / s, 6 / s]); c.strokeStyle = '#1590ff'; c.lineWidth = 3 / s; c.stroke(); c.setLineDash([]); };
      if (v.me && from < 1) dash(v.me[0], v.me[1], P[0], P[1]);
      if (R.to) dash(P[P.length - 2], P[P.length - 1], R.to.x, R.to.z);
    }
    c.restore();
  }
}
