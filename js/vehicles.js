// Veicoli: catalogo (forme, nomi di fantasia senza marche, rarità, prestazioni) e generatore dei modelli.
// Ogni veicolo è una scocca "a sezioni" (anelli lungo l'asse) con vetri, fari e dettagli proiettati sopra.
import * as THREE from 'three';
import { tintaStrada } from './tinte.js?v=gt102';
import { carMaterial, CAR_MAT, GLASS, LENTE, GLASS_PM, lin, cr, heroStation } from './models.js?v=gt102';
import { cabinGeo } from './cabin.js?v=gt102';
import { CAR_SPEC } from './car.js?v=gt102';
import { morbida, molle } from './molle.js?v=gt102';   // quanto è rigida la scocca (gt72)
import { bikeModelGeo, bikeWheelGeo, biciCrankGeo, biciDims } from './bikes.js?v=gt102';
import { segnaRuota, perTraffico } from './ruote.js?v=gt102';
import { BOAT_SHAPES, boatGeo, propGeo, PROP_AT } from './boats.js?v=gt102';
import { AIR_SHAPES, airGeo, airModel, airWarm } from './aerei.js?v=gt102';   // velivoli (gt59)
import { VOLO } from './volo.js?v=gt102';
import { proiettore } from './proietta.js?v=gt102';
import { autoDi, quandoAuto, quandoGuidata, quandoVicina, haGuidata, haVicina, chiediGuidata, chiediVicina, provvisorio, scoccaAuto, scoccaA, alaDiSerie, lentiAuto, ruotaAuto, pinzaAuto, assiDi, cieloAuto, bordoAuto } from './auto.js?v=gt102';   // forme disegnate a parte (gt64)

