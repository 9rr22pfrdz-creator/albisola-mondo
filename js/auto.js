// Auto disegnate a parte (gt64): scocche, vetri, interni e ruote costruiti in Blender da tools/auto.py.
// (gt67) All'avvio si scarica solo data/auto.bin: di ogni forma misure, punti di attacco, altezza interna e il modello lontano. Il resto sta in
// data/auto/, un file per volta quando serve (tools/pacchi.py): la vicina, per la sosta e il traffico a pochi metri (chiediVicina), la guidata,
// per chi si guida o si urta (chiediGuidata), e i cerchi dell'officina. Finché un file non arriva fa le sue veci il livello sotto: la vicina
// al posto della guidata, la lontana al posto di tutt'e due. Stesse misure e stessi colori, meno triangoli.
// Le misure (js/vehicles.js, SHAPES) restano una sola fonte: ogni forma del file porta l'impronta dei numeri con cui è stata fatta, e
// se non coincidono con quelli di adesso, o se il file non arriva, quella forma resta al generatore a sezioni di js/vehicles.js.
// Qui si legge il file e si montano le geometrie: tre livelli (guidata; vicina, per la sosta e il traffico; lontana), le ruote, la tabella
// dell'altezza interna e i punti di attacco delle elaborazioni. Il file ha mezza auto: l'altra metà nasce a specchio.
// Le geometrie sono indicizzate e finiscono coi vetri (userData.gStart: primo indice dei vetri); userData.pz dice di ogni triangolo a quale
// pezzo dei danni appartiene (0 scocca, 1 cofano, 2-5 portiere, 6-7 paraurti, 8 portellone; con due battenti 8 il sinistro e 9 il destro), così js/damage.js non deve tagliare niente.
import * as THREE from 'three';
import { segnaRuota } from './ruote.js?v=gt101';
import { scomprimi } from './comprimi.js?v=gt101';

const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
let FILE = null, VISTI = new WeakMap(), VER = ''; const ATTESE = [], CAMBI = { g: [], v: [], c: [] };
// f() ogni volta che le forme cambiano: chi tiene geometrie o tabelle già fatte col generatore le rifà (il file può arrivare a gioco avviato)
export const quandoAuto = (f) => { ATTESE.push(f); };

// f(nome della forma) quando arriva o se ne va una guidata, o quando arriva una vicina: chi tiene la sua geometria la butta e la rifà alla
// prossima richiesta. quandoCerchi: sono arrivate le ruote dell'officina
export const quandoGuidata = (f) => { CAMBI.g.push(f); }, quandoVicina = (f) => { CAMBI.v.push(f); }, quandoCerchi = (f) => { CAMBI.c.push(f); };
const avvisa = (L, ...a) => { for (const f of L) try { f(...a); } catch (e) { console.warn('auto:', e.message); } };

