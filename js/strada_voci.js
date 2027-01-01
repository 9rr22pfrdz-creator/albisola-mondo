// Le parole e i numeri della prova su strada (js/strada.js): mezzi, cursori, caratteri di guida, confronto.
export const MEZZI = { ponente: ['Berlina', 0x2f6fae], pulce: ['Citycar', 0xe8b62a], falesia: ['Coupé', 0xb3261e], lampo: ['Sportiva', 0x1d1f24], squalo: ['Supercar 4x4', 0xf0c419], camoscio: ['Fuoristrada', 0x5b6b3a], mulo: ['Furgone', 0xe9e9e6], falco: ['Moto naked', 0xc22f1e], saetta: ['Moto sportiva', 0x2456a6], stambecco: ['Moto da enduro', 0xf0a020], gabbiano: ['Scooterone', 0x9aa3a8], zanzara: ['Scooter 50', 0xe8b62a] };
// chiave, titolo, da, a, passo, unità, decimali, spiegazione
export const AUTO_R = [
  'Gomme e aiuti',
  ['presa', 'Presa delle gomme', 0.5, 1.8, 0.05, '', 2, 'A 1 tengono come quelle vere. Più alta: curve più veloci e frenate più corte, come nei giochi.'],
  ['aiuti', 'Forza dei controlli accesi', 0.3, 1, 0.05, '', 2, 'Quanto presto e quanto forte intervengono quelli accesi qui sopra. Su quelli spenti non conta.'],
  ['controsterzo', 'Controsterzo da solo', 0, 1.2, 0.05, '', 2, 'Se il dietro scappa, quanto le ruote davanti si girano da sole per raddrizzare. A 0 devi farlo tu.'],
  ['svolte', 'Quanto stringe le svolte', 0, 2, 0.05, '', 2, 'Più alto: a levetta in fondo gira più stretto. A 1 le gomme tengono un terzo di più e a gas chiuso l’auto rallenta un filo da sola. A 0 è come un’auto vera.'],
  ['finoA', 'Stringe fino a', 20, 110, 5, ' km/h', 0, 'Fino a questa velocità stringe del tutto, poi sempre meno. Quasi al doppio non conta più.'],
  'Lo sterzo',
  ['dolce', 'Dolcezza al centro', 1, 3, 0.05, '', 2, 'A 1 la levetta è diretta. Più alta: i piccoli tocchi sterzano poco, a fondo corsa non cambia niente.'],
  ['mani', 'Sveltezza del volante', 0.3, 2.5, 0.05, '', 2, 'Quanto in fretta chi guida gira il volante quando muovi la levetta.'],
  'Motore e freni',
  ['motore', 'Motore', 0.4, 2, 0.05, '', 2, 'A 1 è quello di un’auto vera della stessa taglia.'],
  ['freni', 'Freni', 0.4, 2, 0.05, '', 2, 'La forza dell’impianto. Oltre un certo punto decidono le gomme.'],
  'La strada',
  ['assorbe', 'Assorbimento della strada', 0, 1, 0.05, '', 2, 'Quanto marciapiedi, dossi e rallentatori scuotono l’auto. A 0 come in quella vera. Più alto: le sospensioni assorbono di più e smette prima di ballare.'],
  'Ribaltarsi',
  ['raddrizza', 'Aiuto a non ribaltarsi', 0, 1, 0.05, '', 2, 'A 0 niente: è la fisica vera. Più alto: se l’auto si alza su un fianco qualcosa la spinge giù.'],
  ['inciampo', 'Cordoli presi di traverso', 0, 1, 0.05, '', 2, 'A 1 le ruote che ci sbattono di fianco inciampano come quelle vere. A 0 non ci si ribalta mai su un cordolo.']];
