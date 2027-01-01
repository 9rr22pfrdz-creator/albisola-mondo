// Insegne, tende e vetrine dei negozi.
// Ogni negozio con un nome (inventato, tools/nomi.mjs) ha la sua insegna: il tipo di attività decide la "famiglia" (caratteri, colori,
// forme tipiche), il singolo negozio varia dentro la famiglia con scelte casuali ma fisse (stesso negozio, stessa insegna).
// Dove il negozio non c'è (gt62) stanno serrande, portoni, finestre con l'inferriata, garage e muro rivestito; qualche bottega senza
// nome solo fra altri negozi. La merce in vetrina dipende dal mestiere (CELLE).
// Tutto è disegnato in codice: nessun logo, solo testo e simboli generici (croce verde, T).
import * as THREE from 'three';
import { solida } from './solida.js?v=gt101';
import { glow } from './daynight.js?v=gt101';

// ---------------------------------------------------------------- caratteri (liberi, in fonts/)
export const SIGN_FONTS = [
  ['Abril Fatface', 'abrilfatface', 400], ['Alfa Slab One', 'alfaslabone', 400], ['Bebas Neue', 'bebasneue', 400], ['Caveat', 'caveat', 700],
  ['Cinzel', 'cinzel', 700], ['Cormorant Garamond', 'cormorantgaramond', 600], ['Dancing Script', 'dancingscript', 700], ['Fredoka', 'fredoka', 600],
  ['Lobster', 'lobster', 400], ['Montserrat', 'montserrat', 700], ['Oswald', 'oswald', 600], ['Pacifico', 'pacifico', 400],
  ['Playfair Display', 'playfairdisplay', 700], ['Roboto Condensed', 'robotocondensed', 700]];
export function loadSignFonts(base = 'fonts/') {
  if (typeof FontFace === 'undefined' || !document.fonts) return Promise.resolve();
  return Promise.allSettled(SIGN_FONTS.map(([fam, file, w]) => new FontFace(fam, `url(${base}${file}.woff2)`, { weight: String(w) }).load().then(f => document.fonts.add(f))));
}
// k: corpo rispetto all'altezza dell'insegna; up: solo maiuscole; low: mai tutto maiuscolo
const FONT = {
  'Abril Fatface': { k: .58 }, 'Alfa Slab One': { k: .5 }, 'Bebas Neue': { k: .76, up: 1 }, 'Caveat': { k: .74, low: 1 }, 'Cinzel': { k: .52, up: 1 },
  'Cormorant Garamond': { k: .7 }, 'Dancing Script': { k: .68, low: 1 }, 'Fredoka': { k: .56 }, 'Lobster': { k: .62, low: 1 }, 'Montserrat': { k: .5 },
  'Oswald': { k: .58 }, 'Pacifico': { k: .5, low: 1 }, 'Playfair Display': { k: .56 }, 'Roboto Condensed': { k: .56 } };
const FW = Object.fromEntries(SIGN_FONTS.map(([f, , w]) => [f, w]));
const fontStr = (f, px) => `${FW[f] || 700} ${px}px "${f}", Helvetica, Arial, sans-serif`;

