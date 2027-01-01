// I cursori della prova su strada (js/strada.js): nome, valore, spiegazione, una tacca sul valore di partenza e, se lo si è mosso, il tasto per rimetterlo.
// L: righe [chiave, titolo, da, a, passo, unità, decimali, spiegazione]; una riga di solo testo è un titoletto. o: { leggi(k), scrivi(k, v), dopo(), partenza(k) }
const num = (v, d, u) => v.toFixed(d).replace('.', ',') + (u ? ' ' + u : ''), fa = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export const voci = (L) => L.filter((c) => typeof c !== 'string');
export function barre(dove, L, id, o) {
  const righe = []; dove.textContent = '';
  for (const c of L) {
    if (typeof c === 'string') { dove.append(fa('h3', '', c)); continue; }
    const [k, t, a, b, s, u, d, sp] = c, R = fa('div', 'cur'), l = fa('label', '', t), v = fa('output'), x = fa('small', '', sp), i = fa('input'), T = fa('div', 'pista'), n = fa('i'), q = fa('button', 'torna');
    i.id = 'r_' + id + k; l.htmlFor = v.htmlFor = i.id; x.id = 'd_' + id + k; i.setAttribute('aria-describedby', x.id); Object.assign(i, { type: 'range', min: a, max: b, step: s });
    i.oninput = () => { o.scrivi(k, +i.value); o.dopo(); }; i.onchange = () => i.blur(); q.onclick = () => { o.scrivi(k, o.partenza(k)); o.dopo(); q.blur(); };
    T.append(i, n); const capo = fa('div', 'capo'); capo.append(l, q, v); R.append(capo, T, x); dove.append(R);
    righe.push(() => { const w = o.leggi(k), p = o.partenza(k); i.value = w; v.textContent = num(w, d, u); n.style.setProperty('--p', (p - a) / (b - a)); const m = Math.abs(w - p) > s * 0.4; q.hidden = !m; q.textContent = 'Rimetti ' + num(p, d); q.setAttribute('aria-label', `${t}: rimetti ${num(p, d, u)}`); });
  }
  const segna = () => { for (const f of righe) f(); }; segna(); return segna;
}
