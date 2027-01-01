// I bersagli della prova vera (tools/prova_vera.mjs): che cosa fanno le auto, gli urti e le moto di verità. Una sola tabella, e da qui la regola: il numero viene
// da una fonte, mai da quello che fa il nostro codice. Se un bersaglio non si raggiunge si corregge la fisica, o si trova una fonte migliore: non si allarga la forchetta.
// Tipi, dal più forte al più debole:
//   misurato    preso con gli strumenti su un mezzo vero (o su più mezzi della stessa taglia: la forchetta copre quelli trovati)
//   norma       quello che una legge chiede a ogni mezzo in vendita
//   letteratura numero o modello pubblicato da altri
//   calcolato   esce da una formula o dal modello di riferimento della moto (ricerca/fisica/moto_teoria.md), quindi vale quanto i dati che ci entrano
//   stima       scelta ragionata senza una misura sotto
//   utente      non è fisica: è quello che ha chiesto chi guida
// controllo: true = tarato sul risultato di qualcuno dei nostri prototipi, o portato più in là di dove la fonte ha misurato. Serve ad accorgersi che qualcosa si è spostato, non prova che sia giusto: non conta fra i falliti.
// letto: 'documento' = aperto e riletto; 'estratto' = visto solo nel riassunto di una ricerca (la pagina da qui è bloccata)
export const FONTI = {
  ams: { t: 'auto motor und sport, pagine «technische Daten»: Golf 1.5 TSI, M240i, Jimny 2018, Multivan T6, Huracán STO, 911 992', letto: 'estratto', u: 'https://www.auto-motor-und-sport.de/test/suzuki-jimny-allgrip-gelaendewagen/technische-daten/' },
  adac: { t: 'ADAC Autokatalog e Autotest: Golf 1.5 TSI 8,6 s; Panda 1.2 44 m; 220d 34,6 m; 230i 5,9 s; Jimny 44 m; T6 102 CV 17,9 s', letto: 'estratto', u: 'https://www.adac.de/rund-ums-fahrzeug/autokatalog/' },
  tcs: { t: 'TCS, Fiat Panda 1.2 Lounge: 14,2 s e 38,6 m (media di 10 frenate)', letto: 'estratto', u: 'https://www.tcs.ch/mam/Digital-Media/PDF/Auto-Test/TCS-Fahrzeugtest-Fiat-Panda-1-2-Lounge.pdf' },
  p992: { t: '911 992: 3,40 s (Autotrader NZ); 29,8 m (Auto Bild Sportscars); 33,5 m la 4S (WhichCar). 991.2 Carrera S: 1,04 g in cerchio (Car and Driver)', letto: 'estratto', u: 'https://www.yahoo.com/news/2017-porsche-911-carrera-pdk-214500016.html' },
  huracan: { t: 'Huracán LP610-4: 3,4 s e 34,6 m (ÖAMTC), 1,02 g (fastestlaps); Tecnica 3,2 s e 32,0 m (Auto Bild); STO 31,5 m e 71,6 km/h fra i coni (ams); Performante 1,11 g', letto: 'estratto', u: 'https://www.oeamtc.at/autotouring/auto/ein-tag-im-gruenen-10610769' },
  wheels: { t: 'Wheels Australia 2021: Ford Focus Active 0,87 g in cerchio, Mazda 3 appena meno', letto: 'estratto', u: 'https://www.pressreader.com/australia/wheels-australia/20210913/282497186768522' },
  cad: { t: 'Car and Driver: Jeep Wrangler Unlimited Rubicon 0,61 g, Mercedes Sprinter 0,60 g', letto: 'estratto', u: 'https://www.caranddriver.com' },
  dot41761: { t: 'NHTSA DOT HS 809 357 (2001): Bronco II, Cherokee, 4Runner. Tab. 4.2 (indici di stabilità), 7.1-7.3 (volantata), cap. 11 (amo)', letto: 'documento', u: 'https://rosap.ntl.bts.gov/view/dot/41761' },
  dot16484: { t: 'NHTSA DOT HS 809 704 (2004): furgoni E-350 e Savana, tab. 5.1 (sottosterzo) e 5.2 (0,72-0,80 g)', letto: 'documento', u: 'https://rosap.ntl.bts.gov/view/dot/16484' },
  jpl: { t: 'JPL D-13461 (1996), tab. 1 e fig. 3-7: cinque auto col modello VDANL controllato su strada', letto: 'documento', u: 'https://rosap.ntl.bts.gov/view/dot/2606' },
  e90: { t: 'BMW E90 330i, SAE 2007-01-0817 (nei commenti del modello di Project Chrono): 2,0 gradi a 0,6 g', letto: 'documento', u: 'https://github.com/projectchrono/chrono' },
  chrono: { t: 'Project Chrono, quattro veicoli di riferimento simulati (ricerca/fisica/chrono.md)', letto: 'documento', u: 'https://github.com/projectchrono/chrono' },
  ncap: { t: 'NHTSA, banca delle prove NCAP 2001-2020 (1270 veicoli): altezza del baricentro e carreggiata misurate', letto: 'documento', u: 'https://kktse.github.io' },
  km77: { t: 'km77, ISO 3888-2: Jimny passa a 68 km/h, fallisce a 76; utilitarie 66-79; berline 72-77', letto: 'estratto', u: 'https://www.drivencarguide.co.nz/news/watch-turns-out-the-2019-suzuki-jimny-doesnt-like-the-moose-test/' },
  fmvss126: { t: 'FMVSS 126 (49 CFR 571.126), seno con sosta: imbardata al 35% dopo 1,00 s e al 20% dopo 1,75 s, almeno 1,83 m di lato a 1,07 s', letto: 'estratto', u: 'https://www.ecfr.gov/current/title-49/section-571.126' },
  r13h: { t: 'UNECE R13-H: il freno di stazionamento tiene l’auto sul 20%', letto: 'estratto', u: 'https://unece.org/transport/vehicle-regulations' },
  striscia: { t: 'Ruota bloccata sull’asciutto: 0,76 ± 0,03 g (studio sulla frenata, estratto); 0,59-0,83 (MDPI Sensors 18(3) 896, tab. 2 e 4, documento)', letto: 'documento', u: 'https://www.mdpi.com/1424-8220/18/3/896' },
  muro: { t: 'NHTSA, 711 prove contro un muro rigido: accelerometri di scocca a 100 Hz, 10°-90° percentile (ricerca/fisica/urti.md, 2.1)', letto: 'documento', u: 'https://nrd.api.nhtsa.dot.gov' },
  fianco: { t: 'NHTSA, 53 prove di un’auto nel fianco di una ferma a circa 50 km/h, e i giroscopi di 3492, 3507, 3508 (urti.md, 2.3)', letto: 'documento', u: 'https://nrd.api.nhtsa.dot.gov' },
  palo: { t: 'NHTSA, 847 prove di fianco contro un palo a 32 km/h; segnali di 10 (urti.md, 2.4)', letto: 'documento', u: 'https://nrd.api.nhtsa.dot.gov' },
  exped: { t: 'NHTSA 6954-6963: Ford Expedition di traverso contro un cordolo a 33 km/h, da mezzo giro a tre quarti, 226-235 gradi/s', letto: 'documento', u: 'https://nrd.api.nhtsa.dot.gov' },
  csv: { t: 'Velocità critica d’inciampo di un corpo rigido: v² = 2 g Io (R − h)/(m h²). ITRS: 24,3 km/h per un’auto da 1,52 m di carreggiata', letto: 'documento', u: 'https://rosap.ntl.bts.gov/view/dot/30033' },
  attrmuro: { t: 'Attrito auto-barriera di cemento 0,15-0,30', letto: 'documento', u: 'https://rosap.ntl.bts.gov/view/dot/74499' },
  r809692: { t: 'NHTSA DOT HS 809 692: un urto con un altro veicolo dà inizio all’1% dei ribaltamenti', letto: 'documento', u: 'https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/809692' },
  newton: { t: 'Conservazione della quantità di moto e dell’energia', letto: 'documento', u: '' },
  insella: { t: 'inSella, rilevamenti: MT-07 2014-25, R1 2009 e 2015, Ténéré 700, SH 300i 2011 e 2016; MOTORRAD per la MT-07 (3,8 s, 207 km/h) e la R1 (299 km/h)', letto: 'estratto', u: 'https://www.insella.it/prova/yamaha-mt-07-2021/rilevamenti' },
  schede: { t: 'Schede dei costruttori e Wikipedia: interasse e massa di MT-07, R1, Ténéré 700, Zip 50, SH 300i, più 78 kg di chi guida (72 sullo Zip)', letto: 'documento', u: 'https://en.wikipedia.org/wiki/Yamaha_MT-07' },
  moto: { t: 'Modello di riferimento a 13 gradi di libertà coi dati di Sharp, Evangelou, Limebeer 2004 (ricerca/fisica/moto_teoria.md, par. 4 e 5)', letto: 'documento', u: 'https://doi.org/10.1023/B:MUBO.0000049195.60868.a2' },
  asse: { t: 'Dove ruota una moto vista di fronte: teoria z = h + I/(m h) e modello di riferimento (ricerca/fisica/audit_moto.md, 1.2 e 1.4)', letto: 'documento', u: '' },
  ifz: { t: 'ifz 2018, 213 motociclisti su strada: pieghe scelte 24-30 gradi', letto: 'estratto', u: '' },
  chiesto: { t: 'Quello che ha chiesto chi guida, parola per parola nelle sue prove', letto: 'documento', u: '' },
  noi: { t: 'Scelta nostra, motivata in ricerca/fisica', letto: 'documento', u: '' },
};
const AUTO = ['ponente', 'pulce', 'falesia', 'lampo', 'squalo', 'camoscio', 'mulo'], MOTO = ['falco', 'saetta', 'stambecco', 'gabbiano', 'zanzara'];
export const BERSAGLI = [];
// g gruppo · p prova · m misura · V: { mezzo: [da, a] } oppure [da, a] per tutti quelli in K · un unità · tipo · f fonti · x: { controllo, nota, guida }
function B(g, p, m, V, un, tipo, f, x = {}) { const K = x.k || (g === 'auto' ? AUTO : g === 'moto' ? MOTO : ['tutti']); if (Array.isArray(V)) V = Object.fromEntries(K.map((k) => [k, V])); for (const k in V) { const [da, a, t, ff] = V[k]; BERSAGLI.push({ g, p, m, k, da, a, un, tipo: t || tipo, f: (ff || f).split(' '), controllo: !!x.controllo, nota: x.nota || '', guida: x.guida || 'reale' }); } }
const S = 'stima', noi = 'noi', inf = Infinity;

