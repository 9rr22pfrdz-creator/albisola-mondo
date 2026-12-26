// Il mondo del gioco senza browser (gt60): js/world.js e js/car.js veri, con quote e collisioni di tutti i riquadri, per le
// prove automatiche (tools/ponti.mjs). Niente disegno: le geometrie si buttano appena fatte.
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const V3 = pathToFileURL(path.join(root, 'vendor/three.module.min.js')).href;
registerHooks({ resolve: (s, c, n) => s === 'three' ? { url: V3, format: 'module', shortCircuit: true } : n(s, c), load: (u, c, n) => n(u, u.startsWith('file:') && /\/(js|vendor)\//.test(u) ? { ...c, format: 'module' } : c) });
const ctx = () => new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? (t) => ({ width: String(t).length * 30, actualBoundingBoxAscent: 40, actualBoundingBoxDescent: 10 }) : k === 'getImageData' || k === 'createImageData' ? (a, b, c, d) => ({ data: new Uint8ClampedArray(4 * Math.max(1, (c || a) * (d || b))) }) : /Gradient/.test(String(k)) ? () => ({ addColorStop() { } }) : () => { }, set: (o, k, v) => (o[k] = v, true) });
globalThis.document = { createElement: () => { const c = ctx(); return { width: 1, height: 1, style: {}, getContext: () => c, addEventListener() { } }; }, createElementNS: () => ({ style: {}, addEventListener() { }, set src(v) { }, removeEventListener() { } }) };
globalThis.window = globalThis; globalThis.self = globalThis; globalThis.Image = class { addEventListener() { } }; globalThis.location = { search: '' };
globalThis.localStorage = { getItem: () => null, setItem() { } }; try { globalThis.navigator = { userAgent: 'x' }; } catch { /* c'è già */ }
const w0 = console.warn; console.warn = () => { };
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1];   // la stessa versione dei moduli del gioco, se no node li carica due volte
const js = (f) => import(pathToFileURL(path.join(root, 'js', f)).href + VER);
const THREE = await import('three'), { World, makeTextures, makeMaterials } = await js('world.js'), { Car } = await js('car.js'), { specOf, VEH, VEHICLES } = await js('vehicles.js');
console.warn = w0;
export { THREE, Car, specOf, VEH, VEHICLES };
export function apri(dir = path.join(root, 'data')) {
  const J = (f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f))); } catch (e) { if (f === 'scale.json' || f === 'garages.json') return undefined; throw e; } };
  const meta = J('meta.json'), T = makeTextures(), M = makeMaterials(T, new THREE.Texture(), new THREE.Texture());
  const world = new World(new THREE.Scene(), meta, J('far.json'), M, { nearR: 420, doors: J('negozi.json'), scale: J('scale.json'), gars: J('garages.json') }), dec = new Map();
  const carica = (i, j) => {
    const k = i + '_' + j; if (world.tiles.has(k) || !world.exists.has(k)) return world.tiles.get(k) || null;
    const d = J('t/' + k + '.json'); dec.set(k, d.dec); world.build({ d, im: { width: 512, height: 512 }, k, i, j }); const t = world.tiles.get(k);
    t.im = null; if (fuori.tieni) return t; t.group.traverse((o) => o.geometry && o.geometry.dispose()); t.group.clear(); return t;
  };
  const fuori = { tieni: false, world, meta, J, dec, carica, attorno: (x, z, r = 1) => { const a = Math.floor((x - meta.x0) / meta.tile), b = Math.floor((z - meta.z0) / meta.tile); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) carica(a + i, b + j); }, tutto: () => { for (const [i, j] of meta.tiles) carica(i, j); } }; return fuori;   // tieni: le forme disegnate restano (gt71: chi vola urta quelle)
}
