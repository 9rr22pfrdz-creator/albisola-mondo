// Elenco delle officine e dei gommisti col portone aperto, per le icone della minimappa e della mappa grande.
// Usa la stessa regola del gioco (js/garages.js) sui riquadri di data/t, così le icone stanno dove ci sono le porte.
// Uso: node tools/garages.mjs   (scrive data/garages.json; va rifatto quando cambiano i riquadri o la regola)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { findGarages } = await import(pathToFileURL(path.join(root, 'js/garages.js')).href);
const meta = JSON.parse(fs.readFileSync(path.join(root, 'data/meta.json')));
const out = [];
for (const f of fs.readdirSync(path.join(root, 'data/t')).sort()) {
  if (!f.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(root, 'data/t', f)));
  for (const g of findGarages(d, meta.gs)) out.push([+(g.x + g.ox * 1.5).toFixed(1), +(g.z + g.oz * 1.5).toFixed(1), g.kind === 'tyres' ? 1 : 0, g.name, +g.a.toFixed(3)]);
}
fs.writeFileSync(path.join(root, 'data/garages.json'), JSON.stringify(out));
console.log(out.length + ' officine in data/garages.json');
