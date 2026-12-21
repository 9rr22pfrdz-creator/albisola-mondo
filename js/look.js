// Aspetto dell'eroe: taglio e colore dei capelli, barba, vestiti, scarpe, cappello e occhiali.
// Qui solo i dati (cataloghi con nomi e prezzi in euro, tavolozze dei colori) e le regole per tenerli in ordine;
// il modello li mostra con setLook (js/foot.js → js/wear.js). Negozi di vestiti e parrucchieri usano solo queste funzioni:
// per l'anteprima applicano un aspetto provvisorio con setLook e poi tornano a G.look. Un taglio o un cappello nuovo costa
// 5-40 ms la prima volta (poi è in cache): aprendo il menu conviene passare a warmLook gli aspetti che potrà mostrare.
//
// Un aspetto (G.look) è un oggetto piatto, facile da salvare:
//   skin                          colore della pelle
//   hair, hairC                   taglio e colore dei capelli
//   beard, beardC                 barba e il suo colore ('' = come i capelli)
//   top, topC, top2C, tieC        capo di sopra, suo colore, colore di quello che si vede sotto (maglietta o camicia sotto la giacca), cravatta
//   bottom, bottomC, bottom2C     pantaloni, colore, dettagli (strisce della tuta, cintura)
//   shoes, shoesC, shoes2C        scarpe, colore, suola
//   hat, hatC, hat2C              cappello, colore, nastro o risvolto
//   glasses, glassesC, glasses2C  occhiali, montatura, lenti
// Ogni voce di catalogo: { id, n: nome, p: prezzo base in €, c: tavolozza [[colore, nome, secondo colore?], …], c2?: tavolozza del secondo colore }.
// I menu offrono solo i colori che il capo mostra davvero: colorFields(posto, id) (non i campi di SLOTS, che valgono per tutto il
// posto). Il secondo colore si sceglie a parte solo se il capo ha c2 (giacche: la maglietta o la camicia sotto) o c3 (cravatta);
// nelle tavolozze a coppie [colore, nome, secondo] va insieme al primo (withItem lo mette da solo).

const HEX = /^#[0-9a-f]{6}$/i;

// ---- tavolozze riusate
const BIANCO = ['#e9e8e3', 'bianco'], NERO = ['#1e1f22', 'nero'], GRIGIO = ['#8d8f92', 'grigio melange'], ANTRACITE = ['#3d4046', 'antracite'];
const BLU = ['#2f6db5', 'blu'], NAVY = ['#1f2a44', 'blu notte'], AZZURRO = ['#86b6df', 'azzurro'], ROSSO = ['#b3262b', 'rosso'], BORDEAUX = ['#6b2030', 'bordeaux'];
const VERDE = ['#2f5a3a', 'verde bosco'], OLIVA = ['#5b5e3a', 'verde oliva'], GIALLO = ['#e0b52c', 'giallo'], SENAPE = ['#c4922b', 'senape'], ARANCIO = ['#d9692b', 'arancione'];
const BEIGE = ['#c2ab84', 'beige'], KAKI = ['#8c7c55', 'kaki'], MARRONE = ['#5c4330', 'marrone'], CUOIO = ['#8a5530', 'cuoio'], PANNA = ['#e6dcc6', 'panna'];
const TEE = [BIANCO, NERO, GRIGIO, BLU, NAVY, ROSSO, VERDE, GIALLO, BORDEAUX, AZZURRO, ARANCIO, OLIVA];        // magliette (anche sotto le giacche)
const SHIRT = [['#f0efea', 'bianca'], ['#b9d2ea', 'azzurra'], ['#e8c4ca', 'rosa'], ['#4a6f9a', 'jeans'], ['#1c1d20', 'nera'], ['#9aae8f', 'verde salvia'], ['#d9cbb0', 'beige']];   // camicie