// I controlli elettronici, uno per uno: chiave (la stessa di REG_AUTO e REG_DUE), sigla per il cruscotto (vuota: sta solo nel pannello), nome, che cosa succede a spegnerlo, e la riga breve
// che esce mentre si guida. D: i dati del mezzo, V: i valori di adesso. L'ordine è quello dei tasti 1, 2, 3, 4
const dietro = (D) => D.traz === 'post';
// TIENE: fino a che presa, col TC spento, la coda resta fuori col gas (misurato, tools/prova_telaio.mjs lo ricontrolla in ogni carattere). Oltre, l'auto allarga o fa testacoda
export const TIENE = { falesia: 1.22, lampo: 1.02 };
const diTraverso = (D, V) => (V.presa > (TIENE[D.k] || 1) ? 'ma con questa presa di traverso non si tiene' : V.controsterzo < 0.3 ? 'il dietro scappa col gas, e lo riprendi tutto tu' : 'col gas va di traverso, appena parte controsterza');
export const AIUTI = {
  auto: [
    ['abs', 'ABS', 'ABS', () => 'Da spento, se freni a fondo le ruote si bloccano. Ti fermi molto più lungo, e intanto l’auto non sterza.', () => 'le ruote si bloccano'],
    ['tc', 'TC', 'Antipattinamento', (D) => (dietro(D) ? 'Da spento, col gas slittano le ruote dietro e l’auto va di traverso. Appena parte gira dalla parte opposta: l’ESP ti lascia fare, e interviene solo se stai per girarti. ' + (D.k === 'lampo' ? 'Questa si tiene solo con la Realistica: con più presa allarga, o fa testacoda.' : 'Si tiene con la Realistica e con la Vivace. Con la Generosa le gomme tengono troppo.') : D.traz === 'ant' ? 'Da spento, col gas slittano le ruote davanti e l’auto tira dritto. Questa di traverso ci va solo col freno a mano.' : 'Da spento, il gas arriva tutto alle quattro ruote. In curva a tutto gas si allarga. Di traverso ci va solo col freno a mano, e così ci resta di più.'), (D, V) => (dietro(D) ? diTraverso(D, V) : D.traz === 'ant' ? 'slittano le ruote davanti' : 'a tutto gas si allarga')],
    ['esp', 'ESP', 'Stabilità', (D) => 'Da spento, se il dietro scappa nessuno frena una ruota per raddrizzarla, devi riprenderla tu.' + (dietro(D) ? ' Per andare di traverso basta spegnere il TC: con l’ESP spento anche lui, se non giri subito dalla parte opposta fai un testacoda.' : ''), (D, V) => (dietro(D) ? (V.tc ? 'per andare di traverso spegni il TC' : diTraverso(D, V)) : 'se scappa la riprendi tu')],
    ['rib', '', 'Antiribaltamento', () => 'Se un fianco sta per alzarsi frena le ruote di fuori. A spegnerlo cambia poco: serve alle auto alte, e sui cordoli.', () => 'occhio ai cordoli']],
  moto: [
    ['abs', 'ABS', 'ABS', () => 'Da spento, se freni a fondo la ruota davanti si blocca. Dritti si riesce a riprenderla, in piega si cade.', () => 'freno a fondo in piega, e si cade'],
    ['tc', 'TC', 'Antipattinamento', (D) => (D.cvt ? 'Da spento, con così pochi cavalli non cambia quasi niente.' : 'Da spento, il gas dato di colpo in piega fa scappare il dietro, e si può cadere. Ancora di più su erba e terra' + (D.k === 'stambecco' ? ', e anche dritti se parti a tutto gas in una salita molto ripida.' : '.')), (D) => (D.cvt ? 'qui cambia poco' : 'gas piano in piega')],
    ['imp', 'IMP', 'Antimpennata', (D) => (D.k === 'saetta' ? 'Da spento, a tutto gas si alza da sola, anche senza spostare il peso. Se non chiudi entro un secondo ti ribalti.' : 'Da spento, il gas non viene più tolto quando il davanti si alleggerisce. Questa col solo gas non si alza lo stesso: serve il peso indietro.'), (D) => (D.k === 'saetta' ? 'a tutto gas si alza da sola' : 'qui cambia poco')]] };
