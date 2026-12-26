// Attività (gt49): la base comune (segno di partenza, proposta da accettare, conto alla rovescia, tempo, checkpoint, esito
// «Riuscita» o «Fallita» con premio, riprova) e le due attività che la usano: le gare a checkpoint e le auto su commissione
// del Ricettatore. Posti e percorsi vengono da data/attivita.json (tools/attivita.mjs).
// Niente parte da sola: arrivati al segno compare la proposta («Partecipa alla gara», «Senti cosa cerca») e si sceglie.
// Il gioco (main.js) passa le sue funzioni in H: così questo modulo non dipende da main.
// (gt71) Proposta, tabellone ed esito servono anche alle sfide (js/sfide.js), che non fermano nessuno: proponi e ritira, tabellone,
// distacco, esito. Una gara a checkpoint ha sempre la precedenza. osserva: chi guarda le gare (il fantasma) senza cambiarle:
// { inizio(r), via(r), passo(dt, S, t), passaggio(i, t), fine({ ok, t, rec }) }, tutte facoltative.
import { metti } from './icone.js?v=gt72';
import { beam } from './segni.js?v=gt72';
const cls = (el, k, on) => { if (el.classList.contains(k) !== !!on) el.classList.toggle(k, !!on); }, txt = (el, t) => { if (el.textContent !== t) el.textContent = t; };   // si scrive solo quello che cambia (gt58)
import * as THREE from 'three';

const NEAR = 11;          // entro quanto dal segno compare la proposta
const SEE = 420;          // da quanto lontano si vede il segno
const CP_R = 15;          // raggio di passaggio di un checkpoint
const COUNT = 3;          // secondi del conto alla rovescia
const KIND = { strada: 'Gara in auto', moto: 'Gara per due ruote', sterrato: 'Gara su sterrato' };
const NEED = { strada: 'un veicolo a motore', moto: 'una moto o uno scooter', sterrato: 'un veicolo a motore (meglio da sterrato)' };
const fmtT = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1).replace('.', ','); };
const euro = (v) => Math.round(v).toLocaleString('it-IT', { useGrouping: 'always' }) + ' €';
const $ = (s) => document.querySelector(s);

// bandiera a scacchi (traguardo e segno delle gare)
let FLAG = null;
function flagTex() {
  if (FLAG) return FLAG; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 40; const c = cv.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(i * 8, j * 8, 8, 8); }
  FLAG = new THREE.CanvasTexture(cv); FLAG.colorSpace = THREE.SRGBColorSpace; return FLAG;
}
function flag() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), new THREE.MeshLambertMaterial({ color: '#d8d8d8' })); pole.position.y = 1.6; g.add(pole);
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8, 6, 1), new THREE.MeshLambertMaterial({ map: flagTex(), side: THREE.DoubleSide })); cl.position.set(0.66, 2.75, 0); g.add(cl);
  g.userData.cloth = cl; return g;
}