// ---- capelli
export const HAIR = [
  { id: 'corti', n: 'Corti', p: 15 },
  { id: 'rasati', n: 'Rasati', p: 10 },
  { id: 'spettinati', n: 'Spettinati', p: 18 },
  { id: 'riga', n: 'Con la riga di lato', p: 18 },
  { id: 'ricci', n: 'Ricci', p: 45 },
  { id: 'lunghi', n: 'Lunghi', p: 60 },
  { id: 'caschetto', n: 'A caschetto', p: 35 },
  { id: 'coda', n: 'Raccolti a coda', p: 25 },
  { id: 'chignon', n: 'Raccolti a chignon', p: 30 },
  { id: 'cresta', n: 'Cresta', p: 30 },
  { id: 'calvo', n: 'Rasati a zero', p: 10 },
];
// colori dei capelli (anche della barba): v = colore vivace (costa di più)
export const HAIRC = [
  { id: '#1b1512', n: 'Nero', p: 25 }, { id: '#3a2a20', n: 'Castano scuro', p: 25 }, { id: '#5a3b26', n: 'Castano', p: 25 },
  { id: '#7b5537', n: 'Castano chiaro', p: 25 }, { id: '#9a7444', n: 'Biondo scuro', p: 30 }, { id: '#c9a364', n: 'Biondo', p: 30 },
  { id: '#e3d6b4', n: 'Biondo platino', p: 45 }, { id: '#8e4222', n: 'Ramato', p: 30 }, { id: '#5f5c58', n: 'Brizzolato', p: 25 },
  { id: '#8f8e8a', n: 'Grigio', p: 25 }, { id: '#d9d6cf', n: 'Bianco', p: 30 },
  { id: '#2546c8', n: 'Blu elettrico', p: 40, v: 1 }, { id: '#e2689c', n: 'Rosa', p: 40, v: 1 }, { id: '#5cc23a', n: 'Verde acido', p: 40, v: 1 },
  { id: '#7a3cb0', n: 'Viola', p: 40, v: 1 }, { id: '#d4231c', n: 'Rosso fuoco', p: 40, v: 1 }, { id: '#3fb7d9', n: 'Turchese', p: 40, v: 1 },
];
export const BEARD = [
  { id: 'nessuna', n: 'Rasato', p: 8 },
  { id: 'barbetta', n: 'Barba di qualche giorno', p: 10 },
  { id: 'baffi', n: 'Baffi', p: 12 },
  { id: 'pizzetto', n: 'Pizzetto', p: 12 },
  { id: 'piena', n: 'Barba piena', p: 15 },
];