// ---------------------------------------------------------------- i file
// i file sono compressi (gzip): il browser che non sa aprirli resta alle forme del generatore
export { scomprimi };
// un file che non finisce di arrivare si lascia perdere dopo ms: tiene il posto agli altri, e si richiederà
function scarica(f, ms = 45e3) {
  const a = new AbortController(), t = setTimeout(() => a.abort(), ms);
  return fetch(f + VER, { signal: a.signal, cache: 'force-cache' }).then((r) => { if (!r.ok) throw Object.assign(new Error(f + ' ' + r.status), { manca: r.status === 404 }); return r.arrayBuffer(); }).then(scomprimi).finally(() => clearTimeout(t));
}
const PAUSA = (n) => Math.min(30e3, 1500 * 2 ** n);   // fra una richiesta fallita e la prossima
export function caricaAuto(v = '', prova = 0) {
  VER = v; return scarica('data/auto.bin').then(leggiAuto).catch((e) => {
    console.warn('auto disegnate non disponibili, restano quelle del generatore:', e.message); if (prova < 6 && !e.manca && !e.sbagliato) setTimeout(() => caricaAuto(v, prova + 1), PAUSA(prova)); return null; });   // rete che singhiozza: si riprova
}
function apri(buf) {   // descrizione e dati di un file
  const w = new DataView(buf), n = w.getUint32(4, true), no = (s) => { throw Object.assign(new Error(s), { sbagliato: true }); }; if (w.getUint32(0, true) !== 0x4f545541) no('non è un file di auto');   // AUTO
  const H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))); if (H.ver !== 2) no('file di auto versione ' + H.ver); return { H, buf, o: 8 + n };
}
export function leggiAuto(buf) {
  FILE = { ...apri(buf), g: new Map() }; VISTI = new WeakMap(); RICH.clear(); CODA.length = 0; avvisa(ATTESE); return FILE;
}
// ---- i file a richiesta. Una chiave per file: 'g|forma' la guidata, 'v|forma' la vicina, 'c|' i cerchi dell'officina
// RICH: chiave → { F file aperto (null: non ancora), usata: l'ultima volta che qualcuno l'ha voluto, da: a quanti metri sta chi lo vuole, va: in coda
// o in arrivo, prove fallite, dopo: quando riprovare, no: è arrivato ma non va bene }
// Due richieste insieme e non di più, prima chi è più vicino: su un telefono una strada piena di auto diverse non diventa una raffica. Chi in coda
// non è più voluto da nessuno da tre secondi (ci si è passati davanti in corsa) ne esce; chi ce l'ha in mano (da 0) aspetta comunque il suo turno
const RICH = new Map(), CODA = [], INSIEME = 2, STANTIA = 3e3, SCADE = 300e3; let ORA = () => performance.now(), corrono = 0;
const DOVE = { g: '', v: 'vicine/', c: 'cerchi' }, nomeDi = (c) => DOVE[c[0]] + c.slice(2), LIV = { g: 'guidata', v: 'vicina' };
function leggiPezzo(c, buf) {
  const F = apri(buf), k = c.slice(2), m = FILE && FILE.H.forme[k]; if (c[0] !== 'c' && (!m || F.H.forma !== k || F.H.impronta !== m.impronta || !F.H.livelli[LIV[c[0]]])) throw Object.assign(new Error(LIV[c[0]] + ' di un\'altra forma, i file vanno rifatti (tools/auto.py)'), { sbagliato: true });
  const q = RICH.get(c) || {}; RICH.set(c, Object.assign(q, { F, usata: ORA(), prove: 0 })); avvisa(CAMBI[c[0]], k); return F;
}
export const leggiGuidata = (mod, buf) => leggiPezzo('g|' + mod, buf), leggiVicina = (mod, buf) => leggiPezzo('v|' + mod, buf), leggiCerchi = (buf) => leggiPezzo('c|', buf);
// serve il file c a chi sta a `da` metri: lo segna come usato e, se manca, lo chiede. Vero se c'è. Si può chiamare a ogni giro: una richiesta per
// volta, e chi non è arrivato si richiede dopo una pausa sempre più lunga (da 1,5 a 30 secondi), finché qualcuno continua a volerlo
function chiedi(c, da) {
  let q = RICH.get(c); if (!q) RICH.set(c, q = { F: null, prove: 0, dopo: 0 }); const t = ORA(); q.da = t - q.usata < 100 ? Math.min(q.da, da) : da; q.usata = t; if (q.F) return true;
  if (!q.va && !q.no && t >= q.dopo) { q.va = true; CODA.push(c); parti(); } return false;
}
function parti() {
  while (corrono < INSIEME && CODA.length) {
    let i = -1; for (let j = CODA.length - 1; j >= 0; j--) { const q = RICH.get(CODA[j]); if (q.da > 0 && ORA() - q.usata > STANTIA) { q.va = false; CODA.splice(j, 1); if (i > j) i--; } else if (i < 0 || q.da <= RICH.get(CODA[i]).da) i = j; }
    if (i < 0) return; const c = CODA.splice(i, 1)[0], q = RICH.get(c), F = FILE; corrono++;
    scarica('data/auto/' + nomeDi(c) + '.bin').then((b) => { if (FILE === F) leggiPezzo(c, b); })
      .catch((e) => { q.no = !!e.sbagliato; q.dopo = ORA() + PAUSA(q.prove++); if (q.prove < 4) console.warn(`auto, ${nomeDi(c)}: non arrivata, resta il modello più semplice (${e.message})`); })   // un file che non va bene non si richiede
      .finally(() => { q.va = false; corrono--; parti(); });
  }
}
// (gt92) tutte le vicine nella memoria del browser, una per volta e senza fretta (meno di 3 MB): chi poi la vuole la trova già scaricata. Qui non si tiene niente
export async function anticipa() {
  if (!FILE || (navigator.connection && navigator.connection.saveData)) return; let no = 0;
  for (const k in FILE.H.forme) { const q = RICH.get('v|' + k); if (q && q.F) continue; try { const r = await fetch('data/auto/vicine/' + k + '.bin' + VER, { cache: 'force-cache', priority: 'low' }); await r.arrayBuffer(); } catch { if (++no > 3) return; } await new Promise((f) => setTimeout(f, 60)); }
}
// da dove si legge il livello liv di una forma: il file di tutte (le lontane; quello di prova li ha tutti) o il suo, se è arrivato. null: non c'è
function casa(m, liv) {
  if (m.livelli[liv]) return { F: FILE, L: m.livelli[liv], liv }; const q = m.k && RICH.get(liv[0] + '|' + m.k); return q && q.F ? { F: q.F, L: q.F.H.livelli[liv], liv } : null;
}
// il livello migliore che c'è, da quello voluto in giù: la lontana c'è sempre
const LIVELLI = ['guidata', 'vicina', 'lontana'], migliore = (m, liv) => { for (let i = LIVELLI.indexOf(liv); i < 3; i++) { const c = casa(m, LIVELLI[i]); if (c) return c; } return null; };
// la guidata o la vicina delle misure P c'è già? (vero anche per i veicoli non disegnati: niente da aspettare)
export const haGuidata = (P) => { const m = autoDi(P); return !m || !!casa(m, 'guidata'); }, haVicina = (P) => { const m = autoDi(P); return !m || !!casa(m, 'vicina'); };
export const chiediGuidata = (P, da = 0) => { const m = autoDi(P); return !m || !!m.livelli.guidata || chiedi('g|' + m.k, da); }, chiediVicina = (P, da = 0) => { const m = autoDi(P); return !m || !!m.livelli.vicina || chiedi('v|' + m.k, da); };
export const chiediCerchi = () => !FILE || chiedi('c|', 0);
// quanto è provvisorio oggi il modello guidabile di P: 0 è quello intero, 1 la scocca vicina, 2 la lontana
export const provvisorio = (P) => { const m = autoDi(P); return m ? LIVELLI.indexOf(migliore(m, 'guidata').liv) : 0; };
// un modello guidabile fatto quando era `bozza` provvisorio: chiede quello che gli manca, prima la vicina che pesa un quarto, e dice se adesso c'è di meglio
export function daRifare(P, bozza, da = 0) { if (bozza > 1) chiediVicina(P, da); chiediGuidata(P, bozza > 1 ? da + 0.5 : da); return provvisorio(P) < bozza; }
// le guidate che nessuno usa da cinque minuti se ne vanno (con le geometrie e i pezzi dei danni: quandoGuidata). (gt68) E mai più di `tetto` tutte insieme:
// oltre, una per chiamata, quella ferma da più tempo, purché da venti secondi (chi è appena passato può tornare). Ognuna pesa 2-3 MB nella scheda grafica
const FERMA = 20e3; let TETTO = 24;
export const tettoGuidate = (n) => { TETTO = n; };
const buttaGuidata = (c) => { const k = c.slice(2); RICH.delete(c); for (const [n, g] of FILE.g) if (n.endsWith('|g|' + k)) { g.dispose(); FILE.g.delete(n); } avvisa(CAMBI.g, k); };
export function liberaGuidate() {
  const t = ORA(); let n = 0, v = null, tv = t - FERMA;
  for (const [c, q] of RICH) if (c[0] === 'g' && q.F) { if (t - q.usata > SCADE) { buttaGuidata(c); continue; } n++; if (q.usata < tv) { tv = q.usata; v = c; } }
  if (n > TETTO && v) buttaGuidata(v);
}
export const orologioAuto = (f) => { ORA = f; };   // per le prove
export const statoGuidate = () => [...RICH].map(([c, q]) => [nomeDi(c), q.F ? 'c\'è' : q.no ? 'sbagliata' : q.va ? 'in arrivo' : 'aspetta', q.prove || 0]);
// impronta delle misure P sulle chiavi usate da chi ha costruito la forma
export const improntaAuto = (P, chiavi) => chiavi.slice().sort().map((k) => k + (typeof P[k] === 'boolean' ? +P[k] : P[k])).join('|');
// quali misure di P non sono quelle con cui è stata fatta la forma m, scritte per chi deve correggerle; '' se tornano tutte. Contano anche i pezzi
// che il gioco si aspetta e la tabella non ha (due porte, fianchi ciechi, archi, barre, i piani delle porte)
const PEZZI_P = ['p3', 'van', 'panel', 'clad', 'rails', 'aperta', 'bed', 'bz', 'zf', 'zd'], num = (x) => (typeof x === 'boolean' ? +x : x);
export const misureDiverse = (P, m) => [...Object.keys(m.P).filter((k) => num(m.P[k]) !== num(P[k])).map((k) => `${k} vale ${m.P[k]} nella tabella (tools/forme) e ${P[k] ?? 'niente'} in js/vehicles.js`), ...PEZZI_P.filter((k) => P[k] && !(k in m.P)).map((k) => `${k} vale ${P[k]} in js/vehicles.js e manca nella tabella (tools/forme)`)].join('; ');
// la forma disegnata di un veicolo di misure P (P.mod: il suo nome nel file), o null: allora si usa il generatore
export function autoDi(P) {
  if (!FILE || !P || !P.mod) return null; let m = VISTI.get(P); if (m !== undefined) return m;
  m = FILE.H.forme[P.mod] || null; if (m) m.k = P.mod;   // il nome fa da chiave dei pezzi tenuti in memoria: più auto di una scocca hanno le stesse misure, quindi la stessa impronta
  if (m && improntaAuto(P, Object.keys(m.P)) !== m.impronta) { console.warn(`auto ${P.mod}: ${misureDiverse(P, m)}. Resta la forma del generatore`); m = null; }
  VISTI.set(P, m); return m;
}