// I caratteri dell'auto stanno in js/telaio_auto.js (TIPI_AUTO), quelli delle moto in js/telaio_due_guida.js (TIPI_DUE)
export const VERI = { raddrizza: 0, inciampo: 1 };   // gli urti come sono davvero
export const interi = (base, v) => { const { urti, ...w } = v; return { ...base, ...w, ...urti }; };   // tutti i valori in fila, per cursori e confronti
// la scelta in alto: la riga che la spiega
export const CARATTERE = { auto: 'La simulazione: gomme e peso come le auto vere. Solo nelle svolte piano tiene un po’ di più.', moto: 'La simulazione: peso e gomme come le moto vere. Nelle svolte in città stringe più di una vera.', Generosa: 'La stessa fisica, ma tiene di più e perdona gli errori.', Vivace: 'La stessa fisica, con un quinto di presa in più.', Reale: 'Pochi aiuti: va accompagnata, e piega con calma.', 'Senza aiuti': 'Controlli elettronici spenti: se scappa la riprendi tu.', gioco: 'Com’è adesso nel gioco, per confrontare.', tuoi: 'Valori tuoi, regolati a mano.' };
// comandi e camera: valgono per la pagina, non per la fisica
export const COM0 = { zona: 0.1, dist: 1, rollio: 0.28, rollioCasco: 0.4, cede: 6, resta: 0.55, trema: 1, testa: 0.75, sguardo: 1, sobbalzi: 1, chino: 1, peso: 0.5 };
export const COM_A = [
  'Levetta e camera',
  ['zona', 'Zona morta della levetta', 0, 0.3, 0.01, '', 2, 'Quanto si può muovere il pollice attorno al centro senza sterzare. Vale per telefono e controller.'],
  ['dist', 'Distanza della camera', 0.6, 1.6, 0.05, '', 2, 'A 1 è quella di partenza.'],
  'Gli altri veicoli',
  ['peso', 'Peso delle auto urtate', 0, 1, 0.05, '', 2, 'A 0 quelle parcheggiate scivolano come quelle vere. Più alto: pesano di più e frenano con tutte e quattro le ruote, quindi le sposti meno e rallenti di più tu. Spingendole piano si spostano lo stesso. Vale dalla prossima auto che tocchi.']];
export const COM_M = [...COM_A,
  ['rollio', 'Camera che si inclina', 0, 0.5, 0.01, '', 2, 'Quanta parte della piega fa anche la camera da dietro. A 0 l’orizzonte resta dritto.'],
  ['rollioCasco', 'Camera che si inclina, dal casco', 0, 1, 0.05, '', 2, 'La stessa cosa nella vista dal casco.'],
  ['cede', 'Camera che resta indietro di lato', 0, 12, 0.5, '', 1, 'Basso: in curva la moto si sposta di più nell’inquadratura. A 0 la camera è inchiodata alla moto.'],
  ['resta', 'Camera che resta indietro in svolta', 0, 1, 0.05, '', 2, 'Nelle svolte strette la camera gira dopo la moto, e la vedi piegare un po’ di fianco. A 0 le sta sempre dietro. Sopra i 90 all’ora non conta.'],
  ['trema', 'Tremito in velocità', 0, 2, 0.1, '', 1, 'Sopra i 110 all’ora.'],
  'Chi guida, da vedere',
  ['testa', 'Testa dritta', 0, 1, 0.05, '', 2, 'Quanto tiene la testa in piano mentre la moto piega.'],
  ['sguardo', 'Sguardo in curva', 0, 1.5, 0.05, '', 2, 'Quanto gira la testa verso dove va.'],
  ['chino', 'Si accuccia col gas', 0, 1.5, 0.05, '', 2, 'Quanto si abbassa dietro il cupolino quando acceleri, dai 40 all’ora in su. Se chiudi il gas si rialza, se freni si tira su del tutto. Solo da vedere.'],
  ['sobbalzi', 'Sobbalzi sulle buche', 0, 2, 0.1, '', 1, 'Quanto si alza dalla sella. Solo da vedere.']];
