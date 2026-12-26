// Negozi di vestiti (gt46, categoria «moda» di data/negozi.json): abbigliamento, boutique, calzature, articoli sportivi
// (anche montagna), pelletteria e borse. Qui le stanze (una per tipo, con le varianti dal seme del negozio), i manichini,
// cosa vende ogni negozio e il menu: si sceglie un capo e l'eroe se lo prova subito davanti allo specchio (js/mirror.js),
// con la camera che lo inquadra e gli gira attorno (counter.view, js/interior.js); «Compra» lo tiene, uscendo senza comprare
// torna com'era. I capi comprati restano suoi (G.wardrobe) e in ogni negozio di vestiti li rimette gratis («Il tuo guardaroba»).
// L'aspetto passa solo dall'API di js/look.js (C.preview prova, C.wear tiene e salva).
import * as THREE from 'three';
import { Room, Person, board, plant, pick, span, shade, rng } from './rooms.js?v=gt70';
import { makeHero } from './foot.js?v=gt70';
import { GENTE } from './gente.js?v=gt70';
import { Figura, lookWear } from './figura.js?v=gt70';
import { Mirror } from './mirror.js?v=gt70';
import { LAMPS } from './daynight.js?v=gt70';
import { ALI } from './tuta.js?v=gt70';
import { TINTE, tutaLook } from './ali.js?v=gt70';
import { SHOES, SLOTS, item, normLook, withItem, withColor, colorName, randomLook } from './look.js?v=gt70';

// ---------------------------------------------------------------- cosa vende ogni tipo di negozio
// n: nome del tipo; x: ricarico sui prezzi del catalogo; sell: capi per posto (top, bottom, shoes, hat, glasses);
// maybe: capi che solo alcuni negozi hanno (probabilità, dal seme del negozio)
const TYPE = {
  clothes: { n: 'Abbigliamento', x: 1, room: 'clothes', sell: { top: ['maglietta', 'canotta', 'polo', 'camicia', 'felpa', 'giacca'], bottom: ['jeans', 'pantaloni', 'bermuda', 'tuta'] },
    maybe: [[0.35, 'top', ['elegante']], [0.3, 'bottom', ['eleganti']], [0.45, 'shoes', ['ginnastica', 'sandali']], [0.6, 'hat', ['visiera', 'lana', 'paglia']], [0.5, 'glasses', ['sole']]] },
  boutique: { n: 'Boutique', x: 1.6, room: 'boutique', sell: { top: ['polo', 'camicia', 'giacca', 'elegante'], bottom: ['pantaloni', 'eleganti'] },
    maybe: [[0.5, 'top', ['pelle']], [0.5, 'bottom', ['jeans']], [0.7, 'shoes', ['eleganti']], [0.6, 'hat', ['coppola', 'paglia']], [0.8, 'glasses', ['sole', 'vista']]] },
  shoes: { n: 'Calzature', x: 1, room: 'shoes', sell: { shoes: ['ginnastica', 'eleganti', 'stivali', 'sandali'] }, maybe: [] },
  sports: { n: 'Articoli sportivi', x: 1, room: 'sports', sell: { top: ['maglietta', 'canotta', 'polo', 'felpa'], bottom: ['tuta', 'bermuda'], shoes: ['ginnastica'], hat: ['visiera'] },
    maybe: [[0.5, 'hat', ['lana']], [0.6, 'glasses', ['sole']]] },
  outdoor: { n: 'Sport e montagna', x: 1.1, room: 'sports', sell: { top: ['maglietta', 'camicia', 'felpa'], bottom: ['pantaloni', 'bermuda'], shoes: ['stivali', 'ginnastica'], hat: ['visiera', 'lana'] },
    maybe: [[0.5, 'shoes', ['sandali']], [0.5, 'hat', ['paglia']], [0.7, 'glasses', ['sole']]] },
  leather: { n: 'Pelletteria', x: 1.1, room: 'leather', sell: { top: ['pelle'], shoes: ['stivali', 'eleganti'] }, maybe: [[0.6, 'hat', ['coppola']]] },
  bag: { n: 'Borse e pelletteria', x: 1.1, room: 'leather', sell: { top: ['pelle'] }, maybe: [[0.6, 'hat', ['paglia', 'coppola']], [0.6, 'glasses', ['sole']]] },
};
export const CON_TUTA = new Set(['sports', 'outdoor']);   // (gt71) dove si vende la tuta alare: sta in js/tuta.js, non nel guardaroba (non si porta in città)
const ORDER = ['top', 'bottom', 'shoes', 'hat', 'glasses'];
const CATN = { top: 'Sopra', bottom: 'Pantaloni', shoes: 'Scarpe', hat: 'Cappelli', glasses: 'Occhiali' };
const typeOf = (def) => TYPE[def.k] || TYPE.clothes;
export const modaType = (def) => typeOf(def).n;
// i capi del negozio, per posto, nell'ordine del catalogo (stesso negozio, stessa merce: menu e scheda della mappa)
export function stock(def) {
  const T = typeOf(def), R = rng('merce:' + def.id), has = {};
  for (const s of ORDER) has[s] = new Set(T.sell[s] || []);
  for (const [p, s, ids] of T.maybe) if (R() < p) for (const id of ids) has[s].add(id);
  return ORDER.filter((s) => has[s].size).map((s) => ({ s, ids: SLOTS[s].cat.map((q) => q.id).filter((id) => has[s].has(id)) }));
}
// prezzo in quel negozio: euro interi, dai 20 € in su a multipli di 5
export function price(def, s, id) { const v = item(s, id).p * typeOf(def).x; return v < 20 ? Math.max(1, Math.round(v)) : Math.round(v / 5) * 5; }

// ---------------------------------------------------------------- guardaroba: i capi che hai (con i loro colori)
// voce: { s: posto, id, c, c2, c3 } coi valori dei campi colore di quel posto (js/look.js SLOTS)
const uses2 = (s, id) => { const I = item(s, id); return !!(I && (I.c2 || I.c.some((p) => p[2]))); };
const uses3 = (s, id) => { const I = item(s, id); return !!(I && I.c3); };
export function entryOf(L, s) { const S = SLOTS[s]; return { s, id: L[s], c: L[S.c], c2: L[S.c2], ...(S.c3 ? { c3: L[S.c3] } : {}) }; }
export function sameEntry(a, b) { return a.s === b.s && a.id === b.id && a.c === b.c && (!uses2(a.s, a.id) || a.c2 === b.c2) && (!uses3(a.s, a.id) || a.c3 === b.c3); }
export function wearEntry(L, e) { const o = normLook(L), S = SLOTS[e.s]; o[e.s] = e.id; o[S.c] = e.c; if (e.c2) o[S.c2] = e.c2; if (S.c3 && e.c3) o[S.c3] = e.c3; return normLook(o); }
// un guardaroba qualsiasi (vecchio salvataggio, rovinato, assente) diventa valido; quello che si ha addosso c'è sempre
export function normWardrobe(W, look) {
  const L = normLook(look), out = [];
  const add = (e) => { if (!e || !SLOTS[e.s] || SLOTS[e.s].shop !== 'vestiti' || e.id === 'nessuno' || !item(e.s, e.id)) return; const f = entryOf(wearEntry(L, e), e.s); if (!out.some((q) => sameEntry(q, f))) out.push(f); };
  if (Array.isArray(W)) for (const e of W) add(e);
  for (const s of ORDER) add(entryOf(L, s));
  return out;
}
const entryName = (e) => { const I = item(e.s, e.id), cn = colorName(e.s, e.id, e.c); return I.n + (cn ? ' · ' + cn : ''); };
const worn = (L, e) => sameEntry(entryOf(L, e.s), e);

