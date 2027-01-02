// La regia della prova WebGPU (passo 1, gennaio 2027). prova-webgpu.html apre il gioco vero e chiama avvia(): qui si mette sotto il metodo scelto, si porta la
// macchina in piazza Dante e si misura. Quattro giri, adesso - nuovo - nuovo - adesso, così il telefono che si scalda pesa uguale su tutti e due; fra un giro e
// l'altro la pagina si ricarica. La partita di chi prova non si tocca: il gioco legge e scrive in una memoria finta, che sparisce.
export const GIRI = ['vecchio', 'nuovo', 'nuovo', 'vecchio'], CH = 'provaGpu', leggi = () => { try { return JSON.parse(sessionStorage.getItem(CH)); } catch (e) { return null; } }, scrivi = (s) => sessionStorage.setItem(CH, JSON.stringify(s));
const DANTE = [-13.5, 803, Math.atan2(-12.6, -23.2)], GOCCE = [20000, 40000, 80000, 160000, 320000, 640000], GENTE = [100, 200, 400, 800, 1600, 3200], DOMANI = { gocce: 60000, gente: 300 };
const num = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('it-IT'), attesa = (ms) => new Promise((r) => setTimeout(r, ms * corta));
let corta = 1;   // sessionStorage 'provaCorta': tempi ridotti, per provare la regia nel browser della chat
let js = 0, dis = 0, fot = 0;   // millesimi spesi dal gioco nel processore; di cui per disegnare

let fotT = 0;
export async function avvia(main) {
  corta = +sessionStorage.getItem('provaCorta') || 1; const Q = new URLSearchParams(location.search), m = Q.get('m'), st = Q.has('auto') ? leggi() : null;
  const M = new Map([['albgt.opt', JSON.stringify({ radioOff: true, fps: 0, vol: 0 })]]), P = Storage.prototype, { getItem: gi, setItem: si, removeItem: ri } = P, mio = (q) => q === localStorage;
  P.getItem = function (k) { return mio(this) ? M.get(k) ?? null : gi.call(this, k); }; P.setItem = function (k, v) { if (mio(this)) M.set(k, String(v)); else si.call(this, k, v); }; P.removeItem = function (k) { if (mio(this)) M.delete(k); else ri.call(this, k); };
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); if (a - fotT > 1) fot++; f(t); fotT = performance.now(); js += performance.now() - a; });
  let velo = null; if (st) { st.tent = (st.tent || 0) + 1; if (st.tent > 2) { fine(st, { errore: 'il giro si è chiuso da solo due volte' }); return; } scrivi(st); velo = cartello(st); try { navigator.wakeLock.request('screen').catch(() => {}); } catch (e) { /* si spegnerà */ } }
  try {
    if (m === 'nuovo') window.__gpu = await (await import('./strato.js' + new URL(import.meta.url).search)).accendi(import.meta.url);
    const V = new URL(main).search; await import(main); if (!st) return;
    await finche(() => window.__game && vivo('#go'), 90); document.querySelector('#go').click(); await finche(() => window.__game.ST.started, 60);
    fine(st, await percorso(st, velo, { gente: await import(new URL('../../js/gente.js' + V, import.meta.url).href), figura: await import(new URL('../../js/figura.js' + V, import.meta.url).href) }));
  } catch (e) { if (!st) throw e; console.error(e); fine(st, { errore: String(e.message || e).slice(0, 300) }); }
}
const vivo = (s) => { const e = document.querySelector(s); return e && e.getClientRects().length > 0; };
async function finche(f, s) { const t = performance.now(); while (!f()) { if (performance.now() - t > s * 1000) return false; await new Promise((r) => setTimeout(r, 100)); } return true; }
function fine(st, r) { st.esiti.push({ m: GIRI[st.k], ...r }); st.k++; st.tent = 0; scrivi(st); location.replace(st.k < GIRI.length && !st.stop ? `prova-webgpu.html?auto&m=${GIRI[st.k]}&q=${st.q}` : 'prova-webgpu.html?esito'); }
function cartello(st) {
  const d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('button'); d.style.cssText = 'position:fixed;z-index:99999;left:0;right:0;bottom:0;padding:10px 14px calc(env(safe-area-inset-bottom) + 10px);background:rgba(8,18,38,.86);color:#fff;font:600 15px/1.3 system-ui,sans-serif;display:flex;gap:14px;align-items:center;justify-content:space-between';
  b.textContent = 'Interrompi'; b.style.cssText = 'font:inherit;padding:8px 14px;border:0;border-radius:6px;background:#f4f2ec;color:#081226'; b.onclick = () => { st.stop = true; scrivi(st); location.replace('prova-webgpu.html?esito'); }; d.append(t, b); document.body.append(d);
  return (s) => { t.textContent = `Giro ${st.k + 1} di ${GIRI.length}. ${s}`; };
}

