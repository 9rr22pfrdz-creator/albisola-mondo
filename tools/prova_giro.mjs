// Il giro di piazza dei Mille fatto da un pilota automatico, sulla mappa vera e senza browser: la fisica nuova deve restare in strada, sulle ruote e non
// incastrarsi. node tools/prova_giro.mjs [veicolo...] [--v] (--v: racconta gli urti)
import { apri, specOf, VEH, VEHICLES } from './mondo_nodo.mjs';
import { Telaio } from '../js/telaio.js';
import { DATI } from '../js/telaio_dati.js';
import { GuidaAuto } from '../js/telaio_auto.js';
import { Due, GuidaDue, DATI_DUE } from '../js/telaio_due.js';
import { Mondo, datiDi } from '../js/telaio_mondo.js';
import { GIRO, CORTO, via, pilota } from '../js/strada_via.js';
export { GIRO, CORTO, via, pilota };
if (process.argv[1].endsWith('prova_giro.mjs')) {
  const arg = process.argv.slice(2), V = arg.includes('--v'), K = arg.filter((a) => a[0] !== '-'), W = apri(), net = W.J('net.json'); W.attorno(-154, 745, 2); W.world.carLod = () => {};
  for (const [nome, nodi] of [['lungo', GIRO], ['corto', CORTO]]) for (const k of K.length ? K : Object.keys(DATI)) {
    const M = new Mondo(W.world, { rompi: false }), R = via(net, nodi), due = !!DATI_DUE[k], D = due ? DATI_DUE[k] : DATI[k], t = M.aggiungi(due ? new Due(M, D, new GuidaDue()) : new Telaio(M, D, new GuidaAuto())), s = { i: 0, tot: 0, max: due ? 12 : 14 }, sp = due ? 0.24 : 0.35; t.metti(R[0][0], R[0][1], Math.atan2(R[3][0] - R[0][0], R[3][1] - R[0][1])); let urti = 0, fm = 0, T = 0, mxf = 0, lean = 0, cad = null, fermo = 0, toc = 0; let ci = null; const dai = (o) => (o === t ? ci : null), t0 = performance.now();
    while (s.tot < R.length - 4 && T < 260) { T += 1 / 60; ci = pilota(R, t, s, sp); M.passo(1 / 60, dai); M.sosta((i) => datiDi(VEHICLES[i], specOf(i))); for (const e of t.eventi) { if (e.t === 'urto' || e.v > 0.3) { urti++; if (V) console.log('  ', T.toFixed(1), e.t, e.v.toFixed(1), e.x.toFixed(0), e.z.toFixed(0), 'v', (t.vel * 3.6).toFixed(0)); } } t.eventi.length = 0; mxf = Math.max(mxf, s.fuori); lean = Math.max(lean, Math.abs(t.lean)); toc += t.toc.some((q) => q) ? 1 : 0; if (t.vel < 0.5) fermo += 1 / 60; else fermo = 0; if (t.guida.caduto || t.R[4] < 0.2) { cad = (t.guida.caduto || 'ribaltata') + ' a ' + t.p.map((q) => q.toFixed(0)); break; } if (fermo > 6) { cad = 'incastrata a ' + t.p.map((q) => q.toFixed(1)); break; } } void fm;
    console.log(nome, k.padEnd(10), 'giro in', T.toFixed(0) + 's', 'media', (R.length * 2 / T * 3.6).toFixed(0), 'urti', urti, 'fuori linea max', mxf.toFixed(1), 'inclinazione', (lean * 57.3).toFixed(0), 'tocca', (toc / 60).toFixed(1) + 's', 'auto mosse', M.vivi.length - 1, 'ms/fot', ((performance.now() - t0) / T / 60).toFixed(2), cad || 'ok');
  }
}