// ---------------------------------------------------------------- il menu
// pagine: 'home' (categorie, guardaroba, esci), 'cat' (i capi di un posto), 'item' (colori, compra), 'ward' (guardaroba)
const VIEW = { all: { d: 2.9, y: 1.0, up: 0.3 }, top: { d: 2.05, y: 1.28, up: 0.18 }, bottom: { d: 2.2, y: 0.68, up: 0.32 }, shoes: { d: 1.55, y: 0.28, up: 0.42 }, hat: { d: 1.25, y: 1.7, up: 0.06 }, glasses: { d: 1.1, y: 1.66, up: 0.04 } };
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export function modaMenu(C, shop) {
  const { G } = C, ST = stock(shop), TA = CON_TUTA.has(shop.k) && C.tuta && C.tuta.pronta ? C.tuta : null; let page = 'home', slot = '', V = null, tc = TA ? TA.R.tinta | 0 : 0;   // V: il capo in prova { s, id, ci, c2i, c3i }
  const W = () => (G.wardrobe = normWardrobe(G.wardrobe, G.look));
  const vLook = () => { const I = item(V.s, V.id), S = SLOTS[V.s]; let L = withItem(G.look, V.s, V.id, V.ci); if (I.c2) L = withColor(L, S.c2, I.c2[V.c2i][0]); if (I.c3) L = withColor(L, S.c3, I.c3[V.c3i][0]); return L; };
  const vEntry = () => entryOf(vLook(), V.s);
  // in prova: il colore che ha addosso se è lo stesso capo, se no il primo che ha nel guardaroba, se no il primo
  const variant = (s, id) => {
    const I = item(s, id), S = SLOTS[s], L = G.look, own = W().find((e) => e.s === s && e.id === id), src = L[s] === id ? entryOf(L, s) : own;
    const ix = (pal, c) => Math.max(0, pal ? pal.findIndex((q) => q[0] === c) : 0);
    return { s, id, ci: src ? ix(I.c, src.c) : 0, c2i: I.c2 ? ix(I.c2, src ? src.c2 : L[S.c2]) : 0, c3i: I.c3 ? ix(I.c3, src ? src.c3 : L[S.c3]) : 0 };
  };
  const off = (s) => (s === 'hat' ? { id: 'off:hat', t: 'Togli il cappello', p: 0, sub: 'Gratis' } : { id: 'off:glasses', t: 'Togli gli occhiali', p: 0, sub: 'Gratis' });
  const bare = (s) => withItem(G.look, s, 'nessuno', 0);
  const names = (ids, s) => { const n = ids.map((id) => item(s, id).n.toLowerCase()); return cap(n.length > 3 ? n.slice(0, 3).join(', ') + ' e altro' : n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1] : n[0]); };
  return {
    title: shop.n,
    tip: ['moda2', C.touch ? 'Scegli un capo e te lo provi subito davanti allo specchio; trascina sulla scena per girarti attorno. «Compra» lo tiene, uscendo senza comprare torni come prima. Quello che compri resta nel tuo guardaroba.'
      : 'Scegli un capo e te lo provi subito davanti allo specchio (←→ cambia colore, A e D o il mouse ti girano attorno). «Compra» lo tiene, uscendo senza comprare torni come prima. Quello che compri resta nel tuo guardaroba.', 11],
    caption: () => {
      if (page === 'cat') return CATN[slot];
      if (page === 'ward') return 'Il tuo guardaroba'; if (page === 'tuta') return 'Tuta alare · ' + cap(TINTE[tc][0]);
      if (page === 'item') { const cn = colorName(V.s, V.id, vLook()[SLOTS[V.s].c]); return item(V.s, V.id).n + (cn ? ' · ' + cn : ''); }
      return 'Cosa vuoi provare?';
    },
    hint: () => (page === 'item' || page === 'tuta' ? '←→ colore · Invio conferma · A D gira · Esc indietro' : page === 'home' ? '↑↓ scegli · Invio apri · A D gira · Esc esci' : '↑↓ scegli e prova · Invio apri · A D gira · Esc indietro'),
    back: () => { if (page === 'item') { page = 'cat'; return true; } if (page !== 'home') { page = 'home'; return true; } return false; },
    items() {
      const L = G.look, money = G.money;
      if (page === 'home') {
        const out = ST.map(({ s, ids }) => { const lo = Math.min(...ids.map((id) => price(shop, s, id))); return { id: 'cat:' + s, t: CATN[s], sub: names(ids, s) + ' · da ' + lo + ' €' }; });
        if (TA) out.push({ id: 'tuta', t: 'Tuta alare', p: TA.ha ? 0 : ALI.prezzo, sub: TA.ha ? 'Ce l\'hai: qui le cambi colore' : 'Per planare dopo un lancio' });
        const n = W().length; out.push({ id: 'ward', t: 'Il tuo guardaroba', sub: n === 1 ? 'Un capo: lo rimetti gratis' : n + ' capi: li rimetti gratis' });
        out.push({ id: 'exit', t: 'Esci', p: 0, sub: 'Torna in strada' });
        return out;
      }
      if (page === 'tuta') {
        const ha = TA.ha, out = []; if (!ha) out.push({ id: 'ali', t: 'Compra', p: ALI.prezzo, sub: money < ALI.prezzo ? 'Non hai abbastanza soldi' : 'La trovi addosso a ogni lancio', off: money < ALI.prezzo });
        else out.push({ id: 'tinta', t: tc === (TA.R.tinta | 0) ? 'È la tua' : 'Prendi questo colore', p: 0, sub: tc === (TA.R.tinta | 0) ? 'Scegli un altro colore' : 'Gratis', off: tc === (TA.R.tinta | 0) });
        out.push({ id: 'back', t: 'Indietro', p: 0, sub: 'Le altre cose del negozio' }); return out;
      }
      if (page === 'cat') {
        const out = [], ids = (ST.find((q) => q.s === slot) || { ids: [] }).ids;
        if ((slot === 'hat' || slot === 'glasses') && L[slot] !== 'nessuno') out.push(off(slot));
        for (const id of ids) {
          const I = item(slot, id), p = price(shop, slot, id), on = L[slot] === id, own = W().some((e) => e.s === slot && e.id === id);
          out.push({ id: 'it:' + id, t: I.n, p, sub: on ? 'Ce l\'hai addosso · ' + I.c.length + ' colori' : own ? 'Nel tuo guardaroba · ' + I.c.length + ' colori' : money < p ? 'Non hai abbastanza soldi: lo puoi provare' : I.c.length > 1 ? I.c.length + ' colori' : '' });
        }
        out.push({ id: 'back', t: 'Indietro', p: 0, sub: 'Le altre cose del negozio' });
        return out;
      }
      if (page === 'item') {
        const I = item(V.s, V.id), e = vEntry(), p = price(shop, V.s, V.id), out = [];
        if (worn(L, e)) out.push({ id: 'none', t: 'Ce l\'hai addosso', p: 0, sub: 'Scegli un altro colore o un altro capo', off: true });
        else if (W().some((f) => sameEntry(f, e))) out.push({ id: 'wear', t: 'Indossa', p: 0, sub: 'È nel tuo guardaroba: non paghi' });
        else out.push({ id: 'buy', t: 'Compra', p, sub: money < p ? 'Non hai abbastanza soldi' : 'E te lo tieni addosso', off: money < p });
        if (I.c2) out.push({ id: 'c2', t: (V.id === 'elegante' ? 'Camicia · ' : 'Maglietta sotto · ') + I.c2[V.c2i][1], p: 0, sub: 'Tocca per cambiare colore' });
        if (I.c3) out.push({ id: 'c3', t: 'Cravatta · ' + I.c3[V.c3i][1], p: 0, sub: 'Tocca per cambiare colore' });
        out.push({ id: 'back', t: 'Indietro', p: 0, sub: 'Gli altri capi' });
        return out;
      }
      // guardaroba: quello che hai, per posto; i capi che hai addosso sono spenti
      const out = [];
      for (const s of ['hat', 'glasses']) if (L[s] !== 'nessuno') out.push(off(s));
      W().map((e, i) => [e, i]).sort((a, b) => ORDER.indexOf(a[0].s) - ORDER.indexOf(b[0].s) || a[1] - b[1]).forEach(([e, i]) => {
        const on = worn(L, e); out.push({ id: 'w:' + i, t: entryName(e), p: 0, sub: CATN[e.s] + (on ? ' · ce l\'hai addosso' : ' · gratis'), off: on });
      });
      out.push({ id: 'back', t: 'Indietro', p: 0, sub: 'Le cose del negozio' });
      return out;
    },
    // la riga scelta si prova subito (nelle pagine dei capi e del guardaroba)
    hover(it) {
      const id = it ? it.id : ''; if (TA) TA.prova(page === 'tuta' ? tc : -1);
      if (page === 'item') C.preview(vLook()); else if (page === 'tuta') C.preview(tutaLook(G.look, tc));
      else if (id.startsWith('it:')) C.preview(vLookOf(variant(slot, id.slice(3))));
      else if (id.startsWith('w:')) C.preview(wearEntry(G.look, G.wardrobe[+id.slice(2)]));
      else if (id.startsWith('off:')) C.preview(bare(id.slice(4)));
      else C.preview(null);
    },
    pal: () => (page === 'tuta' ? { list: TINTE.map((t) => ({ c: t[1], n: cap(t[0]) })), sel: tc, pick: (i) => { tc = i; } } : page === 'item' ? { list: item(V.s, V.id).c.map((q) => ({ c: q[0], n: cap(q[1]) })), sel: V.ci, pick: (i) => { V.ci = i; } } : null),
    key(c) { if (c === 'KeyA' || c === 'KeyQ') C.turn(0.4); else if (c === 'KeyD' || c === 'KeyE') C.turn(-0.4); },
    // inquadratura: il pezzo che si sta provando nelle pagine di un reparto,
    // tutto il corpo altrove (nel guardaroba le righe mescolano i reparti e
    // la camera che salta a ogni riga confonde)
    view() {
      const s = page === 'item' ? V.s : page === 'cat' ? slot : '';
      return VIEW[s] || VIEW.all;
    },
    pick(it, M) {
      const [op, k] = it.id.split(':');
      if (op === 'cat') { page = 'cat'; slot = k; M.sel = 0; return; }
      if (it.id === 'tuta') { page = 'tuta'; tc = TA.R.tinta | 0; M.sel = 0; return; }
      if (it.id === 'ali') {   // (gt71)
        if (TA.ha || G.money < ALI.prezzo) { C.flash('Non hai abbastanza soldi (' + ALI.prezzo + ' €)'); return; } TA.R.ha = 1; TA.R.tinta = tc; C.addMoney(-ALI.prezzo, 'tuta alare'); C.audio.cash(); G.st.clothes = (G.st.clothes || 0) + 1; C.talk(1.6); C.writeSave(); M.sel = 0;
        C.help.tip('tuta0', C.touch ? 'La tuta alare è tua: buttati da un aereo o da un elicottero e in caduta libera tocca ALI.' : 'La tuta alare è tua: buttati da un aereo o da un elicottero e in caduta libera premi E.', 9); return;
      }
      if (it.id === 'tinta') { TA.R.tinta = tc; C.audio.pickup('arm'); C.talk(0.8); C.writeSave(); return; }
      if (it.id === 'ward') { page = 'ward'; M.sel = 0; return; }
      if (it.id === 'back') { page = page === 'item' ? 'cat' : 'home'; M.sel = 0; return; }
      if (op === 'it') { V = variant(slot, k); page = 'item'; M.sel = 0; return; }
      if (op === 'c2') { V.c2i = (V.c2i + 1) % item(V.s, V.id).c2.length; return; }
      if (op === 'c3') { V.c3i = (V.c3i + 1) % item(V.s, V.id).c3.length; return; }
      if (op === 'off') { C.wear(bare(k)); C.audio.pickup('arm'); C.talk(0.8); return; }
      if (op === 'w') { const e = G.wardrobe[+k]; if (!e) return; C.wear(wearEntry(G.look, e)); C.audio.pickup('arm'); C.flash('Ti sei cambiato: ' + entryName(e).toLowerCase()); C.talk(1); return; }
      if (it.id === 'wear') { C.wear(vLook()); C.audio.pickup('arm'); C.flash('Ti sei cambiato: ' + item(V.s, V.id).n.toLowerCase()); C.talk(1); return; }
      if (it.id === 'buy') {
        const p = price(shop, V.s, V.id); if (G.money < p) { C.flash('Non hai abbastanza soldi (' + p + ' €)'); return; }
        const L = vLook(), e = entryOf(L, V.s);
        C.addMoney(-p, item(V.s, V.id).n.toLowerCase()); C.audio.cash(); G.wardrobe = normWardrobe([...W(), e], G.look); C.wear(L);
        G.st.clothes = (G.st.clothes || 0) + 1; C.talk(1.6); C.writeSave();
        C.help.tip('moda3', 'Comprato! Il capo è nel tuo guardaroba: in qualunque negozio di vestiti lo rimetti gratis, da «Il tuo guardaroba».', 8);
      }
    },
    onClose() { C.preview(null); if (TA) TA.prova(-1); },
  };
  function vLookOf(v) { const keep = V; V = v; const L = vLook(); V = keep; return L; }
}

// scheda della mappa: cosa vende e a quanto (dagli stessi dati del menu)
export function modaInfo(def) {
  const L = ['Ci entri a piedi dalla porta: davanti allo specchio ti provi i capi prima di comprarli.'];
  for (const { s, ids } of stock(def)) L.push(CATN[s] + ': ' + ids.map((id) => item(s, id).n.toLowerCase() + ' ' + price(def, s, id) + ' €').join(', ') + '.');
  if (CON_TUTA.has(def.k)) L.push(`Tuta alare: ${ALI.prezzo.toLocaleString('it-IT', { useGrouping: 'always' })} €.`);
  L.push('Quello che compri resta nel tuo guardaroba: in ogni negozio di vestiti lo rimetti gratis.');
  return { ty: modaType(def), L };
}

