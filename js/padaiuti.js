// Consigli a schermo per chi gioca col controller (gt66): stesso nome del consiglio, testo coi tasti dello schema scelto.
// {contesto_azione} diventa il disegno del tasto (js/hud.js lo chiede a js/pad.js quando il consiglio esce); i consigli che non
// parlano di tasti non stanno qui e valgono per tutti. h(contesto, azione): lo schema scelto ce l'ha?
const L = (h, c) => (h(c, 'guarda') ? `{${c}_guarda}` : 'la levetta destra');
const armi = (h) => 'Hai un\'arma: sta nella fondina finché non la usi. {piedi_mira} MIRA e aggancia da solo chi è davanti, {piedi_spara} SPARA: un colpo a ogni pressione, tenuto premuto alla cadenza dell\'arma. {piedi_ricarica} ricarica. '
  + (h('piedi', 'ruota') ? 'Tieni {piedi_ruota} per la ruota delle armi: si sceglie con ' + L(h, 'piedi') + ' e si lascia. Un tocco dello stesso tasto la rimette in fondina.' + (h('mira', 'scambia') ? ' Mirando, {mira_scambia} riprende l\'arma di prima.' : '') : '{piedi_armaPrec} e {piedi_armaSucc} cambiano arma.');
const nos = (h) => (h.stesso('auto', 'nos', 'clacson') ? 'tieni premuto {auto_nos} mentre dai gas. Senza gas lo stesso tasto è il clacson.' : 'tieni premuto {auto_nos} mentre dai gas.');
export const AIUTI = {
  start: () => '{auto_muovi} sterza, {auto_gas} gas, {auto_freno} freno, {auto_mano} freno a mano, {auto_sali} scendi dall\'auto (anche in corsa: ti butti). {auto_camera} cambia camera, {auto_mappa} apre la mappa, {auto_menu} il menu: in Comandi trovi tutti i tasti.',
  foot: (h) => 'A piedi: {piedi_muovi} per muoverti, {piedi_scatto} scatta, {piedi_salta} salta, {piedi_' + (h('piedi', 'colpisci') ? 'colpisci' : 'spara') + '} per i pugni, {piedi_guarda} gira la visuale.',
  pugni: (h) => (h('piedi', 'colpisci') ? '{piedi_colpisci} o {piedi_spara} tirano pugni' : '{piedi_spara} tira pugni') + ' (tenendo premuto sinistro, destro e calcio); {piedi_mira} ti mette in guardia verso chi hai davanti. Chi viene colpito scappa, ma qualcuno risponde.',
  botte: (h) => 'Ti stanno picchiando: rispondi con {piedi_' + (h('piedi', 'colpisci') ? 'colpisci' : 'spara') + '} (tieni premuto per sinistro, destro e calcio) o scappa.',
  foot3: () => '{piedi_sali} vicino a un veicolo ti fa salire: apri la portiera e, se c\'è qualcuno, lo tiri giù. Muoverti annulla. La tua Maestrale GT si può far portare dal menu ({piedi_menu}).',
  steal: () => 'Puoi salire su qualunque veicolo: avvicinati e premi {piedi_sali}. Ognuno va a modo suo.',
  far: () => 'Sulla minimappa il pallino blu è la tua auto. {piedi_mappa} apre la mappa grande.',
  armi,
  mira: (h) => 'Chi è agganciato ha il triangolo sopra la testa (verde, poi rosso). Mirando, ' + (h('mira', 'bersDx') ? '{mira_bersSx} e {mira_bersDx} passano al bersaglio accanto' : '{mira_armaBers} passa al bersaglio successivo') + ' e {mira_guarda} sposta la mira: tirando via ci si sgancia. Senza nessuno agganciato si spara dove sta il mirino.',
  nos: (h) => 'NOS montato: ' + nos(h) + ' Si ricarica da solo guidando.', spunto: (h) => 'Spunto montato: ' + nos(h) + ' Si ricarica guidando, e prima quando rallenti.',
  sgomma: () => 'Da fermo tieni {auto_gas} e {auto_freno} insieme: le gomme sgommano, e sterzando l\'auto si gira sul posto. Lascia {auto_freno} per partire.',
  sgommaM: (h) => 'Da fermo tieni {moto_gas} e {moto_freno} insieme: la ruota dietro sgomma, e sterzando la moto si gira attorno a quella davanti. In corsa ' + (h.tasto('moto', 'impenna') === 'lt+rt' ? 'gli stessi due tasti fanno impennare.' : 'si impenna tirando indietro {moto_impenna} col gas.'),
  cappotto: () => 'Ti sei ribaltato: sterza a destra e a sinistra con {auto_muovi}, a ritmo, per dondolare e rimetterti sulle ruote. Oppure scendi con {auto_sali}: da fuori la raddrizzi spingendola.',
  cappottone: () => 'Ti sei ribaltato, e questo pesa troppo per dondolare: scendi con {auto_sali}, da fuori lo raddrizzi spingendolo.',
  barca: () => 'In barca: {barca_gas} avanti, {barca_freno} indietro, {barca_muovi} il timone (gira di più se vai). Le barche planano oltre una certa velocità. Vanno anche dove l\'acqua è bassissima e strisciano un po\' sulla spiaggia: per tornare in mare vai indietro o gira la prua. Contro i moli si sbatte; vicino a un molo o a riva {barca_sali} ti fa scendere.',
  gara: (h) => 'Gara: passa dentro le colonne gialle una dopo l\'altra (il navigatore ti porta alla prossima) prima che il tempo finisca. Scendere dal veicolo o distruggerlo la fa fallire' + (h('auto', 'ritirati') ? '; tieni premuto {auto_ritirati} per ritirarti.' : '.'),
  lancio: () => 'Ti puoi buttare quando vuoi: {aereo_sali}. Si cade liberi, e il paracadute lo apri tu con {caduta_apri}.',
  caduta: () => 'Caduta libera: {caduta_muovi} di lato vira, avanti è picchiata, indietro frena; con {caduta_guarda} ti guardi intorno. {caduta_apri} apre il paracadute: da solo non si apre!',
  tuta0: () => 'La tuta alare è tua: buttati da un aereo o da un elicottero e in caduta libera premi {caduta_ali}.',
  tuta: () => 'Tuta alare: {caduta_ali} apre e chiude le ali. {caduta_muovi} di lato inclina e vira, avanti è picchiata, indietro tira su; a tirare troppo si stalla. {caduta_apri} apre il paracadute.',   // (gt71)
  para: (h) => 'Paracadute: {caduta_muovi} di lato giri, avanti scendi più in fretta, indietro freni' + (h('caduta', 'frenoSx') ? '; {caduta_frenoSx} e {caduta_frenoDx} tirano i freni della vela, uno per lato' : '') + '. Tira indietro poco prima di toccare.',
  volo1: () => 'Per atterrare: togli manetta con {aereo_freno}, punta una pista o un prato lungo e scendi piano. Poco prima di toccare lascia la levetta o tirala appena; con le ruote a terra tieni {aereo_freno} per frenare.',
  volo2: () => 'Lascia {elicottero_gas} e {elicottero_freno} e l\'elicottero resta alla sua quota. {elicottero_muovi} avanti corre; {elicottero_timoneSx} e {elicottero_timoneDx} fanno il resto. Si posa quasi ovunque, anche sui tetti piani.',
  volo3: () => 'Caccia: a manetta tutta avanti si accende il postbruciatore. Per atterrare togli manetta per tempo, il carrello esce da solo sotto i 400 all\'ora; toccata terra, {aereo_freno} apre il paracadute freno.',
  eli: (h) => 'Elicottero: tieni {elicottero_gas}, il rotore va a regime e si sale; {elicottero_freno} scende. {elicottero_muovi} avanti e indietro, ' + (h.libero ? 'e di lato; {elicottero_timoneSx} e {elicottero_timoneDx} lo girano.' : 'e lo gira; {elicottero_timoneSx} e {elicottero_timoneDx} lo spostano di fianco.'),
  aereo2: (h) => volo(h, 'Aereo', ' su una pista, una strada o un prato lungo'), idro2: (h) => volo(h, 'Idrovolante', ' in mare aperto'),
};
const volo = (h, n, dove) => n + ': {aereo_gas} alza la manetta e resta dov\'è, {aereo_freno} la abbassa. {aereo_muovi} di lato inclina, ' + (h.inverti ? 'spinta in su' : 'tirata indietro') + ' alza il muso; {aereo_timoneSx} e {aereo_timoneDx} timone. Tutta manetta' + dove + ' e, presa velocità, alza il muso.';
// il testo di un consiglio per il controller, o null se quello di sempre va bene
export function aiuto(joy, id, o = {}) {
  const f = AIUTI[id]; if (!f) return null; const h = (c, a) => joy.ha(a, c); h.stesso = (c, a, b) => joy.schema[c][a] === joy.schema[c][b]; h.tasto = (c, a) => joy.schema[c][a]; Object.assign(h, o); return f(h);
}
