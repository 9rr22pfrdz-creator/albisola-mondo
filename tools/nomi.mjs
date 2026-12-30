// Nomi inventati delle attività (gt64): negozi, officine, alberghi, banche, distributori… portano un nome di fantasia al posto di
// quello che hanno sulla mappa di partenza. Restano com'è solo chi ha un nome generico (Bar, Farmacia) e le istituzioni pubbliche.
// La tabella sta in tools/nomi.json e non contiene i nomi di partenza: la chiave è un'impronta (sha1 accorciata) del nome senza
// maiuscole, accenti, spazi e punteggiatura, così le varianti dello stesso nome prendono lo stesso nome nuovo.
//   nomi { impronta: nome nuovo }; uguali [nomi che restano]; carburanti { impronta di una parola: [nome, fondo, scritta] }
// Uso: node tools/nomi.mjs            dopo negozi.mjs e garages.mjs e prima di lontano.py e controlla.mjs, ogni volta che si
//                                     rigenera qualcosa; si può rilanciare quante volte si vuole (su nomi già nuovi non fa niente)
//      node tools/nomi.mjs --prova    non scrive: dice se è rimasto qualche nome da cambiare
//      node tools/nomi.mjs --aggiungi "nome sulla mappa" "nome nuovo"    una riga in più; --uguale "nome" per chi resta com'è
// Cambia i riquadri (data/t: insegne, distributori, nome dei complessi), data/negozi.json e data/garages.json. Un nome che non è
// né in tabella né già inventato resta scritto e si segnala: allora esce con errore, e va aggiunto.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), TAB = path.join(root, 'tools/nomi.json');
const T = JSON.parse(fs.readFileSync(TAB));

// solo lettere e cifre, minuscole e senza accenti
export const liscio = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/æ/g, 'ae').replace(/½/g, 'mezzo').replace(/[^a-z0-9]+/g, '');
export const impronta = (s) => createHash('sha1').update(liscio(s)).digest('hex').slice(0, 10);
const armerie = JSON.parse(fs.readFileSync(path.join(root, 'data/armerie.json'))).map((o) => o.n);   // inventate da sempre
// parole del mestiere delle insegne (js/signs.js, si legge il testo come fa negozi.mjs) e delle officine senza nome
const LABEL = Function('return ' + fs.readFileSync(path.join(root, 'js/signs.js'), 'utf8').match(/const LABEL = (\{[\s\S]*?\});/)[1])();
const noti = new Set([...T.uguali, ...armerie, ...Object.values(LABEL), 'Officina', 'Gommista', ...Object.values(T.nomi), ...Object.values(T.carburanti).map((q) => q[0])].map(liscio));
const tutto = (s, f) => s === s[f]() && s !== s[f === 'toUpperCase' ? 'toLowerCase' : 'toUpperCase']();
// il nome nuovo di un'attività, con lo stesso uso di maiuscole; lo stesso nome se è già a posto; null se non si conosce
export function inventa(nome) {
  if (!nome) return nome;
  const n = Object.hasOwn(T.nomi, impronta(nome)) ? T.nomi[impronta(nome)] : null;
  if (n) return tutto(nome, 'toUpperCase') ? n.toUpperCase() : tutto(nome, 'toLowerCase') ? n.toLowerCase() : n;
  return noti.has(liscio(nome)) ? nome : null;
}
// distributori: vale una parola qualunque del nome ("Eni Station", "Agip Eni"); [nome, fondo, scritta] o null
export function pompa(nome) {
  if (noti.has(liscio(nome))) return Object.values(T.carburanti).find((q) => q[0] === nome) || [nome];
  for (const w of [nome, ...String(nome).split(/[^\p{L}\d]+/u)]) if (w && Object.hasOwn(T.carburanti, impronta(w))) return T.carburanti[impronta(w)];
  return null;
}
// tutte le attività di un riquadro: [nome, posizione, colore, tipo] sui lati dei palazzi
const negozi = (d) => (d.b || []).flatMap((b) => [...(b.ed || []), ...Object.values((b.fa && b.fa.o && b.fa.o.ne) || {})].flatMap((e) => (e && e[3]) || []));   // anche i lati di prima messi da parte da tools/muri.py (gt81)
const ascii = (s) => JSON.stringify(s).replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));   // come li scrive Python