// ---------------------------------------------------------------- pezzi di geometria dei negozi
const _c = new THREE.Color();
const METAL = '#b8bbbf', BRASS = '#b89a5a', BLACKM = '#26272a';
// sfera nella geometria a colori (palloni, pomoli)
function ball(B, x, y, z, r, hex, seg = 10) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))).toNonIndexed(); g.translate(x, y, z);
  const p = g.attributes.position.array, n = g.attributes.normal.array; _c.set(hex);
  for (let i = 0; i < p.length; i += 3) { B.P.push(p[i], p[i + 1], p[i + 2]); B.N.push(n[i], n[i + 1], n[i + 2]); B.C.push(_c.r, _c.g, _c.b); }
  g.dispose();
}
// figura piatta verticale: punti (u, v) nel piano per (x, y, z) con la direzione orizzontale (ux, uz); si vede dai due lati
function flat(B, x, y, z, ux, uz, pts, hex) {
  const nx = uz, nz = -ux, P = pts.map(([u, v]) => [x + ux * u, y + v, z + uz * u]);
  B.quad(P, [nx, 0, nz], hex); B.quad(P.map((p) => [p[0] - nx * 0.006, p[1], p[2] - nz * 0.006]), [-nx, 0, -nz], hex);
}
// capo appeso di faccia (mostrato verso chi guarda): 'tee' maniche corte, 'long' maniche lunghe, 'coat' giacca lunga,
// 'pants' pantaloni; (x, y, z) è la cima della gruccia, (ux, uz) la larghezza del capo
function face(B, x, y, z, ux, uz, kind, col) {
  const F = (pts, c = col) => flat(B, x, y, z, ux, uz, pts, c), dk = shade(col, 0.78);
  F([[-0.008, 0], [0.008, 0], [0.008, 0.07], [-0.008, 0.07]], METAL);   // gancio
  if (kind === 'pants') {
    F([[-0.2, -0.02], [0.2, -0.02], [0.2, 0.005], [-0.2, 0.005]], METAL);
    F([[-0.19, -0.02], [-0.005, -0.02], [-0.02, -0.96], [-0.17, -0.96]]); F([[0.005, -0.02], [0.19, -0.02], [0.17, -0.96], [0.02, -0.96]]);
    F([[-0.19, -0.02], [0.19, -0.02], [0.19, -0.075], [-0.19, -0.075]], dk);
    return;
  }
  const L = kind === 'coat' ? 0.82 : 0.66;
  F([[-0.12, -0.02], [0.12, -0.02], [0.215, -0.075], [-0.215, -0.075]]);   // spalle
  F([[-0.215, -0.075], [0.215, -0.075], [0.205, -L], [-0.205, -L]]);       // corpo
  F([[-0.06, -0.02], [0.06, -0.02], [0.03, -0.09], [-0.03, -0.09]], dk);   // collo
  if (kind === 'tee') { F([[-0.215, -0.075], [-0.34, -0.17], [-0.285, -0.27], [-0.205, -0.2]]); F([[0.215, -0.075], [0.34, -0.17], [0.285, -0.27], [0.205, -0.2]]); }
  else { F([[-0.215, -0.075], [-0.285, -0.13], [-0.275, -L + 0.06], [-0.215, -L + 0.06]]); F([[0.215, -0.075], [0.285, -0.13], [0.275, -L + 0.06], [0.215, -L + 0.06]]); }
  if (kind === 'coat') { F([[-0.012, -0.09], [0.012, -0.09], [0.012, -L], [-0.012, -L]], dk); F([[-0.06, -0.02], [-0.012, -0.09], [-0.03, -0.3], [-0.09, -0.1]], dk); F([[0.06, -0.02], [0.012, -0.09], [0.03, -0.3], [0.09, -0.1]], dk); }
}
// capi appesi di fianco lungo un'asta (come stanno davvero): dal punto a al punto b, a quota y, lunghi secondo il tipo;
// runs: gruppi di [tipo, colori]; passo tra un capo e l'altro
function rail(B, a, b, y, runs, R, o = {}) {
  const dx = b[0] - a[0], dz = b[1] - a[1], Lr = Math.hypot(dx, dz), ux = dx / Lr, uz = dz / Lr, step = o.step ?? 0.07, w = o.w ?? 0.23;
  B.bar([a[0], y - 0.012, a[1]], [b[0], y - 0.012, b[1]], 0.025, 0.025, o.metal || METAL);
  let t = 0.12, r = 0, left = 0, kind = 'tee', cols = ['#888'];
  while (t < Lr - 0.12) {
    if (left <= 0) { [kind, cols] = runs[r++ % runs.length]; left = 4 + Math.floor(R() * 6); }
    const x = a[0] + ux * t, z = a[1] + uz * t, col = shade(pick(R, cols), 0.94 + R() * 0.1), Lg = kind === 'pants' ? 0.9 : kind === 'coat' ? 0.86 : kind === 'long' ? 0.7 : 0.62;
    const top = kind === 'pants' ? y - 0.08 : y - 0.06;
    B.bar([x - uz * w * (kind === 'pants' ? 0.82 : 0.9), top - Lg, z + ux * w * (kind === 'pants' ? 0.82 : 0.9)], [x + uz * w * (kind === 'pants' ? 0.82 : 0.9), top - Lg, z - ux * w * (kind === 'pants' ? 0.82 : 0.9)], kind === 'coat' ? 0.05 : 0.032, Lg, col);
    B.bar([x - uz * 0.012, top, z + ux * 0.012], [x + uz * 0.012, top, z - ux * 0.012], 0.01, y - top, METAL);   // gancio
    t += step * (kind === 'coat' ? 1.35 : 1) * (0.9 + R() * 0.2); left--;
  }
}
// pila di capi piegati (x, z il centro, y il piano), lunga lungo x se ax
function stack(B, x, y, z, n, cols, R, ax = true) {
  for (let i = 0; i < n; i++) {
    const c = shade(cols[i % cols.length], 0.95 + R() * 0.08), ox = (R() - 0.5) * 0.02, oz = (R() - 0.5) * 0.02, hx = ax ? 0.17 : 0.13, hz = ax ? 0.13 : 0.17, y0 = y + i * 0.052;
    B.box(x + ox - hx, x + ox + hx, y0, y0 + 0.046, z + oz - hz, z + oz + hz, c, '-y');
    B.box(x + ox - hx + 0.01, x + ox + hx - 0.01, y0 + 0.046, y0 + 0.05, z + oz - hz + 0.01, z + oz + hz - 0.01, shade(c, 0.8), '-y');
  }
}
// scarpa (o stivale) con la punta verso (dx, dz) asse x o z; sole: colore della suola
function shoe(B, x, y, z, dx, dz, col, sole, kind = 'shoe') {
  const P = (a, b, c, d, y0, y1, k) => { // a..b lungo la scarpa (dietro → punta), c..d di traverso
    if (dx) B.box(x + Math.min(a * dx, b * dx), x + Math.max(a * dx, b * dx), y + y0, y + y1, z + c, z + d, k, '-y');
    else B.box(x + c, x + d, y + y0, y + y1, z + Math.min(a * dz, b * dz), z + Math.max(a * dz, b * dz), k, '-y');
  };
  P(-0.13, 0.13, -0.048, 0.048, 0, 0.022, sole);
  if (kind === 'boot') { P(-0.13, 0.02, -0.044, 0.044, 0.022, 0.24, col); P(0.02, 0.13, -0.042, 0.042, 0.022, 0.07, col); }
  else if (kind === 'sandal') { P(-0.12, 0.12, -0.044, 0.044, 0.022, 0.03, col); P(0.02, 0.06, -0.046, 0.046, 0.03, 0.055, col); P(-0.06, -0.03, -0.046, 0.046, 0.03, 0.06, col); }
  else { P(-0.13, -0.01, -0.045, 0.045, 0.022, 0.085, col); P(-0.01, 0.13, -0.043, 0.043, 0.022, 0.055, col); P(-0.05, 0.04, -0.03, 0.03, 0.055, 0.075, shade(col, 0.85)); }
}
// paio di scarpe affiancate (di traverso rispetto alla punta)
function pair(B, x, y, z, dx, dz, col, sole, kind) { const ox = dz ? 0.058 : 0, oz = dx ? 0.058 : 0; shoe(B, x - ox, y, z - oz, dx, dz, col, sole, kind); shoe(B, x + ox + (dz ? 0.008 : 0), y, z + oz, dx, dz, col, sole, kind); }
// borsa: corpo, patta e fibbia dalla parte f (verso chi guarda: [0, -1], [1, 0], …), manico ad arco; w larga, h alta, d spessa
function bag(B, x, y, z, w, h, d, col, f = [0, -1]) {
  const ax = f[0] !== 0, hw = ax ? d / 2 : w / 2, hd = ax ? w / 2 : d / 2, X0 = x - hw, X1 = x + hw, Z0 = z - hd, Z1 = z + hd, dk = shade(col, 0.82), hc = shade(col, 0.7);
  B.box(X0, X1, y, y + h, Z0, Z1, col, '-y');
  if (ax) { const fx = f[0] > 0 ? X1 : X0; B.box(Math.min(fx, fx + f[0] * 0.012), Math.max(fx, fx + f[0] * 0.012), y + h * 0.55, y + h + 0.004, Z0 - 0.004, Z1 + 0.004, dk); B.box(Math.min(fx, fx + f[0] * 0.02), Math.max(fx, fx + f[0] * 0.02), y + h * 0.5, y + h * 0.6, z - 0.015, z + 0.015, BRASS); }
  else { const fz = f[1] > 0 ? Z1 : Z0; B.box(X0 - 0.004, X1 + 0.004, y + h * 0.55, y + h + 0.004, Math.min(fz, fz + f[1] * 0.012), Math.max(fz, fz + f[1] * 0.012), dk); B.box(x - 0.015, x + 0.015, y + h * 0.5, y + h * 0.6, Math.min(fz, fz + f[1] * 0.02), Math.max(fz, fz + f[1] * 0.02), BRASS); }
  const hy = y + h, hh = h * 0.5, L = ax ? hd : hw;   // manico: due montanti e la presa, nel piano della larghezza
  if (ax) { B.box(x - 0.008, x + 0.008, hy, hy + hh, z - L * 0.62 - 0.02, z - L * 0.62, hc); B.box(x - 0.008, x + 0.008, hy, hy + hh, z + L * 0.62, z + L * 0.62 + 0.02, hc); B.box(x - 0.008, x + 0.008, hy + hh - 0.02, hy + hh, z - L * 0.62 - 0.02, z + L * 0.62 + 0.02, hc); }
  else { B.box(x - L * 0.62 - 0.02, x - L * 0.62, hy, hy + hh, z - 0.008, z + 0.008, hc); B.box(x + L * 0.62, x + L * 0.62 + 0.02, hy, hy + hh, z - 0.008, z + 0.008, hc); B.box(x - L * 0.62 - 0.02, x + L * 0.62 + 0.02, hy + hh - 0.02, hy + hh, z - 0.008, z + 0.008, hc); }
}

