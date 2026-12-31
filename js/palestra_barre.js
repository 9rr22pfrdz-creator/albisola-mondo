// Palestra: le barrette di regolazione, con la spiegazione di ognuna. [voce, nome, da, a, passo, unità, decimali, spiegazione]; una riga di solo testo è un titoletto
export const PIEDI = [
  'Partire e fermarsi',
  ['peso', 'Peso prima del passo', 0, 0.8, 0.01, 's', 2, 'Quanto aspetta, spostando il peso sulla gamba, prima di staccare il primo passo. A 0 parte subito.'],
  ['carico', 'Quanto peso va sulla gamba', 0, 3, 0.05, '', 2, 'Quanto il corpo si sposta di lato e si abbassa prima di partire. Si vede soltanto, non cambia i tempi.'],
  ['spinta', 'Spinta in partenza', 1, 50, 0.5, 'm/s²', 1, 'Quanto in fretta prende velocità. Bassa: pesante. Alta: scattante.'],
  ['frena', 'Forza della frenata', 1, 50, 0.5, 'm/s²', 1, 'Quanto in fretta si ferma quando lasci la levetta. Bassa: fa altri passi prima di fermarsi.'],
  'Curve e passi',
  ['curva', 'Tenuta in curva', 2, 50, 0.5, 'm/s²', 1, 'Quanto riesce a stringere mentre corre. Bassa: allarga. Alta: cambia strada quasi ad angolo.'],
  ['giro', 'Prontezza a voltarsi', 2, 30, 0.5, '', 1, 'Quanto in fretta gira il corpo verso dove punti la levetta.'],
  ['falcata', 'Lunghezza dei passi', 0.5, 1.8, 0.01, '', 2, 'Più alta: passi lunghi e pochi. Più bassa: passi corti e svelti. La velocità non cambia.'],
  ['busto', 'Quanto si inclina il busto', 0, 4, 0.05, '', 2, 'Quanto si piega in avanti partendo, indietro frenando e di lato in curva.'],
  'Velocità',
  ['WALK', 'Velocità camminando', 0.6, 3.5, 0.05, 'm/s', 2, 'Con la levetta a metà. Una persona vera fa circa 1,4.'],
  ['RUN', 'Velocità di corsa', 2, 10, 0.1, 'm/s', 1, 'Con la levetta a fondo.'],
  ['SPRINT', 'Velocità di scatto', 3, 15, 0.1, 'm/s', 1, 'Tenendo premuto il tasto dello scatto.']];
export const SALTI = [
  ['slancio', 'Slancio prima di saltare', 0, 4, 0.05, '', 2, 'Quanto dura il piegamento delle gambe prima di staccare. A 0 salta subito, più alto si sente il ritardo.'],
  ['alto', 'Altezza del salto', 0.1, 4, 0.05, 'm', 2, 'Quanto sale saltando di corsa. Da fermo sale circa tre quarti.'],
  ['molle', 'Quanto piega le gambe atterrando', 0, 3, 0.05, '', 2, 'A 0 atterra rigido, più alto si accuccia di più.'],
  ['mani', 'Mani a terra da', 0.3, 10, 0.1, 'm', 1, 'Da quale altezza di caduta appoggia anche le mani.'],
  ['rotola', 'Rotola da (andando avanti)', 0.5, 12, 0.1, 'm', 1, 'Da quale altezza fa la rotolata, se sta andando avanti.'],
  ['faccia', 'Faccia a terra da', 1, 30, 0.1, 'm', 1, 'Da quale altezza le gambe non reggono e finisce lungo per terra.']];
export const URTI = [
  'Chi cade',
  ['alza', 'Quanto si alza dalla sella', 0, 10, 0.1, 'm/s', 1, 'La spinta verso l’alto quando la moto si pianta. Più alta: volo più alto e più lungo.'],
  ['avanti', 'Quanta velocità gli resta', 0.2, 1.3, 0.01, '', 2, 'Quanta della velocità della moto si porta dietro chi vola. 1 è tutta, sotto cade più vicino.'],
  ['tono', 'Quanto si ripara (0 molle)', 0, 4, 0.05, '', 2, 'Quanto irrigidisce braccia e gambe per proteggersi. A 0 è un corpo del tutto abbandonato.'],
  ['strada', 'Quanto frena l’asfalto', 0.1, 2.5, 0.05, '', 2, 'Quanto striscia prima di fermarsi. Basso: scivola a lungo. Alto: si ferma presto e rotola.'],
  'Le auto contro i muri',
  ['schiaccia', 'Quanto si accartoccia il muso', 0.05, 1.6, 0.05, 'm', 2, 'Di quanti metri può rientrare il muso. Più alto: la botta è più morbida.'],
  ['pianta', 'Quanto resta piantata', 0, 5, 0.1, '', 1, 'Per quanto tempo le ruote restano bloccate dopo un frontale. A 0 riparti subito.'],
  ['aiuto', 'Aiuto di striscio', 0, 4, 0.1, '', 1, 'Quanto l’auto si raddrizza da sola quando sfiora un muro. A 0 nessun aiuto.']];
