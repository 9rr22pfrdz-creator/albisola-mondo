// Sfide (gt71): scrive data/sfide.json, una sezione alla volta. Ogni sezione la calcola il suo strumento, tools/sfide/<sezione>.mjs:
//   export default async (M, prima) => dati      M: mondo in Node (tools/mondo_nodo.mjs); prima: la sezione com'è adesso, coi posti già pubblicati
// I posti pubblicati restano, con lo stesso id: i record salvati li ricordano. Un posto che non va più si toglie, il suo id non si riusa.
// Le altre sezioni non si toccano, e ogni voce sta su una riga sua: rami diversi si uniscono senza litigare.
// Uso: node tools/sfide.mjs vel [anelli …]   (senza nomi: tutte quelle che hanno uno strumento)   --prova: calcola e controlla, non scrive
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const qui = path.dirname(fileURLToPath(import.meta.url)), F = path.join(qui, '../data/sfide.json');
export const SEZIONI = ['vel', 'tempi', 'anelli', 'lanci', 'tuta'];
const voce = (v) => (Array.isArray(v) ? (v.length ? '[\n' + v.map((q) => JSON.stringify(q)).join(',\n') + '\n]' : '[]') : Object.keys(v).length ? '{\n' + Object.entries(v).map(([k, q]) => JSON.stringify(k) + ':' + JSON.stringify(q)).join(',\n') + '\n}' : '{}');
export const testo = (D) => '{\n"v":1,\n' + SEZIONI.map((k) => JSON.stringify(k) + ':' + voce(D[k])).join(',\n') + '\n}\n';
// errori comuni a tutte: id mancanti o doppi, posti fuori dal mondo, valori che non sono numeri
export function controlla(D, meta) {
  const E = [], ok = (x, z) => Number.isFinite(x) && Number.isFinite(z) && x > meta.x0 && z > meta.z0 && x < meta.x0 + meta.ntx * meta.tile && z < meta.z0 + meta.ntz * meta.tile;
  for (const k of ['vel', 'anelli', 'lanci']) { const L = D[k], V = new Set(); if (!Array.isArray(L)) { E.push(k + ': non è un elenco'); continue; } for (const q of L) { if (!q.id || V.has(q.id)) E.push(`${k}: id mancante o doppio «${q.id}»`); V.add(q.id); if (!q.n) E.push(`${k} ${q.id}: senza nome`); if (!ok(q.x, q.z)) E.push(`${k} ${q.id}: fuori dal mondo (${q.x}, ${q.z})`); } }
  if (/null|NaN/.test(JSON.stringify(D))) E.push('ci sono valori vuoti'); return E;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv.slice(2), prova = arg.includes('--prova'), ha = (k) => fs.existsSync(path.join(qui, 'sfide', k + '.mjs')), chieste = arg.filter((q) => q[0] !== '-');
  const strane = chieste.filter((k) => !SEZIONI.includes(k) || !ha(k)); if (strane.length) { console.error('Sezioni senza strumento: ' + strane.join(', ')); process.exit(1); }
  const D = JSON.parse(fs.readFileSync(F)), fare = chieste.length ? chieste : SEZIONI.filter(ha), { apri } = await import('./mondo_nodo.mjs'), M = fare.length ? apri() : null;
  for (const k of fare) { const f = (await import(pathToFileURL(path.join(qui, 'sfide', k + '.mjs')).href)).default; D[k] = await f(M, D[k]); console.log(k + ': ' + (Array.isArray(D[k]) ? D[k].length : Object.keys(D[k]).length) + ' voci'); }
  const meta = JSON.parse(fs.readFileSync(path.join(qui, '../data/meta.json'))), E = controlla(D, meta); for (const e of E) console.error('ERRORE ' + e);
  if (E.length) process.exit(1);
  if (prova) console.log('data/sfide.json va bene' + (fs.readFileSync(F, 'utf8') === testo(D) ? '' : ', ma scrivendolo cambierebbe')); else { fs.writeFileSync(F, testo(D)); console.log('scritto data/sfide.json'); }
}