// [mezzo vero della stessa taglia (da, a), fisica nuova, fisica del gioco (gt100)]. Il vero viene da tools/bersagli_veri.mjs (lì c'è la fonte di ogni numero; la velocità massima delle auto
// è quella tipica della taglia), la fisica nuova da tools/prova_vera.mjs (la velocità massima delle auto da tools/prova_telaio.mjs) coi valori di serie, quella del gioco da js/car.js e
// js/duerote.js alle stesse condizioni; la piega con le svolte in città dell’Equilibrata (senza, lo Scooter 50: 33). La piega è a levetta a fondo, a 72 km/h (Scooter 50: 40). Se cambiano i dati dei mezzi si rimisura qui
export const RIGHE = [['a', 'Da 0 a 100 km/h', 's', 1, 18], ['f', 'Frenata da 100 km/h', 'm', 1, 50], ['g', 'Presa in curva sopra i 70 km/h', 'g', 2, 2.2], ['p', 'Piega a levetta a fondo', '°', 0, 60], ['m', 'Velocità massima', 'km/h', 0, 350]];
export const CONFRONTO = {
  ponente: { a: [[7.8, 9.4], 8.6, 7.7], f: [[34.5, 38.5], 36.1, 33.3], g: [[0.81, 0.93], 0.83, 1.3], m: [[200, 215], 209, 200] },
  pulce: { a: [[12.3, 15], 12.6, 10.5], f: [[38, 44.5], 39, 36.9], g: [[0.74, 0.86], 0.77, 1.19], m: [[155, 170], 163, 162] },
  falesia: { a: [[5.3, 6.3], 5.6, 5.5], f: [[32, 35.7], 33, 30], g: [[0.89, 1.02], 0.97, 1.45], m: [[250, 265], 257, 232] },
  lampo: { a: [[3.2, 4], 3.8, 3.5], f: [[29.5, 34], 30.7, 25.1], g: [[0.97, 1.11], 0.98, 1.65], m: [[300, 320], 313, 319] },
  squalo: { a: [[2.9, 3.6], 3.3, 2.3], f: [[29.5, 34.6], 29.9, 22.4], g: [[1, 1.16], 1.11, 1.8], m: [[320, 340], 335, 345] },
  camoscio: { a: [[11.5, 14.5], 13.6, 13.6], f: [[42.2, 46.2], 44.2, 42.6], g: [[0.61, 0.82], 0.69, 1.16], m: [[150, 165], 152, 155] },
  mulo: { a: [[11.5, 18], 15.2, 13.4], f: [[35.5, 46], 40.7, 39], g: [[0.6, 0.82], 0.68, 1.1], m: [[145, 160], 148, 149] },
  falco: { a: [[3.6, 4.6], 4.5, 3.9], f: [[37.5, 42.5], 39, 23.1], p: [[40, 54], 47, 51], m: [[188, 210], 209, 181] },
  saetta: { a: [[3, 3.9], 3.8, 3], f: [[37, 43], 38.6, 23.2], p: [[45, 58], 51, 51], m: [[275, 302], 300, 242] },
  stambecco: { a: [[4, 5.2], 4.9, 7.1], f: [[39, 44.5], 43.2, 23.4], p: [[36, 52], 47, 49], m: [[140, 190], 188, 138] },
  gabbiano: { a: [[9, 12], 9.6, 6.1], f: [[39, 44], 40.8, 23.8], p: [[34, 48], 46, 50], m: [[128, 145], 135, 131] },
  zanzara: { p: [[30, 46], 46, 48], m: [[45, 68], 57, 52] } };
