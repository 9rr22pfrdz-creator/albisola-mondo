// La colonna dietro a un ostacolo (gt72): un'auto lasciata in strada, un relitto, un guasto. Metodi in più della classe Traffic.
// Il primo che arriva rallenta, si ferma un momento con lo spazio per sterzare e guarda da che parte si passa; da lì in poi l'ostacolo è noto
// (b.str) e chi segue si allarga da lontano senza fermarsi. Se per passare si invade l'altra corsia, i due sensi vanno a turno, a gruppi:
// chi non è di turno si ferma prima della strettoia, mai muso contro muso.
// b.str: hx, hz il verso del primo che l'ha trovato (lato 1; -1 chi viene incontro), turno di chi passa e da quando (tt), su e giu l'ultima volta che
// uno dei due lati ha chiesto di passare (cs e cg: invadendo l'altra corsia), att l'ultima volta che qualcuno era nella strettoia e di che verso (al), lato da che parte dell'ostacolo ci passa (1 a destra di hx, hz, -1 a sinistra), due: ostruisce tutti e due i sensi,
// pas l'ultima volta che qualcuno ce l'ha fatta, bd e bs quanti metri fuori dalla strada è già passato qualcuno, a destra e a sinistra di hx, hz.
const o = {}, TURNO = 9;