// ---------------------------------------------------------------- montaggio
const vista = (T, o, n, F = FILE) => new T(F.buf, F.o + o, n);
function blocco(b, scala, F = FILE) {   // le viste sui dati di un pezzo del file F, senza copie
  if (!b || !b.ni) return null;
  return { nv: b.nv, ni: b.ni, g0: b.g0 ?? b.ni, k: scala, pos: vista(Int16Array, b.pos, b.nv * 3, F), nor: vista(Int16Array, b.nor, b.nv * 2, F), pm: vista(Uint8Array, b.pm, b.nv, F), col: vista(Uint8Array, b.col, b.nv * 4, F), pez: vista(Uint8Array, b.pez, b.nv, F), idx: vista(Uint16Array, b.idx, b.ni, F) };
}
const SPECCHIO = [0, 1, 3, 2, 5, 4, 6, 7, 8];
// E: elenco di { b blocco, s specchiato, t [x, y, z] spostamento, kx, kr scale di lato e di raggio (ruote), rim colore del cerchio, asse: è una ruota
// col centro in t (js/ruote.js), fermo:
// niente pezzo }. Prima tutti i triangoli opachi, poi tutti i vetri. vetri: codice del file (10-14, 16) → attributo pm (js/models.js, GLASS_PM)
// due: dietro ci sono due battenti (att.pezzi.baule.battenti), e quello che nel file è il pezzo 8 si divide in mezzo: 8 a sinistra, 9 a destra
// (gt67) a tappe: un modello intero sono 21.000 triangoli, troppi per un fotogramma solo (js/lavori.js). di filato: chi ne ha bisogno subito
export const difilato = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
const monta = (E, vetri) => difilato(montaA(E, vetri));
// gli indici da a a z del blocco e.b, in coda ai vettori di S (S.v vertici e S.i indici già scritti)
function tratto(S, e, visto, a, z, vetri, due) {
  const { b, s, t = ZERO3, kx = 1, kr = 1, rim = null, fermo, asse } = e, { pos, nor, col, pm, bui, idx, pz, ruo } = S, sx = s ? -1 : 1, bi = b.idx, bp = b.pos, bn = b.nor, bc = b.col, bk = b.k; let v = S.v, i = S.i;
  for (let q = a; q < z; q += 3) {
    const pez = b.pez[bi[q]]; pz[i / 3] = fermo ? 0 : due && pez === 8 ? (sx * (bp[bi[q] * 3] + bp[bi[q + 1] * 3] + bp[bi[q + 2] * 3]) < 0 ? 9 : 8) : s ? SPECCHIO[pez] : pez;
    for (let c = 0; c < 3; c++) {
      const j = bi[q + (s ? 2 - c : c)]; let k = visto[j];
      if (k < 0) {
        k = visto[j] = v++; const o = k * 3; if (asse) segnaRuota(ruo, k, k + 1, t[0], t[1], t[2]);
        pos[o] = sx * bp[j * 3] * bk * kx + t[0]; pos[o + 1] = bp[j * 3 + 1] * bk * kr + t[1]; pos[o + 2] = bp[j * 3 + 2] * bk * kr + t[2];
        let x = bn[j * 2] / 32767, y = bn[j * 2 + 1] / 32767; const w = 1 - Math.abs(x) - Math.abs(y); if (w < 0) { const X = x; x = (1 - Math.abs(y)) * (X < 0 ? -1 : 1); y = (1 - Math.abs(X)) * (y < 0 ? -1 : 1); }
        const l = Math.hypot(x, y, w) || 1; nor[o] = sx * x / l; nor[o + 1] = y / l; nor[o + 2] = w / l;
        const m = b.pm[j]; pm[k] = m < 10 ? m : m === 15 ? 1.25 : m === 17 ? 0.25 : m === 23 ? 2.25 : vetri[m] ?? 0;   // 17: linea sottile sulla vernice, 23: lente di un faro (js/models.js); 15: vernice del tetto, che nelle versioni col tetto nero cambia colore lungo la sua fuga
        bui[k] = 1 - bc[j * 4 + 3] / 255;   // buio cotto: a parte dal colore, da cui il materiale riconosce gomma, metallo e nero lucido (js/models.js)
        if (rim && b.pez[j] === 1) { col[o] = rim.r; col[o + 1] = rim.g; col[o + 2] = rim.b; } else for (let c = 0; c < 3; c++) col[o + c] = LIN[bc[j * 4 + c]];
      }
      idx[i++] = k;
    }
  }
  S.v = v; S.i = i;
}
const ZERO3 = [0, 0, 0];
function* montaA(E, vetri, due) {
  let nv = 0, ni = 0; for (const e of E) { nv += e.b.nv * 2; ni += e.b.ni; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), pm = new Float32Array(nv), bui = new Float32Array(nv), idx = new Uint32Array(ni), pz = new Uint8Array(ni / 3), ruo = E.some((e) => e.asse) ? new Int16Array(nv * 4) : null;
  const S = { pos, nor, col, pm, bui, idx, pz, ruo, v: 0, i: 0 }; let g = 0, gv = 0, fatti = 0;
  for (const giro of [0, 1]) {
    if (giro) { g = S.i; gv = S.v; }
    for (const e of E) { const b = e.b, z = giro ? b.ni : b.g0, visto = new Int32Array(b.nv).fill(-1); for (let q = giro ? b.g0 : 0; q < z; q += 6144) { const z1 = Math.min(z, q + 6144); tratto(S, e, visto, q, z1, vetri, due); if ((fatti += z1 - q) >= 6144) { fatti = 0; yield; } } }
  }
  const v = S.v, i = S.i; yield;
  const G = new THREE.BufferGeometry(), A = (a, n) => new THREE.BufferAttribute(a.slice(0, v * n), n);
  G.setAttribute('position', A(pos, 3)); G.setAttribute('normal', A(nor, 3)); G.setAttribute('color', A(col, 3)); G.setAttribute('pm', A(pm, 1)); G.setAttribute('buio', A(bui, 1)); yield;
  G.setIndex(new THREE.BufferAttribute(v < 65536 ? Uint16Array.from(idx) : idx, 1)); G.computeBoundingSphere();
  yield; if (g < i) G.userData.gStart = g; G.userData.gVert = gv; G.userData.pz = pz; if (ruo) G.userData.ruota = ruo.slice(0, v * 4); return G;
}
// i pezzi di un gruppo { meta, intero }: la metà che c'è, il suo specchio, e quello che non è simmetrico
function gruppo(q, scala, F) { if (!q) return []; const m = blocco(q.meta, scala, F), n = blocco(q.intero, scala, F), E = [], extra = {}; if (m) E.push({ b: m, ...extra }, { b: m, s: true, ...extra }); if (n) E.push({ b: n, ...extra }); return E; }
// le geometrie già montate, per nome. (gt66) Nella chiave c'è tutto quello che le cambia: di quale forma sono (m.k, il nome nel file: due
// versioni con le stesse misure hanno la stessa impronta ma non lo stesso alettone), il livello, il lato, le scale, il colore
const una = (k, f) => { let g = FILE.g.get(k); if (!g) FILE.g.set(k, g = f()); return g; };