async function percorso(st, di, mod) {
  const { Pioggia, Folla } = await import('./carico.js' + new URL(import.meta.url).search), g = window.__game, R = g.renderer, S = window.__gpu ? window.__gpu.strati[0] : null, Z = g.SVI, out = { scala: 1 };
  let seme = 7; Math.random = () => { seme = (seme + 0x6D2B79F5) | 0; let q = Math.imul(seme ^ (seme >>> 15), 1 | seme); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };   // stesso traffico, stessa gente in ogni giro
  let ora = 17; const C = []; const disegno = R.render; let ult = 0, fu = -1; R.render = function (s, c) { const a = performance.now(); if (s === g.scene && c === g.camera && C.length && fu !== fot) { fu = fot;   // una volta a fotogramma
    const t = performance.now(), dt = Math.min(0.1, (t - ult) / 1000); ult = t; for (const q of C) q.passo(dt); } disegno.call(R, s, c); dis += performance.now() - a; };
  const fermo = () => { g.DN.hour = ora; g.touch.hand = 1; g.touch.gas = g.touch.brake = 0; }; setInterval(fermo, 50); g.PAD.passo = () => {}; fermo(); g.car.place(...DANTE);
  const quieta = async (s) => { let b = 0; await finche(() => { b = g.world.pending() || g.world.buildQueue.length || g.LAV.inCoda() > 12 ? 0 : b + 1; return b > 12; }, s); };
  const misura = (s) => new Promise((ok) => { const L = []; let t0 = 0, p = 0; js = dis = 0; const giro = (t) => { if (!t0) { t0 = p = t; js = dis = 0; } else { L.push(t - p); p = t; } if (t - t0 < s * 1000 * corta) { requestAnimationFrame(giro); return; } const n = L.length || 1, o = [...L].sort((a, b) => a - b), I = R.info.render; ok({ ms: (p - t0) / n, p95: o[Math.floor(n * 0.95)] || 0, js: js / n, dis: dis / n, n, calls: I.calls }); }; requestAnimationFrame(giro); });
  const cresce = async (c, L, nome, base) => { const v = [[0, base.ms, base.js]]; for (const n of L) { di(`${nome}: ${n.toLocaleString('it-IT')}`); c.metti(n); await attesa(900); const r = await misura(2.2); v.push([n, r.ms, r.js]); if (r.ms > base.ms + 14) break; } c.metti(0); await attesa(400); return v; };
  di('Carico la città…'); await quieta(40); await attesa(4000);
  di('La piazza di giorno'); out.giorno = await misura(8); const p0 = R.getPixelRatio();
  // chi sta al tetto dei 60 al secondo non farebbe vedere differenze: si alza la definizione, uguale in tutti i giri
  if (st.scala === undefined) { st.scala = 1; while (st.scala < 2 && out.giorno.ms < 18.5) { st.scala += 0.5; R.setPixelRatio(p0 * st.scala); await attesa(1500); const r = await misura(3); if (r.ms >= 18.5) break; } scrivi(st); }
  if (st.scala > 1) { R.setPixelRatio(p0 * st.scala); await attesa(1500); out.giornoS = await misura(8); } out.scala = st.scala; const base = out.giornoS || out.giorno;
  const pg = new Pioggia(g, S); C.push(pg); out.pioggia = await cresce(pg, GOCCE, 'Pioggia, gocce in aria', base);
  await finche(() => mod.gente.GENTE.ready, 20); const fo = new Folla(g, S, mod, GENTE[GENTE.length - 1]); C.push(fo); out.folla = await cresce(fo, GENTE, 'Folla, persone', await misura(3)); out.triPersona = fo.tri;
  di('La piazza di sera'); ora = 22; await attesa(5000); await quieta(15); await attesa(1500); out.sera = await misura(8);
  di('Il peso di domani: sera, pioggia, folla e traffico'); Z.setTraffico(2); pg.metti(DOMANI.gocce); fo.metti(DOMANI.gente); await attesa(6000); out.domani = await misura(10);
  if (S) { out.errori = S.errori.length; out.errore1 = (S.errori[0] || '').slice(0, 200); out.persa = S.persa || ''; out.trad = [S.conta.traduzioni, Math.round(S.conta.msTrad)]; } const d = R.domElement; out.tela = [d.width, d.height]; return out;
}