// ---------------------------------------------------------------- auto
B('auto', 'dritto', '0-100', { ponente: [7.8, 9.4], pulce: [12.3, 15], falesia: [5.3, 6.3], lampo: [3.2, 4], squalo: [2.9, 3.6], camoscio: [11.5, 14.5], mulo: [11.5, 18, 'letteratura'] }, 's', 'misurato', 'adac tcs ams p992 huracan', { nota: 'mulo: fra i 150 e i 102 cavalli del T6' });
B('auto', 'dritto', '100-0', { ponente: [34.5, 38.5], pulce: [38, 44.5], falesia: [32, 35.7], lampo: [29.5, 34], squalo: [29.5, 34.6], camoscio: [42.2, 46.2], mulo: [35.5, 46] }, 'm', 'misurato', 'ams adac tcs p992 huracan', { nota: 'mulo: dal Multivan vuoto al furgone carico' });
B('auto', 'dritto', 'muso giù in frenata', { ponente: [1, 3], pulce: [1, 3.6], falesia: [0.8, 2.6], lampo: [0.6, 2.4], squalo: [0.5, 2.2], camoscio: [1.5, 4.5], mulo: [1, 4] }, '°', 'letteratura', 'chrono', { nota: 'i quattro di Chrono: 0,65-4,7 gradi per g' });
B('auto', 'cerchio', 'presa in cerchio', { ponente: [0.81, 0.93], pulce: [0.74, 0.86, S, noi], falesia: [0.89, 1.02, S, noi], lampo: [0.97, 1.11], squalo: [1, 1.16], camoscio: [0.61, 0.82, 'misurato', 'cad dot41761'], mulo: [0.6, 0.82, 'misurato', 'dot16484 cad'] }, 'g', 'misurato', 'wheels p992 huracan', { nota: 'raggio 45,7 m, come il cerchio delle riviste' });
B('auto', 'cerchio', 'sottosterzo', { ponente: [1.5, 3.5], pulce: [1.5, 3.5], falesia: [0.8, 3, S, noi], lampo: [0.4, 2.5, S, noi], squalo: [0.4, 2.5, S, noi], camoscio: [1.3, 4, 'letteratura', 'chrono jpl'], mulo: [2, 4, 'misurato', 'dot16484'] }, '°/g', 'letteratura', 'jpl', { nota: 'angolo del volante diviso il rapporto, fra 0,1 e 0,4 g' });
B('auto', 'cerchio', 'rollio', { ponente: [3.2, 5.5], pulce: [4.5, 8, S, noi], falesia: [2.6, 4.2], lampo: [1.7, 3.2, S, noi], squalo: [1.3, 2.7, S, noi], camoscio: [6, 9, 'misurato', 'dot41761'], mulo: [4.5, 7.5, S, noi] }, '°/g', 'misurato', 'e90 jpl');
B('auto', 'cerchio', 'ruote per aria', [0, 0.02], 's', 'misurato', 'dot41761', { nota: 'a raggio costante le gomme cedono prima' });
B('auto', 'gradino', 'forza di lato al 90%', [0.15, 0.55], 's', 'letteratura', 'jpl chrono', { nota: 'JPL 0,38-0,51 a 80 km/h; il limite basso è una stima, le auto di oggi sono più pronte' });
B('auto', 'gradino', 'imbardata al 90%', { ponente: [0.12, 0.2], pulce: [0.11, 0.19], falesia: [0.1, 0.16], lampo: [0.08, 0.14], squalo: [0.08, 0.14], camoscio: [0.12, 0.22], mulo: [0.15, 0.25] }, 's', S, noi, { controllo: true });
B('auto', 'gradino', 'imbardata oltre il valore finale', { ponente: [1, 1.18], pulce: [1, 1.2], falesia: [1, 1.18], lampo: [1, 1.18], squalo: [1, 1.18], camoscio: [1, 1.28], mulo: [1, 1.2] }, 'volte', S, noi, { controllo: true });
B('auto', 'coni', 'slalom 18 m', { ponente: [62, 68], pulce: [58, 66, S, noi], falesia: [64, 71], lampo: [68, 75], squalo: [69, 76], camoscio: [51, 58], mulo: [52, 59] }, 'km/h', 'misurato', 'ams huracan', { nota: 'il nostro pilota cerca le traiettorie per tentativi: sbaglia di circa 2 km/h' });
B('auto', 'coni', 'scarto di corsia ISO 3888-2', { ponente: [66, 82], pulce: [62, 80], camoscio: [62, 76] }, 'km/h', 'misurato', 'km77', { nota: 'velocità d’entrata, gas tolto; corsie dalla norma come la riportano altri' });
B('auto', 'manovre', 'volantata a 60-80-96: ruote per aria', [0, 0.05], 's', 'misurato', 'dot41761', { nota: 'Bronco II e Cherokee, senza stabilità: mai' });
B('auto', 'manovre', 'amo: prima velocità con due ruote su', { ponente: [80, inf], pulce: [72, inf], falesia: [80, inf], lampo: [80, inf], squalo: [80, inf], camoscio: [56, inf, 'misurato', 'dot41761'], mulo: [64, inf] }, 'km/h', 'letteratura', 'dot41761', { nota: 'senza aiuti. Col rapporto 1,0-1,08 le tre vere alzarono le ruote da 58, 68 e 81 km/h' });
B('auto', 'manovre', 'levetta tutta di qua e di là: inclinazione', [0, 15], '°', 'utente', 'chiesto', { nota: '«si ribalta un po’ troppo facilmente». Aiuti di serie, 50-80-110 km/h' });
B('auto', 'manovre', 'levetta tutta di qua e di là: inclinazione', [0, 15], '°', 'utente', 'chiesto', { guida: 'generosa' });
B('auto', 'manovre', 'scivolata di lato 20-90 km/h: inclinazione', { ponente: [0, 10], pulce: [0, 12], falesia: [0, 10], lampo: [0, 10], squalo: [0, 10], camoscio: [0, 15], mulo: [0, 13] }, '°', 'misurato', 'fianco striscia', { nota: 'le auto colpite di fianco si inclinano di 5-10 gradi e strisciano' });
B('auto', 'manovre', 'scivolata di lato: frena a', { ponente: [0.62, 0.86], pulce: [0.6, 0.84], falesia: [0.66, 0.95], lampo: [0.7, 1.05, S, noi], squalo: [0.75, 1.1, S, noi], camoscio: [0.55, 0.84], mulo: [0.55, 0.84] }, 'g', 'misurato', 'striscia fianco');
B('auto', 'ribalta', 'mezza carreggiata / altezza', { ponente: [1.34, 1.48], pulce: [1.2, 1.35], falesia: [1.44, 1.6], lampo: [1.55, 1.77, S, noi], squalo: [1.73, 2, S, noi], camoscio: [1.03, 1.18], mulo: [1.04, 1.17] }, '', 'misurato', 'ncap', { nota: 'Golf 1,40, Mazda 3 1,43, 500 1,28, 328i 1,49, Mustang 1,58, Samurai 1,09, Wrangler 1,13-1,16, Transit 1,10' });
B('auto', 'ribalta', 'tavola inclinata / quel rapporto', { camoscio: [0.85, 0.96], mulo: [0.85, 0.96, S] }, '', 'misurato', 'dot41761', { nota: 'Bronco II 0,875, 4Runner 0,92, Cherokee 0,935; il mulo ha lo stesso rapporto ma non è un fuoristrada' });
B('auto', 'ribalta', 'tavola inclinata / quel rapporto', { ponente: [0.85, 0.96], pulce: [0.85, 0.96], falesia: [0.85, 0.96], lampo: [0.85, 0.96], squalo: [0.85, 0.96] }, '', S, 'dot41761', { controllo: true, nota: 'la fonte ha misurato solo mezzi alti: per le auto basse è un’estensione nostra, e la tavola si piega molto di più' });
B('auto', 'recupero', 'seno con sosta: imbardata dopo 1,00 s', [0, 35], '%', 'norma', 'fmvss126');
B('auto', 'recupero', 'seno con sosta: imbardata dopo 1,75 s', [0, 20], '%', 'norma', 'fmvss126');
B('auto', 'recupero', 'seno con sosta: spostamento a 1,07 s', [1.83, inf], 'm', 'norma', 'fmvss126');
B('auto', 'recupero', 'colpo di coda a 80 km/h: torna dritta in', [0, 3], 's', S, noi, { nota: 'spinta che la fa girare a 1,2 rad/s (70 gradi al secondo); chi guida reagisce dopo 0,25 s' });
B('auto', 'recupero', 'colpetto di coda senza aiuti: torna dritta in', [0, 4.5], 's', S, noi, { nota: '0,7 rad/s, niente stabilità e niente controsterzo automatico. A 1,2 i due mezzi alti si girano, e può succedere anche a quelli veri' });
B('auto', 'pendenza', 'ferma col freno a mano sul 20%: scivola', [0, 0.05], 'm', 'norma', 'r13h', { nota: 'in 10 secondi' });
B('auto', 'pendenza', 'in sosta sul 20%, toccata: scivola', [0, 0.15], 'm', 'norma', 'r13h', { nota: 'un’auto in sosta svegliata da un tocco leggero' });
B('auto', 'pendenza', 'frenata in discesa al 10% / conto', [0.93, 1.07], '', 'calcolato', 'newton', { nota: 'da 80 km/h: la decelerazione in piano meno 0,1 g' });
B('auto', 'freno a mano', 'dritto a 50 km/h / conto', [0.8, 1.2], '', 'calcolato', 'striscia', { nota: 'ruote dietro bloccate: μ q / (1 + μ h / passo), con μ 0,75 della presa massima' });
B('auto', 'freno a mano', 'e sterzo a 50 km/h: gira di', [50, inf], '°', S, noi, { nota: 'deve girarsi, è a questo che serve' });
B('auto', 'freno a mano', 'e sterzo a 50 km/h: inclinazione', [0, 15], '°', 'misurato', 'fianco');