// ruota di una forma: cerchio di serie o colorato (rim, esadecimale), lato side; centrata nell'origine, asse x
// post: ruota dietro, che può essere più larga di quella davanti (m.att.ruote)
// Il disegno sta col livello di chi la monta: con la vicina o la guidata della sua forma, o fra i cerchi dell'officina (m senza nome: ruota sola, su
// qualunque auto). Se quel livello non c'è ancora, la più bella che c'è; la lontana è nel file di tutte
const scalaR = (m) => FILE.H.ruote[m.ruota].scala || m.scala;
function disegnoR(m, liv) {
  const R = FILE.H.ruote[m.ruota];
  for (let i = LIVELLI.indexOf(liv); i < 3; i++) {
    const l = LIVELLI[i]; if (R.livelli[l]) return { F: FILE, liv: l, b: R.livelli[l], pinza: R.pinza };
    for (const c of [m.k && l[0] + '|' + m.k, l === 'guidata' && 'c|']) { const q = c && RICH.get(c), H = q && q.F && q.F.H, D = H && (c === 'c|' ? H.ruote[m.ruota] : H.ruota && H.ruota.nome === m.ruota && H.ruota); if (D) return { F: q.F, liv: l, b: D.livelli[l], pinza: D.pinza }; }
  } return null;
}
const ruotaE = (m, P, D, side, rim, t, post) => { const R = FILE.H.ruote[m.ruota]; return { b: blocco(D.b, scalaR(m), D.F), s: side < 0, kr: P.wr / R.r, kx: largoRuota(m, post) / R.larg, rim: rim ? new THREE.Color(rim) : null, t, asse: !!t, fermo: true }; };
const largoRuota = (m, post) => { const R = m.att.ruote || {}, q = (post && R.post) || R.ant; return (q && q.larg) || 0.2; };
export const ruotaAuto = (m, P, liv, side, rim, post = false) => { const D = disegnoR(m, liv); return una(['r', m.ruota, scalaR(m), P.wr, largoRuota(m, post), D.liv, side, rim || ''].join('|'), () => monta([ruotaE(m, P, D, side, rim, undefined, post)], [])); };
// la pinza del freno: sterza con la ruota ma non gira; null se il disegno non ce l'ha
export function pinzaAuto(m, P, side, post = false) { const R = FILE.H.ruote[m.ruota], D = disegnoR(m, 'guidata'); return D.pinza && D.pinza.ni ? una(['p', m.ruota, scalaR(m), P.wr, largoRuota(m, post), side].join('|'), () => monta([{ b: blocco(D.pinza, scalaR(m), D.F), s: side < 0, kr: P.wr / R.r, kx: largoRuota(m, post) / R.larg, fermo: true }], [])) : null; }
// scocca di un livello, o di quello sotto finché il suo file non c'è. guidata: da sola (ruote e alettone di serie sono oggetti a parte); vicina e
// lontana: tutto in un pezzo. La lontana non ha le portiere divise: chi la guida intanto le ha tagliate sulle misure, come quelle del generatore (js/damage.js)
export const scoccaAuto = (m, P, liv, vetri) => difilato(scoccaA(m, P, liv, vetri));
export function* scoccaA(m, P, liv, vetri) {
  const c = migliore(m, liv), due = !!(m.att.pezzi.baule || {}).battenti; if (liv === 'guidata') { const g = yield* montaA(gruppo(c.L.corpo, m.scala, c.F), vetri, due); if (c.liv === 'lontana') delete g.userData.pz; return g; }
  const E = [...gruppo(c.L.corpo, m.scala, c.F), ...gruppo(c.L.parti && c.L.parti.ala, m.scala, c.F)], D = disegnoR(m, c.liv);
  for (const [z, a] of [[P.L / 2 - P.fa, 'ant'], [P.ra - P.L / 2, 'post']]) for (const s of [1, -1]) E.push(ruotaE(m, P, D, s, null, [s * assiDi(m, P)[a], P.wr, z], a === 'post'));
  const g = yield* montaA(E, vetri, due); return c.liv === 'lontana' ? lampada(g, m) : g;
}
// (gt68) da lontano un faro chiaro è il suo contorno pieno di un grigio solo: acceso tutto, di notte era un pannello bianco, mentre da vicino si
// accendono lenti e strisce. Qui gli si scrive nel codice (2.4-2.5) quanto è larga dalla mezzeria la sua lampada: js/models.js accende lì attorno e
// lascia al resto la luce di una parabola. Di giorno non cambia niente
const FARO_INTERO = [150, 153, 158].map((v) => LIN[v]);   // tools/auto_fari.py
function lampada(g, m) {
  const x = m.att.luci && m.att.luci.fari[0][0], c = g.attributes.color.array, pm = g.attributes.pm.array; if (x) for (let i = 0; i < pm.length; i++) if (pm[i] === 2 && FARO_INTERO.every((v, k) => c[i * 3 + k] === v)) pm[i] = 2.4 + Math.min(0.99, x) / 10; return g;
}
// l'alettone di serie della guidata: a sé, perché l'officina lo toglie quando ne monta un altro; null se non c'è
export function alaDiSerie(m) { const c = migliore(m, 'guidata'), E = gruppo(c.L.parti && c.L.parti.ala, m.scala, c.F); return E.length ? una('ala|' + c.liv[0] + '|' + m.k, () => monta(E, [])) : null; }
// i vetri dei fari della guidata, uno per lato: lastre a parte, col materiale loro e un codice che non è di finestrino. [] se la forma non li ha.
// (gt69) Sui mezzi coi fari dentro il paraurti il vetro è del paraurti (userData.pz) e cade con lui, se no restava sospeso: una lastra per lato e per pezzo
export function lentiAuto(m) {
  const c = casa(m, 'guidata'), E = c ? gruppo(c.L.parti && c.L.parti.lenti, m.scala, c.F) : [];
  return E.flatMap((e, i) => { const g = una('lente' + i + '|g|' + m.k, () => monta([e], { 10: 7.2 })), P = g.userData.pezzi || (g.userData.pezzi = [...new Set(g.userData.pz)]); return P.length < 2 ? [g] : P.map((id) => una('lente' + i + '_' + id + '|g|' + m.k, () => soloPezzo(g, id))); });
}
function soloPezzo(g, id) { const pz = g.userData.pz, ix = g.index.array, I = [], q = g.clone(); for (let t = 0; t < pz.length; t++) if (pz[t] === id) I.push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]); q.setIndex(I); q.userData = { pz: new Uint8Array(I.length / 3).fill(id) }; return q; }
// mezza carreggiata davanti e dietro. Con una ruota sola davanti (sola, js/vehicles.js) sono due mezze ruote affiancate sulla mezzeria
export function assiDi(m, P) { const R = m && m.att.ruote, x = P.W - 0.13; return { ant: (R && R.ant && R.ant.x) || (P.sola ? 0.022 : x), post: (R && R.post && R.post.x) || x }; }

