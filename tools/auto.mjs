// Controllo delle auto disegnate a parte (gt64): i file di tools/auto.py contro js/vehicles.js, senza browser.
//   node tools/auto.mjs                          tutte le forme di data/auto.bin (vicine, guidate e cerchi da data/auto/)
//   node tools/auto.mjs prova.bin                un file di prova (tools/auto.py prova.bin --solo ...)
//   node tools/auto.mjs prova.bin citycar        una forma sola (o più: citycar,citycar_s)
// Impronte delle misure, triangoli sotto i tetti, vetri in coda e nelle lastre giuste, pezzi dei danni dentro i loro piani, punti di attacco
// sulla lamiera, ruote dentro gli archi (sterzate, rasoterra, a fine corsa), da lontano la sua forma se si distingue, tabella dell'altezza, danni salvati e ripresi. Una forma che
// nessun veicolo usa ancora si prova lo stesso, su un veicolo finto con le sue misure. (gt67) Coi file del gioco conta anche quanto pesano e quando si
// chiedono: all'avvio uno solo, che non supera quello della gt66 nemmeno col catalogo intero; gli altri due per volta, prima chi è vicino, e se mancano,
// arrivano tardi o sono sbagliati il gioco ha sempre un modello. In fondo l'elenco dei difetti, forma per forma; esce con 1 se ce n'è almeno uno.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { THREE, VEHICLES, VEH, root } from './mondo_nodo.mjs';
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1], js = (f) => import(pathToFileURL(path.join(root, 'js', f)).href + VER);
const A = await js('auto.js'), V = await js('vehicles.js'), D = await js('damage.js'), C = await js('cabin.js'), T = await js('tunelook.js'), { DISEGNI } = await js('tuning.js'), O = await js('occupants.js');
let prove = 0, qui = 'in generale'; const DIF = new Map(), no = (s) => { if (!DIF.has(qui)) DIF.set(qui, []); DIF.get(qui).push(s); }, si = (ok, s) => { prove++; if (!ok) no(s); return ok; };
const TETTI = { guidata: 21000, vicina: 5000, lontana: 540 }, PIENE = { utilitaria: 6300, utilitaria_s: 6300 }   // ruote comprese. La vicina si vede fino a 35-41 m (js/world.js), anche cinquanta insieme: meglio 4500; le due della gt64 sono più fitte. La guidata conta anche vano motore, bagagliaio e pannelli delle porte
const f3 = (v) => (+v).toFixed(3);
// chiavi storiche: un salvataggio tiene la chiave e l'indice entra nei colori, quindi l'ordine non cambia mai
const STORICHE = 'maestrale pulce biglia scatolina ranocchia libeccio libeccio_c ponente corallo doge falesia lampo squalo cinghiale nido colle beigua camoscio ponente_f corallo_g mulattiera mulattiera_l formica mulo mulo_c zanzara cicala gabbiano falco saetta stambecco bici bici_corsa mtb taxi volante pattuglia ambulanza autopompa autocarro gozzo delfino ricciola cernia murena albatro corriera rondine saetta_a gabbiano_a falco_a libellula calabrone';
{ const p = STORICHE.split(' ').findIndex((k, i) => VEHICLES[i].k !== k); si(p < 0, `catalogo: al posto ${p} c'era ${STORICHE.split(' ')[p]}, le auto nuove vanno in coda`); }
const f = process.argv[2] || path.join(root, 'data/auto.bin'), solo = (process.argv[3] || '').split(',').filter(Boolean), DIR = f.replace(/\.bin$/, '');
const leggi = (f) => { const b = fs.readFileSync(f); return A.scomprimi(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const buf = await leggi(f), nomi = Object.keys(JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, new DataView(buf).getUint32(4, true)))).forme), fuori = solo.filter((k) => !nomi.includes(k));
if (fuori.length) { console.log(`nel file non c'è ${fuori.join(', ')}: ci sono ${nomi.join(' ')}`); process.exit(1); }
// senza file c'è il generatore; quando arriva, le geometrie già fatte si rifanno
const tutte = (v) => [V.vehHi(v.i)[0].geo, V.vehLo(v.i)[0].geo, V.driveGeo(v.i)], FA = solo.length ? solo : nomi, PR = VEHICLES.filter((v) => FA.includes(v.P.mod)), senza = PR.map(tutte);
for (const [i, g] of senza.entries()) si(g.every((q) => !q.index && q.attributes.position.count > 900), `${PR[i].k}: senza auto.bin il generatore non fa la forma`);
const KB = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB', aspetta = (ms) => new Promise((ok) => setTimeout(ok, ms)), inCorso = () => A.statoGuidate().filter((q) => q[1] === 'in arrivo').length, scende = async (n) => { for (let i = 0; i < 2000 && inCorso() > n; i++) await aspetta(5); }, crudo = (f) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const locale = (u) => { const p = u.split('?')[0]; return p === 'data/auto.bin' ? f : path.join(DIR, p.slice(10)); };   // l'indirizzo che chiede il gioco → il file
if (fs.existsSync(path.join(DIR, 'vicine'))) await pesi();
const F = A.leggiAuto(buf), H = F.H;
console.log(`${path.basename(f)}: ${KB(f)}, forme ${nomi.join(' ')}, ruote ${Object.keys(H.ruote).join(' ')}`);
{ const w = console.warn; console.warn = () => { }; si(PR.every((v) => A.autoDi({ ...v.P, hr: v.P.hr + 0.01 }) === null), 'misure cambiate e la forma del file si usa lo stesso'); console.warn = w; }
PR.forEach((v, i) => { if (A.autoDi(v.P)) si(tutte(v).every((g, k) => g !== senza[i][k]), `${v.k}: arrivato il file, resta la forma del generatore`); });
// chi prova ogni forma: i veicoli che la usano; se nessuno la usa, o le misure sono cambiate, un veicolo finto con le misure scritte nel file
const usa = (v, k) => !v.hero && !v.two && !v.boat && !v.plane && v.P.mod === k, num = (x) => (typeof x === 'boolean' ? +x : x), giusto = (v, k) => Object.entries(H.forme[k].P).every(([q, x]) => num(x) === num(v.P[q]));
function finto(k) {
  const b = VEHICLES[VEH.maretta], Pf = H.forme[k].P, P = { ...b.P, ...Pf, mod: k }; for (const q of ['p3', 'panel', 'clad', 'rails', 'aperta', 'spoiler', 'bz', 'zf', 'zd']) if (!(q in Pf)) delete P[q];
  const v = { ...b, k: 'prova di ' + k, P, mod: null, s: 'prova di ' + k, casa: 'prova', o: null, i: VEHICLES.length, L: P.L, W: P.W * 2, H: P.hr + 0.04 }; delete v.layout; delete v.spec; VEHICLES.push(v); return v;
}
// (gt67) i file del gioco: ci sono tutti e solo quelli, pesano il giusto, e si chiedono quando servono
async function pesi() {
  const AVVIO = 1108836, MEZZI = 104, LIMITE = { vicine: 45e3, guidate: 190e3, cerchi: 190e3 };   // AVVIO: quanto pesava data/auto.bin nella gt66 con 22 forme; MEZZI: il catalogo intero
  const V2 = path.join(DIR, 'vicine'), di = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []).filter((n) => n.endsWith('.bin')).map((n) => n.slice(0, -4)).sort(), sz = (f) => (fs.existsSync(f) ? fs.statSync(f).size : 0), G = di(DIR), N = di(V2);
  for (const k of nomi) { si(N.includes(k), `manca data/auto/vicine/${k}.bin`); si(G.includes(k), `manca data/auto/${k}.bin`); } si(G.includes('cerchi'), 'manca data/auto/cerchi.bin');
  for (const k of [...N, ...G]) if (k !== 'cerchi') si(nomi.includes(k), `data/auto: ${k} non è una forma di data/auto.bin`);
  const a = sz(f), tutte = a / nomi.length * MEZZI, pv = nomi.map((k) => sz(path.join(V2, k + '.bin'))), pg = nomi.map((k) => sz(path.join(DIR, k + '.bin'))), k = (x) => (x / 1024).toFixed(0);
  si(tutte <= AVVIO, `avvio: data/auto.bin ha ${k(a)} KB con ${nomi.length} forme, con ${MEZZI} ne avrebbe ${k(tutte)}, più della gt66 (${k(AVVIO)})`);
  nomi.forEach((n, i) => { si(pv[i] <= LIMITE.vicine, `${n}: vicina di ${k(pv[i])} KB, tetto ${k(LIMITE.vicine)}`); si(pg[i] <= LIMITE.guidate, `${n}: guidata di ${k(pg[i])} KB, tetto ${k(LIMITE.guidate)}`); });
  const c = path.join(DIR, 'cerchi.bin'); si(sz(c) <= LIMITE.cerchi, `cerchi.bin: ${k(sz(c))} KB, tetto ${k(LIMITE.cerchi)}`);
  console.log(`peso: all'avvio ${k(a)} KB (con ${MEZZI} mezzi circa ${k(tutte)}, nella gt66 ${k(AVVIO)}); a richiesta vicine da ${k(Math.min(...pv))} a ${k(Math.max(...pv))} KB, guidate da ${k(Math.min(...pg))} a ${k(Math.max(...pg))}, cerchi ${k(sz(c))}; in tutto ${k(a + sz(c) + [...pv, ...pg].reduce((x, y) => x + y, 0))} KB`);
  // le richieste, con una rete finta che risponde quando si vuole
  const fe = globalThis.fetch, w = console.warn, chieste = [], corre = []; let t = 1e6; console.warn = () => { }; A.orologioAuto(() => t);
  globalThis.fetch = (u) => new Promise((ok) => { chieste.push(u); corre.push(() => ok({ ok: true, arrayBuffer: async () => crudo(locale(u)) })); }); const arriva = async () => { const n = inCorso() - 1; corre.shift()(); await scende(n); };   // scende: finché le richieste in corso non sono n (a macchina carica un file ci mette quello che ci mette)
  try {
    const q = A.caricaAuto('?v=prova'); si(chieste.join() === 'data/auto.bin?v=prova', 'all\'avvio si chiede ' + chieste.join(' ')); corre.shift()(); si(await q, 'data/auto.bin non si carica'); const L = [...new Map(VEHICLES.filter((v) => A.autoDi(v.P)).map((v) => [v.P.mod, v])).values()];
    for (const h of V.warmTasks()) h(); si(chieste.length === 1, `preparando i modelli all'avvio si chiedono altri ${chieste.length - 1} file`); for (const v of L) si(V.vehHi(v.i) === V.vehLo(v.i) && !A.haVicina(v.P), `${v.k}: senza la sua vicina non prende la lontana`);
    const T2 = L.slice(0, 10), n0 = chieste.length; T2.forEach((v, i) => A.chiediVicina(v.P, 60 - i * 5)); si(chieste.length === n0 + 2, `dieci forme nuove in strada: ${chieste.length - n0} richieste insieme`);
    A.chiediVicina(T2[3].P, 2); await arriva(); si(chieste.length === n0 + 3 && chieste.at(-1) === `data/auto/vicine/${T2[3].P.mod}.bin?v=prova`, 'non si chiede prima la più vicina, ma ' + chieste.at(-1)); si(A.haVicina(T2[0].P) && V.vehHi(T2[0].i) !== V.vehLo(T2[0].i), 'arrivata la vicina, il gioco resta alla lontana');
    t += 4e3; await arriva(); await arriva(); si(chieste.length === n0 + 3, `chi non serve più a nessuno resta in coda (${chieste.length - n0 - 3} richieste di troppo)`); A.chiediVicina(T2[9].P, 9); si(chieste.length === n0 + 4, 'uscita dalla coda, non si richiede più'); await arriva();
    A.chiediCerchi(); si(chieste.at(-1) === 'data/auto/cerchi.bin?v=prova', 'cerchi dell\'officina non chiesti'); const m = { ruota: DISEGNI[1][1], scala: 0.0001, att: {} }, g = A.ruotaAuto(m, { wr: 0.3 }, 'guidata', 1); si(g && g.index.count > 60, 'senza i cerchi dell\'officina non c\'è nemmeno la ruota lontana'); await arriva();
    for (const [n, r] of DISEGNI) if (r) { const g2 = A.ruotaAuto({ ...m, ruota: r }, { wr: 0.3 }, 'guidata', 1); si(g2.index.count > 1500, `cerchi «${n}»: ${r} non è in data/auto/cerchi.bin (OFFICINA in tools/pacchi.py)`); }
  } catch (e) { no('richieste: ' + (e.stack || e).toString().split('\n').slice(0, 2).join(' ')); }
  while (corre.length) await arriva(); globalThis.fetch = fe; console.warn = w; A.orologioAuto(() => performance.now());
}
// quello che serve quando la vicina e la guidata non ci sono ancora, non arrivano, arrivano sbagliate o non servono più (gt65, gt67)
async function attesa(k, v) {
  const P = v.P, w = console.warn, fe = globalThis.fetch; let t = 1e6, come = 'giu'; const chieste = []; console.warn = () => { }; A.orologioAuto(() => t); const n = (che) => chieste.filter((u) => u.includes('/vicine/') === (che === 'v')).length, chiedi = async () => { A.chiediVicina(P); A.chiediGuidata(P); await scende(0); };
  globalThis.fetch = async (u) => { chieste.push(u); if (come === 'giu') throw new Error('rete'); if (come === '404' || (come === 'vicina' && !u.includes('/vicine/'))) return { ok: false, status: 404 }; return { ok: true, arrayBuffer: async () => crudo(locale(u)) }; };
  const modello = (dice) => { const M = V.driveModel(v.i, 0x883311), X = new D.Dmg(M); si(M.bozza === dice && M.dis, `modello provvisorio ${M.bozza} invece di ${dice}`); si(M.wheels.length === 4 && M.group.children.length > 4, `provvisorio ${dice}: mancano le ruote`); X.prep(); return X; }, pezzi = (s) => s.p.map(String).sort().join(' ');
  try {
    const X = modello(2), Lay = D.layoutOf(v.i); si(X.parts.filter((p) => p.kind === 'door').length === Lay.doors.length * 2, `con la lontana le portiere sono ${X.parts.filter((p) => p.kind === 'door').length} invece di ${Lay.doors.length * 2}`); X.hit(0, P.L / 2, 0, -1, 700); const s = JSON.parse(JSON.stringify(X.state()));
    await scende(0); si(n('v') === 1 && n('g') === 1, `vicina chiesta ${n('v')} volte e guidata ${n('g')} invece di una`); await chiedi(); await chiedi(); si(chieste.length === 2, 'richiesta fallita e ripetuta subito, senza pausa');
    t += 1600; come = '404'; await chiedi(); si(n('g') === 2 && n('v') === 2, 'richiesta fallita e mai ripetuta'); t += 1600; await chiedi(); si(chieste.length === 4, 'la pausa fra le richieste fallite non si allunga');
    t += 3e4; come = 'vicina'; const lon = V.vehHi(v.i), g2 = V.driveGeo(v.i); await chiedi(); si(A.haVicina(P) && !A.haGuidata(P), 'la vicina non arriva'); si(V.vehHi(v.i) !== lon && V.driveGeo(v.i) !== g2, 'arrivata la vicina, resta la lontana'); si(A.daRifare(P, 2) && !A.daRifare(P, 1), 'daRifare non vede la vicina arrivata');
    const Z = modello(1); Z.restore(s); si(pezzi(Z.state()) === pezzi(s), 'i danni presi con la lontana non passano alla vicina');
    t += 3e4; come = 'ok'; const prima = V.driveGeo(v.i); await chiedi(); si(A.chiediGuidata(P), 'la guidata non arriva'); si(V.driveGeo(v.i) !== prima, 'arrivata la guidata, resta la scocca vicina'); si(A.daRifare(P, 1), 'daRifare non vede la guidata arrivata');
    const Y = modello(0); Y.restore(s); si(pezzi(Y.state()) === pezzi(s), 'i danni presi con una forma provvisoria non passano alla guidata');
    t += 29e4; A.liberaGuidate(); si(A.haGuidata(P), 'guidata buttata prima di cinque minuti'); t += 2e4; A.liberaGuidate(); si(!A.haGuidata(P), 'guidata non usata da cinque minuti ancora in memoria'); si(V.driveModel(v.i, 0x883311).bozza === 1, 'buttata la guidata, la sua geometria resta');
    A.leggiGuidata(k, await A.scomprimi(crudo(path.join(DIR, k + '.bin')))); A.tettoGuidate(0); t += 1.5e4; A.liberaGuidate(); si(A.haGuidata(P), 'oltre il tetto se ne va anche una guidata usata da poco'); t += 1.5e4; A.liberaGuidate(); si(!A.haGuidata(P), 'oltre il tetto la guidata più ferma resta in memoria'); A.tettoGuidate(24);
    for (const [che, f2] of [['vicina', A.leggiVicina], ['guidata', A.leggiGuidata]]) { let e = 0; try { f2(k, await A.scomprimi(crudo(path.join(DIR, che === 'vicina' ? k + '.bin' : 'vicine/' + k + '.bin')))); } catch (x) { e = x.sbagliato; } si(e, `il file di un altro livello passa per ${che}`); }
  } catch (e) { no('modelli a richiesta: ' + (e.stack || e).toString().split('\n').slice(0, 2).join(' ')); }
  await scende(0); console.warn = w; globalThis.fetch = fe; A.orologioAuto(() => performance.now());
}
const area = (g) => { const p = g.attributes.position.array, I = g.index ? g.index.array : null, n = I ? I.length : p.length / 3, v = (k) => (I ? I[k] : k) * 3; let s = 0; for (let k = 0; k < n; k += 3) { const a = v(k), b = v(k + 1), c = v(k + 2), x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], X = p[c] - p[a], Y = p[c + 1] - p[a + 1], Z = p[c + 2] - p[a + 2]; s += Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X) / 2; } return s; };
const tri = (g) => (g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0), vetro = (pm) => pm > 5.5 && pm < 7;
// triangoli [ax..cz, pm, pezzo] di una geometria indicizzata
function* faccie(g) { const p = g.attributes.position.array, I = g.index.array, m = g.attributes.pm.array, z = g.userData.pz; for (let i = 0; i < I.length; i += 3) yield { i, P: [0, 1, 2].map((k) => [p[I[i + k] * 3], p[I[i + k] * 3 + 1], p[I[i + k] * 3 + 2]]), pm: [0, 1, 2].map((k) => m[I[i + k]]), pz: z[i / 3] }; }
const PEZZI = ['scocca', 'cofano', 'portiera davanti sinistra', 'portiera davanti destra', 'portiera dietro sinistra', 'portiera dietro destra', 'paraurti davanti', 'paraurti dietro', 'portellone', 'battente destro'], LASTRE = { W: 'parabrezza', R: 'lunotto', S: 'vetro davanti', Q: 'vetro dietro', T: 'tetto di vetro' };
const insieme = (a, b) => { const n = a.attributes.position.count, u = (k) => ({ array: [...a.attributes[k].array, ...b.attributes[k].array] }); return { attributes: { position: u('position'), pm: u('pm') }, index: { array: [...a.index.array, ...Array.from(b.index.array, (i) => i + n)] } }; };
const DISPOSTI = ['buio 1', 'color 3', 'normal 3', 'pm 1', 'position 3'].map((q) => q.replace(' ', ' Float32Array')).join(', ');
for (const nome of FA) {
  qui = nome; const chi = VEHICLES.filter((v) => usa(v, nome)), buoni = chi.filter((v) => giusto(v, nome)), Pf = H.forme[nome].P;
  for (const v of chi) if (!buoni.includes(v)) no(`${v.k} ha misure diverse da quelle del file, nel gioco resta il generatore: ` + A.misureDiverse(v.P, H.forme[nome]));
  for (const v of buoni) si(!A.misureDiverse(v.P, H.forme[nome]), `${v.k}: ` + A.misureDiverse(v.P, H.forme[nome]));
  if (!chi.length && !process.argv[2]) no('nessun veicolo la usa');
  if (!buoni.length) buoni.push(finto(nome));
if (!H.forme[nome].livelli.guidata) {   // i file del gioco: la vicina e la guidata a parte
    if (nome === FA[0]) await attesa(nome, buoni[0]); let ok = true;
    for (const [che, f2, g] of [['vicina', A.leggiVicina, path.join(DIR, 'vicine', nome + '.bin')], ['guidata', A.leggiGuidata, path.join(DIR, nome + '.bin')]]) try { f2(nome, await leggi(g)); } catch (e) { no(che + ': ' + e.message); ok = false; }
    if (!ok) continue;
  }
  for (const v of buoni) try { controlla(v); } catch (e) { no(`${v.k}: il controllo si ferma, ` + (e.stack || e).toString().split('\n').slice(0, 3).join(' ')); }
}
// quanto si distinguono due forme viste da lontano: davanti, dietro e di fianco, a caselle di 4 cm, la quota di quelle che cambiano (sagoma, o vernice, plastica, vetro, luci)
function daLontano(a, b) {
  const S = 0.04, N = 160, mappa = (g, ax, vs) => {
    const p = g.attributes.position.array, I = g.index.array, m = g.attributes.pm.array, c = g.attributes.color.array, u = 2 - ax, z = new Float32Array(N * N).fill(-1e9), k0 = new Uint8Array(N * N);
    for (let i = 0; i < I.length; i += 3) {
      const [e, f, h] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], X = [e, f, h].map((q) => p[q + u] / S + N / 2), Y = [e, f, h].map((q) => p[q + 1] / S), D2 = (X[1] - X[0]) * (Y[2] - Y[0]) - (Y[1] - Y[0]) * (X[2] - X[0]); if (Math.abs(D2) < 1e-6) continue;
      const q = m[I[i]], che = vetro(q) ? 3 : q > 1.9 && q < 2.9 ? 4 : q > 2.9 && q < 5.5 ? 5 : q > 0.9 && q < 1.4 ? 1 : Math.max(c[e], c[e + 1], c[e + 2]) > 0.2 ? 6 : 2;
      for (let x = Math.ceil(Math.min(...X)); x <= Math.max(...X); x++) for (let y = Math.max(0, Math.ceil(Math.min(...Y))); y <= Math.max(...Y); y++) { const s = ((x - X[0]) * (Y[2] - Y[0]) - (y - Y[0]) * (X[2] - X[0])) / D2, w = ((X[1] - X[0]) * (y - Y[0]) - (Y[1] - Y[0]) * (x - X[0])) / D2; if (s < 0 || w < 0 || s + w > 1) continue; const v = (p[e + ax] + (p[f + ax] - p[e + ax]) * s + (p[h + ax] - p[e + ax]) * w) * vs, k = y * N + x; if (v > z[k]) { z[k] = v; k0[k] = che; } }
    } return k0; };
  return Math.max(...[[2, 1], [2, -1], [0, 1]].map(([ax, vs]) => { const A1 = mappa(a, ax, vs), B1 = mappa(b, ax, vs); let n = 0, d = 0; for (let i = 0; i < A1.length; i++) if (A1[i] || B1[i]) { n++; if (A1[i] !== B1[i]) d++; } return d / n; }));
}
// (gt66) due forme non si scambiano mai i pezzi montati a parte: ogni geometria è di una forma sola, in qualunque ordine si chiedano (due versioni con le stesse misure hanno la stessa impronta)
{ qui = 'in generale'; const DI = new Map(), pezzi = (v) => { const m = A.autoDi(v.P); return m ? [A.alaDiSerie(m), ...A.lentiAuto(m)].filter(Boolean) : []; }, L = VEHICLES.filter((v) => FA.includes(v.P.mod));
  for (const l of [L, L.slice().reverse()]) for (const v of l) for (const g of pezzi(v)) { const d = DI.get(g) || v.P.mod; DI.set(g, d); si(d === v.P.mod, `${v.k} monta l'alettone o i vetri dei fari di ${d}`); } }