// ---- forme base. L lunghezza, W semilarghezza, hh muso, hb linea di cintura, hr tetto, dA base del parabrezza e dB inizio
// tetto (dal muso), eC fine tetto ed eD base del lunotto (dalla coda), yD quota sotto il lunotto (baule o sponde),
// fa/ra assali dal muso/dalla coda, wr raggio ruota, y0 altezza dal suolo, nose/tail caduta di muso e coda,
// hl stile fari, st stile fanali, tw larghezza del tetto rispetto ai fianchi, box spigoli vivi (auto vecchie)
const SHAPES = {
  mini: { L: 3.57, W: 0.815, hr: 1.48, hh: 0.85, hb: 0.95, fa: 0.7, ra: 0.55, dA: 0.94, dB: 1.81, eC: 0.67, eD: 0.14, yD: 0.97, wr: 0.288, y0: 0.17, tw: 0.74, nose: 0.2, tail: 0.16, hl: 'oval', st: 'round', p3: true, bz: -0.455, zf: 0.72 },
  scatola: { L: 3.42, W: 0.745, hr: 1.44, hh: 0.8, hb: 0.89, fa: 0.62, ra: 0.61, dA: 1.04, dB: 1.65, eC: 0.41, eD: 0.1, yD: 0.92, wr: 0.265, y0: 0.2, tw: 0.86, nose: 0.1, tail: 0.08, hl: 'square', st: 'vert', box: true, cap: true, p3: true, bz: -0.34, zf: 0.55 },
  micro: { L: 2.98, W: 0.67, hr: 1.32, hh: 0.73, hb: 0.86, fa: 0.53, ra: 0.62, dA: 0.82, dB: 1.07, eC: 0.85, eD: 0.46, yD: 0.74, wr: 0.262, y0: 0.17, tw: 0.72, nose: 0.3, tail: 0.3, hl: 'round', st: 'round', cap: true, p3: true, bz: -0.27, zf: 0.55 },
  compatta: { L: 4.28, W: 0.9, hr: 1.46, hh: 0.83, hb: 0.97, fa: 0.86, ra: 0.79, dA: 1.13, dB: 2.08, eC: 0.55, eD: 0.17, yD: 1, wr: 0.318, y0: 0.16, tw: 0.72, nose: 0.2, tail: 0.16, hl: 'wedge', st: 'wide', bz: -0.15, zf: 0.88, zd: -1.33 },
  berlina: { L: 4.6, W: 0.9, hr: 1.44, hh: 0.81, hb: 0.96, fa: 0.88, ra: 1.02, dA: 1.16, dB: 2.09, eC: 1.27, eD: 0.55, yD: 1.02, wr: 0.322, y0: 0.16, tw: 0.7, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', bz: -0.06, zf: 1.02, zd: -1.02 },
  vecchia: { L: 4.18, W: 0.81, hr: 1.41, hh: 0.84, hb: 0.93, fa: 0.7, ra: 1, dA: 1.17, dB: 1.65, eC: 1.34, eD: 0.98, yD: 0.93, wr: 0.29, y0: 0.2, tw: 0.82, nose: 0.1, tail: 0.08, hl: 'square', st: 'wide', box: true, cap: true, bz: -0.05, zf: 0.8, zd: -0.93 },
  lusso: { L: 5.08, W: 0.945, hr: 1.485, hh: 0.86, hb: 1, fa: 0.86, ra: 1.19, dA: 1.48, dB: 2.46, eC: 1.49, eD: 0.58, yD: 1.04, wr: 0.355, y0: 0.15, tw: 0.68, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', bz: -0.12, zf: 0.94, zd: -1.13 },
  coupe: { L: 4.58, W: 0.92, hr: 1.375, hh: 0.74, hb: 0.96, fa: 0.73, ra: 1.07, dA: 1.39, dB: 2.2, eC: 1.4, eD: 0.62, yD: 1.04, wr: 0.338, y0: 0.13, tw: 0.67, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', p3: true, bz: -0.46, zf: 0.84 },
  sport: { L: 4.46, W: 0.91, hr: 1.3, hh: 0.6, hb: 0.9, fa: 1.04, ra: 0.97, dA: 1.49, dB: 2.15, eC: 1.6, eD: 0.8, yD: 0.88, wr: 0.343, y0: 0.12, tw: 0.66, nose: 0.12, tail: 0.1, hl: 'slim', st: 'wide', p3: true, bz: -0.5, zf: 0.66 },
  super: { L: 4.5, W: 0.97, hr: 1.165, hh: 0.46, hb: 0.86, fa: 1.07, ra: 0.81, dA: 1.19, dB: 2.04, eC: 1.58, eD: 0.36, yD: 0.89, wr: 0.345, y0: 0.11, nose: 0.1, tail: 0.06, hl: 'wedge', st: 'wide', tw: 0.62, hc: 0.78, p3: true, bz: -0.11, zf: 0.76 },
  muscle: { L: 4.78, W: 0.955, hr: 1.38, hh: 0.83, hb: 0.98, fa: 0.92, ra: 1.14, dA: 1.72, dB: 2.42, eC: 1.5, eD: 0.55, yD: 1.05, wr: 0.355, y0: 0.15, tw: 0.7, nose: 0.1, tail: 0.1, hl: 'square', st: 'wide', box: true, p3: true, bz: -0.51, zf: 0.55 },
  monovolume: { L: 4.3, W: 0.9, hr: 1.64, hh: 0.94, hb: 1.05, fa: 0.84, ra: 0.77, dA: 1, dB: 1.98, eC: 0.44, eD: 0.12, yD: 1.06, wr: 0.32, y0: 0.18, tw: 0.72, nose: 0.2, tail: 0.16, hl: 'wedge', st: 'vert', bz: -0.2, zf: 0.82, zd: -1.22 },
  suv: { L: 4.42, W: 0.915, hr: 1.64, hh: 0.99, hb: 1.11, fa: 0.88, ra: 0.88, dA: 1.19, dB: 2.13, eC: 0.67, eD: 0.15, yD: 1.12, wr: 0.348, y0: 0.21, tw: 0.72, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', clad: true, rails: true, bz: -0.11, zf: 0.9, zd: -1.32 },
  suvxl: { L: 4.86, W: 0.985, hr: 1.78, hh: 1.1, hb: 1.21, fa: 0.88, ra: 1.06, dA: 1.36, dB: 2.23, eC: 0.43, eD: 0.12, yD: 1.22, wr: 0.39, y0: 0.24, tw: 0.78, nose: 0.14, tail: 0.12, hl: 'slim', st: 'vert', sqr: true, bz: -0.09, zf: 0.95, zd: -1.16 },
  fuoristrada: { L: 3.9, W: 0.83, hr: 1.8, hh: 1.08, hb: 1.15, fa: 0.72, ra: 0.74, dA: 1.16, dB: 1.46, eC: 0.27, eD: 0.21, yD: 1.16, wr: 0.38, y0: 0.33, tw: 0.92, nose: 0.06, tail: 0.04, hl: 'round', st: 'vert', box: true, clad: true, spare: true, p3: true, bz: -0.21, zf: 0.71 },
  station: { L: 4.74, W: 0.905, hr: 1.475, hh: 0.82, hb: 0.97, fa: 0.88, ra: 1.14, dA: 1.16, dB: 2.14, eC: 0.61, eD: 0.16, yD: 1.01, wr: 0.322, y0: 0.16, tw: 0.72, nose: 0.2, tail: 0.16, hl: 'slim', st: 'vert', rails: true, bz: -0.01, zf: 1.09, zd: -1.02 },
  giardinetta: { L: 4.26, W: 0.81, hr: 1.42, hh: 0.84, hb: 0.93, fa: 0.7, ra: 1.08, dA: 1.17, dB: 1.66, eC: 0.32, eD: 0.1, yD: 0.94, wr: 0.29, y0: 0.2, tw: 0.84, nose: 0.1, tail: 0.08, hl: 'square', st: 'vert', box: true, cap: true, bz: -0.01, zf: 0.84, zd: -0.89 },
  pickup: { L: 5.22, W: 0.935, hr: 1.8, hh: 1.1, hb: 1.19, fa: 0.92, ra: 1.16, dA: 1.34, dB: 2.02, eC: 1.72, eD: 1.6, yD: 1.22, wr: 0.388, y0: 0.29, tw: 0.8, nose: 0.12, tail: 0.04, hl: 'slim', st: 'vert', bed: 0.46, clad: true, doppia: true, bz: 0.17, zf: 1.13, zd: -0.73 },
  pickup1: { L: 5, W: 0.9, hr: 1.66, hh: 1, hb: 1.1, fa: 0.86, ra: 1.1, dA: 1.2, dB: 1.72, eC: 2.36, eD: 2.24, yD: 1.14, wr: 0.36, y0: 0.28, tw: 0.82, nose: 0.1, tail: 0.04, hl: 'square', st: 'vert', bed: 0.44, box: true, cap: true, bz: -0.02, zf: 1.13 },
  formica: { L: 3.42, W: 0.71, hr: 1.76, hh: 1, hb: 1.08, fa: 0.7, ra: 0.9, dA: 0.2, dB: 0.64, eC: 1.98, eD: 1.9, yD: 0.96, wr: 0.27, y0: 0.24, tw: 0.9, nose: 0.3, tail: 0.03, hl: 'round', st: 'vert', bed: 0.3, box: true, cap: true, bz: 0.35, zf: 1.24 },
  furgone: { L: 4.98, W: 0.985, hr: 2.1, hh: 1.1, hb: 1.18, fa: 0.92, ra: 1.01, dA: 0.62, dB: 1.42, eC: 0.08, eD: 0.06, yD: 1.18, wr: 0.345, y0: 0.19, tw: 0.9, nose: 0.18, tail: 0.05, hl: 'wedge', st: 'vert', van: true, panel: true, cap: true, bz: 0.57, zf: 1.55 },
  pulmino: { L: 4.98, W: 0.985, hr: 2.1, hh: 1.1, hb: 1.18, fa: 0.92, ra: 1.01, dA: 0.62, dB: 1.42, eC: 0.1, eD: 0.06, yD: 1.18, wr: 0.345, y0: 0.19, tw: 0.9, nose: 0.18, tail: 0.05, hl: 'wedge', st: 'vert', van: true, cap: true, bz: 0.57, zf: 1.55 },
  camion: { L: 7.2, W: 1.14, hr: 2.56, hh: 1.5, hb: 1.62, fa: 1.2, ra: 1.7, dA: 0.215, dB: 0.47, eC: 5.3, eD: 5.22, yD: 1.14, wr: 0.46, y0: 0.42, tw: 0.9, nose: 0.5, tail: 0.03, hl: 'square', st: 'vert', bed: 0.1, cargo: 3.3, box: true, cap: true, bz: 2.02, zf: 3.27 },
  corriera: { L: 10.4, W: 1.24, hr: 3.02, hh: 1.3, hb: 1.42, fa: 2.3, ra: 2.9, dA: 0.1, dB: 0.29, eC: 0.1, eD: 0.06, yD: 1.42, wr: 0.48, y0: 0.34, tw: 0.92, nose: 0.5, tail: 0.1, hl: 'square', st: 'vert', van: true, bus: true, box: true, cap: true, bz: 4.112, zf: 4.98 },
  // (gt64) forme disegnate a parte (tools/auto.py → data/auto.bin, js/auto.js): questi numeri restano la misura di tutto; se il file manca le fa il generatore
  // bz, zf, zd: piani delle portiere (fra le due, davanti, dietro) quando non sono quelli calcolati
  utilitaria: { L: 4.02, W: 0.865, hh: 0.86, hb: 0.98, hr: 1.47, dA: 1.0, dB: 1.8, eC: 0.46, eD: 0.1, yD: 1.02, fa: 0.75, ra: 0.69, wr: 0.31, y0: 0.17, tw: 0.72, nose: 0.18, tail: 0.16, bz: -0.29, zf: 0.79, zd: -1.27, hl: 'wedge', st: 'wide' },
  // (gt65) piccole di città. p3: due porte sole (di lato, dietro, vetri fissi)
  citycar: { L: 3.65, W: 0.82, hh: 0.93, hb: 0.99, hr: 1.56, dA: 0.97, dB: 1.92, eC: 0.33, eD: 0.1, yD: 0.98, fa: 0.76, ra: 0.57, wr: 0.285, y0: 0.18, tw: 0.8, nose: 0.2, tail: 0.16, bz: -0.315, zf: 0.7, zd: -1.16, hl: 'wedge', st: 'vert' },
  morbida: { L: 3.99, W: 0.85, hh: 0.87, hb: 1, hr: 1.5, dA: 1.11, dB: 2, eC: 0.53, eD: 0.13, yD: 1.02, fa: 0.84, ra: 0.66, wr: 0.302, y0: 0.18, tw: 0.72, nose: 0.2, tail: 0.16, bz: -0.185, zf: 0.72, zd: -1.2, hl: 'wedge', st: 'vert' },
  moderna: { L: 4.05, W: 0.875, hh: 0.85, hb: 0.97, hr: 1.43, dA: 1.02, dB: 1.95, eC: 0.55, eD: 0.15, yD: 0.99, fa: 0.83, ra: 0.66, wr: 0.32, y0: 0.155, tw: 0.7, nose: 0.2, tail: 0.16, bz: -0.135, zf: 0.77, zd: -1.27, hl: 'wedge', st: 'wide' },
  economica: { L: 4.05, W: 0.87, hh: 0.91, hb: 1, hr: 1.535, dA: 1.08, dB: 1.91, eC: 0.56, eD: 0.13, yD: 1.02, fa: 0.82, ra: 0.65, wr: 0.308, y0: 0.19, tw: 0.76, nose: 0.2, tail: 0.16, bz: -0.145, zf: 0.82, zd: -1.235, hl: 'square', st: 'wide' },
  // (gt66) da sogno (due porte, motore dietro i sedili) ed elettriche
  centrale: { L: 4.55, W: 0.97, hr: 1.205, hh: 0.5, hb: 0.84, fa: 1.12, ra: 0.79, dA: 1.23, dB: 2.05, eC: 1.64, eD: 0.9, yD: 0.9, wr: 0.343, y0: 0.11, nose: 0.12, tail: 0.08, hl: 'slim', st: 'round', tw: 0.62, hc: 0.79, p3: true, bz: -0.125, zf: 0.73 },
  elettrica: { L: 4.72, W: 0.925, hr: 1.44, hh: 0.74, hb: 0.98, fa: 0.83, ra: 1, dA: 1.2, dB: 2.12, eC: 1.46, eD: 0.47, yD: 1.03, wr: 0.342, y0: 0.14, tw: 0.66, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', bz: -0.04, zf: 1.04, zd: -1.08 },
  goccia: { L: 4.65, W: 0.93, hr: 1.47, hh: 0.72, hb: 0.98, fa: 0.84, ra: 0.9, dA: 1.06, dB: 1.98, eC: 1.75, eD: 0.28, yD: 1.02, wr: 0.355, y0: 0.14, tw: 0.64, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', bz: -0.015, zf: 1.05 },
  // (gt67) compatte e di pregio
  popolare: { L: 4.36, W: 0.9, hr: 1.49, hh: 0.87, hb: 1, fa: 0.9, ra: 0.82, dA: 1.15, dB: 2.1, eC: 0.59, eD: 0.16, yD: 1.04, wr: 0.318, y0: 0.17, tw: 0.7, nose: 0.2, tail: 0.16, hl: 'wedge', st: 'wide', bz: -0.14, zf: 0.88 },
  nervosa: { L: 4.33, W: 0.895, hr: 1.465, hh: 0.86, hb: 1, fa: 0.9, ra: 0.8, dA: 1.14, dB: 2.08, eC: 0.64, eD: 0.15, yD: 1.05, wr: 0.32, y0: 0.15, tw: 0.68, nose: 0.2, tail: 0.16, hl: 'wedge', st: 'wide', bz: -0.135, zf: 0.87 },
  signora: { L: 4.66, W: 0.91, hr: 1.435, hh: 0.8, hb: 0.96, fa: 0.745, ra: 1.1, dA: 1.35, dB: 2.35, eC: 1.31, eD: 0.55, yD: 1.03, wr: 0.33, y0: 0.145, tw: 0.68, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', bz: -0.19, zf: 0.86 },
  falo: { L: 4.36, W: 0.91, hr: 1.485, hh: 0.87, hb: 1.03, fa: 0.9, ra: 0.81, dA: 0.96, dB: 1.97, eC: 0.57, eD: 0.16, yD: 1.12, wr: 0.32, y0: 0.155, tw: 0.68, nose: 0.22, tail: 0.14, hl: 'wedge', st: 'wide', bz: -0.08, zf: 0.88 },
  cerotti: { L: 3.96, W: 0.87, hr: 1.47, hh: 0.89, hb: 0.99, fa: 0.78, ra: 0.64, dA: 0.91, dB: 1.7, eC: 0.58, eD: 0.22, yD: 1.06, wr: 0.305, y0: 0.165, tw: 0.73, nose: 0.16, tail: 0.36, hl: 'oval', st: 'wide', bz: -0.08, zf: 0.82 },
  // (gt67) SUV e furgoncini
  crosst: { L: 4.2, W: 0.895, hr: 1.59, hh: 0.96, hb: 1.08, fa: 0.86, ra: 0.77, dA: 1.11, dB: 2.02, eC: 0.71, eD: 0.15, yD: 1.1, wr: 0.337, y0: 0.2, tw: 0.7, nose: 0.2, tail: 0.16, hl: 'oval', st: 'wide', clad: true, bz: -0.14, zf: 0.82 },
  crossq: { L: 4.24, W: 0.9, hr: 1.685, hh: 1.03, hb: 1.12, fa: 0.82, ra: 0.83, dA: 1.17, dB: 1.76, eC: 0.27, eD: 0.1, yD: 1.14, wr: 0.345, y0: 0.22, tw: 0.82, nose: 0.12, tail: 0.1, hl: 'square', st: 'vert', clad: true, bz: -0.1, zf: 0.83, zd: -1.14 },
  furgoncino: { L: 4.4, W: 0.915, hr: 1.835, hh: 1, hb: 1.1, fa: 0.8, ra: 0.86, dA: 0.97, dB: 1.9, eC: 0.16, eD: 0.06, yD: 1.1, wr: 0.317, y0: 0.19, tw: 0.86, nose: 0.2, tail: 0.06, hl: 'wedge', st: 'vert', van: true, panel: true, cap: true, bz: 0.08, zf: 0.98 },
  // (gt68) piccole e utilitarie. sola: una ruota sola davanti, in mezzo: per il gioco sono due mezze ruote affiancate, che girano e sterzano come le altre quattro
  elegante: { L: 3.84, W: 0.84, hr: 1.515, hh: 0.88, hb: 0.98, fa: 0.81, ra: 0.64, dA: 1.02, dB: 1.94, eC: 0.55, eD: 0.13, yD: 1, wr: 0.292, y0: 0.17, tw: 0.7, nose: 0.2, tail: 0.16, hl: 'oval', st: 'vert', bz: -0.2, zf: 0.74 },
  ovetto: { L: 3.48, W: 0.8, hr: 1.43, hh: 0.8, hb: 0.92, fa: 0.64, ra: 0.53, dA: 0.82, dB: 1.69, eC: 0.44, eD: 0.1, yD: 0.94, wr: 0.268, y0: 0.18, tw: 0.72, nose: 0.26, tail: 0.24, hl: 'round', st: 'round', cap: true, p3: true, bz: -0.38, zf: 0.75 },
  duepos: { L: 2.78, W: 0.79, hr: 1.53, hh: 0.88, hb: 0.96, fa: 0.49, ra: 0.46, dA: 0.55, dB: 1.25, eC: 0.19, eD: 0.08, yD: 0.98, wr: 0.288, y0: 0.18, tw: 0.76, nose: 0.2, tail: 0.12, hl: 'oval', st: 'vert', p3: true, bz: -0.23, zf: 0.57 },
  inglesina: { L: 3.84, W: 0.865, hr: 1.42, hh: 0.86, hb: 0.95, fa: 0.76, ra: 0.58, dA: 1.07, dB: 1.71, eC: 0.4, eD: 0.12, yD: 0.98, wr: 0.31, y0: 0.15, tw: 0.78, nose: 0.2, tail: 0.16, hl: 'oval', st: 'vert', clad: true, p3: true, bz: -0.34, zf: 0.73 },
  mensola: { L: 4, W: 0.935, hr: 1.67, hh: 0.9, hb: 0.99, fa: 0.76, ra: 0.57, dA: 0.88, dB: 1.77, eC: 0.34, eD: 0.1, yD: 1, wr: 0.308, y0: 0.18, tw: 0.86, nose: 0.2, tail: 0.16, hl: 'oval', st: 'vert', cap: true, bz: -0.18, zf: 0.85, zd: -1.1 },
  treruote: { L: 2.9, W: 0.66, hr: 1.62, hh: 0.92, hb: 1, fa: 0.38, ra: 0.62, dA: 0.22, dB: 0.52, eC: 1.62, eD: 1.55, yD: 0.92, wr: 0.225, y0: 0.22, tw: 0.88, nose: 0.3, tail: 0.03, hl: 'round', st: 'vert', bed: 0.28, box: true, cap: true, bz: 0.17, zf: 0.71, sola: true },
  // (gt68) berline e familiari, e la compatta da rally d'epoca
  signorina: { L: 4.3, W: 0.89, hr: 1.435, hh: 0.81, hb: 0.96, fa: 0.84, ra: 0.77, dA: 1.18, dB: 2.14, eC: 0.66, eD: 0.16, yD: 1.01, wr: 0.32, y0: 0.15, tw: 0.68, nose: 0.2, tail: 0.16, hl: 'wedge', st: 'wide', bz: -0.19, zf: 0.85, zd: -1.42 },
  popolare_f: { L: 4.57, W: 0.9, hr: 1.51, hh: 0.87, hb: 1, fa: 0.9, ra: 1.03, dA: 1.15, dB: 2.14, eC: 0.5, eD: 0.14, yD: 1.03, wr: 0.318, y0: 0.17, tw: 0.74, nose: 0.2, tail: 0.16, hl: 'wedge', st: 'vert', rails: true, bz: -0.035, zf: 0.99, zd: -1.15 },
  signora_f: { L: 4.7, W: 0.91, hr: 1.455, hh: 0.8, hb: 0.96, fa: 0.745, ra: 1.14, dA: 1.35, dB: 2.4, eC: 0.65, eD: 0.16, yD: 1.01, wr: 0.33, y0: 0.145, tw: 0.7, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', rails: true, bz: -0.17, zf: 0.88, zd: -1.09 },
  prova: { L: 3.9, W: 0.87, hr: 1.37, hh: 0.84, hb: 0.9, fa: 0.91, ra: 0.51, dA: 1.1, dB: 1.74, eC: 0.68, eD: 0.1, yD: 0.9, wr: 0.31, y0: 0.16, tw: 0.8, nose: 0.08, tail: 0.08, hl: 'round', st: 'wide', box: true, bz: -0.15, zf: 0.65, zd: -1 },
  // (gt69) sportive, da sogno e scoperte (aperta: niente tetto, si vede l'abitacolo), SUV e mezzi da lavoro. doppia: quattro porte e il cassone
  gtlunga: { L: 4.63, W: 0.97, hr: 1.275, hh: 0.6, hb: 0.93, fa: 0.99, ra: 0.93, dA: 1.88, dB: 2.54, eC: 1.37, eD: 0.53, yD: 1, wr: 0.35, y0: 0.12, tw: 0.64, nose: 0.14, tail: 0.1, hl: 'slim', st: 'wide', p3: true, bz: -0.665, zf: 0.32 },
  suvcuneo: { L: 5.06, W: 1, hr: 1.635, hh: 0.95, hb: 1.15, fa: 0.97, ra: 1.1, dA: 1.55, dB: 2.42, eC: 1.35, eD: 0.42, yD: 1.2, wr: 0.39, y0: 0.17, tw: 0.66, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', clad: true, bz: -0.13, zf: 0.86, zd: -1.28 },
  iper: { L: 4.6, W: 1.02, hr: 1.185, hh: 0.5, hb: 0.85, fa: 1.02, ra: 0.82, dA: 1.25, dB: 2.02, eC: 1.75, eD: 0.75, yD: 0.92, wr: 0.36, y0: 0.1, tw: 0.6, nose: 0.12, tail: 0.08, hc: 0.79, hl: 'slim', st: 'wide', p3: true, bz: -0.08, zf: 0.84 },
  scoperta: { L: 3.98, W: 0.87, hr: 1.23, hh: 0.66, hb: 0.87, fa: 0.8, ra: 0.86, dA: 1.46, dB: 1.86, eC: 1.35, eD: 0.8, yD: 0.9, wr: 0.31, y0: 0.14, tw: 0.74, nose: 0.16, tail: 0.14, hl: 'slim', st: 'round', aperta: true, p3: true, bz: -0.43, zf: 0.41 },
  spider: { L: 4.15, W: 0.81, hr: 1.25, hh: 0.64, hb: 0.8, fa: 0.87, ra: 1.03, dA: 1.55, dB: 1.85, eC: 1.45, eD: 0.95, yD: 0.8, wr: 0.3, y0: 0.16, tw: 0.78, nose: 0.2, tail: 0.18, hl: 'round', st: 'wide', cap: true, aperta: true, p3: true, bz: -0.425, zf: 0.41 },
  elettrica_a: { L: 4.76, W: 0.955, hr: 1.625, hh: 0.9, hb: 1.09, fa: 0.84, ra: 1.03, dA: 1.2, dB: 2.1, eC: 1.02, eD: 0.32, yD: 1.2, wr: 0.36, y0: 0.18, tw: 0.66, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', clad: true, bz: -0.02, zf: 1.06, zd: -1.08 },
  suvp: { L: 4.66, W: 0.945, hr: 1.68, hh: 1.03, hb: 1.14, fa: 0.82, ra: 1.03, dA: 1.31, dB: 2.29, eC: 0.66, eD: 0.14, yD: 1.17, wr: 0.36, y0: 0.2, tw: 0.7, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', clad: true, rails: true, bz: -0.13, zf: 0.9, zd: -1.16 },
  suvtaglio: { L: 4.37, W: 0.945, hr: 1.63, hh: 1.02, hb: 1.17, fa: 0.88, ra: 0.83, dA: 1.18, dB: 2.09, eC: 0.49, eD: 0.13, yD: 1.2, wr: 0.365, y0: 0.21, tw: 0.7, nose: 0.2, tail: 0.16, hl: 'slim', st: 'wide', clad: true, sqr: true, bz: -0.135, zf: 0.86, zd: -1.2 },
  armadio: { L: 4.6, W: 0.89, hr: 1.95, hh: 1.17, hb: 1.25, fa: 0.8, ra: 0.95, dA: 1.26, dB: 1.58, eC: 0.31, eD: 0.25, yD: 1.26, wr: 0.395, y0: 0.27, tw: 0.93, nose: 0.05, tail: 0.04, hl: 'slim', st: 'vert', box: true, clad: true, spare: true, bz: -0.06, zf: 0.92, zd: -0.93 },
  furgoncino_c: { L: 4.4, W: 0.915, hr: 1.835, hh: 1, hb: 1.1, fa: 0.8, ra: 0.86, dA: 0.97, dB: 1.9, eC: 0.19, eD: 0.06, yD: 1.1, wr: 0.317, y0: 0.18, tw: 0.86, nose: 0.2, tail: 0.06, hl: 'wedge', st: 'vert', van: true, rails: true, bz: 0.08, zf: 0.98 },
  cassonato: { L: 5.6, W: 1, hr: 2.2, hh: 1.1, hb: 1.3, fa: 1, ra: 1.25, dA: 0.8, dB: 1.5, eC: 3.4, eD: 3.3, yD: 1.3, wr: 0.348, y0: 0.26, tw: 0.88, nose: 0.2, tail: 0.03, hl: 'square', st: 'vert', bed: 0.4, box: true, cap: true, bz: 0.7, zf: 1.7 },
};
// due ruote: k tipo (scooter, vintage = scooter a marce, maxi, naked, sport, enduro); W semilarghezza (manubrio)
const TWO = {
  scooter50: { k: 'scooter', L: 1.76, W: 0.33, hr: 1.16, wr: 0.22, fa: 0.3, ra: 0.36, two: true },
  vintage: { k: 'vintage', L: 1.8, W: 0.33, hr: 1.16, wr: 0.22, fa: 0.3, ra: 0.36, two: true },
  maxi: { k: 'maxi', L: 2.18, W: 0.38, hr: 1.42, wr: 0.3, fa: 0.36, ra: 0.44, two: true },
  naked: { k: 'naked', L: 2.1, W: 0.38, hr: 1.12, wr: 0.32, fa: 0.36, ra: 0.36, two: true },
  sportm: { k: 'sport', L: 2.06, W: 0.34, hr: 1.1, wr: 0.31, fa: 0.34, ra: 0.33, two: true },   // sportm: col nome 'sport' copriva la forma della Lampo (auto)
  enduro: { k: 'enduro', L: 2.2, W: 0.42, hr: 1.26, wr: 0.36, fa: 0.33, ra: 0.36, two: true },
  // biciclette (gt46, js/bikes.js): k city, road, mtb
  citta: { k: 'city', L: 1.8, W: 0.32, hr: 1.1, wr: 0.35, fa: 0.35, ra: 0.35, two: true, bici: true },
  corsa: { k: 'road', L: 1.68, W: 0.23, hr: 0.98, wr: 0.34, fa: 0.34, ra: 0.34, two: true, bici: true },
  mtb: { k: 'mtb', L: 1.86, W: 0.36, hr: 1.02, wr: 0.36, fa: 0.36, ra: 0.36, two: true, bici: true },
};
Object.assign(SHAPES, TWO);
for (const [k, P] of Object.entries(BOAT_SHAPES)) SHAPES['b_' + k] = P;   // barche e idrovolante (js/boats.js)
Object.assign(SHAPES, AIR_SHAPES);   // aerei ed elicotteri (gt59, js/aerei.js)
const GEARS5 = [3.55, 2.05, 1.38, 1.03, 0.82];
// ---- catalogo. k chiave, n nome, d descrizione, s forma, w rarità in sosta, tw rarità nel traffico, poi le prestazioni:
// m massa, tq coppia (1 = Maestrale GT), mu tenuta, br freni, h baricentro, fin rapporto finale; col = livrea fissa
// (gt65) campi delle auto disegnate, tutti facoltativi: casa chi la fa (il nome si legge solo al concessionario), gen genere (piccola, classica,
// famiglia, premium, suv, sportiva, super, elettrica, lavoro, servizio), mod nome della forma nel file se diverso da s, pal tavolozza di
// js/tinte.js, con (gt66) di chi prende il posto per strada (gt67: anche da più chiavi, { chiave: [w, tw] }, e allora w e tw sono la somma), zo peso per zona della città (si userà con l'ultima sezione, vedi table), tr trazione ('int', 'post'; se manca davanti), mot
// motore ('post', 'cen': js/damage.js), cyl cilindri, voce ('gasolio'; elettriche: 'doppia', 'futura', js/audio.js), ev motore elettrico { T coppia Nm, P potenza kW }, vl velocità limitata (km/h),
// lento non tiene il passo delle strade veloci (js/traffic.js), rl zona rossa, cx aria (al posto del numero fisso per forma). fin e cx sono calcolati per avere la punta e lo scatto voluti: non si arrotondano
// (gt72) mo: quanto la scocca è più (oltre 1) o meno morbida di quel che dicono peso, gomme, cavalli e altezza (js/molle.js); si vede e basta, la guida non cambia
export const VEHICLES = [
  { k: 'maestrale', n: 'Maestrale GT', d: 'berlina sportiva', hero: true, w: 0, tw: 0, m: 1280, tq: 1, mu: 1.38, val: 38000 },
  { k: 'pulce', n: 'Procione', casa: 'Fiaccola', d: 'citycar a cinque porte', s: 'citycar', gen: 'piccola', w: 6.375, tw: 6.46, m: 950, tq: 0.3, mu: 1.0, br: 0.8, val: 6000, pal: 'piccole' },
  { k: 'biglia', n: 'Cinquantina', casa: 'Fiaccola', d: 'piccola tonda a tre porte', s: 'mini', gen: 'piccola', w: 2.55, tw: 2.57, m: 1060, tq: 0.38, mu: 1.08, br: 0.85, val: 9000, pal: 'pastello', bic: 6 },
  { k: 'scatolina', n: 'Scatolina', casa: 'Fiaccola', d: 'vecchia utilitaria', s: 'scatola', gen: 'classica', w: 1.2, tw: 0.62, zo: { colline: 2.6 }, m: 760, tq: 0.19, mu: 0.88, br: 0.6, old: 0.5, g5: true, fin: 4.18, val: 900, pal: 'spente' },
  { k: 'ranocchia', n: 'Ranocchia', casa: 'Fiaccola', d: 'microvettura d\'epoca', s: 'micro', gen: 'classica', w: 0.3, tw: 0.16, m: 560, tq: 0.115, mu: 0.84, br: 0.5, old: 0.25, g5: true, fin: 4.6, tr: 'post', mot: 'post', cyl: 2, val: 3500, pal: 'epoca' },
  { k: 'libeccio', n: 'Libeccio', casa: 'WurstMobil', d: 'compatta', s: 'compatta', gen: 'famiglia', w: 4.01, tw: 3.14, m: 1250, tq: 0.5, mu: 1.12, br: 0.9, val: 14000, pal: 'base' },
  { k: 'libeccio_c', n: 'Libeccio Burrasca', casa: 'WurstMobil', d: 'compatta sportiva', s: 'compatta', mod: 'libeccio_c', o: { hr: 1.445, y0: 0.14, wr: 0.32, spoiler: 'roof' }, gen: 'sportiva', w: 0.92, tw: 0.75, m: 1310, tq: 0.92, mu: 1.32, br: 1.05, val: 29000, pal: 'vivaci' },
  { k: 'ponente', n: 'Ponente', casa: 'WurstMobil', d: 'berlina', s: 'berlina', gen: 'famiglia', w: 1.05, tw: 0.975, m: 1400, tq: 0.6, mu: 1.12, br: 0.92, val: 17000, pal: 'base' },
  { k: 'corallo', n: 'Corallo 1300', casa: 'Fiaccola', d: 'vecchia berlina', s: 'vecchia', gen: 'classica', w: 0.3775, tw: 0.17, m: 990, tq: 0.27, mu: 0.9, br: 0.62, old: 0.6, g5: true, tr: 'post', val: 1200, pal: 'spente' },
  { k: 'doge', n: 'Dogaressa', casa: 'Merceria', d: 'ammiraglia', s: 'lusso', gen: 'premium', w: 0.21, tw: 0.247, m: 1900, tq: 1.15, mu: 1.2, br: 1.05, mo: 1.25, fin: 4.22, tr: 'post', cyl: 8, val: 62000, sober: true, pal: 'scure' },
  { k: 'falesia', n: 'Falesia', casa: 'Bavarola', d: 'coupé', s: 'coupe', gen: 'sportiva', w: 0.305, tw: 0.22, m: 1350, tq: 0.85, mu: 1.28, br: 1.0, tr: 'post', val: 31000, pal: 'vivaci' },
  { k: 'lampo', n: 'Lampo', casa: 'Porchetta', d: 'sportiva col motore dietro', s: 'sport', gen: 'sportiva', w: 0.075, tw: 0.055, m: 1420, tq: 1.4, mu: 1.46, br: 1.2, tr: 'post', mot: 'post', cyl: 6, val: 85000, pal: 'vivaci' },
  { k: 'squalo', n: 'Squalo', casa: 'Lambrusca', d: 'supersportiva a cuneo', s: 'super', gen: 'super', w: 0.045, tw: 0.045, m: 1460, tq: 1.95, mu: 1.62, br: 1.4, h: 0.43, fin: 3.7, tr: 'int', mot: 'cen', cyl: 10, val: 240000, pal: 'acide' },
  { k: 'cinghiale', n: 'Cinghiale', casa: 'Guado', d: 'coupé muscolosa', s: 'muscle', o: { stripe2: '#f0f0ea' }, gen: 'sportiva', w: 0.06, tw: 0.045, m: 1720, tq: 1.6, mu: 1.14, br: 0.95, mo: 1.15, fin: 3.5, tr: 'post', cyl: 8, val: 48000, pal: 'vivaci', bic: 1 },
  { k: 'nido', n: 'Nido', casa: 'Rinaldo', d: 'monovolume', s: 'monovolume', gen: 'famiglia', w: 1.12, tw: 1.005, m: 1500, tq: 0.5, mu: 1.02, br: 0.88, h: 0.6, val: 15000, pal: 'base' },
  { k: 'colle', n: 'Colle', casa: 'Nespola', d: 'SUV medio', s: 'suv', gen: 'suv', w: 3.335, tw: 3.06, m: 1550, tq: 0.62, mu: 1.05, br: 0.92, h: 0.62, val: 24000, pal: 'base' },
  { k: 'beigua', n: 'Beigua', casa: 'Randagia', d: 'grande SUV', s: 'suvxl', gen: 'suv', w: 0.535, tw: 0.515, zo: { porto: 2 }, m: 2150, tq: 1.0, mu: 1.06, br: 1.0, mo: 1.1, h: 0.68, tr: 'int', cyl: 6, val: 58000, sober: true, pal: 'scure' },
  { k: 'camoscio', n: 'Camoscio', casa: 'Geppetto', d: 'vecchio fuoristrada', s: 'fuoristrada', gen: 'classica', w: 0.61, tw: 0.255, zo: { colline: 2.4 }, m: 1250, tq: 0.36, mu: 0.98, br: 0.7, h: 0.72, old: 0.35, g5: true, fin: 4.8, tr: 'int', val: 5500, pal: 'bosco' },
  { k: 'ponente_f', n: 'Ponente Familiare', casa: 'WurstMobil', d: 'familiare', s: 'station', gen: 'famiglia', w: 1.2, tw: 1.41, m: 1480, tq: 0.6, mu: 1.1, br: 0.92, val: 18500, pal: 'base' },
  { k: 'corallo_g', n: 'Corallo Giardinetta', casa: 'Fiaccola', d: 'vecchia familiare', s: 'giardinetta', gen: 'classica', w: 0.3, tw: 0.16, m: 1040, tq: 0.27, mu: 0.9, br: 0.62, old: 0.6, g5: true, tr: 'post', val: 1100, pal: 'spente' },
  { k: 'mulattiera', n: 'Mulattiera', casa: 'Guado', d: 'pick-up a doppia cabina', s: 'pickup', gen: 'lavoro', w: 0.63, tw: 0.74, zo: { colline: 2 }, m: 1950, tq: 0.72, mu: 1.0, br: 0.9, h: 0.66, tr: 'int', voce: 'gasolio', val: 30000, pal: 'fatica' },
  { k: 'mulattiera_l', n: 'Mulattiera Lavoro', casa: 'Guado', d: 'vecchio pick-up', s: 'pickup1', gen: 'lavoro', w: 0.305, tw: 0.37, zo: { colline: 2 }, m: 1600, tq: 0.42, mu: 0.94, br: 0.7, h: 0.64, old: 0.5, g5: true, fin: 4.5, tr: 'post', voce: 'gasolio', val: 4500, pal: 'fatica' },
  { k: 'formica', n: 'Formica', casa: 'Battigia', d: 'cassoncino da caruggi', s: 'formica', gen: 'lavoro', w: 0.675, tw: 1.04, zo: { centro: 1.6, colline: 1.8 }, m: 780, tq: 0.15, mu: 0.88, br: 0.55, h: 0.62, old: 0.3, g5: true, fin: 4.9, tr: 'post', cyl: 2, val: 2500, pal: 'chiare' },
  { k: 'mulo', n: 'Mulo', casa: 'Fiaccola', d: 'furgone', s: 'furgone', gen: 'lavoro', w: 1.6, tw: 1.77, m: 1900, tq: 0.5, mu: 0.95, br: 0.85, h: 0.8, voce: 'gasolio', val: 16000, pal: 'chiare' },
  { k: 'mulo_c', n: 'Mulo Combi', casa: 'Fiaccola', d: 'pulmino', s: 'pulmino', gen: 'lavoro', w: 0.305, tw: 0.37, m: 2000, tq: 0.52, mu: 0.95, br: 0.85, h: 0.8, voce: 'gasolio', val: 19000, pal: 'chiare' },
  // scooter e moto (massa compreso chi guida; vmax velocità massima in m/s, cvt cambio automatico a variatore)
  { k: 'zanzara', n: 'Zanzara 50', d: 'scooter cinquantino', s: 'scooter50', w: 4, tw: 4, m: 165, vmax: 13.5, acc: 2.2, cvt: true, mu: 1.0, br: 0.8, val: 1500, cyl: 1, rpm: 8500 },
  { k: 'cicala', n: 'Cicala 125', d: 'vecchio scooter a marce', s: 'vintage', w: 2, tw: 1.6, m: 180, vmax: 24, acc: 3.6, gears: [2.9, 1.9, 1.35, 1.0], mu: 0.95, br: 0.7, old: 0.4, val: 2500, cyl: 1, rpm: 6500 },
  { k: 'gabbiano', n: 'Gabbiano 300', d: 'scooterone', s: 'maxi', w: 4, tw: 4.5, m: 255, vmax: 35, acc: 4.2, cvt: true, mu: 1.1, br: 0.95, val: 6500, cyl: 1, rpm: 8000, sober: true },
  { k: 'falco', n: 'Falco 700', d: 'moto naked', s: 'naked', w: 1.2, tw: 1.2, m: 270, vmax: 58, acc: 8.5, gears: [2.7, 1.95, 1.55, 1.3, 1.13, 1.0], mu: 1.25, br: 1.2, val: 9000, cyl: 2, rpm: 9500, vivid: true },
  { k: 'saetta', n: 'Saetta R', d: 'moto sportiva', s: 'sportm', w: 0.5, tw: 0.5, m: 275, vmax: 79, acc: 9.5, gears: [2.6, 1.95, 1.6, 1.36, 1.2, 1.08], mu: 1.4, br: 1.35, val: 21000, cyl: 4, rpm: 13500, vivid: true },
  { k: 'stambecco', n: 'Stambecco', d: 'moto da enduro', s: 'enduro', w: 0.8, tw: 0.6, m: 230, vmax: 41, acc: 7, gears: [3.0, 2.15, 1.65, 1.32, 1.12, 1.0], mu: 1.05, br: 1.0, h: 0.6, val: 7000, cyl: 1, rpm: 9000, vivid: true },
  // biciclette (gt46): niente motore, le gambe. watt potenza di chi pedala, fmax spinta massima (N), vmax solo indicativa
  { k: 'bici', n: 'Bicicletta', d: 'bici da città', s: 'citta', w: 0, tw: 1.6, m: 98, bici: true, watt: 300, fmax: 260, vmax: 9, mu: 1.0, br: 0.75, val: 300, pale: true },
  { k: 'bici_corsa', n: 'Bici da corsa', d: 'bicicletta da strada', s: 'corsa', w: 0, tw: 0.9, m: 88, bici: true, watt: 420, fmax: 300, vmax: 12.5, mu: 1.05, br: 0.85, val: 1800, vivid: true },
  { k: 'mtb', n: 'Mountain bike', d: 'bici da montagna', s: 'mtb', w: 0, tw: 0.7, m: 96, bici: true, watt: 360, fmax: 310, vmax: 10, mu: 1.1, br: 0.95, val: 900, vivid: true },
  // di servizio: solo nel traffico (l'ambulanza mai a caso: arriva solo quando serve, js/rescue.js)
  { k: 'taxi', n: 'Taxi', casa: 'WurstMobil', d: 'berlina da piazza', s: 'berlina', mod: 'taxi', o: { sign: '#f2c23a' }, gen: 'servizio', w: 0, tw: 0.8, m: 1420, tq: 0.62, mu: 1.12, br: 0.92, col: '#f4f4ef', val: 15000 },
  { k: 'volante', n: 'Volante', casa: 'WurstMobil', d: 'auto della polizia', s: 'berlina', mod: 'volante', o: { bar: true, stripe: '#1d4fa3', hr: 1.45 }, gen: 'servizio', w: 0, tw: 0.35, m: 1450, tq: 1.0, mu: 1.3, br: 1.1, col: '#f4f6f8', val: 30000, siren: 1 },
  { k: 'pattuglia', n: 'Pattuglia', casa: 'Nespola', d: 'SUV della polizia', s: 'suv', mod: 'pattuglia', o: { bar: true, stripe: '#1d4fa3' }, gen: 'servizio', w: 0, tw: 0.2, m: 1600, tq: 0.95, mu: 1.14, br: 1.0, h: 0.62, col: '#f4f6f8', val: 32000, siren: 1 },
  { k: 'ambulanza', n: 'Ambulanza', casa: 'Fiaccola', d: 'soccorso sanitario', s: 'furgone', mod: 'ambulanza', o: { bar: true, stripe: '#e8641b', L: 5.3, ra: 1.13, hr: 2.3, bz: 0.73, zf: 1.71 }, gen: 'servizio', w: 0, tw: 0, m: 2600, tq: 0.8, mu: 0.98, br: 0.95, h: 0.85, voce: 'gasolio', col: '#f6f6f2', val: 60000, siren: 2 },
  { k: 'autopompa', n: 'Autopompa', casa: 'Ivano', d: 'camion dei pompieri', s: 'camion', mod: 'autopompa', o: { bar: true, stripe: '#f2f2ee', cargoCol: '#b01818', cargo: 2.9, ladder: true }, gen: 'servizio', w: 0, tw: 0.12, m: 9000, tq: 2.6, mu: 0.9, br: 3.2, h: 1.1, fin: 6.2, tr: 'post', voce: 'gasolio', col: '#b01818', val: 120000, siren: 3, big: true },
  { k: 'autocarro', n: 'Autocarro', casa: 'Ivano', d: 'camion con cassone', s: 'camion', gen: 'lavoro', w: 0, tw: 0.9, m: 6000, tq: 1.5, mu: 0.88, br: 2.4, h: 1.15, fin: 6.4, tr: 'post', voce: 'gasolio', val: 35000, big: true, pale: true },
  // in mare (gt50, js/boats.js): mai in sosta né nel traffico di strada. vmax velocità massima (m/s), acc spunto (m/s²), turn
  // quanto gira col timone (rad/s), draft pescaggio; l'idrovolante: vr velocità di decollo, vcruise in volo, vstall
  { k: 'gozzo', n: 'Gozzo', d: 'barca di legno da pesca', s: 'b_gozzo', w: 0, tw: 0, m: 1100, vmax: 7.5, acc: 0.9, turn: 0.55, draft: 0.4, val: 9000, cyl: 1, rpm: 2600, boat: true },
  { k: 'delfino', n: 'Delfino', d: 'gommone col fuoribordo', s: 'b_gommone', w: 0, tw: 0, m: 700, vmax: 19, acc: 3.2, turn: 0.95, draft: 0.3, val: 22000, cyl: 4, rpm: 5800, boat: true, planing: true },
  { k: 'ricciola', n: 'Ricciola', d: 'motoscafo', s: 'b_motoscafo', w: 0, tw: 0, m: 1500, vmax: 22, acc: 3.0, turn: 0.8, draft: 0.35, val: 48000, cyl: 8, rpm: 5200, boat: true, planing: true },
  { k: 'cernia', n: 'Cernia', d: 'cabinato', s: 'b_cabinato', w: 0, tw: 0, m: 4500, vmax: 14, acc: 1.4, turn: 0.45, draft: 0.55, val: 120000, cyl: 6, rpm: 3400, boat: true },
  { k: 'murena', n: 'Murena', d: 'moto d\'acqua', s: 'b_acquascooter', w: 0, tw: 0, m: 380, vmax: 20, acc: 4.5, turn: 1.4, draft: 0.2, val: 14000, cyl: 3, rpm: 7500, boat: true, planing: true, jet: true },
  { k: 'albatro', n: 'Albatro', d: 'idrovolante', s: 'a_albatro', w: 0, tw: 0, m: 1300, vmax: 34, acc: 3.6, turn: 0.5, draft: 0.25, val: 180000, cyl: 9, rpm: 2700, plane: true, planing: true, volo: 'albatro' },
  { k: 'corriera', n: 'Corriera', casa: 'Ivano', d: 'autobus di linea', s: 'corriera', o: { stripe: '#1c7a5a' }, gen: 'servizio', w: 0, tw: 0.5, m: 11000, tq: 2.4, mu: 0.86, br: 3.6, h: 1.2, fin: 6.6, tr: 'post', voce: 'gasolio', col: '#eceee8', val: 90000, big: true },
  // velivoli (gt59): modelli in js/aerei.js, volo in js/volo.js (volo: la chiave della tabella VOLO). plane: tutto quello che vola
  // (salita, HUD, camera, suoni), air: sta a terra sulle ruote o sui pattini. Saetta, Gabbiano e Falco hanno la chiave con _a perché
  // quelle senza sono già di una moto e di due scooter, e i salvataggi le usano (AIR_VEH traduce)
  { k: 'rondine', n: 'Rondine', d: 'aereo da turismo', s: 'a_rondine', w: 0, tw: 0, m: 1050, val: 145000, cyl: 4, rpm: 2700, plane: true, air: true, volo: 'rondine', col0: 0x1f5fa8 },
  { k: 'saetta_a', n: 'Piroetta', d: 'aereo acrobatico', s: 'a_saetta', w: 0, tw: 0, m: 820, val: 310000, cyl: 6, rpm: 2900, plane: true, air: true, volo: 'saetta', col0: 0xc4281e },
  { k: 'gabbiano_a', n: 'Cormorano', d: 'bimotore da trasporto', s: 'a_gabbiano', w: 0, tw: 0, m: 5400, val: 1250000, cyl: 0, rpm: 2200, plane: true, air: true, volo: 'gabbiano', col0: 0x1e6f5c, big: true },
  { k: 'falco_a', n: 'Fionda', d: 'caccia a reazione', s: 'a_falco', w: 0, tw: 0, m: 9200, val: 9800000, cyl: 0, rpm: 12000, plane: true, air: true, volo: 'falco', col0: 0x8d9aa5, big: true },
  { k: 'libellula', n: 'Libellula', d: 'elicottero leggero', s: 'a_libellula', w: 0, tw: 0, m: 980, val: 420000, cyl: 0, rpm: 2700, plane: true, air: true, heli: true, volo: 'libellula', col0: 0xb52f25 },
  { k: 'calabrone', n: 'Calabrone', d: 'elicottero da soccorso', s: 'a_calabrone', w: 0, tw: 0, m: 6200, val: 5600000, cyl: 0, rpm: 2700, plane: true, air: true, heli: true, volo: 'calabrone', col0: 0xe0a51c, big: true },
  // (gt64) auto nuove: sempre in coda, l'indice di un veicolo entra nei colori e nei salvataggi di chi viene prima
  { k: 'maretta', n: 'Sagra', casa: 'Guado', d: 'utilitaria a cinque porte', s: 'utilitaria', gen: 'piccola', w: 3.9, tw: 3.937, m: 1120, tq: 0.41, mu: 1.07, br: 0.87, cyl: 3, val: 11500 },
  { k: 'maretta_s', n: 'Sagra Botti', casa: 'Guado', d: 'utilitaria sportiva', s: 'utilitaria', mod: 'utilitaria_s', o: { hr: 1.44, y0: 0.14, wr: 0.32, spoiler: 'roof' }, gen: 'sportiva', w: 0.8, tw: 0.8, m: 1190, tq: 0.76, mu: 1.28, br: 1.02, val: 22500, vivid: true, tettoNero: true },
  // (gt65) piccole di città. Rarità: le proporzioni sono quelle del catalogo, la somma delle piccole (e quella dei mezzi da lavoro) resta com'era
  { k: 'maretta_3', n: 'Sagra Tre Porte', casa: 'Guado', d: 'utilitaria a tre porte', s: 'utilitaria', mod: 'maretta_3', o: { p3: true, bz: -0.42 }, gen: 'piccola', w: 1.2, tw: 1.21, m: 1080, tq: 0.312, fin: 5.71, cx: 0.9, mu: 1.05, br: 0.85, val: 9500, pal: 'piccole' },
  { k: 'pulce_4', n: 'Procione Quattro Zampe', casa: 'Fiaccola', d: 'citycar a trazione integrale', s: 'citycar', mod: 'pulce_4', o: { y0: 0.235, hr: 1.615, wr: 0.305, clad: true, rails: true }, gen: 'piccola', w: 1.05, tw: 1.06, zo: { centro: 0.6, porto: 0.6, colline: 2.6 }, m: 1120, tq: 0.342, fin: 5.73, cx: 1.01, mu: 1, br: 0.82, tr: 'int', val: 10500, pal: 'bosco' },
  { k: 'virgola', n: 'Virgola', casa: 'Fiaccola', d: 'utilitaria a cinque porte', s: 'morbida', gen: 'piccola', w: 4.05, tw: 4.087, m: 1090, tq: 0.293, fin: 5.74, cx: 0.91, mu: 1.03, br: 0.84, val: 7000, pal: 'piccole' },
  { k: 'virgola_3', n: 'Virgola Tre Porte', casa: 'Fiaccola', d: 'utilitaria a tre porte', s: 'morbida', mod: 'virgola_3', o: { p3: true, bz: -0.5 }, gen: 'piccola', w: 1.5, tw: 1.51, m: 1050, tq: 0.262, fin: 5.92, cx: 0.89, mu: 1.02, br: 0.83, val: 5500, pal: 'piccole' },
  { k: 'virgola_f', n: 'Virgola Consegne', casa: 'Fiaccola', d: 'furgonetta', s: 'morbida', mod: 'virgola_f', o: { p3: true, bz: -0.5, panel: true, cap: true }, gen: 'lavoro', w: 0.68, tw: 1.04, m: 1130, tq: 0.285, fin: 6, cx: 1.01, mu: 1, br: 0.83, voce: 'gasolio', val: 6500, pal: 'chiare' },
  { k: 'clizia', n: 'Clizia', casa: 'Rinaldo', d: 'utilitaria moderna', s: 'moderna', gen: 'piccola', w: 2.925, tw: 2.948, m: 1110, tq: 0.361, fin: 5.42, cx: 0.86, mu: 1.09, br: 0.89, cyl: 3, val: 13000, pal: 'piccole' },
  { k: 'clizia_e', n: 'Clizia Sottovoce', casa: 'Rinaldo', d: 'utilitaria elettrica', s: 'moderna', mod: 'clizia_e', gen: 'elettrica', w: 0.34, tw: 0.41, m: 1480, ev: { T: 260, P: 100 }, vl: 150, fin: 11.4, cx: 0.72, mu: 1.1, br: 0.95, cyl: 0, val: 21000, pal: 'elettriche' },
  { k: 'ciabatta', n: 'Ciabatta', casa: 'Focaccia', d: 'utilitaria economica', s: 'economica', gen: 'piccola', w: 2.63, tw: 2.647, m: 1080, tq: 0.342, fin: 5.61, cx: 0.93, mu: 1.02, br: 0.83, cyl: 3, val: 8000, pal: 'piccole' },
  { k: 'ciabatta_r', n: 'Ciabatta Scarpone', casa: 'Focaccia', d: 'utilitaria rialzata', s: 'economica', mod: 'ciabatta_r', o: { y0: 0.235, hr: 1.6, wr: 0.32, clad: true, rails: true }, gen: 'piccola', w: 1.28, tw: 1.29, zo: { centro: 0.8, porto: 0.9, colline: 1.6 }, m: 1130, tq: 0.38, fin: 5.82, cx: 1, mu: 1.02, br: 0.85, cyl: 3, val: 10500, pal: 'cross' },
  { k: 'refolo', n: 'Refolo', casa: 'WurstMobil', d: 'utilitaria seria', s: 'moderna', mod: 'refolo', o: { hr: 1.475, tw: 0.75, dA: 1.1, dB: 1.86, eC: 0.42, eD: 0.09, yD: 1.02, wr: 0.31, y0: 0.165, zd: -1.32 }, gen: 'piccola', w: 2.4, tw: 2.42, m: 1105, tq: 0.342, fin: 5.48, cx: 0.83, mu: 1.09, br: 0.89, cyl: 3, val: 13500, pal: 'base' },
  { k: 'iarda', n: 'Iarda', casa: 'Tortora', d: 'utilitaria parca', s: 'morbida', mod: 'iarda', o: { hr: 1.53, tw: 0.76, dA: 0.88, dB: 1.76, eC: 0.36, fa: 0.78, bz: -0.13, zf: 0.8, zd: -1.29 }, gen: 'piccola', w: 1.8, tw: 1.82, m: 1090, tq: 0.38, fin: 5.57, cx: 1.12, mu: 1.05, br: 0.87, val: 12500, pal: 'piccole' },
  { k: 'passeggiata', n: 'Passeggiata', casa: 'Opalina', d: 'utilitaria tranquilla', s: 'utilitaria', mod: 'passeggiata', o: { hr: 1.485, tw: 0.75, dA: 0.92 }, gen: 'piccola', w: 1.35, tw: 1.36, m: 1110, tq: 0.285, fin: 5.89, cx: 0.88, mu: 1.04, br: 0.85, val: 8500, pal: 'piccole' },
  // (gt66) da sogno ed elettriche. con: il posto in sosta e nel traffico lo prendono dal peso di quella chiave, che scende di altrettanto: il resto
  // della città tiene le auto che ha (vedi table). Le da sogno si trovano di sicuro nei posti in vista (RARE)
  { k: 'squalo_x', n: 'Squalo Bianco', casa: 'Lambrusca', d: 'supersportiva fuori misura', s: 'super', mod: 'squalo_x', o: { L: 4.75, W: 1.01, hr: 1.14, hb: 0.84, hh: 0.45, fa: 1.17, ra: 0.88, dA: 1.27, dB: 2.08, eC: 1.8, eD: 0.5, yD: 0.86, wr: 0.355, spoiler: 'wing', bz: -0.05 }, gen: 'super', con: 'squalo', w: 0.01, tw: 0.01, m: 1700, tq: 2.209, rl: 8400, fin: 4.01, cx: 1.13, mu: 1.64, br: 1.44, h: 0.43, tr: 'int', mot: 'cen', cyl: 12, val: 395000, pal: 'acide' },
  { k: 'solleone', n: 'Solleone', casa: 'Ferragosto', d: 'supersportiva a motore centrale', s: 'centrale', gen: 'super', con: 'squalo', w: 0.045, tw: 0.045, m: 1480, tq: 2.1, rl: 8000, fin: 3.92, cx: 1.21, mu: 1.62, br: 1.42, h: 0.43, tr: 'post', mot: 'cen', cyl: 8, val: 265000, pal: 'rosse' },
  { k: 'solleone_a', n: 'Solleone Aperta', casa: 'Ferragosto', d: 'supersportiva scoperta', s: 'centrale', mod: 'solleone_a', o: { aperta: true }, gen: 'super', con: 'squalo', w: 0.02, tw: 0.02, m: 1530, tq: 2.1, rl: 8000, fin: 3.98, cx: 1.27, mu: 1.6, br: 1.42, h: 0.43, tr: 'post', mot: 'cen', cyl: 8, val: 295000, pal: 'rosse' },
  { k: 'camomilla', n: 'Camomilla', casa: 'Tisana', d: 'berlina elettrica', s: 'elettrica', gen: 'elettrica', con: 'ponente', w: 0.6, tw: 0.73, m: 1760, ev: { T: 400, P: 210 }, vl: 225, fin: 9.7, cx: 0.72, mu: 1.25, br: 1.05, h: 0.45, tr: 'post', cyl: 0, val: 38000, pal: 'elettriche' },
  { k: 'camomilla_s', n: 'Camomilla Doppia', casa: 'Tisana', d: 'berlina elettrica a due motori', s: 'elettrica', mod: 'camomilla_s', o: { y0: 0.125, wr: 0.346, spoiler: 'lip' }, gen: 'elettrica', con: 'ponente', w: 0.15, tw: 0.18, m: 1850, ev: { T: 790, P: 360 }, vl: 260, fin: 8.4, cx: 0.72, mu: 1.4, br: 1.2, h: 0.45, tr: 'int', cyl: 0, voce: 'doppia', val: 52000, pal: 'elettriche' },
  { k: 'anguilla', n: 'Anguilla', casa: 'Dopodomani', d: 'elettrica del futuro', s: 'goccia', gen: 'elettrica', con: 'ponente', w: 0.23, tw: 0.28, m: 1980, ev: { T: 600, P: 239 }, vl: 185, fin: 9, cx: 0.72, mu: 1.24, br: 1.08, h: 0.45, tr: 'int', cyl: 0, voce: 'futura', val: 56000, pal: 'futuro' },
  // (gt67) compatte e di pregio, prese dal posto delle compatte e delle berline di oggi. Falò e Due Cerotti lo prendono un po' da ognuna delle auto a cui somigliano
  { k: 'tizio', n: 'Tizio', casa: 'Fiaccola', d: 'compatta', s: 'popolare', gen: 'famiglia', con: 'libeccio', w: 1.72, tw: 1.93, m: 1290, tq: 0.456, fin: 4.94, cx: 0.79, mu: 1.1, br: 0.9, voce: 'gasolio', val: 12500, pal: 'base' },
  { k: 'capuleta', n: 'Capuleta', casa: 'Alfonsina', d: 'compatta sportiveggiante', s: 'nervosa', gen: 'premium', con: 'libeccio', w: 1.65, tw: 1.93, m: 1340, tq: 0.57, fin: 4.77, cx: 0.87, mu: 1.2, br: 0.97, val: 16500, pal: 'italiane' },
  { k: 'capuleta_s', n: 'Capuleta Tragica', casa: 'Alfonsina', d: 'compatta sportiva', s: 'nervosa', mod: 'capuleta_s', o: { y0: 0.135, wr: 0.323 }, gen: 'sportiva', con: 'libeccio_c', w: 0.19, tw: 0.17, m: 1360, tq: 0.912, fin: 4.14, cx: 0.92, mu: 1.33, br: 1.08, val: 30000, pal: 'rosse' },
  { k: 'ascolta', n: 'Ascolta Bene', casa: 'Ascolta', d: 'compatta di pregio', s: 'compatta', mod: 'ascolta', gen: 'premium', con: 'libeccio', w: 1.27, tw: 1.49, m: 1310, tq: 0.57, fin: 4.65, cx: 0.82, mu: 1.18, br: 0.97, voce: 'gasolio', val: 19000, pal: 'scure' },
  { k: 'ascolta_s', n: 'Ascolta Fortissimo', casa: 'Ascolta', d: 'compatta cattiva', s: 'compatta', mod: 'ascolta_s', o: { W: 0.91, hr: 1.43, y0: 0.125, wr: 0.324, spoiler: 'roof' }, gen: 'sportiva', con: 'libeccio_c', w: 0.09, tw: 0.08, m: 1520, tq: 1.393, rl: 7200, fin: 4.22, cx: 1.28, mu: 1.42, br: 1.2, tr: 'int', cyl: 5, val: 47000, pal: 'vivaci' },
  { k: 'velluto', n: 'Velluto', casa: 'Merceria', d: 'berlina elegante', s: 'signora', gen: 'premium', con: 'ponente', w: 0.45, tw: 0.53, m: 1490, tq: 0.646, fin: 4.48, cx: 0.74, mu: 1.2, br: 1, tr: 'post', voce: 'gasolio', val: 26500, pal: 'scure' },
  { k: 'velluto_s', n: 'Velluto Nero', casa: 'Merceria', d: 'berlina sportiva di lusso', s: 'signora', mod: 'velluto_s', o: { W: 0.935, y0: 0.125, wr: 0.335, spoiler: 'lip' }, gen: 'sportiva', con: 'doge', w: 0.04, tw: 0.035, m: 1725, tq: 1.683, fin: 4.15, cx: 1.17, mu: 1.4, br: 1.22, tr: 'post', cyl: 8, val: 72000, pal: 'nere' },
  { k: 'vaniglia', n: 'Vaniglia', casa: 'Bavarola', d: 'berlina sportiva', s: 'signora', mod: 'vaniglia', gen: 'premium', con: 'ponente', w: 0.525, tw: 0.615, m: 1470, tq: 0.699, fin: 4.38, cx: 0.76, mu: 1.24, br: 1.02, tr: 'post', voce: 'gasolio', val: 25500, pal: 'scure' },
  { k: 'vaniglia_s', n: 'Vaniglia al Rum', casa: 'Bavarola', d: 'berlina da traverso', s: 'signora', mod: 'vaniglia_s', o: { W: 0.94, y0: 0.125, wr: 0.335, spoiler: 'lip' }, gen: 'sportiva', con: 'doge', w: 0.055, tw: 0.05, m: 1595, tq: 1.452, fin: 4.33, cx: 1.13, mu: 1.44, br: 1.24, tr: 'post', cyl: 6, val: 66000, pal: 'vivaci', tettoNero: true },
  { k: 'ofelia', n: 'Ofelia', casa: 'Alfonsina', d: 'berlina italiana', s: 'signora', mod: 'ofelia', gen: 'premium', con: 'ponente', w: 0.3, tw: 0.35, m: 1450, tq: 0.76, fin: 4.38, cx: 0.84, mu: 1.26, br: 1.03, tr: 'post', val: 27000, pal: 'italiane' },
  { k: 'ofelia_s', n: 'Ofelia Follia', casa: 'Alfonsina', d: 'berlina italiana estrema', s: 'signora', mod: 'ofelia_s', o: { W: 0.94, y0: 0.12, wr: 0.333, spoiler: 'lip' }, gen: 'sportiva', con: 'doge', w: 0.04, tw: 0.035, m: 1600, tq: 1.683, fin: 3.9, cx: 0.98, mu: 1.5, br: 1.28, tr: 'post', cyl: 6, val: 78000, pal: 'rosse' },
  { k: 'falo', n: 'Falò', casa: 'Guado', d: 'compatta scattante', s: 'falo', gen: 'famiglia', con: { libeccio: [1.35, 1.51], ponente_f: [0.15, 0.17] }, m: 1270, tq: 0.475, fin: 5.01, cx: 0.87, mu: 1.14, br: 0.92, cyl: 3, val: 13000, pal: 'base' },
  { k: 'cerotti', n: 'Due Cerotti', casa: 'Peluche', d: 'utilitaria tondetta', s: 'cerotti', gen: 'piccola', con: { clizia: [0.675, 0.682], pulce: [0.375, 0.38], maretta: [0.3, 0.303], virgola: [0.3, 0.303], ciabatta: [0.3, 0.303] }, m: 1040, tq: 0.312, fin: 5.47, cx: 0.82, mu: 1.07, br: 0.87, cyl: 3, val: 11000, pal: 'piccole' },
  // (gt67) SUV e furgoncini, presi dal posto del Colle, delle monovolume, delle vecchie e dei furgoni di oggi. bic: col tetto di un altro colore una su tante (js/tinte.js, altroTetto)
  { k: 'acciuffa', n: 'Acciuffa', casa: 'Rinaldo', d: 'crossover piccolo', s: 'crosst', gen: 'suv', con: 'colle', w: 1.8, tw: 2.01, m: 1240, tq: 0.418, fin: 5.84, cx: 0.92, mu: 1.05, br: 0.9, h: 0.55, val: 15500, pal: 'cross', bic: 3 },
  { k: 'brigante', n: 'Brigante', casa: 'Geppetto', d: 'crossover squadrato', s: 'crossq', gen: 'suv', con: 'colle', w: 2.02, tw: 2.26, m: 1395, tq: 0.456, fin: 5.9, cx: 0.91, mu: 1.03, br: 0.9, h: 0.58, val: 18000, pal: 'cross' },
  { k: 'strofinaccio', n: 'Strofinaccio', casa: 'Focaccia', d: 'crossover economico', s: 'crossq', mod: 'strofinaccio', o: { L: 4.3, ra: 0.89, hh: 1, dA: 1.16, dB: 1.84, eC: 0.42, eD: 0.14, y0: 0.23, rails: true }, gen: 'suv', con: 'corallo', w: 1.42, tw: 1.59, zo: { centro: 0.7, porto: 0.8, colline: 1.8 }, m: 1260, tq: 0.418, fin: 6.25, cx: 0.99, mu: 1, br: 0.86, mo: 1.08, h: 0.6, voce: 'gasolio', val: 12500, pal: 'cross' },
  { k: 'bottega', n: 'Zecchino Bottega', casa: 'Fiaccola', d: 'furgoncino', s: 'furgoncino', gen: 'lavoro', con: { mulo: [1.35, 2.3], mulo_c: [0.6, 0.7] }, m: 1420, tq: 0.38, fin: 6.12, cx: 0.95, mu: 0.98, br: 0.85, h: 0.65, voce: 'gasolio', val: 10500, pal: 'chiare' },
  { k: 'biglia_x', n: 'Cinquantona', casa: 'Fiaccola', d: 'crossover tondo', s: 'crosst', mod: 'biglia_x', o: { hr: 1.6, W: 0.9 }, gen: 'suv', con: { nido: [1.05, 1.17], scatolina: [1.05, 1.18] }, m: 1320, tq: 0.456, fin: 5.71, cx: 0.93, mu: 1.06, br: 0.91, h: 0.56, val: 16500, pal: 'cross', bic: 6 },
  { k: 'giuggiola', n: 'Giuggiola', casa: 'Nespola', d: 'crossover bizzarro', s: 'crosst', mod: 'giuggiola', o: { hr: 1.57, W: 0.885, tw: 0.66 }, gen: 'suv', con: 'nido', w: 0.9, tw: 1, m: 1230, tq: 0.445, fin: 5.9, cx: 1.05, mu: 1.07, br: 0.9, h: 0.54, val: 13500, pal: 'cross' },
  // (gt68) piccole e utilitarie, dal posto delle vecchie, delle berline e delle familiari di oggi (e della Falesia, le due sportive). bic: 1 = il tetto stacca su tutte; lento: non arriva
  // al limite delle strade veloci, e nel traffico non ci va (js/traffic.js)
  { k: 'biglia_s', n: 'Cinquantina Pepe', casa: 'Fiaccola', d: 'piccola sportiva', s: 'mini', mod: 'biglia_s', o: { W: 0.83, hr: 1.455, y0: 0.145, wr: 0.295, spoiler: 'roof' }, gen: 'sportiva', con: 'falesia', w: 0.3, tw: 0.225, m: 1090, tq: 0.608, fin: 4.39, cx: 1.02, mu: 1.24, br: 1, mo: 0.88, val: 18500, pal: 'vivaci' },
  { k: 'vocale', n: 'Vocale', casa: 'Lancetta', d: 'piccola elegante', s: 'elegante', gen: 'piccola', con: { ranocchia: [0.425, 0.4], corallo: [1.15, 0.7], corallo_g: [0.975, 1.04] }, m: 1040, tq: 0.285, fin: 5.53, cx: 0.88, mu: 1.04, br: 0.85, val: 9000, pal: 'pastello', bic: 4 },
  { k: 'seimila', n: 'Seimila', casa: 'Fiaccola', d: 'vecchia citycar tonda', s: 'ovetto', gen: 'piccola', con: { scatolina: [2.075, 1.9], ranocchia: [0.475, 0.24] }, m: 810, tq: 0.218, rl: 6200, fin: 5.31, cx: 0.95, mu: 0.93, br: 0.7, old: 0.4, g5: true, val: 1400, pal: 'spente' },
  { k: 'smilza', n: 'Smilza', d: 'due posti da città', s: 'duepos', gen: 'piccola', con: { ponente: [0.845, 0.6], doge: [0.205, 0.2] }, zo: { centro: 1.8, porto: 1.3, colline: 0.3 }, m: 860, tq: 0.285, fin: 6.25, cx: 1.45, mu: 1, br: 0.85, tr: 'post', mot: 'post', cyl: 3, val: 6500, pal: 'duetinte' },
  { k: 'nessuno', n: 'Nessuno', casa: 'Fiaccola', d: 'vecchia utilitaria a cinque porte', s: 'scatola', mod: 'nessuno', o: { L: 3.65, W: 0.775, hr: 1.435, fa: 0.7, ra: 0.6, dA: 1.12, dB: 1.72, eC: 0.37, eD: 0.11, p3: false, bz: -0.33, zf: 0.58, zd: -1.17 }, gen: 'classica', con: 'scatolina', w: 0.675, tw: 0.3, m: 810, tq: 0.209, rl: 6000, fin: 5.19, cx: 0.96, mu: 0.9, br: 0.62, old: 0.5, g5: true, val: 1000, pal: 'spente' },
  { k: 'minestrina', n: 'Minestrina', d: 'piccola di pregio col tetto bicolore', s: 'inglesina', gen: 'premium', con: 'ponente', w: 1.125, tw: 1.09, m: 1190, tq: 0.517, fin: 4.67, cx: 0.87, mu: 1.2, br: 0.98, mo: 0.88, cyl: 3, val: 18500, pal: 'duetinte', bic: 1 },
  { k: 'minestrina_s', n: 'Minestrina Piccante', d: 'piccola di pregio sportiva', s: 'inglesina', mod: 'minestrina_s', o: { W: 0.88, hr: 1.4, y0: 0.13, wr: 0.315, spoiler: 'roof' }, gen: 'sportiva', con: 'falesia', w: 0.225, tw: 0.17, m: 1265, tq: 0.878, fin: 4.07, cx: 0.97, mu: 1.34, br: 1.1, mo: 0.92, val: 27500, pal: 'vivaci', tettoNero: true },
  { k: 'veranda', n: 'Veranda', casa: 'Citronella', d: 'utilitaria tutta vetro', s: 'elegante', mod: 'veranda', o: { L: 3.94, W: 0.86, hr: 1.54, fa: 0.83, ra: 0.66, dA: 0.94, dB: 1.98, tw: 0.74, bz: -0.21, zf: 0.78 }, gen: 'piccola', con: { ponente_f: [1.4, 1.3], corallo_g: [0.325, 0.1], doge: [0.375, 0.36] }, m: 1060, tq: 0.312, fin: 5.34, cx: 0.85, mu: 1.03, br: 0.85, mo: 1.08, cyl: 3, val: 10000, pal: 'pastello' },
  { k: 'tabellina', n: 'Tabellina', casa: 'Fiaccola', d: 'sei posti a due piani', s: 'mensola', gen: 'famiglia', con: 'nido', w: 0.45, tw: 0.42, m: 1370, tq: 0.418, fin: 5.61, cx: 0.95, mu: 1.03, br: 0.85, voce: 'gasolio', val: 3500, pal: 'spente' },
  { k: 'bombo', n: 'Bombolone', casa: 'Battigia', d: 'tre ruote col cassoncino', s: 'treruote', gen: 'lavoro', con: { formica: [0.435, 0.23], mulattiera_l: [0.24, 0.63] }, zo: { centro: 1.2, porto: 1, colline: 3, periferia: 0.6 }, m: 420, tq: 0.05, rl: 6000, fin: 10.57, cx: 2.5, mu: 0.88, br: 0.6, h: 0.5, old: 0.3, g5: true, tr: 'post', cyl: 1, lento: true, val: 3000, pal: 'chiare' },
  // (gt68) berline e familiari, dal posto della Ponente e della Ponente Familiare; lo Spiffero da quello della Dogaressa, il Bicipite da quello della Corallo
  { k: 'tizio_f', n: 'Tizio Sempronio', casa: 'Fiaccola', d: 'familiare', s: 'popolare_f', gen: 'famiglia', con: 'ponente_f', w: 1.35, tw: 1.25, m: 1350, tq: 0.456, fin: 5.02, cx: 0.78, mu: 1.09, br: 0.9, voce: 'gasolio', val: 13500, pal: 'base' },
  { k: 'bottone', n: 'Bottone', casa: 'Merceria', d: 'compatta di lusso', s: 'signorina', gen: 'premium', con: 'ponente', w: 1.125, tw: 1.09, m: 1370, tq: 0.517, fin: 4.81, cx: 0.82, mu: 1.17, br: 0.96, voce: 'gasolio', val: 19500, pal: 'scure' },
  { k: 'bottone_a', n: 'Bottone Rialzato', casa: 'Merceria', d: 'crossover di lusso', s: 'signorina', mod: 'bottone_a', o: { L: 4.42, hr: 1.505, hh: 0.87, hb: 1, ra: 0.86, yD: 1.07, y0: 0.2, wr: 0.338, clad: true, rails: true, bz: -0.16, zf: 0.9, zd: -1.28 }, gen: 'suv', con: 'ponente', w: 0.6, tw: 0.56, m: 1430, tq: 0.593, fin: 4.97, cx: 0.85, mu: 1.12, br: 0.96, h: 0.55, val: 23500, pal: 'scure' },
  { k: 'velluto_f', n: 'Velluto Familiare', casa: 'Merceria', d: 'familiare elegante', s: 'signora_f', gen: 'premium', con: 'ponente_f', w: 0.4125, tw: 0.4, m: 1550, tq: 0.646, fin: 4.56, cx: 0.77, mu: 1.18, br: 1, tr: 'post', voce: 'gasolio', val: 27500, pal: 'scure' },
  { k: 'vaniglia_f', n: 'Vaniglia Familiare', casa: 'Bavarola', d: 'familiare sportiva', s: 'signora_f', mod: 'vaniglia_f', gen: 'premium', con: 'ponente_f', w: 0.4875, tw: 0.47, m: 1530, tq: 0.699, fin: 4.48, cx: 0.8, mu: 1.22, br: 1.02, tr: 'post', voce: 'gasolio', val: 26500, pal: 'scure' },
  { k: 'spiffero', n: 'Spiffero', casa: 'Masnada', d: 'berlina gran turismo', s: 'lusso', mod: 'spiffero', o: { L: 4.94, hr: 1.455, hh: 0.7, fa: 0.92, ra: 1.02, dA: 1.48, dB: 2.24, eC: 1.45, eD: 0.7, yD: 1.08, wr: 0.35, bz: -0.17, zd: -1.22 }, gen: 'premium', con: 'doge', w: 0.075, tw: 0.073, zo: { porto: 3 }, m: 1830, tq: 1.218, rl: 7000, fin: 4.36, cx: 0.96, mu: 1.27, br: 1.1, tr: 'post', cyl: 6, val: 59000, sober: true, pal: 'scure' },
  { k: 'bicipite', n: 'Bicipite', casa: 'Lancetta', d: 'compatta da rally d\'epoca', s: 'prova', gen: 'sportiva', con: 'corallo', w: 0.0525, tw: 0.04, m: 1300, tq: 0.798, fin: 4.41, cx: 1.2, mu: 1.3, br: 1, tr: 'int', val: 58000, pal: 'epoca' },
  // (gt69) sportive, da sogno, SUV e mezzi da lavoro, dal posto delle loro sorelle di oggi: con queste il catalogo è finito e i pesi sono quelli definitivi.
  // La Bugiarda non gira e non si trova in sosta: solo in un salone di lusso (js/dealer.js)
  { k: 'pistacchio', n: 'Pistacchio', casa: 'Bavarola', d: 'SUV medio di pregio', s: 'suvp', gen: 'suv', con: 'beigua', w: 1.02, tw: 1.045, zo: { centro: 1, porto: 1.5, colline: 0.9 }, m: 1690, tq: 0.722, fin: 5.28, cx: 0.89, mu: 1.12, br: 1, h: 0.6, tr: 'int', voce: 'gasolio', val: 31000, pal: 'scure' },
  { k: 'turchino', n: 'Turchino', casa: 'Alfonsina', d: 'SUV sportivo italiano', s: 'suvp', mod: 'turchino', o: { hr: 1.67, hh: 0.97, hb: 1.12, dB: 2.24, eC: 0.76, eD: 0.16, yD: 1.19, rails: false }, gen: 'suv', con: 'colle', w: 0.685, tw: 0.605, zo: { centro: 1, porto: 1.5, colline: 0.9 }, m: 1670, tq: 0.798, fin: 5.13, cx: 0.91, mu: 1.17, br: 1.03, h: 0.58, tr: 'int', val: 32500, pal: 'italiane' },
  { k: 'equivoca', n: 'Equivoca', casa: 'Randagia', d: 'SUV coupé', s: 'suvtaglio', gen: 'suv', con: { falesia: [0.525, 0.55], colle: [0.16, 0.065] }, zo: { centro: 1.1, porto: 1.8, colline: 0.6 }, m: 1680, tq: 0.684, fin: 5.67, cx: 1.03, mu: 1.1, br: 0.98, h: 0.58, tr: 'int', voce: 'gasolio', val: 29500, pal: 'duetinte', bic: 2 },
  { k: 'armadio', n: 'Armadio', casa: 'Merceria', d: 'fuoristrada di lusso', s: 'armadio', gen: 'suv', con: 'beigua', w: 0.045, tw: 0.04, zo: { centro: 1, porto: 5, colline: 0.4 }, m: 2480, tq: 1.386, fin: 6.7, cx: 1.92, mu: 1.02, br: 1.05, h: 0.8, tr: 'int', cyl: 8, val: 98000, sober: true, pal: 'nere' },
  { k: 'bottega_c', n: 'Zecchino', casa: 'Fiaccola', d: 'multispazio a cinque posti', s: 'furgoncino_c', gen: 'famiglia', con: { camoscio: [0.935, 0.925], mulo_c: [0.2, 0.005] }, m: 1450, tq: 0.399, fin: 6.01, cx: 0.95, mu: 1, br: 0.86, h: 0.63, voce: 'gasolio', val: 13000, pal: 'base' },
  { k: 'facchino', n: 'Facchino', casa: 'Ivano', d: 'cassonato leggero', s: 'cassonato', gen: 'lavoro', con: { mulattiera: [0.46, 0.71], mulattiera_l: [0.565, 0.27] }, m: 2450, tq: 0.551, fin: 7.13, cx: 1.25, mu: 0.92, br: 0.9, h: 0.8, tr: 'post', voce: 'gasolio', val: 22000, pal: 'chiare' },
  { k: 'mulo_l', n: 'Mulo Lungo', casa: 'Fiaccola', d: 'furgone lungo e alto', s: 'furgone', mod: 'mulo_l', o: { L: 5.8, ra: 1.13, hr: 2.5, bz: 0.98, zf: 1.96 }, gen: 'lavoro', con: { mulattiera: [0.76, 0.54], mulo_c: [0.005, 0.195] }, zo: { centro: 0.5, colline: 0.5, periferia: 1.7 }, m: 2250, tq: 0.532, fin: 6.98, cx: 1.05, mu: 0.93, br: 0.88, h: 0.9, voce: 'gasolio', val: 21000, pal: 'chiare' },
  { k: 'falesia_s', n: 'Falesia Spericolata', casa: 'Bavarola', d: 'coupé cattiva', s: 'coupe', mod: 'falesia_s', o: { W: 0.94, y0: 0.115, wr: 0.343, spoiler: 'lip' }, gen: 'sportiva', con: 'falesia', w: 0.045, tw: 0.035, m: 1570, tq: 1.422, fin: 4.47, cx: 1.2, mu: 1.44, br: 1.24, tr: 'post', cyl: 6, val: 68000, pal: 'vivaci', tettoNero: true },
  { k: 'lampo_s', n: 'Lampo di Genio', casa: 'Porchetta', d: 'sportiva turbo', s: 'sport', mod: 'lampo_s', o: { W: 0.94, y0: 0.115, wr: 0.347, spoiler: 'wing' }, gen: 'super', con: 'lampo', w: 0.025, tw: 0.01, m: 1600, tq: 1.848, fin: 3.91, cx: 1.07, mu: 1.58, br: 1.36, h: 0.43, tr: 'int', mot: 'post', cyl: 6, val: 178000, pal: 'vivaci' },
  { k: 'lungomare', n: 'Lungomare', casa: 'Ferragosto', d: 'gran turismo a dodici cilindri', s: 'gtlunga', gen: 'super', con: 'lampo', w: 0.015, tw: 0.01, m: 1640, tq: 2.209, rl: 8400, fin: 4.05, cx: 1.13, mu: 1.56, br: 1.4, h: 0.43, tr: 'post', cyl: 12, val: 330000, pal: 'rosse' },
  { k: 'vendemmia', n: 'Vendemmia', casa: 'Lambrusca', d: 'SUV cuneo', s: 'suvcuneo', gen: 'super', con: 'lampo', w: 0.025, tw: 0.01, m: 2200, tq: 2.329, rl: 7000, fin: 4.2, cx: 1.04, mu: 1.32, br: 1.36, h: 0.62, tr: 'int', cyl: 8, val: 215000, pal: 'acide' },
  { k: 'bugiarda', n: 'Bugiarda Mille', d: 'ipersportiva', s: 'iper', gen: 'super', w: 0, tw: 0, m: 1850, tq: 4.29, vl: 400, rl: 7600, fin: 3.3, cx: 0.6, mu: 1.75, br: 1.55, h: 0.43, tr: 'int', mot: 'cen', cyl: 16, val: 1900000, pal: 'duetinte', bic: 1 },
  { k: 'micetta', n: 'Micetta', casa: 'Mazurca', d: 'due posti scoperta', s: 'scoperta', gen: 'sportiva', con: 'lampo', w: 0.26, tw: 0.21, zo: { porto: 3 }, m: 1060, tq: 0.557, rl: 7200, fin: 4.95, cx: 1.11, mu: 1.26, br: 1, mo: 1.15, tr: 'post', val: 19000, pal: 'vivaci' },
  { k: 'melissa', n: 'Melissa', casa: 'Tisana', d: 'SUV elettrico', s: 'elettrica_a', gen: 'elettrica', con: { lampo: [0.1, 0.155], cinghiale: [0.24, 0.255] }, m: 2000, ev: { T: 540, P: 324 }, vl: 217, fin: 9.5, cx: 0.72, mu: 1.2, br: 1.08, h: 0.5, tr: 'int', cyl: 0, voce: 'doppia', val: 43000, pal: 'elettriche' },
  { k: 'terzetto', n: 'Terzetto', casa: 'Alfonsina', d: 'scoperta d\'epoca', s: 'spider', gen: 'classica', con: 'camoscio', w: 0.055, tw: 0.02, zo: { porto: 3, colline: 0.6 }, m: 1020, tq: 0.456, rl: 6000, fin: 4.65, cx: 1.23, mu: 0.98, br: 0.72, old: 0.3, g5: true, tr: 'post', val: 27000, pal: 'epoca' },
  { k: 'biglia_l', n: 'Cinquantina Comitiva', casa: 'Fiaccola', d: 'piccola monovolume tonda', s: 'monovolume', mod: 'biglia_l', o: { L: 4.15, W: 0.89, hr: 1.665, hh: 1, hb: 1.1, dA: 0.92, dB: 1.74, eC: 0.3, eD: 0.1, yD: 1.11, fa: 0.82, ra: 0.72, y0: 0.17, tw: 0.8, bz: -0.165, zf: 0.86, zd: -1.18 }, gen: 'famiglia', con: 'nido', w: 1.48, tw: 1.405, m: 1315, tq: 0.361, fin: 5.85, cx: 0.87, mu: 1.04, br: 0.88, h: 0.54, voce: 'gasolio', val: 13000, pal: 'pastello', bic: 2 },
  { k: 'carroattrezzi', n: 'Carro attrezzi', casa: 'Ivano', d: 'soccorso stradale', s: 'camion', mod: 'carroattrezzi', o: { cargo: 1.15 }, gen: 'servizio', w: 0, tw: 0, m: 7500, tq: 1.8, mu: 0.88, br: 2.6, h: 1.1, fin: 6.2, tr: 'post', voce: 'gasolio', col: '#e2a61e', val: 48000, big: true, ponte: true },   // (gt101) js/rimozione.js
];
// nome per intero, con la casa davanti: solo al concessionario (js/dealer.js); in strada, in garage e nelle missioni resta v.n
export const nomeCasa = (v) => (v.casa && !v.n.startsWith(v.casa) ? v.casa + ' ' + v.n : v.n);
export const AIR_VEH = { rondine: 'rondine', saetta: 'saetta_a', gabbiano: 'gabbiano_a', falco: 'falco_a', libellula: 'libellula', calabrone: 'calabrone', albatro: 'albatro' };   // chiave in data/piste.json → chiave in VEHICLES
export const VEH = Object.fromEntries(VEHICLES.map((v, i) => [v.k, i]));
for (const [i, v] of VEHICLES.entries()) { v.i = i; if (typeof v.con === 'object') [v.w, v.tw] = [0, 1].map((j) => Object.values(v.con).reduce((s, q) => s + q[j], 0)); if (SHAPES[v.s] && SHAPES[v.s].two) v.two = true; v.P = v.hero ? { L: 4.45, W: 0.93, wr: 0.315, fa: 0.975, ra: 0.895, hr: 1.42 } : { ...SHAPES[v.s], ...(v.o || {}) }; v.P.mod = v.mod || v.s; v.P.tone = v.sober ? 0 : v.i % 5; v.L = v.P.L; v.W = v.P.W * 2; v.H = (v.P.cargo || v.P.hr) + 0.04; }

// prestazioni di guida di un veicolo (stessa forma di CAR_SPEC)
const EV_EB = 3.9186;   // freno motore delle elettriche (S.eb, js/car.js)
const conMolle = (v, S) => { S.mol = morbida(v, S); return S; };
export const molleDi = (i) => { const v = VEHICLES[i]; return v.mm === undefined ? (v.mm = molle(specOf(i))) : v.mm; };   // di serie, per il traffico (js/urti.js)
export function specOf(i) {
  const v = VEHICLES[i]; if (v.spec) return v.spec;
  if (v.hero) return (v.spec = conMolle(v, { ...CAR_SPEC, tq: 1, L: v.L, W: v.W, H: v.H }));
  if (v.two) return (v.spec = { ...bikeSpec(v), H: v.H + 0.35 });   // con chi guida sopra
  if (v.boat || v.plane) return (v.spec = { ...CAR_SPEC, m: v.m, Iz: v.m * v.L * v.L / 12, a: v.L * 0.3, b: v.L * 0.3, h: 0.5, r: 0.3, gears: [1], final: 1, volo: v.volo && VOLO[v.volo], idle: Math.round(v.rpm * 0.25), redline: v.rpm, limiter: v.rpm + 200,
    L: v.L, W: v.W, H: v.H, boat: !!v.boat, plane: !!v.plane, planing: !!v.planing, jet: !!v.jet, vmax: v.vmax || 30, thrust: v.m * (v.acc || 3) * 1.25, turn: v.turn, draft: v.draft, top: v.P.top,
    air: !!v.air, heli: !!v.heli, cyl: v.cyl, cvt: true, shiftTime: 0.01, tq: 1, drag: 0.4, roll: 0 });
  const P = v.P, wb = P.L - P.fa - P.ra, a = wb * 0.47, b = wb * 0.53, br = v.br || 0.9;
  return (v.spec = conMolle(v, {
    ...CAR_SPEC, m: v.m, Iz: v.m * a * b * 0.84 * (v.big ? 1.25 : 1), a, b, h: v.h || 0.5, r: P.wr + 0.02,
    gears: v.g5 ? GEARS5 : CAR_SPEC.gears, final: v.fin || (v.tq >= 1.3 ? 3.9 : v.tq >= 0.8 ? 4.05 : 4.25),
    redline: v.old ? 6000 : v.big ? 4200 : v.tq > 1.3 ? 7600 : 6600, limiter: v.old ? 6200 : v.big ? 4400 : v.tq > 1.3 ? 7800 : 6800,
    brake: 15500 * br * Math.max(0.75, v.m / 1280), hand: 8000 * Math.max(0.75, v.m / 1280), mu: v.mu, tq: v.tq * (v.big ? 1.1 : 1),
    drag: 0.5 * (P.W * 2 * P.hr) / (1.86 * 1.42) * (v.cx ?? (v.s === 'sport' || v.s === 'super' ? 0.82 : P.van || P.cargo ? 1.25 : 1)), roll: 190 * v.m / 1280,
    shiftTime: v.old ? 0.3 : v.big ? 0.4 : v.tq > 1.3 ? 0.09 : 0.18, L: v.L, W: v.W, H: v.H,
    // (gt65) solo se la voce li ha, così la scheda delle altre resta identica. Elettriche: una marcia, coppia piena da ferme (S.ev, js/car.js),
    // recupero quando si alza il piede (lo stesso, circa 0,18 g a 90 km/h, a ogni peso, ruota e rapporto: EV_EB); tq vale solo per chi non legge S.ev (coppia riferita a quella del motore di serie, 345 Nm)
    ...(v.rl && { redline: v.rl, limiter: v.rl + 200 }), ...(v.tr === 'int' && { awd: 0.42 }), ...(v.cyl !== undefined && { cyl: v.cyl }), ...(v.voce && { voce: v.voce }), ...(v.vl && { vlim: v.vl / 3.6 }),
    ...(v.ev && { ev: v.ev, gears: [1], final: v.fin, rev: 1, idle: 0, redline: 16000, limiter: 16300, cvt: true, eb: EV_EB * v.m * (P.wr + 0.02) / (v.fin * (12 + 1.79 * v.fin / (P.wr + 0.02))), tq: v.ev.T / 345, used: 0.75, trac: 1.05, shiftTime: 0.01 }),
  }));
}

// prestazioni di un due ruote: dal regime massimo, dalla velocità massima e dalla ripresa voluta (acc, m/s² in prima)
// si ricavano rapporto finale e coppia; il freno motore è in proporzione (un cinquantino non inchioda a gas chiuso)
function bikeSpec(v) {
  if (v.bici) return biciSpec(v);
  const P = v.P, wb = P.L - P.fa - P.ra, a = wb * 0.5, b = wb * 0.5, r = P.wr + 0.01, red = v.rpm || 9000;
  const gears = v.cvt ? [1] : v.gears, top = gears[gears.length - 1];
  const final = (red * 0.97 * 2 * Math.PI / 60) * r / (v.vmax * top);
  const tq = v.acc * v.m * r / (gears[0] * final * 0.88 * 330 * (v.cvt ? 0.85 : 1));
  return { ...CAR_SPEC, m: v.m, Iz: v.m * a * b * 0.7, a, b, h: v.h || 0.55, r, gears, final, idle: v.cvt ? 1500 : 1200, redline: red, limiter: red + 300,
    brake: 3200 * (v.br || 1) * v.m / 200, hand: 1400 * v.m / 200, mu: v.mu, tq, eb: tq * 0.5, drag: 0.32 * (P.k === 'sport' ? 0.75 : P.k === 'maxi' ? 1.1 : 1), roll: 25,
    shiftTime: v.cvt ? 0.01 : 0.08, L: v.L, W: v.W, two: true, cvt: !!v.cvt, cyl: v.cyl || 1 };
}
// bicicletta: la spinta viene da chi pedala (js/car.js, pedal): potenza costante, spinta massima da fermi; niente freno motore,
// aria e rotolamento da bici; un solo "rapporto" (il cambio vero è quello della pedalata, js/bicycles.js)
function biciSpec(v) {
  const P = v.P, wb = P.L - P.fa - P.ra, a = wb * 0.45, b = wb * 0.55;
  return { ...CAR_SPEC, m: v.m, Iz: v.m * a * b * 0.7, a, b, h: 0.75, r: P.wr, gears: [1], final: 1, idle: 0, redline: 7000, limiter: 7200,
    brake: 1500 * (v.br || 1), hand: 700, mu: v.mu, tq: 0, eb: 0, drag: P.k === 'road' ? 0.2 : P.k === 'city' ? 0.36 : 0.31, roll: P.k === 'mtb' ? 10 : 6,
    shiftTime: 0.01, L: v.L, W: v.W, two: true, bici: true, pedal: true, watt: v.watt, fmax: v.fmax, cvt: true, cyl: 1 };
}
// ---- scelta del modello: per le auto in sosta (da un numero qualsiasi h) e per il traffico (casuale), secondo la rarità.
// Rimandati all'ultima sezione di auto nuove, quando saranno definitivi, i pesi per zona (centro, porto, colline, periferia: gen e zo)
// (gt66) chi ha con sta subito dopo quella chiave, e insieme pesano quanto pesava lei da sola: la fetta degli altri non si sposta
function table(key) {
  let s = 0; const T = [], L = [];   // [posto, veicolo, peso]
  for (const v of VEHICLES) if (typeof v.con === 'object') for (const k in v.con) L.push([VEH[k] + 0.5, v.i, v.con[k][key === 'w' ? 0 : 1]]); else if (v[key] > 0) L.push([v.con ? VEH[v.con] + 0.5 : v.i, v.i, v[key]]);
  const vic = (i) => (i > VEH.anguilla ? -i : i);   // (gt67) l'ultima arrivata sta accanto alla chiave da cui prende, che cala da quel lato: chi c'era già non si sposta
  for (const [, i, w] of L.sort((a, b) => a[0] - b[0] || vic(a[1]) - vic(b[1]))) { s += w; T.push([s, i]); } T.sum = s; return T;
}
// le aperte esistono solo disegnate (js/auto.js): finché il modello non c'è, il generatore farebbe un tetto, e al loro posto gira la stessa forma chiusa
export const cE = (v) => !v.P.aperta || !!autoDi(v.P);
// (gt69) chi non ha una sorella chiusa lascia il posto alla chiave da cui lo prende (con)
export const chiusa = (i) => { const v = VEHICLES[i]; if (cE(v)) return i; const k = VEHICLES.findIndex((q) => q.s === v.s && !q.P.aperta); return k >= 0 ? k : VEH[typeof v.con === 'object' ? Object.keys(v.con)[0] : v.con]; };
const TAB_P = table('w'), TAB_T = table('tw');
const pick = (T, u) => { const x = u * T.sum; for (const [s, i] of T) if (x < s) return chiusa(i); return T[T.length - 1][1]; };
const hash01 = (h) => { let x = (h | 0) * 0x9E3779B1; x ^= x >>> 15; x = Math.imul(x, 0x85EBCA6B); x ^= x >>> 13; return ((x >>> 0) % 100003) / 100003; };
const DUE = VEHICLES.filter((v) => v.two && !v.bici && v.w >= 1).sort((a, b) => b.w - a.w).map((v) => v.i);   // (gt62) posti moto (tools/suoli.py): dal tipo 10 in su lo scooter o la moto, mai un'auto
// (gt67) le caselle: ogni riquadro pesca le auto comuni in CASELLE punti equidistanti del loro elenco, spostati di una quantità sua. Sulla città le
// quote restano quelle dei pesi, ma ogni strada ha il suo assortimento: con tanti modelli, meno forme diverse da disegnare attorno (un gruppo per
// forma e riquadro). Le rare (sotto lo 0,35%) e le due ruote si pescano una per una. r: numero del riquadro; senza, si pesca fra tutte
const CASELLE = 14, COMUNI = []; { let s = 0; TAB_P.forEach(([a, i], n) => { const v = VEHICLES[i]; if (v.w >= TAB_P.sum * 0.0035 && !v.two) COMUNI.push([s += a - (n ? TAB_P[n - 1][0] : 0), i]); }); COMUNI.sum = s; COMUNI.set = new Set(COMUNI.map((q) => q[1])); }
export const vehicleFor = (t, h, r) => {
  if (t > 9 && DUE.length) return DUE[(t - 10) % DUE.length];
  const i = pick(TAB_P, hash01(h * 4 + (t & 3))); if (r === undefined || !COMUNI.set.has(i)) return i;
  return pick(COMUNI, (Math.floor(hash01(h * 4 + (t & 3) + 7919) * CASELLE) + hash01(r * 31 + 5)) / CASELLE);
};
// (gt66) le rare che stanno in vista ai porti, sulle passeggiate e davanti ai saloni di lusso (js/world.js, inVetrina)
export const RARE = VEHICLES.filter((v) => v.w > 0 && (v.gen === 'super' || v.gen === 'elettrica' && v.val >= 40000)).map((v) => v.i);
export const trafficVehicle = (rnd = Math.random(), small = false) => { for (let k = 0; k < 6; k++) { const i = pick(TAB_T, k ? Math.random() : rnd); if (!small || !VEHICLES[i].big) return i; } return VEH.libeccio; };
// colore: i veicoli con livrea hanno il loro; le vecchie senza tavolozza prendono quello della mappa, spento; tutti gli altri la tavolozza delle strade (js/tinte.js)
const _c = new THREE.Color(), _hsl = {};
export function vehicleColor(i, hex, h = 0) {   // hex: colore proposto dalla mappa (numero); restituisce un numero
  const v = VEHICLES[i];
  if (v.col) return _c.set(v.col).getHex();
  if (v.old && !v.pale && !v.pal) { _c.setHex(hex); _c.getHSL(_hsl); _c.setHSL(_hsl.h, _hsl.s * 0.55, Math.min(0.62, _hsl.l * 0.8 + 0.08)); return _c.getHex(); }
  return tintaStrada(v, Math.floor(h));
}

// ---- generatore
const sst = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
function keyInterp(K, d) { // K: [[d, y, raccordo]...] crescente. raccordo del tratto che finisce nel punto: 0 morbido, 1 ripido all'inizio, 2 ripido alla fine
  if (d <= K[0][0]) return K[0][1];
  for (let i = 0; i < K.length - 1; i++) if (d <= K[i + 1][0]) {
    let t = (d - K[i][0]) / Math.max(1e-6, K[i + 1][0] - K[i][0]); const m = K[i + 1][2];
    t = m === 1 ? 1 - Math.pow(1 - t, 1.6) : m === 2 ? Math.pow(t, 1.6) : m === 3 ? 1 - Math.pow(1 - t, 1.25) : sst(t);
    return K[i][1] + (K[i + 1][1] - K[i][1]) * t;
  }
  return K[K.length - 1][1];
}
const cowl = (P) => P.hc !== undefined ? P.hc : Math.max(P.hh + 0.04, P.hb - 0.035);
function carStation(P, z) {
  const F = P.L / 2, d = F - z, e = z + F;
  const roofE = P.L - P.eC, three = P.eD > 0.3;
  const K = [[0, P.hh, 0], [P.dA, cowl(P), 3], [P.dB, P.hr, 1], [(P.dB + roofE) / 2, P.hr + (P.box ? 0.004 : 0.012), 0], [roofE, P.hr - 0.005, 0],
    [P.L - P.eD, three ? P.yD : P.yD + 0.05, 2], [P.L, P.yD + (three ? 0.03 : 0), 0]];
  const yt = keyInterp(K, d) - P.nose * Math.exp(-d / 0.11) - P.tail * Math.exp(-e / 0.09);
  const m = Math.min(d, e), sq = P.box || (e < d && (P.van || P.bed || P.sqr)), tap = 1 - (sq ? 0.2 : 0.35) * Math.exp(-m / 0.045) - (sq ? 0.015 : 0.04) * sst(1 - m / 0.5);
  const W = P.W * tap;
  const belt = P.hb + 0.04 * (1 - d / P.L);
  const yb = Math.min(belt, yt - 0.02);
  const y0 = P.y0 + 0.16 * Math.exp(-m / 0.05);
  const ysh = Math.min(yb - 0.08, P.hb - 0.22);
  const cab = yt - yb > 0.12;
  const bed = P.bed && e <= P.eD - 0.05 + 1e-4 && e >= 0.07 - 1e-4;
  const wr = W * (bed ? 0.93 : cab ? (P.tw || 0.72) : Math.max(0.74, (P.tw || 0.72)));
  return [z, y0, W, ysh, yb, W * 0.95, yt, wr, bed ? yt - P.bed : null];
}
function profPts(s, us) { // punti del mezzo profilo ai parametri us (0 fondo centro .. 9 tetto centro)
  const [, y0, wl, ysh, yb, wb, yt0, wr, bedY] = s; const yt = Math.max(yt0, yb + 0.02);
  const c = [[0, y0], [wl * 0.62, y0], [wl - 0.05, y0 + 0.05], [wl, y0 + (ysh - y0) * 0.45], [wl, ysh], [wb, yb],
    [(wb + wr) / 2 - (yt - yb) * 0.03, (yb + yt) / 2], [wr, Math.max(yt - 0.05, yb + 0.012)], [wr * 0.72, yt], [0, yt + 0.018]];
  if (bedY !== null && bedY !== undefined) { c[6] = [wb, yt - 0.03]; c[7] = [wr + 0.02, yt]; c[8] = [wr - 0.04, bedY]; c[9] = [0, bedY]; }
  const m = c.length - 1, hard = bedY !== null && bedY !== undefined;
  return us.map((u) => { const i = Math.min(m - 1, Math.floor(u)), t = u - i; const A = c[Math.max(0, i - 1)], B = c[i], C = c[i + 1], D = c[Math.min(m, i + 2)];
    if (hard && u >= 6) return [B[0] + (C[0] - B[0]) * t, B[1] + (C[1] - B[1]) * t];
    return [u === 0 || u === m ? 0 : Math.max(0, cr(A[0], B[0], C[0], D[0], t)), cr(A[1], B[1], C[1], D[1], t)]; });
}
// il soffitto dell'abitacolo sopra il punto (x, z) del veicolo i, sotto la lamiera e il rivestimento (3 cm). glass: portiera chiusa,
// contano anche i vetri di lato; se no, fuori dal bordo del tetto il limite sale in fretta (ci si passa sotto con la testa entrando
// e uscendo: niente scalino). Infinity: niente sopra la testa
// senza tetto (P.aperta): sopra i sedili il cielo; con glass resta la lamiera di cofano e coda, per chi ci cammina sopra (js/parkour.js)
export const aperta = (i) => { const P = VEHICLES[i].P; return !!(P && P.aperta && autoDi(P)); };
export function headRoom(i, x, z, glass = false) {
  const v = VEHICLES[i], P = v.P; if (v.two || P.boat || P.plane) return Infinity;
  const m = v.hero ? null : autoDi(P); if (m && P.aperta && !glass) return Infinity;
  if (m) {   // forma disegnata: la quota vera della lamiera, scritta nel file
    const a = Math.abs(x), y = cieloAuto(m, x, z); if (glass) return y === null ? Infinity : y - 0.03;
    const [wr, ed] = bordoAuto(m, z), d = P.L / 2 - z, fr = Math.min(1, Math.max(0, (P.dB - d) / (P.dB - P.dA))), lip = wr + 0.16 + fr * Math.max(0, P.W * 0.95 - wr - 0.12);
    return (a <= wr ? y ?? ed : ed - Math.min(0.05, (a - wr) * 1.5) + Math.max(0, a - lip) * (2.2 + 5 * fr)) - 0.03;
  }
  const s = v.hero ? heroStation(z) : Math.abs(z) < P.L / 2 ? carStation(P, z) : null; if (!s) return Infinity;
  const yb = s[4], wb = s[5], yt0 = s[6], wr = s[7], d = P.L / 2 - z; let yt = Math.max(yt0, yb + 0.02); const a = Math.abs(x), L = (y0, y1, t) => y0 + (y1 - y0) * t, fr = Math.min(1, Math.max(0, v.hero ? (z - 0.3) / 0.75 : (P.dB - d) / (P.dB - P.dA))), lip = wr + 0.16 + fr * Math.max(0, wb - wr - 0.12);   // fr: 1 alla base del parabrezza
  if (!v.hero && d > P.dA && d < P.dB) yt = Math.min(yt, cowl(P) + (P.hr - cowl(P)) * (d - P.dA) / (P.dB - P.dA) + 0.01);   // parabrezza: la scocca vera è fatta di facce piane, sotto la curva
  const ed = yt - 0.05;
  let y; if (a <= wr * 0.72) y = L(yt + 0.018, yt, a / (wr * 0.72)); else if (a <= wr) y = L(yt, ed, (a - wr * 0.72) / (wr * 0.28));
  else if (!glass) y = ed - Math.min(0.05, (a - wr) * 1.5) + Math.max(0, a - lip) * (2.2 + 5 * fr);   // davanti al montante c'è solo il cofano
  else { const xm = (wb + wr) / 2 - (yt - yb) * 0.03, ym = (yb + yt) / 2; y = a <= xm ? L(ed, ym, (a - wr) / Math.max(0.01, xm - wr)) : a <= wb ? L(ym, yb, (a - xm) / Math.max(0.01, wb - xm)) : Infinity; }
  return y - 0.03;
}
// (gt65) tinte dei dettagli del generatore: le stesse delle forme disegnate (tools/auto_tinte.py, tools/auto_ruote.py). In sosta una accanto all'altra,
// plastiche, griglie, targhe, fari e gomme si devono leggere come gli stessi materiali. Vale per ogni veicolo a quattro ruote senza una forma sua
const hx = (r, g, b) => '#' + ((r << 16 | g << 8 | b) + 0x1000000).toString(16).slice(1);
const DETT = { plast: hx(29, 30, 33), bocca: hx(44, 45, 49), fuga: hx(15, 15, 17), metallo: hx(194, 197, 201), sotto: hx(44, 45, 47), targa: hx(222, 223, 219), segno: hx(126, 128, 131), faro: hx(206, 208, 211), lampada: hx(255, 251, 232), coda: hx(116, 9, 14), codaL: hx(176, 20, 26), gomma: hx(24, 24, 25), fondoR: hx(52, 53, 56) };
// hi: modello completo; wheels: ruote incluse nella geometria (false per i veicoli guidabili, che le hanno separate)
function carModelGeo(P, hi, wheels = true) {
  const F = P.L / 2, R = -F;
  const us = hi ? [0, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9] : [0, 2.5, 4, 5, 7, 7.5, 9];
  const NH = us.length - 1, M = NH * 2;
  const ends = hi ? [0, 0.012, 0.04, 0.09, 0.18, 0.32] : [0, 0.1];
  const step = hi ? 0.36 : 1.1;
  let zl = []; for (const q of ends) { zl.push(F - q, R + q); }
  const lim0 = F - ends[ends.length - 1], lim1 = R + ends[ends.length - 1];
  const nI = Math.max(1, Math.round((lim0 - lim1) / step)); for (let k = 1; k < nI; k++) zl.push(lim0 - (lim0 - lim1) * k / nI);
  const AXF = F - P.fa, AXR = R + P.ra, WR = P.wr, RA = WR + 0.09, X2 = assiDi(null, P);
  if (!hi) for (const za of [AXF, AXR]) for (const o of [-RA * 0.92, 0, RA * 0.92]) zl.push(za + o);   // passaruota anche nel modello semplice
  // sezioni obbligate: base e cima del parabrezza, fine tetto, base del lunotto, bordi del cassone
  const keys = [F - P.dA, F - P.dB, R + P.eC, R + P.eD];
  if (P.bed) keys.push(R + P.eD - 0.05, R + 0.07, R + 0.03);
  const bz = P.bz ?? F - (P.dB + (P.L - P.eC - P.dB) * (P.van ? (P.bus ? 0.06 : 0.2) : P.bed ? 0.9 : 0.42)); const pil = [bz]; if (hi && P.van && !P.panel) for (let z = Math.floor((bz - 1) / 1.5) * 1.5 + 0.75; z > R + 0.8; z -= 1.5) if (z < bz - 0.7) pil.push(z);
  if (hi && !P.bed) for (const z of pil) keys.push(z - 0.045, z + 0.045);   // montanti: quello centrale; pulmini e corriere uno ogni metro e mezzo (js/damage.js, paneOf)
  const tol = hi ? 0.05 : 0.12;
  zl = zl.filter((z) => z > F - 1e-6 || z < R + 1e-6 || !keys.some((k) => Math.abs(k - z) < tol));
  for (const k of keys) if (!zl.some((z) => Math.abs(z - k) < 0.012)) zl.push(k);
  const zs = [...new Set(zl.map((z) => +z.toFixed(4)))].sort((a, b) => b - a);
  const pos = [], gh = [], uOf = [], isBed = [];
  for (const z of zs) {
    const s = carStation(P, z); gh.push(s[6] - s[4]); isBed.push(s[8] !== null);
    const hp = profPts(s, us); const ring = [];
    for (let k = 0; k <= NH; k++) { ring.push(hp[k]); uOf.push(us[k]); }
    for (let k = NH - 1; k >= 1; k--) { ring.push([-hp[k][0], hp[k][1]]); uOf.push(us[k]); }
    for (const [x, y0] of ring) {
      let y = y0;
      for (const za of P.sola ? [AXR] : [AXF, AXR]) { const dz = z - za; if (Math.abs(x) > P.W * 0.68 && Math.abs(dz) < RA) { const ya = WR + Math.sqrt(RA * RA - dz * dz) * (Math.abs(x) > P.W * 0.74 ? 1 : 0.6); if (y < ya && y < P.hb) y = Math.min(ya, P.hb + 0.02); } }
      pos.push(x, y, z);
    }
  }
  const nS = zs.length, ri = (k) => (k + M) % M;
  const sideEnd = P.panel ? bz + 0.02 : R + P.eC + (P.van ? 0.08 : P.bed ? 0.06 : 0.14);
  const idxP = [], idxT = [], idxW = [], idxR = [], idxS = [], idxQ = [];   // vernice, finiture; vetri: parabrezza, lunotto, finestrini davanti e dietro
  for (let j = 0; j < nS - 1; j++) {
    const zm = (zs[j] + zs[j + 1]) / 2, dm = F - zm, em = zm - R, gmin = Math.min(gh[j], gh[j + 1]), gmax = Math.max(gh[j], gh[j + 1]);
    const inW = dm > P.dA && dm < P.dB, inR = em > P.eD && em < P.eC, inCab = dm > P.dB && em > P.eC;
    const bedQ = isBed[j] || isBed[j + 1];
    for (let k = 0; k < M; k++) {
      const a = j * M + k, b = j * M + ri(k + 1), c = (j + 1) * M + k, d = (j + 1) * M + ri(k + 1);
      const u0 = Math.min(uOf[k], uOf[ri(k + 1)]), u1 = Math.max(uOf[k], uOf[ri(k + 1)]);
      let tgt = idxP;
      if (bedQ) { if (u0 >= 7) tgt = idxT; }
      else if (u0 >= 5 && gmax > 0.1) {
        if (inW) { if (u0 >= 7.5) tgt = idxW; else if (u1 <= 7 && gmin > 0.1) tgt = idxS; }           // parabrezza dalla base, montante in tinta
        else if (inR) { if (u0 >= 7.5 && !P.panel) tgt = idxR; }                                        // lunotto, montanti in tinta
        else if (inCab && u1 <= 7 && zm > sideEnd) tgt = hi && pil.some((z) => Math.abs(zm - z) < 0.06) ? idxT : zm > bz ? idxS : idxQ;  // finestrini
      }
      tgt.push(a, c, b, b, c, d);
    }
  }
  const capAt = (j, front) => { let cy = 0, cz = 0; for (let k = 0; k < M; k++) { cy += pos[(j * M + k) * 3 + 1]; cz += pos[(j * M + k) * 3 + 2]; } const ci = pos.length / 3; pos.push(0, cy / M, cz / M + (front ? 0.004 : -0.004));
    for (let k = 0; k < M; k++) { const a = j * M + k, b = j * M + ri(k + 1); if (front) idxP.push(ci, a, b); else idxP.push(ci, b, a); } };
  capAt(0, true); capAt(nS - 1, false);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex([...idxP, ...idxW, ...idxR, ...idxS, ...idxQ, ...idxT]); bg.computeVertexNormals();
  const NA = bg.attributes.normal.array;
  // liste non indicizzate: p posizioni, n normali, c colori, m tipo (1 vernice, 0 dettaglio, 2 faro, 3 fanale, 4/5 lampeggiante sx/dx)
  const L = { p: [], n: [], c: [], m: [] };
  const emit = (idx, hex, pm) => { const c = lin(hex); for (const i of idx) { L.p.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); L.n.push(NA[i * 3], NA[i * 3 + 1], NA[i * 3 + 2]); L.c.push(c.r, c.g, c.b); L.m.push(pm); } };
  emit(idxP, '#ffffff', 1); emit(idxT, '#08090b', 0);
  const addGeo = (g, hex, pm = 0) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); const p = q.attributes.position.array, n = q.attributes.normal.array, c = lin(hex);
    for (let i = 0; i < p.length; i++) { L.p.push(p[i]); L.n.push(n[i]); } for (let i = 0; i < p.length / 3; i++) { L.c.push(c.r, c.g, c.b); L.m.push(pm); } };
  // decalcomanie proiettate sulla scocca
  const posa = proiettore(bg), DIRS = { f: [0, 0, -1], r: [0, 0, 1], L: [-1, 0, 0], R: [1, 0, 0], t: [0, -1, 0] };
  const hitP = (dir, u, v) => { const dd = DIRS[dir], o = dir === 'f' ? [u, v, F + 2] : dir === 'r' ? [u, v, R - 2] : dir === 'L' ? [4, v, u] : dir === 'R' ? [-4, v, u] : [u, 6, v];
    return posa(o, dd); };
  const decal = (f, nu, nv, dir, hex, off = 0.008, pm = 0) => {
    const dd = DIRS[dir]; let last = null; const grid = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const [u, v] = f(i / nu, j / nv); let p = hitP(dir, u, v);
      if (!p) p = last ? (dir === 'f' || dir === 'r' ? new THREE.Vector3(u, v, last.z) : dir === 't' ? new THREE.Vector3(u, last.y, v) : new THREE.Vector3(last.x, v, u)) : null;
      if (!p) return; last = p; grid.push(new THREE.Vector3(p.x - dd[0] * off, p.y - dd[1] * off, p.z - dd[2] * off));
    }
    const out = new THREE.Vector3(-dd[0], -dd[1], -dd[2]), c = lin(hex);
    const tri2 = (A, B, C, n) => { n.normalize(); for (const V of [A, B, C]) { L.p.push(V.x, V.y, V.z); L.n.push(n.x, n.y, n.z); L.c.push(c.r, c.g, c.b); L.m.push(pm); } };
    const tri = (a, b, cc) => { const A = grid[a], B = grid[b], C = grid[cc]; const n = B.clone().sub(A).cross(C.clone().sub(A)); if (n.lengthSq() < 1e-12) return; if (n.dot(out) < 0) return tri2(A, C, B, n.negate()); tri2(A, B, C, n); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, cc = a + nv + 1, e = cc + 1; tri(a, cc, b); tri(b, cc, e); }
  };
  const quad = (A, B, C, D) => (u, v) => { const x0 = A[0] + (B[0] - A[0]) * u, y0 = A[1] + (B[1] - A[1]) * u, x1 = D[0] + (C[0] - D[0]) * u, y1 = D[1] + (C[1] - D[1]) * u; return [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v]; };
  const rect = (x0, y0, x1, y1) => quad([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  const circ = (cx, cy, r, ry = r) => (u, v) => [cx + Math.cos(v * Math.PI * 2) * r * u, cy + Math.sin(v * Math.PI * 2) * ry * u];
  const n1 = hi ? 1 : 0;   // suddivisioni extra vicino
  const W = P.W, hf = P.hh - P.nose * 0.55;   // quota dei fari (sotto il bordo del cofano)
  const tt = P.yD - P.tail * 0.5 - (P.bed ? 0.1 : 0);   // quota dei fanali
  const LENS = DETT.faro, BULB = DETT.lampada, TAIL = DETT.coda, TAILB = DETT.codaL;
  for (const sx of [1, -1]) {
    const X = (x) => x * sx, S = sx > 0 ? 'L' : 'R';
    // fari (la parte luminosa è di tipo 2: si accende di notte)
    if (P.hl === 'round') { decal(circ(X(W * 0.64), hf - 0.05, 0.1), 1 + n1, 6 + n1 * 8, 'f', LENS, 0.008, 2); if (hi) decal(circ(X(W * 0.64), hf - 0.05, 0.05), 1, 12, 'f', BULB, 0.012, 2); }
    else if (P.hl === 'oval') { decal(circ(X(W * 0.6), hf - 0.04, 0.13, 0.085), 1 + n1, 6 + n1 * 8, 'f', LENS, 0.008, 2); if (hi) decal(circ(X(W * 0.6), hf - 0.04, 0.06, 0.045), 1, 12, 'f', BULB, 0.012, 2); }
    else if (P.hl === 'square') { decal(rect(X(W * 0.5), hf - 0.15, X(W * 0.9), hf - 0.01), 2 + n1 * 2, 1 + n1, 'f', LENS, 0.008, 2); if (hi) decal(circ(X(W * 0.7), hf - 0.08, 0.045), 1, 10, 'f', BULB, 0.012, 2); }
    else { const th = P.hl === 'slim' ? 0.075 : 0.12;
      decal(quad([X(W * 0.36), hf - th], [X(W * 0.93), hf - th * 0.6], [X(W * 0.93), hf + 0.02], [X(W * 0.38), hf + 0.005]), 3 + n1 * 5, 1 + n1, 'f', DETT.faro, 0.008, 2);
      if (hi) { decal(rect(X(W * 0.42), hf - th + 0.012, X(W * 0.86), hf - th + 0.024), 6, 1, 'f', DETT.lampada, 0.012, 2); decal(circ(X(W * 0.62), hf - th * 0.45, th * 0.32), 1, 10, 'f', BULB, 0.012, 2); } }
    // fanali (tipo 3: si accendono in frenata e di notte)
    if (P.st === 'round') { decal(circ(X(W * 0.66), tt - 0.06, 0.085, 0.075), 1 + n1, 6 + n1 * 6, 'r', TAIL, 0.008, 3); if (hi) decal(circ(X(W * 0.66), tt - 0.06, 0.045, 0.04), 1, 10, 'r', TAILB, 0.012, 3); }
    else if (P.st === 'vert') { decal(rect(X(W * 0.66), tt - 0.3, X(W * 0.86), tt + 0.02), 1 + n1, 2 + n1 * 3, 'r', TAIL, 0.008, 3); if (hi) decal(rect(X(W * 0.69), tt - 0.12, X(W * 0.83), tt - 0.02), 1, 2, 'r', TAILB, 0.012, 3); }
    else { decal(quad([X(W * 0.42), tt - 0.13], [X(W * 0.93), tt - 0.12], [X(W * 0.93), tt + 0.02], [X(W * 0.44), tt]), 2 + n1 * 5, 1 + n1, 'r', TAIL, 0.008, 3); if (hi) decal(rect(X(W * 0.5), tt - 0.06, X(W * 0.9), tt - 0.045), 6, 1, 'r', TAILB, 0.012, 3); }
    if (hi) {
      decal(rect(-P.L / 2 + P.ra + 0.5, P.y0 + 0.07, P.L / 2 - P.fa - 0.5, P.y0 + (P.clad ? 0.2 : 0.13)), 6, 1, S, DETT.plast, 0.006);   // sottoporta
      const maniglia = (z, y) => { decal(rect(z - 0.012, y - 0.011, z + 0.142, y + 0.036), 1, 1, S, DETT.fuga, 0.006); decal(rect(z, y, z + 0.13, y + 0.025), 1, 1, S, '#ffffff', 0.016, 1); };   // in tinta, staccata dalla sua conca in ombra
      const d1 = P.zf ?? F - P.dA - 0.12, d3 = P.zd ?? R + P.eC + 0.2;
      const doors = P.bus ? [d1, bz, 0.2, -0.7] : P.van || P.bed || P.p3 ? [d1, bz] : [d1, bz, Math.min(d3, bz - 0.9)];
      for (const z of doors) decal(rect(z - 0.005, P.y0 + 0.12, z + 0.005, P.hb - 0.01), 1, 6, S, DETT.fuga, 0.005);   // portiere
      maniglia(bz + 0.18, P.hb - 0.09);
      if (!P.van && !P.bed && !P.p3) maniglia(bz - 0.75, P.hb - 0.085);
      if (P.clad) for (const za of [AXF, AXR]) decal((u, v) => { const a = Math.PI * (0.05 + 0.9 * v); const r = RA + 0.02 + 0.05 * u; return [za + Math.cos(a) * r, WR + Math.sin(a) * r]; }, 1, 8, S, DETT.plast, 0.006);
      addGeo(new THREE.SphereGeometry(0.07, 8, 6).scale(1.3, 0.8, 0.6).translate(sx * (W * 0.92 + 0.05), Math.max(cowl(P), P.hb) + 0.07, F - P.dA - 0.16), '#ffffff', 1);   // specchietto in tinta
    }
    if (P.stripe) decal(rect(R + 0.5, P.hb - 0.3, F - 0.6, P.hb - 0.12), hi ? 10 : 4, hi ? 3 : 1, S, P.stripe, 0.007);   // fascia della livrea
  }
  if (P.stripe2) for (const x of [-0.17, 0.17]) decal(rect(x - 0.09, F - P.dA + 0.02, x + 0.09, F - 0.12), 1, hi ? 6 : 3, 't', P.stripe2, 0.007);   // due bande sul cofano
  // griglia, presa d'aria, paraurti, targhe
  decal(rect(-W * 0.3, hf - 0.12, W * 0.3, hf - 0.01), 2 + n1 * 2, 1, 'f', DETT.bocca, 0.008);
  if (P.box) { decal(rect(-W * 0.97, P.y0 + 0.2, W * 0.97, P.y0 + 0.36), 4 + n1 * 4, 1, 'f', DETT.plast, 0.01); decal(rect(-W * 0.97, P.y0 + 0.2, W * 0.97, P.y0 + 0.36), 4 + n1 * 4, 1, 'r', DETT.plast, 0.01); }
  else decal(quad([-W * 0.55, P.y0 + 0.12], [W * 0.55, P.y0 + 0.12], [W * 0.5, P.y0 + 0.26], [-W * 0.5, P.y0 + 0.26]), 3 + n1 * 4, 1, 'f', DETT.bocca, 0.007);
  if (hi) {
    const yf = P.y0 + (P.box ? 0.4 : 0.29);
    decal(rect(-0.275, yf - 0.014, 0.275, yf + 0.119), 3, 1, 'f', DETT.plast, 0.011);
    decal(rect(-0.26, yf, 0.26, yf + 0.105), 3, 1, 'f', DETT.targa, 0.014);
    decal(rect(-0.26, yf, -0.215, yf + 0.105), 1, 1, 'f', '#1f4aa8', 0.017); decal(rect(0.215, yf, 0.26, yf + 0.105), 1, 1, 'f', '#1f4aa8', 0.017);
    const yp = Math.max(P.y0 + 0.5, Math.min(tt - 0.2, P.y0 + 0.62));
    decal(rect(-0.275, yp - 0.119, 0.275, yp + 0.014), 3, 1, 'r', DETT.plast, 0.011);
    decal(rect(-0.26, yp - 0.105, 0.26, yp), 3, 1, 'r', DETT.targa, 0.014);
    decal(rect(-0.26, yp - 0.105, -0.215, yp), 1, 1, 'r', '#1f4aa8', 0.017); decal(rect(0.215, yp - 0.105, 0.26, yp), 1, 1, 'r', '#1f4aa8', 0.017);
    for (let k = 0; k < 7; k++) { const x = (k - 3) * 0.057 + (k < 2 ? -0.012 : k > 4 ? 0.012 : 0); for (const [y, d] of [[yf, 'f'], [yp - 0.105, 'r']]) decal(rect(x - 0.019, y + 0.02, x + 0.019, y + 0.085), 1, 1, d, DETT.segno, 0.017); }   // sette segni, come le forme disegnate viste da vicino
    if (!P.box) decal(quad([-W * 0.75, P.y0 + 0.1], [W * 0.75, P.y0 + 0.1], [W * 0.7, P.y0 + 0.2], [-W * 0.7, P.y0 + 0.2]), 6, 1, 'r', DETT.plast, 0.007);   // paraurti
    if (P.rails) for (const sx of [1, -1]) addGeo(new THREE.BoxGeometry(0.035, 0.035, P.L - P.dB - P.eC - 0.1).translate(sx * W * 0.6, P.hr + 0.03, F - (P.dB + P.L - P.eC) / 2), DETT.plast);
  }
  // accessori: alettoni, lampeggianti, insegna del taxi, ruota di scorta, cassone chiuso, scala
  const roofMid = F - (P.dB + P.L - P.eC) / 2;
  if (P.spoiler === 'roof') addGeo(new THREE.BoxGeometry(W * 1.2, 0.035, 0.24).rotateX(-0.12).translate(0, P.hr + 0.005, R + P.eC - 0.06), '#ffffff', 1);
  if (P.spoiler === 'lip') addGeo(new THREE.BoxGeometry(W * 1.7, 0.05, 0.16).rotateX(-0.3).translate(0, P.yD + 0.04, R + 0.12), '#ffffff', 1);
  if (P.spoiler === 'wing') { addGeo(new THREE.BoxGeometry(W * 1.86, 0.035, 0.3).rotateX(-0.1).translate(0, P.yD + 0.26, R + 0.24), '#101113'); for (const sx of [1, -1]) addGeo(new THREE.BoxGeometry(0.04, 0.26, 0.16).translate(sx * W * 0.62, P.yD + 0.13, R + 0.26), '#101113'); }
  if (P.bar) { for (const sx of [1, -1]) addGeo(new THREE.BoxGeometry(W * 0.52, 0.1, 0.2).translate(sx * W * 0.3, P.hr + 0.075, roofMid + (P.van ? (P.L - P.dB - P.eC) * 0.4 : 0.1)), '#2a59d8', sx > 0 ? 4 : 5);
    addGeo(new THREE.BoxGeometry(W * 0.12, 0.08, 0.2).translate(0, P.hr + 0.065, roofMid + (P.van ? (P.L - P.dB - P.eC) * 0.4 : 0.1)), '#d9dde2'); }
  if (P.sign) addGeo(new THREE.BoxGeometry(0.46, 0.13, 0.16).translate(0, P.hr + 0.085, roofMid + 0.1), P.sign, 2);
  if (P.spare) { addGeo(new THREE.CylinderGeometry(WR * 0.92, WR * 0.92, 0.2, hi ? 12 : 7).rotateX(Math.PI / 2).translate(0.12, P.hb - 0.08, R - 0.1), DETT.gomma); if (hi) addGeo(new THREE.CylinderGeometry(WR * 0.5, WR * 0.5, 0.04, 10).rotateX(Math.PI / 2).translate(0.12, P.hb - 0.08, R - 0.21), DETT.metallo); }
  if (P.cargo) { const z0 = R + 0.06, z1 = R + P.eD - 0.1, yb = P.yD - 0.02;
    addGeo(new THREE.BoxGeometry(W * 2.06, P.cargo - yb, z1 - z0).translate(0, (P.cargo + yb) / 2, (z0 + z1) / 2), P.cargoCol || '#e4e4de');
    if (hi) for (const sx of [1, -1]) addGeo(new THREE.BoxGeometry(0.02, 0.05, z1 - z0).translate(sx * W * 1.035, yb + 0.03, (z0 + z1) / 2), DETT.plast);
    if (P.ladder) { for (const sx of [1, -1]) addGeo(new THREE.BoxGeometry(0.06, 0.06, z1 - z0 + 0.5).translate(sx * 0.26, P.cargo + 0.12, (z0 + z1) / 2 + 0.2), '#c9ced4'); if (hi) for (let q = 0; q < 9; q++) addGeo(new THREE.BoxGeometry(0.5, 0.035, 0.04).translate(0, P.cargo + 0.12, z0 + 0.2 + q * (z1 - z0) / 9), '#c9ced4'); }
  }
  // ruote: gomma, cerchio a 5 razze o coppa (vicino), solo la gomma da lontano
  const giri = [];   // [primo vertice, ultimo, centro] di ogni ruota (js/ruote.js)
  if (wheels) for (const [x, z] of [[1, AXF], [-1, AXF], [1, AXR], [-1, AXR]]) {
    const g = wheelGeo(P, hi, x); const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, X = x * (z === AXF ? X2.ant : X2.post); giri.push([L.m.length, L.m.length + p.length / 3, X, WR, z]);
    for (let i = 0; i < p.length; i += 3) { L.p.push(p[i] + X, p[i + 1] + WR, p[i + 2] + z); L.n.push(n[i], n[i + 1], n[i + 2]); L.c.push(c[i], c[i + 1], c[i + 2]); L.m.push(0); }
  }
  // fondo scuro
  if (hi) addGeo(new THREE.BoxGeometry(P.W * 1.3, 0.12, P.L - 0.7).translate(0, P.y0 + 0.08, 0), DETT.sotto);
  // abitacolo (gt56, js/cabin.js) e, per ultimi, i vetri: chi li disegna trasparenti (js/glass.js) ferma la scocca a gStart
  if (hi) { const C = cabinGeo(P, P.tone || 0); for (const [a, b] of [[L.p, C.pos], [L.n, C.nor], [L.c, C.col]]) for (let i = 0; i < b.length; i++) a.push(b[i]); for (let i = 0; i < C.n; i++) L.m.push(8); }
  const gStart = L.m.length;
  emit(idxW, '#141a21', GLASS_PM(TINT.wind)); emit(idxS, '#141a21', GLASS_PM(TINT.side)); emit(idxQ, '#141a21', GLASS_PM(P.van ? TINT.van : TINT.rside)); emit(idxR, '#141a21', GLASS_PM(TINT.rear));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3)); g.setAttribute('pm', new THREE.Float32BufferAttribute(L.m, 1)); g.computeBoundingSphere(); g.userData.gStart = gStart; g.userData.cStart = gStart;
  if (giri.length) { g.userData.ruota = new Int16Array(L.m.length * 4); for (const q of giri) segnaRuota(g.userData.ruota, ...q); }
  bg.dispose();
  return g;
}
// quanto sono scuri i vetri: parabrezza chiaro, finestrini davanti un po' meno, dietro e lunotto fumé
export const TINT = { wind: 0.24, side: 0.36, van: 0.45, rside: 0.5, rear: 0.56, roof: 0.64 };
// codici dei vetri nel file delle auto disegnate (js/auto.js) → attributo pm
const VETRI = { 10: GLASS_PM(TINT.wind), 11: GLASS_PM(TINT.side), 12: GLASS_PM(TINT.rside), 13: GLASS_PM(TINT.rear), 14: GLASS_PM(TINT.van), 16: GLASS_PM(TINT.roof) };
// una ruota centrata nell'origine (asse x), lato esterno verso x = side
const WHEELS = new Map();
// rim: colore dei cerchi verniciati (gt58, js/tunelook.js); senza, quelli di serie
export function wheelGeo(P, hi, side, rim = null, post = false) {
  const m = autoDi(P); if (m) return ruotaAuto(m, P, hi ? 'guidata' : 'lontana', side, rim, post);
  const key = P.wr + '|' + (hi ? 1 : 0) + '|' + side + '|' + (P.cap ? 1 : 0) + (rim ? '|' + rim : ''); let g = WHEELS.get(key); if (g) return g;
  const WR = P.wr, parts = [], add = (q, hex) => { const nq = q.index ? q.toNonIndexed() : q; nq.computeVertexNormals(); const c = lin(hex), n = nq.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } nq.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(nq); };
  add(new THREE.CylinderGeometry(WR, WR, 0.2, hi ? 12 : 6).rotateZ(Math.PI / 2), DETT.gomma);
  if (hi) {
    if (P.cap) add(new THREE.CylinderGeometry(WR * 0.62, WR * 0.66, 0.025, 12).rotateZ(Math.PI / 2).translate(side * 0.1, 0, 0), rim || DETT.metallo);
    else { add(new THREE.CylinderGeometry(WR * 0.66, WR * 0.66, 0.02, 12).rotateZ(Math.PI / 2).translate(side * 0.095, 0, 0), rim ? '#1d1e21' : DETT.fondoR);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; add(new THREE.BoxGeometry(0.02, WR * 0.6, 0.06).translate(0, WR * 0.3, 0).rotateX(a).translate(side * 0.105, 0, 0), rim || DETT.metallo);
      if (rim) add(new THREE.TorusGeometry(WR * 0.62, WR * 0.05, 5, 18).rotateY(Math.PI / 2).translate(side * 0.1, 0, 0), rim); } }   // il bordo: da lontano il colore si legge
  }
  let np = 0; for (const q of parts) np += q.attributes.position.count;
  const p = new Float32Array(np * 3), n = new Float32Array(np * 3), c = new Float32Array(np * 3); let o = 0;
  for (const q of parts) { p.set(q.attributes.position.array, o); n.set(q.attributes.normal.array, o); c.set(q.attributes.color.array, o); o += q.attributes.position.count * 3; }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('pm', new THREE.BufferAttribute(new Float32Array(np), 1));
  WHEELS.set(key, g); return g;
}

// ---- geometrie pronte. Vicino ogni veicolo ha il suo modello; da lontano quelli della stessa forma ne condividono uno.
const HI = new Map(), LO = new Map();
// (gt65) la forma di lontano. Una disegnata ha la sua: a 30 m cambiano la faccia, i fanali, le bocche, il tetto. La divide con la sua scocca solo
// la versione che cambia le porte e nient'altro (tools/auto.mjs misura che da là non si distinguano). Quelle del generatore ne hanno una per scocca, tranne le più lunghe o con la livrea
const BASE = {}; for (const v of VEHICLES) if (v.s && !v.mod && !v.o && !BASE[v.s]) BASE[v.s] = v;
const propria = (v) => { const B = BASE[v.s], o = v.o; if (!B || v === B) return false; if (!v.mod) return !!(o && (o.L || o.bar || o.stripe || o.cargoCol)); return !(!v.P.p3 !== !B.P.p3 && v.casa === B.casa && v.gen === B.gen && ['hr', 'y0', 'L', 'W'].every((k) => v.P[k] === B.P[k])); };
const modelGeo = (P, hi, wheels = true, rider = null) => (P.air ? airGeo(P.k, hi) : P.boat || P.plane ? boatGeo(P.k, hi) : P.two ? bikeModelGeo(P, hi, wheels, rider) : autoDi(P) ? scoccaAuto(autoDi(P), P, hi ? (wheels ? 'vicina' : 'guidata') : 'lontana', VETRI) : carModelGeo(P, hi, wheels));
// (gt67) la vicina di una disegnata arriva quando serve (js/main.js, guidate): finché non c'è fa le sue veci la lontana, che ha i vetri opachi e non si
// tiene qui. vicinaPronta: arrivata e già fatta. Farla costa qualche millisecondo: chi disegna a ogni fotogramma aspetta che main.js trovi un momento libero
const vicinaFatta = (i, geo) => { const g = [{ geo, colored: true, mat: CAR_MAT }], s = geo.userData.gStart; if (s) geo.setDrawRange(0, s); HI.set(i, g); return g; };
export const vicinaPronta = (i) => HI.has(i) || !autoDi(VEHICLES[i].P);
export function vehHi(i) { let g = HI.get(i); if (!g) { if (!haVicina(VEHICLES[i].P)) return vehLo(i); g = vicinaFatta(i, modelGeo(VEHICLES[i].P, true)); } return g; }   // senza vetri: vicino li disegna js/glass.js, tutti insieme
export function vehLo(i) { const v = VEHICLES[i], sua = propria(v), key = sua ? v.k : v.s; let g = LO.get(key); if (!g) { g = [{ geo: modelGeo(v.mod && !sua ? BASE[v.s].P : v.P, false), colored: true, mat: CAR_MAT }]; g.key = key; LO.set(key, g); } return g; }
// nel traffico gli scooter e le moto hanno chi li guida (sempre lo stesso per tipo: le istanze condividono la geometria)
const RIDER = new Map();
export const clearRiders = () => RIDER.clear();   // i piloti cambiano corpo (js/main.js)
export function vehTraffic(i) { const v = VEHICLES[i]; if (!v.two) return vehHi(i); let g = RIDER.get(i); if (!g) { g = [{ geo: bikeModelGeo(v.P, true, true, i * 7 + 3), colored: true, mat: CAR_MAT }]; RIDER.set(i, g); } return g; }
export const loKey = (i) => vehLo(i).key;

// (gt67) ruota e pedivelle di moto e biciclette: una volta per modello, come le ruote delle auto. Prima si rifacevano a ogni moto urtata o presa, e restavano
// nella scheda grafica per sempre
const RUOTE2 = new Map(), ruote2 = (i) => { let g = RUOTE2.get(i); if (!g) { const P = VEHICLES[i].P; RUOTE2.set(i, g = [bikeWheelGeo(P, true), P.bici ? biciCrankGeo(P, true) : null]); } return g; };

// pianale del carro attrezzi, nelle quote del mezzo (z da -3.56 a 1.46, piano di carico a 1.075); posizione e giro li dà js/rimozione.js
let PONTE = null;
function faiPonte() {
  if (!PONTE) {
    const B = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), L = [];
    L.push([B(-1.135, 1.135, 1.0, 1.06, -3.56, 1.46), 0]); for (let z = -3.4; z < 1.4; z += 0.3) L.push([B(-1.05, 1.05, 1.06, 1.075, z, z + 0.05), 0]);   // piano e nervature
    for (const s of [-1, 1]) { const x = s > 0 ? [1.075, 1.135] : [-1.135, -1.075]; L.push([B(...x, 1.06, 1.15, -3.56, 1.46), 1]); L.push([B(...(s > 0 ? [0.5, 0.62] : [-0.62, -0.5]), 0.9, 1.0, -3.5, 1.4), 2]); }
    L.push([B(-0.28, 0.28, 1.06, 1.3, 1.1, 1.42), 2]); L.push([new THREE.CylinderGeometry(0.1, 0.1, 0.5, 12).rotateZ(Math.PI / 2).translate(0, 1.22, 1.0), 1]);   // verricello
    const M = [[0x8d9196, 0.45, 0.6], [0xe2a61e, 0.55, 0.1], [0x2a2d30, 0.7, 0.3]].map(([color, roughness, metalness]) => new THREE.MeshStandardMaterial({ color, roughness, metalness }));
    PONTE = M.map((mat, k) => { const P = [], N = [], I = []; for (const [g, q] of L) if (q === k) { const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return [g, mat]; });
  }
  const G = new THREE.Group(); for (const [g, m] of PONTE) { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; G.add(q); } return G;
}

// ---- veicolo guidabile (non la Maestrale, che ha il suo modello): scocca + quattro ruote che girano e sterzano
export function driveModel(i, colorHex) {
  const v = VEHICLES[i], P = v.P; if (P.air) return airModel(P, i, colorHex);   // velivoli: le parti mobili le tiene il loro rig (js/aerei.js)
  const mat = carMaterial();
  mat.userData.u.uPaint.value.per(v).setHex(colorHex);
  const bozza = provvisorio(P); if (bozza > 1) chiediVicina(P); chiediGuidata(P); const geo = driveGeo(i);   // bozza (gt65): il modello intero non è ancora arrivato, intanto c'è la scocca vicina (1) o la lontana (2); chi tiene il modello lo cambia quando arriva di meglio (js/main.js, js/dealer.js)
  const group = new THREE.Group(), bodyM = new THREE.Mesh(geo, geo.groups.length ? [mat, GLASS] : mat); bodyM.castShadow = true; bodyM.renderOrder = 4; bodyM.userData.scocca = true; group.add(bodyM);   // renderOrder: i vetri dopo mare e strisce, come in js/glass.js
  const wheels = [], F = P.L / 2;
  if (P.boat || P.plane) {   // in mare: niente ruote; l'idrovolante ha l'elica (gira come una ruota, attorno al suo asse)
    mat.userData.u.uShell.value = 0;   // il rovescio è lo scafo stesso
    if (P.plane) { const steer = new THREE.Group(), spin = new THREE.Mesh(propGeo(), mat); steer.position.set(...PROP_AT); steer.rotation.y = Math.PI / 2; steer.add(spin); group.add(steer); wheels.push({ steer, spin, front: false, prop: true }); }
    return { group, wheels, mat, u: mat.userData.u, veh: i, boat: !!P.boat, plane: !!P.plane };
  }
  if (P.two) {   // due ruote in mezzo: davanti sterza
    for (const [z, front] of [[F - P.fa, true], [-F + P.ra, false]]) {
      const steer = new THREE.Group(), spin = new THREE.Mesh(ruote2(i)[0], mat); spin.castShadow = true;
      steer.position.set(0, P.wr, z); steer.add(spin); group.add(steer); wheels.push({ steer, spin, front });
    }
    let crank = null;   // bicicletta: le pedivelle girano a parte (js/bicycles.js)
    if (P.bici) { const D = biciDims(P); crank = new THREE.Mesh(ruote2(i)[1], mat); crank.castShadow = true; crank.position.set(0, D.yB, D.zB); group.add(crank); }
    return { group, wheels, mat, u: mat.userData.u, veh: i, two: true, crank };
  }
  const m = autoDi(P), X = assiDi(m, P);
  for (const [x, z, front] of [[1, F - P.fa, true], [-1, F - P.fa, true], [1, -F + P.ra, false], [-1, -F + P.ra, false]]) {
    const steer = new THREE.Group(), spin = new THREE.Mesh(wheelGeo(P, true, x, null, !front), mat); spin.castShadow = true;
    steer.position.set(x * (front ? X.ant : X.post), P.wr, z); steer.add(spin); group.add(steer); wheels.push({ steer, spin, front });
    const pinza = m && pinzaAuto(m, P, x, !front); if (pinza) { steer.add(new THREE.Mesh(pinza, mat)); }   // sterza ma non gira
  }
  const g = m && alaDiSerie(m); let ala = null; if (g) { ala = new THREE.Mesh(g, mat); ala.castShadow = true; ala.userData.pezzo = g.userData.pz[0]; group.add(ala); }   // alettone di serie: l'officina lo toglie per montarne un altro (js/tunelook.js)
  const ponte = v.ponte ? faiPonte() : null; if (ponte) group.add(ponte);   // (gt101) il pianale del carro attrezzi scorre e si inclina: nel modello intero è un pezzo a parte
  for (const q of m ? lentiAuto(m) : []) { const l = new THREE.Mesh(q, LENTE); l.renderOrder = 4; l.userData.pezzo = q.userData.pz[0]; l.userData.lente = true; group.add(l); }   // vetri dei fari
  return { group, wheels, mat, u: mat.userData.u, veh: i, ala, dis: !!m, bozza, ponte };
}
driveModel.cache = new Map();
export const haDrive = (i) => driveModel.cache.has(i);   // la geometria guidabile è già fatta
// geometria della scocca guidabile: due gruppi, la carrozzeria (materiale suo) e i vetri (GLASS, uno per tutte)
export function driveGeo(i) { return driveModel.cache.get(i) || guidabile(i, modelGeo(VEHICLES[i].P, true, false)); }
function guidabile(i, geo) {
  const n = geo.index ? geo.index.count : geo.attributes.position.count, s = geo.userData.gStart;
  if (s !== undefined && s < n) { geo.addGroup(0, s, 0); geo.addGroup(s, n - s, 1); }
  driveModel.cache.set(i, geo); return geo;
}
// (gt67) le stesse a tappe, per chi le prepara prima che servano: la guidabile e la vicina di una forma disegnata (le altre costano poco). Se intanto
// qualcuno l'ha fatta di filato, o è arrivato un livello migliore, resta quella
export function* driveGeoA(i) { const P = VEHICLES[i].P, m = autoDi(P); if (driveModel.cache.has(i)) return; if (!m) return void driveGeo(i); const buona = provvisorio(P), g = yield* scoccaA(m, P, 'guidata', VETRI); if (!driveModel.cache.has(i) && provvisorio(P) === buona) guidabile(i, g); }
export function* vicinaA(i) { const P = VEHICLES[i].P, m = autoDi(P); if (HI.has(i) || !m || !haVicina(P)) return; const g = yield* scoccaA(m, P, 'vicina', VETRI); if (!HI.has(i)) vicinaFatta(i, g); }
// (gt52) i modelli di ogni tipo (guidabile, traffico, in sosta da lontano) da preparare in anticipo, uno per volta:
// la prima volta ognuno costa decine di millisecondi, meglio a gioco fermo che alla prima auto urtata o incrociata
export function warmTasks() {
  const out = [];
  const order = VEHICLES.map((v, i) => i).sort((a, b) => (VEHICLES[b].tw || 0) - (VEHICLES[a].tw || 0));   // prima i più comuni nel traffico
  for (const i of order) {
    const v = VEHICLES[i]; if (v.hero) continue;   // la Maestrale ha il suo modello (js/models.js)
    if (v.P.air) { for (const f of airWarm(v.P.k)) { f.pesante = true; out.push(f); } continue; }   // pesante: decine di millisecondi in un colpo, solo a gioco fermo
    out.push(() => { if (haGuidata(v.P)) driveGeo(i); if (v.two) ruote2(i); });   // (gt67) i livelli non ancora arrivati si preparano quando arrivano (js/main.js)
    if (!v.P.boat && !v.P.plane) out.push(...warmTraffico(i), () => vehLo(i));
  }
  return out;
}
export const warmTraffico = (i) => [() => vehTraffic(i), () => vehTraffic(i).forEach((q) => perTraffico(q.geo))];   // (gt66) anche le ruote che girano: contare le razze costa qualche millisecondo
// (gt64) è arrivato il file delle auto disegnate: via le geometrie fatte intanto col generatore, si rifanno alla prossima richiesta. Chi le
// ha già in scena le cambia da sé (js/main.js). Restano in memoria solo quelle ancora in uso
quandoAuto(() => { for (const v of VEHICLES) if (v.P.L && !v.hero && !v.two && !v.boat && !v.plane && autoDi(v.P)) { HI.delete(v.i); LO.delete(v.s); LO.delete(v.k); driveModel.cache.delete(v.i); } });
const viaGuidata = (v) => { const g = driveModel.cache.get(v.i); if (g) { g.dispose(); driveModel.cache.delete(v.i); } };
quandoGuidata((mod) => { for (const v of VEHICLES) if (v.P.mod === mod) viaGuidata(v); });   // (gt65) arrivata o buttata via: chi la sta ancora disegnando la ricarica da sé
quandoVicina((mod) => { for (const v of VEHICLES) if (v.P.mod === mod) { HI.delete(v.i); if (!haGuidata(v.P)) viaGuidata(v); } });
// barche e idrovolante: il veicolo del catalogo per ogni tipo di barca dei dati del mare (data/barche.json)
export const BOAT_VEH = { gozzo: 'gozzo', gommone: 'delfino', motoscafo: 'ricciola', cabinato: 'cernia', acquascooter: 'murena', idrovolante: 'albatro' };

// (gt89) come si cambia, di fabbrica: 'leva' nei modelli semplici, vecchi e da lavoro, 'palette' dietro al volante nelle automatiche che si possono comandare,
// 'auto' dove di marce non ce n'è (elettriche, scooter). Una voce cam nel catalogo vince sulla regola
export function cambioDi(i) {
  const v = VEHICLES[i]; if (v.cam) return v.cam; if (v.ev || v.cvt || v.two || v.boat || v.plane) return 'auto'; if (v.hero) return 'palette';
  if (v.old || v.g5 || v.gen === 'classica' || v.gen === 'lavoro' || v.gen === 'piccola') return 'leva'; if (v.s === 'corriera') return 'auto'; if (v.big) return 'leva';
  return v.gen === 'super' || v.gen === 'premium' || v.val >= 22000 ? 'palette' : 'leva';
}