// ---------------------------------------------------------------- altezza interna
// il soffitto (faccia interna di lamiera o vetro, m da terra) sopra il punto (x, z). chiusa: portiera chiusa, contano anche i vetri di
// lato; se no, oltre il bordo del tetto non c'è più. null: niente sopra la testa
export function cieloAuto(m, x, z) {
  const A = m.altezza, h = A.H || (A.H = vista(Uint16Array, A.h, A.nx * A.nz)), a = clamp((z - A.z0) / A.dz, 0, A.nz - 1.001), b = (Math.abs(x) - A.x0) / A.dx; if (b > A.nx - 1 || z < A.z0 - 0.02 || z > A.z0 + A.dz * (A.nz - 1) + 0.02) return null;
  const i = a | 0, j = Math.min(A.nx - 2, b | 0), u = a - i, w = b - j; let s = 0, k = 0;
  for (const [q, p] of [[i * A.nx + j, (1 - u) * (1 - w)], [i * A.nx + j + 1, (1 - u) * w], [(i + 1) * A.nx + j, u * (1 - w)], [(i + 1) * A.nx + j + 1, u * w]]) if (h[q]) { s += h[q] * p; k += p; }   // sul bordo contano solo i punti sotto la lamiera
  return k > 0.02 ? s / k / 1000 : null;
}
// il bordo di quel soffitto a quella z, [mezza larghezza, quota]: dal file per il tetto; davanti, su parabrezza e cofano, fin dove la
// lamiera o il vetro restano a meno di 12 cm dal mezzo
export function bordoAuto(m, z) {
  const A = m.altezza; let E = A.E;
  if (!E) {
    const H = A.H || (A.H = vista(Uint16Array, A.h, A.nx * A.nz)), B = vista(Uint16Array, A.b, A.nz * 2); E = A.E = new Float32Array(A.nz * 2);
    for (let i = 0; i < A.nz; i++) { if (B[i * 2]) { E[i * 2] = B[i * 2] / 1000; E[i * 2 + 1] = B[i * 2 + 1] / 1000; continue; } let j = 0; const o = i * A.nx; while (j + 1 < A.nx && H[o + j + 1] > H[o] - 120) j++; E[i * 2] = A.x0 + j * A.dx; E[i * 2 + 1] = H[o + j] / 1000; }
  }
  const a = clamp((z - A.z0) / A.dz, 0, A.nz - 1.001), i = a | 0, u = a - i; return [E[i * 2] + (E[i * 2 + 2] - E[i * 2]) * u, E[i * 2 + 1] + (E[i * 2 + 3] - E[i * 2 + 1]) * u];
}