// ---- vestiti
export const TOPS = [
  { id: 'maglietta', n: 'Maglietta', p: 15, c: TEE },
  { id: 'canotta', n: 'Canotta', p: 12, c: [BIANCO, NERO, GRIGIO, ROSSO, BLU, GIALLO, VERDE] },
  { id: 'polo', n: 'Polo', p: 35, c: [BIANCO, ['#1f2a4a', 'blu navy'], ROSSO, ['#2d6b4a', 'verde'], AZZURRO, ['#e2c25a', 'gialla'], NERO, ['#e3a1b4', 'rosa']] },
  { id: 'camicia', n: 'Camicia a maniche lunghe', p: 40, c: SHIRT },
  { id: 'felpa', n: 'Felpa con cappuccio', p: 45, c: [GRIGIO, NERO, NAVY, BORDEAUX, ['#3c5a3e', 'verde'], ROSSO, ['#e4e2dc', 'bianca'], SENAPE] },
  { id: 'giacca', n: 'Giacca sopra la maglietta', p: 90, c: [['#b39b74', 'beige'], OLIVA, ['#26324f', 'blu'], ['#5c6066', 'grigia'], ['#6a4a32', 'marrone'], ['#1c1c1f', 'nera']], c2: TEE },
  { id: 'pelle', n: 'Giubbotto di pelle', p: 220, c: [['#17171a', 'nero'], ['#4a2e1f', 'testa di moro'], ['#7a4a2a', 'cuoio'], ['#4a1a1e', 'bordeaux']], c2: TEE },
  { id: 'elegante', n: 'Giacca elegante', p: 280, c: [['#1f2740', 'blu'], ['#33363c', 'antracite'], ['#141518', 'nera'], ['#7b7f86', 'grigio chiaro'], ['#b8a88a', 'beige'], ['#4b3a2c', 'marrone']], c2: SHIRT.slice(0, 3).concat([SHIRT[4]]),
    c3: [['#5a1e28', 'bordeaux'], ['#1d2a4d', 'blu'], ['#141414', 'nera'], ['#a8262b', 'rossa'], ['#2d4d34', 'verde'], ['#8a8c90', 'argento']] },
];
export const BOTTOMS = [
  { id: 'jeans', n: 'Jeans', p: 50, c: [['#2b3140', 'denim scuro'], ['#3c5578', 'denim'], ['#6c88ad', 'denim chiaro'], ['#1d1e22', 'neri'], ['#55585e', 'grigi']] },
  { id: 'pantaloni', n: 'Pantaloni di cotone', p: 45, c: [[BEIGE[0], 'beige', '#4a3424'], [KAKI[0], 'kaki', '#3a2a1e'], ['#26304a', 'blu', '#3a2a1e'], [OLIVA[0], 'verde oliva', '#3a2a1e'], ['#6b6d70', 'grigi', '#1e1e20'], [PANNA[0], 'panna', '#5c4330']] },
  { id: 'eleganti', n: 'Pantaloni eleganti', p: 120, c: [['#1f2740', 'blu', '#141414'], ['#33363c', 'antracite', '#141414'], ['#141518', 'neri', '#141414'], ['#7b7f86', 'grigio chiaro', '#1e1e20'], ['#b8a88a', 'beige', '#4a2e1f'], ['#4b3a2c', 'marroni', '#1e1610']] },
  { id: 'bermuda', n: 'Bermuda', p: 30, c: [BEIGE, KAKI, ['#26304a', 'blu'], ['#4f6a92', 'jeans'], NERO, OLIVA, ['#9b4a37', 'rosso mattone']] },
  { id: 'tuta', n: 'Pantaloni della tuta', p: 35, c: [['#1c1d21', 'neri', '#e8e8e6'], ['#1f3f8a', 'blu', '#e8e8e6'], ['#7c7f84', 'grigi', '#e8e8e6'], ['#a52a2a', 'rossi', '#e8e8e6'], ['#1f6b45', 'verdi', '#e8e8e6'], ['#1c1d21', 'neri a strisce rosse', '#c0272d']] },
];
export const SHOES = [
  { id: 'ginnastica', n: 'Scarpe da ginnastica', p: 70, c: [['#eeeeea', 'bianche', '#eeeeea'], ['#202124', 'nere', '#eeeeea'], ['#8b8e92', 'grigie', '#eeeeea'], ['#b42b2b', 'rosse', '#eeeeea'], ['#2c4f9e', 'blu', '#eeeeea'], ['#3c8a4f', 'verdi', '#eeeeea'], ['#e5c03a', 'gialle', '#202124'], ['#202124', 'tutte nere', '#202124']] },
  { id: 'eleganti', n: 'Scarpe eleganti', p: 130, c: [['#151517', 'nere', '#0e0e10'], ['#4a2e1f', 'testa di moro', '#1e140e'], ['#7a4a2a', 'cuoio', '#2a1a10'], ['#4a1c20', 'bordeaux', '#1a0e0e']] },
  { id: 'stivali', n: 'Stivali', p: 110, c: [['#5a3a24', 'marroni', '#241812'], ['#18181a', 'neri', '#0e0e10'], ['#8a5a32', 'cuoio', '#2a1a10'], ['#b49a6e', 'sabbia', '#4a3a2a']] },
  { id: 'sandali', n: 'Sandali', p: 30, c: [['#6a4428', 'marroni', '#3a2616'], ['#1c1c1e', 'neri', '#1c1c1e'], ['#9a6a3a', 'cuoio', '#5a3c22'], ['#2c4f9e', 'blu', '#e8e4da']] },
];
export const HATS = [
  { id: 'nessuno', n: 'Niente cappello', p: 0, c: [NAVY] },
  { id: 'visiera', n: 'Cappellino con visiera', p: 15, c: [NERO, NAVY, ROSSO, BIANCO, ['#2f5a3a', 'verde'], GRIGIO, BEIGE, ['#e0b52c', 'giallo']] },
  { id: 'lana', n: 'Berretto di lana', p: 12, c: [NERO, ['#6e7075', 'grigio'], NAVY, ROSSO, VERDE, SENAPE, BORDEAUX, PANNA] },
  { id: 'paglia', n: 'Cappello di paglia', p: 25, c: [['#d8c08a', 'naturale', '#1e1e20'], ['#e6d6a8', 'chiaro con nastro blu', '#1d2a4d'], ['#b8955a', 'scuro', '#5a1e28'], ['#e6d6a8', 'chiaro con nastro rosso', '#b3262b']] },
  { id: 'coppola', n: 'Coppola', p: 30, c: [['#5e5a55', 'grigia'], ['#5a4632', 'marrone'], ['#9c8a68', 'beige'], ['#2f3a52', 'blu'], ['#4a523a', 'verde'], ['#1e1f22', 'nera']] },
];
export const GLASSES = [
  { id: 'nessuno', n: 'Niente occhiali', p: 0, c: [['#141414', 'nera', '#14181c']] },
  { id: 'sole', n: 'Occhiali da sole', p: 60, c: [['#141414', 'neri', '#14181c'], ['#4a2c1a', 'tartaruga', '#2a1e14'], ['#c9a24a', 'oro', '#2a3a2a'], ['#b7b9bd', 'argento', '#1c2a3a']] },
  { id: 'vista', n: 'Occhiali da vista', p: 90, c: [['#141414', 'neri', '#cfe2ee'], ['#4a2c1a', 'tartaruga', '#cfe2ee'], ['#b7b9bd', 'argento', '#cfe2ee'], ['#c9a24a', 'oro', '#cfe2ee'], ['#24417a', 'blu', '#cfe2ee'], ['#9b2226', 'rossi', '#cfe2ee']] },
];
// pelle: non si compra, ma l'aspetto la porta con sé (personaggi diversi dall'eroe)
export const SKIN = ['#f1c9a5', '#e8b892', '#dcb18e', '#c99a74', '#b07f5a', '#8d5f3e', '#6b4429', '#4e3020'];