// ---------------------------------------------------------------- manichini: il modello dell'eroe, bianco o nero, fermo in posa
class Dummy {
  constructor(look, x, z, a, y = 0) {
    this.HM = makeHero({ look }); this.G = this.HM.group;
    this.HM.pose({ speed: 0, ground: true, ph: 0, stun: 0, y: 0, stoop: 0, talk: false }, 0.016);
    const J = this.HM.J; J.la.rotation.z = -0.2; J.ra.rotation.z = 0.16; J.lf.rotation.x = -0.32; J.rf.rotation.x = -0.12; J.ll.rotation.x = -0.06; J.rl.rotation.x = 0.07; J.lk.rotation.x = 0.12;
    this.G.position.set(x, y, z); this.G.rotation.y = a;
    if (GENTE.ready) { let h = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1; const L = lookWear(look, () => (h = (h * 9301 + 0.49297) % 1)); L.dummy = 1; L.hair = null; L.bald = true; this.fig = new Figura(this.HM, L); this.HM.J.la.rotation.x = -0.08; this.fig.step({ still: 1 }, 0.05); }
  }
  get group() { return this.G; }
  dispose() { if (this.fig) this.fig.dispose(); this.G.traverse((o) => { if (o.isMesh && o.material) o.material.dispose(); }); }
}
const DUMMYSKIN = ['#ebe8e1', '#ebe8e1', '#d9d6cf', '#2a2a2d'];
// vestito del manichino: un aspetto credibile per il tipo di negozio, senza capelli
function dummyLook(R, kind, skin) {
  const L0 = { skin, hair: 'calvo', beard: 'nessuna', hat: 'nessuno', glasses: 'nessuno' }, P = (cat, ids) => { const id = pick(R, ids); return [id, Math.floor(R() * item(cat, id).c.length)]; };
  const outfit = {
    clothes: () => [P('top', ['maglietta', 'polo', 'camicia', 'felpa', 'giacca']), P('bottom', ['jeans', 'pantaloni', 'bermuda']), P('shoes', ['ginnastica', 'ginnastica', 'eleganti'])],
    boutique: () => [P('top', ['elegante', 'elegante', 'giacca', 'camicia']), P('bottom', ['eleganti', 'pantaloni']), P('shoes', ['eleganti'])],
    sports: () => [P('top', ['felpa', 'maglietta', 'canotta', 'polo']), P('bottom', ['tuta', 'tuta', 'bermuda']), P('shoes', ['ginnastica'])],
    leather: () => [P('top', ['pelle']), P('bottom', ['jeans', 'pantaloni']), P('shoes', ['stivali', 'eleganti'])],
    shoes: () => [P('top', ['camicia', 'polo']), P('bottom', ['pantaloni', 'jeans']), P('shoes', ['eleganti', 'stivali'])],
  }[kind]();
  let L = normLook(L0); ['top', 'bottom', 'shoes'].forEach((s, i) => { L = withItem(L, s, outfit[i][0], outfit[i][1]); });
  if (L.top === 'elegante' && L.bottom !== 'eleganti') L = withItem(L, 'bottom', 'eleganti', Math.floor(R() * 3));
  if (R() < (kind === 'sports' ? 0.4 : 0.22)) L = withItem(L, 'hat', kind === 'sports' ? 'visiera' : pick(R, ['coppola', 'paglia', 'visiera']), Math.floor(R() * 4));
  if (R() < 0.25) L = withItem(L, 'glasses', 'sole', Math.floor(R() * 4));
  return L;
}
// commessa o commesso: vestiti adatti al negozio, capelli e pelle a caso (adulti)
function clerkLook(R, kind) {
  const base = randomLook(R), long = ['lunghi', 'coda', 'chignon', 'caschetto'].includes(base.hair);
  let L = normLook({ skin: base.skin, hair: base.hair === 'cresta' ? 'corti' : base.hair, hairC: base.hairC, beard: long ? 'nessuna' : base.beard, beardC: base.beardC });
  const set = (s, ids, ci) => { const id = pick(R, ids); L = withItem(L, s, id, ci ?? Math.floor(R() * item(s, id).c.length)); };
  if (kind === 'boutique') { set('top', ['elegante']); set('bottom', ['eleganti'], Math.floor(R() * 3)); set('shoes', ['eleganti']); }
  else if (kind === 'sports') { set('top', ['polo', 'maglietta', 'felpa']); set('bottom', ['tuta', 'bermuda']); set('shoes', ['ginnastica']); }
  else if (kind === 'leather') { set('top', ['pelle', 'camicia']); set('bottom', ['jeans', 'pantaloni']); set('shoes', ['stivali', 'eleganti']); }
  else if (kind === 'shoes') { set('top', ['camicia', 'polo']); set('bottom', ['pantaloni', 'eleganti']); set('shoes', ['eleganti', 'stivali']); }
  else { set('top', ['maglietta', 'polo', 'camicia', 'felpa', 'giacca']); set('bottom', ['jeans', 'pantaloni']); set('shoes', ['ginnastica', 'eleganti']); }
  if (R() < 0.2) set('glasses', ['vista']);
  return L;
}
// colori per i capi in vendita (dalle tavolozze del catalogo: così quello che si vede è quello che si compra)
const palOf = (cat, id) => item(cat, id).c.map((q) => q[0]);
const RUNS = {
  clothes: () => [['tee', palOf('top', 'maglietta')], ['long', palOf('top', 'camicia')], ['pants', palOf('bottom', 'jeans')], ['long', palOf('top', 'felpa')], ['tee', palOf('top', 'polo')], ['coat', palOf('top', 'giacca')], ['pants', palOf('bottom', 'pantaloni')]],
  boutique: () => [['coat', palOf('top', 'elegante')], ['long', palOf('top', 'camicia')], ['pants', palOf('bottom', 'eleganti')], ['coat', palOf('top', 'giacca')]],
  sports: () => [['long', palOf('top', 'felpa')], ['pants', palOf('bottom', 'tuta')], ['tee', palOf('top', 'maglietta')], ['tee', palOf('top', 'canotta')], ['pants', palOf('bottom', 'bermuda')]],
  leather: () => [['coat', palOf('top', 'pelle')], ['coat', ['#3a2418', '#1c1c1e', '#6b3f22']]],
};