// ---------------------------------------------------------------- urti
const dritti = ['ponente', 'pulce', 'falesia', 'mulo'];
B('urti', 'muro', 'dritto a 56 km/h: picco', [34, 54], 'g', 'misurato', 'muro', { k: dritti });
B('urti', 'muro', 'dritto a 56 km/h: si ferma in', [63, 82], 'ms', 'misurato', 'muro', { k: dritti });
B('urti', 'muro', 'dritto a 56 km/h: entra di', [0.58, 0.77], 'm', 'misurato', 'muro', { k: dritti });
B('urti', 'muro', 'dritto a 56 km/h: rimbalza', [0.07, 0.2], 'volte', 'misurato', 'muro', { k: dritti, nota: 'velocità all’indietro divisa quella d’arrivo; 1° percentile circa 0,07' });
B('urti', 'muro', 'dritto a 32 km/h: entra di', [0.33, 0.52], 'm', 'misurato', 'muro', { k: dritti, nota: 'solo 2 prove (0,43 m)' });
B('urti', 'muro', 'dritto a 56 km/h: inclinazione e muso', [0, 12], '°', S, noi, { k: dritti });
B('urti', 'muro', 'a 45° a 56 km/h: inclinazione', [0, 10], '°', S, noi, { k: dritti });
B('urti', 'muro', 'a 20° a 56 km/h: tiene lungo il muro', [85, 97], '%', 'calcolato', 'attrmuro', { k: dritti, nota: '1 − μ (1 + e) tan 20°, μ 0,15-0,30' });
B('urti', 'muro', 'a 20° a 56 km/h: inclinazione', [0, 10], '°', S, noi, { k: dritti });
B('urti', 'muro', 'sfiorato a 3° a 70 km/h: muso girato', [0, 6], '°', 'utente', 'chiesto', { k: dritti, nota: 'rispetto al muro, 1,5 s dopo, levetta ferma: «non fa sterzare né piantare l’auto»' });
B('urti', 'muro', 'sfiorato a 3° a 70 km/h: velocità tenuta', [90, 100], '%', 'utente', 'chiesto', { k: dritti, nota: 'motore e aria da soli ne portano via circa il 4%' });
const uguali = { nota: 'la stessa auto nel centro del fianco di una ferma' };
B('urti', 'fianco', 'ponente in ponente a 50: velocità presa', [23.8, 32.2], 'km/h', 'misurato', 'fianco', uguali);
B('urti', 'fianco', 'ponente in ponente a 50: inclinazione', [2, 12], '°', 'misurato', 'fianco', { nota: 'giroscopi 7,0, 7,6 e 10,0 gradi' });
B('urti', 'fianco', 'ponente in ponente a 50: gira di', [0, 23], '°', 'misurato', 'fianco');
B('urti', 'fianco', 'ponente in ponente a 50: strada', [3, 8], 'm', 'calcolato', 'fianco', { nota: 'v²/(2 · 0,8 g) più la spinta; chi urta non frena' });
B('urti', 'fianco', 'a 30 km/h: inclinazione peggiore', [0, 20], '°', 'misurato', 'fianco', { nota: 'ponente nel fianco di tutte e sette' });
B('urti', 'fianco', 'a 50 km/h: ribaltate su 7', [0, 0], '', 'misurato', 'fianco r809692');
B('urti', 'conti', 'quantità di moto persa o creata', [0, 1], '%', 'calcolato', 'newton', { nota: 'fianco, coda, frontale, di spigolo e fuori centro, su ghiaccio senza attrito' });
B('urti', 'conti', 'energia creata', [0, 1], '%', 'calcolato', 'newton');
B('urti', 'conti', 'ordine in lista: differenza dopo 1,5 s', [0, 0.05], 'm', 'calcolato', 'newton', { nota: 'chi è nato prima non deve contare' });
B('urti', 'coda', 'ponente in ponente a 50: velocità presa', [25, 31], 'km/h', 'calcolato', 'newton', { nota: 'V (1 + e)/2, e fra 0 e 0,24' });
B('urti', 'coda', 'ponente in mulo a 50: velocità presa', [20.5, 26], 'km/h', 'calcolato', 'newton');
B('urti', 'coda', 'inclinazione e muso', [0, 12], '°', S, noi);
B('urti', 'angolo', 'frontale a metà, 50 contro 50: inclinazione', [0, 15], '°', S, noi);
B('urti', 'angolo', 'nell’angolo dietro di una ferma a 50: la fa girare di', [15, inf], '°', 'calcolato', 'newton', { nota: 'la spinta passa a 0,8-0,9 m dal baricentro' });
B('urti', 'angolo', 'nell’angolo dietro di una ferma a 50: inclinazione', [0, 15], '°', 'misurato', 'fianco');
B('urti', 'palo', 'di fianco a 32 km/h: picco', { ponente: [12, 18], camoscio: [12, 18] }, 'g', 'misurato', 'palo');
B('urti', 'palo', 'di fianco a 32 km/h: inclinazione', { ponente: [1, 13], camoscio: [1, 13], pulce: [1, 13], mulo: [1, 13] }, '°', 'misurato', 'palo');
B('urti', 'palo', 'di fianco a 32 km/h: entra di', { ponente: [0.24, 0.5], camoscio: [0.24, 0.5] }, 'm', 'misurato', 'palo', { nota: 'la misura è il residuo massimo 0,24-0,47; durante l’urto un poco di più' });
B('urti', 'palo', 'di muso a 50 km/h: rimbalza', { ponente: [0, 0.2], pulce: [0, 0.2] }, 'volte', 'misurato', 'muro');
B('urti', 'cordolo', 'di traverso, 15 cm: velocità che ribalta / critica', { ponente: [1, 1.7], pulce: [1, 1.7], camoscio: [1, 1.7], mulo: [1, 1.7] }, 'volte', 'calcolato', 'csv exped', { nota: 'sotto 1 è impossibile per un corpo rigido; il limite alto è una stima (gomme e molle assorbono)' });
B('urti', 'cordolo', 'di traverso: esiti che tornano indietro', [0, 0], '', S, noi, { k: ['ponente', 'pulce', 'camoscio', 'mulo'], nota: 'più veloce non può voler dire resta in piedi, da 4 a 11 m/s' });
B('urti', 'cordolo', 'di traverso a 33 km/h: velocità di rollio', { mulo: [180, 300] }, '°/s', 'misurato', 'exped', { nota: '226-235 ± un quarto: il nostro furgone è più leggero' });
B('urti', 'cordolo', 'di traverso a 33 km/h: quarti di giro', { mulo: [1, 4] }, '', 'misurato', 'exped');
B('urti', 'cordolo', 'di muso, 13 cm a 30 e 50 km/h: inclinazione e muso', [0, 15], '°', 'letteratura', 'chrono', { k: ['ponente', 'pulce', 'camoscio', 'mulo'] });
B('urti', 'cordolo', 'di muso, 15 cm a 30 km/h: carico sulla ruota', { ponente: [9, 36], mulo: [9, 40] }, 'kN', 'letteratura', 'chrono', { nota: 'Chrono 9-24 kN secondo il veicolo; una volta e mezza di margine' });
B('urti', 'cordolo', 'sfiorato a 4° a 50 km/h: muso girato', [0, 8], '°', 'utente', 'chiesto', { k: ['ponente', 'pulce', 'camoscio', 'mulo'], nota: '«sfiorare un cordolo non fa perdere il controllo»: 1,5 s dopo, levetta ferma' });
B('urti', 'cordolo', 'sfiorato a 4° a 50 km/h: velocità tenuta', [88, 100], '%', 'utente', 'chiesto', { k: ['ponente', 'pulce', 'camoscio', 'mulo'] });
B('urti', 'cordolo', 'sfiorato a 4° a 50 km/h: inclinazione', [0, 12], '°', 'utente', 'chiesto', { k: ['ponente', 'pulce', 'camoscio', 'mulo'] });
B('urti', 'catalogo', 'in sosta, colpite a 50 km/h: ribaltate', [0, 1], '%', 'misurato', 'r809692 fianco', { nota: 'tutto il catalogo, di fianco, in coda e di spigolo' });
B('urti', 'catalogo', 'in sosta, colpite a 30 km/h: ribaltate', [0, 0], '%', 'misurato', 'r809692 fianco');
B('urti', 'catalogo', 'chi urta si ribalta', [0, 0], '', 'misurato', 'r809692');
B('urti', 'catalogo', 'velocità presa / conto, di fianco', [0.75, 1.15], 'volte', 'calcolato', 'newton', { nota: 'la mediana: m1 V (1 + e)/(m1 + m2), meno l’attrito' });
B('urti', 'catalogo', 'colpita che non si muove', [0, 0], '', 'calcolato', 'newton');
B('urti', 'catalogo', 'attraversata senza toccarla', [0, 0], '', 'calcolato', 'newton', { nota: 'gli ingombri sono quelli di js/world.js: due cerchi da 0,95 m. Nei mezzi lunghi in mezzo resta un varco' });
B('urti', 'moto-auto', 'falco nel fianco di ponente a 50: velocità presa dall’auto', [6, 10.5], 'km/h', 'calcolato', 'newton', { nota: 'm V (1 + e)/(m + M) su ghiaccio, moto e chi guida insieme' });
B('urti', 'moto-auto', 'falco nel fianco di ponente a 50: rimbalza', [0, 0.15], 'volte', 'utente', 'chiesto', { nota: '«niente rimbalzo indietro»' });
B('urti', 'moto-auto', 'falco nel fianco di ponente a 50: l’auto si inclina', [0, 10], '°', S, noi);
B('urti', 'moto-auto', 'ponente in una moto ferma a 50: velocità presa dalla moto', [38, 56], 'km/h', 'calcolato', 'newton', { nota: 'V 1,14 m1/(m1 + m2); meno se scivola di lato' });
B('urti', 'moto-auto', 'quantità di moto persa o creata', [0, 1], '%', 'calcolato', 'newton');

