// Prova dello schermo di gioco (gt58): in ogni situazione × riquadri accesi × misura di schermo calcola i rettangoli di quello che si
// vede e segnala sovrapposizioni, uscite dallo schermo, bersagli al tocco piccoli o troppo vicini, testi sotto gli 11 px. Al tocco,
// anche (gt63): quanto i comandi stanno lontani dai bordi, quanto sono grandi in millimetri e se il pollice ci arriva.
//   python3 -m http.server 8703 &  ;  GT_URL=http://localhost:8703 node tools/schermo.cjs [cartella per le schermate]
// PAD=1 come se si giocasse col controller (gt66): pulsanti e zone di tocco spariti, suggerimenti coi suoi tasti.
// SOLO=1180x820,1280x760 prova solo quelle misure; MISURE=1 stampa millimetri e distanze dai bordi.
// Serve Playwright con Chromium. Il gioco parte una volta per il tocco e una per il computer; poi le situazioni si impongono
// (gioco in pausa, CMD.stato con valori finti, testi più lunghi che si possano incontrare), così le combinazioni si provano tutte.
const { chromium } = require('playwright'); const URL = process.env.GT_URL || 'http://localhost:8703', OUT = process.argv[2] || '';
// eccezioni ammesse, col perché
const OK = [
  [/^#(flash|banner|stunt|actBig)$/, /^#track$|^#joy$|ped$/, 'scritte di un paio di secondi, sopra il disegno dello sterzo o di un pedale solo quando la colonna è piena: i tocchi passano'],
];
// al tocco: larghezza, altezza, punti per pollice (per i millimetri), margini di sicurezza coi quali si riprova [ai lati, sotto, sopra]
const TAV = [0, 20, 24], misure = { tocco: [[667, 331, 163], [667, 375, 163], [736, 414, 154], [844, 340, 153, [47, 21, 0]], [844, 390, 153, [47, 21, 0]], [852, 393, 153, [59, 21, 0]], [874, 402, 153, [62, 21, 0]], [896, 414, 163, [48, 21, 0]], [932, 430, 153, [59, 21, 0]], [956, 440, 153, [62, 21, 0]],
  [1024, 768, 132], [1133, 744, 163, TAV], [1180, 820, 132, TAV], [1194, 834, 132, TAV], [1366, 1024, 132, TAV], [1280, 800, 149, [0, 24, 0]]], computer: [[1280, 760], [1512, 860], [1100, 640], [1920, 1080]] };
// dentro la pagina: prova tutto a una misura e torna gli errori
const prova = (touch, ppi, mg, pad) => {
  const g = window.__game, $ = (s) => document.querySelector(s), V = g.VEHICLES, veh = (k) => V[g.VEH[k]], B = document.body.classList, E = new Map(), CM = g.CMD;
  const st = window.__stato, zone = ['#gasZ', '#brakeZ', '#steerZone', '#joyZone'];
  const AUTO = { car: true, v: veh('maestrale'), dead: false, dentro: false, sale: false, vicino: null, manuale: false, sirena: false, vola: false, v0: 5, nos: null, offerta: false, bloccato: false };
  const NOS = { nos: { k: 0.6 } }, PIEDI = { ...AUTO, car: false };
  const SIT = { auto: [AUTO], nos: [{ ...AUTO, ...NOS }], elettrica: [{ ...AUTO, nos: { k: 0.6, ev: true } }], manuale: [{ ...AUTO, ...NOS, manuale: true }], ambulanza: [{ ...AUTO, v: veh('ambulanza'), sirena: true }], moto: [{ ...AUTO, ...NOS, v: veh('falco'), manuale: true }], bici: [{ ...AUTO, v: veh('mtb') }], barca: [{ ...AUTO, v: veh('ricciola') }], idro: [{ ...AUTO, v: veh('albatro'), vola: true }], aereo: [{ ...AUTO, v: veh('rondine') }], elicottero: [{ ...AUTO, v: veh('calabrone'), vola: true }],
    piedi: [PIEDI], sali: [{ ...PIEDI, vicino: veh('mulattiera_l') }], armato: [{ ...PIEDI, vicino: veh('corallo_g') }, 'arma'], mira: [{ ...PIEDI }, 'arma', 'aimtp'], caduta: [{ ...PIEDI, vela: true, cade: true }, 'arma'], 'caduta con la tuta': [{ ...PIEDI, vela: true, cade: true, ali: true, aliSu: true }, 'arma'], appeso: [{ ...PIEDI, vela: true }, 'arma'], negozio: [{ ...PIEDI, dentro: true }, 'arma', 'inside'], banco: [{ ...PIEDI, dentro: true }, 'arma', 'inside', 'svc'], officina: [{ ...AUTO, dentro: true }, 'svc'], morto: [{ ...PIEDI, dead: true }, 'arma'] };
  const LUNGO = 'In barca: GAS avanti, FRENO indietro, lo sterzo gira il timone (di più se vai). Le barche planano oltre una certa velocità. Vanno anche dove l\'acqua è bassissima e strisciano un po\' sulla spiaggia: per tornare in mare FRENO o gira la prua. Contro i moli si sbatte; vicino a un molo o a riva tocca SCENDI.';
  const nav = () => { $('#nav').classList.remove('hide'); $('#navD').textContent = '350 m'; $('#navT').textContent = 'Alla rotonda prendi la terza uscita in Via Giuseppe Garibaldi'; $('#navR').textContent = '12,4 km · Ospedale San Paolo, Savona'; };
  const cons = () => { g.help.clear(); g.G.tips.length = 0; g.help.tip('', LUNGO, 9); g.help.t = 0; g.help.update(0.01); };
  const gara = () => { $('#actHud').classList.remove('hide'); $('#actTime').textContent = '12:45,8'; $('#actInfo').textContent = 'Lungomare di Albissola · checkpoint 12/14 · resta 0:45,2'; $('#actQuit').classList.remove('hide'); };
  const grandi = () => { $('#flash').textContent = 'In volo non si scende: posati prima sull\'acqua'; $('#flash').classList.add('show'); g.banner.show('Ceramica nascosta', '100 su 100 · Albisola Superiore'); g.luogo.show('Albissola Marina Ponente', 'Albissola Marina'); $('#stunt').className = 'show gold'; $('#stunt').innerHTML = '<b>SALTO UNICO</b><span>42,5 m · 3 giri · + 1.500 €</span>'; };
  const box = () => { $('#actBox').classList.remove('hide'); $('#actT').textContent = 'Gara in auto: Lungomare di Albissola'; $('#actS').textContent = '3,4 km · 14 checkpoint · tempo 3:20,0 · premio 1.500 € · record 2:58,4'; $('#actGo').classList.remove('hide'); $('#actGo').textContent = 'Partecipa alla gara' + (touch ? '' : ' (G)'); };
  const AGG = { niente: () => {}, nav, consiglio: cons, 'nav+consiglio': () => { nav(); cons(); }, 'nav+gara+consiglio+scritte': () => { nav(); gara(); cons(); grandi(); }, scritte: grandi, 'nav+consiglio+messaggio': () => { nav(); cons(); $('#flash').textContent = 'In volo non si scende: posati prima sull\'acqua'; $('#flash').classList.add('show'); }, 'nav+consiglio+zona': () => { nav(); cons(); g.banner.show('Ceramica nascosta', '100 su 100 · Albisola Superiore'); g.luogo.show('Albissola Marina Ponente', 'Albissola Marina'); }, via: () => { nav(); gara(); const e = $('#actBig'); e.className = 'show count'; e.textContent = '3'; }, consegnata: () => { const e = $('#actBig'); e.className = 'show ok'; e.textContent = 'CONSEGNATA'; $('#flash').textContent = 'Ordine accettato: Corallo Giardinetta'; $('#flash').classList.add('show'); },
    proposta: (s) => { box(); s.offerta = true; }, 'proposta+nav': (s) => { box(); nav(); s.offerta = true; }, esito: () => { $('#actRes').classList.remove('hide'); $('#actRes').classList.add('ok'); $('#actResT').textContent = 'RIUSCITA'; $('#actResS').innerHTML = '<div>Tempo 3:12,5 su 3:20,0</div><div>Nuovo record! (prima 3:15,2)</div><div>Premio 1.500 €</div>'; },
    // (gt71) sfide: proposta che scade, tabellone col distacco, esito in volo
    'proposta a tempo+nav': (s) => { box(); nav(); s.offerta = true; $('#actT').textContent = 'Lancio di precisione: Lungomare di Albissola'; $('#actS').textContent = 'Bersaglio 640 m più giù · record 175 punti, con la tuta 160'; $('#actGo').textContent = 'Lanciati' + (touch ? '' : ' (G)'); $('#actBox').classList.add('tempo'); },
    'sfida+nav+consiglio': () => { nav(); gara(); cons(); $('#actInfo').textContent = 'Fra i grattacieli di Savona · anello 12/14 · due mancati'; $('#actDis').className = 'piu'; $('#actDis').textContent = '+12,4'; },
    'nav+consiglio+autovelox': () => { nav(); cons(); $('#flash').textContent = 'La Sentinella Assonnata: 157 km/h · 3 stelle · + 850 €'; $('#flash').classList.add('show'); },   // (gt71 tempo)
    bloccato: (s) => { s.bloccato = true; }, 'bloccato+nav+consiglio': (s) => { s.bloccato = true; nav(); cons(); }, radio: () => { nav(); cons(); g.radioApri(true); }, stazioni: () => { nav(); g.radioApri(true); g.radioStazioni(true); }, sviluppatore: () => { B.add('dev'); nav(); }, 'senza minimappa': () => { $('#mini').classList.add('hide'); nav(); },
    // (gt71 aria) esito di anelli e lanci, che si riprova anche a piedi (i consigli intanto aspettano); tabellone coi nomi più lunghi
    'esito in volo o a piedi': (s) => { $('#actRes').classList.remove('hide'); $('#actRes').classList.add('ok', 'piedi'); $('#actResT').textContent = '150 PUNTI'; $('#actResS').innerHTML = '<div>Tempo 1:12,5, 2 anelli mancati</div><div>12 presi nel mezzo: −6,0 s</div><div>Nuovo record con la tuta! (prima 125)</div><div>Premio 1.125 € e 2.000 € per tutti i bersagli</div>'; $('#actRetry').classList.remove('hide'); $('#actRetry').textContent = 'Riprova' + (touch ? '' : ' (G)'); s.offerta = true; s.esito = s.riprova = true; },
    'sfida lunga+consiglio': () => { gara(); cons(); $('#actInfo').textContent = 'Contromano sul Letimbro · anello 12/15 · 2 mancati'; $('#actDis').className = 'piu'; $('#actDis').textContent = '+5,0'; }, 'sfida lancio+consiglio': () => { gara(); cons(); $('#actTime').textContent = '1.250 m'; $('#actInfo').textContent = 'dal centro · Terza fila, ombrellone sette'; } };
  const VIS = ['#mini', '#life', '#borsa', '#weap', '#street', '#luogo', '#nav', '#actHud', '#actBox', '#actRes', '#help', '#flash', '#stunt', '#banner', '#actBig', '#gauge', '#radio', '#rList', '#track', '#joy', '#gasZ .ped', '#brakeZ .ped', '#xhair', '#svPanel', '#sug', '#cad'];
  const TASTI = ['#bMenu', '#bCam', '#bBack', '#bRadio', '#bRep', '#bFoot', '#bHorn', '#bYawL', '#bYawR', '#bNos', '#hand', '#bAtk', '#bRun', '#bJump', '#bAim', '#bArma', '#bApri', '#bAli', '#gUp', '#gDn', '#bReset', '#bSali', '#actGo', '#actQuit', '#actRetry', '#actClose', '#rPrev', '#rPlay', '#rNext', '#rName', '#rFind', '#rVol'];
  const FUORI = touch ? ['#actGo', '#actRetry', '#actClose'] : [];
  const W = innerWidth, H = innerHeight, sr = (s) => { const el = $(s); if (!el) return null; const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width < 1 || r.height < 1 || c.visibility === 'hidden' || c.opacity === '0' ? null : r; };
  const tondo = (el) => el.classList.contains('tondo') && getComputedStyle(el).borderRadius === '50%', cc = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2, r.width / 2];
  const cerchi = (a, b, m) => { const p = cc(a), q = cc(b); return Math.hypot(p[0] - q[0], p[1] - q[1]) < p[2] + q[2] + m; };
  const tocca = (a, b, m = 0) => a.left < b.right + m - 0.5 && a.right > b.left - m + 0.5 && a.top < b.bottom + m - 0.5 && a.bottom > b.top - m + 0.5;
  const base = [...document.body.classList]; let n = 0, nasc = {}, mis = {};
  for (const tilt of touch ? [false, true] : [false]) for (const [sn, [s0, ...cl]] of Object.entries(SIT)) for (const [an, f] of Object.entries(AGG)) {
    if (tilt && !s0.car) continue; if (/radio|stazioni/.test(an) && (!s0.car || s0.v.bici || s0.dentro)) continue; if (/gara|via/.test(an) && !s0.car) continue; if (/^sfida/.test(an) && !s0.car && !s0.vela) continue;
    // si rimette tutto a zero
    document.body.className = base.filter((k) => !/^(dev|foot|tilt|svc|inside|aim|radio|stazioni)/.test(k)).join(' '); g.radioApri(false);
    for (const k of ['#nav', '#actHud', '#actBox', '#actRes', '#svc']) $(k).classList.add('hide'); for (const k of ['#flash', '#banner', '#luogo', '#help']) $(k).classList.remove('show'); $('#actBig').className = $('#stunt').className = ''; $('#mini').classList.remove('hide'); $('#actRes').classList.remove('piedi'); g.help.clear();
    B.toggle('tilt', tilt); B.toggle('foot', !s0.car); for (const k of cl) if (k !== 'arma') B.add(k); if (cl.includes('svc')) { $('#svc').classList.remove('hide'); $('#svPanel').classList.remove('hide'); }
    $('#weap').classList.toggle('none', !cl.includes('arma')); $('#bArma').classList.toggle('none', !cl.includes('arma')); $('#bAim').classList.toggle('none', !cl.includes('arma')); if (cl.includes('arma')) $('#wAmmo').textContent = '120 · 360';
    $('#gears').classList.toggle('hide', !s0.manuale); $('#stam').classList.toggle('show', !s0.car); $('#ar').classList.remove('none'); $('#money').textContent = '€ 1.250.000'; $('#street').textContent = 'Via Giovanni Battista Martiri della Libertà';
    CM.pad = pad; B.toggle('pad', pad); if (pad) g.JOY.ctx = s0.vela ? 'caduta' : !s0.car ? 'piedi' : s0.v.heli ? 'elicottero' : s0.v.plane ? 'aereo' : s0.v.boat ? 'barca' : s0.v.bici ? 'bici' : s0.v.two ? 'moto' : 'auto';
    const s = { ...s0 }; CM.cls = {}; for (const k of ['mare', 'volo', 'bici', 'marce', 'morto', 'vela', 'cade', 'sali', 'offerta', 'ctx', 'ali']) B.remove(k); $('#actBox').classList.remove('tempo'); $('#actDis').className = ''; f(s); if (an === 'esito') s.offerta = true; st.call(CM, 0.1, s); CM.misura();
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
      if (s0.car && !s0.dentro && !pad) for (const z of ['#gasZ', '#brakeZ']) { const q = sr(z); if (!q || q.width < 84 || q.height < 140) err(`${z} piccola di ${q && Math.round(q.width)}×${q && Math.round(q.height)}`); }
      // (gt63) dai bordi, in millimetri e a portata di pollice. mis: le misure da stampare
      if (!s0.dentro && !s0.dead && !pad) {
        const mm = (v) => v / ppi * 25.4, [mL, mB] = mg, su = (H - mB) * 0.12 + 14, R = (k) => sr(k);
        const bordo = (k, lato, max) => { const q = R(k); if (!q) return; const d = lato === 'dx' ? W - mL - q.right : q.left - mL, y = H - mB - q.bottom; if (d < 8) err(`${k} attaccato al bordo di ${Math.round(d)}`); if (d > max) err(`${k} lontano dal bordo di ${Math.round(d)}`); if (y < 8 || y > su) err(`${k} dal basso di ${Math.round(y)}`); };
        const grande = (k, a, b) => { const q = R(k); if (!q) return; const v = mm(q.width); if (v < a || v > b) err(`${k} in millimetri di ${v.toFixed(1)}`); }, conta = (k, n, v) => { if (!mis[k]) mis[k] = {}; mis[k][n] = Math.round(v * 10) / 10; };
        if (s0.car) {
          bordo('#gasZ .ped', 'dx', 22); bordo('#brakeZ .ped', tilt ? 'sx' : 'dx', tilt ? 22 : 150); if (!tilt) bordo('#track', 'sx', 26); grande('#gasZ .ped', 12, 21); grande('#brakeZ .ped', 14, 25);
          const g = R('#gauge'), q = R('#track'), f = R('#gasZ .ped'), n = R('#brakeZ .ped'); if (!g) err('#gauge non si vede'); else { if (g.right > W * 0.32) err(`#gauge verso il centro di ${Math.round(g.right)}`); if (q && q.top - g.bottom < (s0.v.plane ? 8 : 30)) err(`#gauge sotto il pollice di ${Math.round(q.top - g.bottom)}`); if (g.width < 118) err(`#gauge piccolo di ${Math.round(g.width)}`); }
          if (!tilt && !s0.v.plane) { const c = (q.width - 48) / 2; if (c < 70 || c > 100) err(`corsa dello sterzo di ${c}`); conta('sterzo', 'corsa mm', mm(c)); conta('gas', 'dal bordo', W - mL - f.right); conta('gas', 'mm', mm(f.width)); conta('freno', 'dal bordo', W - mL - n.right); conta('freno', 'mm', mm(n.width)); }
        } else { bordo('#joy', 'sx', 22); bordo('#bAtk', 'dx', 26); grande('#joy', 18, 31); grande('#bAtk', 12, 21); }
        for (const k of ['#bFoot', '#bHorn', '#bYawL', '#bYawR', '#bNos', '#hand', '#bRun', '#bJump', '#bAim', '#bArma', '#gUp', '#gDn']) { const q = R(k); if (!q) continue; grande(k, 7.5, 17); const dx = mm(W - mL - (q.left + q.right) / 2), dy = mm(H - mB - (q.top + q.bottom) / 2); if (dx > 60 || dy > 72) err(`${k} fuori portata di ${Math.round(dx)} e ${Math.round(dy)} mm`); if (k === '#hand' || k === '#bFoot') conta(k, 'mm dal lato e dal basso', dx), conta(k, 'su', dy); }
      }
      // chi riceve davvero il tocco al centro di ogni pulsante
      for (const [k, r, el] of L) if (TASTI.includes(k)) { const h = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (h !== el && !el.contains(h)) err(`${k} coperto da ${h && (h.id || h.className)}`); }
    }
    for (const [k, , el] of L) { const q = [el, ...el.querySelectorAll('*')]; for (const e of q) if ([...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && e.getClientRects().length && getComputedStyle(e).fontSize !== '0px' && parseFloat(getComputedStyle(e).fontSize) < 11) err(`testo piccolo in ${k} di ${getComputedStyle(e).fontSize}`); }
    if (document.documentElement.scrollWidth > W) err('la pagina sfora di ' + (document.documentElement.scrollWidth - W));
  }
  return { n, nasc, mis, err: [...E.values()] };
};
(async () => {
  let tot = 0, bad = 0;
  const solo = process.env.SOLO ? process.env.SOLO.split(',') : null; for (const k in misure) if (solo) misure[k] = misure[k].filter(([w, h]) => solo.includes(w + 'x' + h));
  for (const touch of [true, false]) {
    if (!misure[touch ? 'tocco' : 'computer'].length) continue;
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await (await b.newContext({ viewport: { width: touch ? 844 : 1280, height: touch ? 340 : 760 }, hasTouch: touch, isMobile: touch })).newPage(); p.setDefaultTimeout(200000);
    await p.addInitScript(() => localStorage.setItem('albgt.opt', JSON.stringify({ radioOff: true })));
    await p.goto(URL + '/index.html?q=low'); await p.waitForFunction(() => window.__game); await (touch ? p.tap('#go') : p.click('#go')); await p.waitForFunction(() => window.__game.ST.started);
    await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
    await p.evaluate(() => { const g = window.__game; g.ST.paused = true; window.__stato = g.CMD.stato; g.CMD.stato = () => {}; });
    const PARTE = process.env.PARTE || '';   // PARTE=mappa: solo quella
    if (!PARTE) for (const [w, h, ppi, sic] of misure[touch ? 'tocco' : 'computer']) for (const mg of sic ? [[0, 0, 0], sic] : [[0, 0, 0]]) {
      const tacca = mg !== sic ? '' : ' coi margini di sicurezza';
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(([l, b, t]) => { for (const [k, v] of [['--sL', l], ['--sR', l], ['--sB', b], ['--sT', t]]) document.documentElement.style.setProperty(k, v + 'px'); }, mg);
      const r = await p.evaluate(`(${prova.toString()})(${touch}, ${ppi || 0}, ${JSON.stringify(mg)}, ${!!process.env.PAD})`); tot += r.n;
      const E = r.err.filter((e) => { const m = /^(\S+(?: \.ped)?) × (\S+(?: \.ped)?) si coprono/.exec(e.t); return !(m && OK.some(([a, b]) => (a.test(m[1]) && b.test(m[2])) || (a.test(m[2]) && b.test(m[1])))); });
      console.log(`${touch ? 'tocco' : 'computer'} ${w}x${h}${tacca}: ${r.n} combinazioni, ${E.length ? E.length + ' problemi' : 'a posto'}${Object.keys(r.nasc).length ? ' (non mostrati per mancanza di posto: ' + JSON.stringify(r.nasc) + ')' : ''}`);
      if (process.env.MISURE) console.log('   ' + JSON.stringify(r.mis));
      for (const e of E) { bad++; console.log(`   ${e.t}   [${e.dove}; ${e.n} volte]`); }
    }
    // (gt71 foto) modalità foto: ogni regolazione, a ogni misura; niente si copre o esce, i bersagli bastano, le scritte si leggono
    if (!PARTE) for (const [w, h, , sic] of misure[touch ? 'tocco' : 'computer'].concat(touch ? [[390, 700, 153]] : [])) {
      const mg = sic || [0, 0, 0]; await p.setViewportSize({ width: w, height: h }); await p.evaluate(([l, b, t]) => { for (const [k, v] of [['--sL', l], ['--sR', l], ['--sB', b], ['--sT', t]]) document.documentElement.style.setProperty(k, v + 'px'); }, mg);
      const r = await p.evaluate((touch) => {
        const g = window.__game, F = g.FOTO, E = [], W = innerWidth, H = innerHeight, q = (s) => [...document.querySelectorAll('#foto ' + s)].filter((e) => e.getClientRects().length), R = (e) => e.getBoundingClientRect(), tocca = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5; if (!F.on) { g.ST.paused = false; if (!g.fotoVai()) return { n: 0, err: ['la modalità foto non si apre'] }; } const P = F.pan; let n = 0; P.viaT = 0; P.R.classList.remove('via', 'regola'); P.aiuto.classList.add('on'); P.incornicia();
        const cor = F.T.cornice, sf = F.T.sfoca, fi = F.T.filtro; F.T.cornice = 6; F.T.sfoca = 0.5; F.T.filtro = 2;
        for (let i = 0; i < F.voci.length; i++) {
          P.voce(i, true); n++; const id = F.voci[i].id, B = [['scatto', q('.fScatto')], ['regolazione', q('.fReg')], ['voci', q('.fVoci')], ['aiuto', q('.fAiuto')], ...q('.fTondo').map((e, k) => ['tondo ' + k, [e]])].filter((b) => b[1].length).map(([k, l]) => [k, R(l[0])]);
          for (const [k, a] of B) if (a.left < -0.5 || a.top < -0.5 || a.right > W + 0.5 || a.bottom > H + 0.5) E.push(id + ': ' + k + ' esce dallo schermo'); for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) if (tocca(B[a][1], B[b][1])) E.push(id + ': ' + B[a][0] + ' × ' + B[b][0]);
          if (P.pill[i].hidden) E.push(id + ': pastiglia assente'); for (const e of q('button').concat(q('.fCorsa'))) { const a = R(e); if (e.closest('.fScheda,.fStampa')) continue; if (touch && (a.width < 43.5 || a.height < 43.5)) E.push(id + ': bersaglio di ' + Math.round(a.width) + '×' + Math.round(a.height) + ' ' + e.className + ' ' + e.textContent); }
          for (const e of q('*')) if ([...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11) E.push(id + ': testo piccolo ' + e.textContent); { const a = P.aiuto; if (a.scrollHeight > a.clientHeight + 1) E.push('aiuto tagliato'); } const f = P.foto; if (f.x < -1 || f.y < -1 || f.x + f.w > W + 1 || f.y + f.h > H + 1) E.push(id + ': cornice fuori');
        }
        F.T.cornice = cor; F.T.sfoca = sf; F.T.filtro = fi; return { n, err: [...new Set(E)] };
      }, touch); tot += r.n; console.log(`foto ${touch ? 'tocco' : 'computer'} ${w}x${h}: ${r.n} regolazioni, ${r.err.length ? r.err.length + ' problemi' : 'a posto'}`); for (const e of r.err) { bad++; console.log('   ' + e); }
    }
    await p.evaluate(() => { const g = window.__game; g.FOTO.chiudi(); if (g.FOTO.on || document.body.classList.contains('foto')) throw new Error('la modalità foto non si chiude'); });
    // (gt73) mappa a tutto schermo: a ogni misura, menu chiuso e aperto, tutti i simboli che si vedono. La scheda sta nello schermo e non copre il suo simbolo, i pannelli non si coprono, i simboli non si coprono fra loro
    if (!await p.evaluate(async () => { const g = window.__game, t = performance.now(); while (!g.M3.pronta && performance.now() - t < 150000) await new Promise((ok) => setTimeout(ok, 200)); return g.M3.pronta; })) { bad++; console.log('   la mappa 3D non è pronta'); }
    else for (const [w, h, , sic] of misure[touch ? 'tocco' : 'computer']) for (const pad of touch ? [false] : [false, true]) {
      const mg = sic || [0, 0, 0]; await p.setViewportSize({ width: w, height: h }); await p.evaluate(([l, b, t]) => { for (const [k, v] of [['--sL', l], ['--sR', l], ['--sB', b], ['--sT', t]]) document.documentElement.style.setProperty(k, v + 'px'); }, mg);
      const r = await p.evaluate(([touch, pad, mg]) => {
        const g = window.__game, M = g.MAP, E = new Map(), dice = (t) => E.set(t, (E.get(t) || 0) + 1), W = innerWidth, H = innerHeight, $ = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'), R = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, su = (a, b, k = 0.5) => a[0] < b[2] - k && b[0] < a[2] - k && a[1] < b[3] - k && b[1] < a[3] - k; let n = 0;
        const grande = g.M3.grande; g.M3.grande = () => {}; g.CMD.pad = pad; g.mapOpen(); M.misura(); g.NAV.dest = { x: M.x + 300, z: M.z, n: 'Prova' }; const giri = (k = 3) => { for (let i = 0; i < k; i++) M.passo(0.05); }; giri();
        const pannelli = (dove) => {
          n++; M.avviso('La strada arriva a 1,2 km da lì'); const N = $('#mapNota')[0]; if (N && N.scrollWidth > N.clientWidth + 1) dice(dove + ': avviso tagliato'); const B = [...$('#mapCat button').map((e, i) => ['categoria ' + i, R(e)]), ...['#mapPan', '#mapPrec', '#mapPill', '#mapSucc', '#mapCom', '#mapScala', '#mapNota'].flatMap((s) => $(s).map((e) => [s, R(e)])), ...$('#mapTasti button').map((e) => ['pulsante ' + e.dataset.a, R(e)])];
          for (const [k, a] of B) if (a[0] < mg[0] - 0.5 || a[1] < mg[2] - 0.5 || a[2] > W - mg[0] + 0.5 || a[3] > H - mg[1] + 0.5) dice(dove + ': ' + k + ' esce dallo schermo'); for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) if (su(B[a][1], B[b][1])) dice(dove + ': ' + B[a][0] + ' × ' + B[b][0]);
          if (touch) for (const e of $('#map button')) { const a = R(e); if (a[2] - a[0] < 43.5 || a[3] - a[1] < 43.5) dice(dove + ': bersaglio di ' + Math.round(a[2] - a[0]) + '×' + Math.round(a[3] - a[1]) + ' ' + (e.id || e.dataset.a || e.textContent)); }
          for (const e of $('#map *')) if ([...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11) dice(dove + ': testo piccolo ' + e.textContent);
        };
        const scheda = (dove) => { const q = M.hov, e = $('#mapScheda')[0]; if (!q || !e) { dice(dove + ': niente scheda'); return; } n++; const a = R(e); if (a[0] < mg[0] || a[1] < mg[2] || a[2] > W - mg[0] || a[3] > H - mg[1]) dice(dove + ': scheda fuori dallo schermo'); if (su(a, [q.X - 17, q.Y - 17, q.X + 17, q.Y + 17])) dice(dove + ': la scheda copre il simbolo'); if (touch) for (const s of ['#mapTasti button', '#mapPan', '#mapPrec', '#mapPill', '#mapSucc']) for (const o of $(s)) if (su(a, R(o))) dice(dove + ': scheda × ' + s); };
        pannelli('chiusa');
        const x0 = M.x, z0 = M.z;   // da lontano la mappa torna verso il centro: ogni ingrandimento riparte dallo stesso posto, se no i posti da provare calano
        for (const alto of [0, 1]) { if (alto !== +M.H.alto()) M.inclina(); giri(14); for (const s of [0.09, 0.2, 0.4, 0.62, 1.1, 2, 4]) {
          M.va = null; M.x = x0; M.z = z0; M.s = Math.max(s, M.smin); M.dV = true; giri(5); n++; { M.x = g.NAV.dest.x; M.z = g.NAV.dest.z; M.dV = true; M.sel = null; giri(4); const d = M.L.find((q) => q.dest); if (!d || !M.visti.includes(d) || d.al < 1) dice('la destinazione non si vede a ' + s); M.x = x0; M.z = z0; M.dV = true; giri(5); } const V = M.visti.filter((q) => q.p > 0 && q.X > 0 && q.X < W && q.Y > 0 && q.Y < H); let c = 0; for (let a = 0; a < V.length; a++) for (let b = 0; b < a; b++) if (Math.abs(V[a].X - V[b].X) < 21 && Math.abs(V[a].Y - V[b].Y) < 21) c++; if (c > V.length * 0.04) dice((alto ? 'alto ' : 'inclinata ') + s + ': ' + c + ' simboli su ' + V.length + ' si coprono');
          const x = M.x, z = M.z; for (const q of pad ? V.slice(0, 12) : V) { M.x = x; M.z = z; M.dV = true; giri(1); if (touch) { M.tocco(q.X, q.Y); giri(1); for (let i = 0; i < 60 && M.va; i++) giri(1); if (M.va) { dice('la mappa non smette di scivolare'); M.va = null; } if (M.hov !== q) continue; } else if (pad) { M.vai(q.x, q.z); for (let i = 0; i < 60 && M.va; i++) giri(1); giri(2); } else { M.su = false; M.sel = null; M.muovi(q.X, q.Y); giri(1); } scheda('scheda'); } M.sel = null; M.hov = null; M.x = x; M.z = z; M.s = s; M.dV = true; giri(1); } }
        // (gt75) girata: quanto si può dipende dall'ingrandimento; i simboli non si coprono, i pannelli e le schede stanno a posto; allontanandosi si raddrizza da sola
        for (const [s, max] of [[0.62, 0], [1.1, 0.53], [2, 1.6], [4, 9]]) for (const rot of [0.5, -1.6, 3.1]) {
          M.va = M.sel = M.hov = M.foc = null; M.x = x0; M.z = z0; M.s = s; M.rot = 0; M.dV = true; giri(3); M.gira(rot, W / 2, H / 2); giri(8); n++; if (Math.abs(M.rot) > max || (max > 3 && Math.abs(M.rot - rot) > 0.01)) dice('a ' + s + ' gira di ' + M.rot.toFixed(2)); if (!M.rot) continue; pannelli('girata');
          const V = M.visti.filter((q) => q.p > 0 && q.X > 0 && q.X < W && q.Y > 0 && q.Y < H); let c = 0; for (let a = 0; a < V.length; a++) for (let b = 0; b < a; b++) if (Math.abs(V[a].X - V[b].X) < 21 && Math.abs(V[a].Y - V[b].Y) < 21) c++; if (c > V.length * 0.04) dice('girata ' + rot + ' a ' + s + ': ' + c + ' simboli su ' + V.length + ' si coprono');
          for (const q of V.slice(0, 6)) { M.sel = q; M.vai(q.x, q.z); for (let i = 0; i < 80 && M.va; i++) giri(1); if (M.va) dice('girata: la mappa non smette di scivolare'); giri(2); if (M.hov === q) scheda('scheda girata'); } M.sel = null; const r0 = Math.abs(M.rot); M.cx = W / 2; M.cy = H / 2; M.zoom(0.62 / M.s); let salto = 0, prima = r0; for (let i = 0; i < 90; i++) { giri(1); salto = Math.max(salto, Math.abs(Math.abs(M.rot) - prima)); prima = Math.abs(M.rot); } if (M.rot) dice('allontanandosi resta girata'); if (salto > 0.17) dice('si raddrizza di scatto: ' + salto.toFixed(2)); }
        // (gt76) pendenze di mezzo e massima
        for (const p of [0.3, 0.7, 1.24]) for (const s of [M.smin, 0.62, 2, 4]) { M.va = M.sel = M.hov = M.foc = null; M.x = x0; M.z = z0; M.s = s; M.rot = 0; M.H.pende(p); M.dV = true; giri(8); n++; const V = M.visti.filter((q) => q.p > 0 && q.X > 0 && q.X < W && q.Y > 0 && q.Y < H); let c = 0; for (let a = 0; a < V.length; a++) for (let b = 0; b < a; b++) if (Math.abs(V[a].X - V[b].X) < 21 && Math.abs(V[a].Y - V[b].Y) < 21) c++; if (c > V.length * 0.04) dice('pendenza ' + p + ' a ' + s.toFixed(2) + ': ' + c + ' simboli su ' + V.length + ' si coprono'); for (const q of V.slice(0, 4)) { M.sel = q; M.vai(q.x, q.z); for (let i = 0; i < 80 && M.va; i++) giri(1); if (M.va) dice('inclinata: la mappa non smette di scivolare'); giri(2); if (M.hov === q) scheda('scheda inclinata'); } M.sel = null; } M.H.pende(0);
        M.x = x0; M.z = z0; { const x = M.x, z = M.z, vis = () => new Set(M.A.filter((q) => q.q && q.q.v > 0.5).map((q) => q.q)); M.s = M.smin; M.dV = true; giri(8); let era = vis(), sp = 0; for (let i = 1; i <= 40; i++) { M.s = M.smin * (6 / M.smin) ** (i / 40); M.x = x; M.z = z; M.dV = true; giri(1); const ora = vis(); for (const q of era) if (!ora.has(q)) sp++; era = ora; } n++; if (sp) dice('ingrandendo spariscono ' + sp + ' simboli'); }
        M.inclina(); giri(14); M.pin = M.punto(M.x + 40, M.z + 40); M.aggiorna(); if (touch) { M.sel = M.pin; giri(); scheda('segnaposto'); }
        for (let c = 0; c < M.C.length; c++) { M.sel = null; M.apriMenu(c); giri(2); pannelli('categoria'); { const d = M.L.find((q) => q.dest); if (!d || d.v < 1) dice('categoria ' + M.C[c].id + ': la destinazione è sparita'); } M.passoMenu('dx'); if (!M.solo()) { giri(2); pannelli('tipo'); M.passoMenu('dx'); } for (let i = 0; i < 4; i++) { giri(1); for (let k = 0; k < 90 && M.va; k++) giri(1); giri(1); if (i === 0) pannelli('elenco'); scheda('elenco'); M.passoMenu('giu'); } M.fis = { c, t: 0 }; M.chiudiMenu(); giri(2); pannelli('tipo fissato'); if (touch && M.lista().length > 1) { M.ultQ = null; for (const d of [1, 1, -1]) { M.sfoglia(d); for (let k = 0; k < 90 && (k < 2 || M.va); k++) giri(1); pannelli('frecce'); scheda('frecce'); if (M.sel !== M.lista()[d < 0 ? 0 : M.lista().indexOf(M.sel)] || M.hov !== M.sel) dice('le frecce non scelgono il posto'); } } M.fis = null; }
        if (!touch && !pad) { const c = R($('#mapCom')[0]); M.sel = M.foc = null; for (const [x, y, t] of [[c[0] - 80, c[3] - 40, 'KeyD'], [c[2] - 60, c[1] - 80, 'KeyS']]) { M.muovi(x, y); const da = [M.x, M.z]; M.K[t] = true; giri(40); M.K = {}; n++; if (M.cx > c[0] - 20 && M.cy > c[1] - 20) dice('coi tasti il cursore finisce sotto i comandi'); if (Math.hypot(M.x - da[0], M.z - da[1]) * M.s < 60) dice('coi tasti, contro i comandi, la mappa non scorre'); } }
        g.navClear(); g.M3.grande = grande; g.MAP.H.chiudi(); g.CMD.pad = false; g.ST.paused = true; return { n, err: [...E].map(([t, k]) => t + ` (${k} volte)`) };
      }, [touch, pad, mg]); tot += r.n; console.log(`mappa ${touch ? 'tocco' : pad ? 'controller' : 'computer'} ${w}x${h}: ${r.n} casi, ${r.err.length ? r.err.length + ' problemi' : 'a posto'}`); for (const e of r.err) { bad++; console.log('   ' + e); }
    }
    // (gt67) i preparativi a tappe (js/lavori.js) girano anche in pausa: devono finire tutti senza errori
    { const [n, G] = await p.evaluate(async () => { const L = window.__game.LAV, t = performance.now(); while (L.inCoda() && performance.now() - t < 60000) await new Promise((ok) => setTimeout(ok, 200)); return [L.inCoda(), L.GUASTI]; }); if (n) console.log(`   (${n} preparativi non ancora finiti)`); for (const g of G) { bad++; console.log('   preparativo in errore: ' + g); } }
    await b.close();
  }
  console.log(`${tot} combinazioni in tutto, ${bad} problemi`); process.exit(bad ? 1 : 0);
})();