// ---------------------------------------------------------------- parti comuni delle stanze
// il fondo: camerini nell'angolo, lo specchio grande accanto (l'eroe ci si prova i capi), il bancone con la cassa e il commesso
// dall'altra parte. side = lato dei camerini e dello specchio (+1 o -1). Restituisce i punti per Interior.
function back(room, R, o) {
  const { B, hw, d, h } = room, s = o.side, X = (x) => x * s, bx = (x0, x1, ...r) => B.box(Math.min(X(x0), X(x1)), Math.max(X(x0), X(x1)), ...r);
  let mxIn = hw;   // dove finiscono i camerini
  if (o.booths) {   // camerini: pareti sottili, asta e tenda tirata a metà, sgabello e gancio dentro
    const bw = 1.18, bd = 1.35, n = o.booths, z0 = d - bd, W0 = o.boothC || '#e8e4dc', T = o.curtain || '#8a2a2e';
    for (let i = 0; i <= n; i++) { const x = hw - i * bw; if (i) bx(x - 0.03, x + 0.03, 0, 2.2, z0, d, W0); }
    bx(hw - n * bw - 0.03, hw, 2.2, 2.28, z0 - 0.03, z0 + 0.03, shade(W0, 0.8));
    for (let i = 0; i < n; i++) {
      const xa = hw - i * bw - 0.03, xb = hw - (i + 1) * bw + 0.03, open = 0.35 + R() * 0.25, xc = xa - (xa - xb) * (1 - open);
      for (let k = 0, m = 9; k < m; k++) {   // tenda a pieghe, tirata verso un lato
        const u0 = xa - (xa - xc) * k / m, u1 = xa - (xa - xc) * (k + 1) / m, zz = z0 + 0.02 + (k % 2 ? 0.045 : 0);
        B.quad([[X(u0), 0.06, zz], [X(u1), 0.06, z0 + 0.02 + ((k + 1) % 2 ? 0.045 : 0)], [X(u1), 2.17, z0 + 0.02 + ((k + 1) % 2 ? 0.045 : 0)], [X(u0), 2.17, zz]], [0, 0, -1], shade(T, k % 2 ? 0.82 : 1));
      }
      bx(xb + 0.25, xb + 0.6, 0, 0.45, d - 0.55, d - 0.2, '#6b4a30');   // sgabello
      B.box(X(xa - 0.4) - 0.03, X(xa - 0.4) + 0.03, 1.6, 1.66, d - 0.08, d, METAL);
      face(B, X(xa - 0.4), 1.6, d - 0.1, 1, 0, pick(R, ['tee', 'long', 'pants']), pick(R, ['#2f6db5', '#b3262b', '#e9e8e3', '#2b3140', '#5b5e3a']));
    }
    room.solid(Math.min(X(hw), X(hw - n * bw)), z0 - 0.05, Math.max(X(hw), X(hw - n * bw)), d, 2.3);
    mxIn = hw - n * bw;
  }
  // specchio grande sul muro di fondo, con la cornice; davanti un tappeto tondo: lì ci si prova i capi
  const mw = o.mirrorW || 1.15, mx = mxIn - (o.booths ? 0.35 : 0.6) - mw / 2, mh = Math.min(2.1, h - 0.6), FR = o.frame || '#2b2b2e';
  const M = new Mirror(mw, mh, { lamps: room.lamps, scale: LAMPS.n > 6 ? 0.6 : 0.4 }); M.mesh.position.set(X(mx), 0.12 + mh / 2, d - 0.045); M.mesh.rotation.y = Math.PI; room.group.add(M.mesh); room.own.push(M);
  bx(mx - mw / 2 - 0.07, mx + mw / 2 + 0.07, 0.05, 0.12, d - 0.07, d, FR); bx(mx - mw / 2 - 0.07, mx + mw / 2 + 0.07, 0.12 + mh, 0.19 + mh, d - 0.07, d, FR);
  bx(mx - mw / 2 - 0.07, mx - mw / 2, 0.12, 0.12 + mh, d - 0.07, d, FR); bx(mx + mw / 2, mx + mw / 2 + 0.07, 0.12, 0.12 + mh, d - 0.07, d, FR);
  const fz = d - 1.15, rug = o.rug || '#cfc6b4';
  for (let i = 0; i < 24; i++) { const a0 = i / 24 * Math.PI * 2, a1 = (i + 1) / 24 * Math.PI * 2; B.quad([[X(mx), 0.006, fz], [X(mx) + Math.sin(a0) * 0.62, 0.006, fz + Math.cos(a0) * 0.62], [X(mx) + Math.sin(a1) * 0.62, 0.006, fz + Math.cos(a1) * 0.62], [X(mx), 0.006, fz]], [0, 1, 0], i % 2 ? rug : shade(rug, 0.96)); }
  // bancone: dalla parte opposta, di traverso; la cassa, un pacco di buste, il commesso dietro
  const cw = Math.min(o.counterW || 2.6, hw - 0.9), c1 = -0.7, c0 = c1 - cw, cz0 = d - 1.95, cz1 = cz0 + 0.62, CW = o.counterC || '#e9e6df', TOP = o.top || '#2a2a2c';
  bx(c0, c1, 0, 0.08, cz0 + 0.03, cz1, '#1e1e20', '-y'); bx(c0, c1, 0.08, 0.98, cz0, cz1, CW, '-y'); bx(c0 - 0.03, c1 + 0.03, 0.98, 1.03, cz0 - 0.03, cz1 + 0.02, TOP, '-y');
  const tx = c0 + 0.45; bx(tx - 0.16, tx + 0.16, 1.03, 1.08, cz0 + 0.15, cz0 + 0.45, '#2a2a2e', '-y'); bx(tx - 0.13, tx + 0.13, 1.08, 1.3, cz0 + 0.38, cz0 + 0.42, '#1b1c1f', '-y'); bx(tx - 0.11, tx + 0.11, 1.1, 1.28, cz0 + 0.375, cz0 + 0.38, '#3f6a8a', '-y');
  for (let i = 0; i < 3; i++) bag(B, X(c1 - 0.35 - i * 0.03), 1.03, cz0 + 0.3 + i * 0.1, 0.3, 0.26, 0.08, o.bagC || '#efe9dc');
  room.solid(Math.min(X(c0), X(c1)) - 0.03, cz0 - 0.03, Math.max(X(c0), X(c1)) + 0.03, d, 1.05);
  // dietro il bancone: scaffale basso con le scatole, l'insegna col nome sopra
  bx(c0, c1, 0, 1.1, d - 0.4, d, shade(CW, 0.85)); for (let x = c0 + 0.1; x < c1 - 0.3; x += 0.42) bx(x, x + 0.36, 1.1, 1.1 + 0.18 + ((x * 7) % 0.1), d - 0.34, d - 0.06, pick(R, o.boxes || ['#d9cbb0', '#e9e8e3', '#b8a27a']), '-y');
  const clx = c0 + cw * 0.55, cl = new Person({ kind: 'commesso', staff: true, x: X(clx), z: cz1 + 0.5, a: Math.PI, turn: 1.4, colors: { look: clerkLook(R, o.kind) } });
  room.npc.push(cl);
  return { mx: X(mx), fz, side: s, clerk: [cl.x, cl.z], counter: [X(c0), X(c1), cz0, cz1], lampX: X(mx) };
}
// vetrine ai lati della porta, coi rialzi per i manichini (o per le scarpe); restituisce i rialzi [x0, x1]
function front(room, o) {
  const { B, hw, dw, h } = room, y0 = o.sill ?? 0.3, y1 = Math.min(h - 0.7, 2.75), PL = o.plinth || '#d8d4ca';
  const L = [[-hw + 0.45, -dw - 0.45], [dw + 0.45, hw - 0.45]];
  for (const [x0, x1] of L) { room.window(x0, x1, y0, y1); B.box(x0, x1, 0, y0, 0, 1.05, PL, '-y-z'); room.solid(x0, 0, x1, 1.05, y0); }
  return L.map(([x0, x1]) => [x0, x1, y0]);
}
// insegna del negozio; se le lettere si confondono col fondo (chiaro su
// chiaro o scuro su scuro) passano al colore opposto
const lum = (h) => { const v = parseInt(h.slice(1), 16); return (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; };
const sign = (room, def, x, y, w, o) => {
  if (o.bg && o.fg && Math.abs(lum(o.bg) - lum(o.fg)) < 0.4) o = { ...o, fg: lum(o.bg) > 0.5 ? '#26262a' : '#ffffff' };
  return board(room, def.n || 'Abbigliamento', x, y, room.d - 0.03, w, 0.42, [0, 0, -1], o);
};

// ---------------------------------------------------------------- le stanze
const ROOMK = { clothes: buildClothes, boutique: buildBoutique, shoes: buildShoes, sports: buildSports, leather: buildLeather };
export function buildModa(def, R) {
  const T = typeOf(def), b = ROOMK[T.room](def, R, def.k === 'outdoor');
  return b;
}
// passa a Interior: i punti del bancone e la prova davanti allo specchio (l'eroe guarda la stanza, la camera lo inquadra di tre
// quarti dalla parte della sala, non da quella dei camerini)
function finish(room, P, keep) {
  return room.finish({ keep, counter: { buy: [P.mx, P.fz], clerk: P.clerk, face: Math.PI, view: { d: 2.9, y: 1.0, a: 0.55 * P.side, arc: 1.75 } } });
}
// manichini: dentro le vetrine (di spalle, guardano la strada), o su un rialzo in sala
function dummies(room, R, kind, spots) {
  const skin = pick(R, DUMMYSKIN), keep = [];
  for (const [x, z, a, y] of spots) {
    const D = new Dummy(dummyLook(R, kind, skin), x, z, a, y || 0); room.group.add(D.G); room.own.push(D); keep.push(D);
    if (!y) { room.B.cyl(x, 0.03, z, 0.26, 0.06, '#d9d6cf', false, 18); room.round(x, z, 0.3); }
  }
  return keep;
}
// clienti che guardano la merce (0-2), girati verso uno scaffale
function shoppers(room, R, spots) {
  const n = Math.min(spots.length, Math.floor(R() * 3));
  for (let i = 0; i < n; i++) { const [x, z, a] = spots.splice(Math.floor(R() * spots.length), 1)[0]; room.npc.push(new Person({ kind: 'cliente', x, z, a, turn: 0.35, colors: { look: randomLook(R) } })); }
}

const PAL_CLOTHES = [   // muro, zoccolo (o colore di accento), pavimento
  { wall: '#f1eee8', band: '#8fa38a', floor: ['planks', '#c9a67a', '#bf9b70'], curtain: '#6d7d68' },
  { wall: '#efece6', band: '#b5653f', floor: ['terrazzo', '#cfcbc3', '#cfcbc3'], curtain: '#a24a2c' },
  { wall: '#eef0f2', band: '#2f3e57', floor: ['tiles', '#e6e3dd', '#dcd8d0'], curtain: '#2f3e57' },
  { wall: '#f3f1ec', band: '#2a2a2c', floor: ['planks', '#a98458', '#9d7a50'], curtain: '#3a3a3c' },
  { wall: '#f2ebe2', band: '#c98f8f', floor: ['terrazzo', '#e2dcd2', '#e2dcd2'], curtain: '#b06a6a' },
];
// ---- abbigliamento: aste lungo i muri coi capi appesi, mensole con le pile, stender e tavoli in sala, manichini, camerini
function buildClothes(def, R) {
  const w = Math.round(span(R, 9.5, 11.5) * 4) / 4, d = Math.round(span(R, 9.5, 11) * 4) / 4, h = Math.round(span(R, 3.4, 3.8) * 20) / 20, hw = w / 2;
  const P0 = pick(R, PAL_CLOTHES), side = R() < 0.5 ? -1 : 1, room = new Room({ w, d, h, door: def.w || 1.3 }), { B } = room, runs = RUNS.clothes();
  room.floor(P0.floor[0], P0.floor[1], P0.floor[2], R, 0.6);
  const win = front(room, { plinth: shade(P0.wall, 0.92) });
  room.walls(P0.wall, shade(P0.wall, 0.94), 0.12, { skirt: P0.band, frame: '#2b2b2e' }); room.ceiling('#f6f5f2'); room.outside(R);
  // muri lunghi: due file di aste (sopra e sotto) e una mensola in alto con le pile; ogni tanto un capo di faccia
  const P = back(room, R, { side, booths: 2, curtain: P0.curtain, kind: 'clothes', counterC: shade(P0.wall, 0.97), top: P0.band });
  for (const sx of [-1, 1]) {
    const x = sx * (hw - 0.3), z0 = 1.4, z1 = sx === side ? d - 1.55 : d - 2.1, xw = sx * (hw - 0.012);
    B.quad([[xw, 0.12, z0 - 0.2], [xw, 0.12, z1 + 0.1], [xw, h - 0.5, z1 + 0.1], [xw, h - 0.5, z0 - 0.2]], [-sx, 0, 0], P0.band);   // pannello colorato dietro la merce
    rail(B, [x, z0], [x, z1], 2.02, [runs[0], runs[1], runs[3], runs[5]], R); rail(B, [x, z0 + 0.4], [x, z1], 1.12, [runs[2], runs[4], runs[6]], R, { step: 0.08 });
    for (const z of [z0 - 0.05, z1 + 0.05]) B.box(x - 0.02, x + 0.02, 0, 2.28, z - 0.02, z + 0.02, METAL);
    B.box(Math.min(sx * (hw - 0.45), xw), Math.max(sx * (hw - 0.45), xw), 2.28, 2.32, z0 - 0.1, z1 + 0.1, shade(P0.wall, 0.9));
    for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.55) stack(B, sx * (hw - 0.24), 2.32, z, 3 + Math.floor(R() * 3), [pick(R, palOf('top', 'maglietta')), pick(R, palOf('top', 'felpa'))], R, false);
    room.solid(Math.min(sx * (hw - 0.55), xw), z0 - 0.1, Math.max(sx * (hw - 0.55), xw), z1 + 0.1, 2.2);
  }
  // in sala, nella metà verso la porta: un tavolo con le pile e uno stender (rotondo o dritto); a volte un manichino sul rialzo
  const tz = 2.8 + R() * 0.6, tx = -side * (hw * 0.42), T0 = pick(R, ['#d8c4a0', '#e8e4dc', '#4a3a2c', '#c9b48e']);
  B.box(tx - 0.85, tx + 0.85, 0.74, 0.79, tz - 0.48, tz + 0.48, T0); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(tx + a * 0.78 - 0.03, tx + a * 0.78 + 0.03, 0, 0.74, tz + b * 0.42 - 0.03, tz + b * 0.42 + 0.03, shade(T0, 0.6), '-y');
  for (const [k, x] of [-0.55, -0.15, 0.25, 0.6].entries()) stack(B, tx + x, 0.79, tz + (k % 2 ? 0.18 : -0.18), 2 + Math.floor(R() * 4), [pick(R, palOf('top', k % 2 ? 'polo' : 'maglietta'))], R);
  room.solid(tx - 0.85, tz - 0.48, tx + 0.85, tz + 0.48, 0.8);
  const rz = Math.min(d - 4.6, tz + 2.3), rx = -side * hw * 0.38;
  if (R() < 0.5) {   // stender tondo: palo, anello, capi tutt'attorno
    B.cyl(rx, 0.02, rz, 0.32, 0.04, METAL, false, 16); B.cyl(rx, 0.75, rz, 0.025, 1.5, METAL, false, 8);
    for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2; B.bar([rx + Math.sin(a0) * 0.55, 1.42, rz + Math.cos(a0) * 0.55], [rx + Math.sin(a1) * 0.55, 1.42, rz + Math.cos(a1) * 0.55], 0.02, 0.02, METAL); }
    const run = pick(R, runs);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), Lg = run[0] === 'pants' ? 0.85 : 0.7; B.bar([rx + s * 0.34, 1.4 - Lg, rz + c * 0.34], [rx + s * 0.76, 1.4 - Lg, rz + c * 0.76], 0.03, Lg, shade(pick(R, run[1]), 0.94 + R() * 0.1)); }
    room.round(rx, rz, 0.8);
  } else {   // stender dritto
    const x0 = rx - 0.9, x1 = rx + 0.9;
    for (const x of [x0, x1]) { B.box(x - 0.02, x + 0.02, 0, 1.55, rz - 0.02, rz + 0.02, METAL); B.box(x - 0.02, x + 0.02, 0, 0.03, rz - 0.3, rz + 0.3, METAL); }
    rail(B, [x0, rz], [x1, rz], 1.55, [pick(R, runs), pick(R, runs)], R, { step: 0.075 });
    room.solid(x0 - 0.05, rz - 0.3, x1 + 0.05, rz + 0.3, 1.6);
  }
  const keep = dummies(room, R, 'clothes', [[(win[0][0] + win[0][1]) / 2, 0.55, Math.PI + 0.35, win[0][2]], [(win[1][0] + win[1][1]) / 2, 0.55, Math.PI - 0.35, win[1][2]]].concat(R() < 0.6 ? [[side * hw * 0.3, 2.6, Math.PI - side * 0.4]] : []));
  plant(room, side * (hw - 0.5), 1.45, { s: 0.85, pot: '#e8e4dc' });
  sign(room, def, (P.counter[0] + P.counter[1]) / 2, Math.min(h - 0.35, 2.6), Math.min(Math.abs(P.counter[1] - P.counter[0]) + 0.4, 3.2), { bg: P0.band, fg: '#ffffff', font: 'sans-serif', weight: 700 });
  // luci: la prova prima di tutto (davanti allo specchio), poi la sala e il bancone
  room.lamp(P.lampX, d - 1.9, 'panel', [1, 0.95, 0.88], { I: 0.75, R: 6 });
  for (const [x, z] of [[-hw / 2, 2.2], [hw / 2, 2.2], [-hw / 2, d * 0.55], [hw / 2, d * 0.55]]) room.lamp(x, z, 'panel', [1, 0.93, 0.82], { I: 0.62, R: 7 });
  room.lamp((P.counter[0] + P.counter[1]) / 2, d - 1.2, 'tube', [1, 0.92, 0.8], { I: 0.45, R: 5 });
  shoppers(room, R, [[sx1(hw, -1) + 0.9, 3.2, -Math.PI / 2], [sx1(hw, 1) - 0.9, 4.4, Math.PI / 2], [tx, tz - 1.0, 0]]);
  return finish(room, P, keep);
}
const sx1 = (hw, s) => s * (hw - 0.3);