// i "posti" dell'aspetto: campo dell'id, catalogo, campi dei colori, nome italiano, negozio che li tratta
export const SLOTS = {
  hair: { cat: HAIR, n: 'Taglio', shop: 'parrucchiere' },
  beard: { cat: BEARD, n: 'Barba', shop: 'parrucchiere' },
  top: { cat: TOPS, c: 'topC', c2: 'top2C', c3: 'tieC', n: 'Sopra', shop: 'vestiti' },
  bottom: { cat: BOTTOMS, c: 'bottomC', c2: 'bottom2C', n: 'Pantaloni', shop: 'vestiti' },
  shoes: { cat: SHOES, c: 'shoesC', c2: 'shoes2C', n: 'Scarpe', shop: 'vestiti' },
  hat: { cat: HATS, c: 'hatC', c2: 'hat2C', n: 'Cappello', shop: 'vestiti' },
  glasses: { cat: GLASSES, c: 'glassesC', c2: 'glasses2C', n: 'Occhiali', shop: 'vestiti' },
};

// l'eroe di sempre: maglietta blu, jeans scuri, scarpe da ginnastica bianche, capelli corti castano scuro
export const LOOK0 = Object.freeze({
  skin: '#dcb18e', hair: 'corti', hairC: '#3a2a20', beard: 'nessuna', beardC: '',
  top: 'maglietta', topC: '#2f6db5', top2C: '#e9e8e3', tieC: '#5a1e28',
  bottom: 'jeans', bottomC: '#2b3140', bottom2C: '#3a2616',
  shoes: 'ginnastica', shoesC: '#eeeeea', shoes2C: '#eeeeea',
  hat: 'nessuno', hatC: '#1f2a44', hat2C: '#1e1e20',
  glasses: 'nessuno', glassesC: '#141414', glasses2C: '#14181c',
});