export const MOTO_ = [
  'La curva: dove va la moto',
  ['gira', 'Prontezza a girare', 2, 40, 0.5, '', 1, 'Quanto in fretta la moto cambia strada quando muovi la levetta. Alta: gira subito. Bassa: più pesante.'],
  ['dolce', 'Dolcezza al centro', 0.6, 5, 0.05, '', 2, 'Quanto è delicata la levetta vicino al centro. A 1 è diretta. Alta: i piccoli tocchi spostano poco e la curva arriva a fine corsa.'],
  ['subito', 'Quanto gira al primo tocco', 0.05, 1, 0.05, '', 2, 'Che parte della curva hai subito. A 1 tutta, a 0,50 metà: il resto arriva tenendo la levetta.'],
  ['tenuta', 'Tempo per la curva piena', 0, 2, 0.05, 's', 2, 'Quanto devi tenere la levetta perché arrivi anche il resto della curva. A 0 arriva subito.'],
  ['stringe', 'Quanto stringe le curve', 0.5, 4, 0.05, '', 2, 'Quanto è stretta la curva a parità di piega. 1 è come una moto vera, sopra è più agile.'],
  'La piega: quanto si corica',
  ['ritardo', 'Ritardo della piega', 0, 0.8, 0.01, 's', 2, 'Quanto dopo la curva comincia a coricarsi. La strada che fa la moto non cambia. A 0 parte con la curva.'],
  ['pronta', 'Prontezza a piegare', 2, 25, 0.25, '', 2, 'Quanto in fretta scende, una volta partita. Bassa: lenta e pesante. Alta: svelta come una bici.'],
  ['ritorno', 'Prontezza a rialzarsi', 0.3, 4, 0.05, '', 2, 'Quanto è più svelta a raddrizzarsi che a scendere. A 1 è uguale.'],
  ['piega', 'Piega massima', 0.3, 1.2, 0.01, 'rad', 2, 'Quanto può coricarsi. 0,50 sono 29 gradi, 0,88 sono 50, 1,20 sono 69. Più piega vuol dire anche curve più strette.'],
  ['pesa', 'Più pesante andando forte', 0, 0.9, 0.01, '', 2, 'Quanto curva e piega diventano più lente in velocità. A 0 è uguale a 50 e a 200 all’ora.'],
  ['contro', 'Controsterzo', 0, 4, 0.05, '', 2, 'Il colpetto di manubrio dalla parte opposta mentre scende. Alto: si vede di più, ma l’ingresso in curva è più dolce.'],
  'Impennata: gas e levetta indietro',
  ['alzaI', 'Quanto si alza facilmente', 0.5, 3, 0.05, '', 2, 'Bassa: si alza solo in prima e a gas pieno. Alta: si alza anche in velocità e con poco gas.'],
  ['coppia', 'Quanto conta la forza del motore', 0, 1, 0.05, '', 2, 'A 1 una moto potente si alza molto più di uno scooter, e piano molto più che forte. A 0 si alzano tutte uguali.'],
  ['saleI', 'Quanto sale in fretta', 0.3, 3, 0.05, '', 2, 'La velocità con cui la ruota davanti sale. Bassa: hai tempo di dosare. Alta: ti scappa subito.'],
  ['reggeI', 'Quanto regge prima di ribaltarsi', 0.1, 8, 0.1, 's', 1, 'Quanto resta in bilico se tieni gas e levetta a fondo. Poi ti ribalti sempre. Con la levetta a metà corsa resti su.'],
  'Stoppie: freno e levetta avanti',
  ['alzaS', 'Quanto si alza facilmente', 0.6, 3, 0.05, '', 2, 'Bassa: solo frenando a fondo con la levetta tutta avanti. Alta: basta meno freno.'],
  ['saleS', 'Quanto sale in fretta', 0.4, 3, 0.05, '', 2, 'La velocità con cui la ruota dietro sale.'],
  ['reggeS', 'Quanto regge prima di ribaltarsi', 0.1, 2, 0.05, 's', 2, 'Quanto resta in bilico se tieni freno e levetta a fondo. Poi vai giù in avanti, se la moto non si è già fermata.'],
  'Curvare su una ruota sola',
  ['curvaU', 'Quanto riesci a curvare', 0, 2, 0.05, '', 2, 'Quanto gira in impennata e in stoppie con la levetta di lato. Piano gira di più, forte di meno. A 0 va solo dritta.'],
  ['molla', 'Quanta resistenza fa', 0.3, 3, 0.05, '', 2, 'Come un elastico: quanto ci mette a prendere la curva e poi a raddrizzarsi. Bassa: pronta. Alta: pesante.'],
  'Freni e gas',
  ['frena', 'Forza dei freni', 0.2, 2, 0.05, 'g', 2, 'Quanto frena a fondo. Una moto vera arriva a circa 1. Oltre un certo punto decidono le gomme.'],
  ['coda', 'Retro che si allarga col gas', 0, 0.6, 0.01, 'rad', 2, 'Quanto scappa la ruota dietro dando gas pieno in piega. A 0 resta sempre in linea.']];
