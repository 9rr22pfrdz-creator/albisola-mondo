// Prova dello schermo di gioco (gt58): in ogni situazione × riquadri accesi × misura di schermo calcola i rettangoli di quello che si
// vede e segnala sovrapposizioni, uscite dallo schermo, bersagli al tocco piccoli o troppo vicini, testi sotto gli 11 px.
//   python3 -m http.server 8703 &  ;  GT_URL=http://localhost:8703 node tools/schermo.cjs [cartella per le schermate]
// Serve Playwright con Chromium. Il gioco parte una volta per il tocco e una per il computer; poi le situazioni si impongono
// (gioco in pausa, CMD.stato con valori finti, testi più lunghi che si possano incontrare), così le combinazioni si provano tutte.
const { chromium } = require('playwright'); const URL = process.env.GT_URL || 'http://localhost:8703', OUT = process.argv[2] || '';
// eccezioni ammesse, col perché
const OK = [
  [/^#(flash|banner|stunt|actBig)$/, /^#track$|^#joy$|ped$/, 'scritte di un paio di secondi, sopra il disegno dello sterzo o di un pedale solo quando la colonna è piena: i tocchi passano'],
];
const misure = { tocco: [[667, 331], [667, 375], [736, 414], [844, 340], [844, 390], [896, 414], [932, 430], [1180, 820], [1024, 768]], computer: [[1280, 760], [1512, 860], [1100, 640], [1920, 1080]] };
// dentro la pagina: prova tutto a una misura e torna gli errori
const prova = (touch) => {
  const g = window.__game, $ = (s) => document.querySelector(s), V = g.VEHICLES, veh = (k) => V[g.VEH[k]], B = document.body.classList, E = new Map(), CM = g.CMD;
  const st = window.__stato, zone = ['#gasZ', '#brakeZ', '#steerZone', '#joyZone'];
  const AUTO = { car: true, v: veh('maestrale'), dead: false, dentro: false, sale: false, vicino: null, manuale: false, sirena: false, vola: false, v0: 5, nos: null, offerta: false, bloccato: false };
  const NOS = { nos: { k: 0.6 } }, PIEDI = { ...AUTO, car: false };
  const SIT = { auto: [AUTO], nos: [{ ...AUTO, ...NOS }], manuale: [{ ...AUTO, ...NOS, manuale: true }], ambulanza: [{ ...AUTO, v: veh('ambulanza'), sirena: true }], moto: [{ ...AUTO, ...NOS, v: veh('falco'), manuale: true }], bici: [{ ...AUTO, v: veh('mtb') }], barca: [{ ...AUTO, v: veh('ricciola') }], idro: [{ ...AUTO, v: veh('albatro'), vola: true }], aereo: [{ ...AUTO, v: veh('rondine') }], elicottero: [{ ...AUTO, v: veh('calabrone'), vola: true }],
    piedi: [PIEDI], sali: [{ ...PIEDI, vicino: veh('mulattiera_l') }], armato: [{ ...PIEDI, vicino: veh('corallo_g') }, 'arma'], mira: [{ ...PIEDI }, 'arma', 'aimtp'], negozio: [{ ...PIEDI, dentro: true }, 'arma', 'inside'], banco: [{ ...PIEDI, dentro: true }, 'arma', 'inside', 'svc'], officina: [{ ...AUTO, dentro: true }, 'svc'], morto: [{ ...PIEDI, dead: true }, 'arma'] };
  const LUNGO = 'In barca: GAS avanti, FRENO indietro, lo sterzo gira il timone (di più se vai). Le barche planano oltre una certa velocità. Vanno anche dove l\'acqua è bassissima e strisciano un po\' sulla spiaggia: per tornare in mare FRENO o gira la prua. Contro i moli si sbatte; vicino a un molo o a riva tocca SCENDI.';
  const nav = () => { $('#nav').classList.remove('hide'); $('#navD').textContent = '350 m'; $('#navT').textContent = 'Alla rotonda prendi la terza uscita in Via Giuseppe Garibaldi'; $('#navR').textContent = '12,4 km · Ospedale San Paolo, Savona'; };
  const cons = () => { g.help.clear(); g.G.tips.length = 0; g.help.tip('', LUNGO, 9); g.help.t = 0; g.help.update(0.01); };
  const gara = () => { $('#actHud').classList.remove('hide'); $('#actTime').textContent = '12:45,8'; $('#actInfo').textContent = 'Lungomare di Albissola · checkpoint 12/14 · resta 0:45,2'; $('#actQuit').classList.remove('hide'); };
  const grandi = () => { $('#flash').textContent = 'In volo non si scende: posati prima sull\'acqua'; $('#flash').classList.add('show'); g.banner.show('Ceramica nascosta', '100 su 100 · Albisola Superiore'); g.luogo.show('Albissola Marina Ponente', 'Albissola Marina'); $('#stunt').className = 'show gold'; $('#stunt').innerHTML = '<b>SALTO UNICO</b><span>42,5 m · 3 giri · + 1.500 €</span>'; };
  const box = () => { $('#actBox').classList.remove('hide'); $('#actT').textContent = 'Gara in auto: Lungomare di Albissola'; $('#actS').textContent = '3,4 km · 14 checkpoint · tempo 3:20,0 · premio 1.500 € · record 2:58,4'; $('#actGo').classList.remove('hide'); $('#actGo').textContent = 'Partecipa alla gara' + (touch ? '' : ' (G)'); };
  const AGG = { niente: () => {}, nav, consiglio: cons, 'nav+consiglio': () => { nav(); cons(); }, 'nav+gara+consiglio+scritte': () => { nav(); gara(); cons(); grandi(); }, scritte: grandi, 'nav+consiglio+messaggio': () => { nav(); cons(); $('#flash').textContent = 'In volo non si scende: posati prima sull\'acqua'; $('#flash').classList.add('show'); }, 'nav+consiglio+zona': () => { nav(); cons(); g.banner.show('Ceramica nascosta', '100 su 100 · Albisola Superiore'); g.luogo.show('Albissola Marina Ponente', 'Albissola Marina'); }, via: () => { nav(); gara(); const e = $('#actBig'); e.className = 'show count'; e.textContent = '3'; }, consegnata: () => { const e = $('#actBig'); e.className = 'show ok'; e.textContent = 'CONSEGNATA'; $('#flash').textContent = 'Ordine accettato: Corallo Giardinetta'; $('#flash').classList.add('show'); },
    proposta: (s) => { box(); s.offerta = true; }, 'proposta+nav': (s) => { box(); nav(); s.offerta = true; }, esito: () => { $('#actRes').classList.remove('hide'); $('#actRes').classList.add('ok'); $('#actResT').textContent = 'RIUSCITA'; $('#actResS').innerHTML = '<div>Tempo 3:12,5 su 3:20,0</div><div>Nuovo record! (prima 3:15,2)</div><div>Premio 1.500 €</div>'; },
    bloccato: (s) => { s.bloccato = true; }, 'bloccato+nav+consiglio': (s) => { s.bloccato = true; nav(); cons(); }, radio: () => { nav(); cons(); g.radioApri(true); }, stazioni: () => { nav(); g.radioApri(true); g.radioStazioni(true); }, sviluppatore: () => { B.add('dev'); nav(); }, 'senza minimappa': () => { $('#mini').classList.add('hide'); nav(); } };
  const VIS = ['#mini', '#life', '#borsa', '#weap', '#street', '#luogo', '#nav', '#actHud', '#actBox', '#actRes', '#help', '#flash', '#stunt', '#banner', '#actBig', '#gauge', '#radio', '#rList', '#track', '#joy', '#gasZ .ped', '#brakeZ .ped', '#xhair', '#svPanel', '#sug'];
  const TASTI = ['#bMenu', '#bCam', '#bBack', '#bRadio', '#bRep', '#bFoot', '#bHorn', '#bYawL', '#bYawR', '#bNos', '#hand', '#bAtk', '#bRun', '#bJump', '#bAim', '#bArma', '#gUp', '#gDn', '#bReset', '#bSali', '#actGo', '#actQuit', '#actRetry', '#actClose', '#rPrev', '#rPlay', '#rNext', '#rName', '#rFind', '#rVol'];
  const FUORI = touch ? ['#actGo', '#actRetry', '#actClose'] : [];
  const W = innerWidth, H = innerHeight, sr = (s) => { const el = $(s); if (!el) return null; const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width < 1 || r.height < 1 || c.visibility === 'hidden' || c.opacity === '0' ? null : r; };
  const tondo = (el) => el.classList.contains('tondo') && getComputedStyle(el).borderRadius === '50%', cc = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2, r.width / 2];
  const cerchi = (a, b, m) => { const p = cc(a), q = cc(b); return Math.hypot(p[0] - q[0], p[1] - q[1]) < p[2] + q[2] + m; };
  const tocca = (a, b, m = 0) => a.left < b.right + m - 0.5 && a.right > b.left - m + 0.5 && a.top < b.bottom + m - 0.5 && a.bottom > b.top - m + 0.5;
  const base = [...document.body.classList]; let n = 0, nasc = {};
  for (const tilt of touch ? [false, true] : [false]) for (const [sn, [s0, ...cl]] of Object.entries(SIT)) for (const [an, f] of Object.entries(AGG)) {
    if (tilt && !s0.car) continue; if (/radio|stazioni/.test(an) && (!s0.car || s0.v.bici || s0.dentro)) continue; if (/gara|via/.test(an) && !s0.car) continue;
    // si rimette tutto a zero
    document.body.className = base.filter((k) => !/^(dev|foot|tilt|svc|inside|aim|radio|stazioni)/.test(k)).join(' '); g.radioApri(false);
    for (const k of ['#nav', '#actHud', '#actBox', '#actRes', '#svc']) $(k).classList.add('hide'); for (const k of ['#flash', '#banner', '#luogo', '#help']) $(k).classList.remove('show'); $('#actBig').className = $('#stunt').className = ''; $('#mini').classList.remove('hide'); g.help.clear();
    B.toggle('tilt', tilt); B.toggle('foot', !s0.car); for (const k of cl) if (k !== 'arma') B.add(k); if (cl.includes('svc')) { $('#svc').classList.remove('hide'); $('#svPanel').classList.remove('hide'); }
    $('#weap').classList.toggle('none', !cl.includes('arma')); $('#bArma').classList.toggle('none', !cl.includes('arma')); $('#bAim').classList.toggle('none', !cl.includes('arma')); if (cl.includes('arma')) $('#wAmmo').textContent = '120 · 360';
    $('#stam').classList.toggle('show', !s0.car); $('#ar').classList.remove('none'); $('#money').textContent = '€ 1.250.000'; $('#street').textContent = 'Via Giovanni Battista Martiri della Libertà';
    const s = { ...s0 }; CM.cls = {}; for (const k of ['mare', 'volo', 'bici', 'marce', 'morto', 'sali', 'offerta', 'ctx']) B.remove(k); f(s); if (an === 'esito') s.offerta = true; st.call(CM, 0.1, s); CM.misura();
    // rettangoli in vista
    const L = [], info = $('#info').getBoundingClientRect(), dove = `${W}x${H}${tilt ? ' inclinazione' : ''} · ${sn} · ${an}`, err = (t) => { const k = t.replace(/ di -?\d+.*$/, ''); if (!E.has(k)) E.set(k, { t, dove, n: 0 }); E.get(k).n++; };
    for (const k of [...VIS, ...TASTI]) { const r = sr(k); if (!r) continue; const el = $(k);
      if (touch && $('#info').contains(el) && !FUORI.includes(k) && r.left > info.right - 4) { nasc[k] = (nasc[k] || 0) + 1; if (k !== '#help' || /^(nav\+)?consiglio$/.test(an)) err(`${k} non ci sta nella colonna`); continue; }
      L.push([k, r, el]); if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) err(`${k} esce dallo schermo`);
      if (touch && $('#info').contains(el) && !FUORI.includes(k) && r.bottom > info.bottom + 1) err(`${k} tagliato in basso`); }
    n++;
    if (s0.dead) for (const [k] of L) if (TASTI.includes(k) && k !== '#bMenu' && k !== '#bRep') err(`${k} in vista da morto`);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const [a, ra, ea] = L[i], [b, rb, eb] = L[j]; if (ea.contains(eb) || eb.contains(ea)) continue;
      const ta = TASTI.includes(a) && touch, tb = TASTI.includes(b) && touch;
      if (tondo(ea) && tondo(eb)) { if (cerchi(ra, rb, 5.5)) err(`${a} e ${b} (tondi) a meno di 6 px`); continue; }
      if (tocca(ra, rb)) err(`${a} × ${b} si coprono di ${Math.round(Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left))}×${Math.round(Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top))}`); else if (ta && tb && tocca(ra, rb, 5.5)) err(`${a} e ${b} a meno di 6 px`);
    }
    if (touch) {
      for (const [k, r] of L) if (TASTI.includes(k)) { if (r.width < 43.5 || r.height < 43.5) err(`${k} bersaglio di ${Math.round(r.width)}×${Math.round(r.height)}`); for (const z of zone) { const q = sr(z); if (q && tocca(r, q)) err(`${k} dentro la zona ${z}`); } }
      { const m = sr('#mini'); if (m) for (const z of zone) { const q = sr(z); if (q && tocca(m, q)) err(`#mini sotto la zona ${z}`); } }
      for (let i = 0; i < zone.length; i++) for (let j = i + 1; j < zone.length; j++) { const a = sr(zone[i]), b = sr(zone[j]); if (a && b && tocca(a, b)) err(`${zone[i]} × ${zone[j]}`); }
      if (s0.car && !s0.dentro) for (const z of ['#gasZ', '#brakeZ']) { const q = sr(z); if (!q || q.width < 84 || q.height < 140) err(`${z} piccola di ${q && Math.round(q.width)}×${q && Math.round(q.height)}`); }
      // chi riceve davvero il tocco al centro di ogni pulsante
      for (const [k, r, el] of L) if (TASTI.includes(k)) { const h = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (h !== el && !el.contains(h)) err(`${k} coperto da ${h && (h.id || h.className)}`); }
    }
    for (const [k, , el] of L) { const q = [el, ...el.querySelectorAll('*')]; for (const e of q) if ([...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && e.getClientRects().length && getComputedStyle(e).fontSize !== '0px' && parseFloat(getComputedStyle(e).fontSize) < 11) err(`testo piccolo in ${k} di ${getComputedStyle(e).fontSize}`); }
    if (document.documentElement.scrollWidth > W) err('la pagina sfora di ' + (document.documentElement.scrollWidth - W));
  }
  return { n, nasc, err: [...E.values()] };
};
(async () => {
  let tot = 0, bad = 0;
  for (const touch of [true, false]) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await (await b.newContext({ viewport: { width: touch ? 844 : 1280, height: touch ? 340 : 760 }, hasTouch: touch, isMobile: touch })).newPage(); p.setDefaultTimeout(200000);
    await p.addInitScript(() => localStorage.setItem('albgt.opt', JSON.stringify({ radioOff: true })));
    await p.goto(URL + '/index.html?q=low'); await p.waitForFunction(() => window.__game); await (touch ? p.tap('#go') : p.click('#go')); await p.waitForFunction(() => window.__game.ST.started);
    await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
    await p.evaluate(() => { const g = window.__game; g.ST.paused = true; window.__stato = g.CMD.stato; g.CMD.stato = () => {}; });
    for (const [w, h] of misure[touch ? 'tocco' : 'computer']) for (const tacca of touch && h < 500 && w > 700 ? [false, true] : [false]) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate((t) => { for (const [k, v] of [['--sL', 47], ['--sR', 47], ['--sB', 21]]) document.documentElement.style.setProperty(k, t ? v + 'px' : '0px'); }, tacca);
      const r = await p.evaluate(`(${prova.toString()})(${touch})`); tot += r.n;
      const E = r.err.filter((e) => { const m = /^(\S+(?: \.ped)?) × (\S+(?: \.ped)?) si coprono/.exec(e.t); return !(m && OK.some(([a, b]) => (a.test(m[1]) && b.test(m[2])) || (a.test(m[2]) && b.test(m[1])))); });
      console.log(`${touch ? 'tocco' : 'computer'} ${w}x${h}${tacca ? ' con la tacca' : ''}: ${r.n} combinazioni, ${E.length ? E.length + ' problemi' : 'a posto'}${Object.keys(r.nasc).length ? ' (non mostrati per mancanza di posto: ' + JSON.stringify(r.nasc) + ')' : ''}`);
      for (const e of E) { bad++; console.log(`   ${e.t}   [${e.dove}; ${e.n} volte]`); }
    }
    await b.close();
  }
  console.log(`${tot} combinazioni in tutto, ${bad} problemi`); process.exit(bad ? 1 : 0);
})();