function controlla(v) {
  const m = A.autoDi(v.P), P = v.P, L = P.L; if (!si(m, `${v.k}: impronta diversa a parità di misure`)) return;
  const drive = V.driveGeo(v.i), hi = V.vehHi(v.i)[0].geo, lo = V.vehLo(v.i)[0].geo, ala = A.alaDiSerie(m), lenti = A.lentiAuto(m).reduce((n, g) => n + tri(g), 0), R = V.wheelGeo(P, true, 1), pinza = A.pinzaAuto(m, P, 1), G = { guidata: drive, vicina: hi, lontana: lo };
  // (gt68) dati disposti come quelli di tutte le altre, ruote e alettone compresi: una disposizione nuova sarebbe uno shader che nasce in partita (js/main.js, autoProva)
  for (const g of [drive, hi, lo, R, ala, pinza, ...A.lentiAuto(m)]) if (g) { const s = Object.keys(g.attributes).sort().map((n) => n + ' ' + g.attributes[n].array.constructor.name + g.attributes[n].itemSize).join(', '); si(s === DISPOSTI && g.index, `dati disposti in un altro modo: ${s}`); }
  const conta = { guidata: tri(drive) + tri(ala) + lenti + 4 * tri(R) + 4 * tri(pinza), vicina: tri(hi), lontana: tri(lo) };
  for (const [nome, pm] of [['fari', 2], ['fanali', 3]]) { const q = lo.attributes.pm.array; let n = 0; for (let i = 0; i < q.length; i++) if (Math.abs(q[i] - pm) < 0.01 || (pm === 2 && q[i] > 2.4 && q[i] < 2.5)) n++; si(n > 0, `lontana: niente ${nome}`); }   // blocchi troppo sottili spariscono quando la maglia si sfoltisce
  if (V.loKey(v.i) !== v.k && v.mod) { const d = daLontano(A.scoccaAuto(m, P, 'lontana', Object.fromEntries([10, 11, 12, 13, 14, 16].map((k) => [k, 6.25]))), lo); si(d < 0.08, `da lontano il gioco le dà la forma di ${V.loKey(v.i)}, ma il ${(d * 100).toFixed(0)}% di quello che si vede è diverso: serve la sua (propria in js/vehicles.js)`); }
  const tetto = { ...TETTI, vicina: PIENE[qui] || TETTI.vicina }; console.log(`${qui} (${v.k})  triangoli ` + Object.entries(conta).map(([k, n]) => `${k} ${n}/${tetto[k]}`).join('  '));
  for (const k in conta) si(conta[k] <= tetto[k], `${k}: ${conta[k]} triangoli, tetto ${tetto[k]}`);
  // geometria: numeri sani, normali unitarie, ingombro, vetri in coda, codici ammessi
  const vetri = Object.values(V.TINT).map((t) => 6 + t / 2);
  for (const [k, g] of Object.entries(G)) {
    const n = g.attributes.normal.array, c = g.attributes.color.array, p = g.attributes.position.array, bb = new THREE.Box3().setFromBufferAttribute(g.attributes.position); let nn = 0, cc = 0, nul = 0, ord = 0, cod = new Set(), rov = 0, tot = 0, alto = 0, basso = 9; const cima = P.cargo || P.hr, gem = m.att.ruote.post, twin = (x, y, z) => (P.cargo || P.bus) && Math.hypot(y - gem.y, z - gem.z) < gem.r && Math.abs(x) < gem.x - gem.larg / 2;   // un camion: il più alto è il cassone; e di camion e corriere le gomme di dentro delle gemelle stanno nella scocca
    for (let i = 0; i < n.length; i += 3) { if (Math.abs(p[i]) > 0.08) alto = Math.max(alto, p[i + 1]); if (!twin(p[i], p[i + 1], p[i + 2])) basso = Math.min(basso, p[i + 1]);   // l'antenna sta nel mezzo e non conta
      if (!(Math.abs(Math.hypot(n[i], n[i + 1], n[i + 2]) - 1) < 0.01)) nn++; if (!(c[i] >= 0 && c[i] <= 1.001) || !(p[i] === p[i])) cc++; }
    const s = g.userData.gStart ?? g.index.count, a = new THREE.Vector3(), q = new THREE.Vector3(), I = g.index.array;
    for (const t of faccie(g)) {
      const gl = t.pm.map(vetro); if (gl.some((x) => x !== (t.i >= s))) ord++; for (const x of t.pm) if (![0, 0.25, 1, 1.25, 2, 2.25, 3, 4, 5, 8].includes(x) && !vetri.some((w) => Math.abs(w - x) < 1e-4) && !(k === 'lontana' && x > 2.4 && x < 2.5)) cod.add(x);   // 2.4-2.5: il faro intero della lontana (lampada, js/auto.js)
      a.set(t.P[1][0] - t.P[0][0], t.P[1][1] - t.P[0][1], t.P[1][2] - t.P[0][2]); q.set(t.P[2][0] - t.P[0][0], t.P[2][1] - t.P[0][1], t.P[2][2] - t.P[0][2]); a.cross(q); if (a.length() < 1e-9) { nul++; continue; }
      const j = I[t.i] * 3, k2 = I[t.i + 1] * 3, k3 = I[t.i + 2] * 3; tot++; if (a.x * (n[j] + n[k2] + n[k3]) + a.y * (n[j + 1] + n[k2 + 1] + n[k3 + 1]) + a.z * (n[j + 2] + n[k2 + 2] + n[k3 + 2]) < 0) rov++;
    }
    si(!nn, `${k}: ${nn} normali sbagliate`); si(!cc, `${k}: ${cc} colori o posizioni sbagliati`); si(!ord, `${k}: ${ord} triangoli di vetro fuori dalla coda (o viceversa)`); si(!cod.size, `${k}: codici pm sconosciuti ${[...cod]}`);
    si(nul <= tot * 0.01, `${k}: ${nul} triangoli nulli`); si(rov <= tot * 0.01, `${k}: ${rov} triangoli con la normale rovesciata su ${tot}`);
    si(Math.abs(bb.max.z - L / 2) < 0.06 && Math.abs(bb.min.z + L / 2) < 0.06, `${k}: lungo ${f3(bb.min.z)}..${f3(bb.max.z)}, atteso ±${L / 2}`); si(bb.max.x < P.W + 0.18 && bb.max.x > P.W - 0.03, `${k}: mezza larghezza ${f3(bb.max.x)}, atteso ${P.W}`); si(alto > cima - 0.08 && alto < cima + (P.ladder ? 0.32 : P.rails || P.sign ? 0.12 : P.spoiler === 'wing' ? 0.2 : 0.08), `${k}: alto ${f3(alto)}, atteso ${cima}`);
    { const y = k === 'guidata' ? basso : bb.min.y; si(y > (k === 'guidata' ? P.y0 - 0.06 : -0.012), `${k}: scende a ${f3(y)}`); } si(Math.abs(bb.max.x + bb.min.x) < (m.att.specchio_uno ? 0.18 : 0.02), `${k}: non centrata`);
  }
  // pezzi: ci sono tutti, uguali sui due lati, ognuno fra i suoi piani
  const Q = {}, Lay = D.layoutOf(v.i), lastre = new Map();
  for (const t of faccie(drive)) {
    const c = [0, 1, 2].map((k) => (t.P[0][k] + t.P[1][k] + t.P[2][k]) / 3), q = Q[t.pz] || (Q[t.pz] = { n: 0, v: 0, z0: 9, z1: -9, y0: 9, x: 0 }); q.n++; if (t.pm.every(vetro)) { q.v++; const pn = D.paneOf(t.pm[0], c[0], c[2]); if (!lastre.has(pn)) lastre.set(pn, new Map()); lastre.get(pn).set(t.pz, (lastre.get(pn).get(t.pz) || 0) + 1); }
    for (const p of t.P) { q.z0 = Math.min(q.z0, p[2]); q.z1 = Math.max(q.z1, p[2]); q.y0 = Math.min(q.y0, p[1]); q.x += Math.sign(p[0]); }
  }
  si(Object.keys(Q).every((k) => k <= 9), 'numero di pezzo oltre 9');
  // sotto la sponda di un cassoncino il paraurti può non esserci
  const vuole = [...(Lay.hood ? [1] : []), 6, ...(Lay.hatch && Lay.hatch.sponda && !Q[7] ? [] : [7]), ...(P.bed && !m.att.pezzi.baule ? [] : [8]), ...(Lay.hatch && Lay.hatch.battenti ? [9] : []), ...Lay.doors.flatMap((_, k) => [2 + k * 2, 3 + k * 2])]; for (const k of vuole) si(Q[k] && Q[k].n > 8, `manca il pezzo ${k} (${PEZZI[k]})`);
  for (const k in Q) if (+k && !vuole.includes(+k)) no(`c'è il pezzo ${k} (${PEZZI[k]}), che queste misure non hanno`);
  for (const [a, z] of [[2, 3], [4, 5]]) if (Q[a] || Q[z]) si(Q[a] && Q[z] && (Q[a].n === Q[z].n || a === 2 && m.att.specchio_uno && Q[a].n > Q[z].n || P.bus && Q[a].n < Q[z].n) && Q[a].x > 0 && Q[z].x < 0, `portiere ${a} e ${z} diverse o dal lato sbagliato`);
  if (Q[9]) si(Q[8] && Q[8].x > 0 && Q[9].x < 0 && Math.min(Q[8].n, Q[9].n) > Math.max(Q[8].n, Q[9].n) * 0.6, 'i due battenti non sono uno per lato');
  if (Q[9]) { const c = drive.attributes.color.array, I = drive.index.array, fondo = new THREE.Color(222 / 255, 223 / 255, 219 / 255).convertSRGBToLinear().toArray(); let t = 0, v = 0; for (const f of faccie(drive)) { if (f.pz < 8 || !f.P.some((q) => Math.abs(q[0]) < 0.004)) continue; if (f.pm.every(vetro)) v++; else if (fondo.every((k, i) => Math.abs(c[I[f.i] * 3 + i] - k) < 0.004)) t++; }
    si(!t && !v, `${t ? 'la targa' : 'il lunotto'} sta a cavallo dei due battenti: aprendoli si divide in due (serve un portellone solo, o la targa su un battente)`); }   // (gt69)
  Lay.doors.forEach(([z0, z1], k) => { const q = Q[2 + k * 2]; if (q) si(q.z0 > z0 - 0.03 && q.z1 < z1 + 0.05, `portiera ${2 + k * 2}: z ${f3(q.z0)}..${f3(q.z1)}, piani ${f3(z0)}..${f3(z1)}`); if (q && !P.aperta) si(q.v > 0, `portiera ${2 + k * 2} senza vetro`); });
  // senza tetto c'è solo il parabrezza; a due posti dietro può esserci lamiera, o lamelle
  for (const k of ['W', ...(P.aperta ? [] : ['S+', 'S-']), ...(P.panel || P.bed && !P.doppia || P.aperta || m.att.posti === 2 ? [] : ['R', 'Q+', 'Q-'])]) si(lastre.has(k), `manca la lastra ${k} (${LASTRE[k[0]]})`);
  if (P.aperta) for (const k of lastre.keys()) si(k === 'W', `senza tetto, ma c'è la lastra ${k}`);
  if (P.panel) for (const k of ['Q+', 'Q-']) si(!lastre.has(k), `fianchi ciechi, ma c'è la lastra ${k}`);
  for (const [k, w] of [['S+', 2], ['S-', 3], ['Q+', 4], ['Q-', 5], ['W', 0], ['T', 0], ['R', 8]]) if (lastre.has(k)) si(lastre.get(k).has(Q[w] ? w : 0) || (k === 'R' && Lay.hatch && (lastre.get(k).has(0) || lastre.get(k).has(9))), `la lastra ${k} (${LASTRE[k[0]]}) non sta sul pezzo ${Q[w] ? w : 0} ma su ${[...lastre.get(k).keys()]}`);
  // punti di attacco sulla lamiera
  const mesh = new THREE.Mesh(drive, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), RC = new THREE.Raycaster(), tira = (o, d, max = 9) => { RC.set(new THREE.Vector3(...o), new THREE.Vector3(...d).normalize()); RC.far = max; return RC.intersectObject(mesh, false)[0]; };
  mesh.updateMatrixWorld(true); const at = m.att, su = (nome, p, n, tol) => { const h = tira(p.map((x, k) => x + n[k] * 0.12), n.map((x) => -x), 0.4), d = h ? h.distance - 0.12 : null; si(d !== null && Math.abs(d) <= tol, `att ${nome}: ${d === null ? 'nessuna lamiera sotto' : 'a ' + (d * 100).toFixed(1) + ' cm dalla lamiera'}`); };
  for (const q of at.ala || []) su('ala ' + q.id, q.p, q.n, 0.03);
  if (at.targa) { at.targa.ant && su('targa davanti', at.targa.ant.p, at.targa.ant.n, 0.04); su('targa dietro', at.targa.post.p, at.targa.post.n, 0.04); }
  for (const s of at.sca || []) { const bb = new THREE.Box3().setFromBufferAttribute(drive.attributes.position); si(Math.abs(s.p[2] - bb.min.z) < 0.12 && s.p[1] > P.y0 && s.p[1] < P.hb * 0.9 && Math.abs(s.p[0]) < P.W, `att scarico in ${s.p.map(f3)}`); }
  for (const [k, pm] of [['fari', 2], ['fanali', 3]]) for (const p of at.luci[k]) { let dm = 9; for (const t of faccie(drive)) if (Math.floor(t.pm[0]) === pm) for (const q of t.P) dm = Math.min(dm, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); si(dm < 0.16, `att ${k}: luce più vicina a ${f3(dm)}`); }
  si(at.neon.W < 2 * P.W && at.neon.L < L + 0.01, 'att neon più largo dell\'auto');
  // ruote: punti della gomma contro la lamiera, dritte e sterzate, a riposo, a fine corsa e con l'assetto più basso; luce sopra la gomma
  const PZ = [], ar = at.ruote; for (const t of faccie(drive)) if (t.pm[0] !== 8) PZ.push(t.P);
  for (const [nome, z, front] of [['davanti', L / 2 - P.fa, true], ['dietro', P.ra - L / 2, false]]) {
    const w = front ? ar.ant : ar.post, X = w.x, r = P.wr, lg = w.larg / 2;
    si(Math.abs(w.z - z) < 0.002 && Math.abs(w.r - r) < 0.002, `ruota ${nome}: att z ${w.z} r ${w.r}, misure ${f3(z)} ${r}`);
    const dentro = (dy, st) => { let peggio = 0; const cs = Math.cos(st), sn = Math.sin(st); for (const t of PZ) { for (const [a, b2] of [[0, 1], [1, 2], [2, 0]]) for (let u = 0; u < 1; u += 0.125) { const x = t[a][0] + (t[b2][0] - t[a][0]) * u - X, y = t[a][1] + (t[b2][1] - t[a][1]) * u - r - dy, zz = t[a][2] + (t[b2][2] - t[a][2]) * u - z; if (Math.abs(x) > 0.4 || Math.abs(zz) > 0.5) continue; const lx = x * cs - zz * sn, lz = x * sn + zz * cs, e = Math.min(lg - Math.abs(lx), r - Math.hypot(y, lz)); if (e > peggio) peggio = e; } } return peggio; };
    const giu = Math.min(...[-2, -1].map((k) => A.assettoDi(v, k))), [, su0] = A.corsaDi(v, 0), [, su1] = A.corsaDi(v, giu);
    for (const [q, dy, st] of [['ferma', 0, 0], ['a fine corsa', su0, 0], ['rasoterra', -giu, 0], ['rasoterra a fine corsa', -giu + su1, 0], ...(front ? [['sterzata', 0, 0.55], ['sterzata dall\'altra parte', 0, -0.55], ['sterzata a fine corsa', su0, 0.4]] : [])]) { const e = dentro(dy, st); si(e < 0.012, `ruota ${nome} ${q}: la gomma entra nella lamiera di ${(e * 100).toFixed(1)} cm`); }
    const luce = []; for (const a of [-60, -30, 0, 30, 60]) { const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180), h = tira([X + lg - 0.03, r, z], [0, c, s], 0.7); if (h) luce.push(h.distance - r); }
    si(luce.length === 5, `ruota ${nome}: l'arco non la copre (${luce.length} raggi su 5)`); si(luce.every((d) => d > 0.012 && d < 0.075), `ruota ${nome}: luce fra gomma e arco ${luce.map((d) => (d * 100).toFixed(1)).join(' ')} cm (raggi da 60 gradi verso la coda a 60 verso il muso; fra 1,2 e 7,5)`);
    let arco = 0; for (const t of PZ) for (const q of t) if (Math.abs(q[2] - z) < 0.12 && q[1] > r && q[1] < 2 * r + 0.12) arco = Math.max(arco, q[0]);   // il fianco vero sopra la ruota: gli archi possono essere allargati. Una ruota sola in mezzo (tre ruote) sta per forza lontana dal fianco
    const spo = arco - (X + lg); si(spo > -0.012 && (spo < 0.06 || X < lg), `ruota ${nome}: rientra di ${(spo * 100).toFixed(1)} cm dal fianco`);
  }
  // (senza tetto il parabrezza si vede anche da dietro: lì è giusto che la sua faccia di fuori sia girata)
  // facce rovesciate: da fuori, nei cinque versi, la prima faccia che si incontra guarda chi guarda (il gioco non disegna le altre). Vetri e ruote coprono
  for (const [liv, g0, max] of [['guidata', drive, 0.01], ['vicina', hi, 0.01], ['lontana', lo, 0.02], ...(ala ? [['alettone di serie sulla scocca', insieme(drive, ala), 0.01]] : [])]) {
    const p = g0.attributes.position.array, I = g0.index.array, pm = g0.attributes.pm.array, nv = I.length, S = 0.03, N = L > 6.5 ? Math.ceil(L / S / 32 + 1) * 32 : 160, z = new Float32Array(N * N), chi = new Int32Array(N * N); let n = 0, rov = 0; const dove = {};
    for (const [ax, vs] of [[1, 1], [0, 1], [0, -1], [2, 1], [2, -1]]) {   // proiezione dritta su una griglia di 3 cm: in ogni casella resta la faccia più vicina a chi guarda (che sta dal lato vs)
      const u = (ax + 1) % 3, w = (ax + 2) % 3; z.fill(-1e9); chi.fill(-1);
      for (let i = 0; i < nv; i += 3) { const [a, b2, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], au = p[a + u] / S + N / 2, aw = p[a + w] / S + N / 2, bu = p[b2 + u] / S + N / 2, bw = p[b2 + w] / S + N / 2, cu = p[c + u] / S + N / 2, cw = p[c + w] / S + N / 2, D2 = (bu - au) * (cw - aw) - (bw - aw) * (cu - au); if (Math.abs(D2) < 1e-6) continue;
        for (let x = Math.ceil(Math.min(au, bu, cu)); x <= Math.max(au, bu, cu); x++) for (let y = Math.ceil(Math.min(aw, bw, cw)); y <= Math.max(aw, bw, cw); y++) { const s1 = ((x - au) * (cw - aw) - (y - aw) * (cu - au)) / D2, s2 = ((bu - au) * (y - aw) - (bw - aw) * (x - au)) / D2; if (s1 < 0 || s2 < 0 || s1 + s2 > 1) continue; const h = (p[a + ax] + (p[b2 + ax] - p[a + ax]) * s1 + (p[c + ax] - p[a + ax]) * s2) * vs, k = y * N + x; if (h > z[k] + 1e-5) { z[k] = h; chi[k] = D2 * vs > 0 ? i : -2 - i; } } }
      for (let k = 0; k < N * N; k++) { if (chi[k] === -1) continue; const q = [0, 0, 0]; q[ax] = z[k] * vs; q[u] = (k % N - N / 2) * S; q[w] = (Math.floor(k / N) - N / 2) * S; if (ax !== 1 && q[1] < 0.2) continue; if (ax === 0 && [at.ruote.ant, at.ruote.post].some((w) => Math.hypot(q[1] - w.y, q[2] - w.z) < w.r)) continue; n++; if (chi[k] >= 0 || (P.aperta && ax === 2 && vs < 0 && Math.floor(pm[I[-2 - chi[k]]]) === 6)) continue; rov++; const e = 'xyz'[ax] + (vs > 0 ? '+' : '-') + (pm[I[-2 - chi[k]]] === 8 ? ' interno' : ' fuori'); (dove[e] || (dove[e] = [])).push(q.map((t) => t.toFixed(2)).join(' ')); }
    }
    si(rov < n * max, `${liv}: ${(rov / n * 100).toFixed(1)}% di facce rovesciate viste da fuori (${Object.entries(dove).map(([k, l]) => `${k}: ${l.length}, per es. ${l[l.length >> 1]}`).join('; ')})`);
  }
  // ruote viste da fuori: gomma e cerchio hanno le facce verso chi guarda, e le razze si vedono
  for (const liv of ['guidata', 'vicina']) for (const s of [1, -1]) {
    const g = A.ruotaAuto(m, P, liv, s, '#00ff00'), c = g.attributes.color.array, Mr = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); let vuoti = 0, cer = 0, disco = 0, n = 0;
    for (let y = -0.95; y <= 0.96; y += 0.1) for (let z = -0.95; z <= 0.96; z += 0.1) { const d = Math.hypot(y, z); if (d > (liv === 'vicina' ? 0.9 : 0.95)) continue; n++; if (d < 0.6) disco++; RC.set(new THREE.Vector3(s, y * P.wr + 0.0011, z * P.wr + 0.0007), new THREE.Vector3(-s, 0, 0)); RC.far = 9; const h = RC.intersectObject(Mr, false)[0]; if (!h) vuoti++; else if (c[h.face.a * 3 + 1] > 0.02 && c[h.face.a * 3] < 0.005) cer++; }
    si(vuoti < n * 0.02, `ruota ${liv} lato ${s}: ${(vuoti / n * 100).toFixed(0)}% senza facce verso l'esterno`); si(cer > disco * 0.25, `ruota ${liv} lato ${s}: il metallo copre solo ${(cer / disco * 100).toFixed(0)}% del cerchio`);
  }
  // altezza interna: la tabella contro la lamiera vera, e chi guida ci sta
  const alto0 = Math.max(3, (P.cargo || P.hr) + 0.4), vuoto = (z) => P.cargo && z + L / 2 > P.eD - 0.12 && z + L / 2 < P.eC + 0.12;   // fra cassone e cabina si vede la strada
  let dmax = 0, dove = ''; for (let z = -L / 2 + 0.3; z < L / 2 - 0.3; z += 0.17) for (const x of [0, 0.3, 0.5]) { if (vuoto(z)) continue; const y = A.cieloAuto(m, x, z); let hh = null; RC.set(new THREE.Vector3(x + 0.003, alto0, z + 0.003), new THREE.Vector3(0, -1, 0)); RC.far = 9; const h = RC.intersectObject(mesh, false); if (h[0]) hh = P.bar || P.sign || P.aperta || P.cargo ? h.map((q) => q.point.y).sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0] : h[0].point.y;   // sotto la barra dei lampeggianti (o l'insegna, o il deflettore di un camion) c'è il tetto, e sotto gli archetti di una scoperta la pelle
    if (x === 0 && hh - y > 0.09) { RC.set(new THREE.Vector3(0.06, alto0, z + 0.003), new THREE.Vector3(0, -1, 0)); const q = RC.intersectObject(mesh, false)[0]; if (q) hh = q.point.y; }   // sulla mezzeria una pinna (una lama in piedi) non è il cielo dell'abitacolo: si misura accanto
    if (P.aperta && [[-0.07, 0], [0.07, 0], [0, -0.07], [0, 0.07]].some(([a, b]) => A.cieloAuto(m, x + a, z + b) === null)) continue;   // sul bordo dell'abitacolo aperto: lì finisce la lamiera
    if (y !== null && hh !== null) { if (Math.abs(hh - y) > dmax) { dmax = Math.abs(hh - y); dove = `x ${x} z ${f3(z)}`; } } else si(!!P.aperta && y === null, `altezza: niente a x ${x} z ${f3(z)}`); }
  si(dmax < 0.09, `altezza: la tabella dista fino a ${(dmax * 100).toFixed(1)} cm dalla lamiera (${dove})`);
  if (P.aperta) si(m.att.aperta && V.aperta(v.i) && V.headRoom(v.i, C.seatFit(P).x, C.seatFit(P).z) === Infinity && A.cieloAuto(m, C.seatFit(P).x, C.seatFit(P).z) === null, 'senza tetto, ma sopra chi guida c\'è qualcosa');
  const S = C.seatFit(P), testa = S.h + 0.92 * Math.cos(S.rec), zt = S.z - 0.92 * Math.sin(S.rec); si(V.headRoom(v.i, S.x, zt, true) > testa - 0.045, `chi guida: testa a ${f3(testa)}, soffitto a ${f3(V.headRoom(v.i, S.x, zt, true))}`);
  // danni: si divide, si ammacca, si salva e si riprende
  const M = V.driveModel(v.i, 0x883311), X = new D.Dmg(M); X.prep(); const ids = X.parts.map((p) => p.id).sort().join(' '); si(vuole.every((k) => ids.includes(k)), `pezzi montati ${ids}`);
  let n0 = 0, a0 = 0, a1 = 0; for (const e of X.def) { si(!e.m.geometry.index, 'pezzo indicizzato: non si può ammaccare'); n0 += e.m.geometry.attributes.position.count / 3; a0 += area(e.m.geometry); }
  for (const g of [drive, ala, ...A.lentiAuto(m)]) if (g) a1 += area(g); const n1 = tri(drive) + tri(ala) + lenti; si(n0 >= n1 && n0 < n1 * 1.75 && Math.abs(a0 / a1 - 1) < 1e-3, `dopo la divisione ${n0} triangoli e ${f3(a0)} m2, prima ${n1} e ${f3(a1)}`);   // (gt69) i pannelli lunghi si dividono (js/damage.js, fitta): qualche faccia in più, la stessa lamiera
  X.hit(0, L / 2, 0, -1, 700); X.hit(P.W, 0.2, -1, 0, 500); X.crack('W'); const lato = P.aperta ? 'W' : 'S+'; X.smash(lato, 1, 0); const s = JSON.parse(JSON.stringify(X.state())), M2 = V.driveModel(v.i, 0x883311), Y = new D.Dmg(M2); Y.restore(s);
  si(JSON.stringify(Y.state().p) === JSON.stringify(s.p) && Y.broken.has(lato) && Y.state().d.length === s.d.length, 'danni salvati e ripresi diversi'); si(s.g.includes(lato), 'il vetro non si rompe');
  const ray = D.rayCar(v.i, null, 3, P.hb + Math.min(0.2, (P.hr - P.hb) * 0.5), S.z, -1, 0, 0); if (P.aperta) { const z = S.z - 0.5 * Math.sin(S.rec); for (const [o, d, s] of [[[3, P.hb + 0.15, z], [-1, 0, 0], 'di lato'], [[S.x, 3, z], [0, -1, 0], 'dall\'alto']]) { const q = D.rayCar(v.i, null, ...o, ...d)[0]; si(!q || q.t > (s === 'di lato' ? 3 - S.x : 3 - P.hb), `il colpo ${s} non arriva a chi guida`); } } else si(ray.some((q) => q.glass && q.pane === 'S+'), 'il colpo di lato non incontra il finestrino');
  // elaborazioni: alettone montato al posto di quello di serie, scarico dal terminale del modello
  M2.tune = {}; T.applyLook(M2, { ala: 2, sca: 2, alt: 1, altS: -2 }); si(!M2.ala || !M2.ala.visible, 'l\'alettone di serie resta sotto quello montato'); si(M2.rideY <= 0 && M2.rideY >= -0.0701, `assetto ${M2.rideY}`); T.applyLook(M2, {}); si(!M2.ala || M2.ala.visible, 'tolto l\'alettone montato non torna quello di serie'); si(M2.rideY === 0, 'assetto non torna di serie');
}
const err = [...DIF.values()].reduce((n, l) => n + l.length, 0);
if (err) { console.log(`\nDIFETTI (${err} su ${prove} prove)`); for (const [k, l] of DIF) { console.log(`${k}: ${l.length}`); for (const s of l) console.log('  - ' + s); } } else console.log(`tutto a posto: ${prove} prove`);
process.exit(err ? 1 : 0);
