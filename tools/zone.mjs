// Collaudo delle zone (gt63): vie, piazze, stazioni e chiese note -> zona e comune attesi, con la regola del gioco (zoneAt, js/hud.js).
// I punti vengono da OpenStreetMap (nome della via o del posto fra le note), non da data/zones.json.
// Uso: node tools/zone.mjs            controlla (esce con 1 se un punto non torna)
//      node tools/zone.mjs --nomi     riscrive i nomi di zona già scritti nei dati (gare e Ricettatore in data/attivita.json, porti e
//                                     idrovolante in data/barche.json) senza toccare posizioni, id né record
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), leggi = (f) => JSON.parse(fs.readFileSync(path.join(root, f)));
const { zoneAt } = await import(pathToFileURL(path.join(root, 'js/hud.js')).href), Z = leggi('data/zones.json');
const S = 'Savona', AS = 'Albisola Superiore', AM = 'Albissola Marina', CL = 'Celle Ligure';
const PUNTI = [   // posto, x, z, zona (null: conta solo il comune), comune
  // Savona
  ['Savona, piazza Sisto IV (municipio)', -2550, 3280, 'Centro', S], ['Savona, piazza del Popolo', -2840, 3215, 'Centro', S], ['Savona, corso Italia', -2592, 3265, 'Centro', S],
  ['Savona, via Paleocapa', -2487, 3153, 'Centro', S], ['Savona, Priamar', -2290, 3560, 'Centro', S], ['Savona, corso Colombo', -2450, 3880, 'Centro', S],
  ['Savona, albergo della Darsena', -2075, 3183, 'Darsena', S], ['Savona, stazione', -3344, 3390, 'Oltreletimbro', S], ['Savona, chiesa di Santa Rita', -3029, 3670, 'Oltreletimbro', S],
  ['Savona, via San Michele', -3194, 4049, 'Oltreletimbro', S], ['Savona, istituto di Villapiana', -3031, 2364, 'Villapiana', S], ['Savona, piazza Bologna', -2900, 2590, 'Villapiana', S],
  ['Savona, via Torino', -3240, 2270, 'Villapiana', S], ['Savona, via Rusca', -2920, 1937, 'Rusca', S], ['Savona, via alla Villetta', -2430, 2800, 'Villetta', S], ['Savona, ospedale San Paolo', -1674, 1989, 'Valloria', S],
  ['Savona, via Famagosta', -2070, 2240, 'Valloria', S], ['Savona, via Mongrifone', -3610, 3314, 'Mongrifone', S], ['Savona, via alla Rocca di Legino', -3974, 3639, 'La Rocca', S],
  ['Savona, farmacia delle Fornaci', -3817, 4403, 'Fornaci', S], ['Savona, spiaggia delle Fornaci', -3489, 4372, 'Fornaci', S], ['Savona, farmacia di Legino', -4692, 4763, 'Legino', S],
  ['Savona, stadio Bacigalupo', -4828, 4381, 'Legino', S], ['Savona, villa Zanelli', -4559, 4993, 'Legino', S], ['Savona, Zinola, Aurelia', -5366, 6031, 'Zinola', S], ['Savona, cimitero di Zinola', -5953, 5805, 'Zinola', S],
  ['Savona, piazza Lavagnola', -3629, 1748, 'Lavagnola', S], ['Savona, farmacia di Lavagnola', -3438, 2021, 'Lavagnola', S], ['Santuario, piazza', -6278, -784, 'Santuario', S], ['Santuario, stazione', -6159, -949, 'Santuario', S],
  ['San Bernardo in Valle, chiesa', -5497, -859, 'San Bernardo in Valle', S], ['Marmorassi, via Marmorassi', -3853, 486, 'Marmorassi', S], ['Cantagalletto, SMS', -4517, 1190, 'Ciantagalletto', S],
  ['Maschio, vecchia stazione', -6250, 1250, 'Maschio', S], ['Riborgo', -4944, -689, 'Riborgo', S], ['Madonna del Monte, trattoria', -6072, 4686, 'Madonna del Monte', S], ['Strà, ristorante Conca Verde', -5239, 2323, 'Strà', S],
  ['bosco sul monte Curlo', -5260, 1700, S, S], ['mare davanti a Savona', -1500, 4300, S, S],
  // Albissola Marina
  ['Albissola Marina, piazza del Popolo', -810, 1141, AM, AM], ['Albissola Marina, piazza della Concordia', -845, 1083, AM, AM], ['Albissola Marina, villa Faraggiana', -792, 577, AM, AM],
  ['Albissola Marina, corso Bigliati', -1203, 1664, AM, AM], ['Albissola Marina, via Poggio del Sole', -1628, 644, 'Poggio del Sole', AM], ['Grana, palestra', -900, -75, 'Grana', AM],
  // Albisola Superiore
  ['Albisola Superiore, piazza San Nicolò', -357, -273, AS, AS], ['Albisola Superiore, piazza della Libertà', -235, -230, AS, AS], ['Albisola Superiore, via Manzoni', -140, -1000, AS, AS], ['Albisola, stazione', -109, 318, null, AS],
  ['Albisola Capo, piazza dei Mille', -145, 741, 'Albisola Capo', AS], ['Albisola Capo, corso Ferrari', 225, 708, 'Albisola Capo', AS], ['Albisola Capo, passeggiata Montale', 273, 830, 'Albisola Capo', AS],
  ['Vigo, via Alba Docilia', 380, 515, 'Vigo', AS], ['Capo Torre, resort', 908, 664, 'Capo Torre', AS], ['Luceto, farmacia', -958, -792, 'Luceto', AS], ['Luceto, piscina', -895, -605, 'Luceto', AS],
  ['Carpineto, via Carpineto', -1336, -1128, 'Carpineto', AS], ['Santuario della Pace', -87, -1759, 'Pace', AS], ['Ellera, ultime case', -3700, -2700, 'Ellera', AS],
  // Celle Ligure, Varazze, Quiliano
  ['Celle, municipio', 2575, -499, CL, CL], ['Celle, chiesa di San Michele', 2459, -996, CL, CL], ['Celle, stazione', 2365, -557, CL, CL], ['Piani di Celle, farmacia', 2996, -903, 'Piani di Celle', CL], ['Piani di Celle, lungomare Russo', 3049, -775, 'Piani di Celle', CL],
  ['Sanda, via Sanda', 1140, -2660, 'Sanda', CL], ['Pecorile, via Pecorile', 1297, -285, 'Pecorile', CL], ['Cassisi, casa fortezza', 1779, -748, 'Cassisi', CL], ['Celle, via Natta', 3461, -1265, 'Natta', CL], ['Celle, via Ravezza', 2441, -1333, 'Ravezza', CL],
  ['Celle, via alla Costa', 2690, -1500, 'Costa', CL], ['Varazze, piazza Vittorio Veneto', 4604, -2243, 'Varazze', 'Varazze'], ['Castagnabuona', 3354, -2336, 'Castagnabuona', 'Varazze'], ['Valleggia', -6751, 6100, 'Valleggia', 'Quiliano'], ['Pilalunga', -6661, 5352, 'Pilalunga', 'Quiliano'],
];
const dove = (x, z) => { const q = zoneAt(Z, x, z); return q ? [q.name, q.town || q.name] : ['', '']; };
let no = 0;
for (const [posto, x, z, zona, com] of PUNTI) { const [a, b] = dove(x, z); if ((zona && a !== zona) || b !== com) { no++; console.log('NO  ' + posto + ': ' + a + ', ' + b + ' invece di ' + zona + ', ' + com); } }
// ogni centro deve stare nella sua zona e nel suo comune; nessun nome doppio
const nomi = new Set(); let centri = 0;
for (const q of Z) {
  if (nomi.has(q.n)) { no++; console.log('NO  nome doppio: ' + q.n); } nomi.add(q.n);
  if (q.e !== undefined) continue; centri++; const [a] = dove(q.x, q.z);
  if (a !== q.n && !(q.n === S && a === 'Centro')) { no++; console.log('NO  il centro di ' + q.n + ' cade in ' + a); }
}
console.log((PUNTI.length + centri - no) + ' giusti su ' + (PUNTI.length + centri) + ' (' + PUNTI.length + ' punti, ' + centri + ' centri)');
let t = performance.now(); for (let i = 0; i < 1e5; i++) zoneAt(Z, -6800 + (i * 7919) % 11600, -2800 + (i * 104729) % 9000); console.log('zoneAt: ' + ((performance.now() - t) / 100).toFixed(2) + ' µs a chiamata');
if (process.argv.includes('--nomi')) {
  // dove c'è solo il comune, la frazione più vicina entro 500 m: una gara «da Savona a Savona» non dice niente
  const vicino = (x, z) => { const [a, b] = dove(x, z); if (a !== b) return a; let n = a, d = 500; for (const q of Z) if (q.r && q.c === b) for (const p of q.p) for (let i = 0; i < p.length; i += 2) { const e = Math.hypot(p[i] - x, p[i + 1] - z); if (e < d) { d = e; n = q.n; } } return n; };
  const A = leggi('data/attivita.json'), B = leggi('data/barche.json'), dice = (a, b) => { if (a !== b) console.log('  ' + a + ' -> ' + b); return b; };
  for (const r of A.races) {
    const [px, pz] = r.cp[r.cp.length - 1], nome = r.a10 ? (x, z) => dove(x, z)[1] : vicino, da = nome(r.x, r.z), al = nome(px, pz), testa = r.n.slice(0, r.n.length - (r.from && r.to && r.from !== r.to ? r.from + ' – ' + r.to : r.from || r.to).length);
    r.from = da; r.to = al; r.n = dice(r.n, testa + (da !== al ? da + ' – ' + al : da));
  }
  A.fence.zone = dice(A.fence.zone, dove(A.fence.x, A.fence.z)[0]);
  for (const p of B.ports) p.zone = dice(p.zone, dove(p.x, p.z)[1]);
  if (B.plane) B.plane.zone = dice(B.plane.zone, dove(B.plane.x, B.plane.z)[0]);
  fs.writeFileSync(path.join(root, 'data/attivita.json'), JSON.stringify(A)); fs.writeFileSync(path.join(root, 'data/barche.json'), JSON.stringify(B));
}
process.exit(no ? 1 : 0);