// ---- boutique: poca merce ben illuminata su aste d'ottone, muri scuri o chiari con l'oro, poltrona, tavolo tondo, lampadari
const PAL_BOUT = [
  { wall: '#203a33', band: '#15261f', floor: ['planks', '#5a3a22', '#4e3220'], frame: BRASS, curtain: '#14261f', light: '#f4efe6' },
  { wall: '#2c2d31', band: '#1c1d20', floor: ['terrazzo', '#e4e0d8', '#e4e0d8'], frame: BRASS, curtain: '#5a1e28', light: '#f2efe9' },
  { wall: '#f1ece3', band: '#1d1d1f', floor: ['planks', '#7a5434', '#6e4a2c'], frame: '#1d1d1f', curtain: '#c9b48e', light: '#ffffff' },
  { wall: '#4a1f28', band: '#2a1016', floor: ['terrazzo', '#d9d4ca', '#d9d4ca'], frame: BRASS, curtain: '#2a1016', light: '#f3eee6' },
];
function buildBoutique(def, R) {
  const w = Math.round(span(R, 8, 9.5) * 4) / 4, d = Math.round(span(R, 8.5, 10) * 4) / 4, h = Math.round(span(R, 3.7, 4.2) * 20) / 20, hw = w / 2;
  const P0 = pick(R, PAL_BOUT), side = R() < 0.5 ? -1 : 1, room = new Room({ w, d, h, door: def.w || 1.3 }), { B } = room, runs = RUNS.boutique();
  room.floor(P0.floor[0], P0.floor[1], P0.floor[2], R, 0.8);
  const win = front(room, { plinth: shade(P0.band, 1.3), sill: 0.4 });
  room.walls(P0.wall, P0.band, 1.0, { rail: P0.frame, skirt: P0.band, frame: '#1d1d1f', jamb: shade(P0.wall, 0.9) }); room.ceiling(shade(P0.light, 0.97)); room.outside(R);
  const P = back(room, R, { side, booths: 1, curtain: P0.curtain, kind: 'boutique', frame: P0.frame, mirrorW: 1.3, counterC: P0.band, top: '#e8e4dc', boxes: ['#1d1d1f', '#e8e4dc', BRASS], bagC: '#1d1d1f', rug: shade(P0.curtain, 1.4), boothC: shade(P0.wall, 0.92) });
  // sui fianchi: nicchie illuminate con un'asta d'ottone e pochi capi distanziati
  for (const sx of [-1, 1]) {
    const x = sx * (hw - 0.32), z0 = 1.5, z1 = sx === side ? d - 3.0 : d - 2.2, n = Math.max(1, Math.floor((z1 - z0) / 1.8));
    for (let i = 0; i < n; i++) {
      const a = z0 + (z1 - z0) * i / n + 0.1, b = z0 + (z1 - z0) * (i + 1) / n - 0.1, xw = sx * (hw - 0.012);
      B.quad([[xw, 0.4, a], [xw, 0.4, b], [xw, 2.55, b], [xw, 2.55, a]], [-sx, 0, 0], shade(P0.wall, 1.25));
      B.box(Math.min(sx * (hw - 0.5), xw), Math.max(sx * (hw - 0.5), xw), 2.55, 2.6, a, b, P0.frame);
      rail(room.B, [x, a + 0.1], [x, b - 0.1], 1.85, [pick(R, runs)], R, { step: 0.17, metal: BRASS });
      room.L.box(Math.min(sx * (hw - 0.45), xw), Math.max(sx * (hw - 0.45), xw), 2.545, 2.55, a + 0.1, b - 0.1, '#fff4dc', '+y');   // striscia di luce
    }
    room.solid(Math.min(sx * (hw - 0.6), sx * hw), z0, Math.max(sx * (hw - 0.6), sx * hw), z1, 2.0);
  }
  // in sala: tavolo tondo con le pile e un vaso; poltrona di velluto vicino ai camerini
  const tx = -side * hw * 0.3, tz = 3.0 + R() * 0.5, T0 = pick(R, ['#1d1d1f', '#5a3a22', '#e8e4dc']);
  B.cyl(tx, 0.76, tz, 0.62, 0.05, T0, false, 24); B.cyl(tx, 0.38, tz, 0.09, 0.72, shade(T0, 0.8), false, 10); B.cyl(tx, 0.02, tz, 0.35, 0.04, shade(T0, 0.8), false, 16);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; stack(B, tx + Math.sin(a) * 0.32, 0.785, tz + Math.cos(a) * 0.32, 2 + Math.floor(R() * 3), [pick(R, palOf('top', 'camicia'))], R); }
  B.cyl(tx, 0.92, tz, 0.07, 0.24, '#e8e4dc', false, 12); for (let i = 0; i < 5; i++) ball(B, tx + Math.sin(i * 1.3) * 0.08, 1.12 + (i % 2) * 0.05, tz + Math.cos(i * 1.3) * 0.08, 0.055, pick(R, ['#f2f0ea', '#e8b8c0', '#c9d8a8']), 8);
  room.round(tx, tz, 0.65);
  const ax = side * (hw - 0.62), az = d - 2.4, V0 = pick(R, ['#7a1f2a', '#1f3b5a', '#2f5a3a', '#c9a227']), bk = side > 0 ? [ax + 0.28, ax + 0.42] : [ax - 0.42, ax - 0.28];   // poltrona: schienale verso il muro
  B.box(ax - 0.42, ax + 0.42, 0.12, 0.45, az - 0.4, az + 0.4, V0); B.box(bk[0], bk[1], 0.45, 0.98, az - 0.4, az + 0.4, V0);
  for (const sz of [-1, 1]) B.box(ax - 0.42, ax + 0.42, 0.12, 0.68, az + sz * 0.4 - (sz > 0 ? 0.12 : 0), az + sz * 0.4 + (sz > 0 ? 0 : 0.12), shade(V0, 0.85));
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(ax + a * 0.36 - 0.025, ax + a * 0.36 + 0.025, 0, 0.12, az + b * 0.34 - 0.025, az + b * 0.34 + 0.025, BRASS);
  room.solid(ax - 0.45, az - 0.42, ax + 0.45, az + 0.42, 0.95);
  const keep = dummies(room, R, 'boutique', [[(win[0][0] + win[0][1]) / 2, 0.55, Math.PI + 0.4, win[0][2]], [(win[1][0] + win[1][1]) / 2, 0.55, Math.PI - 0.4, win[1][2]]]);
  plant(room, -side * (hw - 0.5), d - 2.6, { s: 1.1, pot: P0.frame });
  sign(room, def, (P.counter[0] + P.counter[1]) / 2, Math.min(h - 0.4, 2.75), Math.min(Math.abs(P.counter[1] - P.counter[0]) + 0.2, 3.0), { bg: P0.band, fg: '#d9bf86', frame: P0.frame });
  // luci: lampadari (sfere) e faretti caldi
  room.lamp(P.lampX, d - 1.9, 'panel', [1, 0.93, 0.82], { I: 0.75, R: 6 });
  room.lamp(tx, tz, 'globe', [1, 0.86, 0.66], { I: 0.65, R: 6.5, hang: 1.1 });
  // le luci appese stanno di lato rispetto all'insegna (o corte sopra il bancone): non la coprono a chi entra
  const cx = (P.counter[0] + P.counter[1]) / 2;
  for (const [x, z] of [[-hw / 2, 1.8], [hw / 2, 1.8], [-Math.sign(cx) * hw * 0.35, d * 0.62]]) room.lamp(x, z, 'globe', [1, 0.86, 0.66], { I: 0.55, R: 6.5, hang: 0.8 });
  room.lamp(cx, d - 1.2, 'pendant', [1, 0.86, 0.66], { I: 0.45, R: 5, shade: P0.frame, hang: 0.45 });
  shoppers(room, R, [[sx1(hw, -side) + side * 0.95, 3.6, -side * Math.PI / 2], [tx + 0.9, tz + 0.6, -Math.PI / 2 - 0.4]]);
  return finish(room, P, keep);
}