// ---------------------------------------------------------------- moto
B('moto', 'scheda', 'massa con chi guida', { falco: [254, 275], saetta: [270, 288], stambecco: [272, 292], zanzara: [160, 178], gabbiano: [240, 262] }, 'kg', 'letteratura', 'schede');
B('moto', 'scheda', 'interasse', { falco: [1.38, 1.42], saetta: [1.39, 1.44], stambecco: [1.56, 1.61], zanzara: [1.19, 1.24], gabbiano: [1.42, 1.46] }, 'm', 'letteratura', 'schede');
B('moto', 'dritto', '0-100', { falco: [3.6, 4.6], saetta: [3, 3.9], stambecco: [4, 5.2], gabbiano: [9, 12] }, 's', 'misurato', 'insella', { nota: 'stambecco come Ténéré 700 (54 kW): se resta a 40 kW il conto dà 5,8-7' });
B('moto', 'dritto', '0-30 km/h', { zanzara: [4, 7] }, 's', 'stima', 'schede', { nota: 'a gas pieno. A potenza massima dal primo metro (2,8 kW) ci vorrebbero 2,4 s; fra la frizione e i giri da prendere, fra 4 e 7' });
B('moto', 'dritto', 'velocità massima', { falco: [188, 210], saetta: [275, 302], stambecco: [140, 190], gabbiano: [128, 145], zanzara: [45, 68, 'norma', 'schede'] }, 'km/h', 'misurato', 'insella');
B('moto', 'dritto', '100-0', { falco: [37.5, 42.5], saetta: [37, 43], stambecco: [39, 44.5], gabbiano: [39, 44] }, 'm', 'misurato', 'insella');
B('moto', 'dritto', 'frena a 0,6 g: la forca affonda', { falco: [50, 83], saetta: [44, 74], stambecco: [88, 148], gabbiano: [47, 79] }, 'mm', 'calcolato', 'moto', { nota: 'rispetto a quando va dritta' });
B('moto', 'curva', 'a 30° e 75 km/h: forza di lato', { falco: [0.46, 0.55], saetta: [0.46, 0.55], stambecco: [0.46, 0.55], gabbiano: [0.46, 0.55] }, 'g', 'calcolato', 'moto', { nota: 'tan 30° = 0,58, meno quello che mangia la gomma tonda' });
B('moto', 'curva', 'a 30° e 75 km/h: coppia delle mani', { falco: [-15, -4], saetta: [-19, -7], stambecco: [-14, -2], gabbiano: [-14, -1] }, 'Nm', 'calcolato', 'moto', { nota: 'negativa: si spinge verso fuori' });
B('moto', 'curva', 'a 45° e 80 km/h: forza di lato', { falco: [0.79, 0.93], saetta: [0.79, 0.93] }, 'g', 'calcolato', 'moto');
B('moto', 'curva', 'a 45° e 54 km/h: la forca affonda', { falco: [8, 26] }, 'mm', 'calcolato', 'moto');
B('moto', 'curva', 'piega più grande che si raggiunge', { falco: [40, 54], saetta: [45, 58], stambecco: [36, 52], gabbiano: [34, 48], zanzara: [30, 46] }, '°', 'letteratura', 'moto ifz', { nota: 'levetta a fondo a 72 km/h (zanzara 40): deve passare i 30 di tutti i giorni e fermarsi alla presa' });
const ent = { k: MOTO, nota: 'levetta a tre quarti a 72 km/h (zanzara 40)' };
B('moto', 'entrata', 'dal 10 al 90% della piega', { falco: [0.3, 1.1], saetta: [0.3, 1.1], stambecco: [0.3, 1.05], gabbiano: [0.3, 1.05], zanzara: [0.25, 0.85] }, 's', 'calcolato', 'moto', { ...ent, nota: ent.nota + ': fra chi guida svelto e chi guida normale' });
B('moto', 'entrata', 'velocità di rollio massima', [35, 125], '°/s', 'calcolato', 'moto', { nota: 'normale 40-44, svelto 83-101' });
B('moto', 'entrata', 'sterzo dalla parte sbagliata', { falco: [0.4, 5], saetta: [0.4, 4], stambecco: [0.4, 5], gabbiano: [0.4, 5], zanzara: [0.8, 7.5] }, '°', 'calcolato', 'moto');
B('moto', 'entrata', 'e a che istante', [0.03, 0.25], 's', 'calcolato', 'moto');
B('moto', 'entrata', 'la ruota davanti scappa fuori di', { falco: [5, 47], saetta: [5, 47], stambecco: [5, 47], gabbiano: [5, 47], zanzara: [5, 47] }, 'cm', 'calcolato', 'moto', { nota: '0,13-0,37 m ± 0,1' });
B('moto', 'entrata', 'imbardata in ritardo sulla piega', [-0.15, 0.15], 's', 'calcolato', 'moto', { nota: 'a metà corsa' });
B('moto', 'entrata', 'passa la piega giusta di', [0, 4], '°', 'calcolato', 'moto');
B('moto', 'entrata', 'punto attorno a cui ruota, a 8°', [0.5, 1], 'm', 'calcolato', 'asse', { nota: 'vero circa 0,74: sopra il baricentro. Un paletto sta a zero' });
B('moto', 'entrata', 'forza di lato a 3° di piega', [-0.35, 0.15], 'g', 'calcolato', 'asse', { nota: 'una moto a 3 gradi ne regge 0,05: se ne ha 0,4 è un’auto che si inclina' });
B('moto', 'entrata', 'qualcosa si muove dopo', [0, 0.05], 's', 'utente', 'chiesto', { nota: '«deve rispondere appena si muove la levetta»: sterzo 0,2 gradi, o busto 0,5, o piega 0,3' });
B('moto', 'entrata', '2° di piega dopo', [0, 0.25], 's', 'utente', 'chiesto');
B('moto', 'veloce', 'rollio massimo a 162 / a 72 km/h', { saetta: [0.3, 0.8] }, 'volte', 'calcolato', 'moto', { nota: '57/101: il giroscopio della ruota la rende più lenta. Deve calare' });
B('moto', 'rovesciata', 'da +27 a −27°', { falco: [0.4, 1.15], saetta: [0.4, 1.15], stambecco: [0.4, 1.3], gabbiano: [0.4, 1.2], zanzara: [0.5, 1.3] }, 's', 'calcolato', 'moto', { nota: 'levetta da una parte all’altra a 72 km/h (zanzara 40)' });
B('moto', 'rovesciata', 'velocità di rollio massima', [45, 145], '°/s', 'calcolato', 'moto');
B('moto', 'rovesciata', 'carico più basso', [0.55, 0.95], 'pesi', 'calcolato', 'moto', { nota: 'passando dal dritto la moto si alleggerisce…' });
B('moto', 'rovesciata', 'carico più alto', [1.08, 1.5], 'pesi', 'calcolato', 'moto', { nota: '…e poi si carica' });
B('moto', 'coni', 'forza di lato in anticipo sulla piega', { falco: [-8, 6], saetta: [-8, 6], stambecco: [-8, 6], gabbiano: [-8, 6] }, '° di fase', 'calcolato', 'moto asse', { nota: 'coni a 14 m, 50 e 80 km/h. Pendolo rovesciato: insieme. Il modello di riferimento, misurato con questa stessa prova, sta fra -4 e -6' });
B('moto', 'coni', 'dalla coppia alla piega, 0,5 Hz', { falco: [-130, -80] }, '° di fase', 'calcolato', 'moto', { nota: '−100…−110 ± 15, più il limite delle mani che seguono la levetta' });
B('moto', 'gas e freno', 'chiude il gas a 30°: il raggio', { falco: [-12, 0], saetta: [-12, 0], stambecco: [-12, 0], gabbiano: [-12, 0] }, '%', 'calcolato', 'moto', { nota: 'dopo 1 s, levetta ferma; il riferimento −3…−6 a mani ferme, fino a −13 col freno motore' });
B('moto', 'gas e freno', 'apre il gas a 30°: il raggio', { falco: [0.5, 25], saetta: [0.5, 25], stambecco: [0.5, 25], gabbiano: [0.5, 25] }, '%', 'calcolato', 'moto', { nota: '+6…+16 con 0,2 g' });
B('moto', 'gas e freno', 'freno a 0,3 g a 30°: coppia in più verso fuori', { falco: [7.3, 19], saetta: [9.5, 25] }, 'Nm', 'calcolato', 'moto', { nota: 'il riferimento dà 18-23 con 0,3 g tutti sul davanti (prima era chiesto 10-32); rifatto con tre quarti davanti dà 13,3 e 17,2, con la stessa tolleranza ± 45%. Questa stessa prova sul riferimento dà 10,9 e 11,9' });
B('moto', 'gas e freno', 'freno davanti a mani ferme: la piega cala di', { falco: [6, 26], saetta: [6, 26] }, '°', 'calcolato', 'moto', { nota: 'vuole le mani bloccate (guida.mani)' });
B('moto', 'gas e freno', 'freno a fondo a 30°: in piedi', [0, 0], 'cadute', 'utente', 'chiesto', { nota: 'aiuti di serie' });
B('moto', 'gas e freno', 'gas a fondo a 30°: in piedi', [0, 0], 'cadute', 'utente', 'chiesto', { nota: 'aiuti di serie' });
B('moto', 'strada', 'colpo di rollio da 34°/s: piega persa', { falco: [0.8, 6], saetta: [0.8, 6], stambecco: [0.8, 6], gabbiano: [0.8, 6] }, '°', S, noi, { nota: 'a 1 grado è un servo che cancella tutto' });
B('moto', 'strada', 'dosso di 2 cm in piega: piega persa', { falco: [0.05, 3], saetta: [0.05, 3], stambecco: [0.05, 3], gabbiano: [0.05, 3] }, '°', 'calcolato', 'moto');
B('moto', 'strada', 'senza mani a 90 km/h: si raddrizza', { falco: [0, 1.5], saetta: [0, 1.5], stambecco: [0, 1.5], gabbiano: [0, 1.5] }, '°', 'calcolato', 'moto', { nota: 'resto di un colpo, dopo 3 s; vuole guida.mani' });
B('moto', 'strada', 'senza mani a 18 km/h: cade', { falco: [0.4, 1.8], saetta: [0.4, 1.8], stambecco: [0.4, 1.8] }, '1/s', 'calcolato', 'moto', { nota: 'la piega cresce di 0,7-1,2 volte al secondo; vuole guida.mani' });
B('moto', 'a caso', '15 s di pieghe e dossi, da 36 km/h: cadute su 40', [0, 0], '', 'calcolato', 'moto', { nota: 'il riferimento: 0 cadute su 156 in questa prova' });
B('moto', 'a caso', 'levetta a scatti fino in fondo, da 36 km/h: cadute su 40', [0, 0], '', 'utente', 'chiesto', { nota: 'chi gioca la levetta la usa così; aiuti di serie' });
B('moto', 'a caso', 'pieghe e dossi a 12-25 km/h: cadute su 40', [0, 0], '', 'utente', 'chiesto');
B('moto', 'a caso', 'levetta a scatti fino in fondo, da 36 km/h: cadute su 40', [0, 0], '', 'utente', 'chiesto', { guida: 'generosa' });
B('moto', 'impennata', 'levetta indietro e gas: si ribalta dopo', { falco: [1, 9], saetta: [0.8, 9], stambecco: [1, 9], gabbiano: [1, 9], zanzara: [1, 9] }, 's', 'utente', 'chiesto', { nota: '«prima o poi la moto si ribalta sempre»' });
B('moto', 'impennata', 'sta in piedi sulla ruota per almeno', { falco: [0.8, inf], saetta: [0.6, inf], stambecco: [0.8, inf], gabbiano: [0.8, inf], zanzara: [0.8, inf] }, 's', 'utente', 'chiesto', { nota: 'prima di andare oltre: se no non si può giocare' });
B('moto', 'impennata', 'con la levetta di lato curva di', { falco: [3, 45], saetta: [3, 45], stambecco: [3, 45] }, '°', 'utente', 'chiesto', { nota: '«un po’ di curva possibile in impennata»' });
B('moto', 'impennata', 'levetta avanti e freno: si ribalta dopo', { falco: [0.5, 6], saetta: [0.5, 6], stambecco: [0.5, 6], gabbiano: [0.5, 6], zanzara: [0.5, 6] }, 's', 'utente', 'chiesto', { nota: 'da 90 km/h (zanzara 45): 1,22-1,44 g fanno alzare il dietro' });
B('moto', 'impennata', 'lasciando tutto torna giù', [0, 0], 'cadute', 'utente', 'chiesto');
B('moto', 'chi guida', 'a 30 km/h il busto resta dritto: piega sua / moto', [-0.2, 0.55], 'volte', 'utente', 'chiesto', { nota: '«piano il pilota resta dritto e va giù la moto»' });
B('moto', 'chi guida', 'a 110 km/h si sporge dentro di', { falco: [0.04, 0.25], saetta: [0.06, 0.25], stambecco: [0.02, 0.25], gabbiano: [0.02, 0.25] }, 'm', 'utente', 'chiesto', { nota: '«forte si sporge»; il massimo misurato su un pilota è 0,25 m' });
B('moto', 'chi guida', 'il busto non va insieme alla moto: scarto', { falco: [0.02, 0.3], saetta: [0.02, 0.3], stambecco: [0.02, 0.3], gabbiano: [0.02, 0.3] }, 's', 'letteratura', 'moto', { nota: 'busto a 1,27 Hz, smorzamento 0,49; nella rovesciata' });
B('moto', 'costo', 'un fotogramma in Node', [0, 0.5], 'ms', S, noi, { nota: 'limite nostro; il telefono è 4-8 volte più lento' });
