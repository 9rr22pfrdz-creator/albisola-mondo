// Le parole e i numeri della prova su strada (js/strada.js): mezzi, cursori, controlli elettronici, camera.
export const MEZZI = { ponente: ['Berlina', 0x2f6fae], pulce: ['Citycar', 0xe8b62a], falesia: ['Coupé', 0xb3261e], lampo: ['Sportiva', 0x1d1f24], squalo: ['Supercar 4x4', 0xf0c419], camoscio: ['Fuoristrada', 0x5b6b3a], mulo: ['Furgone', 0xe9e9e6], falco: ['Moto naked', 0xc22f1e], saetta: ['Moto sportiva', 0x2456a6], stambecco: ['Moto da enduro', 0xf0a020], gabbiano: ['Scooterone', 0x9aa3a8], zanzara: ['Scooter 50', 0xe8b62a] };
// I cursori della pagina: solo quelli che si sentono guidando, con margini larghi. Il resto lo decide il carattere. Quelli delle moto sono DUE_R, in js/telaio_due_guida.js
// chiave, titolo, da, a, passo, unità, decimali, spiegazione
export const AUTO_R = [
  'Curve',
  ['svolte', 'Quanto stringe', 0, 3, 0.05, '', 2, 'Con la levetta in fondo. Basso: curve larghe, come un’auto vera. Alto: gira molto più stretto.'],
  ['finoA', 'Fino a che velocità stringe', 20, 150, 5, 'km/h', 0, 'Oltre questa velocità l’effetto di sopra cala piano, e quasi al doppio sparisce.'],
  ['dolce', 'Dolcezza della levetta', 1, 4, 0.05, '', 2, 'Basso: ogni tocco si sente subito. Alto: i piccoli tocchi fanno poco, e si corregge con più precisione.'],
  ['mani', 'Sveltezza del volante', 0.3, 3, 0.05, '', 2, 'Quanto in fretta girano le ruote quando muovi la levetta. Basso: pesante. Alto: nervoso.'],
  ['controsterzo', 'Controsterzo da solo', 0, 1.5, 0.05, '', 2, 'Se la coda scappa. A 0 devi riprenderla tutta tu. Alto: l’auto si raddrizza da sola.'],
  'Gas e freni',
  ['motore', 'Motore', 0.4, 3, 0.05, '', 2, 'A 1 è quello vero, a 2 spinge il doppio.'],
  ['freni', 'Freni', 0.4, 2.5, 0.05, '', 2, 'A 1 sono quelli veri. Oltre un certo punto decidono le gomme.'],
  ['deriva', 'Derapata col gas', 0, 2, 0.05, '', 2, 'In curva, freno a mano e gas insieme, poi molli il freno. Più gas e più levetta: più di traverso. Chiudi il gas o controsterzi: finisce. A 0 si raddrizza subito.'],
  ['guidaD', 'Derapata: quanto ti aiuta', 0, 1, 0.05, '', 2, 'A 0 la tieni tutta tu, e con troppo gas e volante fa testacoda. A 1 sta da sola all’angolo giusto.'],
  'Strada e urti',
  ['presa', 'Tenuta delle gomme', 0.5, 2, 0.05, '', 2, 'Basso: come sul bagnato, si va di traverso. Alto: curve più veloci e frenate più corte.'],
  ['raddrizza', 'Aiuto a non ribaltarsi', 0, 1, 0.05, '', 2, 'A 0 ci si ribalta come nella realtà. Alto: se un fianco si alza, l’auto torna giù.'],
  ['assorbe', 'Sospensioni morbide', 0, 1, 0.05, '', 2, 'Basso: marciapiedi e dossi la scuotono, come nella realtà. Alto: ci passi sopra quasi senza sentirli.']];