// ---------------------------------------------------------------- caso fisso
export function hs(...a) {
  const s = a.join('|'); let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const pk = (list, u) => list[Math.min(list.length - 1, Math.floor(u * list.length))];
function wpk(pairs, u) { let tot = 0; for (const p of pairs) tot += p[1]; let x = u * tot; for (const p of pairs) { x -= p[1]; if (x < 0) return p[0]; } return pairs[pairs.length - 1][0]; }
function rng(seed) { let a = Math.floor(seed * 4294967296) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- colori
function rgb(c) { if (typeof c === 'number') return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; const s = String(c).replace('#', ''); const n = parseInt(s.length === 3 ? s.replace(/(.)/g, '$1$1') : s, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const lum = (c) => { const [r, g, b] = rgb(c); return r * .3 + g * .59 + b * .11; };
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
const shade = (c, k) => { const [r, g, b] = rgb(c); return k >= 1 ? hex(r + (255 - r) * (k - 1), g + (255 - g) * (k - 1), b + (255 - b) * (k - 1)) : hex(r * k, g * k, b * k); };
const fade = (c, t) => { const l = lum(c); return mix(mix(c, hex(l, l, l), t * .7), '#d8d4c8', t * .45); };   // colore sbiadito dal sole
const sat = (c) => { const [r, g, b] = rgb(c); return Math.max(r, g, b) - Math.min(r, g, b); };
const s2l = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lin = (c) => rgb(c).map(s2l);
const toInt = (c) => { const [r, g, b] = rgb(c); return (r << 16) | (g << 8) | b; };

// ---------------------------------------------------------------- famiglie di stile
// pal: [fondo, scritta]; types: forme tipiche con peso; awn: quanto spesso c'è la tenda; cells: vetrine dell'atlante [riga, colonna]
const WOODS = ['#6a4a32', '#2c4a3a', '#5e2328', '#22384e', '#3a2a20'];
const FRAMES = ['#33373b', '#33373b', '#8d9296', '#8d9296', '#dedbd2', '#6a4a32', '#2c4a3a', '#1e1e1e', '#5e2328'];
const AWNC = ['#2f6d4f', '#7a2430', '#1d3557', '#e6dcc0', '#c9962e', '#b5502f', '#6b6f73', '#b3332e', '#d9742c', '#3f7f78', '#8a5a2b', '#efe9dc', '#d98a3c', '#e2b65a', '#2f62a0', '#cfbb94', '#8c2f3a', '#e6dcc4'];
const SERR = ['#8f9396', '#8f9396', '#b9b4a6', '#3f6b4c', '#2f5a43', '#8a7458', '#b3a184', '#5f7788', '#74504a', '#d8cfb8', '#a3a5a4'];   // (gt62) serrande verniciate
const SHOPCELLS = [[9, 0], [9, 1], [9, 2], [9, 4]];
// vetrine dell'atlante per mestiere (tools/atlas.py): la prima è la campata della porta; chi non c'è prende quelle della famiglia
const ABITI = [[13, 2]], SCARPE = [[13, 6]], FRUTTA = [[13, 3]], PANE = [[13, 4]], CARNE = [[11, 7]], CAPELLI = [[13, 5]], FARMA = [[13, 7]], FOGLI = [[14, 1]], VASI = [[14, 2], [15, 0]], ATTREZZI = [[14, 3], [9, 5]], FIORI = [[14, 4]], LIBRI = [[14, 5]], OBLO = [[14, 7]], STUDIO = [[15, 2], [11, 6]];
const CELLE = { clothes: ABITI, boutique: ABITI, fabric: ABITI, tailor: ABITI, sewing: ABITI, baby_goods: ABITI, sports: ABITI, outdoor: ABITI, shoes: SCARPE, bag: SCARPE, leather: SCARPE, jewelry: SCARPE, optician: SCARPE, watchmaker: SCARPE, watches: SCARPE, fashion_accessories: SCARPE, perfumery: FARMA,
  greengrocer: FRUTTA, farm: FRUTTA, bakery: PANE, pastry: PANE, pasta: PANE, confectionery: PANE, chocolate: PANE, butcher: CARNE, deli: CARNE, cheese: CARNE, dairy: CARNE, seafood: CARNE, convenience: [[13, 3], [13, 4], [13, 6]], wine: [[14, 2]], alcohol: [[14, 2]], beverages: [[14, 2]], coffee: PANE, coffee_roasting: PANE, tea: PANE, spices: PANE, health_food: FARMA,
  hairdresser: CAPELLI, beauty: [[13, 5], [11, 6]], tattoo: [[11, 6], [13, 5]], massage: [[11, 6]], cosmetics: FARMA, pet_grooming: CAPELLI, chemist: FARMA, pharmacy: FARMA, medical_supply: FARMA, estate_agent: FOGLI, travel_agency: FOGLI, employment_agency: FOGLI,
  books: LIBRI, stationery: LIBRI, newsagent: LIBRI, copyshop: LIBRI, library: LIBRI, art: VASI, pottery: VASI, antiques: VASI, gift: VASI, frame: VASI, craft: VASI, handicraft: VASI, houseware: VASI, florist: FIORI, garden_centre: FIORI, hardware: ATTREZZI, doityourself: ATTREZZI, paint: ATTREZZI, bicycle: ATTREZZI, car_parts: ATTREZZI, key_cutter: ATTREZZI, electrical: ATTREZZI, variety_store: [[9, 0], [9, 4], [14, 3]],
  laundry: OBLO, dry_cleaning: OBLO, clinic: STUDIO, dentist: STUDIO, doctors: STUDIO, veterinary: STUDIO, tobacco: [[9, 1], [14, 5]] };
const FAM = {
  bar: { fonts: ['Lobster', 'Pacifico', 'Playfair Display', 'Oswald', 'Abril Fatface', 'Bebas Neue', 'Fredoka'],
    pal: [['#efe6d0', '#4a2c1a'], ['#1f4d3a', '#f1e7cc'], ['#6e1f26', '#f3e9d2'], ['#1b1b1b', '#d9b45a'], ['#1d3557', '#ffffff'], ['#b5502f', '#f6ecd6'], ['#ffffff', '#b3261e'], ['#3a2a20', '#e9d8a6']],
    types: [['tenda', 3], ['fascia', 3], ['lettere', 2], ['luce', 1], ['lavagna', 1], ['legno', 1]], awn: .7, cells: [[12, 0], [12, 1], [12, 2], [12, 3], [12, 5], [9, 4]], cells2: [[12, 2], [12, 0]],
    flag: ['BAR', .18], span: .3, glass: .25, frames: ['#3a2a20', '#33373b', '#2c4a3a', '#6a4a32', '#1e1e1e', '#5e2328'] },
  gel: { fonts: ['Fredoka', 'Pacifico', 'Lobster', 'Montserrat', 'Dancing Script'],
    pal: [['#f7d6e0', '#a3305a'], ['#cfeee4', '#1f6f5c'], ['#fff4c9', '#c2571a'], ['#ffffff', '#e0559a'], ['#bfe3f5', '#1d4e89'], ['#f2a65a', '#ffffff']],
    types: [['fascia', 3], ['luce', 2], ['tenda', 3], ['lettere', 1], ['pill', 2]], awn: .65, cells: [[12, 2], [12, 0], [9, 4], [9, 1]], cells2: [[12, 2]], flag: ['GELATI', .3], span: .2, glass: .2, frames: ['#dedbd2', '#8d9296', '#33373b'] },
  rist: { fonts: ['Playfair Display', 'Lobster', 'Cormorant Garamond', 'Abril Fatface', 'Dancing Script', 'Cinzel', 'Alfa Slab One'],
    pal: [['#6e1f26', '#f3e9d2'], ['#1f4d3a', '#d9b45a'], ['#efe6d0', '#7a1f1f'], ['#1b1b1b', '#ffffff'], ['#c9962e', '#3a2412'], ['#3a2a20', '#e9d8a6'], ['#f4efe2', '#1f4d3a'], ['#22384e', '#f1e7cc']],
    types: [['tenda', 3], ['legno', 2], ['fascia', 2], ['lettere', 3], ['lavagna', 1], ['nero', 1]], awn: .6, cells: [[12, 1], [12, 3], [12, 4], [12, 5], [12, 0], [15, 0]], cells2: [[12, 5], [12, 4]],
    flag: ['', .0], span: .4, glass: .3, frames: WOODS },
  pizza: { fonts: ['Alfa Slab One', 'Lobster', 'Oswald', 'Pacifico', 'Abril Fatface', 'Bebas Neue'],
    pal: [['#b3261e', '#ffffff'], ['#ffffff', '#b3261e'], ['#1f6f3a', '#ffffff'], ['#f2c14e', '#7a1f1f'], ['#1b1b1b', '#f2c14e'], ['#efe6d0', '#1f6f3a']],
    types: [['fascia', 4], ['luce', 3], ['tenda', 2], ['lettere', 1]], awn: .45, cells: [[12, 0], [12, 3], [9, 4], [9, 1], [12, 1]], cells2: [[12, 2]], flag: ['PIZZA', .22], span: .25, glass: .15, frames: FRAMES },
  cibo: { fonts: ['Oswald', 'Alfa Slab One', 'Montserrat', 'Lobster', 'Bebas Neue', 'Fredoka', 'Playfair Display'],
    pal: [['#ffffff', '#b3261e'], ['#b3261e', '#ffffff'], ['#2f7d4f', '#ffffff'], ['#e8c13a', '#7a1f1f'], ['#f1ead6', '#2f6d4f'], ['#d9742c', '#ffffff'], ['#6b4226', '#f3e3c0'], ['#f6efe0', '#6b4226']],
    types: [['fascia', 5], ['luce', 2], ['tenda', 2], ['lettere', 1], ['legno', 1]], awn: .45, cells: [[13, 4], [13, 3], [11, 7]], flag: ['', 0], span: .2, glass: .1, frames: FRAMES },
  super: { fonts: ['Montserrat', 'Oswald', 'Alfa Slab One', 'Bebas Neue', 'Roboto Condensed'],
    pal: [['#c8102e', '#ffffff'], ['#ffffff', '#c8102e'], ['#1f5fa8', '#ffffff'], ['#f2c400', '#1b1b1b'], ['#2f8f3a', '#ffffff'], ['#e2571a', '#ffffff']],
    types: [['luce', 5], ['fascia', 3]], awn: .05, cells: [[15, 5]], cells2: [[15, 5], [13, 3]], flag: ['', 0], span: .9, glass: 0, frames: ['#8d9296', '#33373b', '#dedbd2'], full: .8 },
  moda: { fonts: ['Cormorant Garamond', 'Cinzel', 'Montserrat', 'Playfair Display', 'Bebas Neue', 'Dancing Script'],
    pal: [['#141414', '#ffffff'], ['#ffffff', '#141414'], ['#141414', '#c9a857'], ['#b9ada0', '#ffffff'], ['#e7d3cf', '#3a2a2a'], ['#1d2a44', '#ffffff'], ['#f2ecdf', '#1b1b1b'], ['#5a1f2e', '#f0e2c8']],
    types: [['lettere', 4], ['nero', 2], ['fascia', 3], ['luce', 1], ['vetro', 1]], awn: .22, cells: [[13, 2], [13, 6]], flag: ['', 0], span: .3, glass: .2, frames: ['#1e1e1e', '#33373b', '#dedbd2', '#8d9296', '#6a4a32'], space: 1 },
  cura: { fonts: ['Dancing Script', 'Pacifico', 'Montserrat', 'Cormorant Garamond', 'Fredoka', 'Bebas Neue'],
    pal: [['#141414', '#f2a7c0'], ['#ffffff', '#7a2f8a'], ['#b0306a', '#ffffff'], ['#1f8a9e', '#ffffff'], ['#d9cdea', '#4a2a6a'], ['#141414', '#c9a857'], ['#f6e8ee', '#8a2f5a'], ['#2a2a2a', '#ffffff']],
    types: [['fascia', 4], ['lettere', 3], ['luce', 2], ['vetro', 1], ['pill', 1]], awn: .15, cells: [[13, 5]], flag: ['', 0], span: .1, glass: .3, frames: ['#33373b', '#dedbd2', '#8d9296', '#1e1e1e'] },
  farm: { fonts: ['Montserrat', 'Roboto Condensed', 'Oswald', 'Fredoka'],
    pal: [['#ffffff', '#1f8f4a'], ['#1f8f4a', '#ffffff'], ['#eef6ef', '#17703a'], ['#17703a', '#ffffff']],
    types: [['luce', 4], ['fascia', 3], ['lettere', 2]], awn: .12, cells: [[13, 7]], flag: ['+', .95], span: .45, glass: 0, frames: ['#8d9296', '#dedbd2', '#33373b', '#1f6f3a'], up: .8 },
  salute: { fonts: ['Montserrat', 'Roboto Condensed', 'Oswald', 'Cormorant Garamond'],
    pal: [['#ffffff', '#1f5fa8'], ['#dbe9f4', '#1d3557'], ['#1f5fa8', '#ffffff'], ['#ffffff', '#1f8f6a'], ['#e9eef0', '#33373b']],
    types: [['fascia', 3], ['targa', 3], ['lettere', 2], ['luce', 1], ['metal', 1]], awn: .03, cells: [[15, 2], [11, 6]], flag: ['', 0], span: .15, glass: .1, frames: ['#8d9296', '#dedbd2', '#33373b'] },
  tab: { fonts: ['Roboto Condensed', 'Oswald', 'Bebas Neue', 'Montserrat'],
    pal: [['#1b2a4a', '#ffffff'], ['#141414', '#ffffff'], ['#16305a', '#f0d24a'], ['#ffffff', '#1b2a4a'], ['#7a1f1f', '#ffffff']],
    types: [['fascia', 5], ['luce', 2], ['tenda', 1]], awn: .25, cells: [[9, 1], [14, 5], [15, 7]], flag: ['T', .9], span: .05, glass: 0, frames: FRAMES, up: .7 },
  uff: { fonts: ['Roboto Condensed', 'Montserrat', 'Cinzel', 'Cormorant Garamond', 'Oswald', 'Playfair Display'],
    pal: [['#1d3557', '#ffffff'], ['#ffffff', '#1d3557'], ['#5a6066', '#ffffff'], ['#c9ccd0', '#22262a'], ['#1f4d3a', '#ffffff'], ['#5e1f2a', '#ffffff'], ['#f4f4f0', '#5a6066'], ['#22262a', '#d9d9d9']],
    types: [['fascia', 4], ['lettere', 2], ['metal', 2], ['targa', 3], ['luce', 1]], awn: .02, cells: [[15, 2], [14, 1], [11, 6]], flag: ['', 0], span: .2, glass: .15, frames: ['#8d9296', '#33373b', '#dedbd2'] },
  banca: { fonts: ['Montserrat', 'Roboto Condensed', 'Cinzel', 'Oswald'],
    pal: [['#1d3557', '#ffffff'], ['#ffffff', '#1d3557'], ['#0f5e4a', '#ffffff'], ['#7a1f2a', '#ffffff'], ['#22262a', '#ffffff'], ['#f2c400', '#1d3557'], ['#ffffff', '#c8102e']],
    types: [['luce', 3], ['lettere', 3], ['fascia', 3], ['metal', 1]], awn: 0, cells: [[15, 1]], cells2: [[11, 6], [15, 2]], flag: ['', 0], span: .6, glass: 0, frames: ['#8d9296', '#33373b'] },
  casa: { fonts: ['Oswald', 'Roboto Condensed', 'Alfa Slab One', 'Bebas Neue', 'Montserrat', 'Fredoka', 'Playfair Display'],
    pal: [['#2b5c9e', '#ffffff'], ['#b3261e', '#ffffff'], ['#f2c400', '#1b1b1b'], ['#ffffff', '#2b5c9e'], ['#2f7d4f', '#ffffff'], ['#d9742c', '#ffffff'], ['#5a6066', '#ffffff'], ['#ffffff', '#b3261e'], ['#f1ead6', '#33373b'], ['#3f7f78', '#ffffff']],
    types: [['fascia', 5], ['luce', 2], ['lettere', 2], ['tenda', 1]], awn: .22, cells: SHOPCELLS, flag: ['', 0], span: .25, glass: .1, frames: FRAMES },
  arte: { fonts: ['Cormorant Garamond', 'Playfair Display', 'Cinzel', 'Dancing Script', 'Abril Fatface'],
    pal: [['#f1ead6', '#22384e'], ['#22384e', '#f1ead6'], ['#b5502f', '#f6ecd6'], ['#3a2a20', '#e9d8a6'], ['#ffffff', '#1d6fa8'], ['#1d6fa8', '#ffffff'], ['#2c4a3a', '#f1e7cc']],
    types: [['fascia', 3], ['lettere', 3], ['legno', 2], ['targa', 1]], awn: .18, cells: [[14, 2], [15, 0], [15, 7], [9, 1]], flag: ['', 0], span: .2, glass: .2, frames: WOODS },
  auto: { fonts: ['Bebas Neue', 'Oswald', 'Alfa Slab One', 'Roboto Condensed', 'Montserrat'],
    pal: [['#c8102e', '#ffffff'], ['#1f5fa8', '#ffffff'], ['#f2c400', '#1b1b1b'], ['#141414', '#f2c400'], ['#ffffff', '#c8102e'], ['#5a6066', '#ffffff'], ['#ffffff', '#1f5fa8']],
    types: [['fascia', 5], ['luce', 3]], awn: 0, cells: [[15, 4], [14, 3]], cells2: [[9, 5], [15, 4]], flag: ['', 0], span: .7, glass: 0, frames: ['#8d9296', '#33373b'], full: .7, up: .7 },
  hotel: { fonts: ['Cinzel', 'Playfair Display', 'Cormorant Garamond', 'Montserrat', 'Abril Fatface'],
    pal: [['#1d3557', '#d9b45a'], ['#ffffff', '#1d3557'], ['#5e1f2a', '#e9d8a6'], ['#efe6d0', '#4a2c1a'], ['#141414', '#ffffff']],
    types: [['lettere', 5], ['fascia', 2], ['luce', 1]], awn: .2, cells: [[12, 0], [9, 4]], flag: ['HOTEL', .45], span: .4, glass: 0, frames: WOODS, up: .6 },
  armi: { fonts: ['Alfa Slab One', 'Oswald', 'Bebas Neue', 'Roboto Condensed'],   // armerie (inventate, gt44): verde caccia, nero e ottone
    pal: [['#1f2a20', '#e8dcc0'], ['#141414', '#d9b45a'], ['#3b4a2a', '#f2ead6'], ['#5e1f1f', '#f3e9d2'], ['#e8dcc0', '#1f2a20']],
    types: [['fascia', 5], ['luce', 3]], awn: 0, cells: [[15, 2], [11, 6]], flag: ['', 0], span: .3, glass: .1, frames: ['#33373b', '#2c4a3a', '#1e1e1e'] },
  cult: { fonts: ['Cinzel', 'Playfair Display', 'Cormorant Garamond', 'Bebas Neue', 'Abril Fatface'],
    pal: [['#6e1f26', '#e9d8a6'], ['#141414', '#ffffff'], ['#d9d2c0', '#2a2622'], ['#22384e', '#f1e7cc']],
    types: [['lettere', 5], ['fascia', 2]], awn: 0, cells: SHOPCELLS, flag: ['', 0], span: .3, glass: 0, frames: FRAMES, up: .6 },
};
const KF = {};
const fam = (f, list) => list.split(' ').forEach(k => { KF[k] = f; });
fam('bar', 'cafe bar pub coffee pastry tea'); fam('gel', 'ice_cream'); fam('rist', 'restaurant'); fam('pizza', 'pizzeria fast_food');
fam('cibo', 'bakery butcher greengrocer seafood deli convenience dairy pasta cheese wine farm confectionery chocolate coffee_roasting alcohol beverages spices health_food frozen_food');
fam('super', 'supermarket department_store mall wholesale');
fam('moda', 'clothes shoes jewelry boutique bag optician perfumery fabric leather sports baby_goods tailor sewing watchmaker watches fashion_accessories outdoor');
fam('cura', 'hairdresser beauty tattoo cosmetics pet_grooming massage');
fam('farm', 'pharmacy'); fam('salute', 'clinic dentist doctors veterinary medical_supply physician hearing_aids');
fam('tab', 'tobacco newsagent kiosk e-cigarette ticket lottery betting bureau_de_change');
fam('uff', 'estate_agent insurance travel_agency funeral_directors money_lender association government surveyor architect tax employment_agency advertising_agency political_party company accountant notary lawyer energy_supplier property_management union ngo foundation research newspaper administrative educational_institution religion engineer harbour_master shipping_agent wedding_planner telecommunication driving_school');
fam('banca', 'bank post_office'); fam('auto', 'car car_repair motorcycle tyres car_parts fuel boat');
fam('arte', 'pottery art frame books craft handicraft photo photographer musical_instrument music antiques collector second_hand florist bookbinder stonemason gift');
fam('hotel', 'hotel guest_house hostel'); fam('armi', 'armeria weapons hunting'); fam('cult', 'cinema theatre museum library');
// parola del mestiere, per i negozi mappati senza nome e per le insegne generiche
const LABEL = { armeria: 'Armeria', pharmacy: 'Farmacia', tobacco: 'Tabacchi', bakery: 'Panificio', hairdresser: 'Parrucchiere', bank: 'Banca', newsagent: 'Edicola', kiosk: 'Edicola', cafe: 'Bar', bar: 'Bar', pub: 'Pub',
  restaurant: 'Ristorante', ice_cream: 'Gelateria', pizzeria: 'Pizzeria', fast_food: 'Tavola calda', clothes: 'Abbigliamento', shoes: 'Calzature', butcher: 'Macelleria', greengrocer: 'Frutta e Verdura',
  seafood: 'Pescheria', florist: 'Fiori', optician: 'Ottica', jewelry: 'Gioielleria', hardware: 'Ferramenta', laundry: 'Lavanderia', dry_cleaning: 'Lavasecco', books: 'Libreria', stationery: 'Cartoleria',
  beauty: 'Estetica', convenience: 'Alimentari', supermarket: 'Supermercato', pastry: 'Pasticceria', wine: 'Enoteca', car_repair: 'Autofficina', car: 'Automobili', estate_agent: 'Immobiliare',
  insurance: 'Assicurazioni', travel_agency: 'Viaggi', pet: 'Animali', toys: 'Giocattoli', furniture: 'Arredamenti', electronics: 'Elettronica', mobile_phone: 'Telefonia', bicycle: 'Cicli',
  deli: 'Gastronomia', post_office: 'Ufficio Postale', clinic: 'Ambulatorio', dentist: 'Dentista', doctors: 'Studio medico', veterinary: 'Veterinario', chemist: 'Profumeria', perfumery: 'Profumeria',
  dairy: 'Latteria', pasta: 'Pasta fresca', tattoo: 'Tattoo', tyres: 'Gommista', motorcycle: 'Moto', variety_store: 'Casalinghi', funeral_directors: 'Onoranze funebri', computer: 'Computer',
  photo: 'Foto', tailor: 'Sartoria', confectionery: 'Dolciumi', kitchen: 'Cucine', bed: 'Materassi', garden_centre: 'Vivaio', sports: 'Sport', pottery: 'Ceramiche', carpenter: 'Falegnameria',
  houseware: 'Casalinghi', doityourself: 'Fai da te', paint: 'Colori', fabric: 'Tessuti', bag: 'Pelletteria', cheese: 'Formaggi', frame: 'Cornici', key_cutter: 'Chiavi', watchmaker: 'Orologiaio',
  sewing: 'Merceria', haberdashery: 'Merceria', car_parts: 'Ricambi', medical_supply: 'Sanitaria', pet_grooming: 'Toelettatura', copyshop: 'Copisteria', lighting: 'Lampadari', art: 'Galleria',
  coffee: 'Torrefazione', tea: 'Sala da tè', boutique: 'Boutique', leather: 'Pelletteria', outdoor: 'Articoli sportivi' };   // tools/negozi.mjs legge questo elenco per i nomi dei negozi
// mestieri per le vetrine senza negozio mappato (niente farmacie, tabacchi o banche inventate)
const GENERIC = ['convenience', 'greengrocer', 'bakery', 'butcher', 'hardware', 'stationery', 'laundry', 'florist', 'clothes', 'shoes', 'hairdresser', 'wine', 'deli', 'books', 'tailor', 'variety_store', 'pottery', 'sewing', 'frame', 'pasta'];

export function makeStyle(kind, key) {
  const F = FAM[KF[kind]] || FAM.casa, u = (t) => hs(key, t);
  const font = pk(F.fonts, u('f')), fm = FONT[font];
  let [bg, fg] = pk(F.pal, u('p'));
  if (u('inv') < .18 && sat(fg) + sat(bg) > 30 && Math.abs(lum(bg) - lum(fg)) > 90) [bg, fg] = [fg, bg];   // qualcuno inverte i colori di famiglia
  const j = u('j') * .16 - .08; bg = lum(bg) > 235 || lum(bg) < 30 ? bg : shade(bg, 1 + j);
  const st = { fam: KF[kind] || 'casa', F, font, bg, fg, type: wpk(F.types, u('t')), border: Math.floor(u('b') * 4), wear: wpk([[0, 6], [1, 3], [2, 1]], u('w')),
    up: fm.up ? true : fm.low ? false : u('u') < (F.up ?? .45), full: u('full') < (F.full ?? .35), space: F.space && u('sp') < .6 ? 1 : 0,
    awn: u('a') < F.awn, awnShape: u('as') < .22 ? 'dome' : 'flat', awnPat: wpk([['solid', 55], ['stripe', 30], ['wide', 15]], u('ap')), awnProj: .75 + u('pr') * .55,
    frame: pk(F.frames || FRAMES, u('fr')), flag: F.flag[0] && u('fl') < F.flag[1] ? F.flag[0] : '', glass: u('g') < (F.glass || 0), hgt: .84 + u('h') * .16 };
  st.awnCol = lum(bg) < 205 && (sat(bg) > 25 || lum(bg) < 70) ? bg : sat(fg) > 40 ? fg : pk(AWNC, u('ac'));
  st.awnCol2 = lum(st.awnCol) > 190 ? shade(st.awnCol, .82) : '#efeadc';
  if (st.type === 'tenda') st.awn = true;
  return st;
}

// ---------------------------------------------------------------- piano del lato: cosa c'è in ogni campata
// e = [famiglia piano terra, colore, fronte strada, negozi | 0, spazio libero davanti (dm)]; negozio = [nome, posizione 0..1, colore, tipo]
// Risultato: bays[k] = {row, col, tint} per le campate che diventano vetrina; items = insegne, tende, bandiere (coordinate lungo il lato, quote sopra il piede)
// porte = posizioni 0..1 delle porte in cui si entra su questo lato: chi ha la porta si tiene la sua campata, si sposta l'altro
export function planEdge(b, q, e, L, nb, porte = null) {
  const gf = e[0] | 0, shops = e[3] || [];
  if (!shops.length && gf !== 1 && gf !== 4) return null;
  const room = e.length > 4 ? e[4] / 10 : (e[2] ? 1.0 : 0);
  const key = b.id + ':' + q, bw = L / nb, fh = b.fh, wallL = lum(b.g ?? b.c ?? '#d8c8a8');
  const bays = new Array(nb).fill(null), items = [], occ = new Array(nb).fill(null), units = [];
  const canFront = gf === 0 || gf === 1 || gf === 2 || gf === 4;
  // quote (sopra il piede della facciata): bordo alto della vetrina e fascia dell'insegna
  const yWin = fh * (1 - 60 / 256), y0 = fh * .79, y1 = Math.min(fh * .985, y0 + .72), bandH = y1 - y0;
  const C = { key, bw, fh, room, wallL, yWin, y0, y1, bandH, L, gf, via: shops.length > 0, storico: b.k === 'storico' || b.k === 'centro' };
  const conPorta = (sh) => porte && porte.some((o) => o.n === (sh[0] || LABEL[String(sh[3] || '')]) && Math.abs(o.f - sh[1]) * L < 6);
  (porte && porte.length ? [...shops.filter(conPorta), ...shops.filter((sh) => !conPorta(sh))] : shops).forEach((sh) => {
    let kind = String(sh[3] || ''); const only = kind.endsWith('!'); if (only) kind = kind.slice(0, -1);
    const rec = { name: sh[0] || LABEL[kind] || '', t: sh[1], kind, only: only || !canFront || L < 1.6, signOnly: only, w: +sh[4] || 0, top: +sh[5] || 0, sh };
    if (!rec.only) {
      const o = porte && porte.find((o) => o.n === rec.name && Math.abs(o.f - sh[1]) * L < 6);   // la porta può stare un po' più in là del negozio
      let k = Math.max(0, Math.min(nb - 1, Math.floor((o ? o.f : sh[1]) * nb)));
      if (occ[k]) { let best = -1; for (let d = 1; d <= 2 && best < 0; d++) for (const kk of [k - d, k + d]) if (kk >= 0 && kk < nb && !occ[kk]) { best = kk; break; } if (best < 0) rec.crowd = true; else k = best; }
      if (!rec.crowd) { occ[k] = rec; rec.k0 = rec.k1 = k; }
    }
    units.push(rec);
  });
  for (const rec of units) {   // i negozi più grandi prendono due campate, se quella accanto è libera
    if (rec.only || rec.crowd || bw > 4.1) continue;
    const F = FAM[KF[rec.kind]] || FAM.casa;
    if (hs(key, rec.name, 'span') >= F.span) continue;
    if (rec.k1 + 1 < nb && !occ[rec.k1 + 1] && (gf === 1 || gf === 4)) occ[++rec.k1] = rec;
    else if (rec.k0 > 0 && !occ[rec.k0 - 1] && (gf === 1 || gf === 4)) occ[--rec.k0] = rec;
  }
  if (gf === 1 || gf === 4) for (let k = 0; k < nb; k++) {   // campate senza negozio mappato
    if (occ[k]) continue;
    const un = { free: true, k0: k, k1: k };
    if (k + 1 < nb && !occ[k + 1] && bw < 3.9 && hs(key, k, 'two') < .33) { un.k1 = k + 1; occ[k + 1] = un; }
    occ[k] = un; units.push(un);
  }
  const setBay = (k, cell, tint) => { bays[k] = { row: cell[0], col: cell[1], tint: toInt(tint) }; };
  let fatti = 0; const veri = () => { for (; fatti < items.length; fatti++) items[fatti].vero = 1; };   // le voci dei negozi mappati (le altre sono inventate)
  for (const un of units) {
    if (un.free) { veri(); freeUnit(un, C, items, setBay, e); fatti = items.length; continue; }
    const st = makeStyle(un.kind, un.name + '|' + key);
    if (un.crowd) { if (un.name) items.push({ t: 'plate', s: Math.max(.3, Math.min(L - .3, un.t * L)), y: Math.min(1.75, fh * .55), text: un.name, st }); continue; }
    if (un.only) {   // solo l'insegna, sul muro com'è: alberghi, cinema, negozi sotto i portici o su muri ciechi
      if (!un.name) continue;
      const others = shops.filter(s => s !== un.sh).map(s => Math.abs(s[1] - un.t) * L);
      // insegna di una porta (armeria inventata, negozio la cui porta sta su un altro lato): larga quanto il suo fronte (un.w), sopra la porta (un.top)
      const gun = un.w > 0;
      let slot = Math.min(L - .3, 6, ...others.map(d => Math.max(1.2, d * 1.9))); if (gun) slot = Math.min(slot, un.w);
      const up = un.signOnly && !gun && (gf === 1 || gf === 4 || gf === 3);
      const type = st.type === 'tenda' || st.type === 'targa' || st.type === 'vetro' ? 'lettere' : st.type;
      const h = gun ? .55 : gf === 3 ? Math.min(.36, bandH) : Math.min(bandH * st.hgt, .62);
      const yc = gun ? Math.max((y0 + y1) / 2, un.top + h / 2 + .14) : up ? fh + .38 : gf === 3 ? fh * .93 : (y0 + y1) / 2;
      items.push({ t: 'sign', type, s: Math.max(slot / 2 + .1, Math.min(L - slot / 2 - .1, un.t * L)), maxW: slot, yc, h, text: un.name, st, fit: !gun || type === 'lettere' });
      if (st.flag && room >= .95) items.push(flagItem(st, C, Math.max(.2, un.t * L - slot / 2 - .1), up ? fh + 1.3 : null));
      continue;
    }
    const suo = CELLE[un.kind], cells = bw < 2.3 ? suo && bw > 1.7 ? suo : [[15, 7], [9, 1]] : suo || st.F.cells;
    for (let k = un.k0; k <= un.k1; k++) setBay(k, k === un.k0 ? pk(cells, hs(key, un.name, 'c')) : pk(suo || st.F.cells2 || st.F.cells, hs(key, un.name, 'c2')), st.frame);
    shopItems(un, st, un.name, C, items);
  }
  veri();
  return { bays, items, wallL };
}
// (gt81) lo stesso per un lato rilevato dal vero (js/muri.js): le vetrine sono quelle misurate, ognuna con la sua larghezza e altezza. Ogni negozio dei dati va
// sulla vetrina più vicina (due sulla stessa se è larga), o su una serranda se vetrine non ce ne sono; le altre vetrine prendono una bottega senza nome.
// Un negozio misurato sulla fotografia ha anche larghezza (cm), tinta del fondo e della scritta: [nome, posto, tinta, mestiere, 0, 0, larghezza, fondo, scritta]; la sua insegna
// sta dov'è dal vero, larga com'è, e le vetrine sotto sono tutte sue; niente tende o targhe inventate.
// giu = [{ t: 4 vetrina, 5 serranda, 10 vetrata…, s0, s1, h, k: tinta, cel }]; torna lo stesso elenco con le vetrine divise in campate e la loro casella
export function planMuri(b, q, e, L, giu, ht, porte = []) {
  const shops = e[3] || [], room = e.length > 4 ? e[4] / 10 : (e[2] ? 1.0 : 0), key = b.id + ':' + q, items = [], out = giu.filter((g) => g.t !== 4), wallL = lum(b.g ?? b.c ?? '#d8c8a8');
  const V = giu.filter((g) => g.t === 4).map((g) => ({ g, su: [] })), S = giu.filter((g) => g.t === 5 || g.t === 10).map((g) => ({ g, su: [] })), fuori = [], misurati = [], lontana = (v, s) => Math.max(0, v.g.s0 - s, s - v.g.s1) + 0.1 * Math.abs((v.g.s0 + v.g.s1) / 2 - s);
  for (const sh of shops) if (sh[6]) {
    const kind = String(sh[3] || ''), name = sh[0] || LABEL[kind] || '', w = Math.min(L, sh[6] / 100), s = Math.max(w / 2, Math.min(L - w / 2, sh[1] * L)), a = s - w / 2, z = s + w / 2;
    const sue = [...V, ...S].filter((v) => !v.di && Math.min(v.g.s1, z) - Math.max(v.g.s0, a) > 0.5 * Math.min(w, v.g.s1 - v.g.s0)); for (const v of sue) v.di = { name, kind };
    misurati.push({ name, kind, sh, s, w, h: Math.max(0, ...sue.map((v) => v.g.h)) || 2.7 });
  }
  for (const sh of shops) {
    if (sh[6]) continue;
    let kind = String(sh[3] || ''); const only = kind.endsWith('!'); if (only) kind = kind.slice(0, -1); const name = sh[0] || LABEL[kind] || '', o = porte.find((o) => o.n === name && Math.abs(o.f - sh[1]) * L < 6), u = { name, kind, s: (o ? o.f : sh[1]) * L, sh };
    const cerca = (E, m) => E.filter((v) => !v.di && (v.su.length + 1) * 1.7 <= v.g.s1 - v.g.s0 || !v.su.length).map((v) => [lontana(v, u.s), v]).filter((x) => x[0] < m).sort((x, y) => x[0] - y[0])[0], v = !only && (cerca(V, 7) || cerca(S, 4)); if (v) v[1].su.push(u); else fuori.push({ ...u, only });
  }
  const ctx = (g, bw) => { const y1 = Math.max(g.h + .34, Math.min(ht - .05, g.h + .75)), y0 = Math.min(g.h + .05, y1 - .34); return { key, bw, fh: Math.min(ht, 3.6), room, wallL, yWin: g.h, y0, y1: Math.min(y1, y0 + .7), bandH: Math.min(y1 - y0, .7), L, gf: 1, via: shops.length > 0, storico: b.k === 'storico' || b.k === 'centro' }; };
  const tinta = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
  for (const m of misurati) {
    const st = makeStyle(m.kind, m.name + '|' + key), C = ctx({ h: m.h }, m.w), n0 = items.length; st.awn = false; st.glass = 0; if (!/fascia|luce|legno|metal|pill/.test(st.type)) st.type = 'fascia';
    if (m.sh[7] >= 0) { st.bg = tinta(m.sh[7]); st.full = true; } if (m.sh[8] >= 0) st.fg = tinta(m.sh[8]); if (Math.abs(lum(st.bg) - lum(st.fg)) < 45) st.fg = lum(st.bg) > 130 ? '#22262a' : '#f4f1e8';
    shopItems({ k0: m.s / m.w - 0.5, k1: m.s / m.w - 0.5, name: m.name, kind: m.kind }, st, m.name, C, items); for (let k = n0; k < items.length; k++) items[k].vero = 1;
  }
  for (const v of [...V, ...S]) {
    const { g, su } = v, W = g.s1 - g.s0;
    if (v.di) {
      if (g.t === 4) { const st = makeStyle(v.di.kind, v.di.name + '|' + key), n = Math.max(1, Math.round(W / 3.1)), suo = CELLE[v.di.kind]; for (let k = 0; k < n; k++) { const c = pk(suo || (k && st.F.cells2) || st.F.cells, hs(key, v.di.name, k ? 'c2' : 'c')); out.push({ ...g, s0: g.s0 + W * k / n, s1: g.s0 + W * (k + 1) / n, cel: 32 + c[0] * 8 + c[1], k: g.k < 0 ? toInt(st.frame) : g.k }); } }
      continue;
    } su.sort((a, z) => a.s - z.s); if (g.t !== 4 && !su.length) continue;
    const m = Math.max(1, su.length); for (let i = 0; i < m; i++) {   // un pezzo di vetrina per negozio, a campate di tre metri
      const a = g.s0 + W * i / m, w = W / m, n = Math.max(1, Math.round(w / 3.1)), bw = w / n, C = ctx(g, bw), un = { k0: a / bw, k1: a / bw + n - 1, name: su[i] ? su[i].name : '', kind: su[i] ? su[i].kind : '', vetro: 1 }, celle = [], setBay = (k, c, t) => celle.push([c, t]);
      if (su[i]) { const st = makeStyle(un.kind, un.name + '|' + key), suo = CELLE[un.kind]; for (let k = 0; k < n; k++) setBay(k, pk(suo || (k && st.F.cells2) || st.F.cells, hs(key, un.name, k ? 'c2' : 'c')), st.frame); const n0 = items.length; shopItems(un, st, un.name, C, items); for (let k = n0; k < items.length; k++) items[k].vero = 1; }
      else freeUnit(un, C, items, setBay, e);
      if (g.t === 4) celle.forEach(([c, t], k) => out.push({ ...g, s0: a + k * bw, s1: a + (k + 1) * bw, cel: 32 + c[0] * 8 + c[1], k: g.k < 0 ? toInt(t) : g.k }));
    }
  }
  for (const u of fuori) if (u.name && !u.only) items.push({ t: 'plate', s: Math.max(.3, Math.min(L - .3, u.s)), y: 1.75, text: u.name, st: makeStyle(u.kind, u.name + '|' + key), vero: 1 });
    else if (u.name) { const st = makeStyle(u.kind, u.name + '|' + key), w = Math.min(L - .3, +u.sh[4] || 4.5), h = .55, type = st.type === 'tenda' || st.type === 'targa' || st.type === 'vetro' ? 'lettere' : st.type; items.push({ t: 'sign', type, s: Math.max(w / 2 + .1, Math.min(L - w / 2 - .1, u.s)), maxW: w, yc: Math.max(Math.min(ht - .4, 3.2), (+u.sh[5] || 0) + h / 2 + .14), h, text: u.name, st, fit: true, vero: 1 }); }
  return { giu: out, plan: { bays: [], items, wallL } };
}
// sporgenza possibile: non oltre lo spazio libero davanti e mai con la mantovana sotto i due metri (piani terra bassi: tenda più corta)
function awningOK(C, proj, yAtt, val = .15) { const p = Math.min(proj, C.room - .25, (yAtt - 1.97 - val) / .2); return p >= .45 ? p : 0; }
function flagItem(st, C, s, y) {
  const sym = st.flag === '+' ? 'cross' : st.flag === 'T' ? 'T' : 'text';
  return { t: 'flag', s, y: y ?? Math.max(C.fh * .9, Math.min(C.fh + .35, 3.3)), sym, text: st.flag, st, proj: Math.min(.75, C.room - .2) };
}
function shopItems(un, st, text, C, items) {
  const s0 = un.k0 * C.bw, s1 = (un.k1 + 1) * C.bw, sc = (s0 + s1) / 2, uw = s1 - s0, u = (t) => hs(C.key, text, un.k0, t);
  let type = st.type;
  const named = type === 'tenda' && !!text, ya = C.yWin + (named ? .2 : .03), val = named ? .27 : .15;   // col nome sulla mantovana la tenda sta più su
  const p = st.awn ? awningOK(C, st.awnProj, ya, val) : 0;
  if (type === 'tenda' && !p) type = 'fascia';
  if (type === 'vetro' && uw < 2.4) type = 'lettere';
  if (p) items.push({ t: 'awning', s0: s0 + .12, s1: s1 - .12, y: ya, val, proj: p, shape: uw < 4.2 && C.fh >= 3 && !named ? st.awnShape : 'flat', pat: st.awnPat, c1: st.awnCol, c2: st.awnCol2,
    text: type === 'tenda' ? text : '', st, cass: lum(st.frame) > 150 ? '#e4e1d8' : '#3a3d40' });
  if (!text) return;
  const maxW = uw - .24;
  if (type === 'targa') {
    items.push({ t: 'plate', s: s0 + .02, y: Math.min(1.75, C.fh * .56), text, st });
    if (u('tl') < .5) items.push({ t: 'sign', type: 'lettere', s: sc, maxW, yc: (C.y0 + C.y1) / 2, h: C.bandH * .62, text, st, fit: true });
  } else if (type === 'vetro') {
    items.push({ t: 'glass', s: sc, maxW: Math.min(maxW * .7, 2.2), yc: C.fh * .5, h: .3, text, st });
  } else if (type !== 'tenda') {
    items.push({ t: 'sign', type, s: sc, maxW, yc: (C.y0 + C.y1) / 2, h: C.bandH * (type === 'lettere' ? .92 : st.hgt), text, st, fit: !(st.full && type !== 'lettere' && type !== 'pill') });
  }
  if (st.glass && type !== 'vetro' && uw > 2.4) items.push({ t: 'glass', s: sc, maxW: Math.min(maxW * .55, 1.8), yc: C.fh * .5, h: .22, text, st });
  if (st.flag && C.room >= .95) items.push(flagItem(st, C, u('fs') < .5 ? s0 + .06 : s1 - .06));
}
// campata senza negozio mappato (gt62): serranda, portone, finestra con l'inferriata, garage, vetri satinati, muro; fra i negozi veri
// anche una bottega senza nome. In un lato le serrande e le tapparelle hanno la stessa tinta.
function freeUnit(un, C, items, setBay, e) {
  const key = C.key + ':' + un.k0, u = (t) => hs(key, t);
  const s0 = un.k0 * C.bw, s1 = (un.k1 + 1) * C.bw, sc = (s0 + s1) / 2, uw = s1 - s0, bar = C.gf === 4;
  const kind = bar ? pk(['bar', 'restaurant', 'cafe', 'pizzeria'], u('k')) : pk(GENERIC, u('k'));
  const st = makeStyle(kind, key);
  let what = bar ? wpk([['tenda', C.via ? 14 : 40], ['mestiere', C.via ? 6 : 16], ['chiuso', 26], ['casa', 54]], u('w'))
    : wpk([['tenda', C.via ? 9 : 4], ['mestiere', C.via ? 7 : 3], ['vecchia', 7], ['chiuso', 20], ['casa', 62]], u('w'));
  const yb = (C.y0 + C.y1) / 2;
  if (un.vetro) what = wpk([['mestiere', 12], ['vetrina', 88]], u('w'));   // (gt81) una vetrina vista dal vero resta una vetrina, quasi sempre senza insegna: se ci fosse stata, sarebbe nella scheda
  else if (C.L < 1.8) { setBay(un.k0, [13, 0], '#808080'); return; }   // lato troppo corto per una vetrina: zoccolo e muro
  const tinta = pk(SERR, hs(C.key, 'sr'));
  if (what === 'casa') {
    for (let k = un.k0; k <= un.k1 + 1e-6; k++) {
      const v = (t) => hs(key, k, t), c = C.bw < 2.3 ? wpk([[[11, 1], 4], [[13, 0], 3], [[11, 3], 3]], v('c')) : C.storico
        ? wpk([[[9, 6], 16], [[8, 0], 8], [[8, 3], 6], [[8, 1], 24], [[11, 2], 10], [[11, 3], 10], [[13, 1], 12], [[11, 5], 14]], v('c'))
        : wpk([[[14, 6], 20], [[11, 1], 16], [[11, 2], 14], [[11, 3], 10], [[11, 4], 13], [[11, 6], 9], [[13, 1], 10], [[11, 5], 8]], v('c'));
      setBay(k, c, c[0] === 14 || c[1] === 6 && c[0] === 11 ? pk(['#8d9296', '#6a4a32', '#33373b', '#b08a5a'], hs(C.key, 'at')) : c[0] === 11 && c[1] === 3 ? pk(['#7f8a86', '#6a4a32', '#4f6b58', '#9a9b98'], v('p')) : tinta);
    }
    return;
  }
  const suo = CELLE[kind]; let cells = bar ? [[12, 0], [12, 1], [12, 2], [12, 3], [12, 4], [12, 5]] : suo || SHOPCELLS;
  let frame = pk(bar ? FAM.bar.frames : FRAMES, u('fr'));
  if (C.bw < 2.3) cells = un.vetro ? [[15, 7], [9, 1]] : [[15, 7], [9, 3]];
  if (what === 'chiuso') cells = bar ? [[12, 6]] : [[9, 3], [9, 3], [9, 3], [11, 5], [15, 3]];
  if (what === 'vecchia') cells = [[9, 3], [15, 6], [15, 3], [9, 7]];
  const c0 = pk(cells, u('c')), serra = (c) => (c[0] === 9 || c[0] === 15) && c[1] === 3 || c[0] === 12 && c[1] === 6 || c[0] === 11 && c[1] === 5;
  if (c0[0] === 15 && c0[1] === 0) frame = pk(WOODS, u('wd'));
  for (let k = un.k0; k <= un.k1 + 1e-6; k++) { const c = k === un.k0 ? c0 : pk(cells, hs(key, k, 'c')); setBay(k, c, serra(c) ? tinta : frame); }
  const lab = what === 'mestiere' && st.type === 'tenda' || what === 'tenda' && bar && u('bt') < .3;   // tenda con la parola del mestiere
  const sign = what === 'vecchia' || what === 'mestiere' && !lab;                                         // sopra c'è una fascia
  const ya = C.yWin + (lab ? .2 : sign ? .03 : .14), val = lab ? .27 : .15;
  const p = awningOK(C, .7 + u('pr') * .5, ya, val);
  const old = u('old');   // quanto è sbiadita la tenda
  const awn = (text) => { const c = bar && e[1] && u('hc') < .7 ? hex(...rgb(e[1])) : pk(AWNC, u('ac')); const c1 = old > .55 ? fade(c, (old - .55) * 1.6) : c;
    items.push({ t: 'awning', s0: s0 + .12, s1: s1 - .12, y: ya, val, proj: p, shape: uw < 4.2 && C.fh >= 3 && !lab && u('as') < .25 ? 'dome' : 'flat', pat: wpk([['solid', 50], ['stripe', 32], ['wide', 18]], u('ap')), c1,
      c2: lum(c1) > 190 ? shade(c1, .8) : '#ece6d6', text: text || '', st, cass: lum(frame) > 150 ? '#e4e1d8' : '#3a3d40' }); };
  if (what === 'tenda') { if (p) awn(lab ? LABEL[kind] : ''); else if (u('alt') < .22) items.push({ t: 'sign', type: 'blank', s: sc, maxW: uw - .3, yc: yb, h: C.bandH * st.hgt, st, seed: u('bs') }); }
  else if (what === 'mestiere') {
    const text = LABEL[kind] || '';
    if (lab && p) awn(text);
    else { if (st.awn && p && !lab) awn(''); items.push({ t: 'sign', type: st.type === 'tenda' || st.type === 'targa' || st.type === 'vetro' ? 'fascia' : st.type, s: sc, maxW: uw - .24, yc: yb, h: C.bandH * st.hgt, text, st: { ...st, wear: Math.max(st.wear, u('ww') < .5 ? 1 : 0) }, fit: !st.full }); }
  } else if (what === 'vecchia') {
    items.push({ t: 'sign', type: 'blank', s: sc, maxW: uw - .3, yc: yb, h: C.bandH * st.hgt, st, seed: u('bs') });
    if (p && u('va') < .25) awn('');
  } else if (what === 'chiuso') {
    if (u('ca') < .3) items.push({ t: 'sign', type: 'blank', s: sc, maxW: uw - .3, yc: yb, h: C.bandH * st.hgt, st, seed: u('bs') });
    if (u('af') < .35) items.push({ t: 'card', s: sc + (u('cx') - .5) * Math.min(1.2, uw * .3), y: 1.35 + u('cy') * .3, text: u('av') < .7 ? 'AFFITTASI' : 'CEDESI ATTIVITÀ', seed: u('cs') });
  }
}

// ---------------------------------------------------------------- disegno delle insegne (canvas)
let MEAS = null;
const meas = () => MEAS || (MEAS = document.createElement('canvas').getContext('2d'));
const H0 = 56;   // altezza in pixel di una fascia
function lines(text, st, aspect) {   // una o due righe
  const t = st.up ? text.toUpperCase() : text;
  if (t.length <= 19 || aspect > 6) return [t];
  const mid = t.length / 2; let best = -1;
  for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  if (best < 4 || best > t.length - 4) return [t];
  return [t.slice(0, best), t.slice(best + 1)];
}
function textW(t, font, px, space) { const g = meas(); g.font = fontStr(font, px); if ('letterSpacing' in g) g.letterSpacing = (space ? px * .14 : 0) + 'px'; return g.measureText(t).width + (space && !('letterSpacing' in g) ? 0 : 0); }
function drawLine(g, t, cx, cy, font, px, maxW, col, o = {}) {
  g.save(); g.font = fontStr(font, px); if ('letterSpacing' in g) g.letterSpacing = (o.space ? px * .14 : 0) + 'px';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const m = g.measureText(t), sx = Math.min(1, maxW / Math.max(1, m.width));
  const asc = m.actualBoundingBoxAscent || px * .72, desc = m.actualBoundingBoxDescent || 0;
  g.translate(cx, cy + (asc - desc) / 2); g.scale(sx, 1);
  if (o.shadow) { g.fillStyle = o.shadow; g.fillText(t, px * .035 / sx, px * .045); }
  if (o.bold) { g.lineWidth = px * .045; g.strokeStyle = col; g.lineJoin = 'round'; g.strokeText(t, 0, 0); }   // ingrossa i caratteri sottili
  g.fillStyle = col; g.fillText(t, 0, 0); g.restore();
}
function drawText(g, x, y, w, h, text, st, col, o = {}) {
  const ls = lines(text, st, w / h), k = FONT[st.font].k * (o.k || 1);
  if (ls.length === 1) drawLine(g, ls[0], x + w / 2, y + h / 2, st.font, h * k, w * (o.fill || .88), col, { ...o, space: st.space });
  else { const px = h * k * .62; drawLine(g, ls[0], x + w / 2, y + h * .29, st.font, px, w * .9, col, { ...o, space: st.space }); drawLine(g, ls[1], x + w / 2, y + h * .72, st.font, px, w * .9, col, { ...o, space: st.space }); }
}
function wearOver(g, x, y, w, h, level, seed) {   // sole, colature, macchie
  if (!level) return;
  const R = rng(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = `rgba(222,216,200,${level === 1 ? .08 : .16})`; g.fillRect(x, y, w, h);
  const n = level === 1 ? 3 : 9;
  for (let i = 0; i < n; i++) { const sx = x + R() * w, sw = 2 + R() * 6, sh = h * (.3 + R() * .7); const gr = g.createLinearGradient(0, y, 0, y + sh); gr.addColorStop(0, `rgba(70,56,40,${.1 + R() * .16 * level})`); gr.addColorStop(1, 'rgba(70,56,40,0)'); g.fillStyle = gr; g.fillRect(sx, y, sw, sh); }
  if (level > 1) for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(${R() < .5 ? '96,70,44' : '236,232,220'},${.05 + R() * .07})`; g.beginPath(); g.ellipse(x + R() * w, y + R() * h, 6 + R() * 22, 3 + R() * 8, R() * 3, 0, 7); g.fill(); }
  g.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// fascia con la scritta, nelle sue forme
function drawBoard(g, x, y, w, h, it) {
  const st = it.st, type = it.type, seed = hs(it.text || '', st.font, 'wr'); let bg = st.bg, fg = st.fg;
  if (st.wear === 2) bg = fade(bg, .3);
  g.save();
  if (type === 'legno') {
    const base = lum(bg) < 120 && sat(bg) > 20 ? bg : '#5a3a22'; g.fillStyle = base; g.fillRect(x, y, w, h);
    const R = rng(seed); for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,220,170'},${.05 + R() * .08})`; g.fillRect(x, y + R() * h, w, 1 + R() * 2); }
    g.strokeStyle = shade(base, .6); g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    drawText(g, x, y, w, h, it.text, st, lum(fg) > 150 ? fg : '#ecd9a8', { shadow: 'rgba(0,0,0,.45)' });
  } else if (type === 'lavagna') {
    g.fillStyle = '#6a4a32'; g.fillRect(x, y, w, h); g.fillStyle = '#262b2a'; g.fillRect(x + 4, y + 4, w - 8, h - 8);
    const R = rng(seed); for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(255,255,255,${.02 + R() * .04})`; g.beginPath(); g.ellipse(x + R() * w, y + R() * h, 20 + R() * 50, 5 + R() * 9, 0, 0, 7); g.fill(); }
    drawText(g, x + 4, y + 4, w - 8, h - 8, it.text, { ...st, font: 'Caveat', up: false }, pk(['#f2efe4', '#f2efe4', '#f6e7a6', '#f4c9d0'], hs(seed, 'ck')));
  } else if (type === 'nero') {
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#2a2a2c'); gr.addColorStop(.5, '#111112'); gr.addColorStop(1, '#1c1c1e'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    const gold = lum(fg) > 120 && sat(fg) > 30 ? fg : pk(['#d2b062', '#f1f1ee', '#c9a857'], hs(seed, 'gd'));
    g.strokeStyle = gold; g.lineWidth = 1.2; g.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);
    drawText(g, x, y, w, h, it.text, st, gold, { k: .92 });
  } else if (type === 'metal') {
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#e2e5e8'); gr.addColorStop(.45, '#b9bec3'); gr.addColorStop(.55, '#cfd3d7'); gr.addColorStop(1, '#a3a8ad'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    drawText(g, x, y, w, h, it.text, st, lum(bg) < 110 ? bg : lum(fg) < 110 ? fg : '#22262a', { k: .9 });
    g.fillStyle = '#6f7479'; for (const [px, py] of [[5, 5], [w - 5, 5], [5, h - 5], [w - 5, h - 5]]) { g.beginPath(); g.arc(x + px, y + py, 1.8, 0, 7); g.fill(); }
  } else if (type === 'luce') {   // cassonetto luminoso
    const light = lum(bg) > 150; const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, shade(bg, light ? 1 : 1.12)); gr.addColorStop(.5, shade(bg, light ? 1.0 : 1.2)); gr.addColorStop(1, shade(bg, light ? .9 : .92)); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.strokeStyle = light ? '#8a8d90' : shade(bg, .55); g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    if (st.border === 1) { g.fillStyle = fg; g.fillRect(x + 3, y + h - 9, w - 6, 4); }
    drawText(g, x, y, w, h - (st.border === 1 ? 6 : 0), it.text, st, fg, { k: st.border === 1 ? .9 : 1 });
  } else if (type === 'pill') {
    g.fillStyle = bg; rrect(g, x + 1, y + 1, w - 2, h - 2, h * .48); g.fill();
    g.strokeStyle = fg; g.lineWidth = 2; rrect(g, x + 5, y + 5, w - 10, h - 10, h * .4); g.stroke();
    drawText(g, x + h * .3, y, w - h * .6, h, it.text, st, fg, { k: .86 });
  } else {   // fascia dipinta
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    if (st.border === 1) { g.strokeStyle = fg; g.lineWidth = 1.6; g.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9); }
    else if (st.border === 2) { g.fillStyle = fg; g.fillRect(x, y + h - 6, w, 6); }
    else if (st.border === 3) { g.fillStyle = shade(bg, lum(bg) > 128 ? .86 : 1.18); g.fillRect(x, y, w, 5); g.fillRect(x, y + h - 5, w, 5); }
    drawText(g, x, y, w, h - (st.border === 2 ? 5 : 0), it.text, st, fg, { k: st.border === 1 ? .88 : 1 });
  }
  wearOver(g, x, y, w, h, st.wear, seed); g.restore();
}
function drawLetters(g, x, y, w, h, it, col) {   // lettere staccate, sul muro
  g.clearRect(x, y, w, h);
  drawText(g, x, y, w, h, it.text, it.st, col, { shadow: lum(col) > 128 ? 'rgba(40,36,30,.6)' : 'rgba(255,255,255,.4)', fill: .97, k: 1.14, bold: 1 });
}
function drawBlank(g, x, y, w, h, it) {   // insegna vecchia: resta il fondo, la scritta non c'è più
  const R = rng(it.seed || .5), st = it.st, box = R() < .45; let bg = fade(st.bg, .5 + R() * .4);
  if (box) bg = mix(bg, '#e9e4d2', .6);
  g.save(); g.fillStyle = bg; g.fillRect(x, y, w, h);
  if (box) { g.strokeStyle = '#7b7c78'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (R() < .4) { const bx = x + w * (.1 + R() * .5), bw2 = w * (.15 + R() * .2); g.fillStyle = '#2b2c2c'; g.fillRect(bx, y + 3, bw2, h - 6); g.fillStyle = '#bfc2bd'; g.fillRect(bx + 3, y + h * .32, bw2 - 6, 3); g.fillRect(bx + 3, y + h * .64, bw2 - 6, 3); } }
  else {   // l'ombra delle lettere tolte: rettangoli appena più scuri o più chiari
    const n = 4 + Math.floor(R() * 7), lw = Math.min(h * .5, w * .8 / n), x0 = x + (w - n * lw * 1.25) / 2, dark = R() < .5;
    g.fillStyle = dark ? 'rgba(60,50,40,.13)' : 'rgba(255,255,250,.2)';
    if (R() < .7) for (let i = 0; i < n; i++) g.fillRect(x0 + i * lw * 1.25, y + h * .24, lw * (.55 + R() * .4), h * .52);
    g.fillStyle = 'rgba(50,44,38,.5)'; for (const px of [6, w - 6]) for (const py of [6, h - 6]) { g.beginPath(); g.arc(x + px, y + py, 1.6, 0, 7); g.fill(); }
  }
  wearOver(g, x, y, w, h, 2, R()); g.restore();
}
function drawPlate(g, x, y, w, h, it) {   // targa accanto alla porta
  const st = it.st, v = Math.floor(hs(it.text, 'pl') * 3); g.save();
  if (v === 0) { const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#d9bd6a'); gr.addColorStop(.5, '#f0dc9a'); gr.addColorStop(1, '#b8983f'); g.fillStyle = gr; }
  else g.fillStyle = v === 1 ? '#f4f4f0' : '#1f2326';
  g.fillRect(x, y, w, h); g.strokeStyle = v === 0 ? '#8a6f26' : v === 1 ? '#9a9c9a' : '#55595c'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  const col = v === 2 ? '#f1f1ee' : '#22201c', words = it.text.split(' '), ls = []; let cur = '';
  for (const wd of words) { if ((cur + ' ' + wd).trim().length > 13 && cur) { ls.push(cur); cur = wd; } else cur = (cur + ' ' + wd).trim(); }
  if (cur) ls.push(cur); const n = Math.min(3, ls.length), px = Math.min(h * .3, h * .78 / n);
  const font = v === 0 ? 'Cormorant Garamond' : 'Roboto Condensed';
  for (let i = 0; i < n; i++) drawLine(g, ls[i], x + w / 2, y + h * (i + .5) / n * .86 + h * .07, font, px, w * .86, col);
  g.restore();
}
function drawFlag(g, x, y, w, h, it) {   // insegna a bandiera
  const st = it.st; g.save();
  if (it.sym === 'cross') { g.fillStyle = '#f4f7f4'; g.fillRect(x, y, w, h); g.strokeStyle = '#17703a'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    g.fillStyle = '#17a04a'; const a = w * .2; g.fillRect(x + w / 2 - a / 2 * 1.2, y + h * .14, a * 1.2, h * .72); g.fillRect(x + w * .14, y + h / 2 - a / 2 * 1.2, w * .72, a * 1.2); }
  else if (it.sym === 'T') { g.fillStyle = lum(st.bg) < 90 ? st.bg : '#16223c'; g.fillRect(x, y, w, h); g.strokeStyle = '#e9e9e4'; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle = '#f4f4f0'; g.fillRect(x + w * .2, y + h * .18, w * .6, h * .15); g.fillRect(x + w * .41, y + h * .18, w * .18, h * .64); }
  else {   // parola in verticale, una lettera sotto l'altra
    g.fillStyle = st.bg; g.fillRect(x, y, w, h); g.strokeStyle = st.fg; g.lineWidth = 1.5; g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    const t = it.text.toUpperCase(), n = t.length, ch = (h - 12) / n, font = FONT[st.font].low ? 'Oswald' : st.font;
    for (let i = 0; i < n; i++) drawLine(g, t[i], x + w / 2, y + 6 + ch * (i + .5), font, Math.min(ch * .86, w * .8), w * .7, st.fg);
  }
  g.restore();
}
function drawCard(g, x, y, w, h, it) {   // cartello nella vetrina chiusa
  const R = rng(it.seed || .3), bg = pk(['#f6f2e6', '#f2d94a', '#f08a2e', '#f6f2e6'], R()), red = bg === '#f6f2e6';
  g.save(); g.fillStyle = bg; g.fillRect(x, y, w, h);
  drawLine(g, it.text, x + w / 2, y + h * .36, 'Oswald', h * .34, w * .9, red ? '#c0201c' : '#1b1b1b');
  g.fillStyle = 'rgba(30,30,30,.7)'; g.fillRect(x + w * .14, y + h * .66, w * .72, h * .05); g.fillRect(x + w * .24, y + h * .8, w * .52, h * .05);
  g.restore();
}

// ---------------------------------------------------------------- costruzione nel mondo (un atlante di insegne e due mesh per riquadro)
// insegne illuminate di sera; una faccia sola (gt62): da dentro o da dietro non si leggono a rovescio
export const matInsegna = (map) => glow(new THREE.MeshLambertMaterial({ map, alphaTest: .45, emissive: 0x1c1c1c }), 0.85);
export class ShopBuilder {
  constructor() { this.tex = []; this.P = []; this.N = []; this.U = []; this.Q = []; this.SP = []; this.SN = []; this.SC = []; this.memo = new Map(); }
  // rettangolo nell'atlante del riquadro; key = stessa immagine riusata
  alloc(w, h, draw, key) {
    if (key && this.memo.has(key)) return this.memo.get(key);
    const r = { w: Math.max(4, Math.round(w)), h: Math.max(4, Math.round(h)), draw, x: 0, y: 0 };
    this.tex.push(r); if (key) this.memo.set(key, r); return r;
  }
  // quadrilatero con immagine: centro (cx, cz), normale (nx, nz), largo w, da ya a yb
  quadTex(cx, cz, nx, nz, w, ya, yb, r) {
    const rx = nz, rz = -nx, x0 = cx - rx * w / 2, z0 = cz - rz * w / 2, x1 = cx + rx * w / 2, z1 = cz + rz * w / 2;
    this.P.push(x0, ya, z0, x1, ya, z1, x1, yb, z1, x0, ya, z0, x1, yb, z1, x0, yb, z0);
    for (let i = 0; i < 6; i++) this.N.push(nx, 0, nz);
    this.Q.push(r);
  }
  // quadrilatero a tinta unita (a, b, c, d in giro), colore sRGB
  quad(a, b, c, d, col) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const c3 = lin(col);
    for (const p of [a, b, c, a, c, d]) { this.SP.push(p[0], p[1], p[2]); this.SN.push(nx, ny, nz); this.SC.push(c3[0], c3[1], c3[2]); }
  }
  tri(a, b, c, col) { this.quad(a, b, c, c, col); }
  // un lato di palazzo: G = {xa, za, ux, uz (lungo il lato), ox, oz (verso fuori), ge (piede), L, ground(x, z)}
  addEdge(plan, G) {
    const P = (s, out, y) => [G.xa + G.ux * s + G.ox * out, G.ge + y, G.za + G.uz * s + G.oz * out];
    for (const it of plan.items) {
      if (it.t === 'sign') this.sign(it, G, P);
      else if (it.t === 'awning') this.awning(it, G, P);
      else if (it.t === 'flag') this.flag(it, G, P);
      else if (it.t === 'plate') { const r = this.alloc(96, 68, (g, x, y, w, h) => drawPlate(g, x, y, w, h, it)); const c = P(it.s, .025, 0); this.quadTex(c[0], c[2], G.ox, G.oz, .36, G.ge + it.y - .13, G.ge + it.y + .13, r); }
      else if (it.t === 'glass') { const col = pk(['#f4f1e6', '#f4f1e6', '#e3c878', '#ffffff'], hs(it.text, 'gc'));
        const tw = this.natural(it, 48), w = Math.min(it.maxW, Math.max(.8, tw / 48 * it.h)), r = this.alloc(Math.min(300, 48 * w / it.h), 48, (g, x, y, ww, hh) => drawLetters(g, x, y, ww, hh, it, col));
        const c = P(it.s, .03, 0); this.quadTex(c[0], c[2], G.ox, G.oz, w, G.ge + it.yc - it.h / 2, G.ge + it.yc + it.h / 2, r); }
      else if (it.t === 'card') { const r = this.alloc(110, 76, (g, x, y, w, h) => drawCard(g, x, y, w, h, it)); const c = P(it.s, .03, 0); this.quadTex(c[0], c[2], G.ox, G.oz, .62, G.ge + it.y - .21, G.ge + it.y + .21, r); }
    }
  }
  natural(it, H) { const st = it.st, ls = lines(it.text, st, 9); return Math.max(...ls.map(l => textW(l, st.font, H * FONT[st.font].k * (ls.length > 1 ? .62 : 1), st.space))); }
  sign(it, G, P) {
    const st = it.st, h = it.h; let w = it.maxW;
    if (it.type === 'blank') w = Math.min(it.maxW, 1.6 + hs(it.seed, 'bw') * 2.2);
    else if (it.fit) { const tw = this.natural(it, H0) + H0 * (it.type === 'lettere' ? .1 : 1.0); w = Math.min(it.maxW, Math.max(Math.min(1.5, it.maxW), tw / H0 * h)); }
    const blank = it.type === 'blank', wpx = blank ? 200 : Math.min(400, H0 * w / h), letters = it.type === 'lettere';
    let col = null;
    if (letters) {   // colore delle lettere in contrasto col muro
      const cands = [st.bg, st.fg, '#2a2622', '#f3efe4', '#b08d3c'].filter(c => Math.abs(lum(c) - G.wallL) > 85);
      col = cands[0] || (G.wallL > 128 ? '#2a2622' : '#f3efe4');
    }
    // le insegne vecchie senza scritta sono poche immagini piccole, riusate nel riquadro
    const r = this.alloc(wpx, blank ? 32 : H0, (g, x, y, ww, hh) => letters ? drawLetters(g, x, y, ww, hh, it, col) : blank ? drawBlank(g, x, y, ww, hh, it) : drawBoard(g, x, y, ww, hh, it), blank ? 'blank' + Math.floor(it.seed * 12) : null);
    const out = letters ? .03 : it.type === 'luce' ? .13 : .06, c = P(it.s, out, 0), ya = it.yc - h / 2, yb = it.yc + h / 2;
    this.quadTex(c[0], c[2], G.ox, G.oz, w, G.ge + ya, G.ge + yb, r);
    if (!letters && it.type !== 'pill') {   // spessore della tavola o del cassonetto
      const sc = it.type === 'luce' || it.type === 'blank' ? '#8b8d8c' : shade(it.type === 'legno' ? '#4a2f1c' : st.bg, .6), s0 = it.s - w / 2, s1 = it.s + w / 2;
      this.quad(P(s0, 0, yb), P(s1, 0, yb), P(s1, out, yb), P(s0, out, yb), sc); this.quad(P(s0, 0, ya), P(s1, 0, ya), P(s1, out, ya), P(s0, out, ya), shade(sc, .8));
      this.quad(P(s0, 0, ya), P(s0, out, ya), P(s0, out, yb), P(s0, 0, yb), sc); this.quad(P(s1, 0, ya), P(s1, out, ya), P(s1, out, yb), P(s1, 0, yb), sc);
    }
  }
  awning(it, G, P) {
    const { s0, s1, proj: p } = it, w = s1 - s0, y = it.y;
    // sui tratti in pendenza la tenda non deve arrivare all'altezza della testa
    const val = it.val || .15, gm = P((s0 + s1) / 2, p, 0), gl = G.ground(gm[0], gm[2]); if (G.ge + y - .2 * p - val < gl + 1.9) return;
    const n = it.pat === 'solid' ? 1 : Math.max(2, Math.round(w / (it.pat === 'wide' ? .5 : .24))), sw = w / n;
    const col = (i) => it.pat === 'solid' || i % 2 === 0 ? it.c1 : it.c2;
    const front = it.text ? it.c1 : null;
    if (it.shape === 'dome') {   // cappottina: quarto di botte, fianchi chiusi
      const hd = .34, top = y + .12, pp = Math.min(p, .7), K = 4, prof = []; for (let k = 0; k <= K; k++) { const a = k / K * Math.PI / 2; prof.push([pp * Math.sin(a), top - hd * (1 - Math.cos(a))]); }
      for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) this.quad(P(s0 + i * sw, prof[k][0], prof[k][1]), P(s0 + (i + 1) * sw, prof[k][0], prof[k][1]), P(s0 + (i + 1) * sw, prof[k + 1][0], prof[k + 1][1]), P(s0 + i * sw, prof[k + 1][0], prof[k + 1][1]), shade(col(i), 1 - k * .05));
      for (const s of [s0, s1]) for (let k = 0; k < K; k++) this.tri(P(s, 0, top - hd), P(s, prof[k][0], prof[k][1]), P(s, prof[k + 1][0], prof[k + 1][1]), shade(it.c1, .82));
      const yb = top - hd;
      for (let i = 0; i < n; i++) this.quad(P(s0 + i * sw, pp, yb), P(s0 + (i + 1) * sw, pp, yb), P(s0 + (i + 1) * sw, pp, yb - val * .7), P(s0 + i * sw, pp, yb - val * .7), shade(front || col(i), .9));
      if (it.text) this.valText(it, G, P, pp, yb - val * .7, yb);
      return;
    }
    const yf = y - .2 * p;
    for (let i = 0; i < n; i++) {
      const a = s0 + i * sw, b = a + sw;
      this.quad(P(a, .05, y), P(b, .05, y), P(b, p, yf), P(a, p, yf), col(i));
      this.quad(P(a, p, yf), P(b, p, yf), P(b, p, yf - val), P(a, p, yf - val), shade(front || col(i), .9));
    }
    this.quad(P(s0 - .03, 0, y + .09), P(s1 + .03, 0, y + .09), P(s1 + .03, .1, y + .09), P(s0 - .03, .1, y + .09), it.cass);   // cassonetto a muro
    this.quad(P(s0 - .03, .1, y + .09), P(s1 + .03, .1, y + .09), P(s1 + .03, .1, y - .03), P(s0 - .03, .1, y - .03), shade(it.cass, .85));
    if (it.text) this.valText(it, G, P, p, yf - val, yf);
  }
  valText(it, G, P, out, ya, yb) {   // il nome sulla mantovana
    const st = { ...it.st, up: FONT[it.st.font].low ? false : true }, fake = { text: it.text, st }, col = lum(it.c1) > 150 ? (lum(it.st.fg) < 120 ? it.st.fg : '#2a2622') : (lum(it.st.fg) > 150 ? it.st.fg : '#f4efe2');
    const H = 44, tw = this.natural(fake, H) * 1.2, h = yb - ya, w = Math.min(it.s1 - it.s0 - .2, Math.max(.6, tw / H * h * 1.05));
    const r = this.alloc(Math.min(448, H * w / h), H, (g, x, y, ww, hh) => { g.clearRect(x, y, ww, hh); drawText(g, x, y, ww, hh, it.text, st, col, { fill: .98, k: 1.2, bold: 1 }); });
    const c = P((it.s0 + it.s1) / 2, out + .012, 0); this.quadTex(c[0], c[2], G.ox, G.oz, w, G.ge + ya + .005, G.ge + yb - .005, r);
  }
  flag(it, G, P) {
    if (it.proj < .5) return;
    const cross = it.sym === 'cross', T = it.sym === 'T', w = cross ? .62 : T ? .42 : .34, h = cross ? .62 : T ? .56 : Math.min(1.5, .3 + it.text.length * .2);
    const y0 = it.y, y1 = y0 + h, o0 = .1, o1 = Math.min(o0 + w, it.proj + .1), ww = o1 - o0;
    const r = this.alloc(cross || T ? 72 : 44, cross ? 72 : T ? 96 : Math.min(200, 44 * h / ww), (g, x, y, a, b) => drawFlag(g, x, y, a, b, it), cross ? 'cross' : null);
    const c = P(it.s, (o0 + o1) / 2, 0);
    this.quadTex(c[0] + G.ux * .025, c[2] + G.uz * .025, G.ux, G.uz, ww, G.ge + y0, G.ge + y1, r); this.quadTex(c[0] - G.ux * .025, c[2] - G.uz * .025, -G.ux, -G.uz, ww, G.ge + y0, G.ge + y1, r);
    const dk = '#2c2e30';   // staffe e bordo
    for (const yy of [y0 + h * .2, y1 - h * .2]) this.quad(P(it.s - .02, 0, yy), P(it.s + .02, 0, yy), P(it.s + .02, o0, yy), P(it.s - .02, o0, yy), dk);
    this.quad(P(it.s - .025, o0, y1), P(it.s + .025, o0, y1), P(it.s + .025, o1, y1), P(it.s - .025, o1, y1), dk); this.quad(P(it.s - .025, o0, y0), P(it.s + .025, o0, y0), P(it.s + .025, o1, y0), P(it.s - .025, o1, y0), dk);
    this.quad(P(it.s - .025, o1, y0), P(it.s + .025, o1, y0), P(it.s + .025, o1, y1), P(it.s - .025, o1, y1), dk);
  }
  // chiude il riquadro: disegna l'atlante, crea le mesh; restituisce le risorse da liberare
  // (gt62) a tappe: nei riquadri pieni di negozi le insegne si disegnano poche per volta
  *finish(group, solidMat) {
    const own = [];
    if (this.SP.length) {
      const g = solida({ position: [this.SP, 3], normal: [this.SN, 3], color: [this.SC, 3] });
      const m = new THREE.Mesh(g, solidMat); m.castShadow = true; m.receiveShadow = true; m.name = 'tende'; group.add(m);
    }
    if (!this.Q.length) return own;
    // impacchettamento a scaffali
    let area = 0; for (const r of this.tex) area += (r.w + 2) * (r.h + 2);
    // riquadri pienissimi di negozi: insegne un po' meno definite, per non superare 1,3 milioni di pixel
    if (area > 1.3e6) { const f = Math.max(.7, Math.sqrt(1.3e6 / area)); area = 0; for (const r of this.tex) { r.w = Math.max(4, Math.round(r.w * f)); r.h = Math.max(4, Math.round(r.h * f)); area += (r.w + 2) * (r.h + 2); } }
    const W = area > 9e5 ? 2048 : area > 2.2e5 ? 1024 : 512;
    const order = [...this.tex].sort((a, b) => b.h - a.h); let x = 0, y = 0, rowH = 0;
    for (const r of order) { if (x + r.w + 2 > W) { x = 0; y += rowH; rowH = 0; } r.x = x + 1; r.y = y + 1; x += r.w + 2; rowH = Math.max(rowH, r.h + 2); }
    const Hh = Math.min(4096, Math.max(16, y + rowH));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g2 = cv.getContext('2d');
    let px = 0; for (const r of order) { if (r.y + r.h > Hh) continue; if ((px += r.w * r.h) > 9e4) { px = r.w * r.h; yield; } g2.save(); g2.beginPath(); g2.rect(r.x, r.y, r.w, r.h); g2.clip(); r.draw(g2, r.x, r.y, r.w, r.h); g2.restore(); }
    for (const r of this.Q) { const u0 = r.x / W, u1 = (r.x + r.w) / W, v0 = 1 - (r.y + r.h) / Hh, v1 = 1 - r.y / Hh; this.U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = matInsegna(tex);
    const g = solida({ position: [this.P, 3], normal: [this.N, 3], uv: [this.U, 2] });
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'insegne'; m.userData.canvas = cv; group.add(m);
    own.push(tex, mat); return own;
  }
}