function applica(prova) {
  const ignoti = new Map(), st = { voci: 0, cambiati: 0, file: 0 };
  const nuovo = (n, dove) => { if (!n) return n; st.voci++; const k = inventa(n); if (k === null) { ignoti.set(n, dove); return n; } if (k !== n) st.cambiati++; return k; };
  const scrivi = (f, s) => { st.file++; if (!prova) fs.writeFileSync(f, s); };
  for (const f of fs.readdirSync(path.join(root, 'data/t')).sort()) {
    if (!f.endsWith('.json')) continue;
    const p = path.join(root, 'data/t', f), s0 = fs.readFileSync(p, 'utf8'); let n = 0;
    // si cambia solo il testo dei nomi: il resto del file resta uguale byte per byte
    let s = s0.replace(/\["((?:[^"\\]|\\.)+)"(?=,-?[\d.e-]+,\d+,"[^"]*")/g, (m, q) => { n++; const a = JSON.parse(`"${q}"`), b = nuovo(a, 'riquadro ' + f); return a === b ? m : '[' + ascii(b); });
    const d = JSON.parse(s0), V = negozi(d).filter((q) => q[0]).length;
    if (n !== V) throw new Error(`${f}: ${n} nomi nel testo, ${V} nei dati`);
    for (const b of d.b || []) if (b.id.startsWith('cx-') && b.st) { const v = nuovo(b.st, 'complesso ' + b.id); if (v !== b.st) s = s.replaceAll('"st":' + ascii(b.st), '"st":' + ascii(v)); }
    for (const q of d.fu || []) {
      st.voci++; const v = pompa(q[8]); if (!v) { ignoti.set(q[8], 'distributore in ' + f); continue; }
      const da = `${q[6]},${q[7]},${ascii(q[8])},[`, a = `${v[1] ?? q[6]},${v[2] ?? q[7]},${ascii(v[0])},[`;
      if (a !== da) { st.cambiati++; if (s.includes(da)) s = s.replaceAll(da, a); else if (!s.includes(a)) throw new Error(f + ': distributore non trovato'); }   // due uguali cambiano insieme
    }
    if (s !== s0) { JSON.parse(s); scrivi(p, s); }
  }
  // elenchi già ricavati dai riquadri, scritti come li scrivono negozi.mjs e garages.mjs
  const neg = path.join(root, 'data/negozi.json'), N = JSON.parse(fs.readFileSync(neg)), sn = JSON.stringify(N);
  for (const o of N) o.n = nuovo(o.n, 'data/negozi.json'); if (JSON.stringify(N) !== sn) scrivi(neg, '[\n' + N.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n');
  const gar = path.join(root, 'data/garages.json'), G = JSON.parse(fs.readFileSync(gar)), sg = JSON.stringify(G);
  for (const o of G) o[3] = nuovo(o[3], 'data/garages.json'); if (JSON.stringify(G) !== sg) scrivi(gar, JSON.stringify(G));
  return { ignoti, ...st };
}

function salva() {
  const ord = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => (a[0] < b[0] ? -1 : 1))), riga = (o) => Object.entries(ord(o)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
  fs.writeFileSync(TAB, `{\n "nota": ${JSON.stringify(T.nota)},\n "uguali": [\n${[...new Set(T.uguali)].sort((a, b) => a.localeCompare(b, 'it')).map((s) => '  ' + JSON.stringify(s)).join(',\n')}\n ],\n "carburanti": {\n${riga(T.carburanti)}\n },\n "nomi": {\n${riga(T.nomi)}\n }\n}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [op, a, b] = process.argv.slice(2);
  if (op === '--aggiungi' || op === '--uguale') {
    if (!a || op === '--aggiungi' && !b) { console.log('serve il nome' + (op === '--aggiungi' ? ' sulla mappa e quello nuovo' : '')); process.exit(1); }
    // il nome nuovo non deve essere quello di un'attività della mappa, sennò rilanciando cambierebbe ancora
    if (op === '--aggiungi' && (Object.hasOwn(T.nomi, impronta(b)) || impronta(a) === impronta(b))) { console.log(`«${b}» è il nome di un'attività della mappa: scegline un altro`); process.exit(1); }
    if (op === '--uguale') T.uguali.push(a); else T.nomi[impronta(a)] = b;
    salva(); console.log('tools/nomi.json aggiornato: ora node tools/nomi.mjs'); process.exit(0);
  }
  const prova = op === '--prova', R = applica(prova);
  console.log(`nomi: ${R.voci} insegne e voci, ${R.cambiati} ${prova ? 'da cambiare' : 'cambiate'} in ${R.file} file; ${Object.keys(T.nomi).length} nomi in tabella`);
  for (const [n, dove] of R.ignoti) console.log(`  SENZA NOME INVENTATO: «${n}» (${dove}) · node tools/nomi.mjs --aggiungi ${JSON.stringify(n)} "nome nuovo"`);
  if (R.file && !prova) console.log('  riquadri cambiati: adesso python3 tools/lontano.py e node tools/controlla.mjs');
  process.exit(R.ignoti.size || prova && R.cambiati ? 1 : 0);
}
