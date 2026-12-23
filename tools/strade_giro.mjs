// giro/strade.json: le strade percorribili in auto per la pagina giro/auto.html, dalla rete del gioco (data/net.json).
// Uso: node tools/strade_giro.mjs. Un tratto: [nodo a, nodo b, nome, senso unico (1 = da a verso b, -1 = al contrario), solo passaggio (gallerie), zona, [x, z, ...]]
import fs from 'node:fs';
const j = JSON.parse(fs.readFileSync('data/net.json'));
const ZONE = ['Albisole', 'Celle', 'Savona'], zona = (x) => x > 1050 ? 1 : x > -1750 ? 0 : 2;
const E = [], nomi = [''], idx = new Map([['', 0]]), nodo = new Map(), N = []; let km = [0, 0, 0];
const nd = (i) => { if (!nodo.has(i)) { nodo.set(i, N.length); N.push(i); } return nodo.get(i); };
for (const [a, b, ni, rank, , ow, , f, , P] of j.edges) {
  if (rank < 3 || rank >= 10 || f & (8 | 64) || P.length < 6) continue;   // niente sterrati, autostrada, private, parcheggi
  const L = []; for (let i = 0; i < P.length; i += 3) { const x = Math.round(P[i] * 2) / 2, z = Math.round(P[i + 1] * 2) / 2, n = L.length; if (n && L[n - 2] === x && L[n - 1] === z) continue; L.push(x, z); } if (L.length < 4) continue;
  const m = Math.floor(L.length / 4) * 2, zo = zona(L[m]);
  const nome = j.names[ni]; if (!idx.has(nome)) { idx.set(nome, nomi.length); nomi.push(nome); }
  let l = 0; for (let i = 2; i < L.length; i += 2) l += Math.hypot(L[i] - L[i - 2], L[i + 1] - L[i - 1]); const g = f & 2 ? 1 : 0; if (!g) km[zo] += l;
  E.push([nd(a), nd(b), idx.get(nome), ow || 0, g, zo, L]);
}
fs.writeFileSync('giro/strade.json', JSON.stringify({ v: 1, zone: ZONE, nomi, n: N.length, e: E }));
console.log(E.length, 'tratti,', N.length, 'incroci, km per zona', km.map((k) => (k / 1000).toFixed(1)).join(' / '), Math.round(fs.statSync('giro/strade.json').size / 1024) + ' KB');
