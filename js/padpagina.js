// Pagina «Controller» del menu di pausa (gt66): il disegno di un controller qualsiasi, coi tasti che nel contesto scelto fanno
// qualcosa accesi, e ai lati che cosa fanno. Le azioni e i tasti vengono tutti da js/pad.js (joy.tavola): qui non c'è nessuna tabella.
import { NOMI_SCHEMI, CONTESTI } from './pad.js?v=gt68';

const el = (tag, cls = '', html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const testo = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
// dove sta ogni tasto nel disegno (300 × 190) e com'è fatto
const TONDI = { y: [222, 62], x: [205, 79], b: [239, 79], a: [222, 96], vista: [128, 66], start: [172, 66] };
const FATTI = {
  lt: '<path d="M52 26c2-12 12-18 24-18s18 6 18 18z"/>', rt: '<path d="M206 26c0-12 6-18 18-18s22 6 24 18z"/>', lb: '<rect x="48" y="30" width="50" height="10" rx="5"/>', rb: '<rect x="202" y="30" width="50" height="10" rx="5"/>',
  su: '<path d="M105 96h12v10l-6 6-6-6z"/>', giu: '<path d="M105 132h12v-10l-6-6-6 6z"/>', sx: '<path d="M93 108v12h10l6-6-6-6z"/>', dx: '<path d="M129 108v12h-10l-6-6 6-6z"/>',
  L: '<circle cx="78" cy="79" r="19"/>', l3: '<circle cx="78" cy="79" r="9"/>', R: '<circle cx="189" cy="116" r="19"/>', r3: '<circle cx="189" cy="116" r="9"/>',
};
const LATI = [['lt', 'lb', 'L', 'l3', 'su', 'giu', 'sx', 'dx', 'vista'], ['rt', 'rb', 'y', 'x', 'b', 'a', 'R', 'r3', 'start']];
function disegno(T) {
  const on = (k) => ` class="${T[k] ? 'si' : 'no'}"`;
  return `<svg class="pdC" viewBox="30 2 240 186" aria-hidden="true"><path class="co" d="M76 38c22 0 26 8 40 8h68c14 0 18-8 40-8 26 0 36 20 42 58 5 34 6 78-14 84-18 5-28-20-42-38H90c-14 18-24 43-42 38-20-6-19-50-14-84 6-38 16-58 42-58z"/>`
    + Object.keys(FATTI).map((k) => `<g${on(k)}>${FATTI[k]}</g>`).join('') + Object.keys(TONDI).map((k) => `<g${on(k)}><circle cx="${TONDI[k][0]}" cy="${TONDI[k][1]}" r="${k === 'vista' || k === 'start' ? 6 : 9}"/></g>`).join('') + '</svg>';
}
// il riquadro di un contesto
export function tavolaPad(D, joy, ctx) {
  const T = joy.tavola(ctx); if (ctx in { menu: 1, mappa: 1 }) T.su = T.giu = T.sx = T.dx = [ctx === 'menu' ? 'Scegli, cambia' : 'Sposta la mappa'];
  const croce = T.su && ['giu', 'sx', 'dx'].every((k) => T[k] === T.su), W = el('div', 'pdG'), E = el('div', 'pdT'), riga = (k, t, h) => el('div', 'pdR', `<span>${h || joy.disegno(k)}</span><em>${t.map(testo).join('<br>')}</em>`);
  const lato = (L) => { const c = el('div', 'pdL'); for (const k of L) { if (croce && (k === 'giu' || k === 'sx' || k === 'dx')) continue; if (T[k]) c.append(riga(k, T[k], croce && k === 'su' ? joy.disegno('su') + joy.disegno('giu') + joy.disegno('sx') + joy.disegno('dx') : '')); } return c; };
  const [A, B] = LATI.map(lato); W.append(A, el('div', 'pdD', disegno(T)), B); E.append(W); D.append(E);
}
// le voci della pagina: lo schema e un contesto per volta; si apre su quello in cui si è
export function paginaPad(X, h3) {
  const joy = X.joy, scelta = X.padVoci()[0], qui = X.padCtx();
  return { t: 'Controller', voci: () => [
    { t: 'Schema', opt: scelta.opt, det: (D) => { D.append(h3('Schema ' + NOMI_SCHEMI.find((q) => q[0] === scelta.opt.get())[1].toLowerCase() + ' · ' + (CONTESTI.find((q) => q[0] === qui) || CONTESTI[0])[1].toLowerCase())); tavolaPad(D, joy, CONTESTI.some((q) => q[0] === qui) ? qui : 'piedi'); } },
    ...CONTESTI.filter(([c]) => joy.schema[c]).map(([c, t]) => ({ t, det: (D) => { D.append(h3(t)); tavolaPad(D, joy, c); } })),
  ] };
}