// ---- calzature: muri di scaffali con le scarpe, panche in mezzo con gli specchi bassi, il bancone e lo specchio grande in fondo
const PAL_SHOES = [
  { wall: '#f2efe9', shelf: '#e8e4dc', floor: ['planks', '#b48a5e', '#a87f55'], bench: '#3a4a5a' },
  { wall: '#e9e6e0', shelf: '#4a3a2c', floor: ['tiles', '#d4cfc6', '#c8c2b8'], bench: '#8a2a2e' },
  { wall: '#f4f1ea', shelf: '#2b2b2e', floor: ['terrazzo', '#dcd6cb', '#dcd6cb'], bench: '#c9a227' },
];
function buildShoes(def, R) {
  const w = Math.round(span(R, 8.5, 10) * 4) / 4, d = Math.round(span(R, 8.5, 10) * 4) / 4, h = Math.round(span(R, 3.3, 3.6) * 20) / 20, hw = w / 2;
  const P0 = pick(R, PAL_SHOES), side = R() < 0.5 ? -1 : 1, room = new Room({ w, d, h, door: def.w || 1.3 }), { B } = room;
  const kinds = SHOES.map((q) => [q.id === 'stivali' ? 'boot' : q.id === 'sandali' ? 'sandal' : 'shoe', q.c]);
  room.floor(P0.floor[0], P0.floor[1], P0.floor[2], R, 0.6);
  const win = front(room, { plinth: shade(P0.wall, 0.92), sill: 0.35 });
  room.walls(P0.wall, shade(P0.wall, 0.95), 0.12, { skirt: P0.shelf, frame: '#2b2b2e' }); room.ceiling('#f6f5f2'); room.outside(R);
  const P = back(room, R, { side, booths: 0, kind: 'shoes', counterC: P0.shelf, top: '#e8e4dc', boxes: ['#c9a27e', '#e9e8e3', '#1d1d1f', '#b3262b'], bagC: '#e9e8e3' });
  // nelle vetrine: cubi con un paio ciascuno
  for (const [x0, x1, y0] of win) for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.75) { const hh = 0.12 + R() * 0.25, [k, c] = pick(R, kinds), q = pick(R, c); B.box(x - 0.2, x + 0.2, y0, y0 + hh, 0.35, 0.75, shade(P0.wall, 0.96), '-y'); pair(B, x, y0 + hh, 0.55, 0, -1, q[0], q[2] || '#e8e8e6', k); }
  // scaffali a muro: ripiani obliqui con le paia (punte verso la sala), montanti ogni metro
  for (const sx of [-1, 1]) {
    const z0 = 1.3, z1 = sx === side ? d - 1.4 : d - 2.15, xw = sx * hw, xi = sx * (hw - 0.36);
    for (let z = z0; z <= z1 + 1e-3; z += (z1 - z0) / Math.max(1, Math.round((z1 - z0) / 1.0))) B.box(Math.min(xi, xw), Math.max(xi, xw), 0, 2.45, z - 0.025, z + 0.025, P0.shelf);
    B.box(Math.min(xi, xw), Math.max(xi, xw), 2.45, 2.5, z0 - 0.025, z1 + 0.025, P0.shelf);
    for (const [r, y] of [0.12, 0.5, 0.88, 1.26, 1.64, 2.02].entries()) {
      B.box(Math.min(xi, xw), Math.max(xi, xw), y - 0.025, y, z0, z1, shade(P0.shelf, 0.92), '');
      for (let z = z0 + 0.25; z < z1 - 0.15; z += 0.32 + R() * 0.06) { if (R() < 0.12) continue; const [k, c] = pick(R, r === 0 ? kinds.slice(2) : kinds), q = pick(R, c); pair(B, sx * (hw - 0.18), y, z, -sx, 0, q[0], q[2] || '#e8e8e6', k); }
    }
    room.solid(Math.min(xi, xw), z0 - 0.03, Math.max(xi, xw), z1 + 0.03, 2.5);
  }
  // panche imbottite in mezzo, uno specchio basso inclinato in fondo a ciascuna, poggiapiedi
  const bz0 = 2.4, nb = d > 9.2 ? 2 : 1;
  for (let i = 0; i < nb; i++) {
    const bz = bz0 + i * 2.1, bx = -side * 0.9;
    B.box(bx - 0.9, bx + 0.9, 0.38, 0.47, bz - 0.24, bz + 0.24, P0.bench); B.box(bx - 0.88, bx + 0.88, 0, 0.38, bz - 0.2, bz + 0.2, shade(P0.shelf, 0.8), '-y');
    room.solid(bx - 0.9, bz - 0.24, bx + 0.9, bz + 0.24, 0.47);
    const mx = bx + side * 1.25; B.box(mx - 0.22, mx + 0.22, 0, 0.04, bz - 0.18, bz + 0.18, '#2b2b2e');
    const M = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshPhongMaterial({ color: '#9fb0bc', shininess: 90, specular: '#ffffff' })); M.position.set(mx, 0.3, bz); M.rotation.set(-0.22, -side * Math.PI / 2, 0, 'YXZ'); room.group.add(M); room.own.push({ dispose: () => M.material.dispose() });
    B.box(mx - 0.02, mx + 0.02, 0.04, 0.55, bz - 0.22, bz + 0.22, '#2b2b2e', '-y'); room.round(mx, bz, 0.3);
    B.box(bx - 0.18, bx + 0.18, 0, 0.16, bz - 0.62, bz - 0.42, shade(P0.bench, 0.8));   // poggiapiedi
  }
  // un tavolo basso con qualche paio in vetrina, verso la porta
  const tx = side * hw * 0.35, tz = 2.7;
  B.box(tx - 0.55, tx + 0.55, 0, 0.42, tz - 0.4, tz + 0.4, shade(P0.shelf, 1.05), '-y'); for (let i = 0; i < 3; i++) { const [k, c] = pick(R, kinds), q = pick(R, c); pair(B, tx - 0.32 + i * 0.32, 0.42, tz + (i % 2 ? 0.12 : -0.12), 0, -1, q[0], q[2] || '#e8e8e6', k); }
  room.solid(tx - 0.55, tz - 0.4, tx + 0.55, tz + 0.4, 0.45);
  plant(room, side * (hw - 0.5), 0.6 + 0.6, { s: 0.8 });
  sign(room, def, (P.counter[0] + P.counter[1]) / 2, Math.min(h - 0.35, 2.55), Math.min(Math.abs(P.counter[1] - P.counter[0]) + 0.3, 3.0), { bg: P0.bench, fg: '#ffffff', font: 'sans-serif', weight: 700 });
  room.lamp(P.lampX, d - 1.9, 'panel', [1, 0.95, 0.88], { I: 0.75, R: 6 });
  for (const [x, z] of [[-hw / 2, 2.0], [hw / 2, 2.0], [-hw / 2, d * 0.58], [hw / 2, d * 0.58]]) room.lamp(x, z, 'panel', [1, 0.93, 0.84], { I: 0.62, R: 7 });
  room.lamp((P.counter[0] + P.counter[1]) / 2, d - 1.2, 'tube', [1, 0.92, 0.8], { I: 0.45, R: 5 });
  shoppers(room, R, [[-side * 0.9, bz0 - 0.62, 0], [sx1(hw, side) - side * 0.75, 3.6, side * Math.PI / 2]]);
  return finish(room, P, []);
}

// ---- articoli sportivi (e montagna): muro a doghe con le scarpe da ginnastica, tute e felpe appese, ceste di palloni,
// (montagna: zaini, scarponi e una tenda), striscia colorata, pavimento da palestra
const PAL_SPORT = [
  { wall: '#f4f4f2', band: '#d4231c', floor: ['planks', '#d8b37a', '#d0aa70'] },
  { wall: '#f2f4f6', band: '#1f5fbf', floor: ['tiles', '#5a5e64', '#55595f'] },
  { wall: '#f3f4f0', band: '#1f8a4f', floor: ['tiles', '#2f3a33', '#2c362f'] },
  { wall: '#f6f4ef', band: '#e8701e', floor: ['planks', '#c99c66', '#c09360'] },
];
function buildSports(def, R, outdoor) {
  const w = Math.round(span(R, 10.5, 12.5) * 4) / 4, d = Math.round(span(R, 10, 12) * 4) / 4, h = Math.round(span(R, 3.7, 4.2) * 20) / 20, hw = w / 2;
  const P0 = pick(R, PAL_SPORT), side = R() < 0.5 ? -1 : 1, room = new Room({ w, d, h, door: def.w || 1.3 }), { B } = room, runs = RUNS.sports();
  room.floor(P0.floor[0], P0.floor[1], P0.floor[2], R, 0.5);
  const win = front(room, { plinth: '#e8e8e6' });
  room.walls(P0.wall, '#3a3c40', 0.15, { frame: '#2b2b2e' }); room.ceiling('#f2f2f0'); room.outside(R);
  // striscia colorata in alto su tutti i muri
  for (const [a, b, n] of [[[-hw, 0], [-hw, d], [1, 0, 0]], [[hw, 0], [hw, d], [-1, 0, 0]], [[-hw, d], [hw, d], [0, 0, -1]]]) { const o = 0.012; B.quad([[a[0] + n[0] * o, h - 0.75, a[1] + n[2] * o], [b[0] + n[0] * o, h - 0.75, b[1] + n[2] * o], [b[0] + n[0] * o, h - 0.45, b[1] + n[2] * o], [a[0] + n[0] * o, h - 0.45, a[1] + n[2] * o]], n, P0.band); }
  const P = back(room, R, { side, booths: 2, curtain: P0.band, kind: 'sports', counterC: '#2b2b2e', top: P0.band, boxes: ['#e9e8e3', P0.band, '#2b2b2e'], bagC: P0.band });
  // muro a doghe (lato dei camerini): mensoline con una scarpa ciascuna, di traverso; (montagna: scarponi e zaini)
  {
    const sx = side, z0 = 1.3, z1 = d - 1.55, xw = sx * (hw - 0.012);
    for (let y = 0.4; y < 2.6; y += 0.12) B.box(Math.min(xw, sx * (hw - 0.03)), Math.max(xw, sx * (hw - 0.03)), y, y + 0.1, z0, z1, '#e6e4df', '-y');
    const gs = [P0.band, '', '#eeeeea'];   // la scarpa del colore del negozio
    for (const y of [0.55, 0.95, 1.35, 1.75, 2.15]) for (let z = z0 + 0.3; z < z1 - 0.2; z += 0.42) {
      B.box(Math.min(sx * (hw - 0.26), xw), Math.max(sx * (hw - 0.26), xw), y - 0.02, y, z - 0.08, z + 0.08, '#c9cbcf');
      const q = R() < 0.3 ? gs : pick(R, item('shoes', outdoor && y < 1.2 ? 'stivali' : 'ginnastica').c);
      if (outdoor && y > 1.6) bag(B, sx * (hw - 0.16), y, z, 0.26, 0.34, 0.16, pick(R, ['#c0392b', '#1f5fbf', '#2f5a3a', '#e8701e', '#3a3c40']), [-sx, 0]);   // zaini
      else shoe(B, sx * (hw - 0.14), y, z, 0, 1, q[0], q[2] || '#eeeeea', outdoor && y < 1.2 ? 'boot' : 'shoe');
    }
    room.solid(Math.min(sx * (hw - 0.3), xw), z0, Math.max(sx * (hw - 0.3), xw), z1, 2.6);
  }
  // l'altro muro: due aste di tute e felpe, sopra le maglie di faccia
  {
    const sx = -side, x = sx * (hw - 0.3), z0 = 1.3, z1 = d - 2.15, xw = sx * (hw - 0.012);
    rail(B, [x, z0], [x, z1], 1.8, runs.slice(0, 3), R); rail(B, [x, z0 + 0.3], [x, z1], 1.02, runs.slice(1), R, { step: 0.08 });
    for (const z of [z0 - 0.05, z1 + 0.05]) B.box(x - 0.02, x + 0.02, 0, 2.2, z - 0.02, z + 0.02, METAL);
    for (let z = z0 + 0.5; z < z1 - 0.3; z += 0.9) face(B, sx * (hw - 0.05), 2.75, z, 0, -sx, 'tee', pick(R, [P0.band, '#e9e8e3', '#1e1f22', pick(R, palOf('top', 'maglietta'))]));
    room.solid(Math.min(sx * (hw - 0.55), xw), z0 - 0.1, Math.max(sx * (hw - 0.55), xw), z1 + 0.1, 2.2);
  }
  // in sala: ceste di palloni (o una tenda per la montagna), uno stender di felpe, un tavolo di magliette
  const cx = -side * hw * 0.35, cz = 2.6;
  if (outdoor) {   // tenda a cupola: due mezze ellissi incrociate, telo colorato, ingresso scuro
    const tc = pick(R, ['#e8701e', '#2f5a3a', '#c9a227', '#1f5fbf']), g = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(); g.scale(1.1, 1.0, 0.9); g.translate(cx, 0, cz + 0.4);
    const p = g.attributes.position.array, n = g.attributes.normal.array; _c.set(tc); for (let i = 0; i < p.length; i += 3) { B.P.push(p[i], p[i + 1], p[i + 2]); B.N.push(n[i], n[i + 1], n[i + 2]); B.C.push(_c.r, _c.g, _c.b); } g.dispose();
    B.quad([[cx - 0.35, 0.005, cz - 0.49], [cx + 0.35, 0.005, cz - 0.49], [cx + 0.18, 0.75, cz - 0.42], [cx - 0.18, 0.75, cz - 0.42]], [0, 0, -1], '#1e1f22');
    room.round(cx, cz + 0.4, 1.05);
  } else {
    for (const [i, dx] of [-0.55, 0.55].entries()) {   // ceste di rete con i palloni
      const x = cx + dx; B.box(x - 0.45, x + 0.45, 0, 0.06, cz - 0.35, cz + 0.35, '#2b2b2e', '-y');
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(x + a * 0.44 - 0.012, x + a * 0.44 + 0.012, 0, 0.62, cz + b * 0.34 - 0.012, cz + b * 0.34 + 0.012, '#2b2b2e');
      for (const zz of [cz - 0.35, cz + 0.35]) for (const y of [0.3, 0.6]) B.box(x - 0.45, x + 0.45, y - 0.01, y + 0.01, zz - 0.006, zz + 0.006, '#2b2b2e');
      const bc = i ? ['#f2f2ee', '#f2f2ee', '#1e1f22'] : ['#e8701e', '#d0a020', '#f2f2ee'];
      for (let k = 0; k < 11; k++) ball(B, x - 0.28 + (k % 4) * 0.19, 0.17 + Math.floor(k / 4) * 0.2, cz - 0.15 + (k % 3) * 0.15, 0.11, bc[k % 3], 10);
    }
    room.solid(cx - 1.0, cz - 0.36, cx + 1.0, cz + 0.36, 0.62);
  }
  const rz = Math.min(d - 4.8, cz + 2.4), rx = -side * hw * 0.32, x0 = rx - 0.9, x1 = rx + 0.9;
  for (const x of [x0, x1]) { B.box(x - 0.02, x + 0.02, 0, 1.55, rz - 0.02, rz + 0.02, METAL); B.box(x - 0.02, x + 0.02, 0, 0.03, rz - 0.3, rz + 0.3, METAL); }
  rail(B, [x0, rz], [x1, rz], 1.55, [runs[0], runs[1]], R, { step: 0.075 }); room.solid(x0 - 0.05, rz - 0.3, x1 + 0.05, rz + 0.3, 1.6);
  const keep = dummies(room, R, 'sports', [[(win[0][0] + win[0][1]) / 2, 0.55, Math.PI + 0.35, win[0][2]], [(win[1][0] + win[1][1]) / 2, 0.55, Math.PI - 0.35, win[1][2]]]);
  sign(room, def, (P.counter[0] + P.counter[1]) / 2, Math.min(h - 0.95, 2.55), Math.min(Math.abs(P.counter[1] - P.counter[0]) + 0.3, 3.0), { bg: P0.band, fg: '#ffffff', font: 'sans-serif', weight: 900 });
  room.lamp(P.lampX, d - 1.9, 'panel', [1, 0.97, 0.92], { I: 0.75, R: 6 });
  for (const [x, z] of [[-hw / 2, 2.4], [hw / 2, 2.4], [-hw / 2, d * 0.6], [hw / 2, d * 0.6]]) room.lamp(x, z, 'tube', [1, 0.97, 0.92], { I: 0.65, R: 7.5 });
  room.lamp((P.counter[0] + P.counter[1]) / 2, d - 1.2, 'tube', [1, 0.95, 0.88], { I: 0.45, R: 5 });
  shoppers(room, R, [[sx1(hw, side) - side * 0.85, 3.4, side * Math.PI / 2], [sx1(hw, -side) + side * 0.95, 4.2, -side * Math.PI / 2], [rx, rz - 0.75, 0]]);
  return finish(room, P, keep);
}