export const CORPO_ = [
  'Il corpo di chi guida: si vede soltanto',
  ['dritto', 'Quanto resta dritto andando piano', 0, 1.2, 0.05, '', 2, 'A 0 si piega con la moto. A 1 resta verticale e va giù solo la moto, con un braccio steso e uno piegato.'],
  ['piano', 'Fino a che velocità resta dritto', 30, 200, 5, 'km/h', 0, 'Sotto metà di questa velocità è dritto del tutto, poi si piega sempre di più con la moto.'],
  ['sporge', 'Quanto si sporge andando forte', 0, 1.6, 0.05, '', 2, 'Quanto tira fuori il sedere e apre il ginocchio dalla parte della curva. A 0 resta sulla sella.'],
  ['forte', 'Da che velocità si sporge', 40, 220, 5, 'km/h', 0, 'Comincia qui e si sporge del tutto 55 km/h più su. Sotto, piega e basta.']];
export const AUTO_ = [
  'Lo sterzo',
  ['dolce', 'Dolcezza al centro', 0.5, 5, 0.05, '', 2, 'Quanto è delicata la levetta vicino al centro. A 1 è diretta. Alta: i piccoli tocchi sterzano poco.'],
  ['sterzo', 'Prontezza del volante', 0.2, 2.5, 0.05, '', 2, 'Quanto in fretta girano le ruote davanti quando muovi la levetta.'],
  ['volta', 'Prontezza a girare', 0.2, 4, 0.05, '', 2, 'Quanto in fretta tutta l’auto segue le ruote. Bassa: pesante, come un furgone.'],
  'Le gomme',
  ['tenuta', 'Tenuta delle gomme', 0.3, 3, 0.02, '', 2, 'Quanto si aggrappano. Bassa: come sul bagnato. Alta: curve più strette e frenate più corte.'],
  ['retro', 'Tenuta dietro', 0.4, 1.8, 0.02, '', 2, 'La presa dietro rispetto a davanti. Sotto 1 il retro scappa prima, sopra è più stabile.'],
  'Motore, freni e scocca',
  ['motore', 'Motore', 0.2, 5, 0.05, '', 2, 'La spinta. A 1 è quella del gioco, a 2 è il doppio.'],
  ['freni', 'Freni', 0.2, 3, 0.05, '', 2, 'La forza dei freni. A 1 è quella del gioco. Oltre un certo punto decidono le gomme.'],
  ['scocca', 'Quanto si corica', 0, 6, 0.1, '', 1, 'Quanto la carrozzeria si inclina in curva e affonda frenando. Si vede soltanto.']];
export const voci = (L) => L.filter((c) => typeof c !== 'string');
const num = (v, d) => v.toFixed(d).replace('.', ',');
// mette le barrette in pagina. id: prefisso degli id; leggi(k), scrivi(k, v), dopo(). «Partenza» è il valore che c'è quando si costruiscono
export function barre(dove, L, id, leggi, scrivi, dopo, partenza = leggi) {
  for (const c of L) {
    if (typeof c === 'string') { const h = document.createElement('h3'); h.textContent = c; dove.append(h); continue; }
    const [k, t, a, b, s, u, d, sp] = c, l = document.createElement('label'), o = document.createElement('output'), n = document.createElement('span'), p = document.createElement('small'), r = document.createElement('input'), da = partenza(k); o.id = 'o_' + id + k; n.textContent = t; p.id = 'd_' + id + k; p.textContent = sp + (Number.isFinite(da) ? ` Partenza: ${num(da, d)}.` : '');
    Object.assign(r, { type: 'range', id: 'r_' + id + k, min: a, max: b, step: s }); r.setAttribute('aria-label', t); r.setAttribute('aria-describedby', p.id); r.oninput = () => { scrivi(k, +r.value); dopo(); }; r.onchange = () => r.blur(); l.append(o, n, p, r); dove.append(l);
  }
}
export function segna(L, id, leggi) { for (const [k, , , , , u, d] of voci(L)) { document.getElementById('r_' + id + k).value = leggi(k); document.getElementById('o_' + id + k).textContent = num(leggi(k), d) + (u ? ' ' + u : ''); } }