export class Activities {
  constructor(scene, world, data, H) {
    this.scene = scene; this.world = world; this.D = data || { races: [], fence: null }; this.H = H;
    const G = H.G; G.act = Object.assign({ best: {}, wins: {}, won: 0, ord: null, nOrd: 0, ordMoney: 0, ordT: 0, raceMoney: 0 }, G.act || {});
    this.A = G.act;
    this.st = '';            // '' niente, 'count' conto alla rovescia, 'run' in gara, 'res' esito sullo schermo
    this.R = null; this.t = 0; this.i = 0; this.offer = null; this.res = null; this.navWas = null; this.outT = 0; this.cd = 0;
    this.ext = null; this.tab = null; this.osserva = null; this.disT = 0;   // (gt71) proposta a tempo e tabellone di una sfida
    this.marks = [];
    for (const r of this.D.races) { const g = beam('#ffd23a'); const f = flag(); f.position.set(1.6, 0, 0); g.add(f); g.visible = false; scene.add(g); this.marks.push({ k: 'gara', o: r, g, x: r.x, z: r.z, y: null }); }
    if (this.D.fence) { const q = this.D.fence, g = beam('#46d778', 2.6); g.visible = false; scene.add(g); this.marks.push({ k: 'ricettatore', o: q, g, x: q.x, z: q.z, y: null }); this.fenceG = g; }
    this.cpA = beam('#ffd23a', CP_R * 0.55, 34, 0.36); this.cpB = beam('#ffd23a', CP_R * 0.4, 20, 0.14); this.cpF = flag(); this.cpF.scale.setScalar(2.2);
    this.cpA.visible = this.cpB.visible = this.cpF.visible = false; scene.add(this.cpA, this.cpB, this.cpF);
    this.ui();
  }
  // ---------- interfaccia: proposta, tabellone in gara, scritta grande, esito
  ui() {
    $('#actGo').addEventListener('click', () => this.accept());
    $('#actQuit').addEventListener('click', () => { this.esci(); });
    $('#actRetry').addEventListener('click', () => this.retry());
    $('#actClose').addEventListener('click', () => this.closeRes());
  }
  esci() { if (this.busy()) this.fail('Ti sei ritirato'); else if (this.tab && this.tab.esci) this.tab.esci(); }   // la crocetta, o croce giù tenuta
  key() {   // tasto G: accetta la proposta, o riprova a esito mostrato
    if (this.st === 'res') { if (!$('#actRetry').classList.contains('hide')) this.retry(); return true; }
    if (this.offer && !this.st) { this.accept(); return true; }
    return false;
  }
  // col controller (gt66): chiude l'esito, o toglie la proposta finché non ci si allontana da quel punto
  rifiuta() {
    if (this.st === 'res') { this.closeRes(); return true; }
    if (this.ext && !this.st) { this.scade(); return true; }
    if (this.offer && !this.st) { this.no = this.offer.m; this.offer = null; cls($('#actBox'), 'hide', true); return true; }
    return false;
  }
  big(t, secs = 1, cls = '') { const el = $('#actBig'); el.textContent = t; el.className = 'show ' + cls; this.bigT = secs; }
  // ---------- (gt71) per le sfide
  // proposta a tempo: { id, t, s, btn, secs, si(), no() }. Si accetta come le altre, o si lascia scadere; un esito rimasto lì si chiude
  proponi(o) { if (this.busy() || this.ext) return false; if (this.st === 'res') this.closeRes(); this.ext = { ...o, left: o.secs }; return true; }
  ritira(id) { if (this.ext && (id === undefined || this.ext.id === id)) { this.ext = null; this.offer = null; cls($('#actBox'), 'hide', true); } }
  scade() { const o = this.ext; this.ritira(); if (o && o.no) o.no(); }
  // tabellone: { t (in grande), s (riga accanto), tardi, esci() }, o null
  tabellone(o) { this.tab = o; }
  distacco(s) { const e = $('#actDis'); if (!Number.isFinite(s)) { e.className = ''; this.disT = 0; return; } e.textContent = (s < 0 ? '−' : '+') + Math.abs(s).toFixed(1).replace('.', ','); e.className = s < 0.05 ? 'meno' : 'piu'; this.disT = 3; }
  // esito di una sfida: { ok, t, s: [righe], riprova(), secs, raggio }: in volo ci si allontana in fretta, quindi resta soprattutto a tempo
  esito(o) { if (this.busy()) return; if (this.st === 'res') this.closeRes(); this.ritira(); this.R = null; this.mostra({ raggio: 1500, secs: 9, ...o }); }
  // ---------- per mappe e minimappa
  poi() {
    const L = [];
    for (const r of this.D.races) L.push({ k: 'gara', x: r.x, z: r.z, n: r.n, t: KIND[r.kind], race: r });
    if (this.D.fence) L.push({ k: 'ricettatore', x: this.D.fence.x, z: this.D.fence.z, n: this.D.fence.n, t: 'Auto su commissione' });
    return L;
  }
  info(q) {
    if (q.k === 'gara') {
      const r = q.race, b = this.A.best[r.id], w = this.A.wins[r.id] || 0;
      return ['A cronometro: passa per tutti i checkpoint (le colonne gialle, il navigatore ti porta al prossimo) prima che scada il tempo.',
        `Ci vuole ${NEED[r.kind]}. Arrivato alla colonna con la bandiera ti fermi e scegli «Partecipa alla gara».`,
        `${(r.len / 1000).toFixed(1).replace('.', ',')} km, ${r.cp.length} checkpoint, tempo massimo ${fmtT(r.time)}.`,
        `Premio: ${euro(r.prize)} la prima volta, poi ${euro(this.again(r))}.`,
        b ? `Il tuo record: ${fmtT(b)} (vinta ${w} ${w === 1 ? 'volta' : 'volte'}).` : 'Non l\'hai ancora vinta.'];
    }
    if (q.k === 'ricettatore') {
      const o = this.A.ord;
      return ['Uno che compra auto senza fare domande. Vai da lui e senti cosa cerca: se accetti l\'ordine, trovi quel modello (in strada o in sosta), lo prendi e glielo porti qui.',
        'Paga secondo il valore del veicolo, meno i danni: portalo intero.', o ? `Ordine in corso: ${o.n} (${o.d}), ${euro(o.pay)}.` : 'Nessun ordine in corso.',
        `Consegne fatte: ${this.A.nOrd}.`];
    }
    return [];
  }
  again(r) { return Math.round(r.prize / 4 / 10) * 10; }
  blips() {   // checkpoint per la minimappa: il prossimo e quello dopo
    if (this.st !== 'run' && this.st !== 'count') return [];
    const cp = this.R.cp, out = [];
    for (let k = this.i; k < Math.min(cp.length, this.i + 2); k++) out.push({ x: cp[k][0], z: cp[k][1], n: k + 1, last: k === cp.length - 1, next: k === this.i });
    return out;
  }
  hold() { return this.st === 'count'; }   // durante il conto alla rovescia il veicolo resta fermo
  busy() { return this.st === 'count' || this.st === 'run'; }
  // ---------- ogni fotogramma
  update(dt, S) {
    // S: { mode, x, z, y, yaw, speed, veh: { idx, n, two, bici, dead }, dead, can }
    if (this.bigT > 0 && (this.bigT -= dt) <= 0) $('#actBig').className = '';
    if (this.cd > 0) this.cd -= dt;
    if (this.disT > 0 && (this.disT -= dt) <= 0) $('#actDis').className = '';
    if (this.ext) { if (S.dead || this.busy()) this.ritira(); else if (S.can && (this.ext.left -= dt) <= 0) this.scade(); }
    // segni: visibili da vicino, appoggiati al suolo quando il riquadro c'è
    for (const m of this.marks) {
      const d = Math.hypot(m.x - S.x, m.z - S.z), vis = d < SEE && !(this.busy() && m.k === 'gara');
      m.g.visible = vis; if (!vis) continue;
      if (m.y === null || (this.tick = (this.tick || 0) + 1) % 30 === 0) { if (this.world.tileAt(m.x, m.z)) m.y = this.world.surfaceAt(m.x, m.z, (m.y ?? 400) + 2); else if (m.y === null) { m.g.visible = false; continue; } }
      m.g.position.set(m.x, m.y, m.z); m.g.userData.c.material.opacity = (0.22 + 0.1 * Math.sin(performance.now() / 300)) * Math.min(1, Math.max(0.25, (d - 4) / 30));   // da dentro la colonna quasi non si vede
      if (m.g.children[2]) m.g.children[2].userData.cloth.rotation.y = Math.sin(performance.now() / 400) * 0.25;
    }
    if (this.st === 'count') this.count(dt, S);
    else if (this.st === 'run') this.run(dt, S);
    else if (this.st === 'res' && ((this.resT += dt) > (this.res.secs || 14) || Math.hypot(S.x - this.resX, S.z - this.resZ) > (this.res.raggio || 70))) this.closeRes();   // l'esito resta finché non te ne vai
    this.order(dt, S);
    this.offers(S);
    this.hud(S);
  }
  // proposta: la gara più vicina (in un veicolo, quasi fermi) o il Ricettatore (a piedi o in un veicolo)
  offers(S) {
    let o = null;
    if (this.ext && !this.st && S.can) o = this.ext;   // quella a tempo passa davanti
    else if (!this.st && !this.tab && S.can && this.cd <= 0) {
      for (const m of this.marks) {
        const d = Math.hypot(m.x - S.x, m.z - S.z); if (m === this.no) { if (d > NEAR + 6) this.no = null; else continue; } if (d > NEAR || (m.y !== null && Math.abs(m.y - S.y) > 4)) continue;
        if (m.k === 'gara') {
          if (S.mode !== 'car') { o = { m, t: m.o.n, s: 'Sali su ' + NEED[m.o.kind] + ' per partecipare', btn: '' }; break; }
          const why = this.vehOk(m.o, S); if (why) { o = { m, t: m.o.n, s: why, btn: '' }; break; }
          if (S.speed > 7) { o = { m, t: m.o.n, s: 'Fermati per partecipare', btn: '' }; break; }
          const b = this.A.best[m.o.id];
          o = { m, t: m.o.n, s: `${(m.o.len / 1000).toFixed(1).replace('.', ',')} km · ${m.o.cp.length} checkpoint · entro ${fmtT(m.o.time)} · premio ${euro(this.A.wins[m.o.id] ? this.again(m.o) : m.o.prize)}` + (b ? ` · record ${fmtT(b)}` : ''), btn: 'Partecipa alla gara' };
        } else {
          const ord = this.A.ord;
          if (ord) {
            if (S.mode === 'car' && S.veh.idx === ord.v && !S.veh.dead) o = S.speed > 2.5 ? { m, t: m.o.n, s: 'Fermati nel cortile per consegnare', btn: '' } : { m, t: m.o.n, s: `«Bella. Fammi vedere com\'è messa…» · ${euro(this.payNow(ord, S))}`, btn: 'Consegna il veicolo' };
            else o = { m, t: m.o.n, s: `«Allora, la ${ord.n}? Ti aspetto qui.»`, btn: 'Annulla l\'ordine', cancel: true };
          } else if (this.A.ordT > 0) o = { m, t: m.o.n, s: '«Per ora niente. Ripassa più tardi.»', btn: '' };
          else { const q = this.pickOrder(); o = { m, t: m.o.n, s: `«Mi serve ${q.art} ${q.n} (${q.d}). Portamela qui e ti do ${euro(q.pay)}.»`, btn: 'Accetta l\'ordine', q }; }
        }
        break;
      }
    }
    this.offer = o && (o.btn || o.s) ? o : null;
    const box = $('#actBox'), T = this.offer && this.offer === this.ext; cls(box, 'tempo', T); if (T) $('#actTic').style.transform = `scaleX(${Math.max(0, this.ext.left / this.ext.secs).toFixed(3)})`;
    if (!this.offer) { cls(box, 'hide', true); return; }
    cls(box, 'hide', false); txt($('#actT'), o.t); txt($('#actS'), o.s);
    const go = $('#actGo'); cls(go, 'hide', !o.btn); txt(go, o.btn + this.H.tasto());
  }
  vehOk(r, S) {
    const v = S.veh; if (v.dead) return 'Il veicolo è distrutto';
    if (v.sea) return 'Gara su strada: ci vuole un veicolo con le ruote';
    if (v.bici) return 'In bicicletta no: ci vuole ' + NEED[r.kind];
    if (r.kind === 'moto' && !v.two) return 'Gara per due ruote: ci vuole una moto o uno scooter';
    return '';
  }
  accept() {
    const o = this.offer; if (!o || !o.btn || this.st) return;
    if (o === this.ext) { this.ritira(); if (o.si) o.si(); return; }
    if (o.m.k === 'gara') this.start(o.m.o);
    else if (o.q) { this.A.ord = o.q; this.H.flash('Ordine accettato: ' + o.q.n); this.H.help.tip('ordine', 'Ordine del Ricettatore: trova il modello che vuole (lo vedi in alto), prendilo e portaglielo nel cortile verde. Lo paga di più se è intero.', 9); this.H.audio.cash(); }
    else if (o.cancel) { this.A.ord = null; this.A.ordT = 60; this.H.flash('Ordine annullato'); }
    else if (o.btn === 'Consegna il veicolo') this.deliver();
    this.cd = 0.6;
  }
  // ---------- gare
  start(r, retry = false) {
    this.R = r; this.st = 'count'; this.t = COUNT + 0.6; this.i = 0; this.res = null; this.waitT = 0; this.outT = 0; this.cpN = 0;
    $('#actRes').classList.add('hide'); $('#actBox').classList.add('hide');
    if (!retry) this.navWas = this.H.navGet();
    this.dillo('inizio', r);
    this.H.placeCar(r.x, r.z, r.a); this.H.navSet(r.cp[0][0], r.cp[0][1], 'Checkpoint 1', true);
    this.H.help.tip('gara', 'Gara: passa dentro le colonne gialle una dopo l\'altra (il navigatore ti porta alla prossima) prima che il tempo finisca. Scendere dal veicolo o distruggerlo la fa fallire; la crocetta accanto al tempo per ritirarti.', 9);
  }
  count(dt, S) {
    const r = this.R;
    if (!this.world.tileAt(r.x, r.z)) { this.waitT += dt; this.H.placeCar(r.x, r.z, r.a); return; }   // la partenza non è ancora caricata (riprova da lontano)
    if (this.t > COUNT) this.H.placeCar(r.x, r.z, r.a);
    const before = Math.ceil(this.t); this.t -= dt; const now = Math.ceil(this.t);
    if (now !== before && now >= 1 && now <= COUNT) { this.big(String(now), 0.9, 'count'); this.H.audio.beep(0.6, 1); }
    if (this.t <= 0) { this.st = 'run'; this.t = 0; this.big('VIA!', 1.1, 'go'); this.H.audio.beep(0.8, 2); this.dillo('via', this.R); }
    if (S.mode !== 'car' || S.veh.dead || S.dead) this.fail(S.dead ? 'Sei finito al pronto soccorso' : 'Sei sceso dal veicolo');
    this.showCp();
  }
  run(dt, S) {
    const r = this.R; this.t += dt; this.dillo('passo', dt, S, this.t);
    if (S.dead) return this.fail('Sei finito al pronto soccorso');
    if (S.veh.dead) return this.fail('Veicolo distrutto');
    // sei secondi per risalire; ribaltati (gt72) sono dodici e si contano da quando l'auto è di nuovo sulle ruote: il tempo della gara intanto corre
    if (S.mode !== 'car') { this.outT = S.capo ? -6 : this.outT + dt; if (this.outT > 6) return this.fail('Sei sceso dal veicolo'); } else this.outT = 0;
    if (this.t > r.time) return this.fail('Tempo scaduto');
    const c = r.cp[this.i];
    if (S.mode === 'car' && Math.hypot(c[0] - S.x, c[1] - S.z) < CP_R) {
      this.i++; this.H.audio.beep(0.5, 1.5); this.dillo('passaggio', this.i - 1, this.t);
      if (this.i >= r.cp.length) return this.win();
      const n = r.cp[this.i]; this.H.navSet(n[0], n[1], this.i === r.cp.length - 1 ? 'Traguardo' : 'Checkpoint ' + (this.i + 1), true);
      this.H.flash(this.i === r.cp.length - 1 ? 'Ultimo tratto: il traguardo!' : `Checkpoint ${this.i} su ${r.cp.length - 1} · ${fmtT(this.t)}`);
    }
    this.showCp();
  }
  showCp() {
    const r = this.R, cp = r.cp, A = cp[this.i], B = cp[this.i + 1], last = this.i === cp.length - 1;
    const put = (g, p) => { const y = this.world.surfaceAt(p[0], p[1], 400); g.position.set(p[0], y, p[1]); g.visible = true; };
    if (A) { put(this.cpA, A); this.cpA.userData.m.color.set(last ? '#ffffff' : '#ffd23a'); this.cpA.userData.rm.color.set(last ? '#ffffff' : '#ffd23a'); this.cpA.userData.c.material.opacity = 0.3 + 0.08 * Math.sin(performance.now() / 180); } else this.cpA.visible = false;
    if (B) put(this.cpB, B); else this.cpB.visible = false;
    const F = cp[cp.length - 1]; if (Math.hypot(F[0] - (A || F)[0], F[1] - (A || F)[1]) < 600) { put(this.cpF, F); } else this.cpF.visible = false;
  }
  win() {
    const r = this.R, t = this.t, best = this.A.best[r.id], rec = !best || t < best, first = !this.A.wins[r.id];
    const pay = first ? r.prize : this.again(r);
    if (rec) this.A.best[r.id] = +t.toFixed(2);
    this.A.wins[r.id] = (this.A.wins[r.id] || 0) + 1; this.A.won++; this.A.raceMoney += pay;
    this.dillo('fine', { ok: true, t, rec });
    this.H.money(pay, 'gara vinta'); this.H.audio.cash();
    this.end({ ok: true, kind: 'gara', t: 'RIUSCITA', s: [`Tempo ${fmtT(t)} su ${fmtT(r.time)}`, rec ? (best ? `Nuovo record! (prima ${fmtT(best)})` : 'Primo record segnato') : `Record: ${fmtT(best)}`, `Premio ${euro(pay)}`] });
  }
  fail(why) { if (!this.R) return; this.dillo('fine', { ok: false, t: this.t, rec: false }); this.end({ ok: false, kind: 'gara', t: 'FALLITA', s: [why, `Checkpoint ${this.i} su ${this.R.cp.length}`] }); }
  dillo(f, a, b, c) { const o = this.osserva; if (o && o[f]) o[f](a, b, c); }
  end(res) {
    this.mostra(res);
    // navigatore: torna la destinazione di prima
    this.H.navClear(); if (this.navWas) this.H.navSet(this.navWas.x, this.navWas.z, this.navWas.n);
  }
  mostra(res) {
    const S = this.H.state(); this.resT = 0; this.resX = S.x; this.resZ = S.z;
    this.st = 'res'; this.res = res; this.cpA.visible = this.cpB.visible = this.cpF.visible = false;
    const el = $('#actRes'); el.classList.remove('hide'); el.classList.toggle('ok', res.ok); el.classList.toggle('piedi', !!res.piedi);   // (gt71 aria) piedi: si può riprovare anche da terra
    $('#actResT').textContent = res.t; $('#actResS').innerHTML = ''; for (const s of res.s) { const d = document.createElement('div'); d.textContent = s; $('#actResS').appendChild(d); }
    $('#actRetry').classList.toggle('hide', !this.canRetry()); $('#actRetry').textContent = 'Riprova' + this.H.tasto();
  }
  canRetry() { if (!this.R) return !!(this.res && this.res.riprova); const S = this.H.state(); return S.mode === 'car' && !S.veh.dead && !S.dead && !this.vehOk(this.R, S); }
  retry() { if (this.st !== 'res' || !this.canRetry()) return; if (!this.R) { const f = this.res.riprova; this.closeRes(); f(); return; } this.start(this.R, true); }
  closeRes() { if (this.st !== 'res') return; this.st = ''; this.R = null; $('#actRes').classList.add('hide'); this.cd = 2; }
  // tabellone in alto: in gara tempo e checkpoint; fuori, l'ordine del Ricettatore
  hud(S) {
    const el = $('#actHud');
    if (this.st === 'run' || this.st === 'count') {
      const r = this.R, left = r.time - this.t; cls(el, 'hide', false); cls(el, 'late', this.st === 'run' && left < 15);
      const at = $('#actTime'); if (at.dataset.ico) delete at.dataset.ico; txt(at, this.st === 'count' ? fmtT(0) : fmtT(this.t)); txt($('#actInfo'), `${r.n} · checkpoint ${Math.min(this.i + 1, r.cp.length)}/${r.cp.length} · resta ${fmtT(this.st === 'count' ? r.time : left)}`);
      cls($('#actQuit'), 'hide', false); return;
    }
    const q = this.tab; if (q) { cls(el, 'hide', false); cls(el, 'late', !!q.tardi); const at = $('#actTime'); if (at.dataset.ico) delete at.dataset.ico; txt(at, q.t); txt($('#actInfo'), q.s || ''); cls($('#actQuit'), 'hide', !q.esci); return; }
    const o = this.A.ord;
    if (o && this.st !== 'res') { cls(el, 'hide', false); cls(el, 'late', false); metti($('#actTime'), 'auto'); txt($('#actInfo'), `Ordine: ${o.n} · portala al Ricettatore · ${euro(o.pay)}`); cls($('#actQuit'), 'hide', true); return; }
    cls(el, 'hide', true);
  }
  // ---------- auto su commissione
  pickOrder() {
    if (this.nextQ) return this.nextQ;
    const L = this.H.orderable(); let tot = 0; for (const v of L) tot += v.w;
    const h = (this.A.nOrd * 7919 + 13) % 1000 / 1000; let acc = 0, pick = L[0];   // sempre lo stesso a parità di consegne fatte
    for (const v of L) { acc += v.w / tot; if (h <= acc) { pick = v; break; } }
    const pay = Math.max(300, Math.round(pick.val * 0.09 / 50) * 50);
    return (this.nextQ = { v: pick.idx, n: pick.n, d: pick.d, pay, art: /^[AEIOU]/i.test(pick.n) ? 'un\'' : 'una' });
  }
  payNow(o, S) { return Math.round(o.pay * (0.35 + 0.65 * Math.max(0, Math.min(1, S.veh.cond))) / 10) * 10; }
  order(dt, S) { if (this.A.ordT > 0) this.A.ordT = Math.max(0, this.A.ordT - dt); }
  deliver() {
    const o = this.A.ord, S = this.H.state(); if (!o || S.mode !== 'car' || S.veh.idx !== o.v) return;
    const pay = this.payNow(o, S);
    this.A.ord = null; this.A.nOrd++; this.A.ordMoney += pay; this.A.ordT = 45; this.nextQ = null;
    this.H.money(pay, 'consegna al Ricettatore'); this.H.audio.cash();
    this.big('CONSEGNATA', 2, 'ok'); this.H.flash(`«Affare fatto.» ${o.n} consegnata: ${euro(pay)}`);
    this.H.takeAway();
  }
}