// ---- pelletteria e borse: caselle di legno con le borse, giubbotti di pelle appesi, isola a vetri con portafogli e cinture
const PAL_LEATHER = [
  { wall: '#efe6d6', wood: '#5a3a22', floor: ['planks', '#6b4a30', '#5f4229'] },
  { wall: '#e9e2d4', wood: '#3a2818', floor: ['terrazzo', '#c9bfae', '#c9bfae'] },
  { wall: '#f2ede4', wood: '#7a5434', floor: ['planks', '#8a6440', '#7f5b38'] },
];
const LEATHERC = ['#7a4a2a', '#1c1c1e', '#4a1c20', '#a8743c', '#5a3a24', '#c9a27e', '#2f3a52', '#8a2a2e'];
function buildLeather(def, R) {
  const w = Math.round(span(R, 7.5, 9) * 4) / 4, d = Math.round(span(R, 7.5, 9) * 4) / 4, h = Math.round(span(R, 3.3, 3.6) * 20) / 20, hw = w / 2;
  const P0 = pick(R, PAL_LEATHER), side = R() < 0.5 ? -1 : 1, room = new Room({ w, d, h, door: def.w || 1.3 }), { B } = room;
  room.floor(P0.floor[0], P0.floor[1], P0.floor[2], R, 0.6);
  const win = front(room, { plinth: shade(P0.wood, 1.2), sill: 0.4 });
  room.walls(P0.wall, P0.wood, 0.9, { rail: shade(P0.wood, 0.8), frame: '#2b2b2e' }); room.ceiling('#f4efe6'); room.outside(R);
  const P = back(room, R, { side, booths: 1, curtain: '#6b3a22', kind: 'leather', frame: P0.wood, counterC: P0.wood, top: '#e8e0d0', boxes: ['#c9a27e', '#5a3a24', '#e8e0d0'], bagC: '#c9a27e', rug: '#8a5a3a', boothC: shade(P0.wall, 0.92) });
  // muro delle borse: caselle di legno, una borsa per casella
  {
    const sx = -side, z0 = 1.3, z1 = d - 2.15, xw = sx * hw, xi = sx * (hw - 0.42), nz = Math.max(2, Math.round((z1 - z0) / 0.62)), cw = (z1 - z0) / nz;
    for (let i = 0; i <= nz; i++) B.box(Math.min(xi, xw), Math.max(xi, xw), 0.3, 2.5, z0 + i * cw - 0.02, z0 + i * cw + 0.02, P0.wood);
    for (const [r, y] of [0.3, 0.85, 1.4, 1.95].entries()) {
      B.box(Math.min(xi, xw), Math.max(xi, xw), y - 0.03, y, z0, z1, P0.wood);
      for (let i = 0; i < nz; i++) { if (R() < 0.1) continue; const bw = Math.min(cw - 0.12, 0.26 + R() * 0.16), bh = 0.18 + R() * 0.14; bag(B, sx * (hw - 0.21), y, z0 + (i + 0.5) * cw, bw, bh, 0.13, pick(R, LEATHERC), [-sx, 0]); }
      if (r === 3) B.box(Math.min(xi, xw), Math.max(xi, xw), 2.5, 2.53, z0, z1, P0.wood);
    }
    B.box(Math.min(xi, xw), Math.max(xi, xw), 0, 0.3, z0, z1, shade(P0.wood, 0.85), '-y');
    room.solid(Math.min(xi, xw), z0 - 0.03, Math.max(xi, xw), z1 + 0.03, 2.53);
  }
  // l'altro muro: asta coi giubbotti di pelle, sopra cappelli e cinture
  {
    const sx = side, x = sx * (hw - 0.3), z0 = 1.3, z1 = d - 1.6, xw = sx * (hw - 0.012);
    rail(B, [x, z0], [x, z1], 1.85, RUNS.leather(), R, { step: 0.11 });
    for (const z of [z0 - 0.05, z1 + 0.05]) B.box(x - 0.02, x + 0.02, 0, 2.2, z - 0.02, z + 0.02, shade(P0.wood, 0.9));
    B.box(Math.min(sx * (hw - 0.4), xw), Math.max(sx * (hw - 0.4), xw), 2.2, 2.24, z0, z1, P0.wood);
    for (let z = z0 + 0.3; z < z1 - 0.2; z += 0.5) bag(B, sx * (hw - 0.2), 2.24, z, 0.3, 0.2, 0.12, pick(R, LEATHERC), [-sx, 0]);
    room.solid(Math.min(sx * (hw - 0.55), xw), z0 - 0.1, Math.max(sx * (hw - 0.55), xw), z1 + 0.1, 2.2);
  }
  // isola a vetri: portafogli e cinture arrotolate
  const ix = -side * 0.6, iz = 2.6 + R() * 0.4;
  B.box(ix - 0.7, ix + 0.7, 0, 0.82, iz - 0.35, iz + 0.35, P0.wood, '-y'); B.box(ix - 0.72, ix + 0.72, 0.82, 0.85, iz - 0.37, iz + 0.37, shade(P0.wood, 0.7), '-y');
  B.box(ix - 0.66, ix + 0.66, 0.85, 0.855, iz - 0.31, iz + 0.31, '#e8e0d0');
  for (let i = 0; i < 6; i++) { const x = ix - 0.5 + i * 0.2, c = pick(R, LEATHERC); if (i % 2) B.box(x - 0.06, x + 0.06, 0.855, 0.875, iz - 0.12, iz + 0.04, c, '-y'); else for (let k = 0; k < 3; k++) B.cyl(x, 0.87 + k * 0.012, iz + 0.12, 0.07 - k * 0.012, 0.012, c, false, 14); }
  room.glass(ix, 1.08, iz, 1.4, 0.7, true); for (const z of [iz - 0.36, iz + 0.36]) B.box(ix - 0.72, ix + 0.72, 1.07, 1.085, z - 0.01, z + 0.01, BRASS);
  room.solid(ix - 0.72, iz - 0.37, ix + 0.72, iz + 0.37, 1.08);
  const keep = dummies(room, R, 'leather', [[(win[0][0] + win[0][1]) / 2, 0.55, Math.PI + 0.35, win[0][2]], [(win[1][0] + win[1][1]) / 2, 0.55, Math.PI - 0.35, win[1][2]]].slice(0, R() < 0.5 ? 1 : 2));
  for (const [x0, x1, y0] of win.slice(keep.length)) for (let x = x0 + 0.35; x < x1 - 0.3; x += 0.6) bag(B, x, y0, 0.6, 0.34, 0.26, 0.13, pick(R, LEATHERC));
  plant(room, side * (hw - 0.5), 0.6 + 0.55, { s: 0.8, pot: P0.wood });
  sign(room, def, (P.counter[0] + P.counter[1]) / 2, Math.min(h - 0.35, 2.55), Math.min(Math.abs(P.counter[1] - P.counter[0]) + 0.2, 2.8), { bg: P0.wood, fg: '#e9d9a6', frame: '#b89a5a' });
  room.lamp(P.lampX, d - 1.9, 'panel', [1, 0.93, 0.82], { I: 0.75, R: 6 });
  const cx = (P.counter[0] + P.counter[1]) / 2;   // come in boutique: niente paralumi davanti all'insegna
  for (const [x, z] of [[-hw / 2, 2.0], [hw / 2, 2.0], [-Math.sign(cx) * hw * 0.35, d * 0.58]]) room.lamp(x, z, 'pendant', [1, 0.84, 0.62], { I: 0.62, R: 6.5, shade: P0.wood });
  room.lamp(cx, d - 1.2, 'pendant', [1, 0.84, 0.62], { I: 0.45, R: 5, shade: P0.wood, hang: 0.45 });
  shoppers(room, R, [[ix, iz - 0.75, 0], [sx1(hw, -side) + side * 0.85, 3.0, -side * Math.PI / 2]]);
  return finish(room, P, keep);
}