// ---------------------------------------------------------------- il resoconto
const med = (L) => { const v = L.filter((x) => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
// quante gocce o persone ci stanno in 5 millesimi di fotogramma in più
function quante(v, k = 5) { if (!v) return 0; for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i], q = v[0][1] + k; if (b[1] >= q) return Math.round(a[0] + (b[0] - a[0]) * Math.max(0, q - a[1]) / Math.max(0.01, b[1] - a[1])); } return -v[v.length - 1][0]; }   // negativo: nemmeno il massimo è bastato
export function resoconto(st) {
  const E = { vecchio: st.esiti.filter((e) => e.m === 'vecchio' && !e.errore), nuovo: st.esiti.filter((e) => e.m === 'nuovo' && !e.errore) }, f = (m, k) => { const t = med(E[m].map((e) => (e[k] || {}).ms)); return t ? 1000 / t : 0; }, R = [], riga = (n, k) => { const a = f('vecchio', k), b = f('nuovo', k); if (a || b) R.push([n, a ? num(a) : '-', b ? num(b) : '-', a && b ? `${b >= a ? '+' : ''}${num((b / a - 1) * 100, 0)}%` : '', a && b ? b / a : 0]); };
  const sc = (st.esiti.find((e) => e.scala) || {}).scala || 1; riga('Piazza di giorno, fotogrammi al secondo', 'giorno'); if (sc > 1) riga(`Piazza di giorno, definizione ${num(sc)} volte`, 'giornoS'); riga('Piazza di sera', 'sera'); riga('Peso di domani', 'domani');
  for (const [n, k] of [['Gocce in 5 millesimi di secondo', 'pioggia'], ['Persone in 5 millesimi di secondo', 'folla']]) { const q = (m) => E[m].map((e) => quante(e[k])).filter(Boolean), a = q('vecchio'), b = q('nuovo'), w = (L) => (L.length ? (L.some((x) => x < 0) ? 'oltre ' : '') + Math.round(med(L.map(Math.abs))).toLocaleString('it-IT') : '-'); if (a.length || b.length) { const x = med(a.map(Math.abs)), y = med(b.map(Math.abs)); R.push([n, w(a), w(b), x && y ? `${num(y / x)} volte` : '', x && y ? y / x : 0]); } }
  const d = (e, k) => (e[k] ? `${num(1000 / e[k].ms)} al secondo (${num(e[k].ms)} ms, 95 su cento entro ${num(e[k].p95)}; gioco ${num(e[k].js)} ms di cui disegno ${num(e[k].dis)}; ${e[k].calls} disegni)` : '-');
  const testo = [`Prova WebGPU di Albisola (${st.v}), ${st.quando}, qualità ${st.q}`, st.chi, ...R.map((r) => `${r[0]}: adesso ${r[1]}, nuovo ${r[2]} ${r[3]}`), ...st.esiti.map((e, i) => `\n${i + 1}. ${e.m === 'nuovo' ? 'Nuovo' : 'Adesso'}${e.errore ? ': ' + e.errore : `, tela ${e.tela.join('x')}, definizione ${num(e.scala)}\n  giorno ${d(e, 'giorno')}${e.giornoS ? '\n  giorno a definizione alta ' + d(e, 'giornoS') : ''}\n  sera ${d(e, 'sera')}\n  domani ${d(e, 'domani')}\n  pioggia ${e.pioggia.map((v) => `${v[0] / 1000}k: ${num(v[1])} (${num(v[2])})`).join(', ')}\n  folla ${e.folla.map((v) => `${v[0]}: ${num(v[1])} (${num(v[2])})`).join(', ')}${e.trad ? `\n  effetti tradotti ${e.trad.join(' in ')} ms, errori ${e.errori}${e.errore1 ? ' ' + e.errore1 : ''}${e.persa ? ', scheda persa: ' + e.persa : ''}` : ''}`}`)].join('\n');
  return { R, testo };
}