export const item = (slot, id) => SLOTS[slot].cat.find((q) => q.id === id) || null;
const hex = (v, d) => typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : d;
// un aspetto qualsiasi (anche vecchio, a metà, rovinato o assente) diventa un aspetto completo e valido; non modifica L
export function normLook(L) {
  const s = L && typeof L === 'object' ? L : {}, o = {};
  o.skin = hex(s.skin, LOOK0.skin);
  o.hair = item('hair', s.hair) ? s.hair : LOOK0.hair; o.hairC = hex(s.hairC, LOOK0.hairC);
  o.beard = item('beard', s.beard) ? s.beard : LOOK0.beard; o.beardC = s.beardC === '' || s.beardC == null ? '' : hex(s.beardC, '');
  for (const k of ['top', 'bottom', 'shoes', 'hat', 'glasses']) {
    const S = SLOTS[k], it = item(k, s[k]), id = it ? s[k] : LOOK0[k], I = it || item(k, id), same = id === LOOK0[k];
    o[k] = id;
    const c = hex(s[S.c], same ? LOOK0[S.c] : I.c[0][0]); o[S.c] = c;
    const p = I.c.find((q) => q[0] === c) || I.c[0];   // secondo colore: quello salvato, altrimenti quello che va con il colore scelto
    o[S.c2] = hex(s[S.c2], same && !p[2] ? LOOK0[S.c2] : p[2] || (I.c2 ? I.c2[0][0] : LOOK0[S.c2]));
    if (S.c3) o[S.c3] = hex(s[S.c3], I.c3 ? I.c3[0][0] : LOOK0[S.c3]);
  }
  return o;
}
// nuovo aspetto con un capo cambiato: ci = indice del colore nella tavolozza del capo (i secondi colori vanno con lui)
export function withItem(L, slot, id, ci = 0) {
  const o = normLook(L), S = SLOTS[slot], I = item(slot, id); if (!I) return o;
  o[slot] = id;
  if (S.c) {
    const p = I.c[Math.max(0, Math.min(I.c.length - 1, ci | 0))]; o[S.c] = p[0];
    if (p[2]) o[S.c2] = p[2]; else if (I.c2 && !I.c2.some((q) => q[0] === o[S.c2])) o[S.c2] = I.c2[0][0];
    if (S.c3 && I.c3 && !I.c3.some((q) => q[0] === o[S.c3])) o[S.c3] = I.c3[0][0];
  }
  return o;
}
// nuovo aspetto con un colore cambiato (campo: hairC, beardC, topC, top2C, tieC, …)
export function withColor(L, field, c) { const o = normLook(L); if (field in o && (HEX.test(c) || (field === 'beardC' && c === ''))) o[field] = c.toLowerCase(); return normLook(o); }
// campi di colore che il capo id mostra (per i menu e per i prezzi): [] se non c'è niente da colorare (calvo, rasato, niente cappello)
export function colorFields(slot, id) {
  const S = SLOTS[slot], I = S && item(slot, id); if (!I) return [];
  if (slot === 'hair') return id === 'calvo' ? [] : ['hairC'];
  if (slot === 'beard') return id === 'nessuna' ? [] : ['beardC'];
  if (id === 'nessuno') return [];
  const o = [S.c]; if (I.c2 || I.c.some((q) => q[2])) o.push(S.c2); if (S.c3 && I.c3) o.push(S.c3);
  return o;
}
// prezzo di un cambio (per i negozi): somma dei capi e dei colori diversi da quelli di ora; un colore che non si vede non si paga
export function lookPrice(from, to) {
  const a = normLook(from), b = normLook(to); let p = 0;
  if (a.hair !== b.hair) p += item('hair', b.hair).p;
  // il colore dei capelli si vede sui capelli e sulla barba che li segue (beardC '')
  if (a.hairC !== b.hairC && (b.hair !== 'calvo' || (b.beard !== 'nessuna' && !b.beardC))) { const h = HAIRC.find((q) => q.id === b.hairC); p += h ? h.p : 30; }
  // barba: nuova, oppure stessa barba con un colore suo diverso (se segue i capelli, il colore l'ha già pagato chi tinge i capelli)
  if (a.beard !== b.beard || (b.beard !== 'nessuna' && (a.beardC || b.beardC) && (a.beardC || a.hairC) !== (b.beardC || b.hairC))) p += item('beard', b.beard).p;
  for (const k of ['top', 'bottom', 'shoes', 'hat', 'glasses']) if (a[k] !== b[k] || colorFields(k, b[k]).some((f) => a[f] !== b[f])) p += item(k, b[k]).p;
  return p;
}
// nome di un colore in una tavolozza (per i menu): '' se non c'è
export function colorName(slot, id, c) { const I = item(slot, id); const q = I && I.c && I.c.find((x) => x[0] === c); return q ? q[1] : ''; }
// descrizione breve, es. "Felpa con cappuccio grigio melange, jeans denim scuro"
export function describe(L) {
  const o = normLook(L), w = [];
  for (const k of ['top', 'bottom', 'shoes', 'hat', 'glasses']) { if (o[k] === 'nessuno') continue; const I = item(k, o[k]), cn = colorName(k, o[k], o[SLOTS[k].c]); w.push(I.n.toLowerCase() + (cn ? ' ' + cn : '')); }
  const hc = HAIRC.find((q) => q.id === o.hairC);
  w.unshift('capelli ' + item('hair', o.hair).n.toLowerCase() + (hc && o.hair !== 'calvo' ? ' ' + hc.n.toLowerCase() : ''));
  if (o.beard !== 'nessuna') w.splice(1, 0, item('beard', o.beard).n.toLowerCase());
  const s = w.join(', '); return s.charAt(0).toUpperCase() + s.slice(1);
}
// aspetto a caso, credibile (per personaggi di contorno e per le prove): rnd() in [0, 1)
export function randomLook(rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
  const nat = HAIRC.filter((q) => !q.v), slot = (k, list) => { const I = item(k, pick(list)); return [I.id, Math.floor(rnd() * I.c.length)]; };
  let L = normLook({ skin: pick(SKIN), hair: pick(HAIR).id, hairC: (rnd() < 0.12 ? pick(HAIRC) : pick(nat)).id, beard: rnd() < 0.55 ? 'nessuna' : pick(BEARD).id });
  for (const [k, list] of [['top', TOPS.map((q) => q.id)], ['bottom', BOTTOMS.map((q) => q.id)], ['shoes', SHOES.map((q) => q.id)],
    ['hat', rnd() < 0.65 ? ['nessuno'] : HATS.map((q) => q.id)], ['glasses', rnd() < 0.7 ? ['nessuno'] : ['sole', 'vista']]]) { const [id, ci] = slot(k, list); L = withItem(L, k, id, ci); }
  if (L.top === 'elegante' && rnd() < 0.7) L = withItem(L, 'bottom', 'eleganti', 0);
  return L;
}