// ---------------------------------------------------------------- punti di attacco
// dove si attaccano ruote, scarico, alettone di un veicolo: quelli scritti nel file per le forme disegnate, gli altri dalle misure P
const ATT = new WeakMap();
export function attDi(v) {
  const P = v.P, m = autoDi(P), c = ATT.get(P); if (c && c.m === m) return c.A;
  const A = { ruote: { x: assiDi(m, P), gioco: 0.09, giu: 0.09, su: 0.07 }, terra: P.y0 || 0.15, sca: [{ p: [P.W * 0.58, (P.y0 || 0.2) + 0.07, -P.L / 2 - 0.03], r: 0.052 }], ala: null };
  if (m) {
    const q = m.att, r = q.ruote || {}; Object.assign(A, q); const gioco = Math.max(0.02, ((r.ant && r.ant.arco) || P.wr + 0.05) - P.wr);
    A.ruote = { ...r, x: assiDi(m, P), gioco, giu: r.giu ?? 0.09, su: Math.min(r.su ?? 0.07, gioco) };
  }
  ATT.set(P, { m, A }); return A;
}
// di quanto scende o sale la scocca con l'altezza regolata (posizione -2 .. 1): giù finché la gomma non tocca l'arco e la pancia la strada
const ALTEZZE = { '-2': -0.07, '-1': -0.04, 0: 0, 1: 0.07 };
export function assettoDi(v, pos) { const A = attDi(v), y = ALTEZZE[pos] || 0, giu = autoDi(v.P) ? Math.min(0.07, A.ruote.gioco - 0.02, A.terra - 0.06) : 0.07; return y < 0 ? y * giu / 0.07 : y; }
// corsa delle ruote nel loro vano [giù, su], con la scocca spostata di dy
export function corsaDi(v, dy = 0) { if (!autoDi(v.P)) return [-0.09, 0.07]; const R = attDi(v).ruote; return [-R.giu, clamp(R.gioco - 0.01 + dy, 0, R.su)]; }