// vale per tutti i mezzi: in fondo ai cursori delle auto e a quelli delle moto
export const URTATE = ['urtate', 'Peso delle auto che urti', 0, 1, 0.05, '', 2, 'Basso: quelle parcheggiate scivolano via. Alto: restano piantate, e ti fermi di più tu. Vale dalla prossima che tocchi.'];
// I controlli elettronici, uno per uno: chiave (la stessa di REG_AUTO e REG_DUE), sigla per il cruscotto (vuota: sta solo nel pannello), nome, che cosa succede a spegnerlo, e la riga breve
// che esce mentre si guida. D: i dati del mezzo, V: i valori di adesso. L'ordine è quello dei tasti 1, 2, 3, 4
const dietro = (D) => D.traz === 'post';
// TIENE: fino a che presa, col TC spento, la coda resta fuori col gas (misurato, tools/prova_telaio.mjs lo ricontrolla in ogni carattere). Oltre, l'auto allarga o fa testacoda
export const TIENE = { falesia: 1.22, lampo: 1.02 };
const diTraverso = (D, V) => (V.presa > (TIENE[D.k] || 1) ? 'ma con questa presa di traverso non si tiene' : V.controsterzo < 0.3 ? 'il dietro scappa col gas, e lo riprendi tutto tu' : 'col gas va di traverso, appena parte controsterza');
export const AIUTI = {
  auto: [
    ['abs', 'ABS', 'ABS', () => 'Da spento, se freni a fondo le ruote si bloccano. Ti fermi molto più lungo, e intanto l’auto non sterza.', () => 'le ruote si bloccano'],
    ['tc', 'TC', 'Antipattinamento', (D) => (dietro(D) ? 'Da spento, col gas l’auto va di traverso. Appena parte gira dalla parte opposta. Viene meglio con la tenuta delle gomme attorno a 1.' : D.traz === 'ant' ? 'Da spento, col gas slittano le ruote davanti e l’auto tira dritto. Di traverso ci va solo col freno a mano.' : 'Da spento, in curva a tutto gas si allarga. Di traverso ci va solo col freno a mano.'), (D, V) => (dietro(D) ? diTraverso(D, V) : D.traz === 'ant' ? 'slittano le ruote davanti' : 'a tutto gas si allarga')],
    ['esp', 'ESP', 'Stabilità', (D) => 'Da spento, se il dietro scappa nessuno frena una ruota per raddrizzarla, devi riprenderla tu.' + (dietro(D) ? ' Per andare di traverso basta spegnere il TC.' : ''), (D, V) => (dietro(D) ? (V.tc ? 'per andare di traverso spegni il TC' : diTraverso(D, V)) : 'se scappa la riprendi tu')],
    ['rib', '', 'Antiribaltamento', () => 'Se un fianco sta per alzarsi frena le ruote di fuori. A spegnerlo cambia poco: serve alle auto alte, e sui cordoli.', () => 'occhio ai cordoli']],
  moto: [
    ['abs', 'ABS', 'ABS', () => 'Da spento, se freni a fondo la ruota davanti si blocca. Dritti la riprendi, in piega cadi. Il tasto del freno dietro blocca la ruota anche con l’ABS acceso.', () => 'freno a fondo in piega, e si cade'],
    ['tc', 'TC', 'Antipattinamento', (D) => (D.cvt ? 'Da spento, con così pochi cavalli non cambia quasi niente.' : 'Da spento, il gas dato di colpo in piega fa scappare il dietro, e si può cadere. Ancora di più su erba e terra' + (D.k === 'stambecco' ? ', e anche dritti se parti a tutto gas in una salita molto ripida.' : '.')), (D) => (D.cvt ? 'qui cambia poco' : 'gas piano in piega')],
    ['imp', 'IMP', 'Antimpennata', (D) => (D.k === 'saetta' ? 'Da spento, a tutto gas si alza da sola, anche senza spostare il peso. Se non chiudi entro un secondo ti ribalti.' : 'Da spento, il gas non viene più tolto quando il davanti si alleggerisce. Questa col solo gas non si alza lo stesso: serve il peso indietro.'), (D) => (D.k === 'saetta' ? 'a tutto gas si alza da sola' : 'qui cambia poco')]] };
// I caratteri dell'auto stanno in js/telaio_auto.js (TIPI_AUTO), quelli delle moto in js/telaio_due_guida.js (TIPI_DUE)
export const VERI = { raddrizza: 0, inciampo: 1 };   // gli urti come sono davvero
export const interi = (base, v) => { const { urti, ...w } = v; return { ...base, ...w, ...urti }; };   // tutti i valori in fila, per cursori e confronti
// camera e comandi: valgono per la pagina, non per la fisica. Quelli senza cursore restano a questi valori
export const COM0 = { zona: 0.1, dist: 1, rollio: 0.28, cede: 6, resta: 0.55, trema: 1, testa: 0.75, sguardo: 1, sobbalzi: 1, chino: 1, urtate: 0.5 };
export const COM_A = [['dist', 'Distanza', 0.5, 2, 0.05, '', 2, 'Basso: vicina al mezzo. Alto: lontana.']];
export const COM_M = [...COM_A,
  ['rollio', 'Si inclina in piega', 0, 1, 0.02, '', 2, 'A 0 l’orizzonte resta sempre dritto. Alto: la camera si piega insieme alla moto.'],
  ['resta', 'Resta indietro in curva', 0, 1, 0.05, '', 2, 'A 0 sta sempre dietro alla moto. Alto: nelle svolte strette la vedi girare un po’ di fianco.'],
  ['chino', 'Chi guida si accuccia col gas', 0, 2, 0.05, '', 2, 'Solo da vedere. A 0 resta seduto dritto. Alto: si abbassa di più dietro il cupolino.']];
export const COM_L = [['zona', 'Zona morta della levetta', 0, 0.3, 0.01, '', 2, 'Quanto puoi muovere il pollice attorno al centro senza sterzare. Alzala se il mezzo va di lato da solo.']];
