// Consigli a schermo per chi gioca col controller (gt66): stesso nome del consiglio, testo coi tasti dello schema scelto.
// {contesto_azione} diventa il disegno del tasto (js/hud.js lo chiede a js/pad.js quando il consiglio esce); i consigli che non
// parlano di tasti non stanno qui e valgono per tutti. h(contesto, azione): lo schema scelto ce l'ha?
const colpo = (h) => '{piedi_' + (h('piedi', 'colpisci') ? 'colpisci' : 'spara') + '}';
const nos = (h) => 'tieni {auto_nos} mentre dai gas' + (h.stesso('auto', 'nos', 'clacson') ? '; senza gas è il clacson.' : '. Si ricarica guidando.');
const volo = (h, v) => 'Per decollare' + v + ' tieni {aereo_gas}, poi {aereo_muovi} ' + (h.inverti ? 'in su' : 'in giù') + ' per alzare il muso. {aereo_freno} toglie manetta.';
export const AIUTI = {
  start: () => '{auto_muovi} sterza, {auto_gas} gas, {auto_freno} freno, {auto_sali} scendi. Tutti i comandi: {auto_menu}',
  foot: (h) => '{piedi_muovi} cammini, {piedi_scatto} scatti, {piedi_salta} salti, ' + colpo(h) + ' colpisci, {piedi_guarda} guardi.',
  botte: (h) => 'Ti picchiano: rispondi con ' + colpo(h) + ' o scappa.',
  foot3: () => 'Vicino a un veicolo premi {piedi_sali}. La Maestrale GT arriva anche dal menu.',
  far: () => 'Quadratino verde con l\'auto: la tua. {piedi_mappa} apre la mappa.',
  armi: (h) => 'Arma: {piedi_mira} mira e aggancia, {piedi_spara} spara, {piedi_ricarica} ricarica, ' + (h('piedi', 'ruota') ? 'tieni {piedi_ruota} per cambiarla.' : '{piedi_armaPrec} e {piedi_armaSucc} la cambiano.'),
  mira: (h) => 'Il triangolo segna chi è agganciato. ' + (h('mira', 'bersDx') ? '{mira_bersSx} e {mira_bersDx} cambiano bersaglio.' : '{mira_armaBers} passa al prossimo.'),
  nos: (h) => 'NOS: ' + nos(h), spunto: (h) => 'Spunto: ' + nos(h),
  sgomma: () => '{auto_gas} e {auto_freno} insieme da fermo: sgommi. Sterza per girarti sul posto.',
  sgommaM: (h) => '{moto_gas} e {moto_freno} insieme: da fermo sgommi' + (h.tasto('moto', 'impenna') === 'lt+rt' ? ', in corsa impenni. ' : '. In corsa {moto_impenna} indietro col gas: impenni. ') + 'Non tenerlo troppo: ti ribalti.',
  cappotto: () => '{auto_muovi} a destra e a sinistra, a ritmo, per raddrizzarti, o {auto_sali} e spingi.',
  cappottone: () => 'Troppo pesante per dondolare: scendi con {auto_sali} e spingilo.',
  barca: () => 'Barca: {barca_gas} avanti, {barca_freno} indietro, {barca_muovi} timone. {barca_sali} scende al molo.',
  gara: (h) => 'Passa nelle colonne gialle in tempo, senza scendere' + (h('auto', 'ritirati') ? '. Tieni {auto_ritirati} per ritirarti.' : ' dal veicolo.'),
  lancio: () => '{aereo_sali} ti butta giù; il paracadute lo apri tu con {caduta_apri}.',
  caduta: () => '{caduta_muovi} vira, picchiata, frena. {caduta_apri} apre il paracadute: da solo non si apre!',
  tuta0: () => 'Tuta alare: lanciati da un velivolo e premi {caduta_ali}.',
  tuta: () => '{caduta_ali} apre e chiude le ali. {caduta_muovi} avanti picchiata, indietro sali; troppo, stalli.',   // (gt71)
  para: () => '{caduta_muovi} di lato giri, avanti scendi, indietro freni: fallo prima di toccare.',
  volo1: () => 'Per atterrare togli manetta con {aereo_freno} e scendi piano. A terra tienilo premuto: frena.',
  volo2: () => 'Lascia {elicottero_gas} e {elicottero_freno}: resta alla sua quota. Si posa quasi ovunque, anche sui tetti.',
  volo3: () => 'Per atterrare togli manetta per tempo; a terra {aereo_freno} apre il paracadute freno.',
  eli: () => 'Elicottero: tieni {elicottero_gas} per salire, {elicottero_freno} per scendere. {elicottero_muovi} lo muove.',
  aereo2: (h) => volo(h, ''), idro2: (h) => volo(h, ' in mare aperto'),
};
// il testo di un consiglio per il controller, o null se quello di sempre va bene
export function aiuto(joy, id, o = {}) {
  const f = AIUTI[id]; if (!f) return null; const h = (c, a) => joy.ha(a, c); h.stesso = (c, a, b) => joy.schema[c][a] === joy.schema[c][b]; h.tasto = (c, a) => joy.schema[c][a]; Object.assign(h, o); return f(h);
}