export const COLONNA = {
  // di chi è il turno a ogni strettoia: 1 il senso ostruito, -1 quello libero
  turni() {
    const t = this.t; for (const b of this.fissi) {
      const S = b.str; if (!S) continue; const su = t - S.su < 1.2, giu = t - S.giu < 1.2, dentro = t - S.att < 0.3;
      if (S.turno > 0 ? giu && t - S.tt > TURNO || !su && !dentro : su && (t - S.tt > TURNO || !giu)) { S.turno = -S.turno; S.tt = t; }
    }
  },
  // fermo ad aspettare il mio turno davanti a qualcosa che ostruisce tutti e due i sensi: abbastanza indietro perché l'altro gruppo possa rientrare
  riga(c, b) { this.misura(c, b); return b.str.due && this._og > 3 ? Math.max(0, this._og - 12) : 1e9; },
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
  // passando a lat metri di fianco, da 'da' ad 'a', si resta sull'asfalto? Dove la strada vera è più larga della corsia (rotonde, slarghi) si usa tutta
  asfalto(c, lat, da, a) {
    const W = this.world, w = c.W / 2 - 0.1; for (let d = da; d <= a; d += 1.5) { this.ahead(c, Math.max(0, d), o, lat); for (let e = -w; e <= w; e += 2 * w) if (!(W.roadAt(o.x - o.tz * e, o.z + o.tx * e) > 0.5)) return false; }
    return true;
  },
  // strada libera che serve dall'altra parte: quella che fa chi arriva mentre io percorro d metri e rientro
  contro(A, d) { return Math.min(110, Math.max(28, A.vmax * (d + 13) / 6.8)); },
  // cerco il passaggio attorno a b (misure fresche in _og…). 0: non c'è posto, 1: c'è ma ora tocca agli altri, 2: vado
  giro(c, b, A, asse, leftMax, rightMax) {
    const S = b.str, g = this._og, si = this._os, hw = this._ow, hl = this._ol, da = c.L / 2 + Math.max(0.2, g - 0.6), a = c.L / 2 + g + 2 * hl + 1.5; let esito = 0;
    if (S.hx === undefined) { S.hx = o.tx; S.hz = o.tz; } S.hl = hl; const la = o.tx * S.hx + o.tz * S.hz > 0 ? 1 : -1; if (la < 0) S.due = true; const alt = A.ml && leftMax < -3 ? 0.6 : 0;   // con due corsie nello stesso senso si va volentieri a sinistra
    const sx = si - hw - c.W / 2, dx = si + hw + c.W / 2, bs = la > 0 ? S.bs : S.bd, bd = la > 0 ? S.bd : S.bs, fl = bs > 0 ? bs + 0.8 : 0, fr = bd > 0 ? bd + 0.8 : 0, prima = Math.abs(sx) - alt <= Math.abs(dx) ? 0 : 1;
    for (let k = 0; k < 6; k++) {   // appena più larghi dell'ostacolo; se lì c'è un paletto, sulla linea di chi c'è già passato
      const m = k < 2 ? 0.6 : 0.36, dest = (k + prima) % 2; if (k > 3 && !((dest ? bd : bs) > 0)) continue; const lat = k > 3 ? dest ? rightMax + bd : leftMax - bs : dest ? dx + m : sx - m; if ((lat < leftMax - fl || lat > rightMax + fr) && (lat < leftMax - 4 || lat > rightMax + 4 || !this.asfalto(c, lat, da, a))) continue;
      this._fm = 1; const posto = this.free(c, lat, da, a, 0, lat < leftMax || lat > rightMax); this._fm = 0; if (!posto) continue;
      const contro = !A.ow && asse + lat - c.W / 2 < -0.1; if (!contro && S.al !== la && this.t - S.att < 0.4 && S.lato === (lat > 0 ? la : -la)) { esito = 1; continue; }   // di lì stanno già venendo gli altri
      if (contro) { if (la > 0) S.su = S.cs = this.t; else S.giu = S.cg = this.t; if (S.turno !== la || S.al !== la && this.t - S.att < 0.4) { esito = 1; continue; } }
      this._fm = 2; this._fb = b; const via = this.free(c, lat, da, a, contro ? a + this.contro(A, g + 2 * hl) : 0); this._fm = 0; if (!via) { esito = 1; continue; }
      c.ovB = b; c.ovLat = lat; c.ovS = 0; c.ovG = true; c.ovW = contro; c.ovI = false; c.ovA = la; return 2;
    }
    return esito;
  },
  // sto andando attorno a un ostacolo noto: quando cominciare ad allargarsi, a che velocità. Restituisce la velocità massima
  segue(c, A, fr2) {
    const b = c.ovB, S = b.str; if (!S) return 99; S.t = this.t; this.misura(c, b); const g = this._og, q = Math.abs(c.ovLat - c.lat), vp = (c.ovW ? 6 : 8) + 2 * c.ind; if (g < -this._ol - c.L / 2) S.pas = this.t;
    c.ovD = Math.max(0, g - Math.max(this.esse(c, Math.min(q, 3.8)) + 1.5, c.v * 2.2 + 2));
    if (c.ovW) {
      if (g > -1) { if (c.ovA > 0) S.su = S.cs = this.t; else S.giu = S.cg = this.t; }
      if (c.ovI && S.turno !== c.ovA && Math.abs(c.lat) < 0.7) c.ovI = false;   // non mi ero ancora mosso, e intanto è toccato agli altri
      if (!c.ovI && (S.turno !== c.ovA || c.ovD <= 0)) {   // l'ultima occhiata prima di spostarsi
        this._fm = 2; this._fb = b; const via = S.turno === c.ovA && !(S.al !== c.ovA && this.t - S.att < 0.4) && this.free(c, c.ovLat, c.L / 2 + Math.max(0.2, g - 0.6), c.L / 2 + g + 2 * this._ol + 1.5, c.L / 2 + g + 2 * this._ol + this.contro(A, g + 2 * this._ol) * 0.92); this._fm = 0;
        if (!via) { c.ovB = null; c.ovLat = 0; c.ovT = 0.3; return 99; } c.ovI = true;
      }
      if (c.ovI) { S.att = this.t; S.al = c.ovA; S.lato = c.ovLat > 0 ? c.ovA : -c.ovA; c.strR = b; }
    }
    else if (!c.ovI && S.al !== c.ovA && this.t - S.att < 0.4 && S.lato === (c.ovLat > 0 ? c.ovA : -c.ovA)) { c.ovB = null; c.ovLat = 0; c.ovT = 0.3; return 99; } else if (c.ovD <= 0) c.ovI = true;
    // chi ho davanti si sta ancora allargando: dopo di lui, non al suo fianco
    for (const q of this.cars) if (q !== c && q.ovB === b && q.hx * c.hx + q.hz * c.hz > 0.3 && Math.abs(q.lat - c.ovLat) > 0.8) { const al = (q.x - c.x) * c.hx + (q.z - c.z) * c.hz; if (al > 0 && al < 16) c.ovD = Math.max(c.ovD, al - (c.L + q.L) / 2 + 1); }
    return Math.sqrt(vp * vp + fr2 * Math.max(0, c.ovD));
  },
  // passato l'ostacolo sto rientrando: finché non sono nella mia corsia la strettoia è occupata
  torna(c) { const S = c.strR.str; if (!S || c.lat > -0.9 || c.turn) c.strR = null; else { S.att = this.t; S.al = c.ovA; } },
  // chi viene incontro per passare deve invadere la mia corsia: a che distanza dal centro dell'auto mi fermo per lasciar passare quel gruppo (1e9: passo)
  lascia(c) {
    let d = 1e9; c.strB = null; const t = this.t; for (const b of this.fissi) {
      const S = b.str; if (!S || S.hl === undefined || c.ovB === b) continue; const v = c.hx * S.hx + c.hz * S.hz, la = v > 0 ? 1 : -1, dentro = t - S.att < 0.4 && S.al === -la && S.lato === la; if (Math.abs(v) < 0.5 || !dentro && t - (la > 0 ? S.cg : S.cs) > 2) continue;
      const dx = b.x - c.x, dz = b.z - c.z, al = dx * c.hx + dz * c.hz; if (al < 2 || al > 65 || Math.abs(dx * c.hz - dz * c.hx) > 7.5 || Math.abs(b.y - c.y) > 3) continue;
      if (al < 30 + c.v * 2) { S.t = t; if (la > 0) S.su = t; else S.giu = t; } const m = al - S.hl - 15 - c.L / 2; if (dentro ? al < S.hl : m < -1.5 || S.turno === la || m < c.v * c.v / 6) continue;
      if (dentro && m < -1.5) { if (c.v < 0.2 && !(c.back > 0) && !(c.vuoi > 0) && t > (c.strT || 0)) { c.strT = t + 2; c.back = Math.min(5, -m); } } else c.strB = b;   // mi ci sono trovato davanti: mi fermo e faccio posto, muso contro muso non passa nessuno
      d = Math.min(d, Math.max(0, m));
    }
    return d;
  },
};
