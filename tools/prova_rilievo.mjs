// Prova di giro/rilievo.js: un'auto finta segue le indicazioni col GPS che sbaglia, e si conta quanta strada serve per riprendere una zona.
// Uso: node tools/prova_rilievo.mjs <zona 0-2> <x> <z> [km al massimo] [errore GPS in metri]
import fs from 'node:fs'; import { Rilievo } from '../giro/rilievo.js';
const [zo = '0', x0 = '-1109', z0 = '1603', km = '60', err = '4'] = process.argv.slice(2), R = new Rilievo(JSON.parse(fs.readFileSync('giro/strade.json'))); R.cerca = new Set([+zo]);
let s = 7; const c = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5; let ex = 0, ez = 0, e0 = R.E.filter((e) => e.zo === +zo && !e.iso && !e.ow).sort((a, b) => Math.hypot(a.L[0] - x0, a.L[1] - z0) - Math.hypot(b.L[0] - x0, b.L[1] - z0))[0], p = { t: e0.i * 2, s: 0 }, t = p.t, m = p.s, tot = 0, ora = 0, sv = 0, inv = 0, persi = 0, lento = 0; const v = 7;
const iso = R.E.filter((e) => e.iso && !e.g); console.log('fuori dal percorso', iso.length, 'tratti,', (iso.reduce((a, e) => a + e.l, 0) / 1000).toFixed(1), 'km:', [...new Set(iso.map((e) => e.n || '-'))].slice(0, 10).join(', ')); R.piano = null; const segni = [];
while (tot < km * 1000) {
  const e = R.E[t >> 1], [x, z, d] = R.a(e, t & 1 ? e.l - m : m), dir = (d + (t & 1 ? 180 : 0)) % 360; ex = ex * 0.9 + c() * err; ez = ez * 0.9 + c() * err; R.passa(x + ex, z + ez, dir); const a = performance.now(); R.segui(x + ex, z + ez, dir, ora); lento = Math.max(lento, performance.now() - a);
  if (!R.piano) { console.log('piano finito a', (tot / 1000).toFixed(1), 'km'); break; }
  m += v; tot += v; ora += 1000; if (m > e.l) { m -= e.l; const T = R.piano.T, i = T.indexOf(t, Math.max(0, R.piano.i - 1)), U = R.usc[R.capo(t)]; let q = i >= 0 ? T[i + 1] : undefined; if (q === undefined || !U.includes(q)) { persi++; q = U.find((k) => k >> 1 !== t >> 1) ?? U[0]; } if (q === undefined) { console.log('fondo cieco a senso unico', e.n); break; } if (q >> 1 === t >> 1) inv++; t = q; }
  if (Math.floor(tot / 5000) > segni.length) { const [f, g] = R.conto(+zo); segni.push(Math.round(100 * f / g)); }
}
const [f, g] = R.conto(+zo); console.log(`zona ${R.zone[zo]}: ${(f / 1000).toFixed(1)} km su ${(g / 1000).toFixed(1)} ripresi (${Math.round(100 * f / g)} %) guidando ${(tot / 1000).toFixed(1)} km; inversioni ${inv}, scelte senza piano ${persi}, calcolo più lento ${lento.toFixed(0)} ms; ogni 5 km: ${segni.join(' ')}`);
const Q = R.E.filter((e) => R.manca(e)); console.log('mancano', Q.length, 'tratti,', (Q.reduce((a, e) => a + e.l, 0) / 1000).toFixed(1), 'km:', [...new Set(Q.map((e) => e.n || '(senza nome)'))].slice(0, 12).join(', '));
