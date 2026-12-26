// La colonna dietro a un ostacolo (gt72): un'auto lasciata in strada, un relitto, un guasto. Metodi in più della classe Traffic.
// Il primo che arriva rallenta, si ferma un momento con lo spazio per sterzare e guarda da che parte si passa; da lì in poi l'ostacolo è noto
// (b.str) e chi segue si allarga da lontano senza fermarsi. Se per passare si invade l'altra corsia, i due sensi vanno a turno, a gruppi:
// chi non è di turno si ferma prima della strettoia, mai muso contro muso.
const o = {}, TURNO = 9;

export const COLONNA = {
  // di chi è il turno a ogni strettoia: 1 il senso ostruito, -1 quello libero
  turni() {
    const t = this.t; for (const b of this.fissi) {
      const S = b.str; if (!S) continue; const su = t - S.su < 1.2, giu = t - S.giu < 1.2, dentro = t - S.att < 0.3;
      if (S.turno > 0 ? giu && t - S.tt > TURNO || !su && !dentro : su && (t - S.tt > TURNO || !giu)) { S.turno = -S.turno; S.tt = t; }
    }
  },
  // com'è messo b rispetto alla mia corsia: _og metri dal muso, _os scarto del suo centro, _ow e _ol mezza larghezza e mezza lunghezza viste da qui. false: non è sulla mia strada
  misura(c, b) {
    const dx = b.x - c.x, dz = b.z - c.z, l = Math.hypot(dx, dz), av = dx * c.hx + dz * c.hz; let d = av < 0 ? av : l, al = 0;
    if (av < 0) { this.ahead(c, 0, o, 0); al = av; } else for (let k = 0; k < 2; k++) { this.ahead(c, Math.max(0, d), o, 0); al = (b.x - o.x) * o.tx + (b.z - o.z) * o.tz; if (k === 0) d += al; }
    const co = Math.abs(b.hx * o.tx + b.hz * o.tz), si = Math.sqrt(Math.max(0, 1 - co * co)); this._ol = (co * b.L + si * b.W) / 2; this._ow = (si * b.L + co * b.W) / 2;
    this._os = (b.z - o.z) * o.tx - (b.x - o.x) * o.tz; this._og = d - this._ol - c.L / 2; return av < 0 || Math.abs(al) < 5;
  },
  // l'ostacolo più vicino sulla mia corsia entro d metri, anche se me lo nasconde chi ho davanti
  davanti(c, d) {
    let w = null, g = d; for (const b of this.fissi) {
      const dx = b.x - c.x, dz = b.z - c.z; if (Math.abs(dx) + Math.abs(dz) > 1.5 * d + 8 || Math.abs(b.y - c.y) > 3 || dx * c.hx + dz * c.hz < 0) continue;
      if (this.misura(c, b) && this._og < g && this._og > -1 && Math.abs(this._os) < this._ow + c.W / 2 + 0.15) { g = this._og; w = b; }
    }
    if (w) this.misura(c, w); return w;
  },
  // cerco il passaggio attorno a b (misure fresche in _og…). 0: non c'è posto, 1: c'è ma ora tocca agli altri, 2: vado
  giro(c, b, A, asse, leftMax, rightMax) {
    const S = b.str, g = this._og, si = this._os, hw = this._ow, hl = this._ol, da = c.L / 2 + Math.max(0.2, g - 0.6), a = c.L / 2 + g + 2 * hl + 1.5; let esito = 0;
    S.hx = o.tx; S.hz = o.tz; S.hl = hl; const alt = A.ml && leftMax < -3 ? 0.6 : 0;   // con due corsie nello stesso senso si va volentieri a sinistra
    const sx = si - hw - c.W / 2, dx = si + hw + c.W / 2, prima = Math.abs(sx) - alt <= Math.abs(dx) ? 0 : 1;
    for (let k = 0; k < 4; k++) {
      const m = k < 2 ? 0.6 : 0.36, dest = (k + prima) % 2, lat = dest ? dx + m : sx - m; if (lat < leftMax || lat > rightMax) continue;
      this._fm = 1; const posto = this.free(c, lat, da, a); this._fm = 0; if (!posto) continue;
      const contro = !A.ow && asse + lat - c.W / 2 < -0.1; if (contro) { S.su = this.t; if (S.turno < 0) { esito = 1; continue; } }
      this._fm = 2; this._fb = b; const via = this.free(c, lat, da, a, contro ? a + Math.min(90, Math.max(28, A.vmax * (g + 2 * hl + 9) / 6.5)) : 0); this._fm = 0; if (!via) { esito = 1; continue; }
      c.ovB = b; c.ovLat = lat; c.ovS = 0; c.ovG = true; c.ovW = contro; c.ovI = false; return 2;
    }
    return esito;
  },
  // sto andando attorno a un ostacolo noto: quando cominciare ad allargarsi, a che velocità. Restituisce la velocità massima
  segue(c, A, fr2) {
    const b = c.ovB, S = b.str; if (!S) return 99; this.misura(c, b); const g = this._og, q = Math.abs(c.ovLat - c.lat), vp = (c.ovW ? 6 : 8) + 2 * c.ind;
    c.ovD = Math.max(0, g - Math.max(this.esse(c, Math.min(q, 3.8)) + 1.5, c.v * 2.2 + 2));
    if (c.ovW) {
      if (g > -1) S.su = this.t;
      if (!c.ovI && (S.turno < 0 || c.ovD <= 0)) {   // l'ultima occhiata prima di spostarsi
        this._fm = 2; this._fb = b; const via = S.turno > 0 && this.free(c, c.ovLat, c.L / 2 + Math.max(0.2, g - 0.6), c.L / 2 + g + 2 * this._ol + 1.5, c.L / 2 + g + 2 * this._ol + Math.min(80, Math.max(22, A.vmax * (g + 2 * this._ol + 6) / 7))); this._fm = 0;
        if (!via) { c.ovB = null; c.ovLat = 0; c.ovT = 0.3; return 99; } c.ovI = true;
      }
      if (c.ovI) S.att = this.t;
    }
    return Math.sqrt(vp * vp + fr2 * Math.max(0, c.ovD));
  },
  // vengo dal senso libero: a che distanza dal centro dell'auto mi fermo per lasciar passare il gruppo che sta girando attorno all'ostacolo (1e9: passo)
  lascia(c) {
    let d = 1e9; c.strB = null; const t = this.t; for (const b of this.fissi) {
      const S = b.str; if (!S || S.hl === undefined || t - S.su > 2 && t - S.att > 0.5 || c.hx * S.hx + c.hz * S.hz > -0.5) continue;
      const dx = b.x - c.x, dz = b.z - c.z, al = dx * c.hx + dz * c.hz; if (al < 2 || al > 65 || Math.abs(dx * c.hz - dz * c.hx) > 7.5 || Math.abs(b.y - c.y) > 3) continue;
      if (al < 30 + c.v * 2) S.giu = t; const m = al - S.hl - 9 - c.L / 2, dentro = t - S.att < 0.4; if (m < -1.5 || !dentro && (S.turno < 0 || m < c.v * c.v / 6)) continue;
      c.strB = b; d = Math.min(d, Math.max(0, m));
    }
    return d;
  },
};
