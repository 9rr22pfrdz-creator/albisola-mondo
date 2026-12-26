// Albisola GT – gioco: avvio, scena, auto, comandi, camere, HUD.
import * as THREE from 'three';
import { World, makeTextures, makeMaterials } from './world.js?v=gt72';
import { Car, DRIVE, polyPush as polyPushLocal } from './car.js?v=gt72';
import { CarAudio } from './audio.js?v=gt72';
import { playerCar, setCarLevel, freeCarMat, carMaterial, GLASS, GLASS_AEREI, GLASS_B, LENTE } from './models.js?v=gt72';
import { Glass } from './glass.js?v=gt72';
import { VEHICLES, VEH, specOf, driveModel, driveGeo, driveGeoA, haDrive, vicinaA, vehTraffic, vehicleColor, BOAT_VEH, warmTasks, warmTraffico } from './vehicles.js?v=gt72';
import { Sgommate } from './sgommate.js?v=gt72';   // segni e fumo delle gomme (gt63)
import { TUNE, applyTune, cleanTune, packTune, tuneSummary, isStock, resale, tuneValue, perfTune, segnaPrima, genDi, tutto } from './tuning.js?v=gt72';
import { perTraffico, passoVisto, passoMax, posaRuote, rotolaModello, strada } from './ruote.js?v=gt72';
import { caricaAuto, quandoAuto, autoDi, haGuidata, haVicina, chiediGuidata, chiediVicina, chiediCerchi, daRifare, liberaGuidate, tettoGuidate, quandoGuidata, quandoVicina, quandoCerchi, statoGuidate } from './auto.js?v=gt72';   // auto disegnate a parte (gt64)
import { applyLook, neonLevel, exhaustOf, flameColor, LOOK_MATS } from './tunelook.js?v=gt72';
import { Officina } from './officina.js?v=gt72';
import { Marina, Wakes, SeaTraffic, HELM, BOAT_SHAPES, boatColor, seaWave } from './boats.js?v=gt72';
import { Mare } from './mare.js?v=gt72';
import { Traffic } from './traffic.js?v=gt72';
import { contact, impulse, separate, slide, pushOut, inertia, carBody, carWrite } from './bodies.js?v=gt72';
import { ballo, Spinta } from './urti.js?v=gt72'; import { molle } from './molle.js?v=gt72';   // quanto è rigida la scocca (gt72)
import { Dmg, Parts, HP, robust, TOUGH, DMG_MATS, rayCar, preparaDanni, danniPronti, geoDanni, passoUrti } from './damage.js?v=gt72';
import { Provini, campione } from './provini.js?v=gt72';
import { RIB, togli, eredita, causa, scoppio, passo as rovescia } from './ribalta.js?v=gt72'; import { Cappotto } from './cappotto.js?v=gt72';
import { Mappe3D } from './mappe3d.js?v=gt72'; import { Scalda } from './scalda.js?v=gt72'; import * as LAV from './lavori.js?v=gt72';
import { passoUniti } from './uniti.js?v=gt72';   // il tempo del fotogramma e i lavori a tappe (gt67)
import { FX, Flames } from './fx.js?v=gt72';
import { loadGame, saveGame, clearGame, newGame, zoneAt, statRows, fmtMoney, fmtTime, Help, Banner } from './hud.js?v=gt72';
import { riporta, fuori } from './vecchi.js?v=gt72';
import { Walker, makeHero } from './foot.js?v=gt72';
import { Parkour } from './parkour.js?v=gt72';
import { Rotola, dannoCaduta } from './rotola.js?v=gt72';
import { InCorsa } from './incorsa.js?v=gt72';
import { loadPersona } from './persona.js?v=gt72';
import { loadGente, GENTE, genteReady } from './gente.js?v=gt72';
import { figura, lookStreet, pilota } from './figura.js?v=gt72';
import { PILOTI, PH0, biciDims, largoGomma } from './bikes.js?v=gt72'; import { clearRiders } from './vehicles.js?v=gt72'; import { ridePose } from './occupants.js?v=gt72'; import { pedalPose } from './bicycles.js?v=gt72';   // per i piloti cotti
import { normLook } from './look.js?v=gt72';
import { Crowd } from './peds.js?v=gt72';
import { Board } from './board.js?v=gt72';
import { Occupants, seatOf } from './occupants.js?v=gt72';
import { Drivers, HeroSeat } from './drivers.js?v=gt72';
import { HeroPedal, BikeRacks, biciRide } from './bicycles.js?v=gt72';
import { HeroMoto } from './sella.js?v=gt72';
import { Pickups } from './pickups.js?v=gt72';
import { Arms, ARMS, ICON, ORDER } from './weapons.js?v=gt72';
import { Explosives } from './explosives.js?v=gt72';
import { loadSignFonts } from './signs.js?v=gt72';
import { Campi } from './campo.js?v=gt72';   // (gt59 campo)
import { DN, dnUpdate, dnClock, dnMaterials, lightMaterial, MACCHIE, lampSetup, lampUpdate, LAMPS } from './daynight.js?v=gt72';
import { Mechanic, serviceView, roomPlan, roomToWorld } from './workshop.js?v=gt72';
import { garLocal, WT as GWT } from './garages.js?v=gt72';
import { Interior } from './interior.js?v=gt72';
import { Heist } from './heist.js?v=gt72';
import { holdItem, dropItem, sipArm } from './rooms.js?v=gt72';
import { ShopMenu } from './shopmenu.js?v=gt72';
import { MENUS, GUNP, GUNSUB, AMMON, KINDN, foodList } from './menus.js?v=gt72';
import { dealDesk, dealerCard, saloni, saloniLusso } from './dealer.js?v=gt72';
import { normWardrobe, modaInfo, modaType } from './clothes.js?v=gt72';
import { SALONN, salonKind, salonInfo } from './salon.js?v=gt72';
import { homeLines, sellPrice, SIZEN, wakeHour } from './home.js?v=gt72';
import { MapView } from './mapview.js?v=gt72';
import { Router, progress, say, fmtDist, drawArrow } from './nav.js?v=gt72';
import { NavFX } from './navfx.js?v=gt72';
import { Rescue } from './rescue.js?v=gt72';
import { Ombre, pendenza } from './ombre.js?v=gt72';
import { Activities } from './activities.js?v=gt72';
import { Stunts } from './stunts.js?v=gt72';
import { Ceramics } from './ceramics.js?v=gt72';
import { Sfide, FILTRI, PRONTE as SFIDE_PRONTE } from './sfide.js?v=gt72';   // (gt71) sfide e modalità foto
import { Segni } from './segni.js?v=gt72';
import { Foto } from './foto.js?v=gt72';
import { leggiLontano } from './lontano.js?v=gt72';
import { keepPrograms } from './progs.js?v=gt72';
import { updateCaselli } from './caselli.js?v=gt72';
import { icona, metti } from './icone.js?v=gt72';
import { Strumenti, letture } from './strumenti.js?v=gt72';
import { Comandi, Bloccato, colpetto } from './comandi.js?v=gt72';
import { Joy } from './pad.js?v=gt72';
import { Controller, FARI } from './padgioco.js?v=gt72';
import { Ruota } from './ruota.js?v=gt72';
import { aiuto } from './padaiuti.js?v=gt72';
import { Pausa } from './pausa.js?v=gt72';
import { Sviluppo } from './sviluppatore.js?v=gt72';
import { Velivoli, isAir, isTerra, startAir } from './velivoli.js?v=gt72';   // (gt59 velivoli)

const V = 'gt72';
const Q = new URLSearchParams(location.search);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');
const $ = (s) => document.querySelector(s);
const status = (t, p) => { $('#loadmsg').textContent = t; if (p !== undefined) $('#bar em').style.width = Math.round(p * 100) + '%'; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------- impostazioni (salvate)
const OPT = Object.assign({ steer: 'slider', gear: 'auto', assist: 'on', drive: 'gt63', hero: 'new', vol: 0.8, q: isTouch ? 'mid' : 'high', mini: true }, JSON.parse(localStorage.getItem('albgt.opt') || '{}'));
if (Q.get('q')) OPT.q = Q.get('q');
if (OPT.guidaV !== 63) { if (OPT.drive === 'gt51') OPT.drive = 'gt63'; OPT.guidaV = 63; }   // (gt63) gt51 era la guida predefinita, non una scelta: chi l'ha salvata passa alla nuova una volta sola; chi ha la classica la tiene
const saveOpt = () => localStorage.setItem('albgt.opt', JSON.stringify(OPT));
lampSetup({ low: 6, mid: 16, high: 24 }[OPT.q] || 16);   // lampioni e fari vicini fanno luce davvero (js/daynight.js)
const QUAL = { low: { dpr: 1, shadow: 0, near: 320, far: 2600 }, mid: { dpr: 1.5, shadow: 1024, near: 400, far: 3200 }, high: { dpr: 2, shadow: 2048, near: 520, far: 4000 } }[OPT.q] || {};

// ---------------- dati
const PERSONA_READY = loadPersona('?v=' + V);   // corpo, mosse e trame del protagonista: si scaricano intanto
caricaAuto('?v=' + V);   // misure e modelli lontani delle auto disegnate (js/auto.js), il resto a richiesta; finché non arriva, o senza, le fa il generatore
loadGente('?v=' + V).catch(() => {});   // corpi e trame della gente (js/gente.js); senza, resta quella a blocchi
status('Carico la mappa…', 0.05);
const meta = await (await fetch('data/meta.json?v=' + V)).json();
// nomi delle zone (tools/build_zones.py); senza il file il gioco va lo stesso
const ZONES = await fetch('data/zones.json?v=' + V).then(r => r.ok ? r.json() : []).catch(() => []);
// officine col portone aperto (tools/garages.mjs): [x, z, 0 officina / 1 gommista, nome, direzione verso l'interno] per le icone
// delle mappe e per tenere sgombro lo spazio davanti (World.clearWays)
const GARS = await fetch('data/garages.json?v=' + V).then(r => r.ok ? r.json() : []).catch(() => []);
// armerie inventate (tools/armerie.mjs): dove stanno nei palazzi, nome, punto davanti alla porta per le mappe
const GUNS = await fetch('data/armerie.json?v=' + V).then(r => r.ok ? r.json() : []).catch(() => []);
// negozi con la porta (tools/negozi.mjs): bar, ristoranti, armerie… (categoria, nome, punto sul marciapiede); ci si entra a piedi
const DOORS = await fetch('data/negozi.json?v=' + V).then(r => r.ok ? r.json() : []).catch(() => []);
// case (tools/case.mjs, gt53): appartamenti in vendita e un rifugio per città; il portone si apre come le porte dei negozi
const HOMES = await fetch('data/case.json?v=' + V).then(r => r.ok ? r.json() : []).catch(() => []);
const PASSEGGIATE = [{ x: 300, z: 860 }, { x: -900, z: 1250 }];   // Passeggiata Montale, Lungomare degli Artisti
saloni(DOORS);   // che cosa vende ogni concessionario (js/dealer.js)
DOORS.push(...HOMES);
// attività (tools/attivita.mjs): gare, rampe dei salti unici, ceramiche nascoste, il cortile del Ricettatore
const ACTD = await fetch('data/attivita.json?v=' + V).then(r => r.ok ? r.json() : null).catch(() => null);
// (gt71) sfide (tools/sfide.mjs): autovelox, percorsi di anelli, lanci di precisione
const SFD = await fetch('data/sfide.json?v=' + V).then(r => r.ok ? r.json() : null).catch(() => null);
// mare (tools/barche.mjs): barche ormeggiate ai moli e gozzi sulle spiagge, l'idrovolante, le rotte al largo, i porti
const SCALE = await fetch('data/scale.json?v=' + V).then(r => r.ok ? r.json() : null).catch(() => null);
const SEAD = await fetch('data/barche.json?v=' + V).then(r => r.ok ? r.json() : null).catch(() => null);
// (gt59 campo) campi di volo ed eliporti (tools/spianate.py): piste, hangar, posti dei velivoli
const PISTE = await fetch('data/piste.json?v=' + V).then(r => r.ok ? r.json() : null).catch(() => null);
const VPISTE = PISTE;   // (gt59 velivoli) lo stesso file
// partita salvata nel browser: posizione, soldi, statistiche, aiuti già visti
let G = loadGame(); const hadSave = !!G; if (!G) G = newGame();
const PRIMA = await riporta(G, hadSave, { meta, homes: HOMES, act: ACTD, q: '?v=' + V }); G = PRIMA.G;   // una partita di un mondo di prima (gt56, js/vecchi.js): case, gare e raccolte sui posti di adesso
{ const ok = (p) => Array.isArray(p) && p.length >= 3 && p.every(Number.isFinite) && p[0] > meta.x0 + 50 && p[0] < meta.x0 + meta.ntx * meta.tile - 50 && p[1] > meta.z0 + 50 && p[1] < meta.z0 + meta.ntz * meta.tile - 50;
  if (!ok(G.car)) G.car = null; if (!ok(G.hero)) G.hero = null; }
status('Carico il paesaggio…', 0.2);
const far = await leggiLontano('data/lontano.bin?v=' + V);   // mondo lontano (js/lontano.js, gt60)

// ---------------- renderer e scena
const renderer = new THREE.WebGLRenderer({ antialias: OPT.q !== 'low', powerPreference: 'high-performance' });
keepPrograms(renderer);   // shader che non si ricompilano dopo un teletrasporto o un urto (gt52)
renderer.debug.checkShaderErrors = /[?&]shader\b/.test(location.search);   // leggere il log di ogni shader ferma il browser finché non è compilato: solo con ?shader (gt52)
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUAL.dpr));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = QUAL.shadow > 0 && Q.get('shadows') !== '0'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.matrixAutoUpdate = false;   // (gt67) sta nell'origine: se rifacesse la sua matrice, a ogni fotogramma three.js rifarebbe quelle di tutto il mondo, anche di chi non si muove mai
const FOG = new THREE.Color('#c9dbe8');
scene.fog = new THREE.Fog(FOG, 250, QUAL.far * 0.9);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, QUAL.far + 2000);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// luci: sole del pomeriggio da sud-ovest (il mare è a sud)
const hemi = new THREE.HemisphereLight('#dfeeff', '#8a7f6a', 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1dc', 2.6);
const SUN_DIR = new THREE.Vector3(-0.55, 0.62, 0.56).normalize();
sun.castShadow = renderer.shadowMap.enabled;
if (sun.castShadow) {
  sun.shadow.mapSize.set(QUAL.shadow, QUAL.shadow); const S = 70;
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 400 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.06;   // (gt60) prima l'ombra partiva a 30 cm dalle ruote: l'auto sembrava sospesa
}
scene.add(sun, sun.target);
// fari dell'auto del giocatore: un fascio vero (illumina strada, muri, auto); con la qualità bassa solo la macchia a terra
const beam = OPT.q === 'low' ? null : new THREE.SpotLight('#fff0d2', 0, 85, 0.85, 1, 1.5);   // un fascio largo e morbido
if (beam) scene.add(beam, beam.target);
const beamPool = new THREE.Mesh(new THREE.PlaneGeometry(9, 17).rotateX(-Math.PI / 2).translate(0, 0.05, 9.5), lightMaterial('#fff0d2', beam ? 0.35 : 0.9));
beamPool.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); beamPool.frustumCulled = false; beamPool.renderOrder = MACCHIE; scene.add(beamPool);
// cielo: sfumatura, sole con l'alone caldo di alba e tramonto, luna e stelle di notte
const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { sunDir: { value: DN.sunDir }, moonDir: { value: DN.moonDir }, top: { value: DN.top }, hor: { value: DN.hor }, sunGlow: { value: 1 }, moonGlow: { value: 0 }, stars: { value: 0 } },
  vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }',
  fragmentShader: `uniform vec3 sunDir, moonDir, top, hor; uniform float sunGlow, moonGlow, stars; varying vec3 vd;
    float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
    void main(){ vec3 d = normalize(vd); float h = max(d.y, 0.0); vec3 c = mix(hor, top, pow(h * h / (h + 0.02), 0.55));   // l'orizzonte sfuma nella foschia di sotto senza riga
      float s = max(dot(d, sunDir), 0.0); c += vec3(1.0,0.85,0.6) * (pow(s, 600.0) * 4.0 + pow(s, 12.0) * 0.18) * sunGlow * clamp(1.0 + d.y * 16.0, 0.0, 1.0);   // sotto l'orizzonte resta solo foschia, col chiarore del tramonto come sul mare: in volo la tela del mare finisce lì (gt59)
      c += vec3(1.0, 0.42, 0.12) * pow(s, 3.0) * (1.0 - h) * (1.0 - h) * 0.45 * sunGlow * (1.0 - smoothstep(0.0, 0.4, sunDir.y));
      float m = max(dot(d, moonDir), 0.0); c += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99962, 0.9998, m) * 1.5 + pow(m, 40.0) * 0.05) * moonGlow;
      if (stars > 0.0 && d.y > 0.0) { vec3 p = d * 240.0, ip = floor(p); float r = h31(ip); vec3 f = fract(p) - 0.5;
        c += vec3(0.9, 0.95, 1.0) * step(0.9965, r) * smoothstep(0.4, 0.05, length(f)) * stars * smoothstep(0.0, 0.22, d.y) * (0.35 + 0.65 * fract(r * 71.3)); }
      gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}`,
}));
sky.renderOrder = -10; scene.add(sky);
// mare (js/mare.js, gt59)
const MARE = new Mare(scene, { q: OPT.q, far: QUAL.far + 2000 }), MARE_READY = MARE.load('?v=' + V);
// colline sullo sfondo oltre i bordi della mappa (nord, est, ovest)
{
  const g = new THREE.BufferGeometry(); const P = [];
  const cx = meta.x0 + meta.ntx * meta.tile / 2, cz = meta.z0 + meta.ntz * meta.tile / 2;
  // ellisse SEMPRE fuori dal mondo (prima era un cerchio fisso che, col mondo allargato, tagliava Celle ed Ellera)
  const N = 96, ax = meta.ntx * meta.tile / 2, az = meta.ntz * meta.tile / 2, R0 = 1.0, R1 = 1.0;
  for (let i = 0; i < N; i++) {
    // solo dietro la terra, dalla costa a ovest a quella a est, e calano verso il mare: prima a est proseguivano in acqua e in volo si vedeva un muro chiaro sul mare (gt59)
    const A0 = -Math.PI * 1.18, A1 = -0.5, a0 = A0 + i / N * (A1 - A0), a1 = A0 + (i + 1) / N * (A1 - A0);
    const hgt = (a) => (260 + 200 * Math.sin(a * 5.3) ** 2 + 120 * Math.sin(a * 13.1 + 1) ** 2) * THREE.MathUtils.smoothstep(Math.min(a - A0, A1 - a), 0, 0.35);
    const p = (a, r, y) => { const far = r > 0.5 && y > 0; const ex = (ax + (far ? 3600 : 700)) * Math.SQRT2, ez = (az + (far ? 3600 : 700)) * Math.SQRT2;
      const c = Math.cos(a), s_ = Math.sin(a), k = 1 / Math.max(Math.abs(c) / (ax + (far ? 3600 : 700)), Math.abs(s_) / (az + (far ? 3600 : 700)));
      return [cx + c * Math.min(k, Math.hypot(ex * c, ez * s_)), y, cz + s_ * Math.min(k, Math.hypot(ex * c, ez * s_))]; };
    P.push(...p(a0, R0, 0), ...p(a1, R0, 0), ...p(a1, R1, hgt(a1)), ...p(a0, R0, 0), ...p(a1, R1, hgt(a1)), ...p(a0, R1, hgt(a0)));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#5d7350', side: THREE.DoubleSide })); scene.add(m);
}

// ---------------- mondo
const T = makeTextures();
const atlas = await new THREE.TextureLoader().loadAsync('data/atlas.png?v=' + V); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8; atlas.generateMipmaps = true;
const atlasTint = await new THREE.TextureLoader().loadAsync('data/atlas_tint.png?v=' + V); atlasTint.colorSpace = THREE.NoColorSpace;
const M = makeMaterials(T, atlas, atlasTint);
MARE.wet(M.river, 3.3, 0.42, 1); MARE.wet(M.water); MARE.wet(M.pool, 4.2);   // torrenti, laghetti e piscine: stesse increspature e riflessi del mare (gt59)
// caratteri delle insegne: si aspettano prima di costruire i riquadri (al massimo 4 secondi)
await Promise.race([loadSignFonts(), new Promise(r => setTimeout(r, 4000))]);
const world = new World(scene, meta, far, M, { nearR: QUAL.near, doors: DOORS, scale: SCALE, gars: GARS, bassa: OPT.q === 'low', q: OPT.q,
  vetrine: [...((SEAD && SEAD.ports) || []), ...PASSEGGIATE, ...saloniLusso(DOORS)].map((q) => [q.x, q.z]) });   // (gt66) dove stanno in sosta le auto rare
const sp = G.hero ? { x: G.hero[0], z: G.hero[1], a: G.hero[2], y: G.hero[3] } : G.car ? { x: G.car[0], z: G.car[1], a: G.car[2], y: G.car[3] } : { ...meta.spawn, y: undefined };   // y: la quota, da gt60
status('Costruisco i quartieri vicini…', 0.35);
{
  let guard = 0;
  world.update(sp.x, sp.z, 60);
  while ((world.pending() > 0 || world.tiles.size < 4) && guard++ < 600) {
    await new Promise(r => setTimeout(r, 30)); world.update(sp.x, sp.z, 60);
    status('Costruisco i quartieri vicini…', 0.35 + 0.6 * Math.min(1, world.tiles.size / 12));
    if (world.tiles.size >= 16 && world.pending() === 0) break;
  }
}

world.lon.alberi();   // gli alberi del mondo lontano arrivano a gioco avviato, a pezzi
if (PRIMA.old) fuori(world, G, sp);   // dove ora c'è un palazzo: in strada lì accanto

// ---------------- auto del giocatore
// Uno alla volta ha la fisica (car); quelli usati e lasciati in giro restano fermi dove sono (LEFT) e ci si può risalire.
const VSTART = { veh: G.veh && VEH[G.veh[0]] !== undefined ? VEH[G.veh[0]] : VEH.maestrale, color: G.veh && Number.isFinite(G.veh[1]) ? G.veh[1] : 0x0b0c0f };
const isSea = (veh) => !!(VEHICLES[veh].boat || (VEHICLES[veh].plane && !VEHICLES[veh].air));   // barche e idrovolante (i velivoli di terra no: isTerra, gt59)
if (G.hero && (isSea(VSTART.veh) || isTerra(VSTART.veh)) && !(G.car && Math.hypot(G.car[0] - sp.x, G.car[1] - sp.z) < 150)) { VSTART.veh = VEH.maestrale; G.vd = null; }   // salvato a piedi lontano dalla barca (o dall'aereo, che finirebbe in mezzo a una strada, gt59): si riparte con la Maestrale
if (Number.isFinite(G.hour)) DN.hour = G.hour;
const car = new Car(world, specOf(VSTART.veh));
car.assist = OPT.assist === 'on'; car.auto = OPT.gear === 'auto'; car.drive = DRIVE[OPT.drive] || DRIVE.gt63;
car.place(sp.x, sp.z, sp.a, sp.y);
if (G.hero) {   // salvato a piedi: l'auto è dove l'avevo lasciata se è vicina, altrimenti sulla strada più vicina
  if (G.car && Math.hypot(G.car[0] - sp.x, G.car[1] - sp.z) < 150) car.place(G.car[0], G.car[1], G.car[2], G.car[3]);
  else { const r = world.nearestRoad(sp.x, sp.z, 250); if (r) car.place(r.x, r.z, r.a); }
}
// la Maestrale GT: il suo colore (si può riverniciare in officina) resta nel salvataggio
const hexStr = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
if (!Number.isFinite(G.heroC)) G.heroC = 0x0b0c0f;
if (!Array.isArray(G.garage)) G.garage = [];
// le case tue (gt53): id → { spot: posto auto [x, z, direzione], car: il veicolo lasciato lì }; i rifugi sono tuoi dall'inizio
if (!G.homes || typeof G.homes !== 'object') G.homes = {};
for (const d of HOMES) if (d.free && !G.homes[d.id]) G.homes[d.id] = {};
function homeMark() { for (const d of HOMES) { d.own = !!G.homes[d.id]; d.k = d.own ? 'mia' : 'vendita'; } }
homeMark();
G.look = normLook(G.look);   // aspetto dell'eroe (js/look.js): i salvataggi di prima prendono quello di sempre
G.wardrobe = normWardrobe(G.wardrobe, G.look);   // i capi comprati nei negozi di vestiti (js/clothes.js), con quelli che si hanno addosso
// elaborazioni (gt58, js/tuning.js): quella della Maestrale sta in G.heroT, quelle dei registrati nel garage (e.t), quella di un veicolo
// guidato senza documenti in G.vt; sul modello vivo è M.tune. Dal salvataggio si tengono solo voci e stadi che esistono
// (gt65) col tetto di potenza per genere: i motori elaborati salvati prima si segnano una volta sola e restano com'erano
if (!(G.tuneV >= 2)) { for (const t of [G.heroT, G.vt, ...G.garage.map((e) => e && e.t), ...Object.values(G.homes).map((H) => H && H.car && H.car.t)]) segnaPrima(t); G.tuneV = 2; }
G.heroT = cleanTune(G.heroT, VEHICLES[VEH.maestrale]);
for (const e of G.garage) if (e && VEH[e.k] !== undefined) e.t = packTune(cleanTune(e.t, VEHICLES[VEH[e.k]]));
const specFor = (M) => applyTune(specOf(M.veh), M.tune, VEHICLES[M.veh]);   // la fisica del veicolo com'è elaborato (di serie: proprio specOf)
const lookOf = (M) => applyLook(M, M.tune, VEHICLES[M.veh].hero ? M.H : null);
let HEROCAR = playerCar(hexStr(G.heroC), renderer); HEROCAR.color = G.heroC;
HEROCAR.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
// una Maestrale nuova (dopo uno scoppio, o riverniciata): quella vecchia resta a chi la tiene (relitto) o va buttata
function newHeroCar(c = G.heroC) {
  const old = HEROCAR; HEROCAR = playerCar(hexStr(c), renderer); HEROCAR.color = c;
  HEROCAR.group.traverse((o) => { if (o.isMesh) o.castShadow = true; const m = o.material; if (m && m.envMap && !ENVM.some((q) => q[0] === m)) ENVM.push([m, m.envMapIntensity]); });
  return old;
}
// modello guidabile di un veicolo del catalogo: la Maestrale ha il suo, gli altri nascono dalla loro forma
// D0: un modello già fatto (quello di un'auto rubata al traffico, con portiere e ammaccature); tune: la sua elaborazione (la Maestrale ha sempre la sua)
function vehModel(veh, color, D0, tune) { const M = vehBase(veh, color, D0); M.tune = cleanTune(VEHICLES[veh].hero ? G.heroT : tune, VEHICLES[veh]); lookOf(M); return M; }
function vehBase(veh, color, D0) {
  const v = VEHICLES[veh];
  if (v.hero) return { H: HEROCAR, group: HEROCAR.group, wheels: HEROCAR.wheels, veh, color: HEROCAR.color, eye: [0.6, 1.32], siren: () => {},
    lamps: (brk, rev) => { HEROCAR.lights.tail.color.set(brk ? '#ff2a2a' : HEROCAR.lights.on > 0.5 ? '#c01414' : '#7a0d0d'); HEROCAR.lights.rev.color.set(rev ? '#ffffff' : '#555555'); },
    night: (k) => { HEROCAR.lights.on = k; HEROCAR.lights.head.color.setScalar(0.55 + 2.2 * k); } };
  const D = D0 || driveModel(veh, color);
  if (v.volo) return Velivoli.vesti({ group: D.group, wheels: D.wheels, veh, color, mat: D.mat, dmg: D.dmg }, D);   // (gt59 velivoli)
  return { group: D.group, wheels: D.wheels, veh, color, mat: D.mat, dmg: D.dmg, ala: D.ala, dis: D.dis, bozza: D.bozza, two: !!v.two, crank: D.crank, eye: v.boat || v.plane ? [HELM[v.P.k].z + 0.2, HELM[v.P.k].seat + 0.72] : v.bici ? [seatOf(veh).z + 0.2, 1.62] : v.two ? [-0.12, (v.P.k === 'enduro' ? 1.0 : 0.9) + 0.75] : [v.L / 2 - v.P.dA - 0.04, Math.max(v.P.hb, v.P.hh) + 0.2], lamps: (brk) => { D.u.uLamp.value.y = brk ? 2.6 : 0.3 + 0.8 * D.u.uLamp.value.x / 2.4; }, night: (k) => { D.u.uLamp.value.x = 2.4 * k; }, siren: (ph) => { D.u.uLamp.value.z = ph; } };
}
const REG0 = G.veh && G.veh[2] ? G.garage.find((e) => e.id === G.veh[2] && e.k === G.veh[0]) : null;
let NOW = vehModel(VSTART.veh, VSTART.color, null, REG0 ? REG0.t : G.vt); scene.add(NOW.group); car.setSpec(specFor(NOW));
if (G.veh && G.veh[2] && G.garage.some((e) => e.id === G.veh[2])) NOW.reg = G.veh[2];   // registrato a mio nome (officine)
if (G.vd && G.vd.hp > HP.FIRE) { NOW.group.position.set(car.x, car.y, car.z); NOW.group.rotation.set(0, car.yaw, 0); dmgOf(NOW).restore(G.vd); }
const LEFT = [];   // {M, x, y, z, yaw, L, W, coll, mine} + corpo rigido (m, I, vx, vz, w): si possono spingere
// ---------------- mare (gt50, js/boats.js): barche ormeggiate e in secca, barche al largo con la scia, l'idrovolante al suo posto
const MARINA = new Marina(scene, SEAD), WAKES = new Wakes(scene, MARE), SEA = new SeaTraffic(scene, SEAD, WAKES);
world.corpi = [MARINA, SEA];   // quello che chi vola urta oltre ai riquadri (gt71, js/contatto.js); i semafori si aggiungono da sé (js/traffic.js)
const CAMPI = new Campi(scene, world, PISTE);   // (gt59 campo) hangar, torre, manica, luci di pista, piazzole
if (!isSea(NOW.veh)) car.place(car.x, car.z, car.yaw, G.car && Math.hypot(G.car[0] - car.x, G.car[1] - car.z) < 0.2 ? G.car[3] : undefined);   // le piazzole su tetti e moli ci sono solo da qui in poi: chi ha salvato lì sopra ripartiva dentro il palazzo o sul fondo (gt59)
const PLANE = { home: SEAD && SEAD.plane, M: null, t: 0 };
const vehCircles = (veh) => { const o = {}; Car.prototype.setSpec.call(o, specOf(veh)); return o.circles; };
function parkAt(M, x, y, z, yaw) {   // mette un modello fermo in un punto e ne restituisce la scheda con gli ingombri
  const v = VEHICLES[M.veh], fx = Math.sin(yaw), fz = Math.cos(yaw);
  M.group.position.set(x, y + 0.02 + (M.rideY || 0), z); M.group.rotation.set(0, yaw, 0); for (const w of M.wheels) { if (w.spin.position) w.spin.position.y = 0; if (w.front) w.steer.rotation.y = 0; } M.night(0); M.lamps(false, false); M.siren(0); neonLevel(M, 0);
  const o = { M, x, y, z, yaw, L: v.L, W: v.W, m: v.m, I: inertia(v.m, v.L, v.W) * 1.1, mol: molle(specFor(M)), vx: 0, vz: 0, w: 0, prev: { x, z, yaw }, mine: true, born: ST.t,
    coll: vehCircles(M.veh).map(([q, r]) => ({ c: [x + fx * q, z + fz * q, r], y0: y, veh: true, q })) }; for (const c of o.coll) c.o = o; return o;   // di chi è l'ingombro (gt71, js/contatto.js)
}
const posa = (o) => { if (!isSea(o.M.veh) && !isTerra(o.M.veh)) placeLeft(o); };   // (gt60) appena comparso segue già la pendenza: restava in bolla finché non lo si urtava
function dropLeft(o, keepModel = false) {
  regSync(o.M); togli(o); const i = LEFT.indexOf(o); if (i >= 0) LEFT.splice(i, 1); world.dyn = world.dyn.filter((c) => !o.coll.includes(c));
  if (!keepModel && !VEHICLES[o.M.veh].hero) { scene.remove(o.M.group); freeCarMat(o.M.mat); if (o.M.dmg) o.M.dmg.dispose(); }
}
function leaveBehind() {   // il veicolo attuale resta dov'è, fermo e solido; ne tengo quattro (la Maestrale sempre)
  if (ST.siren) sirenOff();   // cambiando veicolo dal garage la sirena non resta a suonare (gt58)
  if (NOW.gone) return;   // consegnato al Ricettatore: non c'è più
  if (VOL.continua()) return;   // (gt71) ci si è lanciati e vola ancora: va per la sua strada finché non si schianta
  if (car.S.volo && car.fly) { NOW.gone = NOW.dead = true; scene.remove(NOW.group); freeCarMat(NOW.mat); if (NOW.dmg) NOW.dmg.dispose(); return; }   // (gt59 velivoli) ancora in volo (ci si è lanciati, o si cambia posto): non resta appeso in cielo, torna al suo posto
  const o = parkAt(NOW, car.x, car.y, car.z, car.yaw); world.dyn.push(...o.coll); LEFT.push(o); if (car.rib) eredita(car, o); if (isTerra(NOW.veh) ? !car.fly : !isSea(NOW.veh) && !car.air) placeLeft(o);
  if (CORSA.on) CORSA.passa(o);   // (gt63) lasciato mentre rotolava ancora da solo: continua
  if (NOW.dead) { o.mine = false; o.wreck = true; if (isSea(NOW.veh)) o.sinkY = Math.max(0, -car.y); }   // un relitto bruciato non è più "mio": resta lì finché non si va via
  while (LEFT.filter((q) => q.mine && !q.casa).length > 4) { const old = LEFT.find((q) => q.mine && !q.casa && !VEHICLES[q.M.veh].hero); if (!old) break; dropLeft(old); }   // quelli sul posto auto di casa non contano
}
const boxDist = (px, pz, x, z, yaw, L, W) => { const s = Math.sin(yaw), c = Math.cos(yaw), ex = px - x, ez = pz - z; return Math.hypot(Math.max(0, Math.abs(ex * c - ez * s) - W / 2), Math.max(0, Math.abs(ex * s + ez * c) - L / 2)); };
// il veicolo su cui il personaggio può salire: il più vicino entro un passo e mezzo (la propria auto, una lasciata, una in sosta, una ferma nel traffico)
function vehicleNearHero(maxD = 1.7) {
  let best = null, bd = maxD;
  const tryIt = (d, y, t) => { if (d < bd && Math.abs(y - hero.y) < 2.5) { bd = d; best = t; } };
  const v0 = VEHICLES[NOW.veh]; if (!NOW.dead) tryIt(boxDist(hero.x, hero.z, car.x, car.z, car.yaw, v0.L, car.rib ? car.rib.W : v0.W) - (isSea(NOW.veh) ? 0.9 : isTerra(NOW.veh) ? 1.6 : 0.2), car.y, { kind: 'own' });
  for (const o of LEFT) if (!o.wreck && !(o.M.dmg && o.M.dmg.fireT >= 0)) tryIt(boxDist(hero.x, hero.z, o.x, o.z, o.yaw, o.L, o.W) - (isSea(o.M.veh) ? 0.7 : isTerra(o.M.veh) ? 1.6 : 0), o.y, { kind: 'left', o });
  const mb = MARINA.nearest(hero.x, hero.z, 5); if (mb) { const P = BOAT_SHAPES[mb.k]; tryIt(boxDist(hero.x, hero.z, mb.x, mb.z, mb.yaw, P.L, P.W * 2) - 0.7, mb.beach ? (mb.y ?? hero.y) : 0, { kind: 'boat', it: mb }); }   // dal molo, dalla spiaggia o a nuoto
  const pk = world.parkedNear(hero.x, hero.z, 6); if (pk) { const v = VEHICLES[pk._v]; tryIt(boxDist(hero.x, hero.z, pk[0], pk[1], pk[2], v.L, v.W), pk._y, { kind: 'parked', c: pk }); }
  for (const c of traffic.cars) if (!c.dead && !c.fly && !c.burn && Math.abs(c.v) < 5) tryIt(boxDist(hero.x, hero.z, c.x, c.z, c.yaw, c.L, c.W), c.y, { kind: 'traffic', c });
  const rb = RACKS.near(hero.x, hero.z, 4); if (rb) { const v = VEHICLES[rb.veh]; tryIt(boxDist(hero.x, hero.z, rb.x, rb.z, rb.yaw, v.L, v.W), rb.y, { kind: 'rack', c: rb }); }   // bici in sosta
  return best;
}
// ---- veicoli fermi come corpi rigidi: un'auto in sosta urtata diventa un veicolo libero (tra quelli lasciati in giro),
// si sposta nella direzione dell'urto e il freno a mano la ferma; le altre auto ferme la sentono come ostacolo
function looseParked(b) {
  const it = b.item; if (!it || it._gone) return null;
  world.takeParked(it);
  const M = vehModel(it._v, it[3]); M.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(M.group);
  const o = parkAt(M, it[0], it._y, it[1], it[2]); o.mine = false; world.dyn.push(...o.coll); LEFT.push(o);
  // al massimo 12 auto smosse: via la più lontana
  const loose = LEFT.filter((q) => !q.mine && !q.home); if (loose.length > 12) { loose.sort((a, b2) => Math.hypot(b2.x - camPos.x, b2.z - camPos.z) - Math.hypot(a.x - camPos.x, a.z - camPos.z)); dropLeft(loose[0]); }
  return o;
}
car.onParked = looseParked;
// una bici in sosta (js/bicycles.js) presa o urtata: diventa un veicolo vero lasciato lì (come le auto smosse)
function looseBike(it) {
  RACKS.take(it);
  const M = vehModel(it.veh, it.col); M.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(M.group);
  const o = parkAt(M, it.x, it.y, it.z, it.yaw); o.mine = false; world.dyn.push(...o.coll); LEFT.push(o);
  return o;
}
// un veicolo (il mio) che passa sulle bici in sosta le butta giù
function bumpBikes() {
  if ((ST.mode !== 'car' && !CORSA.on) || car.speed < 0.8) return;
  for (const it of RACKS.bump(car.x, car.z, car.yaw, car.S.L, car.S.W, car.y)) {
    const o = looseBike(it), fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), k = 0.8 + Math.random() * 0.3;
    o.vx = (fx * car.u + fz * car.v) * k + (it.x - car.x) * 0.8; o.vz = (fz * car.u - fx * car.v) * k + (it.z - car.z) * 0.8; o.w = (Math.random() - 0.5) * 5;
    o.fallen = Math.random() < 0.5 ? 1.42 : -1.42; placeLeft(o); audio.thud(Math.min(3, 0.8 + car.speed * 0.15));
  }
}
function placeLeft(o) {   // modello e ingombri seguono il corpo (uno scooter o una moto caduti stanno su un fianco)
  if (isTerra(o.M.veh)) { VOL.posa(o); return; }   // (gt59 velivoli)
  if (o.rib) { const R = o.rib, s = Math.sin(o.yaw), k = Math.cos(o.yaw); o.M.group.position.copy(R.pos); o.M.group.quaternion.copy(R.quat); for (const c of o.coll) { c.c[0] = o.x + s * c.q; c.c[1] = o.z + k * c.q; c.y0 = o.y; } return; }   // (gt72) lo muove il suo corpo rigido
  const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw);
  if (isSea(o.M.veh)) {   // in mare galleggia (o affonda, se è un relitto); in secca resta sul fondo
    const S = specOf(o.M.veh), dr = S.plane ? 0 : S.draft, l = S.L * 0.45, at = (k) => world.groundAt(o.x + fx * k, o.z + fz * k) + dr;
    const g = at(0) - dr, wet = g < -0.35; let rest = 0; o.wet = wet;
    if (wet) o.y = S.boat && !o.sinkY ? Math.max(0, g + dr) : -(o.sinkY || 0);
    else if (S.plane) o.y = g;
    else { const b = Math.max(0, at(l)), s = Math.max(0, at(-l)); o.y = Math.max(0, g + dr, (b + s) / 2); rest = Math.atan2(b - s, 2 * l); }   // in secca segue il pendio, come quando la si guida (car.js)
    o.M.group.position.set(o.x, o.y, o.z); o.M.group.rotation.set(-rest, o.yaw, 0, 'YXZ');
    for (const c of o.coll) { c.c[0] = o.x + fx * c.q; c.c[1] = o.z + fz * c.q; c.y0 = o.y - 0.5; }
    return;
  }
  o.y = world.surfaceAt(o.x, o.z, o.y + 0.5);   // (gt56) poco margine: una passerella bassa sopra la strada non è la strada
  const pr = pendenza(world, o.x, o.z, o.y, o.yaw, o.L, o.W, _pr); o.pit = pr[0]; o.rol = o.M.two ? 0 : pr[1];   // (gt60) sta sulla pendenza della strada, non in bolla
  o.M.group.position.set(o.x, o.y + 0.02 + (o.M.rideY || 0) + (o.fallen ? 0.12 : 0), o.z); o.M.group.rotation.set(-o.pit - (o.bp || 0), o.yaw, o.fallen || -o.rol - (o.br || 0), 'YXZ');
  for (const c of o.coll) { c.c[0] = o.x + fx * c.q; c.c[1] = o.z + fz * c.q; c.y0 = o.y; }
}
const _pb = {}, _pr = [0, 0];
function updateLeft(dt) {
  for (const o of LEFT) { const V = VEHICLES[o.M.veh]; if (o.x !== o.prev.x || o.z !== o.prev.z) { if (!o.fallen && !V.boat && !V.plane && !V.air) rotolaModello(o.M, V, strada(o, o.prev)); } o.prev.x = o.x; o.prev.z = o.z; o.prev.yaw = o.yaw; }
  for (const o of LEFT) {
    if (o.rib) { const f = o.rib.fermo; rovescia(o.rib, world, dt); if (!f || !o.rib || !o.rib.fermo) placeLeft(o); continue; }   // (gt72)
    if (!o.vx && !o.vz && !o.w && !o.balla) continue; if (!o.fallen && (o.vx || o.vz) && causa(o, world)) continue; ballo(o, dt);
    const sp = slide(o, dt, o.corre ? 0 : 1); pushOut(o, world, null, looseParked);
    if (sp < 0.2 && Math.abs(o.w) < 0.05) o.vx = o.vz = o.w = o.corre = 0;
    placeLeft(o);
  }
  // fra loro (una spinta contro l'altra)
  for (let i = 0; i < LEFT.length; i++) for (let k = i + 1; k < LEFT.length; k++) {
    const a = LEFT[i], b = LEFT[k]; if (!a.vx && !a.vz && !a.w && !b.vx && !b.vz && !b.w) continue;
    if (Math.abs(a.x - b.x) > 8 || Math.abs(a.z - b.z) > 8) continue;
    const C = contact(a, b, a.prev, b.prev); if (!C) continue;
    separate(a, b, C); impulse(a, b, C, 0.12, 0.35); placeLeft(a); placeLeft(b);
  }
  // la mia auto contro di loro
  if (ST.mode === 'car' || CORSA.on) {
    const PB = carBody(car, _pb); let any = false;
    for (const o of LEFT) {
      if (Math.abs(o.y - car.y) > 1.8 || Math.abs(o.x - car.x) > 9 || Math.abs(o.z - car.z) > 9) continue;
      const C = contact(PB, o, car.prev, o.prev); if (!C) continue;
      any = true; separate(PB, o, C); const v0x = o.vx, v0z = o.vz, j = impulse(PB, o, C, 0.12, 0.35); placeLeft(o);
      if (j > 0) crashFx({ t: 'crash', o, j, dvP: j / PB.m, dvC: Math.hypot(o.vx - v0x, o.vz - v0z), px: C.px, pz: C.pz, nx: C.nx, nz: C.nz });
    }
    if (any) carWrite(car, PB);
  }
  // barche e idrovolante lasciati in acqua: dondolano sulle onde; un relitto affonda piano e poi sparisce
  for (let i = LEFT.length - 1; i >= 0; i--) {
    const o = LEFT[i]; if (!isSea(o.M.veh)) continue;
    if (o.wreck && o.wet) { o.sinkY = (o.sinkY || 0) + dt * 0.35; if (o.sinkY > 4) { dropLeft(o); continue; } placeLeft(o); }
    if (!o.wet || Math.abs(o.x - camPos.x) > 300 || Math.abs(o.z - camPos.z) > 300) continue;
    const [h, sx, sz] = seaWave(o.x, o.z, SEA.t), fx = Math.sin(o.yaw), fz = Math.cos(o.yaw);
    o.M.group.position.y = o.y + h; o.M.group.rotation.set(-(sx * fx + sz * fz) * 0.6 - (o.wreck ? 0.12 : 0), o.yaw, (sx * -fz + sz * fx) * 0.6, 'YXZ');
  }
  // le auto smosse lontane spariscono (quelle lasciate da me restano, e l'idrovolante al suo posto)
  for (let i = LEFT.length - 1; i >= 0; i--) { const o = LEFT[i]; if (!o.mine && !o.home && Math.hypot(o.x - camPos.x, o.z - camPos.z) > 180) dropLeft(o); }
}
// urto fra la mia auto e un altro veicolo: rumore e ammaccature in proporzione al colpo, sul punto colpito, per tutti e due
let crashCD = 0;
const SPINTA = new Spinta(), SCOSSE = () => ({ piene: 1, poche: 0.35, no: 0 }[OPT.scosse] ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.35 : 1));   // (gt63) quanto si muove la camera negli urti (opzioni)
function crashFx(e) {
  const dv = Math.max(e.dvP, e.dvC); if (dv < 1.2) return;
  if (crashCD <= 0) { audio.thud(Math.min(5, 0.8 + dv * 0.45)); if (dv > 6) audio.smash(dv, 0.16); crashCD = 0.12; }
  if (dv > 7) FX3.sparks(e.px, car.y + 0.6, e.pz, Math.round(dv), car.u * Math.sin(car.yaw) * 0.3, car.u * Math.cos(car.yaw) * 0.3);
  if (dv > 8) { const { px, pz } = e; LAV.fra(6, () => crowd.alarm(px, pz, 10 + dv, 0.6)); }   // un botto forte spaventa chi è vicino (gt67: un attimo dopo, quando la lamiera è fatta)
  const sc = Math.max(e.dvP, (e.dvP + e.dvC) / 2); SPINTA.dai(-e.nx * sc, -e.nz * sc, SCOSSE());   // chi pesa di più rallenta poco, ma il botto si sente lo stesso
  hurtMe(e.px, e.pz, -e.nx, -e.nz, crashHp(e.dvP, NOW.veh));
  if (NOW.two && e.dvP > 4.5) fallOff(e.dvP / 12);
  if (e.c && e.c.two && e.dvC > 3.5 && !e.c.fallen) bikeDown(e.c);
  if (e.c) hurtTraffic(e.c, e.px, e.pz, e.nx, e.nz, crashHp(e.dvC, e.c.k));
  else if (e.o) hurtModel(e.o.M, e.o.x, e.o.z, e.o.yaw, e.px, e.pz, e.nx, e.nz, crashHp(e.dvC, e.o.M.veh));
}

// ---------------- scooter e moto: in sella col casco, piega in curva, si cade negli urti forti
let leanNow = 0; const giroV = [0, 0];   // giro delle ruote all'ultimo disegno: davanti, e quello in più di dietro (js/ruote.js)
const RIDE = { scooter: { seat: 0.86, lean: 0.08, arm: 0.95, el: 0.35, thigh: 1.45, knee: 1.35 }, vintage: { seat: 0.86, lean: 0.1, arm: 0.95, el: 0.35, thigh: 1.45, knee: 1.35 },
  maxi: { seat: 0.86, lean: 0.02, arm: 1.0, el: 0.3, thigh: 1.5, knee: 1.25 }, naked: { seat: 0.93, lean: 0.3, arm: 0.9, el: 0.4, thigh: 1.0, knee: 1.75 },
  sport: { seat: 0.93, lean: 0.75, arm: 1.25, el: 0.2, thigh: 1.05, knee: 2.0 }, enduro: { seat: 0.99, lean: 0.25, arm: 0.85, el: 0.45, thigh: 0.95, knee: 1.6 } };
for (const k of ['bici', 'bici_corsa', 'mtb']) { const P = VEHICLES[VEH[k]].P; RIDE[P.k] = biciRide(P); }   // biciclette (js/bicycles.js)
// i piloti cotti nei mezzi del traffico col corpo nuovo (js/figura.js): stessa posa e stessa sella di quelli veri (js/occupants.js)
genteReady(() => {
  const H = makeHero({}, true); PILOTI.cotto = (P, C, h) => { const v = VEHICLES.findIndex((q) => q.P === P), D = C.bici ? biciDims(P) : null; H.J.hips.position.z = 0; return pilota(H, D ? pedalPose(D, { ph: PH0, up: 0, down: 0 }, H.ik, null) : ridePose(RIDE[P.k] || RIDE.scooter), C, D ? D.seatZ : seatOf(v).z, h); };
});
const _rp = new THREE.Vector3();
const SEAT = {};
function poseRider(dt) {
  const v = VEHICLES[NOW.veh], sea = !!(v.boat || v.plane), on = ST.mode === 'car' && (!!v.two || sea);
  if (!on || !v.bici) PEDAL.off(); if (!on || v.bici || sea || !car.drive.nuova) MOTO.off();
  CABS.passenger(HIRE.p, NOW);
  if (ST.mode === 'car' && !on) { if (hero.ride && !SEATED.on) { hero.ride = null; HM.helmet(false); } if (!NOW.dead) { SEATED.ride(dt, NOW, clamp(-car.steer * 2.2, -1, 1), FOTO.on ? FOTO.eroe : ST.cam !== 2); return; } }   // al volante di un'auto: si vede dai vetri
  SEATED.off();
  if (!on) { if (hero.ride && !VOL.para.on) { hero.ride = null; HM.helmet(false); } return; }   // (appesi alla vela la posa è di updatePara)
  if (sea) {   // al timone (o ai comandi): seduto al suo posto, senza casco
    const H = HELM[v.P.k]; hero.ride = SEAT[v.P.k] || (SEAT[v.P.k] = { seat: H.seat, ...H.R }); HM.helmet(false);
    HERO.visible = ST.cam !== 2; hero.speed = 0; HM.pose(hero, dt);
    const G = NOW.group; G.updateMatrixWorld(true);
    HERO.position.copy(_rp.set(H.x, 0, H.z).applyMatrix4(G.matrixWorld)); HERO.quaternion.copy(G.quaternion); return;
  }
  if (!hero.ride || !RIDE[v.P.k] || hero.ride !== RIDE[v.P.k]) { hero.ride = RIDE[v.P.k]; HM.helmet(!v.bici); }
  if (v.bici) { PEDAL.ride(dt, car, inp, v); if (NOW.crank) NOW.crank.rotation.x = PEDAL.st.ph; }   // pedalata: gambe e pedivelle con la velocità e la salita
  else if (car.drive.nuova) MOTO.ride(dt, car, inp.thr, hero.ride, v.P, seatOf(NOW.veh).z);   // moto e scooter: il pilota si sposta in piega (gt63, js/sella.js)
  HERO.visible = ST.cam !== 2;
  hero.speed = 0; HM.pose(hero, dt);
  // il personaggio sta sulla sella e si piega con il mezzo
  const G = NOW.group; G.updateMatrixWorld(true);
  HERO.position.copy(_rp.set(0, 0, seatOf(NOW.veh).z).applyMatrix4(G.matrixWorld)); HERO.quaternion.copy(G.quaternion);
}
// caduta: chi guida vola avanti e finisce a terra, il mezzo scivola su un fianco e resta lì (ci si risale)
const VPRIMA = [0, 0];   // (gt63) velocità del mezzo a inizio fotogramma, prima degli urti: chi è in sella ce l'ha ancora
function fallOff(k) {
  if (CORSA.on) return CORSA.cade();   // (gt63) nessuno in sella: cade solo lei
  if (ST.mode !== 'car' || !NOW.two || NOW.dead) return;
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), [vx, vz] = VPRIMA, s = Math.hypot(vx, vz) || 1;
  ejectHero(true);
  const w = Math.min(18, s * 0.75), g = w > 2 ? w / s : 2 / s, lato = Math.random() < 0.5 ? 1 : -1; vehBoxes(hero.boxes); hero.boxes.shift();
  BOARD.sbalza(vx * g + fz * 1.5 * lato, vz * g - fx * 1.5 * lato, clamp(1.8 + s * 0.13, 1.8, 4.6), lato, 6 + 30 * clamp(k, 0, 1.2));   // (gt63) vola avanti e rotola; il danno, uno solo, quando tocca terra
  CORSA.resta(lato); NOW.fallen = -lato * 1.42; car.u *= 0.6; car.v *= 0.6; car.r += (Math.random() - 0.5) * 2;
  flash('Sei caduto!'); audio.smash(8, 0.05);
}
// uno scooter o una moto del traffico urtati: cadono, chi guida si rialza e scappa
function bikeDown(c, hit) {   // hit: colpito (js/occupants.js, contratto C2): { dmg, nx, nz, how, push }
  traffic.freeze(c); c.stall = true; c.fallen = Math.random() < 0.5 ? 1.42 : -1.42; traffic.promote(c, true);
  if (!c.fled && !OCC.fall(c, hit)) { c.fled = true; flee(c); const f = FLEE[FLEE.length - 1]; if (f) f.w.stun = 1.6; }   // il pilota vero cade (o, senza folla, la vecchia figura)
}
// ---------------- danni, fumo, fuoco, esplosioni
const FX3 = new FX(scene), PARTS = new Parts(scene, world);
// salute tolta da un urto: conta la variazione di velocità (m/s); i colpetti li assorbe la zona di deformazione
const crashHp = (dv, veh) => (dv < 2.2 ? 0 : 11 * (dv - 2.2) ** 1.3 * robust(VEHICLES[veh]));
function dmgOf(M) { return M.dmg || (M.dmg = new Dmg(M)); }
// colpo a un modello: punto (px, pz) e direzione verso l'interno (nx, nz) nel mondo; amount = forza (ammaccature),
// loss = salute tolta (di norma amount / TOUGH), cap = sotto questa salute il colpo non porta
function hurtModel(M, x, z, yaw, px, pz, nx, nz, amount, cap = 0, vx = 0, vz = 0, loss = amount / TOUGH) {
  if (amount <= 0 || !M || M.dead || (SVI.fx.ferro && M === NOW)) return null;
  const D = dmgOf(M); if (cap) loss = Math.min(loss, Math.max(0, D.hp - cap));
  const fx = Math.sin(yaw), fz = Math.cos(yaw), dx = px - x, dz = pz - z, R = RIB.attivi.length ? CAPO.suo(M) : null; if (R) { const [a, b, c, d] = CAPO.locale(R, px, pz, nx, nz); D.hit(a, b, c, d, amount, undefined, loss, () => PARTS.launch(D, vx, vz, yaw)); return D; }   // (gt72) rovesciata: il fianco colpito è un altro
  D.hit(dx * fz - dz * fx, dx * fx + dz * fz, nx * fz - nz * fx, nx * fx + nz * fz, amount, undefined, loss, () => PARTS.launch(D, vx, vz, yaw));   // (gt67) la salute subito, la lamiera nei fotogrammi dopo
  return D;
}
function hurtMe(px, pz, nx, nz, amount, cap = 0, loss) {
  if (amount <= 0 || NOW.dead) return;
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  hurtModel(NOW, car.x, car.z, car.yaw, px, pz, nx, nz, amount, cap, fx * car.u + fz * car.v, fz * car.u - fx * car.v, loss);
}
function hurtTraffic(c, px, pz, nx, nz, amount, cap = 0, loss) {
  if (amount <= 0 || c.dead || c.wreck) return;
  const M = traffic.promote(c, true); if (!M) return;
  if (!M.group.userData.placed) { M.group.position.set(c.x, c.y, c.z); M.group.rotation.set(0, c.yaw, 0); M.group.userData.placed = true; }
  const D = hurtModel(M, c.x, c.z, c.yaw, px, pz, nx, nz, amount, cap, 0, 0, loss); if (D) { c.dmg = D; c.hp = D.hp; }
}
// l'auto del giocatore contro muri, pali, arredi, atterraggi
const _ev = new THREE.Vector3(), _fv = new THREE.Vector3();
function carHitDamage(e) {
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), Xn = e.nx * fz - e.nz * fx, Fn = e.nx * fx + e.nz * fz;
  // punto d'urto sul bordo del cerchio colpito, nel mondo
  const lx = -e.rad * Xn, lz = e.o - e.rad * Fn, px = e.px ?? car.x + fz * lx + fx * lz, pz = e.pz ?? car.z - fx * lx + fz * lz;   // px, py, pz: il punto vero (velivoli, gt71)
  if (e.t === 'hit') { SPINTA.dai(e.nx * e.v, e.nz * e.v, SCOSSE()); if (e.v > 7) FX3.sparks(px, e.py ?? car.y + 0.6, pz, Math.min(24, Math.round(e.v)), car.u * fx * 0.3, car.u * fz * 0.3); hurtMe(px, pz, e.nx, e.nz, crashHp(e.v, NOW.veh)); if (NOW.two && e.v > 6) fallOff(e.v / 14); }
  else if (e.t === 'smash' && e.m >= 0.05) hurtMe(px, pz, e.nx, e.nz, 22 * e.m * Math.max(0, e.v - 3) ** 1.3 * robust(VEHICLES[NOW.veh]));
}
// tutto ciò che può bruciare: il mio veicolo, quelli lasciati in giro, quelli del traffico
function burnables() {
  const L = [];
  if (NOW.dmg) L.push({ M: NOW, x: car.x, y: car.y, z: car.z, me: true });
  for (const o of LEFT) if (o.M.dmg) L.push({ M: o.M, x: o.x, y: o.y, z: o.z, o });
  for (const c of traffic.cars) if (c.dmg && !c.dead && c.own) L.push({ M: c.own, x: c.x, y: c.y, z: c.z, c });
  for (const g of VOL.vaganti) if (g.M.dmg) L.push({ M: g.M, x: g.car.x, y: g.car.y, z: g.car.z, g });   // velivoli rimasti senza pilota (gt71)
  return L;
}
let fireLvl = 0;
function updateDamage(dt) {
  if (NOW.dmg) { NOW.dmg.update(dt, car.speed, car.lastAx || 0, -car.u * car.r); PARTS.launch(NOW.dmg, Math.sin(car.yaw) * car.u, Math.cos(car.yaw) * car.u, car.yaw); }
  car.power = NOW.dead ? 0 : NOW.dmg ? NOW.dmg.power() : 1;
  let near = 0;
  for (const b of burnables()) {
    const D = b.M.dmg, d = Math.hypot(b.x - camPos.x, b.z - camPos.z), relitto = D.dead && !!VEHICLES[b.M.veh].volo, see = d < (relitto ? 1400 : 110);   // la colonna di fumo di un velivolo caduto si vede da lontano (gt71)
    // le auto del traffico che prendono fuoco si fermano e chi guida scappa
    if (b.c && !b.c.burn && D.hp <= HP.FIRE) { const c = b.c; c.burn = true; traffic.freeze(c); c.stall = true; if (!c.fled) { c.fled = true; flee(c); } }
    { const S = D.takeShatter(); if (S) { audio.glass(volAt(b.x, b.z, 60)); if (see) for (const q of S) { q.m.updateWorldMatrix(true, false); _ev.set(...q.c).applyMatrix4(q.m.matrixWorld); const s = Math.sin(b.M.group.rotation.y), c = Math.cos(b.M.group.rotation.y); FX3.shards(_ev.x, _ev.y, _ev.z, q.dx * c + q.dz * s, q.dz * c - q.dx * s, q.k); } } }   // vetri appena rotti
    if (D.hp <= HP.FIRE && D.fireT < 0 && !D.dead) { D.fireT = 0; if (b.me && ST.mode === 'car') flash(car.fly ? 'Il motore è in fiamme: atterra o lanciati!' : 'Il motore è in fiamme: scendi subito!'); }
    if (D.fireT >= 0 && !D.dead) { D.fireT += dt; if ((D.alT = (D.alT || 0) - dt) <= 0) { D.alT = 1; crowd.alarm(b.x, b.z, 18, 0.7); traffic.alarm(b.x, b.z, 18, 0.3); } if (D.fireT > (b.me && car.fly || b.g && b.g.car.fly ? 20 : 6.5)) { explodeVehicle(b); continue; } }
    if (D.dead) D.smolder = (D.smolder || 0) + dt;
    if (D.fireT >= 0 && !D.dead && ST.mode === 'foot' && !LIFE.dead) { D.engineAt(_fv); if (Math.hypot(_fv.x - hero.x, _fv.z - hero.z) < 1.7 && Math.abs(_fv.y - hero.y) < 2.5) hurtHero(14 * dt, 'fire'); }   // troppo vicino alle fiamme ci si brucia
    if (!see) continue;
    D.em = (D.em || 0) + dt;
    // stadi del fumo: un filo grigio chiaro, poi grigio più scuro e fitto, poi nero denso; sotto la soglia del fuoco le fiamme
    const st = D.hp < HP.DARK ? 1 : D.hp < HP.GREY ? 0.5 : 0;
    const rate = D.dead ? (D.smolder < 40 ? 5 : D.smolder < 90 ? 2 : 0) : D.fireT >= 0 ? 26 : D.hp < HP.DARK ? 16 : D.hp < HP.GREY ? 10 : D.hp < HP.SMOKE ? 6 : D.capo ? (D.capo.dmg === D ? 5 : (D.capo = null, 0)) : 0;
    if (!rate) continue;
    const vx = b.me ? Math.sin(car.yaw) * car.u : 0, vz = b.me ? Math.cos(car.yaw) * car.u : 0;
    while (D.em > 1 / rate) {
      D.em -= 1 / rate; D.engineAt(_ev);
      if (D.dead) FX3.smoke(_ev.x, _ev.y, _ev.z, true, relitto ? 3 : 1.3, 0, 0);
      else if (D.fireT >= 0) { FX3.flame(_ev.x + (Math.random() - 0.5) * 0.6, _ev.y, _ev.z + (Math.random() - 0.5) * 0.6, 1 + Math.min(0.9, D.fireT / 3), vx, vz); if (Math.random() < 0.5) FX3.smoke(_ev.x, _ev.y + 0.6, _ev.z, true, 1.2, vx, vz); }
      else FX3.smoke(_ev.x, _ev.y, _ev.z, st, st === 1 ? 1.1 : st ? 0.9 : 0.7, vx, vz);
    }
    if (D.fireT >= 0 && !D.dead) { FX3.fireLight(_ev.x, _ev.y, _ev.z, 0.6); near = Math.max(near, 1 - d / 45); }
    if (D.dead && D.smolder < 20) near = Math.max(near, (1 - d / 35) * 0.4);
  }
  near = Math.max(near, EX.near(camPos.x, camPos.z));
  fireLvl += (Math.max(0, near) - fireLvl) * Math.min(1, dt * 4); audio.fire(fireLvl);
  FX3.update(dt, camera); PARTS.update(dt, camera);
}
// scoppio di un veicolo in fiamme: palla di fuoco, onda d'urto che spinge e ammacca tutto attorno (senza catene:
// chi viene colpito resta sotto la soglia del fuoco), il veicolo diventa un relitto annerito
function explodeVehicle(b) {
  const io = b.me ? car : b.g ? b.g.car : null;   // il corpo che vola (gt71: anche quello di un velivolo rimasto senza pilota)
  if (SVI.fx.ferro && b.me && !(car.A && car.A.solo)) { b.M.dmg.fireT = -1; return; }   // indistruttibile (modalità sviluppatore)
  const D = b.M.dmg; D.char(); D.fireT = -1; D.smolder = 0; b.M.dead = true;
  const x = b.x, y = b.y, z = b.z;
  if (b.c) { const c = b.c; CABS.eject(c); c.wreck = true; traffic.launch(c, (Math.random() - 0.5) * 2, 4.5, (Math.random() - 0.5) * 2, 0.9); }
  if (b.o) { b.o.wreck = true; b.o.mine = false; if (!scoppio(b.o, (Math.random() - 0.5) * 2, 4.5, (Math.random() - 0.5) * 2, 2.7)) { b.o.vx += (Math.random() - 0.5) * 2; b.o.vz += (Math.random() - 0.5) * 2; b.o.w += (Math.random() - 0.5); } }
  if (io) { io.u *= 0.3; io.v *= 0.3; if (!scoppio(io, 0, 4.5, 0, 2.7)) { io.air = true; io.vy = 4.5; } if (isSea(b.M.veh) && world.groundAt(io.x, io.z) < -0.35 && !(io.fly && io.y > 3)) { io.sink = 0.01; io.fly = false; } if (io.S.volo) VOL.scoppiato(io); }   // una barca (o l'idrovolante) che scoppia in mare affonda; in volo prima viene giù (js/velivoli.js)
  // la Maestrale bruciata resta un relitto: dal menu ne arriva una nuova (un modello nuovo, non quello bruciato)
  if (VEHICLES[b.M.veh].hero) newHeroCar();
  regSync(b.M);   // un veicolo registrato che scoppia: dal garage ne arriva uno nuovo
  explodeAt(x, y, z, b);
  if (b.me && ST.mode === 'car') { ejectHero(); die('boom'); }   // chi è dentro un veicolo che scoppia non si salva
}
// arm: scoppio di una granata o di un razzo ({ k, hit: cosa ha colpito }): i veicoli colpiti in pieno o a due passi saltano subito
// (gt72) uno scoppio a due passi solleva l'auto e la rovescia dalla parte opposta; più lontano, o se pesa tanto, la spinge e basta
const salta = (o, dx, dz, k, m) => { const s = k * Math.min(1.25, 1300 / m); return s > 0.42 && !!scoppio(o, dx * 7 * s, 6 * s, dz * 7 * s, 5.5 * s); };
function explodeAt(x, y, z, src, arm) {
  const dc = Math.hypot(x - camPos.x, z - camPos.z), aer = src && VEHICLES[src.M.veh].volo ? (VEHICLES[src.M.veh].big ? 1.5 : 1) : 0, dl = Math.hypot(dc, y - camPos.y);   // aer: un velivolo, col serbatoio pieno: palla più grande, si sente fino a un chilometro e mezzo, e il botto arriva dopo il lampo (gt71)
  FX3.explode(x, y + (arm ? 0.3 : 0.7), z, arm ? 0.9 : 1 + aer * 1.7); audio.boom(aer ? Math.max(clamp(1.15 - dl / 200, 0, 1), 0.55 * clamp(1 - dl / 1500, 0, 1) ** 1.5) : clamp(1.15 - dc / 140, 0, 1), aer && dl > 40 ? dl / 340 : 0); ST.shake = Math.max(ST.shake || 0, clamp(1.2 - dc / 40, 0, 1)); PAD.evento('scoppio', clamp(1.2 - dc / 40, 0, 1));
  const R = 9 + 4 * aer, H = 4 + 3 * aer, dir = (px, pz) => { const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d, d]; };
  // traffico
  for (const c of traffic.cars) {
    if (c.dead || (src && c === src.c)) continue; const [dx, dz, d] = dir(c.x, c.z); if (d > R || Math.abs(c.y - y) > H) continue;
    const k = 1 - d / R; if (c.two && !c.fallen) bikeDown(c); traffic.freeze(c); if (c.free && !salta(c, dx, dz, k, c.m)) { c.vx += dx * 9 * k * 1300 / c.m; c.vz += dz * 9 * k * 1300 / c.m; c.w += (Math.random() - 0.5) * 2 * k; }
    hurtTraffic(c, c.x - dx * c.W / 2, c.z - dz * c.W / 2, dx, dz, 420 * k, HP.FIRE + 15, 140 * k);   // uno scoppio vicino fa male, ma non fa scoppiare
  }
  traffic.alarm(x, z, 50, 1);   // chi guida lì attorno scappa (gt60; la folla se ne accorge da sé, crowd.blast)
  // veicoli lasciati in giro e auto in sosta vicine
  near.length = 0; world.nearColliders(x, z, R, near);
  for (const q of near) if (q.b && !q.b.dead && q.b.car) looseParked(q.b);
  for (const o of LEFT) {
    if (src && o === src.o) continue; const [dx, dz, d] = dir(o.x, o.z); if (d > R || Math.abs(o.y - y) > H) continue;
    const k = 1 - d / R; if (!salta(o, dx, dz, k, o.m)) { o.vx += dx * 9 * k * 1300 / o.m; o.vz += dz * 9 * k * 1300 / o.m; o.w += (Math.random() - 0.5) * 2 * k; }
    hurtModel(o.M, o.x, o.z, o.yaw, o.x - dx * o.W / 2, o.z - dz * o.W / 2, dx, dz, 420 * k, HP.FIRE + 15, 0, 0, 140 * k);
  }
  // la mia auto, se non è lei a scoppiare
  if (!(src && src.me)) {
    const [dx, dz, d] = dir(car.x, car.z);
    if (d < R && Math.abs(car.y - y) < H) {
      const k = 1 - d / R, fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), px = dx * 8 * k * 1300 / car.S.m, pz = dz * 8 * k * 1300 / car.S.m;
      if (!salta(car, dx, dz, k, car.S.m)) { car.u += px * fx + pz * fz; car.v += px * fz - pz * fx; car.r += (Math.random() - 0.5) * 1.5 * k; if (k > 0.4) { car.air = true; car.vy = 3 * k; } }
      const v = VEHICLES[NOW.veh]; hurtMe(car.x - dx * v.W / 2, car.z - dz * v.W / 2, dx, dz, 420 * k, HP.FIRE + 15, 140 * k); if (k > 0.25) fallOff(k);
    }
  }
  const dead = crowd.blast(x, y, z);   // i passanti vicini volano via, gli altri scappano
  if (arm) {
    G.st.downed = (G.st.downed || 0) + dead;
    const C = arm.hit || {}; let direct = C.kind === 'veh' ? C.ref : null;
    if (C.kind === 'parked') { const o = looseParked(C.ref.b); if (o) direct = { kind: 'left', ref: o }; }
    if (direct) setAblaze(direct, x, z, true);
    for (const b of shotBoxes(_xb, x, z, 14)) if (b !== direct && (!direct || b.ref !== direct.ref) && Math.abs(b.y - y) < 3 && boxGap(b, x, z) < 2.2) setAblaze(b, x, z, true);
  }
  // a piedi: si finisce a terra
  if (ST.mode === 'foot') { const [dx, dz, d] = dir(hero.x, hero.z); if (d < R * 0.9 && Math.abs(hero.y - y) < H) { if (BOARD.ph !== 'volo') knockDown(dx, dz, 1 - d / R); hurtHero(130 * (1 - d / R), 'boom'); } }
  // oggetti abbattibili
  for (const q of near) if (q.b && !q.b.dead && !q.b.car && q.c) { const [dx, dz, d] = dir(q.c[0], q.c[1]); if (d < R * 0.75) world.smash(q.b, dx * 12, dz * 12, x, z); }
}
const near = [], _xb = [];
// distanza orizzontale di un punto dalla scatola di un veicolo (0 dentro)
function boxGap(b, x, z) {
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = x - b.x, dz = z - b.z, l = dx * s + dz * c, w = dx * c - dz * s;
  return Math.hypot(Math.max(0, Math.abs(l) - b.L / 2), Math.max(0, Math.abs(w) - b.W / 2));
}
// fuori dal veicolo di colpo (caduta dalla moto, scoppio): il personaggio finisce accanto
function ejectHero(quiet = false) {
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), v = VEHICLES[NOW.veh], s = Math.random() < 0.5 ? 1 : -1;
  const x = car.x + fz * (v.W / 2 + 0.9) * s, z = car.z - fx * (v.W / 2 + 0.9) * s;
  sirenOff(); ST.mode = 'foot'; hero.place(x, z, car.yaw, car.y); G.st.exits++; if (car.S.volo && car.y > hero.y + 3) { hero.y = car.y; hero.ground = hero.swim = false; }   // (gt59) scoppiato in volo: cade da lassù, non compare a terra
  ST.fyaw = car.yaw + ST.camYaw; ST.fpitch = 0.22; ST.lookT = 0; ST.camYaw = 0;
  HERO.visible = ST.fcam !== 3; document.body.classList.add('foot');
  if (quiet) return;
  knockDown(fz * s, -fx * s, 0.8);
}
function knockDown(dx, dz, k) {
  hero.stun = Math.max(hero.stun, 1.6 + 1.2 * k); hero.down = 1.6 + 1.2 * k; hero.downT = hero.down;
  hero.vx = dx * 7 * k; hero.vz = dz * 7 * k; hero.vy = 3.5 * k; hero.ground = false; hero.a = Math.atan2(-dx, -dz);   // guarda lo scoppio e cade all'indietro
}
// chi guidava un'auto presa nel traffico scende dal suo lato e scappa di corsa
const FLEE = [], SHIRTS = ['#b5482f', '#3f7a4a', '#d9d4c7', '#7a4a8a', '#c9a227', '#2b2f38', '#b56a8a'], HAIRS = ['#1d1612', '#5a3a22', '#8a6a3a', '#c9c2b8', '#2a2a2e'];
function flee(c) {
  if (OCC.flee(c, c.rib ? null : OCC.ajar) !== null) return;   // un pedone vero della folla (js/occupants.js), la portiera resta aperta
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const HM2 = makeHero({ shirt: rnd(SHIRTS), hair: rnd(HAIRS), pants: rnd(['#2b3140', '#3a3f4a', '#5a4a3a', '#1e2a44']) }), w = new Walker(world);
  const s = Math.sin(c.yaw), q = Math.cos(c.yaw), x = c.x + q * (c.W / 2 + 0.55), z = c.z - s * (c.W / 2 + 0.55);   // lato guida (sinistro)
  w.place(x, z, c.yaw, c.y); let dx = x - hero.x, dz = z - hero.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  if (GENTE.ready) figura(HM2, () => lookStreet());
  scene.add(HM2.group); FLEE.push({ w, HM: HM2, t: 10, dx, dz });
}
function updateFlee(dt) {
  for (let i = FLEE.length - 1; i >= 0; i--) {
    const f = FLEE[i]; f.t -= dt;
    f.w.boxes = hero.boxes; f.w.update(dt, { mx: f.dx, mz: f.dz, sprint: f.t > 4, walk: false, jump: false }); f.w.events.length = 0;
    f.HM.pose(f.w, dt); f.HM.group.position.set(f.w.x, f.w.y, f.w.z); f.HM.group.rotation.y = f.w.a;
    if (f.t <= 0 || Math.hypot(f.w.x - camPos.x, f.w.z - camPos.z) > 110) { scene.remove(f.HM.group); if (f.HM.fig) f.HM.fig.dispose(); FLEE.splice(i, 1); }   // i materiali non si buttano: lo shader resta pronto per il prossimo (gt52)
  }
}
// sale sul veicolo indicato da vehicleNearHero: se non è quello attuale, l'attuale resta dov'è
function boardVehicle(t) {
  if (t.kind === 'own') { NOW.fallen = 0; return; }
  leaveBehind();
  let M, x, y, z, yaw; const rb = (t.o || t.c || 0).rib ? eredita(t.o || t.c, {}) : null;   // (gt72) su due ruote contro qualcosa: resta com'è
  if (t.kind === 'left') { const o = t.o; dropLeft(o, true); M = o.M; x = o.x; y = o.y; z = o.z; yaw = o.yaw; M.group.rotation.set(0, yaw, 0); if (t.stolen) G.st.stolen++; }
  else if (t.kind === 'boat') {   // una barca ferma: ormeggiata (si parte da lì) o in secca (si spinge in acqua: varo)
    const it = t.it; MARINA.take(it); M = vehModel(VEH[BOAT_VEH[it.k]], boatColor(it.k, it.c)); M.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(M.group);
    if (it.beach) { x = it.lx; z = it.lz; yaw = Math.atan2(it.lx - it.x, it.lz - it.z); flash('Varo! Il gozzo è in acqua'); audio.thud(1.5); } else { x = it.x; z = it.z; yaw = it.yaw; }
    y = 0; G.st.boats = (G.st.boats || 0) + 1;
  }
  else if (t.kind === 'parked') { const c = t.c; world.takeParked(c); M = vehModel(c._v, c[3]); scene.add(M.group); x = c[0]; y = c._y; z = c[1]; yaw = c[2]; G.st.stolen++; }
  else { const c = t.c, D0 = traffic.adopt(c); M = vehModel(c.k, c.col, D0); if (!D0) { scene.add(M.group); posaRuote(M, c.ra || 0, 0); } x = c.x; y = c.y; z = c.z; yaw = c.yaw; c.dead = true; if (!c.fled) flee(c); G.st.stolen++; if (!t.anim) audio.thud(2.5);
    if (!D0 && c.dmg) { M.group.position.set(x, y, z); M.group.rotation.set(0, yaw, 0); dmgOf(M).restore(c.dmg.state()); } }
  NOW = M; car.setSpec(specFor(M)); car.place(x, z, yaw); if (!isSea(M.veh)) car.y = y;   // in mare la quota la decide il galleggiamento
  if (rb) eredita(rb.o, car);
  if (t.kind === 'left' && t.o.posto) VOL.preso(t.o);   // (gt59 velivoli) dal suo posto al campo
  else if (t.kind === 'left' && t.o.home) { t.o.home = false; G.st.planes = (G.st.planes || 0) + 1; }   // l'idrovolante preso dal suo posto
}
// l'idrovolante al suo posto (data/barche.json): c'è all'inizio e torna quando quello preso non c'è più (perso, bruciato,
// affondato o lasciato e poi tolto) e si è lontani dal posto
function planeHome(dt) {
  const h = PLANE.home; if (!h || (PLANE.t -= dt) > 0) return; PLANE.t = 2;
  const M = PLANE.M, here = M && ((NOW === M && !NOW.dead) || LEFT.some((o) => o.M === M && !o.wreck) || VOL.vaganti.some((g) => g.M === M && !M.dead));
  if (here || (M && Math.hypot(camPos.x - h.x, camPos.z - h.z) < 500)) return;
  if (NOW !== PLANE.M && ST.mode === 'car' && isSea(NOW.veh) && Math.hypot(car.x - h.x, car.z - h.z) < 15) return;
  const P = vehModel(VEH.albatro, 0xf4f3ee); P.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(P.group);
  const o = parkAt(P, h.x, 0, h.z, h.a); o.mine = false; o.home = true; world.dyn.push(...o.coll); LEFT.push(o); placeLeft(o); PLANE.M = P;
}
// sulla terraferma: per teletrasporti e ritorni, chi è in barca torna sulla Maestrale (la barca resta dov'è)
function landVeh() {
  if (!isSea(NOW.veh) && !isTerra(NOW.veh)) return;
  leaveBehind(); car.fly = car.air = false;
  const old = LEFT.find((q) => VEHICLES[q.M.veh].hero && !q.wreck); let M;
  if (old) { dropLeft(old, true); M = old.M; } else { M = vehModel(VEH.maestrale, G.heroC); scene.add(M.group); }
  NOW = M; car.setSpec(specFor(M)); hero.ride = null; HM.helmet(false);
}
// un tratto di mare libero vicino (per rimettere in acqua una barca incagliata o l'idrovolante): fondo almeno 2 m, largo
function seaSpot(x, z) {
  const deep = (px, pz) => world.tileAt(px, pz) && world.groundAt(px, pz) < -2;
  for (let r = 15; r <= 600; r += 15) for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
    if (deep(px, pz) && deep(px + 14, pz) && deep(px - 14, pz) && deep(px, pz + 14) && deep(px, pz - 14)) return [px, pz, a];
  }
  return null;
}
// dove si scende da una barca: sul molo o a riva lì accanto (anche un passo più in là), sennò in acqua a nuoto
function seaExit() {
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), rx = -fz, rz = fx, v = VEHICLES[NOW.veh], hw = v.W / 2, hl = v.L / 2;
  for (const d of [0.4, 1.1, 2, 3.2]) for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2, lx = Math.sin(a) * (hw + d), lz = Math.cos(a) * (hl * 0.8 + d);
    const x = car.x + rx * lx + fx * lz, z = car.z + rz * lx + fz * lz, y = world.surfaceAt(x, z, car.y + 2.2);
    if (y > -0.6 && y < car.y + 2.6) return [x, z, y];
  }
  return [car.x + rx * (hw + 0.6), car.z + rz * (hw + 0.6), -1.3];
}
// i veicoli tuoi (la Maestrale GT e quelli registrati in officina): dal menu li si fa portare sulla strada più vicina.
// id 'mae' è la Maestrale, un numero un veicolo del garage; uno bruciato o perso torna nuovo (col suo colore)
function recallVeh(id = 'mae') {
  BOARD.abort();
  INT.leave();   // da dentro un negozio: si esce e il veicolo arriva davanti
  const mae = id === 'mae', E = mae ? null : G.garage.find((e) => e.id === id); if (!mae && !E) return;
  const isIt = (M) => (mae ? !!VEHICLES[M.veh].hero : M.reg === id), name = mae ? 'La Maestrale GT' : VEHICLES[VEH[E.k]].n;
  const onFoot = ST.mode === 'foot', px = onFoot ? hero.x : car.x, pz = onFoot ? hero.z : car.z, a0 = onFoot ? hero.a : car.yaw;
  if (!onFoot && isIt(NOW) && !NOW.dead) { if (car.rib && car.rib.rovesciata) { toggleMenu(false); resetCar(); } else flash('Ci sei già sopra'); return; }   // (gt72) da ribaltati chiederla vale come rimettersi in strada
  // un punto della strada vicino e libero da altri veicoli: provo più avanti, poi dietro
  const busy = (x, z) => (!isIt(NOW) && Math.hypot(x - car.x, z - car.z) < 6) || LEFT.some((o) => !isIt(o.M) && Math.hypot(x - o.x, z - o.z) < 6) || traffic.cars.some((c) => !c.dead && Math.hypot(x - c.x, z - c.z) < 7);
  let r = null;
  for (const q of [onFoot ? 3 : 10, 16, -8, 24, -16, 34]) { const rr = world.nearestRoad(px + Math.sin(a0) * q, pz + Math.cos(a0) * q, 250); if (rr && !busy(rr.x, rr.z)) { r = rr; break; } r = r || rr; }
  // a piedi e con la strada lontana (il pronto soccorso, un cortile, una piazza): un posto libero e piano accanto a sé
  let x, z, y, ya;
  const VV = mae ? VEHICLES[VEH.maestrale] : VEHICLES[VEH[E.k]], near = onFoot && (!r || Math.hypot(r.x - px, r.z - pz) > 10) ? carSpot(VV, r ? r.a : a0) : null;
  if (near) [x, z, y, ya] = near;
  else {
    if (!r) { flash('Nessuna strada qui vicino'); return; }
    const off = Math.max(0, r.hw - 1.3); x = r.x - Math.cos(r.a) * off; z = r.z + Math.sin(r.a) * off; y = world.surfaceAt(x, z, (onFoot ? hero.y : car.y) + 1.5); ya = r.a;
  }
  r = { a: ya };
  const fresh = () => { const M = mae ? vehModel(VEH.maestrale, G.heroC) : vehModel(VEH[E.k], E.c, null, E.t); if (!mae) { M.reg = id; M.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); } return M; };
  if (NOW.dead) { leaveBehind(); NOW = fresh(); scene.add(NOW.group); car.setSpec(specFor(NOW)); car.place(x, z, r.a); car.y = y; }
  else if (isIt(NOW)) { car.place(x, z, r.a); car.y = y; }
  else {
    const old = LEFT.find((q) => isIt(q.M) && !q.wreck); let M = old ? old.M : null; if (old) dropLeft(old, true);
    if (!M) { M = fresh(); scene.add(M.group); if (E && E.vd) { M.group.position.set(x, y, z); M.group.rotation.set(0, r.a, 0); dmgOf(M).restore(E.vd); } }
    const o = parkAt(M, x, y, z, r.a); world.dyn.push(...o.coll); LEFT.push(o); posa(o); o.call = performance.now() + 120000;   // per due minuti è segnato sulla minimappa
  }
  toggleMenu(false); flash(name + ' ti aspetta qui');
}
function recallHero() { recallVeh('mae'); }
// un posto per un veicolo accanto all'eroe a piedi (gt47): piano, all'asciutto, senza muri, pali, alberi né altri veicoli
// nell'ingombro, a più di un passo dall'eroe; anelli sempre più larghi partendo da davanti a lui, due orientamenti
// (quello della strada e di traverso). [x, z, y, direzione] o null
function carSpot(V, a1) {
  const ap = V.air ? V.P.span || 0 : 0, W = Math.max(V.W, ap), LW = [];   // (gt59) un velivolo occupa anche le ali, e non le infila sotto quelle di un altro
  const h = hero, y0 = h.y, hl = V.L / 2 + 0.25, hw = W / 2 + 0.2; for (let k = 0, n = Math.max(2, Math.ceil(hw / 1.5)); k <= n; k++) LW.push(ap ? hw * (k * 2 / n - 1) : hw * (k - 1));
  vehBoxes(h.boxes);
  const fits = (x, z, a) => {
    const y = world.surfaceAt(x, z, y0 + 1.5); if (y < -0.4 || Math.abs(y - y0) > 1.2) return NaN;
    const s = Math.sin(a), c = Math.cos(a);
    if (boxDist(h.x, h.z, x, z, a, V.L, W) < 1.1) return NaN;
    if (ap) for (const o of LEFT) { const q = VEHICLES[o.M.veh]; if (q.air && Math.hypot(o.x - x, o.z - z) < (Math.max(V.L, ap) + Math.max(q.L, q.P.span || 0)) / 2) return NaN; }
    for (let f = -hl; f <= hl + 1e-6; f += hl / 3) for (const w of LW) {
      const qx = x + s * f + c * w, qz = z + c * f - s * w, [ox, oz] = h.pushOut(qx, qz);
      if (Math.hypot(ox - qx, oz - qz) > 0.04) return NaN;
      if (Math.abs(f) > hl - 1e-6 && Math.abs(world.surfaceAt(qx, qz, y + 0.8) - y) > 0.35) return NaN;   // in piano
    }
    return y;
  };
  const save = h.y; h.y = y0;
  try {
    for (let r = 3; r <= (ap ? 45 : 16); r += ap ? 2 : 1) {
      const n = Math.max(8, Math.ceil(r * (ap ? 1 : 2.5)));
      for (let k = 0; k < n; k++) {
        const t = (k % 2 ? -1 : 1) * Math.ceil(k / 2) / n * Math.PI * 2, x = h.x + Math.sin(h.a + t) * r, z = h.z + Math.cos(h.a + t) * r;   // da davanti, alternando i lati
        for (const a of [a1, a1 + Math.PI / 2]) { const y = fits(x, z, a); if (!Number.isNaN(y)) return [x, z, y, a]; }
      }
    }
  } finally { h.y = save; }
  return null;
}
// un veicolo registrato: colore e ammaccature restano scritti nel garage (uno bruciato torna nuovo)
function regSync(M) {
  if (!M || !M.reg) return; const e = G.garage.find((q) => q.id === M.reg); if (!e) { M.reg = 0; return; }
  e.t = packTune(M.tune); e.c = M.color; e.vd = M.dead ? null : M.dmg ? M.dmg.state() : null;
}
// ---------------- officine (gt42): si entra col veicolo fino al ponte sollevatore e si sceglie il servizio
const GAR_MAX = 6, PAINT = [0x0b0c0f, 0xf2f2ee, 0xb3b6ba, 0x4b5056, 0xc41616, 0x7a1222, 0x1d4fa3, 0x8fc6e8, 0x1e6b3a, 0xe8b818, 0xe0661c, 0x5a2a6e];
const MECH = new Mechanic(scene), SV = { g: null, near: null, nearT: 0, st: '', armed: true, t: 0, job: null, items: [], snap: false, turn: 0, fire: false, col: 0 };   // turn: girato di spalle per far vedere scarichi e alettone; fire: prova della fiammata
const _svP = new THREE.Vector3(), _svL = new THREE.Vector3(), _gn = [];
function repairPrice() {   // a misura del danno: salute persa, ammaccature, pezzi allentati o persi, fari rotti, fuoco
  const D = NOW.dmg; if (!D) return 0;
  const parts = D.parts.filter((p) => p.st).length, lamps = D.lampF || D.lampR;
  const glass = D.broken.size * 2 + D.cracked.size;
  if (D.hp >= HP.MAX - 1 && !D.dents.length && !parts && !lamps && !glass && D.fireT < 0) return 0;
  return Math.min(250, Math.round((15 + (HP.MAX - D.hp) * 0.15 + D.dents.length * 2 + parts * 8 + glass * 4 + (lamps ? 10 : 0) + (D.fireT >= 0 ? 40 : 0)) / 5) * 5);
}
const regPrice = () => { const v = VEHICLES[NOW.veh]; return v.two ? 60 : v.big ? 200 : 120; };
const eur = (v) => v.toLocaleString('it-IT', { useGrouping: 'always' }) + ' €';
function svItems() {   // la prima pagina: i lavori dell'officina
  const v = VEHICLES[NOW.veh], rp = repairPrice(), full = G.garage.length >= GAR_MAX, back = resale(NOW.tune, v), done = v.hero || NOW.reg;
  return [
    { id: 'repair', ico: 'chiave', n: 'Ripara', right: rp ? eur(rp) : '', p: rp, sub: rp ? 'Carrozzeria, vetri, motore e fari come nuovi' : 'Niente da riparare', off: !rp },
    { id: 'paint', ico: 'pennello', n: 'Rivernicia', right: eur(40), p: 40, sub: 'Scegli il colore' },
    { id: 'reg', ico: 'garage', n: 'Registra a tuo nome', right: done ? '' : eur(regPrice()), p: done ? 0 : regPrice(), sub: v.hero ? 'La Maestrale GT è già tua' : NOW.reg ? 'È già nel tuo garage' : full ? `Garage pieno (${GAR_MAX}): togline uno dal menu` : v.bici ? 'La ritrovi nel tuo garage' : 'Lo ritrovi nel garage con le sue elaborazioni', off: !!(done || full) },
    ...(back ? [{ id: 'stock', ico: 'raddrizza', n: 'Torna di serie', right: '+ ' + eur(back), plus: true, p: 0, sub: 'Smonta tutte le elaborazioni' }] : []),
    { id: 'exit', ico: 'strada', n: 'Esci', p: 0, sub: 'Riprendi la guida' },
  ];
}
// la schermata (js/officina.js) e i suoi agganci: anteprima sul veicolo vero, acquisti, lavori
const OFF = new Officina({
  touch: isTouch, pad: () => CMD.pad, tasto: (a) => JOY.corta(a, 'officina'), colors: PAINT, paintPrice: 40, veh: () => VEHICLES[NOW.veh], tune: () => NOW.tune, spec0: () => specOf(NOW.veh), color: () => NOW.color, money: () => G.money,
  services: () => (SV.items = svItems()), service: (id, c) => { if (id === 'paint') svPaint(c); else svPick(id); },
  look: (t) => applyLook(NOW, t || NOW.tune, NOW.H || null), paint: (c) => svColor(c ?? NOW.color), close: () => { if (SV.st === 'menu') svClose(); },
  buy: (t, cost) => { if (cost > G.money) { flash('Non hai abbastanza soldi'); return false; } if (cost) addMoney(-cost, cost > 0 ? 'elaborazione' : 'pezzo reso'); setTune(NOW, t); G.st.tunes = (G.st.tunes || 0) + (cost > 0 ? 1 : 0); audio.wrench(cost > 0); writeSave(); return true; },
  view: (id) => { SV.turn = !NOW.two && (id === 'sca' || id === 'ala' || id === 'fia') ? Math.PI : 0; SV.fire = id === 'fia'; },
  click: (k) => audio.tick(k), shift: (x, y) => { if (x || y) camera.setViewOffset(innerWidth, innerHeight, -x * innerWidth / 2, y * innerHeight / 2, innerWidth, innerHeight); else if (camera.view) camera.clearViewOffset(); },
});
// monta un'elaborazione: modello, fisica e (Maestrale, registrati) la scheda che la ricorda
function setTune(M, t) {
  const v = VEHICLES[M.veh]; M.tune = cleanTune(t, v); lookOf(M); if (v.hero) G.heroT = { ...M.tune }; regSync(M);
  if (M === NOW) { const k = car.nosK, had = !!car.S.nos; car.setSpec(specFor(M)); if (had && car.S.nos && !SV.st) car.nosK = k; }
  return M.tune;
}
function svColor(c) { if (SV.col === c) return; SV.col = c; if (NOW.mat) NOW.mat.userData.u.uPaint.value.setHex(c); else if (NOW.H) NOW.H.paint.color.setHex(c); }   // colore in anteprima sulla vernice che c'è già
function svOpen(g) {
  SV.g = g; SV.st = 'menu'; SV.snap = true; SV.col = NOW.color;
  // il veicolo va dritto sul ponte col muso verso il fondo (lo stacco della camera nasconde lo spostamento)
  const p = roomToWorld(g, 0, 0, Math.max(roomPlan(g).zc, GWT + 0.4 + VEHICLES[NOW.veh].L / 2), _svP);
  if (!NOW.two) chiediCerchi(); car.place(p.x, p.z, g.a); car.y = g.fl; ST.horn = false; audio.horn(false); ST.camYaw = 0; ST.look = 0;
  document.body.classList.add('svc'); $('#svc').classList.remove('hide'); if (car.S.nos) car.nosK = 1; OFF.show(g.name);
  help.tip('officina2', 'In officina puoi elaborare, riparare, riverniciare o registrare a tuo nome il veicolo. Un veicolo registrato si fa portare dal menu, sezione Garage, con le sue elaborazioni.', 9);
}
function svClose() {
  if (car.S.nos && car.S.ev) { car.nosK = 1; help.tip('spunto', isTouch ? 'Spunto montato: tieni premuto il pulsante col fulmine mentre dai gas. Si ricarica guidando, e prima quando rallenti.' : 'Spunto montato: tieni premuto Maiusc (o N) mentre dai gas. Si ricarica guidando, e prima quando rallenti.', 8); }
  else if (car.S.nos) { car.nosK = 1; help.tip('nos', isTouch ? 'NOS montato: tieni premuto il pulsante con la bombola mentre dai gas. Si ricarica da solo guidando.' : `NOS montato: tieni premuto ${NOW.two ? 'N' : 'Maiusc (o N)'} mentre dai gas. Si ricarica da solo guidando.`, 8); }   // si esce con la bombola piena
  OFF.hide(); SV.st = ''; SV.armed = false; SV.job = null;
  document.body.classList.remove('svc'); $('#svc').classList.add('hide'); $('#svFade').classList.remove('on');
}
function svPick(id) {   // un lavoro della prima pagina, per nome (o per numero di riga)
  const L = svItems(), it = typeof id === 'number' ? L[id] : L.find((q) => q.id === id); if (!it || it.off || SV.st !== 'menu' || it.id === 'paint') return;
  if (it.id === 'exit') { svClose(); return; }
  if (G.money < it.p) { flash('Non hai abbastanza soldi (' + eur(it.p) + ')'); return; }
  svWork(it.id, it.p);
}
function svPaint(c) {   // c: il colore, o il suo numero nella tavolozza
  if (c < PAINT.length && !PAINT.includes(c)) c = PAINT[c]; if (SV.st !== 'menu') return;
  if (c === NOW.color) { flash('È già di questo colore'); return; }
  if (G.money < 40) { flash('Non hai abbastanza soldi (40 €)'); return; }
  svWork('paint', 40, c);
}
function svWork(id, price, arg) {
  SV.st = 'work'; SV.t = 0; SV.job = { id, price, arg, done: false, ding: 0 }; OFF.veil(true); $('#svFade').classList.add('on');
}
// rifà il modello del veicolo che guido (nuovo di fabbrica, o solo di un altro colore con le stesse ammaccature)
function rebuildNow(color, keep) {
  const old = NOW, st = keep && old.dmg ? old.dmg.state() : null, v = VEHICLES[old.veh];
  scene.remove(old.group);
  if (v.hero) {
    G.heroC = color; const oh = newHeroCar(color), mats = new Set();
    oh.group.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) mats.add(m); });
    for (let i = ENVM.length - 1; i >= 0; i--) if (mats.has(ENVM[i][0])) ENVM.splice(i, 1);
  } else { if (old.mat) freeCarMat(old.mat); if (old.dmg) old.dmg.dispose(); }
  const M = vehModel(old.veh, color, null, old.tune); M.reg = old.reg; M.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(M.group);
  M.group.position.set(car.x, car.y + 0.02 + (M.rideY || 0), car.z); M.group.rotation.set(0, car.yaw, 0); M.group.updateMatrixWorld(true);
  if (st) dmgOf(M).restore(st);
  NOW = M; SV.col = color; regSync(M);
}
function svDo(job) {
  const v = VEHICLES[NOW.veh];
  if (job.id === 'repair') { rebuildNow(NOW.color, false); addMoney(-job.price, 'riparazione'); G.st.repairs = (G.st.repairs || 0) + 1; }
  else if (job.id === 'paint') { rebuildNow(job.arg, true); addMoney(-job.price, 'verniciatura'); }
  else if (job.id === 'stock') { const b = resale(NOW.tune, v); setTune(NOW, NOW.tune.pre ? { pre: 1 } : {}); addMoney(b, 'pezzi resi'); }
  else if (job.id === 'reg') {
    G.garN = (G.garN || 0) + 1; const e = { id: G.garN, k: v.k, c: NOW.color, t: packTune(NOW.tune), vd: null }; G.garage.push(e); NOW.reg = e.id; regSync(NOW);
    addMoney(-job.price, 'registrazione'); help.tip('garage', 'Registrato! Dal menu, sezione Garage, te lo fai portare dove sei, come la Maestrale.', 9);
  }
  writeSave();
}
function updateService(dt) {
  const inCar = ST.mode === 'car' && !NOW.dead && !LIFE.dead && ST.started;
  // il meccanico sta nell'officina più vicina (entro 70 m)
  if ((SV.nearT -= dt) <= 0) {
    SV.nearT = 0.5; const px = inCar ? car.x : hero.x, pz = inCar ? car.z : hero.z; let bd = 70; SV.near = null;
    for (const g of world.garagesNear(px, pz, 70, _gn)) { const d = Math.hypot(g.x - px, g.z - pz); if (d < bd) { bd = d; SV.near = g; } }
    if (SV.near && bd < 35 && ST.started && !(inCar && isTerra(NOW.veh))) help.tip('officina', 'Le officine e i gommisti con la chiave inglese sulla mappa hanno il portone aperto: entra col veicolo fin sul ponte sollevatore per elaborarlo, ripararlo, riverniciarlo o registrarlo a tuo nome.', 10, { ok: () => SV.armed && !SV.st });
  }
  MECH.update(dt, SV.st ? SV.g : SV.near, SV.st === 'work');
  const at = inCar && !car.S.volo && !car.rib ? world.garageAt(car.x, car.z, car.y) : null;
  if (!at) { SV.armed = true; if (SV.st) svClose(); return; }
  if (SV.st) {
    car.u = car.v = car.r = 0;
    if (SV.st === 'work') {
      const J = SV.job; SV.t += dt;
      if (SV.t > 0.35 + J.ding * 0.3 && J.ding < 3) { J.ding++; audio.thud(0.9 + Math.random() * 0.6); }
      if (!J.done && SV.t > 0.95) { J.done = true; svDo(J); }
      if (SV.t > 1.15) $('#svFade').classList.remove('on');
      if (SV.t > 1.7) { SV.st = 'menu'; SV.job = null; OFF.veil(false); flash(J.id === 'repair' ? 'Come nuova' : J.id === 'paint' ? 'Riverniciata' : J.id === 'stock' ? 'Tutto di serie' : 'Ora è tua: la trovi nel menu, sezione Garage'); }
    }
    return;
  }
  if (!SV.armed || car.speed > 1.0) return;
  // ci sta? e ci sta tutto, oltre il portone?
  const v = VEHICLES[NOW.veh], g = at.g;
  if (v.L > g.RD - GWT - 0.4 || car.H > g.yTop - g.fl) { SV.armed = false; flash('Troppo grande per questa officina'); return; }
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), rx = fz, rz = -fx;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = garLocal(g, car.x + fx * a * v.L / 2 + rx * b * v.W / 2, car.z + fz * a * v.L / 2 + rz * b * v.W / 2); if (!p || p[1] < GWT + 0.25) return; }
  svOpen(g);
}
// ✕ del pannello: chiude il menu del negozio o quello dell'officina
$('#svX').addEventListener('click', (e) => { e.preventDefault(); if (MENU.open) MENU.hide(); else if (SV.st === 'menu') svClose(); });
function svKey(e) { e.preventDefault(); if (e.repeat || SV.st !== 'menu') return; OFF.key(e.code); }
function hornSet(on) {
  const v = VEHICLES[NOW.veh];
  if (ST.mode !== 'car' || car.S.volo) { ST.horn = false; audio.horn(false); return; }   // i velivoli non hanno il clacson (gt59)
  if (v.bici) { if (on && !ST.horn) audio.bell(); ST.horn = on; return; }   // bicicletta: campanello
  if (v.siren) { if (on) { ST.siren = !ST.siren; audio.siren(ST.siren ? v.siren : 0); } } else { ST.horn = on; audio.horn(on, v.big ? 0.62 : v.old ? 1.14 : v.m < 1000 ? 1.26 : v.tq > 1.3 ? 0.9 : 1); }
}
function sirenOff() { if (ST.siren) { ST.siren = false; audio.siren(0); } ST.horn = false; NOW.siren(0); audio.horn(false); }
const traffic = new Traffic(scene, world); traffic.obst = LEFT; traffic.onParked = looseParked; traffic.onBail = (c) => flee(c); traffic.load('data/net.json?v=' + V).then(netReady);   // i veicoli lasciati in strada sono ostacoli per il traffico   // traffico sporadico attorno al giocatore
genteReady(() => { clearRiders(); traffic.reride(); for (const v of VEHICLES) if (v.two) for (const f of warmTraffico(v.i)) LAV.metti(f, 2); });   // piloti già fatti a blocchi: si rifanno
// (gt64) le auto disegnate sono arrivate a mondo già fatto (rete lenta): si cambia la forma a quelle in giro, coi loro danni
function rifaiAuto() {
  world.rifaiAuto(); traffic.rifaiAuto(); GLASSES.rifai(VEHICLES.filter((v) => autoDi(v.P)).map((v) => v.i));
  for (const M of modelli()) if (!M.dis && autoDi(VEHICLES[M.veh].P)) rifaiModello(M);
}
const tutti = () => [NOW, ...LEFT.map((o) => o.M), ...traffic.cars.map((c) => c.own)].filter(Boolean), modelli = () => tutti().filter((M) => !M.H);
// lo stesso veicolo con la forma nuova: danni, portiere aperte, elaborazione e colore restano
function rifaiModello(M) {
  const G = M.group, s = M.dmg && M.dmg.state(), aperte = M.dmg ? M.dmg.parts.filter((p) => (p.kind === 'door' || p.hand) && p.ang > 0.02 && p.st !== 2).map((p) => [p.id, p.ang]) : [], t = M.tune, old = M.mat, c = M.mat.userData.u.uPaint.value.getHex(), N = driveModel(M.veh, c); N.wheels.forEach((w, i) => { const q = M.wheels[i]; if (q && !w.prop) { w.spin.rotation.x = q.spin.rotation.x; w.steer.rotation.y = q.steer.rotation.y; } });
  G.clear(); for (const o of N.group.children.slice()) G.add(o); G.traverse((o) => { if (o.isMesh) o.castShadow = true; }); G.userData.look = {};
  const u = M.dmg; Object.assign(M, vehBase(M.veh, M.color ?? c, { ...N, group: G }), { dmg: null }); if (M.u) M.u = N.u; M.tune = t; if (t) lookOf(M); PARTS.vernice(old, M.mat); freeCarMat(old); if (s) dmgOf(M).restore(s);
  for (const [id, a] of aperte) { const p = dmgOf(M).door(id); if (p) { p.ang = a; p.piv.rotation[p.h.ax] = a * p.h.s; } }
  if (u) { for (const q of traffic.cars) if (q.dmg === u) q.dmg = M.dmg; }   // il traffico tiene i danni anche sulla sua scheda
}
// (gt65) il modello intero delle auto disegnate arriva quando serve: si chiede per quelle entro 25 metri (e, facendo il modello, per ogni auto che ne
// prende uno suo); appena c'è, chi guidava o urtava una forma provvisoria prende il suo. Mai con una portiera in mano o mentre brucia.
// (gt67) Così anche la vicina, quella della sosta e del traffico: si chiede un po' prima che serva, tanto prima quanto più si va forte, e prima delle
// intere (da: metri; quelle in mano vengono davanti a tutte). Le geometrie si fanno a tappe, un pezzetto per fotogramma (js/lavori.js)
let guidT = 0, guidL = 0; if (isTouch) tettoGuidate(16);
const diForma = (mod) => VEHICLES.filter((v) => v.P.mod === mod && autoDi(v.P));
quandoGuidata((mod) => { for (const v of diForma(mod)) if (haGuidata(v.P)) LAV.metti(() => driveGeoA(v.i), 1, 'g' + v.i); });
// (gt67) pronta al primo urto: il modello di chi sta vicino si monta una volta a vuoto e la sua scocca si taglia nei pezzi dei danni, a tappe.
// Farlo al momento del botto erano 60-90 ms tutti in un fotogramma
const SCALDA = new Scalda(scene), PRONTE = new Set(), montata = (k) => PRONTE.has(k) && haDrive(k) && danniPronti(k);
function* monta(k) {
  yield* driveGeoA(k); yield;
  const M = driveModel(k, 0x808080); M.veh = k; try { yield; while (!preparaDanni(k, 0.8, M)) yield; for (const [g, vettori] of geoDanni(M)) SCALDA.metti(g, vettori); provaAuto(M); PRONTE.add(k); } finally { freeCarMat(M.mat); }
}
const mia = (M) => { if (!M.pronta) LAV.metti(function* () { while (!preparaDanni(M.veh ?? VEH.maestrale, 0.8, M)) yield; for (const [g, vettori] of geoDanni(M)) SCALDA.metti(g, vettori); provaAuto(M); M.pronta = true; }, 0, 'mia'); };   // la Maestrale e i velivoli hanno un modello loro
function prepara(k, pr = 1) { const v = VEHICLES[k]; if (v.hero || v.P.air || montata(k) || (pr && autoDi(v.P) && !haGuidata(v.P))) return; LAV.metti(() => monta(k), pr, 'm' + k); }
const faiVicina = (v) => LAV.metti(function* () { yield* vicinaA(v.i); const G = vehTraffic(v.i); yield; for (const q of G) { perTraffico(q.geo); yield; } traffic.rifaiAuto(v.i); yield; world.rifaiAuto(v.i); }, 0, 'v' + v.i);   // chi era in strada con la lontana prende la sua
quandoVicina((mod) => diForma(mod).forEach(faiVicina)); quandoAuto(() => { for (const v of VEHICLES) if (autoDi(v.P) && haVicina(v.P)) faiVicina(v); });   // il file di prova ha già tutti i livelli
quandoCerchi(() => { for (const M of tutti()) if (M.tune && M.tune.dis) lookOf(M); if (SV.st === 'menu') OFF.mark(); });   // chi aveva la ruota provvisoria, anche in anteprima
function guidate(dt) {
  if ((guidT -= dt) > 0) return; guidT = 0.25; const A = ST.mode === 'car', x = A ? car.x : hero.x, z = A ? car.z : hero.z, R = world.vicino + 14 + (A ? 1.6 * car.speed : 0);
  for (const M of modelli()) {
    if (!M.dis || !daRifare(VEHICLES[M.veh].P, M.bozza) || M.dead || (M.dmg && (M.dmg.dead || M.dmg.fireT >= 0)) || BOARD.tiene(M)) continue;
    if (!montata(M.veh)) { prepara(M.veh, 0); continue; }   // prima si prepara tutto, poi si scambia in un colpo
    rifaiModello(M); if (M === NOW && SV.st === 'menu') OFF.mark(); break;   // uno per giro. In officina si rimette il pezzo che si stava guardando
  }
  const V = A ? 0.8 * car.speed : 0, serve = (k, d) => { const P = VEHICLES[k].P; if (d < R) chiediVicina(P, 1 + d); if (d < 25 + V) { chiediGuidata(P, 100 + d); prepara(k, d < 18 + V ? 0 : 1); } };   // V: chi corre arriva addosso prima
  for (const M of tutti()) if (!M.dmg || !M.dmg.ready) { if (M.H || VEHICLES[M.veh].P.air) mia(M.H || M); else prepara(M.veh, 0); }
  for (const c of traffic.cars) if (!c.own) serve(c.k, Math.hypot(c.x - x, c.z - z));
  world.parkedIn(x, z, R, (c, d) => serve(c._v, d));
  if ((guidL -= 0.25) <= 0) { guidL = 1; liberaGuidate(); }   // (gt68) una per volta: buttarne molte insieme si sente
}
const audio = new CarAudio(); audio.setVolume(OPT.vol);
const GLASSES = new Glass(scene);   // i vetri trasparenti dei veicoli vicini (js/glass.js)
quandoAuto(rifaiAuto); rifaiAuto();
const crowd = new Crowd(scene, world, OPT.q); traffic.crossers = crowd.crossers; traffic.pedBod = crowd.onRoad;   // pedoni (js/peds.js)
const RESCUE = new Rescue({ scene, world, crowd, traffic, dmgOf, prepara: (k, subito) => { chiediGuidata(VEHICLES[k].P, subito ? 0 : 60); prepara(k, subito ? 0 : 1); } }, VEH.ambulanza);   // l'ambulanza: solo dopo una strage (js/rescue.js)
const HIRE = { p: null, st: '', t: 0, still: 0, paid: 0, pay: 0, told: false };   // lucciola in auto (più avanti, updateHire)

// ---------------- personaggio (a piedi): modello, animazione e fisica in js/foot.js
const HM = makeHero(); const HERO = HM.group; HERO.visible = false; scene.add(HERO); HM.setLook(G.look);
// il corpo nuovo (js/persona.js) arriva dopo, da file suoi: finché non c'è, o con l'opzione «Classico», si gioca con quello a blocchi
const heroBody = () => { HM.persona(OPT.hero !== 'old'); };
PERSONA_READY.then(heroBody, (e) => console.warn('personaggio nuovo non caricato', e));
// aspetto: wearLook lo cambia per sempre (salvato); previewLook lo prova soltanto (anteprima nei negozi), previewLook() torna a G.look;
// HM.warmLook(aspetti) prepara in anticipo, nei momenti liberi, i pezzi che un menu appena aperto potrà mostrare
function wearLook(L) { G.look = normLook(L); HM.setLook(G.look); writeSave(); return { ...G.look }; }
function previewLook(L) { return HM.setLook(L || G.look); }
const hero = new Walker(world); new Parkour(hero);   // hero.pk (gt60): scavalcare, arrampicarsi, appendersi ai bordi (js/parkour.js)
new Rotola(hero);   // hero.rotola(vx, vz, lato) (gt63): giù da un veicolo in corsa (js/rotola.js)
hero.hp = G.hp > 0 ? Math.min(125, G.hp) : 100; hero.armor = clamp(G.armor || 0, 0, 100); hero.atk = null; hero.guard = 0; hero.flinch = 0; hero.combo = 0;
const PICK = new Pickups(scene, world);   // cuori davanti alle farmacie, giubbotti e armi nascosti (js/pickups.js)
const ARM = new Arms(scene, world, HM); ARM.load(G.arms);   // mazza, pistola, mitraglietta, fucile a pompa, granate, molotov, lanciarazzi (js/weapons.js)
const EX = new Explosives(scene, world, ARM, FX3);           // granate, molotov e razzi in volo; fuoco a terra (js/explosives.js)

// ---------------- negozi in cui si entra (gt46): porta a vetri, stacco nero, stanza a sé (js/interior.js, js/rooms.js), menu al
// bancone (js/shopmenu.js, uno per tutti; cosa si vende in js/menus.js). Mentre si è dentro, fuori è tutto fermo (frame)
const MENU = new ShopMenu({ money: () => eur(G.money), touch: isTouch, tasto: () => CMD.pad && ((a) => (a === 'sx' || a === 'dx' ? JOY.disegno(a) : JOY.corta(a, 'negozio'))) });
const SHOPC = { get G() { return G; }, hero, ARM, audio, addMoney: (v, w) => addMoney(v, w), flash: (t) => flash(t), get help() { return help; }, writeSave: () => writeSave(), talk: (t) => INT.talk(t), eat: (k, n) => eatFood(k, n),
  touch: isTouch, get tuta() { return SFIDE.tuta; }, wear: (L) => wearLook(L), preview: (L) => previewLook(L), turn: (a) => { ST.fyaw += a; }, tipArmi: () => TIP_ARMI(),
  hour: () => DN.hour, home: { own: (d) => !!G.homes[d.id], buy: (d) => homeBuy(d), sell: (d) => homeSell(d), sleep: (d) => homeSleep(d), save: () => { writeSave(); flash('Partita salvata'); } } };   // case (js/home.js)   // vestiti: tieni, prova, gira la camera; aiuto delle armi
const INT = new Interior({ scene, camera, renderer, world, hero, HERO, doors: DOORS, icon: poiIcon,
  menu: (d, onClose) => { const m = MENUS[d.c](SHOPC, d), own = m.onClose; m.onClose = () => { if (own) own(); onClose(); }; MENU.show(m); if (m.tip) help.tip(m.tip[0], m.tip[1], m.tip[2], { first: true, ok: () => MENU.open && INT.def === d }); },   // il suggerimento del menu vale solo con quel menu aperto
  menuOpen: () => MENU.open, menuClose: () => MENU.hide(), eating: () => EAT.t > 0, menuView: () => (MENU.d && MENU.d.view ? MENU.d.view() : null), swap: intSwap, snap: (a) => { ST.fyaw = a; ST.lookT = 0; }, windowView: (d, f) => windowView(d, f) });
// concessionari (js/dealer.js): la camera sul veicolo scelto, la stanza, lo sportello che consegna e ritira i veicoli
SHOPC.frame = (f) => INT.frame(f); SHOPC.room = () => INT.B;
SHOPC.deal = dealDesk({ get G() { return G; }, world, scene, car, traffic, LEFT, GAR_MAX, now: () => NOW, vehModel, leaveBehind, dropLeft, audio, get help() { return help; }, addMoney: (v, w) => addMoney(v, w), flash: (t) => flash(t), writeSave: () => writeSave(),
  setNow: (M, x, y, z, a) => { NOW = M; NOW.fallen = 0; car.setSpec(specFor(M)); car.place(x, z, a); car.y = y; M.group.position.set(x, y + 0.02 + (M.rideY || 0), z); M.group.rotation.set(0, a, 0); } });
// rapine e colpi nei negozi (js/heist.js): chi lavora e i clienti sono bersagli (TGT, più sotto); la cassa si raccoglie da terra
const HEIST = new Heist({ IN: INT, hero, cash: (v) => { addMoney(v, 'raccolti'); audio.cash(); }, flash: (t) => flash(t),
  menuClose: () => { if (MENU.open) { INT.keep = true; MENU.hide(); } },
  robbed: () => { G.st.shops = (G.st.shops || 0) + 1; writeSave(); const d = INT.def; help.tip('rapinaNeg', 'Hai rapinato il negozio: raccogli le banconote. Finché non esci e non ti allontani dalla porta, qui non ti serve più nessuno.', 9, { first: true, ok: () => INT.shown && INT.def === d }); } });
// ---------------- case (gt53, js/home.js): si comprano dall'agente, nella tua si dorme (il tempo passa, la partita si salva)
function homeBuy(d) {
  if (G.money < d.p || G.homes[d.id]) return;
  addMoney(-d.p, 'casa'); audio.cash(); G.homes[d.id] = {}; homeMark(); G.st.homes = (G.st.homes || 0) + 1; writeSave(); flash('La casa è tua!');
  help.tip('casaMia', 'Casa tua: il cerchio ora è accanto al letto. Dormendo passa il tempo, torni in piena salute e la partita si salva. Davanti al portone hai il posto auto (le righe gialle): il veicolo che lasci lì resta.', 12, { first: true });
}
function homeSell(d) {
  if (!G.homes[d.id] || d.free) return;
  for (const o of LEFT) if (o.casa === d.id) o.casa = 0;
  delete G.homes[d.id]; HLIVE.delete(d.id); homeMark(); addMoney(sellPrice(d), 'casa venduta'); audio.cash(); writeSave(); flash('Casa venduta');
}
function homeSleep() {
  INT.nap('Buonanotte…', () => {
    const w = wakeHour(DN.hour); DN.hour = w; hero.hp = 100; G.st.sleeps = (G.st.sleeps || 0) + 1; writeSave();
    flash(DN.mode === 'auto' ? `Sveglia alle ${String(w).padStart(2, '0')}:00 · partita salvata` : 'Hai dormito · partita salvata (l\'ora è fissa nelle opzioni)');
  });
}
// la vista dalle finestre: il mondo disegnato in sei facce (cubo) da 0.8 m fuori dalla facciata, all'altezza degli occhi al
// piano della casa, girato come la stanza (la parete di fondo guarda la strada); è lo sfondo della scena della stanza.
// face: una faccia sola (la luce cambia piano: una per fotogramma), -1 tutte (nel nero, entrando o al risveglio)
const VIEW = { rt: null, cc: null };
function viewRT() {
  if (!VIEW.rt) {
    VIEW.rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    VIEW.cc = new THREE.CubeCamera(0.3, QUAL.far + 2000, VIEW.rt);
  }
  return VIEW.rt;
}
function windowView(d, face = -1) {
  viewRT(); const cc = VIEW.cc, s = Math.sin(d.a), c = Math.cos(d.a);
  cc.position.set(d.x + s * 0.7, (d.fy ?? 0) + 1.55, d.z + c * 0.7); cc.rotation.set(0, d.a + Math.PI, 0);
  if (cc.coordinateSystem !== renderer.coordinateSystem) { cc.coordinateSystem = renderer.coordinateSystem; cc.updateCoordinateSystem(); }
  cc.updateMatrixWorld(true);
  if (face < 0) world.fac.passo(cc.position.x, cc.position.y, cc.position.z, true);   // (gt62) i balconi veri dei palazzi di fronte
  const p = cc.position, skyP = sky.position.clone(), au = renderer.shadowMap.autoUpdate, rt0 = renderer.getRenderTarget();
  sky.position.copy(p); MARE.follow(p);
  const fl = FX3.light, flp = fl.parent; if (flp !== scene) scene.add(fl);   // la luce degli scoppi sta nella stanza: le luci del mondo devono restare quelle (stessi shader)
  for (let i = face < 0 ? 0 : face, n = face < 0 ? 6 : face + 1; i < n; i++) {
    const cam = cc.children[i]; cityLights(cam); renderer.setRenderTarget(VIEW.rt, i); renderer.render(scene, cam); renderer.shadowMap.autoUpdate = false;
  }
  renderer.shadowMap.autoUpdate = au; renderer.setRenderTarget(rt0);
  sky.position.copy(skyP); MARE.follow(camera.position); if (flp && flp !== scene) flp.add(fl);
  return VIEW.rt.texture;
}
// il posto auto davanti alle case tue: sul bordo della strada più vicina al portone, dalla parte della casa (righe gialle).
// Il veicolo lasciato lì (G.homes[id].car) resta: andando via si toglie dal mondo, tornando (o dopo un salvataggio) si rimette.
// HLIVE: le case il cui veicolo è nel mondo adesso (se sparisce dal posto, è stato portato via)
const HLIVE = new Set(), HSPOT = { t: 0, deco: [], tex: null };
const atSpot = (x, z, sp) => Math.hypot(x - sp[0], z - sp[1]) < 3.2;
function homeSpot(d) {
  const H = G.homes[d.id]; if (H.spot) return H.spot;
  const t = world.tileAt(d.x, d.z); if (!t || !t.ready) return null;
  const r = world.nearestRoad(d.x, d.z, 40); if (!r) return null;
  const off = Math.max(0, r.hw - 1.3), nx = Math.cos(r.a), nz = -Math.sin(r.a), A = [r.x + nx * off, r.z + nz * off], B = [r.x - nx * off, r.z - nz * off];
  const P = Math.hypot(A[0] - d.x, A[1] - d.z) < Math.hypot(B[0] - d.x, B[1] - d.z) ? A : B;
  // di lato al portone, non davanti (si deve poter entrare): lungo la strada, dove non c'è un'altra porta e il terreno è piano
  const ux = Math.sin(r.a), uz = Math.cos(r.a), y0 = world.groundAt(P[0], P[1]);
  for (const k of [5, -5, 7.5, -7.5, 10, -10]) {
    const x = P[0] + ux * k, z = P[1] + uz * k;
    if (Math.hypot(x - d.x, z - d.z) < 3.6 || DOORS.some((q) => Math.abs(q.x - x) < 4 && Math.abs(q.z - z) < 4 && Math.hypot(q.x - x, q.z - z) < 3.2)) continue;
    const y = world.surfaceAt(x, z, y0 + 2); if (Math.abs(y - y0) > 1.2 || y < -0.3) continue;
    return (H.spot = [+x.toFixed(1), +z.toFixed(1), +r.a.toFixed(3)]);
  }
  return (H.spot = [+P[0].toFixed(1), +P[1].toFixed(1), +r.a.toFixed(3)]);
}
function homeDeco(i, sp) {
  if (!HSPOT.tex) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#f2c230'; g.lineWidth = 5; g.strokeRect(4, 4, 56, 120);
    g.fillStyle = '#f2c230'; g.font = '800 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', 32, 98);
    HSPOT.tex = new THREE.CanvasTexture(c); HSPOT.tex.colorSpace = THREE.SRGBColorSpace;
  }
  let m = HSPOT.deco[i];
  if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5.2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: HSPOT.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 2; scene.add(m); HSPOT.deco[i] = m; }
  m.visible = true; m.position.set(sp[0], world.surfaceAt(sp[0], sp[1], world.groundAt(sp[0], sp[1]) + 2) + 0.04, sp[1]); m.rotation.y = sp[2];
}
function homeCar(d, H, sp, dd) {
  let M = null, o = null; const vola = !NOW.gone && isTerra(NOW.veh) && atSpot(car.x, car.z, sp);   // un elicottero posato lì non è un'auto di casa (gt59)
  if (!NOW.dead && !NOW.gone && !vola && atSpot(car.x, car.z, sp) && (ST.mode === 'foot' || car.speed < 0.5)) M = NOW;
  else { o = LEFT.find((q) => q.mine && !q.wreck && !isTerra(q.M.veh) && atSpot(q.x, q.z, sp)); if (o) M = o.M; }
  if (M && !isSea(M.veh)) {
    if (o) o.casa = d.id;
    H.car = { k: VEHICLES[M.veh].k, c: M.color, reg: M.reg || 0, t: packTune(M.tune), vd: M.dmg && !M.dead ? M.dmg.state() : null, a: +(o ? o.yaw : car.yaw).toFixed(3) };
    HLIVE.add(d.id); return;
  }
  if (HLIVE.has(d.id)) { HLIVE.delete(d.id); H.car = null; return; }   // portato via (o bruciato): il posto è libero
  if (!H.car || dd > 150 || vola) return;
  const C = H.car, vi = VEH[C.k], V = VEHICLES[vi]; if (vi === undefined) { H.car = null; return; }
  // la Maestrale è una sola, un veicolo registrato pure: se è già in giro (richiamato dal garage), qui non c'è più
  if ((V.hero && (VEHICLES[NOW.veh].hero || LEFT.some((q) => VEHICLES[q.M.veh].hero))) || (C.reg && (NOW.reg === C.reg || LEFT.some((q) => q.M.reg === C.reg)))) { H.car = null; return; }
  const Mn = V.hero ? vehModel(VEH.maestrale, G.heroC) : vehModel(vi, C.c, null, C.t), y = world.surfaceAt(sp[0], sp[1], world.groundAt(sp[0], sp[1]) + 2), a = C.a ?? sp[2];
  if (!V.hero) Mn.group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  if (C.reg && G.garage.some((e) => e.id === C.reg)) Mn.reg = C.reg;
  scene.add(Mn.group); if (C.vd) { Mn.group.position.set(sp[0], y, sp[1]); Mn.group.rotation.set(0, a, 0); dmgOf(Mn).restore(C.vd); }
  const q = parkAt(Mn, sp[0], y, sp[1], a); q.casa = d.id; world.dyn.push(...q.coll); LEFT.push(q); posa(q); HLIVE.add(d.id);
}
function updateHomes(dt) {
  if ((HSPOT.t -= dt) > 0) return; HSPOT.t = 1;
  const [px, pz] = herePos(); let k = 0;
  for (const d of HOMES) {
    const dd = Math.hypot(d.x - px, d.z - pz); if (dd < 70 && !d.vista) { d.vista = true; vistaPronta(2); }
    const H = G.homes[d.id]; if (!H) continue;
    if (dd > 260) { if (HLIVE.has(d.id)) { const o = LEFT.find((q) => q.casa === d.id); if (o) dropLeft(o); HLIVE.delete(d.id); } continue; }   // lontano: il veicolo resta scritto, il modello va via
    const sp = homeSpot(d); if (!sp) continue;
    if (dd < 160 && k < 4) homeDeco(k++, sp);
    homeCar(d, H, sp, dd);
  }
  for (; k < HSPOT.deco.length; k++) HSPOT.deco[k].visible = false;
}
const EAT = { t: 0, k: '', n: 0, it: null }, EATT = 1.6;
let intSnap = false;
// dentro e fuori: camera vicina o lontana, HUD ridotto, eroe girato come la stanza (o verso la strada) e camera alle sue spalle
function intSwap(inside) {
  if (inside && BOARD.on) { const x = hero.x, y = hero.y, z = hero.z, a = hero.a; BOARD.abort(); hero.place(x, z, a, y); }   // mai a metà di una clip per salire o scendere
  document.body.classList.toggle('inside', inside); ST.look = 0; ST.lookT = 0; ST.fpitch = ST.fcam === 3 ? 0 : 0.22; hero.boxes.length = 0; eatEnd();
  camera.near = inside ? 0.08 : 0.3; camera.far = inside ? 300 : QUAL.far + 2000; camera.updateProjectionMatrix();
  ST.fyaw = hero.a;
  // le armi dentro: colpi contro gli ingombri della stanza, scie, lampi, mirino, sangue e fumo disegnati nella scena della stanza
  ARM.W = inside ? INT.W : world; const S = inside ? INT.scene : scene;
  for (const o of [ARM.tr, ARM.flash, ARM.mark, FX3.smokeP.mesh, FX3.fireP.mesh, FX3.light]) S.add(o);
  if (!inside) { const fx = Math.sin(hero.a), fz = Math.cos(hero.a); camPos.set(hero.x - fx * 3.7, hero.y + 2.1, hero.z - fz * 3.7); lookOff.set(0, 1.52, 0); camLook.set(hero.x, hero.y + 1.52, hero.z); intSnap = true; }
}
// mangiare o bere al bancone: si paga (la cassa), la cosa arriva in mano (k: js/rooms.js holdItem), il braccio va alla bocca e lì
// si sente il suono e si legge «Salute +N»; la salute sale subito (mai oltre 100), così niente si perde se si esce di colpo
function eatFood(k, n) { eatEnd(); hero.hp = Math.min(100, hero.hp + n); audio.cash(); Object.assign(EAT, { t: EATT, k, n, it: holdItem(HM.J, k) }); }
function eatEnd() { dropItem(EAT.it); EAT.it = null; EAT.t = 0; if (EAT.n) { flash('Salute +' + Math.round(EAT.n)); EAT.n = 0; } HM.J.ra.rotation.y = 0; }
// dove sono per il resto del gioco (mappe, zone, salvataggio, riquadri): dentro un negozio, sul marciapiede davanti alla porta
function herePos() { const p = INT.shown && INT.pos; return p || (ST.mode === 'car' ? [car.x, car.z, car.yaw] : [hero.x, hero.z, hero.a]); }

// come si usano le armi (aiuto la prima volta che se ne prende una)
const TIP_ARMI = () => isTouch ? 'Hai un\'arma: sta nella fondina finché non la usi. [mira] mira e aggancia da solo chi hai davanti: un tocco la tiene accesa, un altro la spegne. Il pulsante grande spara: un colpo a ogni tocco, di seguito se lo tieni premuto. ARMA cambia arma.'
  : 'Hai un\'arma: sta nella fondina finché non la usi. Tasto destro (o Z) MIRA e aggancia da solo chi è davanti; tasto sinistro (o E) SPARA: un colpo a ogni pressione, tenuto premuto alla cadenza dell\'arma. R ricarica (a caricatore pieno rimette in strada); Q, la rotella o 1-8 cambiano arma.';
// ---------------- salute, giubbotto, morte e pronto soccorso
// La salute (fino a 100, 125 con le lucciole) cala con cadute, investimenti, scoppi, fuoco e botte; il giubbotto prende i colpi
// al suo posto (non le cadute né il fuoco). A zero: rallentatore, «SEI MORTO», buio, e ci si risveglia davanti al pronto soccorso
// più vicino, senza giubbotto e con 100 € di spese mediche in meno (o quello che si ha).
const HOSP = [{ n: 'Pronto soccorso', s: 'Ospedale San Paolo, Savona', x: -1738.3, z: 2015.1 }];   // ingresso del pronto soccorso (OpenStreetMap)
const WHY = { car: 'Investito', fall: 'Caduta', boom: 'Esplosione', fire: 'Ustioni', punch: 'Botte', bike: 'Caduta dalla moto', shot: 'Colpi d\'arma da fuoco', lancio: 'Giù da un veicolo in corsa', hit: '' };
const LIFE = { dead: false, ph: '', t: 0, why: '', H: null, fee: 0, hurtT: 0, beatT: 0, vign: 0, shown: '', carCD: 0, wake: 0 };
function hurtHero(dmg, kind = 'hit') {
  if (LIFE.dead || !(dmg > 0) || !ST.started || SVI.fx.inv) return;
  let d = dmg;
  if (kind !== 'fall' && kind !== 'fire' && hero.armor > 0) { const a = Math.min(hero.armor, kind === 'lancio' ? d * InCorsa.GIUBBOTTO : d); hero.armor -= a; d -= a; }
  hero.hp -= d; LIFE.vign = Math.min(1, LIFE.vign + 0.22 + dmg / 45);
  PAD.evento('male', dmg); if (LIFE.hurtT <= 0) { audio.grunt(0.8); LIFE.hurtT = kind === 'fire' ? 0.6 : 0.15; }
  help.tip('salute', isTouch ? 'La barra rossa sotto la minimappa è la salute: cala con cadute, investimenti, scoppi, fuoco e botte. Davanti alle farmacie gira un cuore che la riporta al massimo.' : 'La barra rossa accanto alla minimappa è la salute: cala con cadute, investimenti, scoppi, fuoco e botte. Davanti alle farmacie gira un cuore che la riporta al massimo.', 9);
  if (hero.hp <= 0) { hero.hp = 0; die(kind); }
}
function die(kind) {
  if (LIFE.dead || SVI.fx.inv) return;
  BOARD.abort(); hero.pk.stop();   // a metà di una salita, di una discesa o di uno scavalco: la clip finisce qui
  VOL.smetti(true);   // (gt59 velivoli) chi muore appeso alla vela, o in caduta libera, cade
  INT.leave();   // dentro un negozio: si esce subito, si cade sul marciapiede
  if (ST.mode === 'car') ejectHero(true);
  hero.hp = 0; Object.assign(LIFE, { dead: true, ph: 'down', t: 0, why: WHY[kind] || '' });
  G.st.deaths = (G.st.deaths || 0) + 1; LIFE.fee = Math.min(G.money, 100); G.money -= LIFE.fee;
  if (HIRE.p) endHire(true);
  hero.atk = null; hero.guard = 0; hero.flinch = 0;
  LIFE.lost = ORDER.some((k) => k !== 'fist' && ARM.has(k)); ARM.clear();   // al pronto soccorso le armi non arrivano
  const e0 = hero.down > 0 ? hero.downT - hero.down : 0;
  if (!(hero.down > 0) && !hero.rot.on) knockDown(-Math.sin(hero.a), -Math.cos(hero.a), 0.25);   // cade all'indietro dove si trova
  hero.down = 1e9; hero.downT = 1e9 + e0;
  audio.dead(); $('#deadWhy').textContent = LIFE.why; $('#dead').classList.add('show'); renderer.domElement.classList.add('dying');
  crowd.alarm(hero.x, hero.z, 14, 0.5);
}
// un punto libero sul marciapiede vicino a (x, z), rivolto verso la strada: [x, z, direzione] o null
function freeSpot(x, z) {
  for (let r = 0; r <= 36; r += 1.5) {
    const n = r ? Math.ceil(r * 4) : 1;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r, y = world.surfaceAt(cx, cz);
      if (y < -0.4 || world.paveAt(cx, cz) < 0.55 || PICK.blocked(cx, cz, y, 0.45)) continue;
      const rd = world.nearestRoad(cx, cz, 40);
      return [cx, cz, rd ? Math.atan2(rd.x - cx, rd.z - cz) : Math.atan2(cx - x, cz - z)];
    }
  }
  return null;
}
function updateLife(dt) {
  LIFE.hurtT -= dt; LIFE.carCD -= dt;
  const low = !LIFE.dead && hero.hp < 25;
  if (low && ST.started) { if ((LIFE.beatT -= dt) <= 0) { LIFE.beatT = 0.8 + hero.hp / 35; audio.heart(0.9); LIFE.vign = Math.max(LIFE.vign, 0.42); } }
  LIFE.vign = Math.max(low ? 0.16 : 0, LIFE.vign - dt * 1.5);
  const v = LIFE.vign.toFixed(2); if (v !== LIFE.vShown) { LIFE.vShown = v; $('#vign').style.opacity = v; }
  const hs = Math.ceil(hero.hp) + '|' + Math.ceil(hero.armor) + '|' + low;
  if (hs !== LIFE.shown) { LIFE.shown = hs; $('#hp b').textContent = Math.ceil(hero.hp); $('#ar b').textContent = Math.ceil(hero.armor); $('#hp em').style.width = clamp(hero.hp, 0, 100) + '%'; $('#ar em').style.width = clamp(hero.armor, 0, 100) + '%'; $('#ar').classList.toggle('none', hero.armor < 0.5); $('#life').classList.toggle('low', low); }
  if (LIFE.ph === 'wake') { LIFE.wake -= dt; $('#fade').style.opacity = Math.max(0, LIFE.wake).toFixed(2); if (LIFE.wake <= 0) LIFE.ph = ''; return; }
  if (!LIFE.dead) return;
  LIFE.t += dt;
  if (LIFE.ph === 'down') {   // a terra, al rallentatore; poi buio
    if (LIFE.t > 3) $('#fade').style.opacity = clamp((LIFE.t - 3) / 0.8, 0, 1).toFixed(2);
    if (LIFE.t > 3.9) {   // al buio si va al pronto soccorso più vicino e si aspetta che i riquadri arrivino
      LIFE.H = HOSP.reduce((a, b) => Math.hypot(b.x - hero.x, b.z - hero.z) < Math.hypot(a.x - hero.x, a.z - hero.z) ? b : a);
      $('#dead').classList.remove('show'); renderer.domElement.classList.remove('dying');
      hero.place(LIFE.H.x, LIFE.H.z, 0); hero.down = 0; hero.stun = 0; LIFE.ph = 'move'; LIFE.t = 0; LIFE.t0 = performance.now();
    }
  } else if (LIFE.ph === 'move') {
    const H = LIFE.H; hero.x = H.x; hero.z = H.z; hero.vx = hero.vz = 0;
    // bastano i riquadri intorno alla porta, non tutti quelli in arrivo; e il limite è in secondi veri: a scatti quelli di gioco passano molto più piano (gt63)
    const qui = LIFE.t > 0.6 && (world.pending() === 0 ? !!world.tileAt(H.x, H.z) : [[0, 0], [70, 0], [-70, 0], [0, 70], [0, -70]].every(([a, b]) => { const t = world.tileAt(H.x + a, H.z + b); return t && t.ready; }));
    if (qui || LIFE.t > 15 || performance.now() - LIFE.t0 > 15000) {
      const sp = freeSpot(H.x, H.z) || [H.x, H.z, 0];
      hero.place(sp[0], sp[1], sp[2]); hero.hp = 100; hero.armor = 0; hero.down = 0; hero.stun = 0; hero.atk = null; hero.tired = false; hero.stamina = 1;
      ST.fyaw = sp[2]; ST.fpitch = 0.22; ST.lookT = 0; footSnap = 2;
      camPos.set(sp[0] - Math.sin(sp[2]) * 3.7, hero.y + 2.1, sp[1] - Math.cos(sp[2]) * 3.7);
      Object.assign(LIFE, { dead: false, ph: 'wake', wake: 1.2, t: 0, vign: 0 });
      luogo.show(H.n, H.s, 5); flash((LIFE.fee ? 'Spese mediche: − ' + LIFE.fee + ' €' : 'Dimesso dal pronto soccorso') + (LIFE.lost ? ' · armi perse' : ''));
      writeSave();
    }
  }
}
// a piedi: un veicolo che arriva forte addosso butta a terra e fa male (il traffico di solito frena: chi corre in strada rischia)
function vehicleHits() {
  if (LIFE.dead || LIFE.carCD > 0 || hero.swim) return;
  for (const b of hero.boxes) {
    const vx = b.vx || 0, vz = b.vz || 0; if (vx * vx + vz * vz < 9 || Math.abs(b.y - hero.y) > 2 || hero.y > b.y + 0.7) continue;   // chi sta sul tetto o sta saltando il cofano non è investito (gt60)
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = hero.x - b.x, dz = hero.z - b.z, lf = dx * s + dz * c, ls = dx * c - dz * s, hl = b.L / 2 + 0.42, hw = b.W / 2 + 0.42;
    if (Math.abs(lf) > hl || Math.abs(ls) > hw) continue;
    const front = hl - Math.abs(lf) < hw - Math.abs(ls), nx = front ? s * Math.sign(lf || 1) : c * Math.sign(ls || 1), nz = front ? c * Math.sign(lf || 1) : -s * Math.sign(ls || 1);
    const vn = vx * nx + vz * nz; if (vn < 3) continue;
    LIFE.carCD = 0.8; knockDown(nx, nz, clamp(vn / 14, 0.4, 1));
    hero.vx = vx * 0.6 + nx * 2; hero.vz = vz * 0.6 + nz * 2; hero.vy = 2 + vn * 0.25;
    audio.thud(Math.min(6, 1.5 + vn * 0.35)); crowd.alarm(hero.x, hero.z, 16, 0.4);
    hurtHero(0.4 * vn * vn, 'car'); return;
  }
}
// ---- pugni e calci: sinistro, destro, calcio (in combinazione se si tiene premuto); ci si gira verso chi è più vicino davanti
const MEL = [{ dur: 0.32, dmg: 9, reach: 1.25, h: 0.42 }, { dur: 0.36, dmg: 12, reach: 1.25, h: 0.42 }, { dur: 0.55, dmg: 17, reach: 1.5, h: 0.42 }, { dur: 0.62, dmg: 36, reach: 1.75, h: 0.47 }];
let meleeQ = 0;   // un pugno chiesto mentre ne finiva un altro: parte appena si può
function meleeTarget(R, cosMin) {   // la folla e i bersagli extra (piloti, commessi…: contratto C1)
  let best = null, bd = R; const fx = Math.sin(hero.a), fz = Math.cos(hero.a);
  for (const L of [ARMC.peds || crowd.peds, ARMC.extra]) for (const p of L) {
    if (p.inCar || p.gone || p.dead || p.mode === 'dead' || (p.held && p.held.cab)) continue;
    const dx = p.x - hero.x, dz = p.z - hero.z, d = Math.hypot(dx, dz); if (d > bd || Math.abs(p.y - hero.y) > 1.3) continue;
    if ((dx * fx + dz * fz) / (d || 1) < cosMin) continue;
    bd = d; best = p;
  }
  return best;
}
// di corsa (gt63) il colpo non rallenta: il momento in cui arriva si aggancia al passo (il pugno col piede opposto avanti, il calcio al
// posto di una falcata) e, fra gli appoggi che vengono, a quello che cade quando il bersaglio è a tiro
function colpoInCorsa(a, tg) {
  const M = MEL[a.n], cad = hero.cad || 1.9, f = hero.ph / (2 * Math.PI) % 1, min = a.n === 2 ? 0.2 : a.n === 3 ? 0.25 : 0.09, d = tg ? Math.hypot(tg.x - hero.x, tg.z - hero.z) : 0, tm = tg ? clamp((d - (a.n < 2 ? 0.95 : 1.15)) / Math.max(2, hero.speed), min, 0.55) : min;
  let bt = 1, bp = 0; for (let j = 0; j < 5; j++) { const t = (j / 2 + (a.n === 2 ? -0.06 : 0) - f) / cad; if (t >= min && (bt === 1 || Math.abs(t - tm) < Math.abs(bt - tm))) { bt = t; bp = j % 2; } }
  a.corsa = true; a.tg = tg; a.piede = bp ? 1 : -1; if (a.n < 2) a.n = bp ? 0 : 1; a.r = M.h * M.dur / bt;   // piede: quello avanti quando arriva il colpo (-1 destro, 1 sinistro)
}
function updateMelee(dt, want) {
  hero.guard = Math.max(0, hero.guard - dt * 0.6); if (hero.flinch > 0) hero.flinch = Math.max(0, hero.flinch - dt * 3.5);
  if (hero.atk) {
    const a = hero.atk, M = MEL[a.n];
    if (a.tg && a.u < M.h) { const d = Math.hypot(a.tg.x - hero.x, a.tg.z - hero.z), v = Math.max(2, hero.speed), m = (M.h - a.u) * M.dur; if (d - v * m / a.r < 0.75) a.r = Math.max(a.r, Math.min(2.2, m * v / Math.max(0.05, d - 0.9))); }   // il bersaglio è più vicino del previsto: il colpo si affretta
    a.u += dt / M.dur * (a.r && a.u < M.h ? a.r : 1);
    if (!a.fatto && a.u >= M.h) {
      const v = a.corsa ? hero.speed : 0, p = meleeTarget(M.reach + 0.3 + v * 0.05, a.corsa ? 0.6 : 0.45); a.fatto = !!p || !a.corsa || a.u > M.h + 0.22;   // di corsa il colpo resta teso per un attimo
      if (p) {
        const dx = p.x - hero.x + hero.vx * 0.12 * (v > 0), dz = p.z - hero.z + hero.vz * 0.12 * (v > 0), d = Math.hypot(dx, dz) || 1, dmg = M.dmg * (0.85 + Math.random() * 0.3) * (1 + v * 0.05);
        const r = p.hit ? p.hit(dmg, dx / d, dz / d, a.n === 3 ? 'bat' : a.n === 2 ? 'kick' : 'punch', (a.n === 3 ? 1 : a.n === 2 ? 0.8 : 0.3) + v * 0.08) : crowd.punch(p, hero, dmg, a.n >= 2, dx / d, dz / d, v);
        audio.punch(a.n === 3 ? 1.4 : 1, a.n >= 2); PAD.evento('botta'); if (r && !r.was) audio.grunt(0.6, p.sex !== 'f');
        if (r && r.dead && !r.was) G.st.ko = (G.st.ko || 0) + 1;
      } else if (a.n === 3 && a.fatto) batVehicle();   // la mazza ammacca anche le auto
    }
    if (a.u >= (a.corsa && a.n < 2 ? 0.88 : 1)) { hero.atk = null; hero.lastAtk = ST.t; }
  } else if (want && !hero.swim && hero.ground && !(hero.down > 0) && hero.stun <= 0.05) {
    const bat = ARM.cur === 'bat', n = bat ? 3 : ST.t - (hero.lastAtk ?? -9) < 0.45 && hero.combo < 2 ? hero.combo + 1 : 0;
    hero.combo = n; hero.atk = { n, u: 0 }; hero.guard = bat ? 0 : 1; meleeQ = 0;
    if (hero.speed > 3 && !(hero.strafe && Math.abs(hero.strafe) > 0.8)) { hero.combo = n; colpoInCorsa(hero.atk, meleeTarget(2 + hero.speed * 0.55, 0.8)); audio.whoosh(0.7); return; }
    const tg = meleeTarget(2.6, 0.2); if (tg && ST.fcam !== 3) hero.a = Math.atan2(tg.x - hero.x, tg.z - hero.z);
    audio.whoosh(0.7);
  }
}

// ---------------- stato di gioco
const ST = { mode: 'car', cam: 0, camYaw: 0, camPitch: 0.18, lookT: 0, t: 0, started: false, horn: false, fcam: 0, fyaw: 0, fpitch: 0.22, look: 0, lookPrev: 0, aimK: 0 };
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), lookOff = new THREE.Vector3(0, 1, 0);
// chi guida il traffico in carne e ossa (js/occupants.js) e le clip per salire, scendere e rubare (js/board.js)
const OCC = new Occupants({ crowd, traffic, world, RIDE, peds: () => OPT.peds !== 'off' && ST.started, bikeDown, hero: () => (ST.mode === 'foot' ? hero : null), cam: () => camPos });
const PEDAL = new HeroPedal(hero, HM), MOTO = new HeroMoto(hero, HM), RACKS = new BikeRacks(scene, world);   // biciclette: pedalata del giocatore, bici in sosta
// chi sta al volante delle auto vicine, chi mi siede accanto, e io quando guido (js/drivers.js)
const CABS = new Drivers({ crowd, traffic, world, OCC, cam: () => camPos, empty: (c) => RESCUE.list.some((m) => m.c === c && m.med.some((p) => p && !p.gone)) });
OCC.cabs = CABS; OCC.ajar = (q) => { const M = q.dead ? null : traffic.promote(q, true); if (M) { M.group.position.set(q.x, q.y, q.z); M.group.rotation.set(0, q.yaw, 0); BOARD.ajar(M); } };
const SEATED = new HeroSeat({ hero, HM, HERO });
const BOARD = new Board({ car, MOTO, toccato: (...a) => CORSA.toccato(...a), urtato: (w, q) => CORSA.urtato(w, q), muro: (...a) => muroFra(...a), posto: (x, z) => CORSA.posto(x, z), hero, HM, HERO, crowd, OCC, audio, ST, RIDE, world, traffic, ARM, LEFT, placeLeft, dmgOf, NOW: () => NOW, camK: camBlocked, helmet: (on) => HM.helmet(on), vol: (x, z) => volAt(x, z, 45),
  frameOf: (t) => (t.kind === 'own' ? { x: car.x, y: car.y, z: car.z, yaw: car.yaw } : t.kind === 'left' ? (LEFT.includes(t.o) ? { x: t.o.x, y: t.o.y, z: t.o.z, yaw: t.o.yaw } : null) : t.c.dead ? null : { x: t.c.x, y: t.c.y, z: t.c.z, yaw: t.c.yaw }),
  modelOf: (t) => { if (t.kind === 'own') return NOW; if (t.kind === 'left') return t.o.M; const c = t.c, M = traffic.promote(c, true); if (M && !M.group.userData.placed) { M.group.position.set(c.x, c.y, c.z); M.group.rotation.set(0, c.yaw, 0); M.group.userData.placed = true; } return M; } });
{ const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); camPos.set(car.x - fx * 8, car.y + 3.5, car.z - fz * 8); camLook.set(car.x, car.y + 1, car.z); }

// (gt63) scendere in corsa: il lato, il modo, il veicolo che prosegue da solo (js/incorsa.js)
const CORSA = new InCorsa({ car, hero, world, BOARD, ST, audio, FX: FX3, now: () => NOW, VEHICLES, isSea, isTerra, vehBoxes, hurt: hurtHero, danno: dannoCaduta, grazia: (t) => { LIFE.carCD = Math.max(LIFE.carCD, t); }, flash: (t) => flash(t), aPiedi, tip: (...a) => help.tip(...a) });
// ---------------- input
const K = {};
const inp = { thr: 0, brk: 0, steer: 0, hand: 0, nos: 0, analog: false };
const touch = { gas: 0, brake: 0, slide: 0, hand: 0, tilt: 0, joyX: 0, joyY: 0, run: 0, jump: 0, back: 0, atk: 0, aim: 0, nos: 0, slideY: 0, yawL: 0, yawR: 0 };   // slideY, yawL, yawR: volo (gt59)
// (gt59 velivoli) aerei ed elicotteri: tutto in js/velivoli.js, qui solo quello che gli serve del gioco
const VOL = new Velivoli({ scene, world, car, hero, camera, camPos, camLook, sun, QUAL, ST, G, K, touch, OPT, LEFT, isTouch, help: { tip: (...a) => help.tip(...a) }, flash, audio, piste: VPISTE, camBlocked, now: () => NOW, vehModel, parkAt, dropLeft, placeLeft: (o) => placeLeft(o), dmgOf, hurtHero, explode: explodeVehicle, morto: () => LIFE.dead, CMD: () => CMD, get calmo() { return CALM; },
  tilt: (vola) => { if (isTouch && tiltOK) document.body.classList.toggle('tilt', OPT.steer === 'tilt' && !vola); }, fuori: () => { const e = seaExit(); footNow(e[0], e[1], e[2]); hero.stun = 0.2; } });
let jumpQ = false;
addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) { if (e.code === 'Escape' && repAperta()) repClose(); return; }
  if (repAperta()) { if (e.code === 'Escape') repClose(); return; }
  if (PAUSA.open) { PAUSA.key(e); return; }   // menu di pausa: tutti i tasti sono suoi, anche tenuti premuti
  if (!ST.started) { inizioKey(e); return; }
  if (FOTO.on) { FOTO.tasto(e, true); return; }   // (gt71) modalità foto: i tasti sono suoi
  if (e.repeat) { if (['ArrowUp', 'ArrowDown', 'Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); return; }
  PAD.via(0);
  if (e.code === 'KeyZ') K.KeyZ = true;   // MIRA a piedi: vale anche coi menu dei negozi aperti (rapine)
  if (SV.st) { svKey(e); return; }   // in officina i tasti vanno al menu dei servizi
  if (MENU.open) { MENU.key(e); return; }   // al bancone di un negozio i tasti vanno al menu
  if (SVI.cam && !MAP.open && e.code !== 'Escape' && e.code !== 'KeyM') { if (SVI.tasto(e.code, true)) e.preventDefault(); return; }   // camera libera (modalità sviluppatore)
  if (MAP.open) { mapKey(e); return; }   // mappa grande aperta: Esc o M la chiudono, frecce e +/− la muovono
  if (e.code === 'KeyP' && FOTO.pronta) { fotoTasto(); return; }
  K[e.code] = true;
  if (e.code === 'KeyC') cycleCam();
  if (e.code === 'KeyR') { if (ST.mode === 'foot' && !LIFE.dead && ARM.reloadable(hero)) { if (!ST.paused) reloadQ = true; } else resetCar(); }   // a piedi, se c'è da ricaricare: ricarica
  if (e.code === 'KeyG' && ST.started && !ST.paused) ACT.key();   // attività: accetta la proposta (gara, ordine) o riprova
  if (e.code === 'KeyF' || e.code === 'Enter') toggleFoot();
  if (e.code === 'KeyE' && VOL.para.on && !ST.paused) SFIDE.tuta.tasto();   // (gt71) in caduta: le ali della tuta
  if (e.code === 'Space' && ST.mode === 'foot' && !ST.paused) jumpQ = true;
  if (e.code === 'KeyM' && ST.started && !LIFE.dead && $('#menu').classList.contains('hide')) { mapOpen(); return; }   // M: mappa grande
  if (e.code === 'KeyE' && !car.auto && ST.mode === 'car') car.shift(1);
  if (e.code === 'KeyQ' && !car.auto && ST.mode === 'car') car.shift(-1);
  if (e.code === 'KeyE' && ST.mode === 'foot' && !ST.paused) fireQ = true;   // SPARA anche se il tasto si lascia prima del fotogramma (col menu aperto no)
  if (ST.mode === 'foot' && !LIFE.dead) { if (e.code === 'KeyQ') nextArm(1); const dg = /^Digit([1-8])$/.exec(e.code); if (dg) ARM.select(ORDER[+dg[1] - 1]); }   // a piedi: Q o 1-8 cambiano arma (mirando Q cambia bersaglio)
  if (e.code === 'KeyH' && !e.repeat) hornSet(true);
  if (e.code === 'KeyL' && !ST.paused) fariGira();
  if (e.code === 'Escape') toggleMenu();
  if (['ArrowUp', 'ArrowDown', 'Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => { K[e.code] = false; if (ST.started && FOTO.on) FOTO.tasto(e, false); if (SVI.cam) SVI.tasto(e.code, false); if (e.code === 'KeyH') hornSet(false); });
// tutto quello che è premuto si lascia di colpo quando il gioco perde l'attenzione (altra finestra, notifica, telefono bloccato):
// il dito o il tasto alzato fuori non arriverebbe più, e gas o spari resterebbero incastrati
const LASCIA = [];
function lasciaTutto() { for (const f of LASCIA) f(); for (const k in K) K[k] = false; if (ST.horn) hornSet(false); }
addEventListener('blur', lasciaTutto); document.addEventListener('visibilitychange', () => { if (document.hidden) lasciaTutto(); });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });   // niente zoom della pagina (iPhone)
function holdBtn(el, key, val = 1) {
  const on = (e) => { e.preventDefault(); touch[key] = val; el.classList.add('on'); colpetto(); };
  const via = () => { touch[key] = 0; el.classList.remove('on'); }, off = (e) => { e.preventDefault(); via(); };
  el.addEventListener('touchstart', on, { passive: false }); el.addEventListener('touchend', off); el.addEventListener('touchcancel', off);
  el.addEventListener('mousedown', on); el.addEventListener('mouseup', off); el.addEventListener('mouseleave', off); LASCIA.push(via);
  // rete di sicurezza: un dito alzato che il pulsante non ha sentito (prima l'icona rifatta a ogni colpo lo perdeva, e SPARA
  // restava premuto fino a svuotare il caricatore): se nessun dito è più sul pulsante, è lasciato
  const chk = (e) => { if (!touch[key]) return; for (const t of e.touches) if (el.contains(t.target)) return; via(); };
  addEventListener('touchend', chk); addEventListener('touchcancel', chk);
}
holdBtn($('#bRun'), 'run'); holdBtn($('#bBack'), 'back'); holdBtn($('#bAtk'), 'atk');   // il pugno o l'arma: SPARA (pugni). Freno a mano e NOS stanno coi pedali
$('#bAtk').addEventListener('touchstart', () => { fireQ = true; });   // un tocco veloce dà comunque un colpo (o un pugno)
$('#weap').addEventListener('click', (e) => { e.stopPropagation(); nextArm(1); });   // un clic sull'arma: la prossima (mirando: il prossimo bersaglio); sul telefono c'è ARMA
// ⌖ MIRA al tocco: un tocco breve la accende e la lascia accesa (così lo stesso pollice può poi sparare), un altro la spegne;
// tenuto premuto mira finché non lo si lascia (i tempi sono quelli dei tocchi, non di quando il gioco li legge)
// (gt47b) tenendolo premuto e trascinando il dito si sposta la mira, come negli sparatutto sul telefono: il mirino passa vicino
// a qualcuno e si aggancia, tirando via si sgancia (js/weapons.js). Un tocco solo aggancia il più vicino e la lascia accesa
const TAIM = { on: false, t0: 0, was: false, id: null, x: 0, y: 0, moved: 0 };
const AIMD = { y: 0, p: 0 };   // spostamento della mira chiesto in questo fotogramma (come la camera: y = imbardata, p = beccheggio)
{ const el = $('#bAim');
  const on = (e) => { e.preventDefault(); e.stopPropagation(); const t = e.changedTouches ? e.changedTouches[0] : e; TAIM.id = t.identifier ?? 'm'; TAIM.x = t.clientX; TAIM.y = t.clientY; TAIM.moved = 0; TAIM.was = TAIM.on; TAIM.t0 = e.timeStamp; touch.aim = 1; el.classList.add('on'); colpetto(); };
  const mv = (e) => { if (!touch.aim) return; for (const t of e.changedTouches) if (t.identifier === TAIM.id) { e.preventDefault(); const dx = t.clientX - TAIM.x, dy = t.clientY - TAIM.y; TAIM.x = t.clientX; TAIM.y = t.clientY; TAIM.moved += Math.hypot(dx, dy); AIMD.y -= dx * 0.0065; AIMD.p += dy * 0.0045; } };
  const off = (e) => { e.preventDefault(); if (!touch.aim) return; if (e.changedTouches && ![...e.changedTouches].some((t) => t.identifier === TAIM.id)) return; touch.aim = 0; TAIM.id = null;
    TAIM.on = e.timeStamp - TAIM.t0 < 300 && TAIM.moved < 12 ? !TAIM.was : TAIM.was; el.classList.toggle('on', TAIM.on); };   // tocco: accende o spegne; tenuto o trascinato: resta com'era
  el.addEventListener('touchstart', on, { passive: false }); el.addEventListener('touchmove', mv, { passive: false }); el.addEventListener('touchend', off); el.addEventListener('touchcancel', off);
  el.addEventListener('mousedown', on); el.addEventListener('mouseup', off); el.addEventListener('mouseleave', off); }
LASCIA.push(() => { if (touch.aim) { touch.aim = 0; TAIM.id = null; $('#bAim').classList.toggle('on', TAIM.on); } });
function aimOff() { TAIM.on = false; touch.aim = 0; $('#bAim').classList.remove('on'); }
// arma successiva; mirando con un'arma da tiro, il bersaglio successivo (dir 1 a destra, -1 a sinistra)
let nextT = 0, reloadQ = false, fireQ = false;   // fireQ: SPARA premuto e già lasciato fra due fotogrammi (un tocco o un tasto velocissimo)
function nextArm(dir) { if (ST.mode !== 'foot' || LIFE.dead) return; if (ARM.aiming && ARM.gun() && ST.fcam !== 3) nextT = dir; else ARM.next(dir); }   // in prima persona non si aggancia: cambia arma
{ const h = $('#bHorn'), on = (e) => { e.preventDefault(); e.stopPropagation(); h.classList.add('on'); colpetto(); hornSet(true); }, off = (e) => { e.preventDefault(); h.classList.remove('on'); hornSet(false); };
  LASCIA.push(() => h.classList.remove('on'));
  h.addEventListener('touchstart', on, { passive: false }); h.addEventListener('touchend', off); h.addEventListener('touchcancel', off); h.addEventListener('mousedown', on); h.addEventListener('mouseup', off); h.addEventListener('mouseleave', off); }
// pedali: zone di tocco grandi e invisibili, a vista il pedale con quanto è premuto.
// Appena appoggi il dito il pedale è AL MASSIMO; tenendo premuto puoi scorrere per dosarlo:
// GAS scorri in giù per dare meno gas, FRENO scorri in su per frenare meno (tornando indietro risale al massimo).
// Più dita insieme; scivolando da un pedale all'altro cambia pedale (di nuovo al massimo).
// A cavallo del confine un pollice solo li preme tutti e due (gt63), ma solo da fermi o quasi, per sgommare; in marcia lì vale il
// pedale dove si era già, o il più vicino: passando dall'uno all'altro non si preme mai anche quello sbagliato.
// Freno a mano e NOS stanno sopra il gas e fanno parte dello stesso gioco di dita (gt58): col pollice sul gas si scivola in su sul
// NOS (che tiene il gas a fondo: senza gas non spingerebbe) o sul freno a mano (che lo lascia), e si torna giù senza alzare il dito
{
  const zones = [[$('#gasZ'), 'gas'], [$('#brakeZ'), 'brake']], top = [[$('#bNos'), 'nos'], [$('#hand'), 'hand']], fingers = new Map();
  const fill = { gas: $('#gasZ em'), brake: $('#brakeZ em') };
  const dentro = (el, x, y, m) => { const r = el.getBoundingClientRect(); return r.width && x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m ? r : null; };
  const cavallo = (x, y, f) => {   // null: il dito non è sul confine
    const g = zones[0][0].getBoundingClientRect(), b = zones[1][0].getBoundingClientRect(), p = fill.gas.parentNode.getBoundingClientRect();
    if (!g.width || !b.width || Math.abs(b.right - g.left) > 2 || y < g.top || Math.abs(x - g.left) > p.left - g.left + 4) return null;
    const v = Math.abs(car.speed), S = car.S; if (!S.volo && !S.boat && !S.pedal && v < (f && f.k === 'due' ? 8 : 3)) return ['due', g];
    return f && f.k === 'gas' ? ['gas', g] : f && f.k === 'brake' ? ['brake', b] : null; };
  const which = (x, y, f) => {
    for (const [el, k] of top) { const r = dentro(el, x, y, 4); if (r) return [k, r]; }
    const c = cavallo(x, y, f); if (c) return c;
    for (const [el, k] of zones) { const r = el.getBoundingClientRect(); if (r.width && x >= r.left && x <= r.right && y >= r.top - 40 && y <= r.bottom) return [k, r]; } return null; };
  const MIN = { gas: 0.15, brake: 0.25 };
  const show = () => {
    for (const [el, k] of zones) { fill[k].style.height = (touch[k] * 100).toFixed(0) + '%'; el.classList.toggle('on', !!touch[k]); }
    for (const [el, k] of top) { const on = !!touch[k]; if (on && !el.classList.contains('on')) colpetto(k === 'nos' ? 25 : 10); el.classList.toggle('on', on); }
  };
  const sync = () => {
    touch.gas = touch.brake = touch.hand = touch.nos = 0;
    for (const f of fingers.values()) if (f) { if (f.nos) touch.nos = 1; else if (f.k === 'due') touch.gas = touch.brake = 1; else touch[f.k] = Math.max(touch[f.k], f.v); }
    if (touch.nos && !touch.brake) touch.gas = 1;   // il NOS spinge a tutto gas
    show();
  };
  const put = (id, x, y, keep) => {
    const f = fingers.get(id), w = which(x, y, f);
    if (!w) { if (!keep) fingers.set(id, null); return; }
    const [k, r] = w, g = f ? f.g : k === 'gas' ? y : 0;   // g: dove il pollice si è appoggiato sul gas
    if (k === 'nos') { fingers.set(id, { k, nos: true, v: 1, y0: y, g }); return; }
    if (!f || f.k !== k) { fingers.set(id, { k, y0: y, v: 1, g, su: k === 'gas' && f && (f.nos || f.k === 'hand') ? g || r.bottom - 70 : 0 }); return; }   // appoggio: subito al massimo
    if (k === 'hand' || k === 'due') return;
    const span = Math.max(60, r.height * 0.55);
    if (f.su) { if (y < f.su) return; f.y0 = f.su; f.su = 0; }   // torna giù dal NOS o dal freno a mano: a fondo finché non è di nuovo sul pedale, non dosato per strada
    if (k === 'gas') { if (y < f.y0) f.y0 = y; f.v = clamp(1 - (y - f.y0) / span, MIN.gas, 1); }
    else { if (y > f.y0) f.y0 = y; f.v = clamp(1 - (f.y0 - y) / span, MIN.brake, 1); }
  };
  const start = (e) => { e.preventDefault(); for (const t of e.changedTouches) put(t.identifier, t.clientX, t.clientY, false); sync(); };
  const move = (e) => { let ch = false; for (const t of e.changedTouches) if (fingers.has(t.identifier)) { put(t.identifier, t.clientX, t.clientY, true); ch = true; } if (ch) { e.preventDefault(); sync(); } };
  const end = (e) => { for (const t of e.changedTouches) fingers.delete(t.identifier); sync(); };
  // rete di sicurezza: se un dito si è alzato senza che la zona lo sapesse, non resta contato
  const chk = (e) => { if (!fingers.size) return; const vivi = new Set([...e.touches].map((t) => t.identifier)); let ch = false; for (const id of [...fingers.keys()]) if (id !== 'm' && !vivi.has(id)) { fingers.delete(id); ch = true; } if (ch) sync(); };
  addEventListener('touchend', chk); addEventListener('touchcancel', chk); LASCIA.push(() => { fingers.clear(); sync(); });
  let mdown = false;
  for (const [el] of [...zones, ...top]) {
    el.addEventListener('touchstart', start, { passive: false }); el.addEventListener('touchmove', move, { passive: false }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    el.addEventListener('mousedown', (e) => { mdown = true; put('m', e.clientX, e.clientY, false); sync(); });
    el.addEventListener('mousemove', (e) => { if (mdown) { put('m', e.clientX, e.clientY, true); sync(); } });
    el.addEventListener('mouseup', () => { mdown = false; fingers.delete('m'); sync(); }); el.addEventListener('mouseleave', () => { mdown = false; fingers.delete('m'); sync(); });
  }
}
// slider dello sterzo: il punto dove appoggi il dito diventa il centro, scorri a sinistra/destra
{
  const zone = $('#steerZone'), track = $('#track'), kn = $('#tknob'); let sid = null, x0 = 0, y0 = 0, rS = 60, rG = 60;   // y0, slideY: in volo la levetta ha due assi; rS, rG: corsa verso sinistra e verso il basso, più corta se il dito è partito vicino al bordo (gt59; gt63: anche alla guida, prima da lì non si arrivava a tutto sterzo)
  const half = () => Math.max(60, track.clientWidth / 2 - 24);
  const set = (x, y) => { const volo = !!car.S.volo, H = half(), r = volo ? (x < x0 ? rS : 60) : x < x0 ? Math.min(rS, H) : H, d = clamp((x - x0) / r, -1, 1), v = volo ? clamp((y - y0) / (y > y0 ? rG : 60), -1, 1) : 0, k = volo ? track.clientWidth * 0.37 : r;
    touch.slide = d; touch.slideY = v; touch.slideC = Math.pow(0.8 * r / H, 1.25); kn.style.transform = `translate(${d * k}px,${v * k}px)`; };   // slideC: quanto pesa la parte dolce della risposta (readInput)
  const place = (x, y) => { const zr = zone.getBoundingClientRect(); const w = track.offsetWidth, hh = track.offsetHeight;
    track.style.left = clamp(x - zr.left - w / 2, 4, zr.width - w - 4) + 'px'; track.style.bottom = 'auto'; track.style.top = clamp(y - zr.top - hh / 2, 0, zr.height - hh - 4) + 'px';
    const tr = track.getBoundingClientRect(); x0 = tr.left + tr.width / 2; };
  zone.addEventListener('touchstart', (e) => { e.preventDefault(); if (sid !== null) return; const t = e.changedTouches[0]; sid = t.identifier; zone.classList.add('on'); place(t.clientX, t.clientY); x0 = t.clientX; y0 = t.clientY; rS = clamp(x0 - 12, 32, car.S.volo ? 60 : 400); rG = clamp(innerHeight - y0 - 12, 32, 60); set(t.clientX, t.clientY); }, { passive: false });
  zone.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === sid) set(t.clientX, t.clientY); }, { passive: false });
  const end = (e) => { for (const t of e.changedTouches) if (t.identifier === sid) { sid = null; touch.slide = touch.slideY = 0; kn.style.transform = ''; track.style.left = track.style.top = track.style.bottom = ''; zone.classList.remove('on'); } };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
  LASCIA.push(() => { if (sid !== null) end({ changedTouches: [{ identifier: sid }] }); });
}
const tapBtn = (id, fn) => { const el = $(id), su = () => el.classList.remove('on');
  el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('on'); setTimeout(su, 160); colpetto(); fn(); }, { passive: false }); el.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); };
tapBtn('#bJump', () => { touch.jump = 1; }); tapBtn('#bArma', () => nextArm(1)); tapBtn('#bApri', () => VOL.apri()); tapBtn('#bAli', () => SFIDE.tuta.tasto());
for (const [id, k] of [['#bYawL', 'yawL'], ['#bYawR', 'yawR']]) {   // timone, tenuto premuto (gt59)
  const b = $(id), su = (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); colpetto(); touch[k] = 1; }, giu = (e) => { if (e) e.preventDefault(); b.classList.remove('on'); touch[k] = 0; };
  b.addEventListener('touchstart', su, { passive: false }); b.addEventListener('touchend', giu); b.addEventListener('touchcancel', giu); b.addEventListener('mousedown', su); b.addEventListener('mouseup', giu); b.addEventListener('mouseleave', giu); LASCIA.push(() => giu());
}
tapBtn('#gUp', () => car.shift(1)); tapBtn('#gDn', () => car.shift(-1));
// con un altro dito già appoggiato (pedale, sterzo, levetta) il telefono non manda il «click»: «Partecipa», «Riprendi», le stazioni
// della radio e tutto quello che ascolta il click sembravano morti finché non si alzava anche l'altro. Qui lo si dà al posto suo (gt58)
{ const T = new Map(), del = (e) => { for (const t of e.changedTouches) T.delete(t.identifier); };
  addEventListener('touchstart', (e) => { if (e.defaultPrevented) return; for (const t of e.changedTouches) if (t.target.closest && !t.target.closest('canvas,input,textarea')) T.set(t.identifier, [t.target, t.clientX, t.clientY, e.touches.length > 1]); }, { passive: true });
  addEventListener('touchcancel', del);
  addEventListener('touchend', (e) => { for (const t of e.changedTouches) { const q = T.get(t.identifier); if (!q) continue; T.delete(t.identifier);
    if (e.defaultPrevented || !(q[3] || e.touches.length) || Math.hypot(t.clientX - q[1], t.clientY - q[2]) > 12 || !q[0].isConnected) continue;
    e.preventDefault(); q[0].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: t.clientX, clientY: t.clientY })); } }); }
// segnalazioni: punto preciso, nota, categoria e stato del gioco, salvate nel telefono (js/sviluppatore.js); #bRep c'è solo in modalità sviluppatore
const repLL = (x, z) => { const la0 = meta.origin.lat, lo0 = meta.origin.lng; const lat = la0 - z / 111132.95; return [lat, lo0 + x / (111319.49 * Math.cos(la0 * Math.PI / 180))]; };
const repAperta = () => !$('#rep').classList.contains('hide');
function repOpen() { SVI.segnalaApri(); $('#rep').classList.remove('hide'); ST.paused = true; setTimeout(() => $('#rText').focus(), 50); }
function repClose() { $('#rep').classList.add('hide'); $('#rText').blur(); ST.paused = PAUSA.open || MAP.open; if (PAUSA.open) PAUSA.disegna(); }
tapBtn('#bRep', () => { if (OPT.dev && ST.started) repOpen(); });
$('#rClose').addEventListener('click', repClose);
$('#rSave').addEventListener('click', () => { const t = $('#rText').value.trim(); if (!t) { $('#rText').focus(); return; } flash(SVI.segnalaSalva(t) ? 'Segnalazione salvata' : 'Memoria del telefono piena: segnalazione non salvata'); repClose(); });
tapBtn('#bCam', () => cycleCam()); tapBtn('#bReset', () => resetCar()); tapBtn('#bFoot', () => toggleFoot()); tapBtn('#bSali', () => toggleFoot());
{   // (gt71 foto) il pulsante del menu: un tocco lo apre, tenuto premuto apre la modalità foto (il tasto P del telefono)
  const b = $('#bMenu'); let t = 0; const via = () => { const era = t; clearTimeout(t); t = 0; b.classList.remove('on'); return era; };
  b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); via(); b.classList.add('on'); colpetto(); t = setTimeout(() => { via(); if (PAUSA.open || !fotoVai()) toggleMenu(); else colpetto(); }, 420); }, { passive: false });
  b.addEventListener('touchend', (e) => { e.preventDefault(); if (via()) toggleMenu(); }); b.addEventListener('touchcancel', via); b.addEventListener('click', (e) => { e.stopPropagation(); toggleMenu(); }); LASCIA.push(via);
}
// trascinamento per guardarsi intorno (zona libera dello schermo) + joystick a piedi
const drag = { id: null, x: 0, y: 0, x0: 0, y0: 0, t0: 0 };
// mouse a piedi: tasto destro MIRA, sinistro SPARA (alla pressione; tenuto, alla cadenza dell'arma). Trascinare col sinistro gira
// ancora la visuale senza colpi: il primo colpo aspetta il rilascio o 180 ms fermi (subito se si sta mirando o in prima persona);
// senza mirare, se dopo si trascina il fuoco smette (si sta guardando in giro); mirando o in prima persona trascinando si continua
// a sparare (si insegue il bersaglio). I tasti si leggono da e.buttons (premuti insieme non danno un nuovo pointerdown)
const MS = { l: false, r: false, st: '', t0: 0, x0: 0, y0: 0, q: false };
function mouseBtns(e) {
  if (e.pointerType !== 'mouse') return;
  const foot = ST.mode === 'foot', l = !!(e.buttons & 1) && foot, r = !!(e.buttons & 2) && foot;
  if (l && !MS.l) { MS.t0 = e.timeStamp; MS.x0 = e.clientX; MS.y0 = e.clientY; MS.st = ST.fcam === 3 || r ? 'fire' : 'wait'; if (MS.st === 'fire') MS.q = true; }
  if (!l && MS.l) { if (MS.st === 'wait') MS.q = true; MS.st = ''; }   // un clic: un colpo
  if (l && MS.st === 'wait' && Math.hypot(e.clientX - MS.x0, e.clientY - MS.y0) > 5) MS.st = 'drag';   // trascina: guarda e basta
  else if (l && MS.st === 'fire' && !r && ST.fcam !== 3 && Math.hypot(e.clientX - MS.x0, e.clientY - MS.y0) > 8) MS.st = 'drag';   // senza mirare: smette e guarda
  MS.l = l; MS.r = r;
}
function mouseIdle() { MS.l = MS.r = false; MS.st = ''; MS.q = false; }
addEventListener('blur', mouseIdle);
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());   // il tasto destro mira, niente menu
renderer.domElement.addEventListener('pointerdown', (e) => { mouseBtns(e); drag.id = e.pointerId; drag.x = drag.x0 = e.clientX; drag.y = drag.y0 = e.clientY; drag.t0 = performance.now(); drag.mouse = e.pointerType === 'mouse' && e.button === 0; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('wheel', (e) => { if (ST.mode === 'foot' && Math.abs(e.deltaY) > 2) nextArm(e.deltaY > 0 ? 1 : -1); }, { passive: true });   // a piedi la rotella cambia arma (mirando: bersaglio)
renderer.domElement.addEventListener('pointermove', (e) => {
  mouseBtns(e);
  if (drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (ST.mode === 'foot' && ARM.aiming && ARM.gun() && ST.fcam < 2) { AIMD.y -= dx * 0.006; AIMD.p += dy * 0.004; ST.lookT = 3; return; }   // mirando: sposta la mira (aggancia e sgancia)
  if (ST.mode === 'foot') { ST.fyaw -= dx * 0.006; ST.fpitch = VOL.para.on ? clamp(ST.fpitch + dy * 0.0048, -1.3, 1.45) : clamp(ST.fpitch + dy * 0.004, ST.fcam === 3 ? -1.1 : -0.3, ST.fcam === 3 ? 1.1 : 1.35); ST.lookT = 3; return; }
  ST.camYaw -= dx * 0.006; ST.camPitch = clamp(ST.camPitch + dy * 0.004, -0.2, 1.2); ST.lookT = 1.2;
});
const endDrag = (e) => {
  if (e.type === 'pointercancel' && e.pointerType === 'mouse') mouseIdle(); else mouseBtns(e);
  if (drag.id !== e.pointerId) return; drag.id = null;
};
renderer.domElement.addEventListener('pointerup', endDrag); renderer.domElement.addEventListener('pointercancel', endDrag);
{
  const zone = $('#joyZone'), base = $('#joy'), knob = $('#knob'); let jid = null, cx = 0, cy = 0;
  const mv = (x, y) => { let dx = x - cx, dy = y - cy; const L = Math.hypot(dx, dy), R = base.offsetWidth * 0.42; if (L > R) { dx *= R / L; dy *= R / L; } knob.style.transform = `translate(${dx}px,${dy}px)`; touch.joyX = dx / R; touch.joyY = dy / R; };
  zone.addEventListener('touchstart', (e) => {
    e.preventDefault(); if (jid !== null) return; const t = e.changedTouches[0]; jid = t.identifier; const zr = zone.getBoundingClientRect(), w = base.offsetWidth;
    base.style.left = clamp(t.clientX - zr.left - w / 2, 4, zr.width - w - 4) + 'px'; base.style.bottom = 'auto'; base.style.top = clamp(t.clientY - zr.top - w / 2, 0, zr.height - w - 4) + 'px';
    const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; base.classList.add('on'); mv(t.clientX, t.clientY);
  }, { passive: false });
  zone.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) mv(t.clientX, t.clientY); }, { passive: false });
  const end = (e) => { for (const t of e.changedTouches) if (t.identifier === jid) { jid = null; knob.style.transform = ''; touch.joyX = touch.joyY = 0; base.style.left = base.style.top = base.style.bottom = ''; base.classList.remove('on'); } };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
  LASCIA.push(() => { if (jid !== null) end({ changedTouches: [{ identifier: jid }] }); });
}
// sterzo a inclinazione
let tiltOK = false;
function onTilt(e) {
  const ang = (screen.orientation && screen.orientation.angle) ?? window.orientation ?? 90;
  let v = (ang === 90 ? e.beta : ang === -90 || ang === 270 ? -e.beta : e.gamma) || 0;
  touch.tilt = clamp(v / 24, -1, 1);
}
async function enableTilt() {
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') throw new Error('no'); }
    addEventListener('deviceorientation', onTilt); tiltOK = true; document.body.classList.add('tilt');
  } catch (e) { OPT.steer = 'slider'; saveOpt(); if (PAUSA.open) PAUSA.disegna(); document.body.classList.remove('tilt'); flash('Inclinazione non disponibile: uso lo slider'); }
}
// controller (gt66): js/pad.js legge i tasti e tiene gli schemi, js/padgioco.js fa partire le azioni; qui si legge quello che si tiene
// premuto, sempre per nome dell'azione: readPad() è null finché il controller non sta comandando il gioco (menu aperti, nessuno collegato)
const JOY = new Joy(() => OPT), RUOTA = new Ruota({ arm: ARM, scatto: () => PAD.evento('scatto') });
const PAD = new Controller(JOY, { isTouch, ST, SV, VOL, LIFE, INT, ARM, ORDER, BOARD, get RADIO() { return RADIO; }, RUOTA, audio, car, svKey, flash: (t) => flash(t), CMD: () => CMD, PAUSA: () => PAUSA, MAP: () => MAP, MENU: () => MENU, SVI: () => SVI, ACT: () => ACT, FOTO: () => FOTO, fotoVai: () => fotoTasto(), NOW: () => NOW, veicolo: () => VEHICLES[NOW.veh],
  toggleMenu, toggleFoot, cycleCam, resetCar, hornSet, mapOpen, mapClose, mapKey, mapVia, mapDraw, mapZoom, mapMira: (v) => mapMira(v), radioApri: (on) => radioMostra(on), radioRiprova: () => { if (!RADIO.on && !OPT.radioOff) radioAutostart(); }, repClose: () => repClose(), miraVia: () => { if (TAIM.on) aimOff(); }, fari: () => fariGira(),
  mezzo: () => { MENU.tasti(); OFF.tasti(); },   // è cambiato chi comanda: i tasti scritti al banco e in officina
  inizioSel: (d) => inizioSel(inizioI + d), inizioOk: () => inizioBtn()[inizioI].click(), inizioNo: () => { if (!$('#stConf').classList.contains('hide')) inizioConf(false); } });
const readPad = () => PAD.p, padTick = (dt) => PAD.passo(dt);
function readInput(dt) {
  let thr = (K.ArrowUp || K.KeyW) ? 1 : 0, brk = (K.ArrowDown || K.KeyS) ? 1 : 0;
  let st = ((K.ArrowRight || K.KeyD) ? 1 : 0) - ((K.ArrowLeft || K.KeyA) ? 1 : 0);
  let hand = K.Space ? 1 : 0, analog = false;
  thr = Math.max(thr, touch.gas); brk = Math.max(brk, touch.brake); hand = Math.max(hand, touch.hand);
  if (OPT.steer === 'tilt' && tiltOK && isTouch && !CMD.pad) { st = touch.tilt; analog = true; }   // col controller in mano il telefono sta agganciato a lui: inclinarlo non sterza (gt66)
  else if (touch.slide) { const a = Math.abs(touch.slide), c = Math.min(1, touch.slideC || 1); st = Math.sign(touch.slide) * (c * Math.pow(a, 1.25) + (1 - c) * Math.pow(a, 3.5)); analog = true; }   // un po' più fine al centro; con la barra più corta (gt63) il centro risponde come prima, a parità di dito, e il resto si recupera verso il fondo
  const pad = ST.mode === 'car' ? readPad() : null;
  ST.look = (K.KeyV || K.KeyB || touch.back || (pad && pad.tenuto('dietro'))) ? 1 : K.KeyZ ? 2 : K.KeyX ? 3 : 0;
  if (pad) {
    if (pad.gx || pad.gy) { ST.camYaw -= pad.gx * dt * 2.8; ST.camPitch = clamp(ST.camPitch + pad.gy * dt * 1.7, -0.2, 1.2); ST.lookT = 1.2; }
    thr = Math.max(thr, pad.forza('gas')); brk = Math.max(brk, pad.forza('freno')); if (pad.lx) { st = pad.lx; analog = true; } if (pad.tenuto('mano')) hand = 1;
  }
  // gas progressivo (pulsanti digitali)
  inp.thr += clamp(thr - inp.thr, -dt * 6, dt * (thr > inp.thr ? 4 : 6));
  inp.brk = brk; inp.hand = hand; inp.analog = analog;
  // impennata sui due ruote: gas e freno insieme col dito sulle due zone o coi grilletti; da tastiera solo Maiusc col gas, perché chi tiene W mentre preme S vuole frenare, come in auto (gt63)
  inp.wh = ST.mode === 'car' && NOW.two && !NOW.fallen && ((thr > 0.4 && brk > 0.3 && !((K.KeyW || K.ArrowUp) && (K.KeyS || K.ArrowDown))) || ((K.ShiftLeft || K.ShiftRight) && thr > 0.2) || (pad && PAD.impenna(thr))) ? 1 : 0;   // (gt66) o la levetta tirata indietro col gas
  // NOS (gt58): tenuto premuto. N, Maiusc in auto (sui due ruote Maiusc impenna), il pulsante sul telefono, il controller (js/padgioco.js)
  inp.nos = ST.mode === 'car' && (K.KeyN || touch.nos || ((K.ShiftLeft || K.ShiftRight) && !NOW.two) || (pad && PAD.nos)) ? 1 : 0;
  inp.steer = clamp(st, -1, 1);
  if (ST.mode === 'car' && car.S.volo) VOL.input(dt, inp, pad);   // (gt59 velivoli)
}

// ---------------- azioni
function cycleCam() {
  if (ST.mode === 'foot') { ST.fcam = (ST.fcam + 1) % 4; HERO.visible = ST.fcam !== 3; ST.fpitch = ST.fcam === 3 ? 0 : 0.22; flash(['Camera vicina', 'Camera lontana', 'Camera dall\'alto', 'Camera in prima persona'][ST.fcam]); return; }
  ST.cam = (ST.cam + 1) % 4; ST.camYaw = 0; flash(['Camera inseguimento', 'Camera alta', VEHICLES[NOW.veh].two ? 'Camera in sella' : car.S.volo ? 'Camera in cabina' : 'Camera cofano', 'Camera cinematica'][ST.cam]);
}
// quota della strada in quel punto (dalla rete stradale): sotto un ponte o un viadotto della ferrovia, o in galleria, si torna sulla
// strada e non su quello che le sta sopra. Fra più strade una sopra l'altra la più vicina alla quota di prima
function roadY(x, z, y) {
  const L = NAV.router ? NAV.router.levels(x, z) : []; if (!L.length) return 1e9;
  return L.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a)) + 1;
}
function resetCar() {
  if (LIFE.dead || VOL.para.on || VOL.occupato) return;
  FERMO.via(); BOARD.abort();
  INT.leave();
  if (ST.mode === 'foot') { const r = world.nearestRoad(hero.x, hero.z, 400); if (r) { hero.place(r.x, r.z, hero.a, roadY(r.x, r.z, hero.y)); flash('Rimesso in strada'); } return; }
  if (isTerra(NOW.veh)) {   // (gt59 velivoli) al campo o all'eliporto più vicino, in testa pista
    const q = VOL.casa(NOW.veh, car.x, car.z); if (q) { if (NOW.dead) { flash('Questo velivolo è andato'); return; } car.place(q[0], q[1], q[2]); if (q[3] !== undefined && !world.tileAt(q[0], q[1])) car.y = q[3]; flash('Riportato al campo di volo'); return; }
    landVeh();
  }
  if (isSea(NOW.veh)) { const q = seaSpot(car.x, car.z); if (q) { car.place(q[0], q[1], q[2]); flash('Rimesso in acqua'); return; } landVeh(); }   // incagliati: di nuovo al largo
  const r = world.nearestRoad(car.x, car.z, 400);
  if (r) {
    let a = r.a; const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); if (Math.sin(a) * fx + Math.cos(a) * fz < 0) a += Math.PI;
    const off = r.oneway ? 0 : Math.min(r.hw * 0.5, 1.6); const rx = -Math.cos(a), rz = Math.sin(a);
    const y = car.y; car.place(r.x + rx * off, r.z + rz * off, a); car.y = world.surfaceAt(car.x, car.z, roadY(r.x, r.z, y));
  } else {   // al largo, o lontano da tutto: la strada più vicina della rete, e quando il terreno arriva ci si mette in corsia (gt59: prima il punto di partenza, che poteva essere in mare)
    const q = (NAV.router && NAV.router.vicina(car.x, car.z)) || sp; car.place(q.x, q.z, q.a); ST.snapT = 0.6; ST.snapN = 0;
  }
  flash('Rimesso in strada');
}
function teleport(p) {
  if (LIFE.dead) { toggleMenu(false); return; }
  BOARD.abort(); hero.rot.stop(); hero.down = hero.stun = 0; NOW.fallen = 0;   // (gt63) partendo mentre rotolava restava «a terra»: in auto non si poteva più scendere
  INT.leave(); VOL.smetti();
  landVeh();   // i luoghi sono sulla strada: la barca resta dov'è
  NOW.fallen = 0;   // la moto lasciata a terra si tira su: ci si ritroverebbe in sella coricati (gt63)
  car.place(p.x, p.z, p.a || 0); ST.mode = 'car'; HERO.visible = false; NOW.group.visible = true; document.body.classList.remove('foot');
  const fx = Math.sin(p.a || 0), fz = Math.cos(p.a || 0); camPos.set(p.x - fx * 8, car.y + 3.5, p.z - fz * 8);
  toggleMenu(false); flash(p.n);
}
const carBox = () => { const v = VEHICLES[NOW.veh], b = { x: car.x, z: car.z, y: car.y, yaw: car.yaw, L: v.L, W: car.rib ? car.rib.W : v.W, vt: NOW.veh, rib: car.rib }; if (CORSA.on) { const V = BOARD.vel(); b.vx = V.x; b.vz = V.z; } return b; };   // vx, vz (gt63): l'auto che va da sola investe
// ingombri dei veicoli per chi va a piedi: quello attuale, quelli lasciati, il traffico vicino
function vehBoxes(bx) {
  bx.length = 0; if (!NOW.gone) bx.push(carBox());
  for (const o of LEFT) if (Math.abs(o.x - hero.x) < 16 && Math.abs(o.z - hero.z) < 16) bx.push(o);
  RACKS.boxes(hero.x, hero.z, 16, bx);
  for (const c of traffic.cars) if (!c.dead && !c.fly && Math.abs(c.x - hero.x) < 16 && Math.abs(c.z - hero.z) < 16) bx.push({ x: c.x, z: c.z, y: c.y, yaw: c.yaw, L: c.L, W: c.W, vt: c.k, rib: c.rib, vx: (c.free ? c.vx : c.hx * c.v) || 0, vz: (c.free ? c.vz : c.hz * c.v) || 0 });
  return bx;
}
// un posto libero accanto all'auto dove mettere i piedi: lato guida, poi passeggero, poi dietro
function exitSpot(o = car, W = car.rib ? car.rib.W : VEHICLES[NOW.veh].W, L = VEHICLES[NOW.veh].L) {
  const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), rx = -fz, rz = fx;
  hero.y = o.y; vehBoxes(hero.boxes);
  const sd = W / 2 + 0.57, bk = L / 2 + 0.8;
  for (const [s, f] of [[-sd, 0.1], [sd, 0.1], [0, -bk], [-sd, -1.4], [sd, -1.4], [0, bk]]) {
    const x = o.x + rx * s + fx * f, z = o.z + rz * s + fz * f, [px, pz] = hero.pushOut(x, z);
    if (Math.hypot(px - x, pz - z) < 0.25 && Math.abs(world.surfaceAt(px, pz, o.y + 0.4) - o.y) < 0.9 && !muroFra(o.x + fx * f, o.z + fz * f, px, pz, o.y)) return [px, pz];
  }
  return [o.x + rx * -sd, o.z + rz * -sd];
}
// (gt72) fra due punti vicini, alla quota y, passa una parete (galleria, muro, muretto alto)? Scendendo o spingendo un'auto non si finisce di là
const muroFra = (ax, az, bx, bz, y) => {
  for (const c of world.nearColliders((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) / 2 + 0.2, [], true)) {
    if (!c.seg || y > c.y + 2.5 || y < c.y - 2.3 || c.w && (c.w.dead || y > c.y + (c.h || c.w.h || 1) - 0.12)) continue; const [px, pz, qx, qz] = c.seg, f = (x, z, u, v, m, n) => (u - x) * (n - z) - (v - z) * (m - x);
    if (f(ax, az, bx, bz, px, pz) * f(ax, az, bx, bz, qx, qz) < 0 && f(px, pz, qx, qz, ax, az) * f(px, pz, qx, qz, bx, bz) < 0) return true;
  }
  return false;
};
const capovolta = (t) => { const o = t && (t.kind === 'own' ? car : t.kind === 'left' ? t.o : t.kind === 'traffic' ? t.c : null); return !!(o && o.rib && o.rib.su < 0.7); };   // (gt72) il veicolo a portata è su un fianco o sul tetto
function toggleFoot() {
  if (LIFE.dead || BOARD.on || SVI.fermo || hero.pk.on || hero.rot.on) return;
  if (INT.st) { if (INT.shown && !MENU.open) flash('Esci dalla porta per tornare in strada'); return; }
  if (ST.mode === 'car') {
    if (VOL.occupato) return;
    if (car.fly && car.S.volo) { VOL.lancio(() => footNow(car.x, car.z, car.y)); return; }   // (gt63) F una volta: fuori, in caduta libera
    if (car.rib && !car.rib.fermo && (car.speed > 1.2 || Math.hypot(...car.rib.w) > 0.9)) { flash('Aspetta che si fermi'); return; }   // (gt72)
    if (!car.rib && CORSA.scendi()) return;   // (gt63) il veicolo si muove: si scende al volo o ci si butta
    const sea = isSea(NOW.veh), [x, z, sy] = sea ? seaExit() : [...exitSpot(), car.y];
    if (isTerra(NOW.veh)) { if (car.sink) { const e = seaExit(); footNow(e[0], e[1], e[2]); } else { const M = NOW; VOL.passa(M, null, () => { if (ST.mode === 'car' && NOW === M && !LIFE.dead) footNow(x, z, sy); }); } return; }   // (gt59 velivoli) si apre il tettuccio e si scende
    aPiedi(x, z, sy); car.u = car.v = car.r = 0;
    if (car.rib && car.rib.su < 0.7) { hero.a = Math.atan2(x - car.x, z - car.z); hero.down = hero.downT = 1.35; hero.stun = 0.9; audio.thud(1.1); return; }   // (gt72) da un'auto rovesciata si esce strisciando e ci si rialza
    if (!sea) BOARD.exit(x, z);   // apre la portiera, scende, la richiude (js/board.js); davanti o dietro al veicolo si scende come prima
  } else {
    if (VOL.para.on) { VOL.apri(); return; } if (VOL.occupato) return;   // (gt63) in caduta libera F apre il paracadute
    let t = vehicleNearHero();
    if (!t) { flash('Avvicinati a un veicolo per salire'); return; }
    if (capovolta(t)) { ARM.idle(); if (TAIM.on) aimOff(); CAPO.comincia(t.kind === 'own' ? car : t.o || t.c); return; }   // (gt72) prima la si rimette sulle ruote
    if (t.kind === 'parked') { const o = looseParked({ item: t.c }); if (o) t = { kind: 'left', o, stolen: true }; }   // in sosta: prende il suo modello (portiere)
    if (t.kind === 'rack') t = { kind: 'left', o: looseBike(t.c), stolen: true };   // bici in sosta
    if (t.kind === 'own') CORSA.ferma();   // (gt63) la mia che rotola ancora: si ferma mentre ci arrivo
    if ((t.kind === 'left' && isTerra(t.o.M.veh)) || (t.kind === 'own' && isTerra(NOW.veh))) {   // (gt59 velivoli) si apre il tettuccio e si sale
      ARM.idle(); if (TAIM.on) aimOff(); const M = t.kind === 'own' ? NOW : t.o.M; VOL.passa(M, hero, () => { if (ST.mode === 'foot' && !LIFE.dead && !M.dead && (t.kind === 'own' ? NOW === M : LEFT.includes(t.o))) carNow(t); }); return;
    }
    if (t.kind === 'boat' || (t.kind === 'left' && isSea(t.o.M.veh)) || (t.kind === 'own' && isSea(NOW.veh))) { ARM.idle(); if (TAIM.on) aimOff(); carNow(t); return; }   // in barca si salta su (niente portiere)
    ARM.idle(); if (TAIM.on) aimOff();   // l'arma va nella fondina
    BOARD.enter(t, carNow);   // va alla portiera, la apre (tira giù chi guida), sale e chiude; poi carNow
  }
}
function aPiedi(x, z, y) {   // si passa a piedi in (x, z), fuori dal veicolo: la clip viene dopo (BOARD.exit)
  sirenOff(); ST.mode = 'foot'; hero.place(x, z, car.yaw, y); hero.stamina = Math.max(hero.stamina, 0.5); G.st.exits++; helpFoot();
  ST.fyaw = car.yaw + ST.camYaw; ST.fpitch = 0.22; ST.lookT = 0; ST.camYaw = 0;
  HERO.visible = ST.fcam !== 3; document.body.classList.add('foot'); NEAR = null; nearCarT = 0.6;
}
function footNow(x, z, y) {   // (gt59 velivoli) fuori dal velivolo, a piedi nel punto dato
  sirenOff(); ST.mode = 'foot'; hero.place(x, z, car.yaw, y); hero.stamina = Math.max(hero.stamina, 0.5); G.st.exits++; ST.fyaw = car.yaw + ST.camYaw; ST.fpitch = 0.22; ST.lookT = 0; ST.camYaw = 0; hero.ride = null; HM.helmet(false);
  HERO.visible = ST.fcam !== 3; document.body.classList.add('foot'); if (!car.fly) car.u = car.v = car.r = 0;
}
function carNow(t) {
  if (t.kind === 'own') CORSA.via(); hero.rot.stop(); VOL.para.via(); boardVehicle(t); hero.swim = false; hero.ground = true;   // (gt59) salito dall'acqua: restava la posa del nuoto, un metro sotto il sedile
  ST.mode = 'car'; ST.fari = 'auto'; ST.mira = false; HERO.visible = false; document.body.classList.remove('foot'); ST.lookT = 0; ST.camYaw = 0; ST.camPitch = 0.18;
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); if (!t.anim) camPos.set(car.x - fx * 5.3, car.y + 1.85, car.z - fz * 5.3);
  { const v = VEHICLES[NOW.veh]; luogo.show(v.n, v.d, 3.5); }
  if (VEHICLES[NOW.veh].boat) help.tip('barca', isTouch ? 'In barca: AVANTI e INDIETRO a destra, lo sterzo gira il timone (di più se vai). Le barche planano oltre una certa velocità. Vanno anche dove l\'acqua è bassissima e strisciano un po\' sulla spiaggia: per tornare in mare tocca INDIETRO o gira la prua. Contro i moli si sbatte; vicino a un molo o a riva tocca SCENDI.' : 'In barca: W avanti, S indietro, A e D il timone (gira di più se vai). Le barche planano oltre una certa velocità. Vanno anche dove l\'acqua è bassissima e strisciano un po\' sulla spiaggia: per tornare in mare S o gira la prua. Contro i moli si sbatte; vicino a un molo o a riva F ti fa scendere.', 10);
  if (isAir(NOW.veh)) VOL.benvenuto(NOW.veh);   // (gt59 velivoli)
}
let flashT = 0; function flash(t) { if (PAUSA.open) PAUSA.nota(t); const f = $('#flash'); f.textContent = t; f.classList.add('show'); flashT = 2.0; }
// menu di pausa (js/pausa.js): Esc, il pulsante del menu o Start. force: true apre, false chiude
function toggleMenu(force) {
  const show = force !== undefined ? force : !PAUSA.open; if (show && !ST.started) return; if (show === PAUSA.open) { ST.paused = show; return; }
  document.body.classList.toggle('pausa', show); ST.paused = show; if (show) { writeSave(); hornSet(false); PAUSA.apri(); } else PAUSA.spento();
}
if (OPT.steer !== 'tilt') OPT.steer = 'slider';
$('#gears').classList.toggle('hide', car.auto);
$('#mini').classList.toggle('hide', !OPT.mini);
function trafficoVia() { traffic.clear(); for (const p of [...CABS.set.values(), ...CABS.out.map((e) => e.p), ...OCC.riders.values()]) if (!p.gone) crowd.remove(p); CABS.clear(); OCC.riders.clear(); }
// ogni opzione: cosa succede quando cambia (il valore è già salvato)
const OPTF = {
  mappa3d: () => { }, mini3d: () => { },   // (gt73) 'inclinata' | 'alto'; 'inclinata' | 'piatta': le leggono js/mappe3d.js
  time: () => {}, traffic: (v) => { if (v === 'off') trafficoVia(); }, steer: (v) => { if (v === 'tilt') enableTilt(); else document.body.classList.remove('tilt'); },
  scosse: () => {}, gear: (v) => { car.auto = v === 'auto'; $('#gears').classList.toggle('hide', car.auto); }, assist: (v) => { car.assist = v === 'on'; }, hero: () => heroBody(),
  volo: () => {}, volY: () => {}, drive: (v) => { car.drive = DRIVE[v] || DRIVE.gt63; car.der = car.bo = car.ws = car.skF = car.skR = 0; car.boOn = false; }, vol: (v) => audio.setVolume(v), mini: (v) => { $('#mini').classList.toggle('hide', !v); },
  padS: () => PAUSA.open && PAUSA.tasti(), padG: () => PAUSA.open && PAUSA.tasti(), padVP: () => {}, padVA: () => {}, padVM: () => {}, padY: () => {}, padZ: () => {}, padV: () => {},   // controller (js/padgioco.js)
  q: () => { flash('Ricarico…'); writeSave(); setTimeout(() => location.reload(), 400); },
};
const optGet = (k, d) => () => OPT[k] ?? d, optSet = (k) => (v) => { OPT[k] = v; saveOpt(); OPTF[k](v); };
const opzioni = () => [
  { g: 'Gioco', t: 'Giorno e notte', d: 'Il giorno dura 24 minuti; oppure resta sempre giorno o sempre notte.', opt: { l: [['auto', 'Si alternano'], ['day', 'Sempre giorno'], ['night', 'Sempre notte']], get: optGet('time', 'auto'), set: optSet('time') } },
  { g: 'Gioco', t: 'Traffico', opt: { l: [['on', 'Sì'], ['off', 'No']], get: () => (OPT.traffic === 'off' ? 'off' : 'on'), set: optSet('traffic') }, d: 'Auto, moto e autobus nelle strade.' },
  { g: 'Gioco', t: 'Minimappa', opt: { l: [['inclinata', 'Inclinata'], ['piatta', 'Piatta'], ['no', 'No']], get: () => (!OPT.mini ? 'no' : OPT.mini3d === 'piatta' ? 'piatta' : 'inclinata'), set: (v) => { if (v !== 'no') optSet('mini3d')(v); optSet('mini')(v !== 'no'); } } },   // (gt73)
  { g: 'Gioco', t: 'Personaggio', opt: { l: [['new', 'Nuovo'], ['old', 'Classico']], get: () => (OPT.hero === 'old' ? 'old' : 'new'), set: optSet('hero') }, d: 'Classico è quello di prima, a blocchi.' },
  isTouch && { g: 'Guida', t: 'Sterzo', opt: { l: [['slider', 'Col pollice'], ['tilt', 'Inclinando']], get: optGet('steer'), set: optSet('steer') }, d: 'Col pollice: appoggi il dito a sinistra e scorri. Inclinando: giri il telefono come un volante. In volo c\'è sempre la levetta.' },
  { g: 'Guida', t: 'Cambio', opt: { l: [['auto', 'Automatico'], ['manual', 'Manuale']], get: optGet('gear'), set: optSet('gear') }, d: 'Col cambio manuale le marce le metti tu.' },
  { g: 'Guida', t: 'Aiuti', opt: { l: [['on', 'Attivi'], ['off', 'Spenti']], get: optGet('assist'), set: optSet('assist') }, d: 'Tengono l\'auto in strada quando perde aderenza.' },
  { g: 'Guida', t: 'Risposta', opt: { l: [['gt63', 'Nuova'], ['gt51', 'Precedente'], ['gt50', 'Classica']], get: () => (DRIVE[OPT.drive] ? OPT.drive : 'gt63'), set: optSet('drive') }, d: 'Nuova: si sterza anche frenando, il gas non allarga la curva, gas e freno insieme da fermi fanno sgommare; moto e scooter girano come le auto. Precedente e Classica: la guida di prima, più nervosa.' },
  { g: 'Guida', t: 'Scosse negli urti', opt: { l: [['piene', 'Piene'], ['poche', 'Poche'], ['no', 'Spente']], get: () => OPT.scosse || (SCOSSE() < 1 ? 'poche' : 'piene'), set: optSet('scosse') }, d: 'Quanto si muove la camera quando sbatti o quando scoppia qualcosa.' },
  { g: 'Guida', t: 'Fari', opt: { l: [['auto', 'Automatici'], ['on', 'Accesi'], ['off', 'Spenti']], get: () => ST.fari || 'auto', set: (v) => { ST.fari = v; } }, d: 'Automatici: si accendono dal tramonto all\'alba. Valgono finché non cambi veicolo.' },
  { g: 'Volo', t: 'Modo', opt: { l: [['facile', 'Normale'], ['libero', 'Libero']], get: () => (OPT.volo === 'libero' ? 'libero' : 'facile'), set: optSet('volo') }, d: 'Normale: lasciando la levetta l\'aereo si raddrizza. Libero: tiene l\'assetto che gli dai, con giri della morte, tonneau e stalli. Colline, palazzi e atterraggi sono affar tuo.' },
  { g: 'Volo', t: 'Levetta su e giù', opt: { l: [['dir', 'Tira e sale'], ['inv', 'Spingi e sale']], get: () => (OPT.volY === 'inv' ? 'inv' : 'dir'), set: optSet('volY') }, d: 'Come si alza il muso degli aerei: tirando la levetta verso di te, come sugli aerei veri, o spingendola in su. Vale anche per W e S.' },
  ...PAD.opzioni(optGet, optSet),
  { g: 'Grafica', t: 'Qualità', opt: { l: [['low', 'Bassa'], ['mid', 'Media'], ['high', 'Alta']], get: () => QSCELTA, set: (v) => { QSCELTA = v; } }, d: 'Bassa va più liscia sui telefoni vecchi, Alta ha ombre e luci migliori.', az: () => (QSCELTA === OPT.q ? [] : [{ t: 'Applica e ricarica', act: () => optSet('q')(QSCELTA) }]) },
  { g: 'Audio', t: 'Volume', bar: { a: 0, b: 1, p: 0.05, get: () => +OPT.vol, set: optSet('vol'), f: (v) => Math.round(v * 100) + '%' }, d: 'Motori, colpi, città.' },
  { g: 'Audio', t: 'Radio', bar: { a: 0, b: 1, p: 0.05, get: () => OPT.radioV ?? 0.7, set: (v) => { radioVol(v); $('#rVol').value = v; }, f: (v) => Math.round(v * 100) + '%' }, d: 'Il volume della radio in auto.' },
].filter(Boolean);
let QSCELTA = OPT.q;

// ---------------- mappa grande: sfondo ricavato dai riquadri del gioco (tools/mappa.py), strade, nomi delle vie e delle zone,
// punti d'interesse, percorso del navigatore. Si apre toccando la minimappa o con M; si chiude con Esc, M o ✕. Si trascina,
// si ingrandisce con due dita, la rotella o + e −. Toccando un punto: «Portami qui» ti ci guida; in modalità sviluppatore «Vai qui» ti ci porta subito.
const MAP = { s: 1, x: 0, z: 0, pin: null, sel: null, hits: [], ptrs: new Map(), moved: 0, open: false };
function mapOpen() {
  const [px, pz] = navPos();
  MAP.x = px; MAP.z = pz; MAP.s = 0.5; MAP.pin = null; MAP.open = true; mapSel(null);
  if (NAV.dest) mapFit(px, pz, NAV.dest.x, NAV.dest.z);
  mapTela(); $('#map').classList.remove('hide'); $('#mapList').classList.add('hide'); ST.paused = true; mapBar(); mapDraw();
}
const mapTela = () => { if (MAP.open && M3.pronta) M3.apri(true); $('#map').classList.toggle('tela', M3.pronta); document.body.classList.toggle('mappa', MAP.open && M3.pronta); };   // (gt73) mappa 3D sulla tela del gioco: lo schermo di gioco si nasconde
function mapClose() { MAP.open = false; M3.chiudi(); mapTela(); mapSel(null); $('#map').classList.add('hide'); $('#mapMira').classList.add('hide'); ST.paused = false; if (MAP.dalMenu) { MAP.dalMenu = false; PAUSA.tieni = true; toggleMenu(true); } }   // aperta dal menu: si torna lì, sulla stessa sezione
// inquadra due punti e, se c'è, tutto il percorso, lasciando libere la barra in alto e quella in basso
function mapFit(ax, az, bx, bz) {
  const cv = $('#mapC'), W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight;
  let x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
  if (NAV.R) { const P = NAV.R.P; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } }
  const top = 64, bot = 84, side = 70;
  if (M3.pronta) { M3.inquadra(MAP, W, H, NAV.R ? [ax, az, bx, bz, ...NAV.R.P] : [ax, az, bx, bz], [top + 12, side, bot + 12, side]); return; }
  MAP.s = clamp(Math.min((W - 2 * side) / (x1 - x0 + 1), (H - top - bot) / (z1 - z0 + 1)), 0.06, 1.6);
  MAP.x = (x0 + x1) / 2; MAP.z = (z0 + z1) / 2 + (bot - top) / 2 / MAP.s;
}
const legendaSi = (k) => k === 'auto' || k === 'dest' || SFIDE.passa({ k });   // (gt71) nella legenda e sulla mappa quello che il filtro lascia
function mapFiltro() { SFIDE.filtro = FILTRI[(FILTRI.findIndex((q) => q[0] === SFIDE.filtro) + 1) % FILTRI.length][0]; POIM.t = -1e9; mapSel(null); mapBar(); mapDraw(); }
function mapBar() {
  { const t = CMD.pad ? (JOY.scritta('filtro', 'mappa') || {}).testo : isTouch ? '' : 'F'; $('#mapFil').textContent = FILTRI.find((q) => q[0] === SFIDE.filtro)[1] + (t ? ` [${t}]` : ''); }
  for (const e of $('#mapLeg').children) e.hidden = !legendaSi(e.dataset.k);
  $('#mapFil').classList.toggle('on', !!SFIDE.filtro);
  const p = !!MAP.pin; $('#mapNav').disabled = !p; $('#mapGo').disabled = !p; $('#mapDest').classList.toggle('on', !$('#mapList').classList.contains('hide')); $('#mapUn').classList.toggle('hide', !NAV.dest);
  $('#mapHint').textContent = MAP.sel ? MAP.sel.n : p ? 'Punto scelto' : NAV.dest ? 'Verso ' + NAV.dest.n : 'Tocca un punto della mappa';
}
// ingrandisce tenendo fermo il punto sotto (mx, my) sullo schermo
function mapZoom(f, mx, my) {
  const cv = $('#mapC'), W = cv.clientWidth, H = cv.clientHeight; if (mx === undefined) { mx = W / 2; my = H / 2; }
  if (M3.pronta) { M3.zoom(MAP, W, H, clamp(MAP.s * f, 0.05, 6) / MAP.s, mx, my); mapDraw(); return; }
  const wx = MAP.x + (mx - W / 2) / MAP.s, wz = MAP.z + (my - H / 2) / MAP.s;
  MAP.s = clamp(MAP.s * f, 0.05, 4); MAP.x = wx - (mx - W / 2) / MAP.s; MAP.z = wz - (my - H / 2) / MAP.s; mapDraw();
}
// punti d'interesse: i negozi in cui si entra (data/negozi.json; bar e ristoranti per primi, così le altre icone ci stanno sopra),
// officine e gommisti, armerie, pronto soccorso, farmacie, distributori. t: il tipo (Pizzeria, Barbiere, Concessionario di moto…);
// food: il tipo di locale, che dà il listino (js/menus.js, lo stesso del menu al bancone); d: la porta (schede della mappa)
const SHOPP = DOORS.filter((d) => d.c !== 'armi' && d.c !== 'casa').sort((a, b) => (b.c === 'bar' || b.c === 'cibo') - (a.c === 'bar' || a.c === 'cibo')).map((d) => {
  const k = d.c === 'auto' ? (d.k === 'motorcycle' ? 'concm' : 'conc') : d.c;
  const t = d.c === 'bar' || d.c === 'cibo' ? KINDN[d.k] || (d.c === 'bar' ? 'Bar' : 'Ristorante') : d.c === 'moda' ? modaType(d) : d.c === 'cura' ? SALONN[salonKind(d)] : d.k === 'motorcycle' ? 'Concessionario di moto' : 'Concessionario di auto';
  return { k, x: d.x, z: d.z, n: d.n || t, t, d, food: d.k };
});
// per tipo, una sola tabella per mappe, legenda e navigatore: n il nome nella legenda, near la voce del navigatore. Mappa grande:
// da che ingrandimento si vede (s), da quale ha il nome sotto (lab; con le icone piccole che crescono con lo zoom: sm).
// Minimappa: entro che distanza (far; 0: quanto la minimappa) e se fuori resta al bordo (edge)
const POIV = {
  officina: { n: 'Officina', near: 'Officina più vicina', s: 0, lab: 1.2, far: 650, edge: 1 },
  armeria: { n: 'Armeria', near: 'Armeria più vicina', s: 0, lab: 1.2, far: 650, edge: 1 },
  bar: { n: 'Bar', near: 'Bar più vicino', s: 0.6, lab: 2, far: 120, sm: 1 },
  cibo: { n: 'Ristorante', near: 'Ristorante più vicino', s: 0.6, lab: 2, far: 120, sm: 1 },
  moda: { n: 'Vestiti', near: 'Negozio di vestiti più vicino', s: 0.6, lab: 2, far: 120, sm: 1 },
  cura: { n: 'Parrucchiere', near: 'Parrucchiere più vicino', s: 0.6, lab: 2, far: 120, sm: 1 },
  conc: { n: 'Concessionario', near: 'Concessionario più vicino', s: 0.25, lab: 1.5, far: 400 },
  concm: { n: 'Concessionario di moto', near: 'Concessionario di moto più vicino', s: 0.25, lab: 1.5, far: 400 },
  ps: { n: 'Pronto soccorso', near: 'Pronto soccorso', s: 0, lab: 1.2, far: 1e9, edge: 1 },
  farmacia: { n: 'Farmacia', near: 'Farmacia più vicina', s: 0.12, lab: 99, far: 0 },
  benzina: { n: 'Distributore', near: 'Distributore più vicino', s: 0.12, lab: 99, far: 0 },
  gara: { n: 'Gara', near: 'Gara più vicina', s: 0, lab: 1.2, far: 500, edge: 1 },
  ricettatore: { n: 'Ricettatore', near: 'Il Ricettatore', s: 0, lab: 1.0, far: 650, edge: 1 },
  porto: { n: 'Barche', near: 'Barche più vicine', s: 0, lab: 1.2, far: 650, edge: 1 },
  idro: { n: 'Idrovolante', near: 'L\'idrovolante', s: 0, lab: 1.0, far: 1e9, edge: 1 },
  pista: { n: 'Campo di volo', near: 'Campo di volo più vicino', s: 0, lab: 1.0, far: 1e9, edge: 1 },   // (gt59 campo)
  eliporto: { n: 'Eliporto', near: 'Eliporto più vicino', s: 0, lab: 1.2, far: 900, edge: 1 },
  casa: { n: 'Casa tua', near: 'Casa tua più vicina', s: 0, lab: 1.2, far: 1e9, edge: 1 },
  vendesi: { n: 'Casa in vendita', near: 'Casa in vendita più vicina', s: 0.2, lab: 1.5, far: 300 },
  velox: { n: 'Autovelox', near: 'Autovelox trovato più vicino', s: 0.12, lab: 1.2, far: 300 },   // (gt71) le sfide: js/sfide.js
  anelli: { n: 'Anelli in volo', near: 'Anelli in volo più vicini', s: 0, lab: 1.0, far: 900, edge: 1 },
  lanci: { n: 'Lancio di precisione', near: 'Lancio di precisione più vicino', s: 0, lab: 1.0, far: 900, edge: 1 },
};
// (gt67) la minimappa si ridisegna venti volte al secondo: l'elenco dei punti (qualche centinaio di oggetti) si rifà ogni mezzo secondo
const POIM = { t: -1e9, L: null }, poiMini = () => { const t = performance.now(); if (t - POIM.t > 500) { POIM.t = t; POIM.L = poiAll().filter((q) => SFIDE.passa(q)); } return POIM.L; };
function poiAll() {
  const L = SHOPP.slice();
  for (const q of GARS) L.push({ k: 'officina', x: q[0], z: q[1], n: q[3], t: q[2] ? 'Gommista' : 'Officina' });
  for (const q of GUNS) L.push({ k: 'armeria', x: q.x, z: q.z, n: q.n, t: 'Armeria' });
  for (const h of HOSP) L.push({ k: 'ps', x: h.x, z: h.z, n: h.n, t: 'Pronto soccorso' });
  for (const [x, z] of MAPV.poi.farmacia) L.push({ k: 'farmacia', x, z, n: 'Farmacia', t: 'Farmacia' });
  for (const [x, z] of MAPV.poi.benzina) L.push({ k: 'benzina', x, z, n: 'Distributore', t: 'Distributore' });
  for (const q of ACT.poi()) L.push(q);   // gare e Ricettatore
  for (const q of SFIDE.poi()) L.push(q);   // (gt71)
  for (const q of (SEAD && SEAD.ports) || []) L.push({ k: 'porto', x: q.x, z: q.z, n: q.zone ? 'Barche · ' + q.zone : 'Barche', t: 'Barche', cnt: q.n });   // dove sono ormeggiate le barche
  if (SEAD && SEAD.plane) L.push({ k: 'idro', x: SEAD.plane.x, z: SEAD.plane.z, n: 'Idrovolante', t: 'Idrovolante' });
  for (const q of CAMPI.poi()) L.push(q);   // (gt59 campo)
  for (const d of HOMES) L.push(d.own ? { k: 'casa', x: d.x, z: d.z, n: d.free ? 'Il tuo rifugio' : 'Casa tua', t: SIZEN[d.sz], d } : { k: 'vendesi', x: d.x, z: d.z, n: SIZEN[d.sz] + ' in vendita', t: d.p.toLocaleString('it-IT', { useGrouping: 'always' }) + ' €', d });
  return L;
}
// la tua auto quando non ci sei sopra: quella da cui sei sceso, o la Maestrale lasciata in giro
function myCar() {
  if (ST.mode === 'foot' && !NOW.dead) return { x: car.x, z: car.z, n: VEHICLES[NOW.veh].n };
  const o = LEFT.find((q) => !q.wreck && VEHICLES[q.M.veh].hero); return o ? { x: o.x, z: o.z, n: 'Maestrale GT' } : null;
}
function tuFreccia(c, x, y, a) { c.save(); c.translate(x, y); c.rotate(-a + Math.PI); c.fillStyle = '#e5412d'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -12); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.fill(); c.stroke(); c.restore(); }
function mapTilt() { optSet('mappa3d')(OPT.mappa3d === 'alto' ? 'inclinata' : 'alto'); mapDraw(); }   // (gt73) dall'alto o inclinata
function mapDraw() {
  const D3 = M3.pronta; if (D3 && !M3.tocca()) return;
  const cv = $('#mapC'), dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (D3) { c.clearRect(0, 0, W, H); const v = M3.vai(MAP, W, H), R = NAV.R; M3.M.percorso(R ? R.P : null, 0, NAV.dest); M3.grande(); M3.M.scritte(c, v); }
  else { c.fillStyle = '#1a3a58'; c.fillRect(0, 0, W, H); MAPV.draw(c, { cx: MAP.x, cz: MAP.z, s: MAP.s, w: W, h: H, names: true, route: NAV.R, from: NAV.pos, me: navPos() }); }
  const s = MAP.s, scr = (x, z) => D3 ? M3.v.aSchermo(x, z, []) : [W / 2 + (x - MAP.x) * s, H / 2 + (z - MAP.z) * s], out = (x, y, m = 30) => x < -m || y < -m || x > W + m || y > H + m;
  const label = (t, x, y, font, col = '#fff') => { c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(8,12,16,.85)'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
  // nomi delle zone: le città da lontano, i quartieri a metà, le frazioni da vicino; da vicinissimo le piazze. Prima i nomi più
  // importanti: uno che coprirebbe un altro si salta e torna ingrandendo; si scrivono sopra le icone, che prima li coprivano (gt63). zn.e: posto della scritta se il centro è fuori dal mondo
  const presi = [], scritta = (t, x, z, font, col, h) => {
    const [x0, y] = scr(x, z); if (out(x0, y, 80)) return; c.font = font; const w = c.measureText(t).width / 2 + 5;
    if (presi.some((r) => Math.abs(r[0] - x0) < r[2] + w && Math.abs(r[1] - y) < r[3] + h)) return; presi.push([x0, y, w, h, t, font, col]);
  };
  for (const zn of ZONES) {   // già in ordine di rango
    const r = zn.r | 0, show = r === 0 ? s < 0.7 : r === 1 ? s >= 0.1 && s < 1.6 : s >= 0.35 && s < 2.6; if (!show || zn.e === 0) continue;
    const [x, z] = zn.e || [zn.x, zn.z];
    scritta(r === 0 ? zn.n.toUpperCase() : zn.n, x, z, r === 0 ? '700 22px "GT Titoli",sans-serif' : r === 1 ? '600 16px "GT Titoli",sans-serif' : '500 14px "GT Titoli",sans-serif', r === 0 ? '#fff' : '#e6eef5', r === 0 ? 12 : 9);
  }
  if (s >= 1.1) for (const p of meta.places) if (!ZONES.some((q) => q.n === p.n)) scritta(p.n, p.x, p.z, '500 13px "GT Titoli",sans-serif', '#ffe9b0', 8);
  // punti d'interesse, col nome da vicino; ognuno si può toccare per la sua scheda (MAP.hits)
  const ik = s > 0.5 ? 1 : 0.8, hits = MAP.hits = [];
  const put = (q, x, y, sc) => { poiIcon(c, q.k, x, y, sc); hits.push([x, y, q]); };
  if (s >= 0.12 && SFIDE.filtro !== 'sfide') for (const o of PICK.spots.values()) {   // raccolte (dove il mondo è caricato, come sulla minimappa)
    if (!PICK.live(o)) continue; const [x, y] = scr(o.x, o.z); if (out(x, y)) continue;
    const k = pickIcon(o.kind); put({ k, x: o.x, z: o.z, w: k === 'arma' ? o.kind : '', n: k === 'arma' ? ARMS[o.kind].n : k === 'cuore' ? 'Cuore' : 'Giubbotto antiproiettile' }, x, y, ik * 0.8);
  }
  const labs = [];
  for (const q of poiAll()) {
    const v = POIV[q.k]; if (s < v.s || !SFIDE.passa(q)) continue;
    const [x, y] = scr(q.x, q.z); if (out(x, y)) continue; const sc = v.sm ? clamp(0.5 + (s - v.s) * 0.45, 0.5, 0.95) : ik; put(q, x, y, sc);
    if (s > v.lab) labs.push([v.sm ? 1 : 0, q.n, x, y + 11 + 10 * sc]);
  }
  // i nomi dopo le icone, prima quelli dei servizi; un nome che coprirebbe uno già scritto si salta (nei centri i locali sono fitti)
  for (const q of presi) label(q[4], q[0], q[1], q[5], q[6]);
  labs.sort((a, b) => a[0] - b[0]); const took = []; c.font = '600 13px "GT Cifre",sans-serif';
  for (const [, t, x, y] of labs) {
    const w = c.measureText(t).width / 2 + 4; if (took.some((r) => Math.abs(r[0] - x) < r[2] + w && Math.abs(r[1] - y) < 14) || presi.some((r) => Math.abs(r[0] - x) < r[2] + w && Math.abs(r[1] - y) < r[3] + 7)) continue;
    took.push([x, y, w]); label(t, x, y, '600 13px "GT Cifre",sans-serif', '#ffe08a');
  }
  const mc = myCar(); if (mc) { const [x, y] = scr(mc.x, mc.z); put({ k: 'auto', ...mc }, x, y, ik); }
  for (const o of LEFT) if (o.call > performance.now() && !VEHICLES[o.M.veh].hero) { const [x, y] = scr(o.x, o.z); put({ k: 'auto', x: o.x, z: o.z, n: VEHICLES[o.M.veh].n, call: true }, x, y, ik * 0.85); }
  if (NAV.dest) { const [x, y] = scr(NAV.dest.x, NAV.dest.z); put({ k: 'dest', x: NAV.dest.x, z: NAV.dest.z, n: NAV.dest.n }, x, y, 1.1); }
  if (MAP.sel) { const [x, y] = scr(MAP.sel.x, MAP.sel.z); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 15, 0, 7); c.stroke(); }
  // tu
  const [px, pz] = navPos(), pa = ST.mode === 'car' ? car.yaw : hero.a;
  let [sx, sy] = scr(px, pz); tuFreccia(c, sx, sy, pa);
  if (MAP.pin && !MAP.sel) { [sx, sy] = scr(MAP.pin[0], MAP.pin[1]); c.fillStyle = '#46d778'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(sx, sy - 18, 10, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(sx - 6, sy - 12); c.lineTo(sx, sy); c.lineTo(sx + 6, sy - 12); c.fill(); }
  // scala
  const m = [20, 50, 100, 200, 500, 1000, 2000, 5000].find((q) => q * s > 70) || 5000, bw = m * s;
  const sx0 = Math.round($('#mapBar').offsetLeft), sy0 = $('#mapBar').offsetTop + 24;   // in basso a sinistra, alla stessa altezza dei pulsanti
  c.fillStyle = 'rgba(8,18,38,.78)'; c.fillRect(sx0, sy0 - 4, bw + 16, 28); c.fillStyle = '#f3f1ea'; c.fillRect(sx0 + 8, sy0 + 15, bw, 3); c.fillRect(sx0 + 8, sy0 + 9, 2, 9); c.fillRect(sx0 + 6 + bw, sy0 + 9, 2, 9);
  c.font = '600 13px "GT Cifre",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', sx0 + 8 + bw / 2, sy0 + 11);
}
// elenco delle destinazioni: la tua auto, il servizio più vicino di ogni tipo, poi i luoghi
function mapListFill() {
  const el = $('#mapList'); el.textContent = ''; const [px, pz] = navPos();
  const dist = (q) => Math.hypot(q.x - px, q.z - pz);
  const head = (t) => { const h = document.createElement('h5'); h.textContent = t; el.appendChild(h); };
  const add = (k, t, q) => {
    const b = document.createElement('button'), cv = document.createElement('canvas'); cv.width = cv.height = 56; const cx = cv.getContext('2d'); cx.scale(2, 2); poiIcon(cx, k, 14, 14, 0.95);
    // sotto: la distanza, poi il tipo e il nome se non sono già scritti (Pizzeria · Da Gino; niente «Bar» sotto «Bar più vicino»)
    const has = (a, b) => a.toLowerCase().includes(b.toLowerCase()), more = [];
    if (q.t && !has(t, q.t) && !(q.n && has(q.n, q.t))) more.push(q.t); if (q.n && !has(t, q.n)) more.push(q.n);
    const sp = document.createElement('span'); sp.textContent = t; const sm = document.createElement('small'); sm.textContent = [fmtDist(dist(q)), ...more].join(' · ');
    sp.appendChild(sm); b.append(cv, sp); b.addEventListener('click', () => { $('#mapList').classList.add('hide'); navTo(q.x, q.z, q.n || t); }); el.appendChild(b);
  };
  head('Navigatore: dove vuoi andare?');
  const mc = myCar(); if (mc) add('auto', 'La tua auto', mc);
  const L = poiAll(), near = (k) => L.filter((q) => q.k === k).sort((a, b) => dist(a) - dist(b))[0];
  for (const [k, v] of Object.entries(POIV)) { const q = near(k); if (q) add(k, v.near, q); }
  head('Luoghi');
  for (const p of meta.places.slice().sort((a, b) => dist(a) - dist(b))) add('luogo', p.n, { x: p.x, z: p.z, n: p.n });
}
function navTo(x, z, n) {
  if (!navSet(x, z, n)) return; const [px, pz] = navPos(); mapFit(px, pz, x, z); MAP.pin = null; mapSel(null); mapBar(); mapDraw();
}
// ---------------- schede dei punti sulla mappa: cos'è, cosa offre, quanto costa (i prezzi sono quelli veri del gioco)
const pickIcon = (kind) => (kind === 'health' ? 'cuore' : kind === 'armor' ? 'giubbotto' : 'arma');
const WDESC = { bat: 'Per il corpo a corpo.', pistol: 'Precisa, un colpo alla volta.', smg: 'Raffiche veloci, meno precisa.', shotgun: 'Una rosa di pallini: fortissimo da vicino.',
  grenade: 'Si lanciano e scoppiano dopo due secondi e mezzo.', molotov: 'Si rompono appena toccano e lasciano fuoco.', rocket: 'Razzi che fanno saltare anche i veicoli.' };
const euro = (v) => v.toLocaleString('it-IT', { useGrouping: 'always' }) + ' €';
function poiInfo(q) {
  const [px, pz] = navPos(), zn = zoneAt(ZONES, q.x, q.z), BACKT = 'Torna al suo posto due minuti e mezzo dopo la raccolta.';
  const where = fmtDist(Math.hypot(q.x - px, q.z - pz)) + ' da te' + (zn ? ' · ' + zn.name + (zn.town ? ', ' + zn.town : '') : '');
  const foot = 'Si prende a piedi passandoci sopra';
  let ty = q.t || '', L = [], P = null;
  if (q.k === 'officina') L = ['Ci entri col veicolo dal portone aperto e ti fermi sul ponte sollevatore: si apre il menu.',
    'Elabora: motore, turbina, NOS, cambio, assetto, gomme, freni, peso e aspetto. Prezzi secondo il veicolo; tornando di serie ti ridanno metà.',
    'Ripara: il prezzo dipende dal danno (carrozzeria, pezzi, fari, fumo e fuoco).', 'Rivernicia: 40 €, scegli il colore.',
    `Registra a tuo nome: 60 € scooter e moto, 120 € auto, 200 € mezzi grandi. Poi te lo fai portare dal menu, sezione Garage (fino a ${GAR_MAX} veicoli).`];
  else if (q.k === 'armeria') L = ['Ci entri a piedi dalla porta a vetri: al bancone l\'armiere ti mostra la merce.',
    'Armi: ' + Object.keys(GUNP).map((k) => ARMS[k].n + ' ' + euro(GUNP[k][0])).join(', ') + '.',
    'Munizioni per le armi che hai: ' + Object.keys(GUNP).filter((k) => GUNP[k][1]).map((k) => AMMON[k].toLowerCase() + ' ' + euro(GUNP[k][1])).join(', ') + '.',
    'Giubbotto antiproiettile: fino a 120 €, secondo quanto è consumato il tuo.', 'Ti compra anche le armi che hai, a circa un terzo del prezzo da nuove.'];
  else if (q.k === 'bar' || q.k === 'cibo') {   // il listino è quello del menu al bancone
    L = ['Ci entri a piedi dalla porta a vetri: al bancone ordini da mangiare e da bere.', 'Mangiando e bevendo recuperi la salute scritta nel listino, fino al massimo; se sei già in forma non puoi ordinare.'];
    P = foodList(q.food).map(([t, p, h]) => [t, euro(p), h >= 100 ? 'piena' : '+' + h]);
  }
  else if (q.k === 'conc' || q.k === 'concm') L = dealerCard(q.d);
  else if (q.k === 'moda') ({ ty, L } = modaInfo(q.d));
  else if (q.k === 'cura') L = salonInfo(q.d);
  else if (q.k === 'ps') { ty = (HOSP.find((h) => h.n === q.n) || HOSP[0]).s; L = ['Se finisci a terra ti risvegli qui, con la salute piena ma senza giubbotto.', 'Le spese mediche sono 100 € (o quello che hai).']; }
  else if (q.k === 'farmacia') L = ['Davanti gira un cuore: passaci sopra a piedi e torni in piena salute.', 'Il cuore ricompare dopo due minuti e mezzo.'];
  else if (q.k === 'benzina') L = ['Distributore di carburante.', 'Per ora i veicoli non consumano, quindi il pieno non serve: è un punto di riferimento sulla strada.'];
  else if (q.k === 'cuore') { ty = 'Da raccogliere'; L = ['Salute al massimo.', foot + ', solo se sei ferito.', BACKT]; }
  else if (q.k === 'giubbotto') { ty = 'Da raccogliere'; L = ['Protezione piena: prende i colpi al posto tuo finché regge.', 'Non protegge dalle cadute né dal fuoco.', foot + ', se il tuo non è già intero.', BACKT]; }
  else if (q.k === 'arma') { ty = 'Arma da raccogliere'; const A = ARMS[q.w], more = q.w === 'bat' ? ', se non ne hai già una' : '; se ce l\'hai già ti dà ' + (A.throw ? 'altre ' + A.n.toLowerCase() : A.rocket ? 'altri razzi' : 'altri colpi') + ', fino al massimo';
    L = [GUNSUB[q.w] + '. ' + WDESC[q.w], foot + more + '.', BACKT]; }
  else if (q.k === 'auto') { ty = q.call ? 'Dal tuo garage' : 'Il tuo veicolo'; L = [CMD.pad ? `Avvicinati e premi ${JOY.scritta('sali', 'piedi').testo} per salire.` : isTouch ? 'Avvicinati e tocca SALI.' : 'Avvicinati e premi F per salire.']; }
  else if (q.k === 'gara' || q.k === 'ricettatore') L = ACT.info(q); else if (q.m) L = SFIDE.info(q);
  else if (q.k === 'porto') L = [(q.cnt ? q.cnt + ' barche ormeggiate ai moli' : 'Barche ormeggiate ai moli') + ': gozzi, gommoni, motoscafi, cabinati e moto d\'acqua. Chi ha la barca ha spesso anche l\'auto da sogno, in sosta qui attorno.', 'Vai sul molo, accanto a una barca, e ' + (CMD.pad ? 'premi ' + JOY.scritta('sali', 'piedi').testo + ' per salire' : isTouch ? 'tocca SALI' : 'premi F per salire') + '. Sulle spiagge ci sono anche i gozzi in secca: si mettono in acqua da soli.', 'Gas avanti, freno indietro, sterzo per il timone.'];
  else if (q.k === 'idro') L = ['Un idrovolante ormeggiato: decolla dall\'acqua.', 'Tutta manetta in un tratto di mare libero: oltre i 100 km/h si stacca. In volo si guida come gli aerei del campo di Luceto: la levetta inclina e alza il muso.', 'Per posarti scendi piano sull\'acqua, con le ali in piano. Se lo perdi ne torna uno qui.'];
  else if (q.k === 'pista' || q.k === 'eliporto') L = CAMPI.scheda(q);   // (gt59 campo)
  else if (q.k === 'casa' || q.k === 'vendesi') { ty = SIZEN[q.d.sz] + ' · ' + q.d.fo + ' piano'; L = homeLines(q.d, q.d.own); }
  else if (q.k === 'dest') { ty = 'Destinazione del navigatore'; L = ['Segui la striscia blu sulla strada e le frecce sopra le svolte.', '«Togli percorso» la cancella.']; }
  return { t: q.n || ty, ty, where, L, P };
}
// scheda ed elenco partono sotto la barra in alto (la legenda può andare a capo)
const belowTop = (el) => { el.style.top = innerHeight > 480 && innerWidth > 900 ? Math.round($('#mapTop').getBoundingClientRect().bottom - $('#map').getBoundingClientRect().top + 8) + 'px' : ''; };
function mapSel(q) {
  MAP.sel = q; const el = $('#mapInfo'); if (!q) { el.classList.add('hide'); return; }
  belowTop(el);
  const I = poiInfo(q), cv = $('#mapInfoI'), cx = cv.getContext('2d'); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.scale(cv.width / 28, cv.width / 28); poiIcon(cx, q.k, 14, 14, 1.05);
  $('#mapInfoT').textContent = I.t; $('#mapInfoS').textContent = (I.ty && I.ty !== I.t ? I.ty + ' · ' : '') + I.where;
  const ul = $('#mapInfoL'); ul.textContent = ''; for (const t of I.L) { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); }
  const tb = $('#mapInfoP'); tb.textContent = ''; tb.classList.toggle('hide', !I.P);   // listino: cosa, prezzo, salute
  if (I.P) { tb.createCaption().textContent = 'Listino'; for (const r of [['', 'Prezzo', 'Salute'], ...I.P]) { const tr = tb.insertRow(); for (const v of r) tr.insertCell().textContent = v; } tb.rows[0].className = 'h'; }
  el.classList.remove('hide'); $('#mapList').classList.add('hide');
  const cv2 = $('#mapC'), W = cv2.clientWidth, rr = el.getBoundingClientRect(), cr = cv2.getBoundingClientRect(), right = rr.right - cr.left + 24;
  const [sx, sy] = M3.pronta ? M3.vai(MAP, W, cv2.clientHeight).aSchermo(q.x, q.z, []) : [W / 2 + (q.x - MAP.x) * MAP.s, cv2.clientHeight / 2 + (q.z - MAP.z) * MAP.s];
  if (W - right > 160 && sx < right && sy > rr.top - cr.top - 20 && sy < rr.bottom - cr.top + 20) MAP.x -= (right + (W - right) / 2 - sx) / MAP.s;
}
{
  const cv = $('#mapC'); let pinch = null;
  const pts = () => [...MAP.ptrs.values()];
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); MAP.ptrs.set(e.pointerId, [e.clientX, e.clientY]); MAP.moved = 0; if (!$('#mapList').classList.contains('hide')) { $('#mapList').classList.add('hide'); mapBar(); }
    if (MAP.ptrs.size === 2) { const [a, b] = pts(); pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: MAP.s }; } });
  cv.addEventListener('pointermove', (e) => {
    const o = MAP.ptrs.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; MAP.ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (MAP.ptrs.size === 2 && pinch) { const [a, b] = pts(), r = cv.getBoundingClientRect(); mapZoom(clamp(pinch.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, 0.05, 4) / MAP.s, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); MAP.moved += 99; return; }
    if (M3.pronta) { const r = cv.getBoundingClientRect(); M3.trascina(MAP, r.width, r.height, o[0] - r.left, o[1] - r.top, e.clientX - r.left, e.clientY - r.top); } else { MAP.x -= dx / MAP.s; MAP.z -= dy / MAP.s; }
    MAP.moved += Math.abs(dx) + Math.abs(dy);
    mapDraw();
  });
  const up = (e) => {
    if (!MAP.ptrs.has(e.pointerId)) return; MAP.ptrs.delete(e.pointerId); if (MAP.ptrs.size < 2) pinch = null;
    if (MAP.ptrs.size === 0 && MAP.moved < 8) {
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, lim = e.pointerType === 'touch' ? 26 : 17;
      let best = null, bd = lim; for (const [hx, hy, q] of MAP.hits) { const d = Math.hypot(hx - mx, hy - my); if (d < bd) { bd = d; best = q; } }
      if (best) { MAP.pin = [best.x, best.z]; mapSel(best); }
      else { const w = M3.pronta && M3.vai(MAP, r.width, r.height).daSchermo(mx, my, []); MAP.pin = w ? [w[0], w[1]] : [MAP.x + (mx - r.width / 2) / MAP.s, MAP.z + (my - r.height / 2) / MAP.s]; mapSel(null); }
      mapBar(); mapDraw();
    }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); mapZoom(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  $('#mini').addEventListener('click', (e) => { e.stopPropagation(); mapOpen(); });
  $('#mini').addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); mapOpen(); });
  for (const [q, n] of [['#mapClose', 'chiudi'], ['#mapDest', 'segnale'], ['#mapIn', 'piu'], ['#mapOut', 'meno'], ['#mapMe', 'mira'], ['#mapInfoX', 'chiudi']]) metti($(q), n);
  $('#mapDest').title = 'Navigatore: scegli una destinazione'; $('#mapClose').addEventListener('click', mapClose);
  $('#mapIn').addEventListener('click', () => mapZoom(1.6));
  $('#mapOut').addEventListener('click', () => mapZoom(1 / 1.6));
  $('#mapMe').addEventListener('click', () => { const [px, pz] = navPos(); MAP.x = px; MAP.z = pz; mapDraw(); });
  $('#mapDest').addEventListener('click', () => { const l = $('#mapList'); const via = l.classList.toggle('hide'); if (!via) { mapSel(null); MAP.pin = null; mapListFill(); l.scrollTop = 0; } mapBar(); });
  $('#mapNav').addEventListener('click', () => { if (MAP.pin) navTo(MAP.pin[0], MAP.pin[1], MAP.sel ? MAP.sel.n : 'Punto scelto'); });
  $('#mapInfoX').addEventListener('click', () => { mapSel(null); MAP.pin = null; mapBar(); mapDraw(); });
  $('#mapUn').addEventListener('click', () => { navClear(); mapBar(); mapDraw(); });
  $('#mapFil').addEventListener('click', mapFiltro);
  $('#mapGo').addEventListener('click', () => {
    if (!MAP.pin || !OPT.dev) return; const [x, z] = MAP.pin; MAP.dalMenu = false; mapClose(); SVI.vai({ x, z, n: 'Teletrasporto…' }, ST.mode === 'foot' ? 'piedi' : 'auto');
  });
  addEventListener('resize', () => { if (MAP.open) mapDraw(); });
  // legenda: le stesse icone della mappa
  for (const [k, t] of [...Object.entries(POIV).filter(([k]) => !(k in { velox: 1, anelli: 1, lanci: 1 }) || SFIDE_PRONTE.has(k)).map(([k, v]) => [k, v.n]), ['cuore', 'Cuore'], ['giubbotto', 'Giubbotto'], ['arma', 'Arma'], ['auto', 'La tua auto'], ['dest', 'Destinazione']]) {
    const sp = document.createElement('span'), ic = document.createElement('canvas'); sp.dataset.k = k; ic.width = ic.height = 48; const cx = ic.getContext('2d'); cx.scale(2, 2); poiIcon(cx, k, 12, 12, 0.8);
    sp.append(ic, document.createTextNode(t)); $('#mapLeg').appendChild(sp);
  }
}
const mapMira = (v) => $('#mapMira').classList.toggle('hide', !v);   // mirino al centro: solo con tastiera e controller
function mapVia() { if (MAP.pin) { mapSel(null); MAP.pin = null; mapBar(); } }   // ci si sposta: il punto scelto non vale più
function mapCentro() {   // sceglie quello che sta sotto il mirino: il simbolo più vicino, o il punto
  const cv = $('#mapC'), h = MAP.hits.map((o) => [Math.hypot(o[0] - cv.clientWidth / 2, o[1] - cv.clientHeight / 2), o[2]]).sort((m, n) => m[0] - n[0])[0];
  if (h && h[0] < 22) { MAP.pin = [h[1].x, h[1].z]; mapSel(h[1]); } else MAP.pin = [MAP.x, MAP.z]; mapBar(); mapDraw();
}
function mapKey(e) {
  const c = e.code; e.preventDefault(); if (/^Arrow|^Key[WASD]$|^Enter$/.test(c)) { if (c !== 'Enter' && !$('#mapMira').classList.contains('hide')) mapVia(); mapMira(true); }
  if (c === 'Escape' || c === 'KeyM') { if (!$('#mapList').classList.contains('hide')) { $('#mapList').classList.add('hide'); mapBar(); } else if (MAP.sel && c === 'Escape') { mapSel(null); MAP.pin = null; mapBar(); mapDraw(); } else mapClose(); return; }
  if (c === 'Equal' || c === 'NumpadAdd' || c === 'BracketRight') mapZoom(1.4);
  else if (c === 'Minus' || c === 'NumpadSubtract' || c === 'Slash') mapZoom(1 / 1.4);
  else if (c === 'ArrowLeft' || c === 'KeyA') { MAP.x -= 90 / MAP.s; mapDraw(); }
  else if (c === 'ArrowRight' || c === 'KeyD') { MAP.x += 90 / MAP.s; mapDraw(); }
  else if (c === 'ArrowUp' || c === 'KeyW') { MAP.z -= 90 / MAP.s; mapDraw(); }
  else if (c === 'ArrowDown' || c === 'KeyS') { MAP.z += 90 / MAP.s; mapDraw(); }
  else if (c === 'Enter' && !MAP.pin) mapCentro();
  else if ((c === 'Enter' || c === 'KeyN') && MAP.pin) navTo(MAP.pin[0], MAP.pin[1], MAP.sel ? MAP.sel.n : 'Punto scelto');
  else if (c === 'Backspace' || c === 'Delete') { navClear(); mapBar(); mapDraw(); }
  else if (c === 'KeyF') mapFiltro();
  else if (c === 'KeyV') mapTilt();
  else if (c === 'KeyC') { const [px, pz] = navPos(); MAP.x = px; MAP.z = pz; mapDraw(); }
}
// ---------------- navigatore (js/nav.js): percorso sulla rete stradale verso la destinazione, indicazioni in alto
const NAV = { router: null, R: null, dest: null, pos: 0, off: 0, reT: 0, t: 0, mode: '', m: null };
const navCtx = $('#navA').getContext('2d');
const NFX = new NavFX(scene, world);   // striscia blu sulla strada e frecce sospese sopra le svolte (js/navfx.js)
function navPos() { const [x, z, a] = herePos(); return [x, z, Math.sin(a), Math.cos(a)]; }
const navMode = () => (ST.mode === 'car' ? 'car' : 'foot');
function navRoute() {
  NAV.reT = 2.5; if (!NAV.router || !NAV.dest) return false;
  const [x, z, ax, az] = navPos(), m = navMode();
  NAV.R = NAV.router.route(x, z, NAV.dest.x, NAV.dest.z, m, ax, az, NAV.dest.gara && m === 'car'); NAV.pos = 0; NAV.off = 0; NAV.mode = m; NAV.m = null;
  return !!NAV.R;
}
function navSet(x, z, n, gara) {   // gara (gt71): si corre anche contromano (js/nav.js)
  NAV.dest = { x, z, n: n || 'Punto scelto', gara }; G.nav = [Math.round(x), Math.round(z), NAV.dest.n];
  if (!NAV.router) return true;   // il percorso arriva con la rete stradale
  if (!navRoute()) { flash('Nessuna strada per arrivarci'); navClear(); return false; }
  help.tip('nav', 'Segui la striscia blu sulla strada e le frecce sospese sopra le svolte: in alto la prossima svolta e quanto manca. Se sbagli strada il percorso si ricalcola; lo togli dalla mappa.', 9);
  return true;
}
function navClear() { NAV.dest = null; NAV.R = null; G.nav = null; $('#nav').classList.add('hide'); }
// la rete stradale è arrivata (insieme al traffico): strade sulla mappa e navigatore
function netReady() {
  const j = traffic.raw; if (!j) return; traffic.raw = null; crowd.passi.j = j; LAV.metti(function* () { yield* crowd.passi.prepara(...herePos()); }, 1, 'passi'); NAV.caselli = (j.tolls || []).map((t) => t.slice(0, 3));
  MAPV.setNet(j); M3.prepara(far, j, () => { if (MAP.open) { mapTela(); mapDraw(); } }); NAV.router = new Router(j);
  if (G.nav && Array.isArray(G.nav)) {   // il nome si rilegge dal posto: nelle partite salvate prima di gt64 è ancora quello di allora
    const [x, z, n] = G.nav, L = poiAll().filter((q) => Math.abs(q.x - x) < 1 && Math.abs(q.z - z) < 1); navSet(x, z, n && n !== 'Punto scelto' && L.length && !L.some((q) => q.n === n) ? L[0].n : n);
  }
  if (MAP.open) mapDraw();
}
// ---------------- suoni della città (gt45): il traffico vicino (rombo e l'auto che passa, col Doppler), il brusio di fondo
// dove c'è gente e traffico, la risacca vicino al mare. A piedi si sentono pieni, alla guida restano sotto al motore
const CITY = { seaT: 0, sea: 0, hum: 0, L: { foot: false, hum: 0, sea: 0, roar: 0, pass: null }, P: { v: 0, d: 0, dop: 1 } };
function updateCity(dt) {
  if (!audio.ctx || !ST.started) return;
  const foot = ST.mode !== 'car', [lx, lz] = herePos(), L = CITY.L;
  let roar = 0, best = 0, nT = 0;
  if (OPT.traffic !== 'off') for (const c of traffic.cars) {
    if (c.dead || c.fly) continue;
    const dx = c.x - lx, dz = c.z - lz, d = Math.hypot(dx, dz); if (d < 250) nT++; if (d > 90) continue;
    const vx = c.free ? c.vx : c.hx * c.v, vz = c.free ? c.vz : c.hz * c.v, sp = Math.hypot(vx, vz);
    const w = (0.2 + Math.min(1, sp / 12)) / (1 + (d / 9) ** 2); roar += w;
    if (w > best && sp > 1) { best = w; const P = CITY.P; P.v = sp; P.d = d; P.dop = clamp(343 / (343 + (vx * dx + vz * dz) / Math.max(d, 1)), 0.8, 1.25); }
  }
  let nP = 0; if (OPT.peds !== 'off') for (const p of crowd.peds) if (!p.inCar && !p.gone && Math.abs(p.x - lx) < 60 && Math.abs(p.z - lz) < 60) nP++;
  CITY.hum += (clamp(nT / 14 + nP / 18, 0, 1) - CITY.hum) * Math.min(1, dt * 0.5);
  if ((CITY.seaT -= dt) <= 0) {   // quanto mare c'è attorno: dodici punti su due cerchi, quelli vicini contano il doppio
    CITY.seaT = 0.7; let w = 0, n = 0;
    for (let k = 0; k < 12; k++) { const a = k / 6 * Math.PI, r = k < 6 ? 25 : 70, q = k < 6 ? 2 : 1; n += q; if (world.groundAt(lx + Math.sin(a) * r, lz + Math.cos(a) * r) < -0.3) w += q; }
    CITY.seaW = w / n;
  }
  CITY.sea += ((CITY.seaW || 0) - CITY.sea) * Math.min(1, dt * 0.6);
  const inside = INT.shown ? 0.3 : SV.st ? 0.45 : 1;   // dentro un negozio o un'officina la strada si sente attutita
  L.foot = foot; L.hum = CITY.hum * inside; L.sea = CITY.sea * inside; L.roar = roar * inside; L.pass = best > 0.01 ? CITY.P : null;
  if (L.pass && inside < 1) L.pass = null;
  audio.city(dt, L);
}
function updateNav(dt) {
  if (!NAV.dest || !ST.started) return;
  if ((NAV.t -= dt) > 0) return; NAV.t = 0.2; NAV.reT -= 0.2;
  const m = navMode();
  if ((!NAV.R || m !== NAV.mode) && NAV.reT <= 0) navRoute();
  const R = NAV.R; if (!R) { $('#nav').classList.add('hide'); return; }
  const [x, z] = navPos(), dd = Math.hypot(x - NAV.dest.x, z - NAV.dest.z);
  const [s, d] = progress(R, x, z, NAV.pos - 40, NAV.pos + 260);
  if (d < (m === 'car' ? 28 : 18)) { NAV.pos = s; NAV.off = 0; } else NAV.off += 0.2;
  if (dd < (m === 'car' ? 20 : 9) || (R.len - NAV.pos < 15 && dd < 120)) { flash('Sei arrivato: ' + NAV.dest.n); audio.pickup('health'); navClear(); return; }
  if (NAV.off > 1.2 && NAV.reT <= 0) { navRoute(); NAV.t = 0; return; }   // nuovo percorso: indicazioni al prossimo fotogramma
  const nm = R.man.find((q) => q.s > NAV.pos + 2) || R.man[R.man.length - 1];
  if (nm !== NAV.m) { NAV.m = nm; drawArrow(navCtx, nm, 96); $('#navT').textContent = nm.type === 'arrive' ? 'Arrivo: ' + NAV.dest.n : say(nm); }
  $('#navD').textContent = fmtDist(nm.s - NAV.pos); $('#navR').textContent = fmtDist(R.len - NAV.pos) + ' · ' + NAV.dest.n;
  $('#nav').classList.remove('hide');
}
// dopo il teletrasporto: quando i riquadri sono caricati metto l'auto sulla strada più vicina al punto scelto
function snapAfterTeleport(dt) {
  if (!(ST.snapT > 0)) return; car.u = car.v = car.r = 0; ST.snapT -= dt; if (ST.snapT > 0) return;
  const r = world.nearestRoad(car.x, car.z, 250);
  if (r) { let a = r.a; const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); if (Math.sin(a) * fx + Math.cos(a) * fz < 0) a += Math.PI;
    const off = r.oneway ? 0 : Math.min(r.hw * 0.5, 1.6); car.place(r.x - Math.cos(a) * off, r.z + Math.sin(a) * off, a); car.y = world.surfaceAt(car.x, car.z, roadY(r.x, r.z, world.groundAt(r.x, r.z)));
    const f2x = Math.sin(a), f2z = Math.cos(a); camPos.set(car.x - f2x * 5.3, car.y + 1.85, car.z - f2z * 5.3); flash('Eccoti qui'); }
  else if ((ST.snapN = (ST.snapN || 0) + 1) < 6) ST.snapT = 0.6;   // riquadri non ancora pronti: riprovo
}

// ---------------- radio: stazioni italiane libere dall'elenco aperto radio-browser.info (fallback: Rai)
const RADIO = { list: [], i: OPT.radioI || 0, el: null, gain: null, on: false };
const RADIO_FALLBACK = [
  { name: 'Rai Radio 1', url: 'https://icestreaming.rai.it/1.mp3' }, { name: 'Rai Radio 2', url: 'https://icestreaming.rai.it/2.mp3' },
  { name: 'Rai Radio 3', url: 'https://icestreaming.rai.it/3.mp3' }, { name: 'Rai Isoradio', url: 'https://icestreaming.rai.it/6.mp3' }];
const radioLoad = () => RADIO.attesa || (RADIO.attesa = radioScarica());   // chi la chiede mentre arriva aspetta la stessa (col controller si preme in fretta: con l'elenco vuoto l'indice si rompeva)
async function radioScarica() {
  for (const host of ['de1', 'fi1', 'nl1', 'at1']) {
    try {
      const r = await fetch(`https://${host}.api.radio-browser.info/json/stations/search?countrycode=IT&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=400`);
      const a = await r.json(); const seen = new Set();
      RADIO.list = a.filter((s) => s.url_resolved && s.url_resolved.startsWith('https') && /mp3|aac/i.test(s.codec) && !seen.has(s.name.trim()) && seen.add(s.name.trim()))
        .slice(0, 200).map((s) => ({ name: s.name.trim(), url: s.url_resolved, tags: (s.tags || '').split(',').slice(0, 3).join(', ') }));
      if (RADIO.list.length) break;
    } catch (e) { /* prossimo server */ }
  }
  if (!RADIO.list.length) RADIO.list = RADIO_FALLBACK.slice();
  RADIO.i = ((RADIO.i % RADIO.list.length) + RADIO.list.length) % RADIO.list.length;
}
// volume della radio rispetto a motore ed effetti (il volume del telefono resta quello dei tasti).
// Con Web Audio (flussi con CORS) si abbassa la radio; altrimenti su iPhone l'elemento audio ha volume fisso:
// allora la si silenzia a zero e, per il bilanciamento, si alzano motore ed effetti (con limitatore).
function radioMix() {
  const v = OPT.radioV ?? 0.7, el = RADIO.el, amb = RADIO.amb ?? 1;
  if (RADIO.gain) { RADIO.gain.gain.value = v * v * amb; audio.setFxMul(1); if (el) el.muted = false; return; }
  if (el) { el.volume = v * amb; el.muted = v < 0.03 || amb < 0.5; }
  audio.setFxMul(RADIO.on && v >= 0.03 && amb >= 0.5 ? Math.min(2.6, 1 / Math.max(0.38, v * v)) : 1);
}
// la radio si sente solo alla guida: scendendo sfuma, dopo un po' a piedi il flusso si ferma; risalendo riparte in diretta
function radioAir(dt) {
  const air = ST.started && ST.mode === 'car' && !NOW.dead && !LIFE.dead && !VEHICLES[NOW.veh].bici, was = RADIO.amb ?? 1;   // in bici niente radio
  RADIO.air = air;
  RADIO.amb = air ? was + (1 - was) * Math.min(1, dt * 3) : 0; if (RADIO.amb > 0.99) RADIO.amb = 1;   // scesi: tace subito; risaliti: torna in un attimo
  if (RADIO.amb !== was) radioMix();
  if (!RADIO.on || !RADIO.el || ST.bg) return;
  if (!air) { if (!RADIO.held) { RADIO.el.pause(); RADIO.held = true; } }   // il flusso si ferma subito: risalendo riparte in diretta
  else { if (RADIO.held) { RADIO.held = false; const el = RADIO.el; try { el.load(); } catch (e) {} el.play().catch(() => {}); } }
}
function radioVol(v) { OPT.radioV = v; saveOpt(); radioMix(); }
function radioPlay(cors = true, st = RADIO.list[RADIO.i]) {
  if (!st) return; RADIO.held = false; RADIO.offT = 0;
  if (RADIO.el) { RADIO.el.pause(); RADIO.el.removeAttribute('src'); RADIO.el.load(); }
  const el = RADIO.el = new Audio(); RADIO.gain = null;
  if (cors && audio.ctx) {   // volume tramite Web Audio (su iPhone il volume dell'elemento audio non si può cambiare)
    el.crossOrigin = 'anonymous';
    try { const src = audio.ctx.createMediaElementSource(el); const g = audio.ctx.createGain(); src.connect(g); g.connect(audio.ctx.destination); RADIO.gain = g; } catch (e) { RADIO.gain = null; }
  }
  el.src = st.url; RADIO.on = true; radioMix(); radioNome(st.name); metti($('#rPlay'), 'pausa');
  el.play().catch(() => { if (cors) radioPlay(false, st); else { radioNome(st.name, 'Non disponibile adesso'); RADIO.on = false; metti($('#rPlay'), 'gioca'); radioMix(); } });
  el.onerror = () => { if (cors && RADIO.el === el) radioPlay(false, st); };
  OPT.radioI = RADIO.i; OPT.radioU = st.url; OPT.radioN = st.name; OPT.radioOff = false; saveOpt();
}
function radioStop() { if (RADIO.el) RADIO.el.pause(); RADIO.on = false; radioMix(); metti($('#rPlay'), 'gioca'); OPT.radioOff = true; saveOpt(); }
// all'avvio la radio parte subito (dentro il tocco su "Guida", come vuole iPhone) sull'ultima stazione ascoltata o su Rai Radio 1;
// l'elenco completo si carica intanto e la stazione resta quella
function radioAutostart() {
  if (OPT.radioOff) return;
  const st = OPT.radioU ? { name: OPT.radioN || 'Radio', url: OPT.radioU } : RADIO_FALLBACK[0];
  radioPlay(true, st);
  radioLoad().then(() => { const k = RADIO.list.findIndex((q) => q.url === st.url); if (k >= 0) RADIO.i = k; });
}
const radioNome = (n, s = 'Elenco stazioni') => { $('#rName b').textContent = n; $('#rName small').textContent = s; };
// pannello aperto: sul telefono sta al posto della riga delle azioni, quindi si richiude da solo se non lo si tocca
function radioApri(on) {
  RADIO.aperta = on; $('#radio').classList.toggle('hide', !on); document.body.classList.toggle('radio', on); if (!on) radioStazioni(false); radioTocco();
}
function radioTocco() { clearTimeout(RADIO.chT); if (isTouch && RADIO.aperta && !RADIO.elenco) RADIO.chT = setTimeout(() => radioApri(false), 6000); }
function radioStazioni(on) { RADIO.elenco = on; $('#rList').classList.toggle('hide', !on); document.body.classList.toggle('stazioni', on); radioTocco(); }
tapBtn('#bRadio', () => radioMostra(!RADIO.aperta));
async function radioMostra(on) { radioApri(on); if (!on) return; if (!RADIO.on) { radioNome(RADIO.list.length ? RADIO.list[RADIO.i].name : 'Carico le stazioni…'); await radioLoad(); if (!RADIO.on) radioNome(RADIO.list[RADIO.i].name, 'Radio spenta'); } }
// elenco delle stazioni: preferite in cima, ricerca per nome o genere
const favs = () => OPT.radioFav || (OPT.radioFav = []);
function radioList() {
  const box = $('#rItems'), q = $('#rFind').value.trim().toLowerCase(); box.textContent = '';
  const f = favs(), rows = RADIO.list.map((s, i) => ({ s, i, fav: f.includes(s.url) })).filter(r => !q || r.s.name.toLowerCase().includes(q) || (r.s.tags || '').toLowerCase().includes(q)).sort((a, b) => (b.fav - a.fav) || (a.i - b.i));
  for (const r of rows.slice(0, 80)) {
    const d = document.createElement('div'); d.className = 'ri' + (r.i === RADIO.i && RADIO.on ? ' on' : '');
    const st = document.createElement('button'); metti(st, 'stella'); st.className = 'star' + (r.fav ? ' si' : ''); st.title = r.fav ? 'Togli dalle preferite' : 'Metti fra le preferite';
    st.addEventListener('click', (e) => { e.stopPropagation(); const k = f.indexOf(r.s.url); if (k >= 0) f.splice(k, 1); else f.push(r.s.url); saveOpt(); radioList(); });
    const n = document.createElement('span'); n.textContent = r.s.name; if (r.s.tags) { const t = document.createElement('small'); t.textContent = r.s.tags; n.appendChild(t); }
    d.append(st, n); d.addEventListener('click', () => { RADIO.i = r.i; radioPlay(); radioList(); }); box.appendChild(d);
  }
  if (!rows.length) box.textContent = 'Nessuna stazione trovata';
}
tapBtn('#rName', async () => { radioStazioni(!RADIO.elenco); if (RADIO.elenco) { await radioLoad(); radioList(); } });
$('#rFind').addEventListener('input', radioList);
for (const ev of ['keydown', 'keyup']) $('#rFind').addEventListener(ev, (e) => e.stopPropagation());
tapBtn('#rPlay', async () => { await radioLoad(); if (RADIO.on) radioStop(); else radioPlay(); });
tapBtn('#rNext', async () => { await radioLoad(); RADIO.i = (RADIO.i + 1) % RADIO.list.length; radioPlay(); });
tapBtn('#rPrev', async () => { await radioLoad(); RADIO.i = (RADIO.i - 1 + RADIO.list.length) % RADIO.list.length; radioPlay(); });
$('#rVol').value = OPT.radioV ?? 0.7; $('#rVol').addEventListener('input', (e) => radioVol(+e.target.value));
// col mouse, un pulsante o il volume appena toccati si tengono la tastiera: Invio li ripremeva e coi tasti non si guidava più finché
// non si faceva clic altrove (gt58)
$('#rVol').addEventListener('change', (e) => e.target.blur()); $('#rFind').addEventListener('focus', () => lasciaTutto()); $('#rFind').addEventListener('keydown', (e) => { if (e.key === 'Escape') e.target.blur(); });
addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#topbtns button,#radio button,#info button'); if (b) b.blur(); }, true);
for (const ev of ['touchstart', 'pointerdown']) $('#radio').addEventListener(ev, (e) => { e.stopPropagation(); radioTocco(); });

// shader pronti prima che servano (gt52): tutto quel che c'è nella scena (anche fumo, fuoco, scintille che non si vedono
// ancora), la vernice delle auto del traffico ammaccate e i materiali dei danni. Compilati in parallelo dal driver dove si
// può (KHR_parallel_shader_compile), senza fermare il gioco; prima nascevano al primo urto e sul Mac lo bloccavano
// (gt67) e provati davvero, disegnati una volta dove non si vede niente: js/provini.js. Parte sulla schermata d'inizio, si ripassa quando arriva la gente
// e poco dopo l'inizio per quello che è nato nel frattempo
const postoProva = () => campione(new THREE.MeshLambertMaterial({ map: world.M.deckAsph.map, transparent: true, depthWrite: false }), 'position:f3 normal:f3 uv:f2');   // il posto auto di casa, che si vede anche dalle finestre
// (gt68) quello di cui sono fatte le auto, disegnate e del generatore, sane e rotte. I pezzi speciali (lampeggianti, insegna, fasce, tetto bicolore, ruota
// sola davanti) sono tutti qui dentro: un'auto nuova cambia i numeri di questi materiali, mai lo shader né la disposizione dei dati (lo controlla tools/auto.mjs)
function autoProva() {
  const cm = carMaterial(), W = new THREE.Group(), V = 'position:f3 normal:f3 pm:f1'; for (const m of [GLASS, GLASS_AEREI, LENTE, DMG_MATS[5]]) W.add(campione(m, V, 'r')); W.add(campione(cm, V + ' color:f3', 'rc')); W.add(campione(GLASS_B, V, 'r', 3));   // 3: la mesh comune dei vetri vicini (js/glass.js), che finché non passa un'auto è vuota (gt72)
  for (const o of ['', 'c']) W.add(campione(cm, V + ' color:f3 buio:f1', o)); for (const m of [LENTE, DMG_MATS[5]]) W.add(campione(m, V + ' color:f3 buio:f1'));
  for (const m of [DMG_MATS[2], DMG_MATS[3], DMG_MATS[4]]) W.add(campione(m, 'position:f3 normal:f3'));   // quello che si vede sotto un pezzo staccato
  for (const m of [new THREE.MeshLambertMaterial(), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })]) for (const o of ['', 'c', 'rc']) W.add(campione(m, 'position:f3 normal:f3 uv:f2', o));   // scatole e cilindri: armi, casse, soldi
  freeCarMat(cm); return W;   // la vernice va in riserva: il suo shader resta vivo
}
const PROV = new Provini(scene), provaTutto = () => LAV.metti(() => PROV.giro(renderer, camera), ST.started ? 2 : 0, 'provini2'), prova = (G, al) => PROV.prepara(renderer, camera, PROV.raccogli(G, al));
LAV.metti(function* () {
  world.fac.prepara(); yield; yield* PROV.giro(renderer, camera); prova(world.campioni()); yield;
  const W = autoProva();
  W.add(postoProva());
  for (const m of CAMPI.scorte(new THREE.BoxGeometry(0.1, 0.1, 0.1))) W.add(m);   // (gt59 campo)
  prova(PICK.scorte()); prova(RESCUE.scorte()); yield; prova(W);
}, 0, 'provini');
genteReady(provaTutto);   // corpi della gente arrivati dopo
// un modello coi suoi danni pronti: com'è, coi pezzi tagliati, col vetro dei fari scheggiato, bruciato
function provaAuto(M) {
  prova(M.group); const W = new THREE.Group(), L = new Set(), metti1 = (g) => { for (const m of [M.mat, GLASS]) { const q = new THREE.Mesh(g, m); q.castShadow = true; W.add(q); } };
  if (M.mat) for (const [g, v] of geoDanni(M)) {
    const k = Object.keys(g.attributes).join(); if (!v || L.has(k)) continue; L.add(k); metti1(g);
    const c = new THREE.BufferGeometry(); for (const n in g.attributes) c.setAttribute(n, g.attributes[n]); c.setAttribute('colpo', new THREE.BufferAttribute(new Float32Array(16), 4)); metti1(c);   // i vetri incrinati hanno un attributo in più
  }
  M.group.traverse((o) => { if (o.isMesh && o.userData.lente) W.add(new THREE.Mesh(o.geometry, DMG_MATS[5])); }); prova(W); for (const w of M.wheels || []) prova(w.steer, DMG_MATS[1]);
}
// (gt53) la vista dalle finestre delle case si disegna su un'altra tela, con altri shader: (gt67) si preparano a tappe a gioco fermo o avvicinandosi a un portone, non
// tutti insieme appena si gioca (erano 86 programmi in un colpo). (gt68) Con le auto: i vetri dei fari di una parcheggiata sotto casa nascevano passando
const vistaPronta = (pr) => LAV.metti(() => PROV.vista(renderer, camera, viewRT(), [world.campioni(), postoProva(), autoProva()]), pr, 'vista');
// (gt52) i modelli dei veicoli si preparano uno per volta: di filato con la schermata d'inizio o il gioco in pausa, poi a pezzetti in fondo ai
// fotogrammi (js/lavori.js: uguale in tutti i browser). Prima la mia auto coi suoi danni e una prova a vuoto dei colpi: il primo urto trova
// geometrie e codice già caldi
LAV.metti(function* () {
  if (NOW.H || VEHICLES[NOW.veh].P.air) mia(NOW.H || NOW); else prepara(NOW.veh, 0);
  const auto = VEHICLES.filter((v) => !v.hero && !v.two && !v.P.air && !v.boat && !v.plane).sort((a, b) => (b.tw || 0) - (a.tw || 0)), campioni = [auto.find((v) => !autoDi(v.P)), auto.find((v) => autoDi(v.P) && !haVicina(v.P) && !haGuidata(v.P))];
  for (const v of campioni) if (v) { yield* monta(v.i); for (let g = 0; g < 2; g++) { const N = vehBase(v.i, 0x808080), D = new Dmg(N); try { for (let i = 0; i < 12; i++) { const a = i * 2.4 + g; D.hit(Math.sin(a), 2 * Math.cos(a), -Math.sin(a), -Math.cos(a), 60 + i * 30, undefined, 1); yield; } prova(N.group); } finally { D.dispose(); freeCarMat(N.mat); } } }   // la disegnata si prova con la forma di lontano, che è leggera
}, 0, 'prove');
for (const f of warmTasks()) LAV.metti(f, f.pesante ? 3 : 2);
// nel traffico ogni veicolo è disegnato a istanze, con ruote e luci sue: un tipo per ogni forma dei dati si mette in scena subito (vuoto), e si prova con gli altri
LAV.metti(function* () { const V = new Set(); for (const v of VEHICLES) { if (!(v.tw > 0) || v.hero || v.boat || v.plane || v.P.air) continue; for (const { geo, mat } of vehTraffic(v.i)) { const A = geo.attributes, s = Object.keys(A).sort().map((n) => n + A[n].array.constructor.name + A[n].itemSize).join(); if (V.has(s)) continue; V.add(s); traffic.shape(v.i);
  const q = new THREE.InstancedMesh(geo, mat, 1); q.setColorAt(0, new THREE.Color(1, 1, 1)); q.castShadow = q.receiveShadow = true; prova(q); q.dispose(); } yield; }   // ferme: in sosta e alle rastrelliere
  if (!traffic.beams) (traffic.beams = traffic.makeBeams()).visible = false; yield* PROV.giro(renderer, camera); }, 2, 'traffico'); vistaPronta(3);
// chi preme «Gioca» appena compare trova i preparativi a metà: si finiscono qui, un secondo o due (mai più di quattro), e non a scatti in partita
let premuto = 0;
function startGame() {
  if (ST.started || premuto) return; premuto = performance.now();
  audio.start(); audio.setVolume(OPT.vol);   // suono, radio e sensori si accendono solo dentro il clic
  try { radioAutostart(); } catch (e) { /* senza radio si gioca lo stesso */ }
  if (OPT.steer === 'tilt' && isTouch) enableTilt();
  parti();
}
function parti() {
  if (LAV.inCoda() && performance.now() - premuto < 4000) { $('#go').textContent = 'Preparo le auto…'; $('#newGame').classList.add('hide'); setTimeout(parti, 30); return; }
  ST.started = true; const n = LAV.TEMPO.n, t = performance.now(), scopri = () => { if (LAV.TEMPO.n - n > 14 || performance.now() - t > 600) $('#start').classList.add('hide'); else setTimeout(scopri, 16); }; scopri();   // i primi fotogrammi, con tutto da fare per la prima volta, stanno ancora sotto la schermata
  setTimeout(provaTutto, 1200); setTimeout(provaTutto, 9000);
  if (G.hero) { const h = G.hero; ST.mode = 'foot'; hero.place(h[0], h[1], h[2], h[3]); if (PICK.blocked(hero.x, hero.z, hero.y, 0.3)) { const q = freeSpot(hero.x, hero.z); if (q) { hero.place(q[0], q[1], q[2]); h[2] = q[2]; } } ST.fyaw = h[2]; ST.fpitch = 0.22; HERO.visible = ST.fcam !== 3; document.body.classList.add('foot'); footSnap = 2; }
  intSnap = true;   // (gt60) la camera parte già al suo posto: ripresa sotto un solaio restava un attimo sul piano di sopra
  help.tip('start', isTouch ? (OPT.steer === 'tilt' ? 'Inclina il telefono per sterzare: FRENO col pollice sinistro, GAS col destro.' : 'Pollice sinistro per sterzare, a destra GAS e FRENO.') + ' Sopra i pedali freno a mano, clacson e SCENDI (anche in corsa, ma ti butti). [menu] in alto a destra apre il menu.' : 'Frecce o WASD per guidare, F per scendere dall\'auto (anche in corsa: ti butti), C cambia camera, Esc apre il menu.', 9);
  if (hadSave) flash('Partita ripresa'); if (PRIMA.note) help.tip('', PRIMA.note, 14, { first: true });
}
// schermata iniziale: Riprendi (o Gioca), Nuova partita con conferma lì dentro; frecce e Invio, o il controller (js/padgioco.js)
const nuovaPartita = () => { noSave = true; clearGame(); location.reload(); };
if (hadSave) { $('#go').textContent = 'Riprendi'; $('#newGame').classList.remove('hide'); }
const inizioBtn = () => ($('#stConf').classList.contains('hide') ? ['#go', ...(hadSave ? ['#newGame'] : [])] : ['#stSi', '#stNo']).map($);
let inizioI = 0; const inizioSel = (i) => { const B = inizioBtn(); inizioI = clamp(i, 0, B.length - 1); for (const q of document.querySelectorAll('#start button')) q.classList.toggle('on', q === B[inizioI]); };
function inizioConf(si) { $('#stConf').classList.toggle('hide', !si); $('#stVoci').classList.toggle('hide', si); inizioSel(1); }
function inizioKey(e) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !$('#loading').classList.contains('done')) return; const c = e.code, su = /^(ArrowUp|ArrowLeft|KeyW|KeyA)$/.test(c), giu = /^(ArrowDown|ArrowRight|KeyS|KeyD|Tab)$/.test(c);
  if (su || giu) inizioSel(inizioI + (giu ? 1 : -1)); else if (c === 'Escape') { if (!$('#stConf').classList.contains('hide')) inizioConf(false); } else if (c === 'Enter' || c === 'Space') inizioBtn()[inizioI].click(); else return; e.preventDefault();
}
$('#stSi').className = 'gbtn ko'; $('#stNo').className = 'gbtn b2'; inizioSel(0);
$('#newGame').addEventListener('click', (e) => { e.stopPropagation(); inizioConf(true); }); $('#stNo').addEventListener('click', () => inizioConf(false)); $('#stSi').addEventListener('click', nuovaPartita);
$('#startHelp').innerHTML = (isTouch ? [['Pollice a sinistra', 'sterzo e passi'], ['Bordo destro', 'gas e freno'], [icona('sali'), 'sali e scendi'], [icona('menu'), 'menu e tutti i comandi']] : [['W A S D', 'guida e cammina'], ['Spazio', 'freno a mano, salto'], ['F', 'sali e scendi'], ['M', 'mappa'], ['Esc', 'menu e tutti i comandi']])
  .map(([k, t]) => `<span>${isTouch ? `<b>${k}</b>` : k.split(' ').map((q) => `<i class="tasto">${q}</i>`).join('')} ${t}</span>`).join('');
$('#go').addEventListener('click', startGame); $('#go').addEventListener('touchend', (e) => { e.preventDefault(); startGame(); });

// ---------------- minimappa e strumenti
const mini = $('#mini').getContext('2d'), MINIC = { W: 300, k: 1 };   // W: lato in unità del disegno (segni grandi uguali su ogni schermo), k: pixel veri per unità
{ const cv = $('#mini'), mis = () => { const w = cv.clientWidth; if (!w) return; const d = Math.min(3, devicePixelRatio || 1), px = Math.min(480, Math.round(w * d)); MINIC.W = clamp(w * 2, 215, 320); MINIC.k = px / MINIC.W; if (cv.width !== px) cv.width = cv.height = px; };
  if (window.ResizeObserver) new ResizeObserver(mis).observe(cv); mis(); }
const M3 = new Mappe3D({ renderer, meta, V, LAV, leggera: isTouch || OPT.q === 'low', mini: $('#mini'), opz: { inclinata: () => OPT.mappa3d !== 'alto', mini3d: () => OPT.mini3d !== 'piatta' },   // (gt73) le mappe in 3D (js/mappe3d.js)
  entrabili: { id: [...DOORS, ...HOMES].map((d) => d.b).filter(Boolean), punti: [...GARS, ...HOSP.map((h) => [h.x, h.z])] } });
const MAPV = new MapView(meta, V); MAPV.onload = () => { if (MAP.open) mapDraw(); };
// icone delle mappe: officina (chiave inglese), pronto soccorso, farmacia, distributore, la tua auto, destinazione, luogo
function poiIcon(c, k, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.75)';
  const disc = (col, r = 10) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); };
  if (k === 'officina') {
    disc('#f2c230'); c.rotate(-0.78); c.fillStyle = '#1c2430'; c.fillRect(-1.8, -2.5, 3.6, 9.5); c.beginPath(); c.arc(0, -4, 4.4, 0, 7); c.fill();
    c.fillStyle = '#f2c230'; c.fillRect(-1.5, -10, 3, 5.6);
  } else if (k === 'armeria') {   // mirino bianco su nero, puntino rosso
    disc('#1d2024'); c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 5.2, 0, 7); c.moveTo(-8, 0); c.lineTo(-2.5, 0); c.moveTo(2.5, 0); c.lineTo(8, 0); c.moveTo(0, -8); c.lineTo(0, -2.5); c.moveTo(0, 2.5); c.lineTo(0, 8); c.stroke();
    c.fillStyle = '#ff3b30'; c.beginPath(); c.arc(0, 0, 1.6, 0, 7); c.fill();
  } else if (k === 'bar') {   // tazzina col piattino su marrone caffè
    disc('#8d5a3b'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-6, -2.5); c.lineTo(4, -2.5); c.lineTo(3, 3.5); c.quadraticCurveTo(-1, 6, -5, 3.5); c.closePath(); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.arc(4.6, 0, 2.2, -1.4, 1.4); c.stroke(); c.fillRect(-8, 5.2, 14, 1.6);
    c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3, -4.5); c.quadraticCurveTo(-4.5, -6.5, -2.5, -8.5); c.moveTo(0.5, -4.5); c.quadraticCurveTo(-1, -6.5, 1, -8.5); c.stroke();
  } else if (k === 'cibo') {   // forchetta e coltello su arancio
    disc('#e9791f'); c.fillStyle = '#fff';
    c.fillRect(-5, -1.5, 2.2, 9); c.fillRect(-7.2, -3, 6.6, 1.8); for (const x of [-7.2, -4.95, -2.7]) c.fillRect(x, -8, 1.3, 5.5);
    c.beginPath(); c.moveTo(3, 7.5); c.lineTo(3, -8); c.quadraticCurveTo(7.5, -4, 5.4, 0.5); c.lineTo(5.2, 7.5); c.closePath(); c.fill();
  } else if (k === 'conc') {   // concessionari: auto di fianco bianca su verde acqua (moto: la moto)
    disc('#139a9a'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-8, 3); c.lineTo(-8, -0.5); c.lineTo(-4.5, -1.5); c.lineTo(-2, -5); c.lineTo(3.5, -5); c.lineTo(6, -1.5); c.lineTo(8, -0.8); c.lineTo(8, 3); c.closePath(); c.fill();
    c.fillStyle = '#139a9a'; c.fillRect(-1.2, -3.8, 1.4, 2.4); c.fillStyle = '#1c2430'; for (const x of [-4.6, 4.6]) { c.beginPath(); c.arc(x, 3.3, 2.3, 0, 7); c.fill(); }
  } else if (k === 'concm') {
    disc('#139a9a'); c.strokeStyle = '#fff'; c.lineWidth = 1.7; for (const x of [-5, 5]) { c.beginPath(); c.arc(x, 3, 3.1, 0, 7); c.stroke(); }
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-5, 3); c.lineTo(-2.5, -2.2); c.lineTo(2.2, -2.2); c.lineTo(5, 3); c.lineTo(3.2, 3); c.lineTo(1.4, -0.4); c.lineTo(-1.2, 3); c.closePath(); c.fill();
    c.fillRect(-4.8, -3.6, 4.2, 1.6); c.lineWidth = 1.5; c.beginPath(); c.moveTo(2.2, -2.2); c.lineTo(3.6, -5.6); c.lineTo(5.6, -5.6); c.stroke();
  } else if (k === 'moda') {   // maglietta bianca su viola
    disc('#9a45d1'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-2.6, -6.2); c.quadraticCurveTo(0, -4, 2.6, -6.2); c.lineTo(7.4, -3.6); c.lineTo(5.6, 0.2); c.lineTo(3.8, -0.8);
    c.lineTo(3.8, 6.6); c.lineTo(-3.8, 6.6); c.lineTo(-3.8, -0.8); c.lineTo(-5.6, 0.2); c.lineTo(-7.4, -3.6); c.closePath(); c.fill();
  } else if (k === 'cura') {   // forbici aperte bianche su rosa
    disc('#e0559f'); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 1.7;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * -1.9, 2.6); c.lineTo(s * 5.4, -7.4); c.lineTo(s * 3.5, -7.9); c.lineTo(s * -0.6, 0.4); c.closePath(); c.fill(); c.beginPath(); c.arc(s * -3.6, 5, 2.4, 0, 7); c.stroke(); }
    c.fillStyle = '#e0559f'; c.beginPath(); c.arc(0, 0.2, 1, 0, 7); c.fill();
  } else if (k === 'casa' || k === 'vendesi') {   // casetta bianca: verde la tua, rossa in vendita
    disc(k === 'casa' ? '#2f9e55' : '#d0452b'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-7.5, -0.5); c.lineTo(0, -7.5); c.lineTo(7.5, -0.5); c.closePath(); c.fill(); c.fillRect(-5, -1, 10, 7.5);
    c.fillStyle = k === 'casa' ? '#2f9e55' : '#d0452b'; c.fillRect(-1.4, 2, 2.8, 4.5);
  } else if (k === 'ps') {
    c.fillStyle = '#e23b3b'; c.beginPath(); c.moveTo(-6, -10); c.arcTo(10, -10, 10, 10, 4); c.arcTo(10, 10, -10, 10, 4); c.arcTo(-10, 10, -10, -10, 4); c.arcTo(-10, -10, 10, -10, 4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.fillRect(-6, -6.5, 3, 13); c.fillRect(3, -6.5, 3, 13); c.fillRect(-4, -1.5, 8, 3);
  } else if (k === 'farmacia') {
    disc('#1f9d4f'); c.fillStyle = '#fff'; c.fillRect(-2, -6.5, 4, 13); c.fillRect(-6.5, -2, 13, 4);
  } else if (k === 'benzina') {
    disc('#2b5fb3'); c.fillStyle = '#fff'; c.fillRect(-5, -6, 7, 12); c.fillStyle = '#2b5fb3'; c.fillRect(-3.5, -4.5, 4, 3.5);
    c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(2, -3); c.lineTo(5, -1); c.lineTo(5, 4); c.stroke();
  } else if (k === 'gara') {   // bandiera a scacchi su giallo
    disc('#f2c230'); c.fillStyle = '#1c2430'; c.fillRect(-5.5, -6.5, 1.6, 13.5);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#1c2430' : '#fff'; c.fillRect(-3.9 + i * 2.3, -6.5 + j * 2.3, 2.3, 2.3); }
  } else if (k === 'ricettatore') {   // chiave dell'auto bianca su verde
    disc('#2f9e57'); c.strokeStyle = '#fff'; c.lineWidth = 2.2; c.beginPath(); c.arc(-3, -2.5, 3.4, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(-0.6, 0); c.lineTo(6, 6.5); c.moveTo(3, 3.5); c.lineTo(5, 1.5); c.moveTo(4.8, 5.3); c.lineTo(6.6, 3.5); c.stroke();
  } else if (k === 'porto') {   // ancora bianca su blu mare
    disc('#1f6fb2'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(0, -5.2, 1.8, 0, 7); c.moveTo(0, -3.4); c.lineTo(0, 6.5); c.moveTo(-3.5, -1.2); c.lineTo(3.5, -1.2);
    c.moveTo(-6, 1.8); c.quadraticCurveTo(-5, 6.6, 0, 6.6); c.quadraticCurveTo(5, 6.6, 6, 1.8); c.stroke();
  } else if (k === 'idro') {   // aereo bianco visto dall'alto su azzurro
    disc('#2aa6d8'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -7.5); c.lineTo(1.3, -5.5); c.lineTo(1.3, -1.8); c.lineTo(8, 0.4); c.lineTo(8, 2); c.lineTo(1.3, 1.2); c.lineTo(1, 4.8); c.lineTo(3.4, 6.2); c.lineTo(3.4, 7.3);
    c.lineTo(-3.4, 7.3); c.lineTo(-3.4, 6.2); c.lineTo(-1, 4.8); c.lineTo(-1.3, 1.2); c.lineTo(-8, 2); c.lineTo(-8, 0.4); c.lineTo(-1.3, -1.8); c.lineTo(-1.3, -5.5); c.closePath(); c.fill();
  } else if (k === 'pista') {   // (gt59 campo) pista d'asfalto di sbieco con la mezzeria e un velivolo piccolo sopra, su verde
    disc('#3d8f58'); c.rotate(0.62); c.fillStyle = '#2b3035'; c.fillRect(-3.6, -8.6, 7.2, 17.2); c.fillStyle = '#fff'; for (const y of [-7.4, 3.6, 6.4]) c.fillRect(-0.6, y, 1.2, 1.9);
    c.beginPath(); c.moveTo(0, -5.2); c.lineTo(1, -3.4); c.lineTo(1, -1.9); c.lineTo(6.4, 0); c.lineTo(6.4, 1.3); c.lineTo(1, 0.7); c.lineTo(0.7, 2.2); c.lineTo(-0.7, 2.2); c.lineTo(-1, 0.7); c.lineTo(-6.4, 1.3); c.lineTo(-6.4, 0); c.lineTo(-1, -1.9); c.lineTo(-1, -3.4); c.closePath(); c.fill();
  } else if (k === 'eliporto') {   // (gt59 campo) la H nel cerchio, bianca su grigio scuro col bordo giallo
    disc('#3b4650'); c.strokeStyle = '#f2c230'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 7.6, 0, 7); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-4.1, -4.8, 2.3, 9.6); c.fillRect(1.8, -4.8, 2.3, 9.6); c.fillRect(-2, -1.1, 4, 2.2);
  } else if (k === 'velox') {   // (gt71) tachimetro bianco su blu notte, ago giallo
    disc('#1f3f8f'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 2, 6, Math.PI * 0.95, Math.PI * 2.05); c.stroke(); c.strokeStyle = '#f2c230'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 2.6); c.lineTo(3.8, -2.6); c.stroke();
  } else if (k === 'anelli') {   // tre anelli in fila, bianchi e oro su azzurro
    disc('#2683c6'); c.lineWidth = 2; for (const [x, r, q] of [[4, 2.6, '#fff'], [0.5, 3.8, '#fff'], [-3.2, 5, '#ffd23a']]) { c.strokeStyle = q; c.beginPath(); c.ellipse(x, 0, r * 0.55, r, 0, 0, 7); c.stroke(); }
  } else if (k === 'lanci') {   // bersaglio bianco e rosso
    disc('#d0452b'); for (const [r, q] of [[7, '#fff'], [4.6, '#d0452b'], [2.2, '#fff']]) { c.fillStyle = q; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); }
  } else if (k === 'rampa') {   // salto unico: cuneo arancio (pieno se già fatto)
    c.fillStyle = '#ff8a1f'; c.beginPath(); c.moveTo(-8, 5); c.lineTo(8, 5); c.lineTo(8, -5); c.closePath(); c.fill(); c.stroke();
  } else if (k === 'auto') {
    c.lineWidth = 3; c.strokeStyle = '#fff'; c.fillStyle = '#3d8bff'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.stroke();
  } else if (k === 'dest') {
    disc('#1f6fe0', 11); c.fillStyle = '#fff'; c.fillRect(-4, -7, 2, 14); c.beginPath(); c.moveTo(-2, -7); c.lineTo(6, -4); c.lineTo(-2, -1); c.closePath(); c.fill();
  } else if (k === 'luogo') {
    disc('#5b6b7a', 8); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill();
  } else if (k === 'cuore') {   // raccolte: cuore rosso, giubbotto su blu, pistola su giallo
    c.fillStyle = '#ff4d5e'; c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-13, 0, -10, -11, 0, -4.5); c.bezierCurveTo(10, -11, 13, 0, 0, 9); c.closePath(); c.fill(); c.stroke();
  } else if (k === 'giubbotto') {
    disc('#3f86e8'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-4.5, 6); c.lineTo(4.5, 6); c.lineTo(4.5, -1.5); c.lineTo(2.6, -3); c.lineTo(1.7, -6.3); c.lineTo(0.8, -6.3);
    c.lineTo(0, -2.6); c.lineTo(-0.8, -6.3); c.lineTo(-1.7, -6.3); c.lineTo(-2.6, -3); c.lineTo(-4.5, -1.5); c.closePath(); c.fill();
  } else if (k === 'arma') {
    disc('#ffcc33'); c.fillStyle = '#1c2430'; c.fillRect(-6.5, -4.5, 12, 3.6); c.beginPath(); c.moveTo(-6, -1.2); c.lineTo(-2, -1.2); c.lineTo(-0.6, 6); c.lineTo(-4.6, 6); c.closePath(); c.fill();
    c.fillRect(-2, -1.2, 3, 1.4);
  }
  c.restore();
}
// la minimappa gira col veicolo; più vai veloce, più si allarga
const MINI = { span: 420, b: [0, 0, false] };
function drawMini(x, z, a) {
  const c = mini, W = MINIC.W, R = W / 2; c.setTransform(MINIC.k, 0, 0, MINIC.k, 0, 0); c.save(); c.clearRect(0, 0, W, W);
  const D3 = M3.pronta; if (!D3) { c.beginPath(); c.arc(R, R, R, 0, 7); c.clip(); c.fillStyle = '#1a3a58'; c.fillRect(0, 0, W, W); }
  const want = ST.mode === 'car' ? 400 + clamp(Math.abs(car.speed) * 10, 0, 450) + (car.fly && car.S.volo ? clamp(car.speed * 9 + car.y * 1.5, 0, 2200) : 0) : 300; MINI.span += (want - MINI.span) * 0.06;
  const span = MINI.span * (W + 60) / 360 * (D3 ? 1 + 0.2 * M3.vm.inc : 1), sc = W / span;   // inclinata: un po' più larga, così davanti si vede lontano e di lato resta quello di prima
  if (D3) M3.segna(x, z, a + Math.PI, span, NAV); else MAPV.draw(c, { cx: x, cz: z, s: sc, rot: a + Math.PI, w: W, h: W, route: NAV.R, from: NAV.pos, me: [x, z] });
  c.restore();
  // punti sulla mappa: scostamento nel mondo -> schermo (la mappa è ruotata di a + 180°)
  const th = a + Math.PI, co = Math.cos(th), si = Math.sin(th);
  const VM = M3.vm, MK = W / 200, BL = MINI.b, blip = (dx, dz, lim) => { let sx = (dx * co - dz * si) * sc, sy = (dx * si + dz * co) * sc; if (D3) { if (dx * dx + dz * dz < span * span * 2.2) { const o = VM.aSchermo(x + dx, z + dz); sx = o[0] * MK - R; sy = o[1] * MK - R; } else sy += VM.oy * W; } const d = Math.hypot(sx, sy); const edge = d > lim; if (edge) { sx *= lim / d; sy *= lim / d; } BL[0] = R + sx; BL[1] = R + sy; BL[2] = edge; return BL; };   // sempre lo stesso vettore: si legge subito
  // servizi: officine, armerie e pronto soccorso anche da lontano (al bordo), farmacie e distributori solo vicini, bar e ristoranti
  // entro 120 m (POIV)
  for (const q of poiMini()) {
    const v = POIV[q.k], dx = q.x - x, dz = q.z - z, far = v.far || span * 0.7;
    if (dx * dx + dz * dz > far * far) continue; const [bx, by, edge] = blip(dx, dz, R - 13); if (edge && !v.edge) continue;
    poiIcon(c, q.k, bx, by, edge ? 0.85 : v.sm ? 0.75 : 1.1);
  }
  { const [nx, ny] = blip(0, -1e6, R - 17); c.fillStyle = '#081226'; c.beginPath(); c.arc(nx, ny, 13, 0, 7); c.fill(); c.fillStyle = '#f3f1ea'; c.font = "700 18px 'GT Titoli',system-ui,sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', nx, ny + 1); }
  if (SFIDE.filtro !== 'sfide') for (const o of PICK.spots.values()) {   // raccolte entro 150 m: cuore, giubbotto, arma
    const dx = o.x - x, dz = o.z - z; if (dx * dx + dz * dz > 150 * 150 || !PICK.live(o)) continue;
    const [bx, by] = blip(dx, dz, R); poiIcon(c, pickIcon(o.kind), bx, by, 0.72);
  }
  const tnow = performance.now();
  for (const o of LEFT) if (o.call > tnow) { const [bx, by, edge] = blip(o.x - x, o.z - z, R - 14); c.fillStyle = '#3d8bff'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, edge ? 8 : 10, 0, 7); c.fill(); c.stroke(); }   // il veicolo che ti sei fatto portare
  if (ST.mode === 'foot' && !NOW.gone) { const [bx, by, edge] = blip(car.x - x, car.z - z, R - 14); c.fillStyle = '#3d8bff'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, edge ? 8 : 10, 0, 7); c.fill(); c.stroke(); }
  for (const o of STUNT.blips(x, z, 260)) { const [bx, by, edge] = blip(o.x - x, o.z - z, R - 12); if (!edge) { c.globalAlpha = o.done ? 0.5 : 1; poiIcon(c, 'rampa', bx, by, 0.8); c.globalAlpha = 1; } }   // rampe dei salti unici vicine
  const FAN = SFIDE.fantasma.punto(); if (FAN) { const [bx, by, edge] = blip(FAN.x - x, FAN.z - z, R - 14); c.fillStyle = '#f4ecff'; c.strokeStyle = '#1c2430'; c.lineWidth = 2; c.beginPath(); c.arc(bx, by, edge ? 5 : 7, 0, 7); c.fill(); c.stroke(); }   // (gt71 tempo) il fantasma della gara
  for (const o of ACT.busy() ? ACT.blips() : SFIDE.blips()) {   // gara (o anelli, gt71): il prossimo checkpoint (giallo, col numero) e quello dopo (più piccolo)
    const [bx, by, edge] = blip(o.x - x, o.z - z, R - 14); c.fillStyle = o.last ? '#fff' : '#f2c230'; c.strokeStyle = '#1c2430'; c.lineWidth = 3;
    c.beginPath(); c.arc(bx, by, o.next ? (edge ? 10 : 12) : 7, 0, 7); c.fill(); c.stroke();
    if (o.next && o.last) poiIcon(c, 'gara', bx, by, edge ? 0.9 : 1.1); else if (o.next) { c.fillStyle = '#1c2430'; c.font = '800 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(o.n), bx, by + 1); }
  }
  if (NAV.dest && !ACT.busy()) { const [bx, by, edge] = blip(NAV.dest.x - x, NAV.dest.z - z, R - 15); poiIcon(c, 'dest', bx, by, edge ? 0.95 : 1.15); }
  for (const o of RESCUE.blips()) { const dx = o.x - x, dz = o.z - z; if (dx * dx + dz * dz > span * span * 0.5) continue; const [bx, by] = blip(dx, dz, R - 12), on = (tnow / 260 | 0) % 2; c.fillStyle = on ? '#ff3b30' : '#2f7bff'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(bx, by, 7, 0, 7); c.fill(); c.stroke(); }   // l'ambulanza in servizio
  c.save(); c.translate(R, R + (D3 ? VM.oy * W : 0)); if (D3) c.scale(1, 1 - 0.22 * VM.inc); c.fillStyle = '#e3412f'; c.strokeStyle = '#fff'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, -14); c.lineTo(10, 12); c.lineTo(0, 6); c.lineTo(-10, 12); c.closePath(); c.fill(); c.stroke(); c.restore();
}
// strumenti (js/strumenti.js): si ridisegnano solo se cambia qualcosa
const STR = new Strumenti($('#gauge'));
const quota = () => { const gr = world.surfaceAt(car.x, car.z, car.y + 3); return Math.max(0, Math.round(car.y - Math.max(0, gr))); };
function drawGauge() { STR.draw(letture(car, quota)); }

// ---------------- pulsanti e suggerimenti del momento (js/comandi.js), dieci volte al secondo
const CMD = new Comandi(JOY), FERMO = new Bloccato(), CS = { nos: null }, NOSS = { k: 1 };
let NEAR = null, cmdT = 0;   // NEAR: il veicolo su cui si può salire adesso (updateFoot)
const nearVeh = (t) => VEHICLES[t.kind === 'own' ? NOW.veh : t.kind === 'left' ? t.o.M.veh : t.kind === 'boat' ? VEH[BOAT_VEH[t.it.k]] : t.kind === 'parked' ? t.c._v : t.kind === 'rack' ? t.c.veh : t.c.k];
function updateCmd(dt) {
  if ((cmdT += dt) < 0.1) return; dt = Math.min(cmdT, 0.3); cmdT = 0;
  const alla = ST.mode === 'car', S = car.S, C = CS; C.car = alla; C.v = VEHICLES[NOW.veh]; C.dead = LIFE.dead; C.dentro = INT.shown || !!SV.st; C.sale = !!BOARD.on || !!CAPO.sp; C.menu = ST.paused;
  C.vela = VOL.para.on; C.cade = C.vela && !VOL.para.fase; C.vicino = !alla && NEAR && !C.vela ? nearVeh(NEAR) : null; C.capp = !!C.vicino && capovolta(NEAR); C.manuale = !car.auto && !S.pedal && !S.cvt && !S.boat && !S.plane; C.sirena = ST.siren; C.vola = car.fly; C.libero = OPT.volo === 'libero'; C.v0 = car.speed;
  C.ali = C.cade && SFIDE.tuta.ha; C.aliSu = SFIDE.tuta.aperte; C.nos = S.nos && !NOW.dead ? NOSS : null; NOSS.k = clamp(car.nosK ?? 1, 0, 1); NOSS.ev = !!S.ev;
  C.offerta = (ACT.st === 'res' || !!(ACT.offer && ACT.offer.btn && !ACT.st)) && !C.dentro; C.esito = ACT.st === 'res'; C.riprova = C.esito && !$('#actRetry').classList.contains('hide'); C.bloccato = FERMO.passo(dt, car, inp, alla && !SV.st && !ACT.hold(), !alla && hero.swim) || (alla && !!car.rib && car.rib.posata);   // alla partenza di una gara e in officina il gas a vuoto non conta
  CMD.stato(dt, C); if (!RADIO.air && RADIO.aperta) radioApri(false);
}

// ---------------- camera
const tmpV = new THREE.Vector3();
const _cl = { x: 0, y: 0, z: 0 };
function camBlocked(ax, az, bx, bz, by = car.y) {   // accorcia la camera se un palazzo è in mezzo
  let tmin = 1; const near = world.nearColliders((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) / 2 + 2);
  for (const c of near) {
    if (c.tun && Math.abs(c.y - by) < 3) {   // pareti delle gallerie: la camera resta dentro il tubo
      const s = c.seg, d = (bx - ax) * (s[3] - s[1]) - (bz - az) * (s[2] - s[0]); if (Math.abs(d) < 1e-9) continue;
      const t = ((s[0] - ax) * (s[3] - s[1]) - (s[1] - az) * (s[2] - s[0])) / d, u = ((s[0] - ax) * (bz - az) - (s[1] - az) * (bx - ax)) / d;
      if (t > 0 && t < tmin && u >= 0 && u <= 1) tmin = t; continue;
    }
    if (!c.r || c.lin) continue;                               // l'architrave di un portone non ferma la camera
    if (c.y0 !== undefined && c.y0 > by + 2) continue;        // palazzi sul monte sopra una galleria, corpi sospesi dei portici
    if (c.y1 !== undefined && c.y1 < by + 0.3) continue;
    const r = c.r, n = r.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const x1 = r[j * 2], z1 = r[j * 2 + 1], x2 = r[i * 2], z2 = r[i * 2 + 1];
      const d = (bx - ax) * (z2 - z1) - (bz - az) * (x2 - x1); if (Math.abs(d) < 1e-9) continue;
      const t = ((x1 - ax) * (z2 - z1) - (z1 - az) * (x2 - x1)) / d, u = ((x1 - ax) * (bz - az) - (z1 - az) * (bx - ax)) / d;
      if (t > 0 && t < tmin && u >= 0 && u <= 1) tmin = t;
    }
  }
  if (world.surfaceAt(ax, az) > by + 2.5) {   // (gt60) sotto un solaio o un impalcato: anche la scarpata o il muro di terra dietro fermano la camera, che se no ci saliva sopra e finiva dentro il piano di sopra
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.6);
    for (let i = 1; i <= n && i / n < tmin + 0.1; i++) if (world.surfaceAt(ax + (bx - ax) * i / n, az + (bz - az) * i / n, by + 3) > by + 1.6) { tmin = Math.min(tmin, (i - 0.5) / n); break; }
  }
  return tmin;
}
// quota del soffitto sopra un punto (portici e passaggi sotto i palazzi): la camera ci resta sotto
function ceilAt(x, z, y) {
  let top = 1e9;
  for (const c of world.nearColliders(x, z, 0.4)) {
    if (!c.r || c.y0 === undefined || c.y0 < y + 2 || c.y0 > y + 12) continue;
    const r = c.r, n = r.length / 2; let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) { const x1 = r[i * 2], z1 = r[i * 2 + 1], x2 = r[j * 2], z2 = r[j * 2 + 1]; if ((z1 > z) !== (z2 > z) && x < (x2 - x1) * (z - z1) / (z2 - z1) + x1) inside = !inside; }
    if (inside && c.y0 < top) top = c.y0;
  }
  return top;
}
// pendenza della strada lungo l'auto per la camera (gt63): da poco dietro a una quindicina di metri davanti, presa a tratti così un
// ponte sopra, un muro o un ciglio non contano; filtrata (niente ondeggiare sui dossi, davanti a un cambio di pendenza parte prima) e
// ferma mentre si è in aria
let camG = 0, camGv = 0, pendQ = 0;
function camPend(dt, d) {
  if (car.rib) { camG *= Math.exp(-2 * dt); camGv = 0; ST.camAt = undefined; return camG; } if (car.air || car.fly || car.S.boat) { if (car.S.boat) camG = camGv = 0; return camG; }
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), r = car.gear === -1 ? -1 : 1; let y = car.y, g = Math.tan(clamp(car.pitch, -0.4, 0.4)), sum = 0, n = 0;
  const y0 = world.surfaceAt(car.x - fx * d * 0.6, car.z - fz * d * 0.6, car.y + 0.7, 0.7), gb = (car.y - y0) / (d * 0.6); if (Math.abs(gb) < 0.45) { sum += gb; n++; }
  for (let k = 1; k <= 3; k++) { const h = world.surfaceAt(car.x + fx * 5 * k * r, car.z + fz * 5 * k * r, y + 0.9, 0.7), q = (h - y) / 5 * r; if (Math.abs(q) > 0.45) break; sum += q; n++; y = h; }
  if (n) g = sum / n; g = clamp(g, -0.42, 0.42);
  if (ST.camAt === undefined || Math.hypot(car.x - ST.camAt[0], car.z - ST.camAt[1]) > 30) { camG = g; camGv = 0; ST.camAt = [car.x, car.z]; } else { ST.camAt[0] = car.x; ST.camAt[1] = car.z; }   // spostato di colpo
  const w = 4.2; camGv += ((g - camG) * w * w - 2 * w * camGv) * Math.min(dt, 0.05); camG += camGv * Math.min(dt, 0.05); return camG;
}
function updateCamera(dt) {
  if (FOTO.on) { FOTO.camera(dt); return; }   // (gt71) modalità foto
  if (SVI.cam) { SVI.camera(ST.paused ? 0 : dt); if (ST.mode === 'foot') HERO.visible = true; return; }   // camera libera (modalità sviluppatore)
  if (SV.st && SV.g) {   // officina: stacco sull'inquadratura da dentro, il veicolo visto davanti di tre quarti
    serviceView(SV.g, car, VEHICLES[NOW.veh].L, _svP, _svL); const k = SV.snap ? 1 : 1 - Math.exp(-5 * dt); SV.snap = false;
    camPos.lerp(_svP, k); camLook.lerp(_svL, k); lookOff.set(camLook.x - car.x, camLook.y - car.y, camLook.z - car.z);
    camera.position.copy(camPos); camera.lookAt(camLook);
    if (Math.abs(camera.fov - 64) > 0.05) { camera.fov = 64; camera.updateProjectionMatrix(); }
    return;
  }
  if (ST.mode === 'car' && STUNT.cam(dt, car, camPos, camLook)) {   // salto unico: camera ferma di lato, al rallentatore
    lookOff.set(camLook.x - car.x, camLook.y - car.y, camLook.z - car.z); camera.position.copy(camPos); camera.lookAt(camLook);
    if (Math.abs(camera.fov - 50) > 0.05) { camera.fov += (50 - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
    return;
  }
  if (VOL.camera(dt)) {   // (gt59 velivoli) in volo (e a terra su un velivolo, e appesi al paracadute) la camera è di js/volocam.js
    const b = ST.mode === 'car' ? car : hero; lookOff.set(camLook.x - b.x, camLook.y - b.y, camLook.z - b.z); ST.lookPrev = ST.look; if (ST.mode === 'foot') HERO.visible = ST.fcam !== 3; return;
  }
  let tx, ty, tz, lx, ly, lz, rate = 7;
  // dopo aver girato la visuale: torna dietro all'auto (anche in verticale) dopo 1.2 s, o subito appena riparti col gas
  if (ST.mode === 'car' && ST.lookT > 0.25 && inp.thr > 0.2 && car.speed > 1.5) ST.lookT = 0.25;
  if (ST.lookT > 0) ST.lookT -= dt; else { const k = Math.max(0, 1 - dt * 3.2); ST.camYaw *= k; ST.camPitch = 0.18 + (ST.camPitch - 0.18) * k; }
  if (INT.shown) {   // dentro un negozio: la camera della stanza (js/interior.js), corta e dentro i muri; al bancone un'inquadratura fissa
    const aimIn = ARM.aiming && ARM.aim > 0.3 && !LIFE.dead && !MENU.open; ST.aimK += ((aimIn ? 1 : 0) - ST.aimK) * Math.min(1, dt * 7);
    if (aimIn && ARM.lock && ST.fcam < 2) { let da = ARM.yaw - ST.fyaw; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; ST.fyaw += da * Math.min(1, dt * 6); }   // mirando: alle spalle, verso il bersaglio
    HERO.visible = INT.view(dt, ST, camPos, camLook); lookOff.set(camLook.x - hero.x, camLook.y - hero.y, camLook.z - hero.z);
    camera.position.copy(camPos); camera.lookAt(camLook);
    const fov = MENU.open ? 56 : 64; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
    return;
  }
  if (ST.mode === 'foot') {
    // a piedi la camera resta dove la metti col dito; camminando torna piano alle spalle del personaggio
    // mirando: la camera si avvicina sopra la spalla destra; con un bersaglio agganciato gira dietro al personaggio, verso di lui
    const aimOn = ARM.aiming && ARM.aim > 0.3 && !LIFE.dead;
    ST.aimK += ((aimOn ? 1 : 0) - ST.aimK) * Math.min(1, dt * 7);
    if (aimOn && ARM.lock && ST.fcam < 2) { let da = ARM.yaw + ARM.pullY * 0.6 - ST.fyaw; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; ST.fyaw += da * Math.min(1, dt * 6); ST.fpitch += (0.14 + ARM.pullP * 0.6 - ST.fpitch) * Math.min(1, dt * 3); }   // agganciato: dietro, verso il bersaglio (tirando via scivola un poco)
    if (ST.fcam !== 3 && ST.lookT <= 0 && hero.speed > 0.6 && !ST.look && !aimOn) {
      let da = hero.a - ST.fyaw; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      if (Math.abs(da) < 2.5) ST.fyaw += da * Math.min(1, dt * (0.7 + hero.speed * 0.16));
      ST.fpitch += ((ST.fcam === 2 ? 1.3 : 0.22) - ST.fpitch) * Math.min(1, dt * 1.2);
    }
    const a = ST.fyaw + (ST.look === 1 ? Math.PI : ST.look === 2 ? Math.PI / 2 : ST.look === 3 ? -Math.PI / 2 : 0);
    const eye = hero.swim ? 0.25 - hero.y : 1.52, sx = Math.sin(a), sz = Math.cos(a);
    if (ST.fcam === 3) {            // prima persona
      const cp = Math.cos(ST.fpitch); tx = hero.x + sx * 0.1; tz = hero.z + sz * 0.1; ty = hero.y + (hero.swim ? eye + 0.1 : 1.66);
      lx = tx + sx * cp * 10; lz = tz + sz * cp * 10; ly = ty - Math.sin(ST.fpitch) * 10; rate = 60;
    } else {
      const fc = ST.fcam === 2 && ceilAt(hero.x, hero.z, hero.y) < 1e8 ? 0 : ST.fcam;   // sotto un portico la vista dall'alto non vede nulla: scende
      const ak = fc < 2 ? ST.aimK : 0, d0 = fc === 0 ? 3.7 : fc === 1 ? 6.6 : 21, d = d0 + ((fc === 0 ? 2.3 : 3.4) - d0) * ak, p = fc === 2 ? Math.max(1.05, ST.fpitch) : fc === ST.fcam ? ST.fpitch : 0.22, cp = Math.cos(p);
      lx = hero.x; ly = hero.y + eye + 0.06 * ak; lz = hero.z;
      tx = hero.x - sx * d * cp; tz = hero.z - sz * d * cp; ty = hero.y + eye + 0.15 + d * Math.sin(p);
      if (ak > 0.002) {   // sopra la spalla destra (meno, se lì accanto c'è un muro)
        const rx = -sz, rz = sx; let sh = 0.58 * ak; const kb = camBlocked(hero.x, hero.z, hero.x + rx * (sh + 0.35), hero.z + rz * (sh + 0.35), hero.y); if (kb < 1) sh *= Math.max(0, kb - 0.15);
        lx += rx * sh; lz += rz * sh; tx += rx * sh; tz += rz * sh;
      }
      if (fc !== 2) { const k = camBlocked(lx, lz, tx, tz, hero.y); if (k < 1) { const kk = Math.max(0.12, k - 0.1); tx = lx + (tx - lx) * kk; tz = lz + (tz - lz) * kk; ty = ly + 0.15 + (ty - ly - 0.15) * Math.max(kk, 0.45); } }
      // la camera non finisce dentro un'auto ferma: le passa sopra il tetto
      if (fc !== 2) for (const b of hero.boxes) { if (Math.abs(b.y - hero.y) > 2.5) continue; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), ex = tx - b.x, ez = tz - b.z; if (Math.abs(ex * s + ez * c) < b.L / 2 + 0.45 && Math.abs(ex * c - ez * s) < b.W / 2 + 0.45) ty = Math.max(ty, b.y + 2.0); }
      if (fc !== 2) { _cl.x = tx; _cl.y = ty; _cl.z = tz; VOL.camLibera(lx, ly, lz, _cl); tx = _cl.x; ty = _cl.y; tz = _cl.z; }   // né dentro l'ala o la fusoliera di un velivolo (gt59)
      rate = hero.pk.on ? 9 : VOL.morbida;   // più morbida mentre si scavalca (gt60) e appena toccata terra col paracadute (gt63); di solito 12
    }
  } else {
    const sp = car.speed; const vel = Math.atan2(Math.sin(car.yaw) * car.u + Math.cos(car.yaw) * car.v, Math.cos(car.yaw) * car.u - Math.sin(car.yaw) * car.v);
    let a = car.yaw + CAPO.dir(dt) + ST.camYaw + (ST.look === 1 ? Math.PI : ST.look === 2 ? Math.PI / 2 : ST.look === 3 ? -Math.PI / 2 : 0);
    const fx = Math.sin(a), fz = Math.cos(a);
    if (ST.cam === 0 || ST.cam === 1) {
      // camera da gioco di corse anni '90: vicina, bassa, auto grande in basso al centro.
      // con la velocità si allontana solo un poco (max +0.8 m / +1.3 m)
      const near = ST.cam === 0, pull = Math.min(Math.max(car.u, 0), 55) / 55, vv = VEHICLES[NOW.veh], ck = clamp(vv.L / 4.45, 0.92, 2.4), hk = Math.max(0, vv.H - 1.5);
      const d = ((near ? 4.75 : 7.2) + pull * (near ? 0.7 : 1.2)) * ck + hk * 1.3, hgt = (near ? 1.72 : 2.75) + ST.camPitch * 4 + hk * 1.05;
      // (gt63) l'inquadratura segue la pendenza della strada: in discesa sale e guarda più giù, davanti all'auto (prima la strada
      // spariva dietro il tetto), in salita scende un po' meno di quanto scende la strada dietro
      const gp = camPend(dt, d) * Math.cos(a - car.yaw), g = gp < 0 ? gp : gp * 0.65;
      tx = car.x - fx * d; tz = car.z - fz * d; pendQ = -g * d; if (g < 0) pendQ = Math.min(6, pendQ + Math.min(1.4, pendQ * 0.6 * Math.min(1, hk))); ty = car.yC + hgt + pendQ;   // furgoni e corriere: un po' più su, il tetto copre di più
      lx = car.x + fx * 4; ly = car.yC + (near ? 0.8 : 0.9) + g * 4; lz = car.z + fz * 4; rate = near ? 7 : 6;
      if (ST.look) { const k2 = ST.look === 1 ? 0.5 : 0.25; lx = car.x + fx * 4 * k2; lz = car.z + fz * 4 * k2; }
    } else if (ST.cam === 2) {
      const [ez, ey] = NOW.eye; tx = car.x + fx * ez; tz = car.z + fz * ez; ty = car.yS + ey; lx = car.x + fx * 20; ly = car.yS + ey - 0.22 + Math.tan(car.pitch) * 20; lz = car.z + fz * 20; rate = 40;
    } else {
      const t = ST.t * 0.12; const d = 12 * clamp(VEHICLES[NOW.veh].L / 4.45, 1, 2.2); tx = car.x + Math.sin(t) * d; tz = car.z + Math.cos(t) * d; ty = car.yC + 3; lx = car.x; ly = car.yC + 0.8; lz = car.z; rate = 4;
    }
    if (ST.cam !== 2) {
      // il raggio parte dal centro dell'auto: il punto guardato, 4 m più avanti, può già essere dentro un muro
      const k = camBlocked(car.x, car.z, tx, tz);
      if (k < 1) { const kk = Math.max(0.3, k - 0.06); tx = car.x + (tx - car.x) * kk; tz = car.z + (tz - car.z) * kk; if (ST.cam < 2) ty -= pendQ * (1 - kk); }
    }
  }
  let s = 1 - Math.exp(-rate * dt);
  if (intSnap) { intSnap = false; s = 1; }   // uscito da un negozio: stacco dietro al personaggio
  if (ST.look !== ST.lookPrev) { ST.lookPrev = ST.look; s = 1; lookOff.set(lx - (ST.mode === 'car' ? car.x : hero.x), ly - (ST.mode === 'car' ? car.yC : hero.y), lz - (ST.mode === 'car' ? car.z : hero.z)); }
  if (ST.mode === 'car' && ST.cam !== 2) {
    // smorza la posizione RELATIVA all'auto: niente ritardo che cresce con la velocità,
    // resta solo l'effetto di rotazione in curva e un minimo di elasticità
    const ox = camPos.x - car.x, oz = camPos.z - car.z;
    let nx = ox + (tx - car.x - ox) * s, nz = oz + (tz - car.z - oz) * s;
    const dmax = Math.hypot(tx - car.x, tz - car.z) + 0.6, dn = Math.hypot(nx, nz);
    if (dn > dmax) { nx *= dmax / dn; nz *= dmax / dn; if (ST.cam < 2 && dn > dmax + 0.3) { const l = car.yC + lookOff.y; camPos.y = l + (camPos.y - l) * (dmax + 4) / (dn + 4); } }   // (gt63) accorciata di colpo da un muro: si avvicina lungo lo sguardo, l'inclinazione non scatta
    camPos.x = car.x + nx; camPos.z = car.z + nz; if (ST.cam < 2 && !car.air) camPos.y += clamp(camG * car.u, -12, 12) * dt * (camG < 0 ? 0.5 : 1); camPos.y += (ty - camPos.y) * Math.min(1, s * 1.5);   // (gt63) la discesa costante non la lascia indietro
  } else { camPos.x += (tx - camPos.x) * s; camPos.z += (tz - camPos.z) * s; camPos.y += (ty - camPos.y) * s; }
  const by = ST.mode === 'car' ? car.y + 3 : 1e9, gmin = Math.max(world.surfaceAt(camPos.x, camPos.z, Math.min(camPos.y, ST.mode === 'car' ? by - 2 : Math.max(ty, hero.y + 1)), 1.61) + 0.6, 0.3);   // (gt60) by - 2: sotto un cavalcavia basso non salta sull'impalcato; (gt72) scendendo da un camion in galleria la camera, alta, finiva sul monte
  if (camPos.y > by + 8 && camPos.y > ty + 3) camPos.y = Math.max(ty, gmin);   // rimasta sul monte mentre l'auto è in galleria (rimessa in strada, partita caricata lì): torna subito giù
  if (camPos.y < gmin) camPos.y = gmin;   // mai sotto il terreno né sotto il mare
  if (!(ST.cam === 2 && ST.mode === 'car') && !(ST.fcam === 3 && ST.mode === 'foot')) { const top = ceilAt(camPos.x, camPos.z, (ST.mode === 'car' ? car.y : hero.y)) - 0.45; if (camPos.y > top) camPos.y = Math.max(gmin, top); }
  { // anche il punto guardato è smorzato rispetto all'auto (o al pedone), non nel mondo
    const k = Math.min(1, s * 2), b = ST.mode === 'car' ? car : hero, by_ = ST.mode === 'car' ? car.yC : hero.y;   // in auto segue la scocca sulle molle, non la strada (gt60)
    lookOff.x += (lx - b.x - lookOff.x) * k; lookOff.y += (ly - by_ - lookOff.y) * k; lookOff.z += (lz - b.z - lookOff.z) * k;
    camLook.set(b.x + lookOff.x, by_ + lookOff.y, b.z + lookOff.z); }
  if ((ST.cam === 2 && ST.mode === 'car') || (ST.fcam === 3 && ST.mode === 'foot')) { camPos.set(tx, ty, tz); camLook.set(lx, ly, lz); }
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (ST.mode === 'foot') HERO.visible = ST.fcam !== 3 && Math.hypot(camPos.x - hero.x, camPos.z - hero.z) > 0.85;
  const fov = ST.mode === 'car' ? (ST.cam === 2 ? 62 : 56) + Math.min(car.speed, 55) * 0.13 + 8 * (car.nosF || 0) : 60 - (ST.fcam === 3 ? 14 : 6) * ST.aimK + (CALM ? 0 : 7 * clamp((hero.speed - 6) / 3, 0, 1));   // allo scatto a piedi si allarga un po' (gt60); in auto max +7° con la velocità; mirando a piedi un po' più stretto
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
}

// ---------------- a piedi
let stepPh = 0, quayT = -99;
// (gt63) in caduta libera e sotto la vela: la levetta (o WASD, o il controller) guida, F o Spazio aprono, il resto è guardarsi intorno. Le pose
// sono in js/lancio.js (hero.lancio); APPESO e CADUTA servono al corpo di prima, quando quello nuovo non c'è
const APPESO = { seat: 0.95, lean: 0.06, arm: 2.75, el: 0.4, thigh: 0.62, knee: 0.5 }, CADUTA = { seat: 0.95, lean: 1.4, arm: 2.1, el: 0.8, thigh: -0.3, knee: 0.9 };
function updatePara(dt) {
  const pad = readPad(); let x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + touch.joyX, y = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - touch.joyY, apri = jumpQ || !!touch.jump; touch.jump = 0;
  if (pad) {
    x += pad.lx; y -= pad.ly; if (pad.premuto('apri')) apri = true; if (pad.gx || pad.gy) { ST.fyaw -= pad.gx * dt * 3.2; ST.fpitch = clamp(ST.fpitch + pad.gy * dt * 2.2, -1.3, 1.45); ST.lookT = 3; }
    if (VOL.para.fase) { const a = pad.forza('frenoSx'), b = pad.forza('frenoDx'); x = clamp(x + (b - a) * 0.8, -1, 1); y = clamp(y - Math.min(a, b), -1, 1); }   // i due freni della vela: uno solo gira, tutti e due rallentano
  }
  ST.look = K.KeyV || K.KeyB || touch.back || (pad && pad.tenuto('dietro')) ? 1 : 0; if (apri) VOL.apri();
  if (pad && pad.premuto('ali')) SFIDE.tuta.tasto();
  const f = VOL.scende(dt, x, y); if (f) SFIDE.atterrato({ ...f, x: hero.x, y: hero.y, z: hero.z, morto: LIFE.dead, ali: SFIDE.tuta.volo, quota: VOL.para.sA, da: VOL.para.da }, actState());   // (gt71) prima di tutto il resto: anche chi si schianta è arrivato
  if (LIFE.dead && !f) { hero.ride = null; return; }
  hero.ride = f ? null : VOL.para.fase ? APPESO : CADUTA; if (VOL.para.sacca && VOL.para.sacca.parent !== HM.J.chest) HM.J.chest.add(VOL.para.sacca);
  jumpQ = fireQ = MS.q = false; ARM.idle(); hero.guard = 0; hero.flinch = 0; hero.strafe = 0; hero.atk = null; HM.pose(hero, dt); HERO.position.set(hero.x, hero.y, hero.z); HERO.rotation.set(0, hero.a, 0); HERO.visible = ST.fcam !== 3;
}
// ---------------- armi (js/weapons.js): bersagli, colpi a segno, interfaccia
const NOPEDS = [], ARMC = { hero: null, aim: false, fire: false, firePress: false, next: 0, reload: false, melee: false, can: false, first: false, free: false, cy: 0, cp: 0, cam: null, peds: null, extra: [], boxes: [], show: true, speed: 0, eye: null }, _cd = new THREE.Vector3();
// bersagli extra (contratto C1): funzioni (list, hero) => void che a ogni fotogramma aggiungono a ARMC.extra chi si può mirare,
// colpire e minacciare oltre alla folla (piloti dei mezzi a due ruote, commessi…). Un bersaglio ha x, y, z (piedi), h, a, hp, dead,
// gone, rag, mode, inCar: false, by, kind e i metodi hit(dmg, nx, nz, how, push) -> { dead, was } (how: 'shot' | 'punch' | 'kick' |
// 'bat') e, facoltativo, menace(hero, aimT, dt), chiamato a ogni fotogramma mentre lo si tiene sotto mira (agganciato, o nel mirino
// in prima persona) con un'arma da fuoco alzata; aimT: da quanti secondi. Ogni fornitore dà a ogni fotogramma lo STESSO oggetto per
// lo stesso bersaglio (la mira tiene il riferimento e ne segue x, y, z); quando sparisce lo segna gone = true o smette di darlo: un
// bersaglio extra che non è più nella lista viene lasciato (si riaggancia il prossimo)
const TGT = [(L) => HEIST.targets(L), (L, h) => { if (!INT.st) OCC.riderTargets(L, h); }];   // chi è nel negozio in cui sei (js/heist.js); fuori, i piloti di scooter, moto e bici del traffico (js/occupants.js, C2)
const FI = { prev: false };   // stato precedente di SPARA
let pugnoQ = 0;   // pugno chiesto col suo tasto avendo un'arma da tiro (gt66)
let alarmCD = 0;
const vehH = (V) => (V.big ? 3.0 : V.two ? 1.25 : 1.5);
// i veicoli vicini a (cx, cz) come scatole orientate (la mia auto sempre), in B
// parked: anche le auto in sosta (bersagli per le armi contro i veicoli; i colpi le trovano già fra gli ingombri del mondo)
const _pk = [], _pks = new Set();
function shotBoxes(B = ARMC.boxes, cx = hero.x, cz = hero.z, R = 60, parked = false) {
  B.length = 0;
  if (parked) {
    _pk.length = 0; _pks.clear(); world.nearColliders(cx, cz, Math.min(R, 50), _pk);
    for (const q of _pk) {
      const it = q.b && q.b.car && !q.b.dead && q.b.item; if (!it || it._gone || _pks.has(it)) continue; _pks.add(it);
      const V = VEHICLES[it._v]; B.push({ x: it[0], z: it[1], y: it._y ?? world.surfaceAt(it[0], it[1]), yaw: it[2], L: V.L, W: V.W, H: vehH(V), kind: 'parked', ref: it });
    }
  }
  { const v = VEHICLES[NOW.veh]; B.push({ x: car.x, z: car.z, y: car.y, yaw: car.yaw, L: v.L, W: car.rib ? car.rib.W : v.W, H: car.rib ? car.rib.alto : vehH(v), kind: 'mine' }); }
  for (const o of LEFT) if (Math.abs(o.x - cx) < R && Math.abs(o.z - cz) < R) B.push({ x: o.x, z: o.z, y: o.y, yaw: o.yaw, L: o.L, W: o.W, H: o.rib ? o.rib.alto : vehH(VEHICLES[o.M.veh]), kind: 'left', ref: o });
  for (const c of traffic.cars) if (!c.dead && Math.abs(c.x - cx) < R && Math.abs(c.z - cz) < R) B.push({ x: c.x, z: c.z, y: c.y, yaw: c.yaw, L: c.L, W: c.W, H: c.rib ? c.rib.alto : vehH(VEHICLES[c.k]), kind: 'traffic', ref: c });
  return B;
}
// danno a un veicolo (b: { kind: 'mine' | 'left' | 'traffic', ref }): amount ammacca (sotto 6 niente ammaccature), loss toglie salute
function vehicleHurt(b, x, z, nx, nz, amount, loss) {
  if (b.kind === 'mine') { if (!NOW.dead) hurtMe(x, z, nx, nz, amount, 0, loss); return; }
  if (b.kind === 'left') { const o = b.ref; if (!o.M.dead) hurtModel(o.M, o.x, o.z, o.yaw, x, z, nx, nz, amount, 0, 0, 0, loss); return; }
  if (!b.ref.wreck) hurtTraffic(b.ref, x, z, nx, nz, amount, 0, loss);
}
const vehOf = (b) => VEHICLES[b.kind === 'mine' ? NOW.veh : b.kind === 'left' ? b.ref.M.veh : b.ref.k];
// il veicolo prende fuoco; soon: scoppia fra un attimo (colpito in pieno da un razzo o da una granata)
function setAblaze(b, x, z, soon) {
  vehicleHurt(b, x, z, 0, 0, 1, 0.01);
  const D = b.kind === 'mine' ? NOW.dmg : b.kind === 'left' ? b.ref.M.dmg : b.ref.dmg; if (!D || D.dead) return;
  D.hp = Math.min(D.hp, HP.FIRE - 1); if (b.kind === 'traffic') b.ref.hp = D.hp;
  if (soon) D.fireT = Math.max(D.fireT, 6.2 - Math.random() * 0.4); else if (D.fireT < 0) D.fireT = 0;
}
// un colpo su un veicolo: salute tolta (dmg, i mezzi pesanti reggono di più), niente ammaccature; chi guida un'auto lenta scende e scappa
function vehicleShot(b, x, z, dx, dz, dmg, amount = 5) {
  if (b.kind !== 'traffic') { vehicleHurt(b, x, z, dx, dz, amount, dmg * robust(vehOf(b))); return; }
  const c = b.ref; if (c.wreck) return;
  hurtTraffic(c, x, z, dx, dz, amount, 0, dmg * robust(VEHICLES[c.k]));
  if (c.two && !c.fallen) bikeDown(c);
  else if (!c.fled && !c.two) { if (Math.abs(c.v || 0) < 5 && !c.fear && Math.random() < 0.1) { traffic.freeze(c); c.stall = true; c.fled = true; c.fearAt = [hero.x, hero.z]; flee(c); } else traffic.spavento(c, hero.x, hero.z, true); }   // (gt60) quasi sempre schiaccia e scappa con l'auto
}
// ---- i vetri e i colpi: un raggio contro le facce vere di un veicolo vicino (js/damage.js, rayCar) in coordinate del mondo. null: chi non
// ha vetri (moto, barche) resta una scatola. b: { kind, ref, x, y, z, yaw } come da shotBoxes
const _rm = new THREE.Matrix4(), _ri = new THREE.Matrix4(), _ro = new THREE.Vector3(), _rd = new THREE.Vector3(), _re = new THREE.Euler(0, 0, 0, 'YXZ'), _rq = new THREE.Quaternion(), _r1 = new THREE.Vector3(1, 1, 1), NOHIT = [];
ARM.ray = (b, ox, oy, oz, dx, dy, dz, R) => {
  const veh = b.kind === 'mine' ? NOW.veh : b.kind === 'left' ? b.ref.M.veh : b.kind === 'parked' ? b.ref._v : b.ref.k, v = VEHICLES[veh]; if (v.two || v.boat || v.plane) return null;
  const cx = b.x - ox, cy = b.y + 0.9 - oy, cz = b.z - oz, t = cx * dx + cy * dy + cz * dz, r = v.L / 2 + 0.7; if (t < -r || t > R + r || cx * cx + cy * cy + cz * cz - t * t > r * r) return NOHIT;   // passa lontano
  const M = b.kind === 'mine' ? NOW : b.kind === 'left' ? b.ref.M : b.kind === 'traffic' ? b.ref.own : null; let D = null;
  if (M) { M.group.updateMatrix(); _rm.copy(M.group.matrix); D = M.dmg; if (v.hero && !(D && D.ready)) { D = dmgOf(M); D.prep(); } }
  else if (b.kind === 'traffic') { CABS.mat(b.ref).decompose(_ro, _rq, _rd); _rm.compose(_ro, _rq, _r1); }
  else { _re.set(0, b.yaw, 0); _rm.compose(_ro.set(b.x, b.ref._y ?? b.y, b.z), _rq.setFromEuler(_re), _r1); }
  _ri.copy(_rm).invert(); _ro.set(ox, oy, oz).applyMatrix4(_ri); _rd.set(dx, dy, dz).transformDirection(_ri);
  return rayCar(veh, D, _ro.x, _ro.y, _ro.z, _rd.x, _rd.y, _rd.z, R);
};
// un colpo ha attraversato un vetro: va in pezzi (il parabrezza prima si incrina). L'auto del traffico prende il suo modello, quella in
// sosta diventa un veicolo vero
function shotPane(q, dx, dz) {
  let M = null, yaw = 0; const b = q.b;
  if (b.kind === 'parked') { const o = b.ref._gone ? LEFT.find((l) => l.from === b.ref) : looseParked(b.col.b); if (!o) return; o.from = b.ref; M = o.M; yaw = o.yaw; }
  else if (b.kind === 'traffic') { const c = b.ref; if (c.dead || c.wreck) return; M = traffic.promote(c, true); yaw = c.yaw; if (!M.group.userData.placed) { M.group.position.set(c.x, c.y, c.z); M.group.rotation.set(0, yaw, 0); M.group.userData.placed = true; } c.dmg = dmgOf(M); c.hp = c.dmg.hp; }
  else { M = b.kind === 'mine' ? NOW : b.ref.M; yaw = b.kind === 'mine' ? car.yaw : b.ref.yaw; }
  if (M.dead) return; const s = Math.sin(yaw), c = Math.cos(yaw);
  dmgOf(M).shotGlass(q.pane, (dx * c - dz * s) * 1.6, (dx * s + dz * c) * 1.6, q.qui);
}
function applyShots(ev) {
  for (const e of ev) {
    if (e.t === 'shot') {
      const A = ARMS[e.k]; G.st.shots = (G.st.shots || 0) + 1; audio.gun(e.k, 1); PAD.evento('sparo', e.k); FX3.muzzle(e.x, e.y, e.z, e.k === 'shotgun' ? 1.4 : 1);
      if (alarmCD <= 0) { if (INT.shown) HEIST.panic(); else { crowd.alarm(hero.x, hero.z, A.loud, 0.95, true); traffic.alarm(hero.x, hero.z, A.loud, 0.85); } alarmCD = 0.3; }
      let ping = 0, flesh = 0;
      for (const H of e.hits) {
        const hl = Math.hypot(H.dx, H.dz) || 1, nx = H.dx / hl, nz = H.dz / hl;
        if (H.thru) for (const q of H.thru) shotPane(q, nx, nz);
        if (H.kind === 'ped') {
          const r = H.ref.hit ? H.ref.hit(H.dmg, nx, nz, 'shot', A.push) : crowd.shot(H.ref, hero, H.dmg, nx, nz, A.push); FX3.blood(H.x, H.y, H.z, nx, nz); flesh++;
          if (r && r.dead && !r.was) G.st.downed = (G.st.downed || 0) + 1;
        } else if (H.kind === 'veh') {
          const r = H.ref.kind === 'traffic' ? OCC.cabinShot(H.ref.ref, H.x, H.y, H.z, H.dmg) : null;   // attraverso i vetri: l'autista
          if (r) { FX3.blood(H.x, H.y, H.z, nx, nz); flesh++; if (r === 'dead') G.st.downed = (G.st.downed || 0) + 1; }
          vehicleShot(H.ref, H.x, H.z, nx, nz, A.car); FX3.sparks(H.x, H.y, H.z, 2); ping++; }
        else if (H.kind === 'parked') { const o = looseParked(H.ref.b); if (o) vehicleShot({ kind: 'left', ref: o }, H.x, H.z, nx, nz, A.car); FX3.sparks(H.x, H.y, H.z, 2); ping++; }
        else if (H.kind) { FX3.dust(H.x - H.dx * 0.06, H.y - H.dy * 0.06, H.z - H.dz * 0.06, -nx, -nz, e.k === 'shotgun' ? 1 : 3); if (Math.random() < 0.25) FX3.sparks(H.x, H.y, H.z, 2); }
      }
      if (ping) audio.ping(Math.min(1, 0.5 + ping * 0.15)); if (flesh) audio.punch(0.35);
      help.tip('mira', isTouch ? 'Chi è agganciato ha il triangolo sopra la testa (verde, poi rosso). Mirando, ARMA passa al bersaglio successivo; senza nessuno agganciato si spara dove sta il mirino.' : 'Chi è agganciato ha il triangolo sopra la testa (verde, poi rosso). Mirando, Q o la rotella passano al bersaglio successivo; senza nessuno agganciato si spara dove sta il mirino. In prima persona (C) si spara dove si guarda.', 10);
    } else if (e.t === 'throw') { EX.throwIt(e.k, e.x, e.y, e.z, e.vx, e.vy, e.vz); audio.whoosh(1.2); G.st.blasts = (G.st.blasts || 0) + 1; }
    else if (e.t === 'rocket') {
      EX.rocket(e.x, e.y, e.z, e.dx, e.dy, e.dz, e.sx, e.sy, e.sz); audio.rocket(1); FX3.backblast(e.bx, e.by, e.bz, e.dx, e.dz); FX3.muzzle(e.x, e.y, e.z, 1.8);
      crowd.alarm(hero.x, hero.z, ARMS.rocket.loud, 0.95, true); traffic.alarm(hero.x, hero.z, ARMS.rocket.loud, 0.9); G.st.blasts = (G.st.blasts || 0) + 1; ST.shake = Math.max(ST.shake || 0, 0.2);
    }
    else if (e.t === 'reload') audio.reload(e.k);
    else if (e.t === 'pump') audio.pump();
    else if (e.t === 'dry') audio.click(1, 2600);
    else if (e.t === 'out') flash(ARMS[e.k].out || 'Colpi finiti: ' + ARMS[e.k].n.toLowerCase());
  }
}
// ---- esplosivi (js/explosives.js): scoppi, molotov che si rompono, fuoco a terra, chi brucia
const EXC = { peds: null, boxes: [], cam: null };
const volAt = (x, z, R = 70) => clamp(1 - Math.hypot(x - camPos.x, z - camPos.z) / R, 0, 1) ** 2;
function updateExplosives(dt) {
  EXC.peds = crowd.peds; EXC.cam = camPos; shotBoxes(EXC.boxes, camPos.x, camPos.z, 130);
  EX.update(dt, EXC);
  for (const e of EX.events) {
    if (e.t === 'boom') explodeAt(e.x, e.y, e.z, null, { k: e.k, hit: e.hit });
    else if (e.t === 'break') molotovAt(e);
    else if (e.t === 'bounce') audio.click(clamp(e.v / 8, 0.25, 0.9) * volAt(e.x, e.z, 50), 800 + Math.random() * 500);
  }
  if (EX.fires.length) updateFires(dt);
  updateBurning(dt);
}
// una molotov si rompe: vetri, fiammata, fuoco a terra; il veicolo o la persona colpiti in pieno prendono fuoco subito
function molotovAt(e) {
  const v = volAt(e.x, e.z, 90); audio.glass(v); audio.ignite(v);
  const H = e.hit || {};
  if (H.kind === 'veh') setAblaze(H.ref, e.x, e.z, false);
  else if (H.kind === 'parked') { const o = looseParked(H.ref.b); if (o) setAblaze({ kind: 'left', ref: o }, e.x, e.z, false); }
  else if (H.kind === 'ped') crowd.ignite(H.ref);
  EX.fireAt(e.x, e.y, e.z); crowd.alarm(e.x, e.z, 25, 0.9, true); traffic.alarm(e.x, e.z, 28, 0.8);
}
// nel fuoco: le persone prendono fuoco, le auto in sosta si smuovono, i veicoli perdono salute e, se ci restano, si incendiano
function updateFires(dt) {
  for (const f of EX.fires) {
    for (const p of crowd.peds) if (!(p.burn > 0) && !p.inCar && !p.gone && Math.abs(p.x - f.x) < f.r + 0.3 && Math.hypot(p.x - f.x, p.z - f.z) < f.r + 0.25 && Math.abs(p.y - f.y) < 1.5) crowd.ignite(p);
    if (ST.mode === 'foot' && !LIFE.dead && !hero.swim && Math.hypot(hero.x - f.x, hero.z - f.z) < f.r + 0.2 && Math.abs(hero.y - f.y) < 1.5) hero.burn = Math.max(hero.burn || 0, 2);
    near.length = 0; world.nearColliders(f.x, f.z, f.r + 2.5, near);
    for (const q of near) if (q.b && !q.b.dead && q.b.car && q.c && Math.hypot(q.c[0] - f.x, q.c[1] - f.z) < f.r + q.c[2]) looseParked(q.b);
    for (const b of EXC.boxes) {
      if (Math.abs(b.y - f.y) > 2 || boxGap(b, f.x, f.z) > f.r * 0.9) continue;
      vehicleHurt(b, f.x, f.z, 0, 0, 1, 110 * dt);
      const r = b.kind === 'mine' ? car : b.ref; r.heat = (r.heat || 0) + dt; if (r.heat > 1.5) setAblaze(b, f.x, f.z, false);   // fermo nelle fiamme: prende fuoco
    }
  }
}
// chi brucia: fiamme addosso; io perdo salute finché non mi spengo (in acqua subito)
function updateBurning(dt) {
  for (const p of crowd.peds) {
    if (!(p.burn > 0) || p.gone || Math.abs(p.x - camPos.x) > 90 || Math.abs(p.z - camPos.z) > 90) continue;
    p.fem = (p.fem || 0) + dt;
    while (p.fem > 0.035) {
      p.fem -= 0.035;
      if (p.rag) FX3.flame(p.x + (Math.random() - 0.5) * 0.9, (p.by ?? p.y + 0.3) - 0.15, p.z + (Math.random() - 0.5) * 0.9, 0.75);
      else FX3.flame(p.x, p.y + 0.25 + Math.random() * 1.3 * (p.h || 1), p.z, 0.65, Math.sin(p.a) * (p.speed || 0), Math.cos(p.a) * (p.speed || 0));
    }
  }
  if (!(hero.burn > 0)) return;
  if (ST.mode !== 'foot' || hero.swim || LIFE.dead) { hero.burn = 0; return; }
  hero.burn -= dt; hurtHero(16 * dt, 'fire');
  hero.fem = (hero.fem || 0) + dt; while (hero.fem > 0.03) { hero.fem -= 0.03; FX3.flame(hero.x, hero.y + 0.25 + Math.random() * 1.4, hero.z, 0.65, hero.vx, hero.vz); }
  FX3.fireLight(hero.x, hero.y, hero.z, 0.7);
  help.tip('brucia', 'Stai bruciando: allontanati dalle fiamme e aspetta che si spengano (in acqua si spengono subito).', 6);
}
// la mazza contro un veicolo davanti: ad altezza spalle, se lì c'è un vetro va in pezzi (il parabrezza prima si incrina); se no
// un'ammaccatura e un po' di salute
function batHit(b, px, pz, fx, fz) {
  let glass = false;
  for (const h of [1.35, 1.18, 1.02]) { const L = ARM.ray(b, hero.x, hero.y + h, hero.z, fx, 0, fz, 1.9), q = L && L.find((e) => !e.back); if (q && q.glass) { shotPane({ b, pane: q.pane, qui: q.qui }, fx, fz); glass = true; break; } }
  vehicleShot(b, px, pz, fx, fz, 8, glass ? 5 : 45); audio.smash(glass ? 7 : 4, 0.16); crowd.alarm(hero.x, hero.z, 14, 0.4);
}
function batVehicle() {
  const fx = Math.sin(hero.a), fz = Math.cos(hero.a), px = hero.x + fx * 1.2, pz = hero.z + fz * 1.2;
  for (const b of shotBoxes()) {
    if (Math.abs(b.y - hero.y) > 1.6) continue;
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = px - b.x, dz = pz - b.z;
    if (Math.abs(dx * s + dz * c) > b.L / 2 + 0.35 || Math.abs(dx * c - dz * s) > b.W / 2 + 0.35) continue;
    batHit(b, px, pz, fx, fz); return;
  }
  for (const c of world.nearColliders(px, pz, 2)) {   // un'auto in sosta: la si smuove e diventa un veicolo lasciato
    if (!c.c || !c.b || !c.b.car || c.b.dead || Math.hypot(c.c[0] - px, c.c[1] - pz) > c.c[2] + 0.35) continue;
    const o = looseParked(c.b); if (!o) continue;
    batHit({ kind: 'left', ref: o, x: o.x, z: o.z, y: o.y, yaw: o.yaw }, px, pz, fx, fz); return;
  }
}
// riquadro dell'arma (sotto la salute) e icona sul pulsante; mirino in prima persona
// mirino: in prima persona con un'arma da tiro, e in terza mirando senza nessuno agganciato (mira libera). ⌖ MIRA solo con un'arma da tiro
let armShown = ''; const armIco = (k) => (k === 'fist' ? icona('pugno') : ICON[k]);
function updateArmsHud() {
  const k = ARM.cur, any = ORDER.some((q) => q !== 'fist' && ARM.has(q)), am = ARM.ammo(), foot = ST.mode === 'foot' && !LIFE.dead, gun = ARM.gun();
  const fp = foot && ST.fcam === 3 && gun, tp = foot && !fp && ARM.free && ARM.aim > 0.5, ai = foot && gun;
  if (!ai && (TAIM.on || touch.aim)) aimOff();   // niente più arma da tiro: la mira al tocco si spegne
  const key = k + '|' + am + '|' + any + '|' + fp + '|' + tp + '|' + ai;
  if (key === armShown) return; armShown = key;
  $('#weap').classList.toggle('none', !any); $('#bArma').classList.toggle('none', !any); $('#wIco').innerHTML = armIco(k); $('#wAmmo').textContent = am; $('#weap').classList.toggle('empty', gun && ARM.clip[k] === 0);
  if ($('#bAtk').dataset.k !== k) { $('#bAtk').dataset.k = k; $('#bAtk').innerHTML = armIco(k); }   // solo cambiando arma: rifare l'icona sotto un dito premuto ne perde il rilascio
  $('#bAtk').title = k === 'fist' ? 'Pugni (tieni premuto: sinistro, destro e calcio)' : k === 'bat' ? 'Mazza (tieni premuto per colpire ancora)' : ARMS[k].throw ? 'Lancia (un tocco, un lancio)' : 'Spara (un tocco, un colpo; tieni premuto: alla cadenza dell\'arma)';
  $('#bAim').classList.toggle('none', !ai);
  document.body.classList.toggle('aimfp', fp); document.body.classList.toggle('aimtp', tp);
}
function updateFoot(dt) {
  if (VOL.para.on) { updatePara(dt); return; }   // (gt59 velivoli)
  let mx = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0) + touch.joyX;
  let mz = ((K.KeyW || K.ArrowUp) ? 1 : 0) - ((K.KeyS || K.ArrowDown) ? 1 : 0) - touch.joyY;
  let sprint = !!(K.ShiftLeft || K.ShiftRight || touch.run), jump = jumpQ || !!touch.jump; jumpQ = false; touch.jump = 0;
  const pad = readPad();
  if (pad) {
    mx += pad.lx; mz -= pad.ly; sprint = sprint || pad.tenuto('scatto'); if (pad.premuto('salta')) jump = true;
    if ((pad.gx || pad.gy) && ARM.aiming && ARM.gun() && ST.fcam < 2) { AIMD.y -= pad.gx * dt * 2.7; AIMD.p += pad.gy * dt * 1.6; }   // mirando la levetta destra sposta la mira
    else if (pad.gx || pad.gy) { ST.fyaw -= pad.gx * dt * 3.1; ST.fpitch = clamp(ST.fpitch + pad.gy * dt * 1.8, -0.3, 1.35); ST.lookT = 3; }
  }
  // armi e mani. MIRA: tasto destro, Z, il controller, ⌖ al tocco. SPARA (o pugni): tasto sinistro, E, il controller, il pulsante dell'arma al tocco;
  // una pressione = un colpo (o un pugno), tenuto = alla cadenza dell'arma (o la combinazione di pugni)
  const gun = ARM.gun();
  let aim = !!(K.KeyZ || MS.r || touch.aim || TAIM.on || (pad && pad.tenuto('mira'))); ST.mira = aim;   // ST.mira: col controller mirando cambiano i tasti (js/pad.js)
  if (MS.st === 'wait' && performance.now() - MS.t0 > 180) { MS.st = 'fire'; MS.q = true; }   // tenuto fermo: è un colpo, non un trascinamento
  const kf = !!(K.KeyE || touch.atk || (pad && (pad.tenuto('spara') || (!gun && pad.tenuto('colpisci')))));
  let fire = kf || (MS.l && MS.st === 'fire'), press = (kf && !FI.prev) || MS.q || fireQ; FI.prev = kf; MS.q = false; fireQ = false;
  if (pad) {   // cambio d'arma e di bersaglio, ricarica; fondina, cambio rapido e ruota stanno in js/padgioco.js
    if (pad.premuto('armaBers')) nextArm(1); if (pad.premuto('armaSucc')) ARM.next(1); if (pad.premuto('armaPrec')) ARM.next(-1); if (pad.premuto('ricarica') && ARM.firearm()) reloadQ = true;
    if (gun && ST.fcam !== 3) { if (pad.premuto('bersDx')) nextT = 1; if (pad.premuto('bersSx')) nextT = -1; }
    if (gun && pad.premuto('colpisci')) pugnoQ = 0.35;   // con un'arma da tiro addosso il tasto dei pugni tira lo stesso un pugno
  }
  pugnoQ = Math.max(0, pugnoQ - dt); if (gun && (hero.atk || pugnoQ > 0)) { aim = fire = press = false; if (LIFE.dead || MENU.open || INT.busy) pugnoQ = 0; }
  if (aim && gun && MENU.open && INT.st === 'inside' && ARM.firearm()) { INT.keep = true; MENU.hide(); }   // al bancone si punta l'arma: il menu si chiude
  if (LIFE.dead || MENU.open || INT.busy) { mx = mz = 0; sprint = jump = aim = fire = press = false; nextT = 0; reloadQ = false; }   // al bancone o durante lo stacco si sta fermi
  const inside = INT.shown;
  if (inside && (ARMS[ARM.cur].throw || ARMS[ARM.cur].rocket) && (fire || press)) { if (press) flash('Non qui'); fire = press = false; }   // in negozio niente esplosivi
  if (hero.atk) { sprint = jump = false; if (!hero.atk.corsa) { mx *= 0.25; mz *= 0.25; } }   // mentre si colpisce si sta quasi fermi; di corsa (gt63) si continua a correre, dallo scatto si scende alla corsa
  if (gun && (aim || fire || ARM.aim > 0.5)) { mx *= 0.45; mz *= 0.45; sprint = false; }   // mirando si cammina piano (anche all'indietro e di lato)
  else if (!gun && aim) { mx *= 0.65; mz *= 0.65; sprint = false; }   // in guardia
  ST.look = (K.KeyV || K.KeyB || touch.back || (pad && pad.tenuto('dietro'))) ? 1 : 0;
  const L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; }
  const ca = ST.fyaw, fx = Math.sin(ca), fz = Math.cos(ca), rx = -fz, rz = fx;
  // i veicoli sono solidi: la mia auto e il traffico (dentro un negozio non ce ne sono)
  if (inside) hero.boxes.length = 0; else vehBoxes(hero.boxes);
  if (BOARD.on && BOARD.foot(dt, L > 0.3 || jump || press)) return;   // salire, scendere, rubare (js/board.js): la clip guida il personaggio
  if (hero.pk.on || hero.rot.on) { aim = fire = press = false; ARM.idle(); }   // parkour (gt60) e rotolata a terra (gt63): l'arma sta nella fondina
  if (CAPO.occupato(L > 0.3 || jump || press)) { mx = mz = 0; sprint = jump = aim = fire = press = false; }   // (gt72) spingendo un'auto rovesciata
  if (BOARD.on) aim = fire = false;   // andando alla portiera l'arma resta nella fondina (muoversi, saltare o colpire annulla)
  nearCarT -= dt; if (nearCarT <= 0 && !inside) { nearCarT = 0.25; const t = NEAR = vehicleNearHero(); if (t && t.kind !== 'own') help.tip('steal', isTouch ? 'Puoi salire su qualunque veicolo: avvicinati e tocca SALI. Ognuno va a modo suo.' : 'Puoi salire su qualunque veicolo: avvicinati e premi F. Ognuno va a modo suo.', 7); }
  if (!inside) vehicleHits();
  const wi = BOARD.inp || VOL.corsa(dt, L) || { mx: fx * mz + rx * mx, mz: fz * mz + rz * mx, sprint, walk: !!K.AltLeft, jump, pk: aim ? 0 : 1 };   // mirando (o in guardia) il salto è un salto
  if (hero.atk && hero.atk.tg && !hero.atk.fatto && ST.fcam !== 3 && L > 0.3) {   // colpo in corsa: la strada piega un poco verso il bersaglio
    const p = hero.atk.tg, dx = p.x - hero.x, dz = p.z - hero.z, d = Math.hypot(dx, dz) || 1, l = Math.hypot(wi.mx, wi.mz) || 1; if ((dx * wi.mx + dz * wi.mz) / (d * l) > 0.7) { wi.mx += (dx / d * l - wi.mx) * 0.65; wi.mz += (dz / d * l - wi.mz) * 0.65; const k = l / (Math.hypot(wi.mx, wi.mz) || 1); wi.mx *= k; wi.mz *= k; }
  }
  hero.wx = wi.mx; hero.wz = wi.mz;   // dove si vuole andare (le porte dei negozi lo guardano: contro un muro la velocità è zero)
  hero.update(dt, wi);
  if (ST.fcam === 3 && !LIFE.dead && !hero.pk.on && !hero.rot.on) { hero.a = ST.fyaw; hero.fisso = 2; }   // in prima persona il corpo guarda dove guardi
  // armi: la mira gira il personaggio verso il bersaglio (prima della posa), i colpi partono dalla canna (dopo)
  if (press && !gun) meleeQ = 0.35; else meleeQ = Math.max(0, meleeQ - dt);
  // la mira spostata a mano: agganciati tira via dal bersaglio (lo decide js/weapons.js), liberi gira la camera, che è il mirino
  ARMC.look = null;
  if (AIMD.y || AIMD.p) {
    if (gun && aim && ARM.lock && ST.fcam < 2) ARMC.look = { y: AIMD.y, p: AIMD.p };
    else if (gun && aim && ST.fcam < 2) { ST.fyaw += AIMD.y; ST.fpitch = clamp(ST.fpitch + AIMD.p, -0.3, 1.35); ST.lookT = 3; }
    AIMD.y = AIMD.p = 0;
  }
  camera.getWorldDirection(_cd); ARMC.hero = hero; ARMC.aim = aim; ARMC.fire = fire; ARMC.firePress = press; ARMC.next = nextT; nextT = 0; ARMC.reload = reloadQ; reloadQ = false;
  ARMC.melee = !!hero.atk || (!gun && (fire || meleeQ > 0)); ARMC.first = ST.fcam === 3; ARMC.free = ST.fcam < 2; ARMC.cy = Math.atan2(_cd.x, _cd.z); ARMC.cp = Math.asin(clamp(_cd.y, -1, 1)); ARMC.cam = camera.position;
  ARMC.can = !LIFE.dead && !hero.rot.on && !hero.swim && hero.ground && !(hero.down > 0) && hero.stun <= 0.05 && !INT.busy; ARMC.peds = inside ? NOPEDS : crowd.peds; ARMC.show = HERO.visible; ARMC.speed = hero.speed;
  ARMC.extra.length = 0; for (const f of TGT) f(ARMC.extra, hero);   // bersagli extra (C1)
  if (!gun && aim && ARMC.can && !hero.atk) {   // MIRA a mani nude o con la mazza: in guardia, girati verso chi è più vicino davanti
    hero.guard = ARM.cur === 'bat' ? 0 : 1; const tg = ST.fcam !== 3 && meleeTarget(4, 0.2);
    if (tg) { hero.fisso = 2; let da = Math.atan2(tg.x - hero.x, tg.z - hero.z) - hero.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; hero.a += da * Math.min(1, dt * 12); }
  }
  if (gun) { if (inside) ARMC.boxes.length = 0; else shotBoxes(ARMC.boxes, hero.x, hero.z, 60, !!ARMS[ARM.cur].veh); } ARM.aimStep(dt, ARMC);
  updateMelee(dt, (!gun && (fire || meleeQ > 0)) || pugnoQ > 0);
  // rapina: un passante tenuto sotto mira con un'arma da fuoco (agganciato, o nel mirino in prima persona, da più di 0,4 s, entro
  // 12 m) alza le mani, lascia i soldi a terra e scappa (js/peds.js); i bersagli extra (commessi…) decidono da soli con menace()
  { const P = ARM.target;
    if (P && !P.veh && ARM.firearm() && ARM.aimT > 0) {
      const cT = P.held && P.held.cab ? P.held.c : P.kind === 'rider' ? P.c : null; if (cT && ARM.aimT > 0.5) traffic.spavento(cT, hero.x, hero.z, true);   // chi guida si vede puntato: scappa (gt60)
      if (P.menace) P.menace(hero, ARM.aimT, dt);
      else if (ARM.aimT > 0.4 && !P.held && Math.hypot(P.x - hero.x, P.z - hero.z) < 12 && crowd.peds.includes(P)) crowd.rob(P, hero);
    } }
  // girato verso il bersaglio (o in guardia) si cammina anche all'indietro e di lato: la posa lo sa dalla direzione del moto
  if (hero.speed > 0.25 && ((gun && ARM.aim > 0.05 && (ARM.lock || ARM.free)) || (!gun && aim))) { let da = Math.atan2(hero.vx, hero.vz) - hero.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; hero.strafe = da; } else hero.strafe = 0;
  for (const e of hero.events) {
    if (e.t === 'land') { audio.step(Math.min(2.5, 0.6 + e.v * 0.12)); if (e.v > 9.8) hurtHero(0.9 * (e.v - 9.8) ** 2, 'fall'); } else if (e.t === 'jump') { audio.step(0.5); G.st.jumps++; help.tip('parkour', 'Salta contro un muro per scavalcarlo; se è alto ti appendi al bordo: avanti ti tiri su, indietro ti lasci. I muretti, di corsa, li salti da solo.', 7); }
    else if (e.t === 'pk') { if (e.s === 'fruscio') audio.whoosh(e.k === 'capriola' ? 0.35 : 0.22); else audio.step(e.s === 'mano' ? 0.8 : 1.1); }   // parkour: mani e piedi sull'ostacolo, stoffa
    else if (e.t === 'rotola') { if (e.s === 'giro') audio.step(1.4); else if (e.s === 'su') audio.whoosh(0.3); else { audio.thud(Math.min(5, 1 + e.v * 0.18)); if (e.dmg) hurtHero(e.dmg, 'fall'); } if (e.s !== 'su' && e.v > 3) FX3.dust(hero.x, hero.y + 0.1, hero.z); }   // rotolata (js/rotola.js, gt63)
    else if (e.t === 'splash') { audio.splash(e.v); if (e.v > 1.5) for (let i = 0; i < 7; i++) FX3.spray(hero.x, 0.05, hero.z, Math.cos(i * 0.9) * 1.6, Math.sin(i * 0.9) * 1.6, Math.min(1.2, e.v * 0.14)); help.tip('swim', 'In acqua profonda nuoti. Lo scatto fa nuotare più in fretta ma consuma fiato. Si esce dalle spiagge.'); } else if (e.t === 'tired') { flash('Senza fiato'); help.tip('tired', 'La barra sottile sotto la salute è il fiato: finito quello non scatti più finché non si ricarica.'); }
    else if (e.t === 'quay' && ST.t - quayT > 12) { quayT = ST.t; flash(e.h < 2.85 ? 'Salta per aggrapparti al bordo' : 'Bordo troppo alto: nuota fino a una spiaggia o ' + (CMD.pad ? (JOY.scritta('strada', 'piedi').nota ? 'tieni premuto ' : 'premi ') + JOY.scritta('strada', 'piedi').testo : isTouch ? 'tocca «Rimetti in strada»' : 'premi R')); }
  }
  // passi: un colpetto a ogni appoggio
  if (hero.ground && hero.speed > 0.5) { const k = Math.floor(hero.ph / Math.PI); if (k !== stepPh) { stepPh = k; audio.step(hero.y < -0.15 ? 1.6 : Math.min(1, hero.speed / 6)); } }
  else if (hero.swim && hero.speed > 0.4) { const k = Math.floor(hero.ph / Math.PI); if (k !== stepPh) { stepPh = k; audio.splash(hero.crawl > 0.5 ? 1.5 : 1.2);
    if (hero.crawl > 0.5) { const q = k % 2 ? 1 : -1, c = Math.cos(hero.a), n = Math.sin(hero.a), y = seaWave(hero.x, hero.z, SEA.t)[0] + 0.03; FX3.spray(hero.x + n * 0.95 + c * q * 0.2, y, hero.z + c * 0.95 - n * q * 0.2, hero.vx * 0.5, hero.vz * 0.5, 0.65); FX3.spray(hero.x - n * 0.85, y, hero.z - c * 0.85, 0, 0, 0.6); }   // stile libero (gt63): la mano che entra e i piedi che battono
  } }
  // a terra (scoppio, investimento, morte): il corpo nuovo cade all'indietro e poi si rialza con le mosse sue
  const lying = hero.down > 0 && HM.body() ? hero.downT - hero.down : -1; hero.fallen = lying < 0 ? -1 : lying * 1.5; hero.rise = lying > 1 && hero.down < 1.05 ? 0.35 + (1.05 - hero.down) * 1.1 : -1;
  HM.pose(hero, dt); HERO.position.set(hero.x, hero.y + (hero.swim ? seaWave(hero.x, hero.z, SEA.t)[0] : 0), hero.z); HERO.rotation.set(0, hero.a, 0);   // a nuoto segue l'onda
  INT.pose(HM, HERO, dt);   // la stanza può mettere l'eroe in posa (seduto in poltrona dal parrucchiere)
  if (EAT.t > 0) {   // al bancone: il braccio alla bocca con quello che si è preso
    const u = 1 - (EAT.t -= dt) / EATT, k = smooth(0.04, 0.36, u) * (1 - smooth(0.74, 0.98, u)); sipArm(HM.J, k, EAT.it); HM.over.ra = k;
    if (EAT.n && u > 0.42) { audio.pickup('health'); flash('Salute +' + Math.round(EAT.n)); EAT.n = 0; }
    if (EAT.t <= 0) eatEnd();
  }
  if (gun) { ARMC.eye = ARMC.first ? camera.position : null; HERO.updateMatrixWorld(true); applyShots(ARM.fireStep(dt, ARMC)); } else ARM.fireStep(dt, ARMC);
  if (hero.down > 0) {   // a terra dopo uno scoppio: cade all'indietro, resta giù, si rialza
    hero.down -= dt; const T = hero.downT, e = T - hero.down, k = Math.min(1, e * 5, Math.max(0, hero.down) / 0.5);
    if (lying < 0 && !hero.rot.on) { HERO.rotateX(-Math.PI / 2 * k); HERO.position.y += 0.18 * k; } hero.stun = Math.max(hero.stun, Math.min(0.2, hero.down));
  }
  // fiato
  const sb = $('#stam'); sb.classList.toggle('show', hero.stamina < 0.995); sb.classList.toggle('low', hero.tired); sb.firstElementChild.style.width = (hero.stamina * 100).toFixed(0) + '%';
}

// ---------------- partita: statistiche, zone, aiuti, salvataggio (js/hud.js)
const help = new Help($('#help'), G), banner = new Banner($('#banner')), luogo = new Banner($('#luogo'));   // luogo (gt60): zona e veicolo, accanto alla minimappa
const _scr = $('#grandi').children, scrittaSu = () => { for (const e of _scr) if (e.classList.contains('show')) return true; return false; };
// col controller in mano i consigli dicono i suoi tasti (js/padaiuti.js), disegnati quando escono
help.tasto = (k) => { const [c, a] = k.split('_'), q = JOY.scritta(a, c); return q && q.html; };
{ const tip = help.tip.bind(help); help.tip = (id, t, secs, o) => tip(id, (CMD.pad && aiuto(JOY, id, { libero: OPT.volo === 'libero', inverti: OPT.volY === 'inv' })) || t, secs, o); }
help.max = () => (isTouch ? Math.max(90, Math.floor(clamp($('#info').clientWidth - 28, 170, 352) / 6.3) * (innerHeight < 380 ? 3.2 : 4)) : 0);   // telefono: quante lettere stanno nella colonna
// i consigli sulla guida e sulla strada aspettano che si esca dal negozio
const OUTTIPS = new Set(['start', 'steal', 'foot3', 'far', 'nav', 'officina', 'lucciola', 'garage', 'armaVicina', 'rapina', 'ambulanza', 'swim', 'botte', 'esplosivi']);   // quelli che dentro un negozio non c'entrano
const PIEDITIPS = new Set(['foot', 'pugni', 'foot3', 'steal', 'tired', 'armi', 'mira', 'botte', 'rapina']), GUIDATIPS = new Set(['start', 'cappotto', 'cappottone', 'nos', 'spunto', 'barca', 'aereo']);   // (gt58) come si cammina e si colpisce solo a piedi, come si guida solo alla guida: parlano di pulsanti che se no non ci sono
help.hold = (m) => (VOL.para.on && m.id !== 'para' && m.id !== 'caduta' && m.id !== 'tuta') || (INT.shown && OUTTIPS.has(m.id)) || (ST.mode === 'car' ? PIEDITIPS.has(m.id) || ((BOARD.on || !!car.S.volo) && m.id === 'start') || (m.id === 'officina' && isSea(NOW.veh)) : GUIDATIPS.has(m.id));   // delle officine non si parla in barca o in volo; in caduta parla anche la tuta (gt71)
let zoneT = 0, zoneNow = '', zonePre = '', saveT = 5, moneyShown = null, footSnap = 0, noSave = false, nearCarT = 0;
// ---------------- attività (gt49): gare, auto su commissione, salti e acrobazie, ceramiche nascoste
const vehState = () => { const v = VEHICLES[NOW.veh]; return { idx: NOW.veh, n: v.n, two: !!v.two, bici: !!v.bici, sea: !!(v.boat || v.plane), volo: !!v.volo, dead: !!NOW.dead, fallen: !!NOW.fallen || !!car.rib, cond: NOW.dmg ? clamp(NOW.dmg.hp / HP.MAX, 0, 1) : 1 }; };
const actState = () => { const [x, z] = herePos(); const car_ = ST.mode === 'car';
  return { mode: ST.mode, x, z, y: car_ ? car.y : hero.y, yaw: car_ ? car.yaw : hero.a, speed: car_ ? car.speed : hero.speed, veh: vehState(), dead: LIFE.dead, hitT: ST.hitT ?? 9, aria: car_ ? (car.fly && car.S.volo ? 'volo' : '') : VOL.para.on ? (VOL.para.fase ? 'vela' : 'caduta') : '', ali: SFIDE.tuta.aperte, salto: false, capo: !!(car.rib && car.rib.su < 0.7 || CAPO.sp),   // (gt71) aria, ali, salto: js/sfide.js
    can: ST.started && !LIFE.dead && !INT.st && !MENU.open && !SV.st && !MAP.open && !BOARD.on && !HIRE.p }; };
const ACTH = { G, help, audio, flash: (t) => flash(t), banner: (a, b, s) => banner.show(a, b, s), money: (v, why) => addMoney(v, why), isTouch, tasto: () => (CMD.pad ? ' (' + JOY.scritta('accetta', 'auto').testo + ')' : isTouch ? '' : ' (G)'),
  state: actState, navGet: () => NAV.dest ? { ...NAV.dest } : null, navSet: (x, z, n, gara) => navSet(x, z, n, gara), navClear: () => navClear(),
  placeCar: (x, z, a) => { car.place(x, z, a); car.u = car.v = car.r = 0; const fx = Math.sin(a), fz = Math.cos(a); if (Math.hypot(camPos.x - x, camPos.z - z) > 12) camPos.set(x - fx * 5.3, car.y + 1.85, z - fz * 5.3); },
  orderable: () => VEHICLES.map((v, idx) => ({ ...v, idx })).filter((v) => !v.hero && !v.bici && (v.w || 0) + (v.tw || 0) >= 0.8 && v.val >= 1000).map((v) => ({ idx: v.idx, n: v.n, d: v.d, val: v.val, w: Math.sqrt((v.w || 0) + (v.tw || 0)) })),
  takeAway: () => takeAway() };
const ACT = new Activities(scene, world, ACTD, ACTH), STUNT = new Stunts(scene, world, ACTD, ACTH), CER = new Ceramics(scene, world, ACTD, ACTH);
// (gt71) sfide: tutto passa da SFIDE (js/sfide.js). lancia(): fuori dal velivolo come con F, true se si è in caduta libera
const SFIDE = new Sfide({ ...ACTH, scene, world, car, hero, HERO, HM, VOL, camera, DN, OPT, saveOpt, vehModel, segni: new Segni(scene, world), ACT: () => ACT, NOW: () => NOW, salva: () => writeSave(),
  lancia: () => { if (ST.mode !== 'car' || !car.fly || !car.S.volo || LIFE.dead || BOARD.on || VOL.occupato) return false; VOL.lancio(() => footNow(car.x, car.z, car.y)); return VOL.para.on; },
  tastoDi: (a, ctx, t) => { if (!CMD.pad) return isTouch ? '' : t; const q = JOY.scritta(a, ctx); return q ? q.testo : ''; } }, SFD);
VOL.para.ali = SFIDE.tuta;
// modalità foto (js/foto.js): da P, dal menu e dal controller si passa di qui
const FOTO = new Foto({ scene, world, car, hero, HERO, HM, VOL, camera, camPos, camLook, renderer, DN, OPT, saveOpt, ST, K, audio, isTouch, JOY, CMD: () => CMD, INT, NOW: () => NOW, flash: (t) => flash(t), luogo: () => { const [x, z] = herePos(), q = zoneAt(ZONES, x, z); return q; },
  veicolo: () => VEHICLES[NOW.veh], luci: () => { dnUpdate(0); traffic.luci(DN.lamps); }, segniVari: () => [NFX.strip, ...NFX.arrows.map((A) => A.grp), ...INT.pool.flatMap((q) => [q.sp, q.pl]), ARM.mark] });
const fotoNo = () => ST.started && !LIFE.dead && !!(INT.st || SV.st);   // al chiuso no: glielo si dice
function fotoTasto() { if (fotoVai()) return true; if (fotoNo()) flash('Qui la foto non si può fare'); return false; }
function fotoVai() { if (!FOTO.pronta || FOTO.on || !ST.started || ST.paused || LIFE.dead || INT.st || SV.st || MENU.open || MAP.open || SVI.cam) return false; writeSave(); lasciaTutto(); return FOTO.apri(); }
// consegnato al Ricettatore: scendi, e il veicolo se lo porta via lui (sparisce appena sei sceso)
let awayT = -1, awayM = null;
function takeAway() { awayM = NOW; if (ST.mode === 'car') toggleFoot(); awayT = 1.6; }
// il Ricettatore si prende il veicolo consegnato appena sei sceso e ti sei allontanato di un passo (se intanto sei salito su un altro, sparisce da dove l'hai lasciato)
function updateAway(dt) {
  if (!awayM || BOARD.on) return;
  const M = awayM, mine = M === NOW;
  if (mine && ST.mode !== 'foot') return;   // ci sei risalito: lo prende quando scendi
  if ((awayT -= dt) > 0) return; awayT = -1; awayM = null;
  if (mine) { NOW.gone = true; NOW.dead = true; scene.remove(NOW.group); car.u = car.v = car.r = 0; }
  else { const o = LEFT.find((q) => q.M === M); if (o) dropLeft(o); }
  flash('Il Ricettatore se la porta via');
}
function updateActs(dt) {
  ST.hitT = (ST.hitT ?? 9) + dt; const S = actState(); ACT.update(dt, S); STUNT.update(dt, S, car); CER.update(dt, S); SFIDE.update(dt, S); updateAway(dt);
}
function helpFoot() {
  help.tip('foot', isTouch ? 'A piedi: il pollice sinistro muove il personaggio, a destra salti, scatti e tiri pugni [pugno]; trascinando in mezzo giri la visuale.' : 'A piedi: WASD per muoverti, Maiusc scatta, Spazio salta, E (o un clic) per i pugni, il mouse trascinato gira la visuale.', 8);
  help.tip('pugni', isTouch ? 'Con [pugno] tiri pugni; tenendolo premuto sinistro, destro e calcio. Chi viene colpito scappa, ma qualcuno risponde.' : 'E o il tasto sinistro tirano pugni (tenendo premuto sinistro, destro e calcio); il tasto destro (o Z) ti mette in guardia verso chi hai davanti. Chi viene colpito scappa, ma qualcuno risponde.', 8);
  help.tip('foot3', isTouch ? 'Vicino a un veicolo compare SALI: apri la portiera e, se c\'è qualcuno, lo tiri giù. Muoverti annulla. La tua Maestrale GT te la fai portare dal menu [menu].' : 'F vicino a un veicolo ti fa salire: apri la portiera e, se c\'è qualcuno, lo tiri giù. Muoverti annulla. La tua Maestrale GT si può far portare dal menu (Esc).', 7);
}
function writeSave() {
  if (noSave || !ST.started) return;
  HSPOT.t = 0; updateHomes(0);   // il veicolo sul posto auto di casa
  G.car = [+car.x.toFixed(1), +car.z.toFixed(1), +car.yaw.toFixed(3), +car.y.toFixed(1)]; G.veh = [VEHICLES[NOW.veh].k, NOW.color, NOW.reg || 0];
  if (car.fly || car.sink || (car.A && (car.A.roof || NOW.dead))) { G.veh = [VEHICLES[VEH.maestrale].k, G.heroC, 0]; const r = world.nearestRoad(car.x, car.z, 2000) || (NAV.router && NAV.router.vicina(car.x, car.z)); if (r) G.car = [+r.x.toFixed(1), +r.z.toFixed(1), +r.a.toFixed(3)]; }   // in volo (o affondando) si salva a terra, sulla Maestrale; dall'alto e al largo i riquadri sotto non ci sono: la strada la dà la rete (gt59)
  regSync(NOW); for (const o of LEFT) regSync(o.M);
  G.vt = NOW.dead || NOW.reg || VEHICLES[NOW.veh].hero || car.fly || car.sink ? undefined : packTune(NOW.tune);   // elaborazioni di un veicolo senza documenti (gt58)
  G.vd = NOW.dead ? null : NOW.dmg ? NOW.dmg.state() : null;   // ammaccature della mia auto (una bruciata non si salva: si riparte con una nuova)
  if (NOW.dead) G.veh = [VEHICLES[VEH.maestrale].k, G.heroC, 0];
  G.hour = +(FOTO.on ? FOTO.ora0 : DN.hour).toFixed(2);
  G.hero = INT.shown ? INT.pos.map((v, i) => +v.toFixed(i < 2 ? 1 : 3)) : ST.mode === 'foot' && !hero.swim && !(VOL.para.on && world.groundAt(hero.x, hero.z) < -0.35) ? [+hero.x.toFixed(1), +hero.z.toFixed(1), +hero.a.toFixed(3), +hero.y.toFixed(1)] : null;   // dentro un negozio: fuori dalla porta. Il quarto numero è la quota (gt60): chi salva sotto un ponte, in galleria o in un parcheggio coperto non riparte lì sopra
  G.hp = Math.ceil(hero.hp); G.armor = Math.ceil(hero.armor); G.arms = ARM.save();
  if (LIFE.dead) { const H = LIFE.H || HOSP[0]; G.hero = [H.x, H.z, 0]; G.hp = 100; G.armor = 0; }   // morto: si riprende davanti al pronto soccorso
  saveGame(G);
}
function addMoney(v, why) { G.money = Math.max(0, G.money + v); if (why) flash((v >= 0 ? '+ ' : '− ') + fmtMoney(Math.abs(v)).slice(2) + ' € ' + why); }
function updateGame(dt) {
  G.t += dt;
  if (ST.mode === 'car') {
    const sea = isSea(NOW.veh) || isTerra(NOW.veh);   // in mare e in volo si contano a parte (updateSea, js/velivoli.js)
    if (car.speed > 0.3 && !sea) G.st.car += car.speed * dt; if (car.kmh > G.st.vmax && !sea && !car.rib) G.st.vmax = car.kmh;
    if (car.air && !sea) { airT += dt; if (airT > G.st.air) G.st.air = airT; } else airT = 0;
  } else if (hero.speed > 0.2) { if (hero.swim) G.st.swim += hero.speed * dt; else G.st.foot += hero.speed * dt; }
  if (footSnap > 0) { footSnap -= dt; if (ST.mode === 'foot' && hero.ground && !INT.st) hero.y = world.surfaceAt(hero.x, hero.z, hero.y + 1.5); }   // dopo aver ripreso la partita il terreno arriva un attimo dopo
  const [px, pz] = herePos();
  zoneT -= dt;
  if (zoneT <= 0) {
    zoneT = 1; const zn = zoneAt(ZONES, px, pz), stessa = zn && (zn.name === zonePre || !zoneNow); zonePre = zn ? zn.name : '';   // (gt63) vale dopo due controlli uguali: chi corre lungo un confine non vede i nomi alternarsi
    if (stessa && zn.name !== zoneNow) { zoneNow = zn.name; luogo.show(zn.name, zn.town !== zn.name ? zn.town : ''); if (!G.zones.includes(zn.name)) G.zones.push(zn.name); }
    if (ST.mode === 'foot' && !NOW.gone && Math.hypot(px - car.x, pz - car.z) > 60) help.tip('far', isTouch ? 'Sulla minimappa il pallino blu è la tua auto. Tocca la minimappa per la mappa grande.' : 'Sulla minimappa il pallino blu è la tua auto.', 7);
  }
  CMD.passa(dt);
  if (G.money !== moneyShown) { if (moneyShown !== null) CMD.soldi(G.money - moneyShown); moneyShown = G.money; $('#money').textContent = fmtMoney(G.money); }
  if (!SV.st && (!isTouch || innerHeight > 500 || !scrittaSu())) help.update(dt); banner.update(dt); luogo.update(dt);   // telefono: finché passa una scritta il consiglio aspetta (comandi.css lo nasconde); in officina, dove non si vede, pure
  saveT -= dt; if (saveT <= 0) { saveT = 5; writeSave(); }
}
let airT = 0;
addEventListener('pagehide', writeSave); document.addEventListener('visibilitychange', () => { if (document.hidden) writeSave(); });

// ---------------- menu di pausa e modalità sviluppatore (gt58): qui si passa loro il gioco, la grafica sta in js/pausa.js e js/sviluppatore.js
const RI = { calls: 0, tri: 0 };   // ultimo disegno della scena: draw call e triangoli
// cose della modalità sviluppatore che toccano lo stato del gioco; rispondono con un testo se non si può fare
function devVai(p, come) {
  if (LIFE.dead) return 'Aspetta di tornare in piedi';
  VOL.para.via();
  if (car.fly && come === 'piedi') { if (ST.mode === 'car') footNow(car.x, car.z, car.y); leaveBehind(); car.fly = car.air = false; car.u = car.v = car.r = 0; }   // dal cielo a piedi: il velivolo torna al suo posto (la Maestrale non compare per aria, gt59)
  else if (car.fly || (come === 'auto' && isSea(NOW.veh))) landVeh();   // in volo o in barca: il mezzo resta lì, si prosegue sulla Maestrale
  if (ACT.busy()) ACT.fail('Ti sei ritirato');   // al via di una gara il veicolo è tenuto sulla linea: il teletrasporto non partirebbe e si resterebbe fermi ad aspettarlo
  SFIDE.smetti('Ti sei ritirato');
  VOL.smetti(); toggleMenu(false); if (come === 'auto' && (NOW.dead || NOW.gone)) come = 'piedi';
  if (come === 'piedi') {
    if (ST.mode === 'car') { car.u = car.v = car.r = 0; if (isTerra(NOW.veh)) footNow(p.x, p.z); else toggleFoot(); }   // da un velivolo a terra si scende dopo un attimo (il tettuccio): qui subito, se no ci si ritroverebbe di nuovo lì accanto (gt59)
    BOARD.abort(); INT.leave(); hero.place(p.x, p.z, p.a); hero.stun = hero.down = 0;
  } else teleport(p);
  flash(p.n); SVI.attesa = { x: p.x, z: p.z, t: 0, fn: () => {   // il terreno è arrivato: ora si può stare in piedi
    if (come === 'piedi') { hero.place(p.x, p.z, p.a); const q = devTerra(p.x, p.z); if (q) hero.place(q[0], q[1], p.a); ST.fyaw = p.a; ST.fpitch = 0.22; camPos.set(hero.x - Math.sin(p.a) * 4, hero.y + 2, hero.z - Math.cos(p.a) * 4); }
    else { ST.snapT = 0.01; ST.snapN = 0; }
  } };
  return '';
}
// il punto asciutto e libero più vicino: chi arriva a un porto si ritrova sul molo, non in acqua
function devTerra(x, z) {
  for (let R = 0; R <= 160; R += R < 12 ? 1.5 : 5) for (let k = 0, n = R ? Math.min(28, Math.ceil(R * 1.6) + 6) : 1; k < n; k++) { const X = x + Math.cos(k / n * 6.283) * R, Z = z + Math.sin(k / n * 6.283) * R, y = world.surfaceAt(X, Z); if (y > 0.35 && !PICK.blocked(X, Z, y, 0.35)) return [X, Z]; }
  return null;
}
function devRientra() { if (ST.mode === 'foot') { hero.y = world.surfaceAt(hero.x, hero.z, hero.y + 1.5); footSnap = 0.5; } else if (!car.fly) car.y = world.surfaceAt(car.x, car.z, car.y + 1.5); }   // terreno di nuovo sotto i piedi
function devVeicolo(i, col, sali) {
  if (LIFE.dead) return 'Aspetta di tornare in piedi'; const v = VEHICLES[i], foot = ST.mode === 'foot', [hx, hz, ha] = herePos(), mio = VEHICLES[NOW.veh]; if ((car.fly && !foot) || VOL.para.on) return 'In volo non si può'; BOARD.abort(); INT.leave(); VOL.smetti();   // (gt59) a piedi vale anche se il velivolo da cui ci si è lanciati plana ancora
  if (v.hero && !foot && mio.hero && !NOW.dead) return 'Ci sei già sopra';
  if (v.hero) { recallVeh('mae'); const o = LEFT.find((q) => VEHICLES[q.M.veh].hero && !q.wreck); if (o && sali) carNow({ kind: 'left', o }); return ''; }   // la Maestrale è una sola: arriva lei
  let x, y, z, a = ha;
  if (isSea(i)) { const q = seaSpot(hx, hz); if (!q) return 'Qui vicino non c\'è mare: vai prima a un porto'; [x, z, a] = q; y = 0; }
  else if (foot) { const r = world.nearestRoad(hx, hz, 60), q = carSpot(v, r ? r.a : ha); if (!q) return 'Qui non c\'è posto: spostati'; [x, z, y, a] = q; }
  else if (isSea(NOW.veh)) return 'Scendi a terra, prima';
  else { const d = (v.L + mio.L) / 2 + 3; x = car.x + Math.sin(ha) * d; z = car.z + Math.cos(ha) * d; const r = world.nearestRoad(x, z, 12); if (r) { x = r.x; z = r.z; a = Math.cos(r.a - ha) < 0 ? r.a + Math.PI : r.a; } y = world.surfaceAt(x, z, car.y + 1.5); }
  const M = vehModel(i, col ?? v.col0 ?? vehicleColor(i, PAINT[(i * 5 + 3) % PAINT.length], ST.t)); M.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(M.group);
  const o = parkAt(M, x, y, z, a); world.dyn.push(...o.coll); LEFT.push(o); posa(o); while (LEFT.filter((q) => q.mine && !q.casa).length > 6) { const old = LEFT.find((q) => q.mine && !q.casa && q !== o && !VEHICLES[q.M.veh].hero); if (!old) break; dropLeft(old); }
  if (sali) carNow({ kind: 'left', o }); return '';
}
function devVuota(R) {
  let n = 0; const [x, z] = SVI.cam ? SVI.cam.p : herePos(); for (const c of traffic.cars) if (!c.dead && Math.hypot(c.x - x, c.z - z) < 300) n++; trafficoVia();
  for (const o of LEFT.slice()) if (!o.M.reg && !VEHICLES[o.M.veh].hero && !o.casa && !o.home && Math.hypot(o.x - x, o.z - z) < R) { dropLeft(o); n++; }
  for (let c, k = 0; k < 200 && (c = world.parkedNear(x, z, R)); k++) { world.takeParked(c); n++; } return n;
}
function devAmbulanza() {
  if (OPT.traffic === 'off' || SVI.trafK === 0) return 'Accendi prima il traffico'; if (INT.st) return 'Esci prima in strada'; const [x, z, a] = herePos(), q = freeSpot(x + Math.sin(a) * 9, z + Math.cos(a) * 9); if (!q) return 'Serve un marciapiede qui vicino';
  const p = crowd.add(q[0], q[1], 'casual', Math.random() < 0.5 ? 'm' : 'f'); if (!p) return 'C\'è troppa gente: riprova fra poco'; p.told = true; crowd.hurt(p, 1e4, 'player'); crowd.knock(p, Math.sin(p.a), Math.cos(p.a), 0.7, 0, 2); return RESCUE.dead({ p, killer: 'player' }, { inside: false, traffic: true, subito: true }) ? '' : 'Qui l\'ambulanza non arriva';
}
// col gioco in pausa la scena resta quella: la si disegna e la si rimpicciolisce per la segnalazione
function devFoto(cv) { const c = cv.getContext('2d'), s = renderer.domElement, k = Math.min(s.width / cv.width, s.height / cv.height), w = cv.width * k, h = cv.height * k; renderer.render(INT.shown ? INT.scene : scene, camera); c.drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, cv.width, cv.height); }
const SVI = new Sviluppo({ LAV, Dmg, OPT: () => ({ q: OPT.q, traffic: OPT.traffic === 'off' ? 'spento' : 'acceso', peds: OPT.peds === 'off' ? 'spenti' : 'accesi' }),
  spie: () => [[world, 'update', 'città'], [traffic, 'update', 'traffico'], [crowd, 'update', 'gente'], [car, 'update', 'guida'], [renderer, 'render', 'disegno'], [renderer.shadowMap, 'render', 'ombre'], [world.fac, 'passo', 'balconi'], [Dmg.prototype, 'hit', 'danni'], [MAPV, 'draw', 'mappa'], [audio, 'update', 'suoni'], [PICK, 'update', 'oggetti a terra'], [GLASSES, 'update', 'vetri'], [MARE, 'update', 'mare']],   // passi cronometrati a registratore acceso
  $, meta, world, traffic, crowd, hero, car, scene, renderer, camera, DN, V, isTouch, VEHICLES, PAINT, DOORS, HOMES, GARS, GUNS, SEAD, HOSP, ACTD, CER, MAPV, ARM, ARMS, ORDER, ST, HP, LL: repLL, flash, qui: () => herePos(), NOW: () => NOW, partita: () => G, fps: () => fps, contati: () => RI, PISTE, ora: () => dnClock(),
  zona: (x, z) => zoneAt(ZONES, x, z), guarda: () => { camera.getWorldDirection(_tv); return Math.atan2(_tv.x, _tv.z); }, caselli: () => (NAV.caselli || []).filter((t, i, L) => !L.slice(0, i).some((q) => Math.hypot(q[0] - t[0], q[1] - t[1]) < 80)), pad: () => readPad(),
  vai: devVai, rientra: devRientra, veicolo: devVeicolo, vuotaVeicoli: devVuota, vuotaTraffico: trafficoVia, ambulanza: devAmbulanza, fotografa: devFoto, repOpen: () => repOpen(), soldi: (v) => addMoney(v), salva: () => writeSave(), nonSalvare: () => { noSave = true; },
  sosta: () => { BOARD.abort(); INT.leave(); car.u = car.v = car.r = 0; hero.vx = hero.vz = 0; }, ripara: () => { if (NOW.gone) return 'Non hai un veicolo'; rebuildNow(NOW.color, false); return 'Come nuovo'; }, raddrizza: () => { if (car.fly) return 'In volo non si può'; NOW.fallen = 0; const y = car.y; car.place(car.x, car.z, car.yaw); if (!isSea(NOW.veh)) car.y = world.surfaceAt(car.x, car.z, y + 1); return 'Raddrizzato'; },
  elabora: (max) => {   // js/tuning.js: ogni voce allo stadio più alto (i kit che si regolano restano alla loro posizione); quelle che il veicolo non monta le scarta setTune
    if (NOW.gone || NOW.dead) return 'Non hai un veicolo'; const W = window.__game, A = NOW.tune, t = max ? tutto(VEHICLES[NOW.veh], ['dri', 'vet', 'neo', 'cer', 'fin', 'dis', 'suo', 'rec']) : {}; if (max) for (const q of TUNE) if (A[q.id] > (t[q.id] || 0)) { t[q.id] = A[q.id]; if (q.set) t[q.id + 'S'] = A[q.id + 'S']; } if (A.pre) t.pre = 1;   // fin dove l'officina la monta su quel genere; quello che c'è resta
    const o = W.setTune(NOW, t); writeSave(); return !max ? 'Riportato di serie' : o && !isStock(o) ? 'Elaborato al massimo' : 'Questo veicolo non si elabora'; }, dev: (v) => devModo(v) });
function devModo(v) { OPT.dev = v; if (v) OPT.devVisto = true; saveOpt(); if (v) SVI.accendi(); else SVI.spegni(); }
const tuneDi = (t) => { const f = window.__game.tuneSummary, r = f && t ? f(t, 20) : ''; return r ? String(r).replace(/^Elaborata: /, '').split(', ').map((q) => q[0].toUpperCase() + q.slice(1)) : []; };   // elaborazioni montate, se le officine le fanno (js/tuning.js)
const condiz = (vd, dead) => (dead ? 'Distrutto: ne arriva uno nuovo' : !vd || vd.hp > HP.MAX * 0.95 ? 'Come nuovo' : vd.hp > HP.MAX * 0.6 ? 'Ammaccato' : 'Malridotto');
function garageVoci() {
  for (const e of G.garage) if (VEHICLES[VEH[e.k]]) chiediVicina(VEHICLES[VEH[e.k]].P);   // (gt67) se me ne faccio portare uno, il suo modello c'è già
  const di = (f) => (f(NOW) ? { M: NOW, qui: true } : LEFT.find((o) => f(o.M) && !o.wreck) || {}), dista = (o) => { const [x, z] = herePos(); return fmtDist(Math.hypot(o.x - x, o.z - z)) + ' da te'; };
  const una = (id, v, c, vd, t, f) => { const o = di(f), M = o.M, dove = !M ? 'In garage' : o.qui ? (M.dead ? 'Distrutto' : ST.mode === 'car' ? 'Ci sei sopra' : dista(car)) : dista(o); return { id, n: v.n, d: v.d, col: c, stato: dove, sopra: !!o.qui && ST.mode === 'car' && !M.dead, tune: tuneDi((M && M.tune) || t), righe: [['Dov\'è', dove], ['Condizioni', condiz(M && M.dmg ? M.dmg.state() : vd, M && M.dead)]] }; };
  return [una('mae', VEHICLES[VEH.maestrale], G.heroC, null, G.heroT, (M) => VEHICLES[M.veh].hero), ...G.garage.filter((e) => VEHICLES[VEH[e.k]]).map((e) => una(e.id, VEHICLES[VEH[e.k]], e.c, e.vd, e.t, (M) => M.reg === e.id))];
}
const actStat = () => ({ races: (ACTD && ACTD.races) || [], jumps: STUNT.R.length, cer: CER.total });
const PAUSA = new Pausa({ isTouch, joy: JOY, bici: () => !!VEHICLES[NOW.veh].bici, padVoci: () => PAD.opzioni(optGet, optSet), padCtx: () => { const v = VEHICLES[NOW.veh]; return VOL.para.on ? 'caduta' : ST.mode === 'foot' ? 'piedi' : v.heli ? 'elicottero' : v.plane ? 'aereo' : v.boat ? 'barca' : v.bici ? 'bici' : v.two ? 'moto' : 'auto'; }, suono: (k) => { if (OPT.vol > 0) audio.click([0.16, 0.3, 0.3][k], [2600, 1700, 700][k]); }, chiudi: () => toggleMenu(false), piedi: () => ST.mode === 'foot', opzioni, modo: () => { const v = VEHICLES[NOW.veh]; return ST.mode === 'foot' ? 2 : v.heli ? 5 : v.plane ? 4 : v.boat ? 3 : v.two ? 1 : 0; },   // quale tabella dei comandi serve adesso
 
  volo: () => ({ libero: OPT.volo === 'libero', inverti: OPT.volY === 'inv' }), campo: () => ST.mode === 'car' && isTerra(NOW.veh),
  stato: () => { const [x, z] = herePos(), q = zoneAt(ZONES, x, z), r = world.nearestRoad(x, z, 40, true), v = VEHICLES[NOW.veh], foot = ST.mode === 'foot', mio = foot ? (NOW.gone || NOW.dead ? '' : v.n) : v.n; return { zona: q ? q.name + (q.town ? ', ' + q.town : '') : '', via: r ? r.name : '', ora: dnClock(), soldi: fmtMoney(G.money), piedi: foot, auto: mio, autoD: !mio ? '' : foot ? fmtDist(Math.hypot(car.x - x, car.z - z)) + ' da te' : v.d, tempo: fmtTime(G.t) }; },
  raccolte: () => [{ t: 'Gare vinte', n: Object.keys(G.act.wins || {}).length, tot: actStat().races.length }, { t: 'Salti unici', n: (G.act.jumps || []).length, tot: STUNT.R.length }, { t: 'Ceramiche nascoste', n: CER.n, tot: CER.total }, { t: 'Zone visitate', n: G.zones.length, tot: ZONES.length }, { t: 'Case tue', n: HOMES.filter((d) => d.own).length, tot: HOMES.length }].filter((r) => r.tot),
  obiettivi: () => [ACT.busy() && ACT.R && { t: 'Gara', s: ACT.R.n || 'In corso' }, SFIDE.obiettivo(), G.act.ord && { t: 'Ordine', s: G.act.ord.n, d: 'Per il Ricettatore' }, NAV.dest && { t: 'Navigatore', s: NAV.dest.n, d: NAV.R ? fmtDist(NAV.R.len - NAV.pos) : '' }].filter(Boolean),
  statistiche: () => ({ righe: statRows(G, ZONES.length, actStat()), gare: actStat().races.map((r) => ({ n: r.n, r: (statRows(G, 0, { races: [r] }).find((q) => q[0] === r.n) || [0, '—'])[1], vinta: !!(G.act.wins || {})[r.id] })) }),
  pronta: (k) => (k === 'foto' ? FOTO.pronta : SFIDE.pronta(k)), fotoNo: () => fotoNo(), foto: () => { toggleMenu(false); if (!fotoVai()) flash('Qui la foto non si può fare'); },   // (gt71)
  sfide: () => ({ pagine: SFIDE.pagine(), filtri: FILTRI, filtro: () => SFIDE.filtro, metti: (v) => { SFIDE.filtro = v; POIM.t = -1e9; } }),
  posti: GAR_MAX, garage: garageVoci, porta: (id) => recallVeh(id), togli: (id) => { G.garage = G.garage.filter((q) => q.id !== id); for (const M of [NOW, ...LEFT.map((o) => o.M)]) if (M.reg === id) M.reg = 0; writeSave(); },
  mappa: () => { PAUSA.ricorda(); toggleMenu(false); mapOpen(); MAP.dalMenu = true; }, rimetti: () => { toggleMenu(false); resetCar(); }, salva: () => writeSave(), nuova: nuovaPartita,
  disegnaMappa: (cv, W, H) => { const d = Math.min(2, devicePixelRatio || 1), c = cv.getContext('2d'), [x, z] = herePos(), s = 0.32; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#1a3a58'; c.fillRect(0, 0, W, H); MAPV.draw(c, { cx: x, cz: z, s, w: W, h: H, names: false, route: NAV.R, from: NAV.pos, me: navPos() }); for (const q of poiAll()) if (!POIV[q.k].s && SFIDE.passa(q)) { const X = W / 2 + (q.x - x) * s, Y = H / 2 + (q.z - z) * s; if (X > -10 && Y > -10 && X < W + 10 && Y < H + 10) poiIcon(c, q.k, X, Y, 0.75); } tuFreccia(c, W / 2, H / 2, ST.mode === 'car' ? car.yaw : hero.a); },
  icona: (cv, k) => { const c = cv.getContext('2d'); c.scale(cv.width / 28, cv.width / 28); poiIcon(c, k, 14, 14, 1.05); }, destinazione: () => (NAV.dest ? NAV.dest.n : ''), togliPercorso: () => navClear(), portami: (q) => navSet(q.x, q.z, q.n),
  vicini: () => { const [x, z] = herePos(), d = (q) => Math.hypot(q.x - x, q.z - z), L = poiAll(), m = myCar(), R = m ? [{ k: 'auto', t: 'La tua auto', n: m.n, x: m.x, z: m.z, s: fmtDist(d(m)) + ' · ' + m.n }] : []; for (const [k, v] of Object.entries(POIV)) { let b = null; for (const q of L) if (q.k === k && (!b || d(q) < d(b))) b = q; if (b) R.push({ k, t: v.near, n: b.n, x: b.x, z: b.z, s: fmtDist(d(b)) + (b.n && !v.near.toLowerCase().includes(b.n.toLowerCase()) ? ' · ' + b.n : '') }); } return R; },
  dev: { on: () => !!OPT.dev, visto: () => !!OPT.devVisto, entra: () => devModo(true), pagina: (M) => SVI.pagina(M) },
  crediti: [['Città e strade', 'Edifici e altezze © Regione Liguria (CTR 1:5000 3D, DTM 5 m). Strade, alberi e negozi © OpenStreetMap contributors, licenza ODbL. Colori, persiane, negozi e parcheggi delle vie fotografate letti da foto di riferimento private.'], ['Persone', 'Corpi, vestiti e capelli dalle risorse di MakeHuman (CC0), rielaborati con Blender. Movimenti dalla Universal Animation Library 1 e 2 di Quaternius (CC0).'], ['Radio', 'Elenco delle stazioni da radio-browser.info.'], ['Motore e caratteri', 'Disegnato con three.js (MIT). Caratteri Oswald e Roboto Condensed (SIL Open Font License).'], ['Progetto', `Personale, non commerciale. Versione ${V}.`]],
});
if (OPT.dev) SVI.accendi();

// ---------------- ciclo
let smashCD = 0, last = performance.now(), fpsT = 0, fpsN = 0, fps = 60, streetT = 0, miniT = 0;
const statsEl = $('#stats'); const showStats = Q.has('stats');
status('Pronto', 1);
$('#loading').classList.add('done'); $('#start').classList.remove('hide');
const SGOMME = new Sgommate(scene, world, FX3, isTouch || OPT.q === 'low', (x, z) => { const k = crowd.passi.classe(x, z); return k >= 6 && k <= 8 && car.y - world.groundAt(x, z) < 0.6; });
// ribaltamenti (gt72): quello che si vede e si sente (js/cappotto.js); il corpo rigido è di js/ribalta.js
const CAPO = new Cappotto({ car, now: () => NOW, traffic, LEFT, hero, ST, LIFE, VEHICLES, specOf, pendenza, HP, TOUGH, LAV, FX: FX3, audio, crowd, crashHp, dmgOf, volAt, flash, spinta: SPINTA, scosse: SCOSSE, touch: isTouch,
  sosta: looseParked, molle: (x, z, y) => { const k = crowd.passi.classe(x, z); return k >= 6 && k <= 8 && !(y - world.groundAt(x, z) > 0.8); }, promuovi: (c) => traffic.promote(c, true), ferro: () => !!SVI.fx.ferro, posto: (o, W, L) => exitSpot(o, W, L), bloccato: (o, df, ds) => { if (df > 0 && ds > 0 || muroFra(o.x, o.z, hero.x, hero.z, hero.y)) return true; vehBoxes(hero.boxes); const [x, z] = hero.pushOut(hero.x, hero.z); return Math.hypot(x - hero.x, z - hero.z) > 0.25; },
  tip: (k, t, s) => help.tip(k, t, s), pad: (dv) => { if (JOY.inUso) PAD.evento('urto', 4 + dv); } });
const OMBRE = new Ombre(scene, world, !renderer.shadowMap.enabled), OC = { car, veh: 0, via: false, yaw: 0, neon: 0, left: LEFT, traffic: null, cam: null };
window.__game = { M3, MAP, NAV, navTo, LAV, RIB, CAPO, statoGuidate, luogo, OMBRE, SGOMME, DRIVE, mkModel: vehModel, GLASSES, CABS, SEATED, HIRE, ride: (k, col = 0xc41616, tune) => { const x = car.x, z = car.z, a = car.yaw, y = car.y; leaveBehind(); NOW = vehModel(VEH[k], col, null, tune); scene.add(NOW.group); car.setSpec(specFor(NOW)); car.place(x + Math.sin(a) * 6, z + Math.cos(a) * 6, a); car.y = y; }, fallOff, bikeDown, specOf, VEH, FX3, PARTS, explodeAt, explodeVehicle, hurtMe, hurtTraffic, dmgOf, burnables, DN, car, world, ST, camera, scene, renderer, inp, touch, K, teleport, meta, mapOpen, MAP, RADIO, traffic, hero, toggleFoot, HERO, G, help, banner, addMoney, writeSave, ZONES, VEHICLES, LEFT, FLEE, crowd, sim: (n, dt = 0.05) => { for (let i = 0; i < n; i++) { car.update(dt, ST.mode === 'car' ? inp : CORSA.guida(dt)); if (ST.mode === 'foot') updateFoot(dt); carEvents(); updateLeft(dt); if (OPT.traffic !== 'off') updateTraffic(dt); car.events.length = 0; updateExplosives(dt); updateDamage(dt); updateCrowd(dt); updateHire(dt); updatePickups(dt); updateLife(dt); passoUrti(1e9); } }, HIRE, LIFE, HOSP, PICK, ARM, ARMS, EX, setAblaze, hurtHero, die, meleeTarget, freeSpot, shotBoxes, LAMPS, now: () => NOW, vehicleNearHero, boardVehicle, recallHero, recallVeh, SV, svPick, svPaint, svKey, repairPrice, GARS, MECH, hornSet, NAV, NFX, updateNav, audio, CITY, navSet, navClear, MAPV, mapDraw, mapClose, GUNS, INT, MENU, DOORS, MENUS, EAT, SHOPC, HEIST, RESCUE, footStep: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) updateFoot(dt); }, BOARD, OCC, riderTargets: (L, h) => OCC.riderTargets(L, h), PEDAL, RACKS, looseBike, carNow, looseParked, updateTraffic, updateCrowd, flee, vehicleShot, CORSA, TGT, ARMC, MS, TAIM, AIMD, nextArm, updateCamera };
Object.assign(window.__game, { setLook: wearLook, previewLook, getLook: () => ({ ...G.look }), warmLook: (list) => HM.warmLook(list), HM });   // aspetto dell'eroe
Object.assign(window.__game, { TUNE, genDi, tuneSummary, applyTune, cleanTune, tuneValue, perfTune, resale, setTune: (M, t) => setTune(M || NOW, t), OFF, FLAMES: () => FLAMES, exhaustOf });   // elaborazioni (gt58)
Object.assign(window.__game, { SHOPC, poiAll, poiInfo, mapSel, mapListFill, drawMini });
Object.assign(window.__game, { HOMES, HSPOT, HLIVE, updateHomes, homeSpot, windowView });   // case (prove)   // negozi di vestiti (prove)
Object.assign(window.__game, { ACT, STUNT, CER, ACTD, SFIDE, FOTO, SFD, fotoVai, updateActs, actState, inp, NAV, takeAway });   // attività (prove)
Object.assign(window.__game, { JOY, RUOTA, VOL, BOARD, readInput, updateFoot, carEvents, CMD, STR, PAD, padTick, updateCmd, FERMO, radioApri, radioStazioni, lasciaTutto, toggleMenu, flash });   // schermo e comandi (gt58)
Object.assign(window.__game, { PAUSA, SVI, toggleMenu, mapClose, repOpen, repClose, devModo });   // menu e modalità sviluppatore (prove)
Object.assign(window.__game, { CAMPI, PISTE, dayNight });   // (gt59 campo) campi di volo
Object.assign(window.__game, { MARE, MARINA, SEA, WAKES, PLANE, SEAD, resetCar, landVeh, seaExit, camPos });   // mare (prove)
// ai comandi di un velivolo parlano solo i consigli di volo: officine, bar, guida e gare aspettano che si scenda (gt59)
const VOLOTIPS = new Set(['eli', 'idro2', 'aereo2', 'volo1', 'volo2', 'volo3', 'stallo', 'lancio', 'para', 'caduta', 'brucia', 'anelli', 'lanci']), holdT = help.hold; help.hold = (m) => ((SFIDE.anelli.gara || ACT.st === 'res') && !!m.id) || (ST.mode === 'car' && !!car.S.volo && !!m.id && !VOLOTIPS.has(m.id)) || holdT(m);   // (gt71 aria) durante un percorso di anelli, e finché c'è un esito, i consigli aspettano
// (gt59 velivoli, prove) n passi di volo senza disegnare; f(car, inp, i): il pilota automatico della prova, true per fermarsi. A gioco in pausa (ST.paused) il disegno segue
const voloSim = (n, dt = 1 / 60, f) => { for (let i = 0; i < n; i++) { if (f && f(car, inp, i)) return i; if (ST.mode === 'car') car.update(dt, inp); else { car.update(dt, { thr: 0, brk: 0, steer: 0, hand: 1 }); updateFoot(dt); } carEvents(); VOL.update(dt); volaAlto(); updateSea(dt); updateLeft(dt); car.events.length = 0; updateExplosives(dt); updateDamage(dt); updateLife(dt); } return n; };
Object.assign(window.__game, { voloSim, VOL, startAir, isAir, isTerra, carNow, footNow, camLook, frameCam: updateCamera });   // velivoli (prove, gt59)
// in background (home, altra scheda, telefono bloccato) il gioco si congela: niente fisica, audio e radio in pausa;
// al ritorno riparte da dove era
function setBackground(bg) {
  if (ST.bg === bg) return; ST.bg = bg;
  if (bg) {
    if (audio.ctx) audio.ctx.suspend();
    if (RADIO.el && RADIO.on && !RADIO.held) { RADIO.el.pause(); RADIO.resume = true; }
  } else {
    if (audio.ctx && ST.started) audio.ctx.resume();
    if (RADIO.resume && RADIO.el) {   // flusso in diretta: si ricarica per non sentire audio vecchio
      RADIO.resume = false; const el = RADIO.el; try { el.load(); } catch (e) {}
      el.play().catch(() => { RADIO.on = false; metti($('#rPlay'), 'gioca'); radioMix(); });
    }
  }
}
document.addEventListener('visibilitychange', () => setBackground(document.hidden));
addEventListener('pagehide', () => setBackground(true));
addEventListener('pageshow', () => setBackground(document.hidden));
addEventListener('blur', () => { if (document.hidden) setBackground(true); });
// traffico: gli passo chi sono (veicolo, clacson, sirena) e da dove guardo; lui mi dice chi suona
const TVIEW = { x: 0, z: 0, dx: 0, dz: 1 }, TX = { horn: false, siren: false, L: 4.3, W: 1.8, m: 1300, view: TVIEW }, _tv = new THREE.Vector3();
// giorno e notte: l'ora avanza, e sole (o luna), cielo, nebbia, mare e fari la seguono
let clockShown = '';
const ENVM = []; for (const m of LOOK_MATS) ENVM.push([m, 1]); HEROCAR.group.traverse((o) => { const m = o.material; if (m && m.envMap && !ENVM.some((q) => q[0] === m)) ENVM.push([m, m.envMapIntensity]); });
function dayNight(dt, fx, fz) {
  DN.mode = FOTO.on || SVI.tempo ? 'auto' : OPT.time || 'auto'; dnUpdate(dt); dnMaterials();
  SUN_DIR.copy(DN.dir); sun.color.copy(DN.light); sun.intensity = DN.lightI;
  hemi.color.copy(DN.hemiSky); hemi.groundColor.copy(DN.hemiGround); hemi.intensity = DN.hemiI;
  scene.fog.color.copy(DN.hor);
  const su = sky.material.uniforms; su.sunGlow.value = DN.sunGlow; su.moonGlow.value = DN.moonGlow; su.stars.value = DN.stars;
  MARE.light(SUN_DIR);
  const env = 0.12 + 0.88 * DN.level; setCarLevel(env); for (const q of ENVM) q[0].envMapIntensity = q[1] * env;
  // fari: accesi dal tramonto all'alba quando si guida
  const on = ST.mode === 'car' ? luciMie() : 0, v = VEHICLES[NOW.veh], yw = car.yaw, cp = Math.cos(car.pitch || 0);
  if (beam) { beam.intensity = 190 * on * (NOW.dmg && NOW.dmg.lampF ? 0 : 1) * (NOW.dead ? 0 : 1); if (on > 0) { beam.position.set(car.x + fx * 2.2, car.y + 5.5, car.z + fz * 2.2); beam.target.position.set(car.x + fx * 17, car.y - Math.sin(car.pitch || 0) * 17, car.z + fz * 17); } }
  beamPool.visible = beamPool.material.visible && on > 0.01;
  if (beamPool.visible) { beamPool.position.set(car.x + fx * v.L * 0.5 * cp, car.y, car.z + fz * v.L * 0.5 * cp); beamPool.rotation.set(0, 0, 0); beamPool.rotateY(yw); beamPool.rotateX(-(car.pitch || 0)); }
  const ck = dnClock(); if (ck !== clockShown) { clockShown = ck; $('#clock').textContent = ck; }
}
// fari del veicolo che si guida (gt66): da soli col buio, o accesi e spenti a mano (tasto L, controller, Opzioni) finché non si cambia veicolo
function luciMie() { return ST.fari === 'on' ? 1 : ST.fari === 'off' ? 0 : DN.lamps; }
function fariGira() {
  const v = VEHICLES[NOW.veh]; if (ST.mode !== 'car' || v.volo || v.bici || NOW.dead) return; const f = ST.fari || 'auto', acc = DN.lamps > 0.3;   // il primo colpo fa sempre vedere qualcosa: di notte spegne, di giorno accende
  ST.fari = f === 'auto' ? (acc ? 'off' : 'on') : f === (acc ? 'off' : 'on') ? (acc ? 'on' : 'off') : 'auto'; audio.click(0.2, 1500); flash(FARI[ST.fari]);
}
// luci della città che fanno luce davvero (js/daynight.js): i lampioni vicini a dove guarda la camera, il riverbero dei fari
// davanti ai veicoli del traffico (un po' meno importanti) e ai miei; in ordine di distanza, i primi accesi, gli altri restano macchie e aloni
const LC = [], LS = [], _lcd = new THREE.Vector3(), _lcp = new THREE.Vector3(), WARM = [1.0, 0.8, 0.56], HEAD = [1.0, 0.94, 0.82], NEONC = [0.92, 0.97, 1.0];
function cityLights(cam = camera) {   // cam: anche quelle della vista dalle finestre (windowView)
  const cp = cam === camera ? camera.position : cam.getWorldPosition(_lcp);
  LS.length = 0;
  let n = 0; const add = (x, y, z, R, I, c, k, a = false) => { const o = LC[n] || (LC[n] = {}); n++; o.x = x; o.y = y; o.z = z; o.R = R; o.I = I; o.r = c[0]; o.g = c[1]; o.b = c[2]; o.k = k; o.a = a; LS.push(o); };
  cam.getWorldDirection(_lcd); const l = Math.hypot(_lcd.x, _lcd.z) || 1, cx = cp.x + _lcd.x / l * 10, cz = cp.z + _lcd.z / l * 10;
  // neon delle officine vicine: accesi anche di giorno, contano più dei lampioni (sono vicini e dentro)
  for (const g of world.garagesNear(cp.x, cp.z, 45, _gn)) for (const p of g.lights) add(p.x, p.y, p.z, 7.5, 0.55 + 0.35 * DN.lamps, NEONC, Math.hypot(p.x - cp.x, p.z - cp.z) * 0.5, true);
  if (DN.lamps > 0.01) {
    for (const d of INT.near) { const s = Math.sin(d.a), c = Math.cos(d.a), x = d.x + s * 0.9, z = d.z + c * 0.9; add(x, d.y + 2.1, z, 4.5, 0.45, WARM, Math.hypot(x - cx, z - cz) * 0.9); }   // porte dei negozi accese
    world.lampsNear(cx, cz, 95, (x, y, z, R, I, d) => add(x, y, z, R, I, WARM, d));
    CAMPI.lampade(cx, cz, (x, y, z, R, I, d) => add(x, y, z, R, I, WARM, d * 0.8));   // (gt59 campo)
    if (OPT.traffic !== 'off') for (const c of traffic.cars) {
      if (c.dead || c.fly || c.burn || c.wreck || c.rib) continue; const d = Math.hypot(c.x - cx, c.z - cz); if (d > 70) continue;
      const f = c.L / 2 + 4; add(c.x + Math.sin(c.yaw) * f, c.y + 2.2, c.z + Math.cos(c.yaw) * f, 11, 0.6, HEAD, d * 1.25 + 4);
    }
    RESCUE.lights(add, ST.t, cp);
    if (ST.mode === 'car' && ST.fari !== 'off' && !NOW.dead && !(NOW.dmg && NOW.dmg.lampF)) { const v = VEHICLES[NOW.veh], f = v.L / 2 + 5; add(car.x + Math.sin(car.yaw) * f, car.y + 2.4, car.z + Math.cos(car.yaw) * f, 15, 0.8, HEAD, 0); }
  }
  LS.sort((a, b) => a.k - b.k);
  lampUpdate(cam, LS);
}
// (gt59 velivoli) salendo (o correndo forte) traffico e folla si tolgono una volta sola: da lassù sono sotto il pixel, e costano
const ALTO = { t: false, p: false };
function volaAlto() {
  if (VOL.q.alto !== ALTO.t) { ALTO.t = VOL.q.alto; if (ALTO.t) { traffic.clear(); audio.sirenFar(0, 0); } }
  if (VOL.q.muti !== ALTO.p) { ALTO.p = VOL.q.muti; if (ALTO.p) crowd.clear(); }
}
function updateTraffic(dt) {
  const v = VEHICLES[NOW.veh]; TX.horn = !!ST.horn; TX.siren = !!ST.siren; TX.L = v.L; TX.W = v.W; TX.m = car.S.m; TX.sola = CORSA.on;
  camera.getWorldDirection(_tv); const l = Math.hypot(_tv.x, _tv.z) || 1; TVIEW.x = camera.position.x; TVIEW.z = camera.position.z; TVIEW.dx = _tv.x / l; TVIEW.dz = _tv.z / l;
  traffic.update(dt, car, true, ST.mode === 'foot' ? hero : null, TX);
  for (const e of traffic.events) {
    const d = Math.hypot(e.x - camera.position.x, e.z - camera.position.z), vol = clamp(1 - d / 70, 0, 1) ** 2;
    if (e.t === 'honk') audio.beep(vol * 0.5, e.p); else if (e.t === 'bump') audio.thud(Math.min(4, 1 + e.v * 0.5) * vol); else if (e.t === 'crash') crashFx(e);
    if (e.t === 'bump' && e.nx !== undefined) {   // auto spinte contro altre auto
      hurtTraffic(e.c, e.x, e.z, -e.nx, -e.nz, crashHp(e.dvc, e.c.k));
      if (e.q.npc) hurtTraffic(e.q, e.x, e.z, e.nx, e.nz, crashHp(e.dvq, e.q.k)); else if (e.q.M) hurtModel(e.q.M, e.q.x, e.q.z, e.q.yaw, e.x, e.z, e.nx, e.nz, crashHp(e.dvq, e.q.M.veh));
    }
    else if (e.t === 'smash') { G.st.smash++; audio.smash(e.v, 0.16); }
    else if (e.t === 'sottosopra') flee(e.c);   // (gt72)
  }
  const sn = traffic.sirenNear, sr = 45;   // (gt60) la sirena si sente solo da vicino, e piano: niente realismo, dava fastidio
  audio.sirenFar(sn && sn.d < sr ? sn.kind : 0, sn ? clamp(1 - sn.d / sr, 0, 1) ** 2 * 0.09 : 0);
  OCC.update();   // piloti in carne e ossa sui mezzi promossi, auto col morto al volante (js/occupants.js)
}
const CC = { cam: { x: 0, z: 0, dx: 0, dz: 1 }, car: { x: 0, z: 0, y: 0, yaw: 0, L: 4.3, W: 1.8, vx: 0, vz: 0 } };
function updateCrowd(dt) {
  const v = VEHICLES[NOW.veh], fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), foot = ST.mode === 'foot';
  CC.x = foot ? hero.x : car.x; CC.z = foot ? hero.z : car.z; CC.y = foot ? hero.y : car.y; if (SVI.cam) { CC.x = SVI.cam.x; CC.z = SVI.cam.z; CC.y = SVI.cam.suolo; }
  camera.getWorldDirection(_tv); const l = Math.hypot(_tv.x, _tv.z) || 1; CC.cam.x = camera.position.x; CC.cam.y = camera.position.y; CC.cam.z = camera.position.z; CC.cam.dx = _tv.x / l; CC.cam.dz = _tv.z / l;
  CC.hour = DN.mode === 'day' ? 13 : DN.mode === 'night' ? 23.5 : DN.hour;
  const K = CC.car; K.x = car.x; K.z = car.z; K.y = car.y; K.yaw = car.yaw; K.L = v.L; K.W = car.rib ? car.rib.W : v.W; K.vx = fx * car.u + fz * car.v; K.vz = fz * car.u - fx * car.v;
  CC.driving = !foot; CC.sola = CORSA.on; CC.hero = foot ? hero : null; CC.heroDown = foot && (hero.down > 0 || LIFE.dead); CC.traffic = OPT.traffic !== 'off' ? traffic : null; CC.left = LEFT;
  CC.hire = !foot && !v.two && !v.plane && !v.big && !NOW.dead && car.speed < 1.2 && !HIRE.p;   // fermo accanto a una lucciola: sale
  CC.aim = foot && ARM.firearm() && ARM.aim > 0.7;   // arma spianata: chi la vede si spaventa (gt60)
  crowd.update(dt, CC);
  for (const e of crowd.events) {
    const vol = clamp(1 - Math.hypot(e.x - camera.position.x, e.z - camera.position.z) / 70, 0, 1) ** 2;
    if (e.t === 'hit' || e.t === 'bump') {
      audio.thud(Math.min(6, (e.t === 'hit' ? 1.5 + e.v * 0.35 : 1.5)) * Math.max(vol, 0.3));
      if (e.first) G.st.peds = (G.st.peds || 0) + 1;
      // chi pesa poco (uno scooter) sente l'urto: si rallenta, e oltre una certa velocità si cade
      if (e.player && (ST.mode === 'car' || CORSA.on) && e.t === 'hit') { const k = 1 - clamp(70 / car.S.m, 0.02, 0.3); car.u *= k; car.v *= k; if (NOW.two && e.v > 7) fallOff(e.v / 14); }
    } else if (e.t === 'land') audio.step(Math.min(1.6, e.v / 5) * vol);
    else if (e.t === 'scream') audio.scream(vol, e.f);
    else if (e.t === 'cash') { addMoney(e.v, 'raccolti'); audio.cash(); }
    else if (e.t === 'hands') help.tip('rapina', isTouch ? 'Mani in alto! Tienilo sotto mira un attimo: lascia cadere i soldi e scappa. Passaci sopra per prenderli. Qualcuno però reagisce, o scappa senza pagare.' : 'Mani in alto! Tienilo sotto mira un attimo: lascia cadere i soldi e scappa. Passaci sopra per prenderli. Qualcuno però reagisce, o scappa senza pagare.', 9);
    else if (e.t === 'robbed') G.st.robbed = (G.st.robbed || 0) + 1;
    else if (e.t === 'burnt') G.st.downed = (G.st.downed || 0) + 1;
    else if (e.t === 'dead') { if (e.killer === 'player') { G.st.killed = (G.st.killed || 0) + 1; traffic.alarm(e.x, e.z, 24, 0.7); } RESCUE.dead(e, { inside: !!(INT.st || SV.st), traffic: OPT.traffic !== 'off' }); }
    else if (e.t === 'approach') help.tip('lucciola', 'Di notte, chi aspetta sul bordo della strada sale se ti fermi accanto. Poi cerca un posto tranquillo, senza nessuno intorno, e fermati: costa 5 € al secondo.', 9);
    else if (e.t === 'hire') {
      if (CC.hire && G.money >= 10) { crowd.board(e.p); Object.assign(HIRE, { p: e.p, st: 'ride', t: 0, still: 0, paid: 0, pay: 0, told: false }); flash('Cerca un posto tranquillo e fermati'); }
      else { crowd.refuse(e.p); if (G.money < 10) flash('Servono almeno 10 €'); }
    }
    else if (e.t === 'punch' && ST.mode === 'foot' && !LIFE.dead) {   // un pedone ti colpisce: sussulto, un passo indietro col calcio
      audio.punch(1, e.kick); hero.flinch = 1; hero.stun = Math.max(hero.stun, e.kick ? 0.45 : 0.22); hero.atk = null;
      if (e.kick) { hero.vx = e.dx * 3.2; hero.vz = e.dz * 3.2; }
      hurtHero(e.dmg, 'punch');
      help.tip('botte', isTouch ? 'Ti stanno picchiando: rispondi con [pugno] (tienilo premuto per sinistro, destro e calcio) o scappa.' : 'Ti stanno picchiando: rispondi con E o il tasto sinistro (tieni premuto per sinistro, destro e calcio) o scappa.', 7);
    }
    else if (e.t === 'swing') audio.whoosh(vol * 0.7);
    else if (e.t === 'shove' && ST.mode === 'foot' && !hero.swim) {   // spintone: si arretra di un paio di passi
      hero.vx = e.dx * 4.2; hero.vz = e.dz * 4.2; hero.vy = 2; hero.ground = false; hero.stun = Math.max(hero.stun, 0.8); audio.thud(2.2);
    }
  }
  updateRescue(dt);
}
// ombra di contatto sotto i veicoli vicini (gt60, js/ombre.js); con la luce sotto la scocca accesa la mia si fa più leggera
function updateOmbre() {
  const L = NOW.group.userData.look, neo = L && L.neo; OC.veh = NOW.veh; OC.via = !NOW.group.parent || !NOW.group.visible; OC.yaw = car.yaw + SV.turn; OC.neon = neo && neo.visible ? Math.min(1, neo.material.opacity / 0.7) : 0;
  OC.giu = NOW.fallen || 0; OC.traffic = traffic.cars; OC.cam = camera.position; OMBRE.update(OC);
}
// soccorso: missioni, portelloni, barella, soccorritori; i rumori e le statistiche
const RC = { x: 0, z: 0, cam: null, t: 0, night: 0, traffic: true };
function updateRescue(dt) {
  RC.x = CC.x; RC.z = CC.z; RC.cam = CC.cam; RC.t = ST.t; RC.night = DN.lamps; RC.traffic = OPT.traffic !== 'off';
  RESCUE.update(dt, RC);
  for (const e of RESCUE.events) {
    const vol = clamp(1 - Math.hypot(e.x - camera.position.x, e.z - camera.position.z) / 70, 0, 1) ** 2;
    if (e.t === 'door') audio.thud(e.v * Math.max(vol, 0.05));
    else if (e.t === 'call') help.tip('ambulanza', 'Dopo una strage arriva l\'ambulanza: sulla minimappa è il puntino che lampeggia. Due soccorritori caricano i corpi sulla barella e li portano via.', 9);
    else if (e.t === 'arrive') G.st.rescues = (G.st.rescues || 0) + 1;
  }
}
// lucciola in auto: si cerca un posto senza nessuno intorno, ci si ferma, l'auto dondola, i soldi scendono e la salute sale
// (5 per ogni 5 €, fino a 125). Se si riparte si cerca un altro posto; scende a fine giro, senza soldi,
// se si scende dall'auto, o spaventata se il veicolo va a fuoco.
function endHire(scared) {
  const p = HIRE.p; HIRE.p = null; HIRE.st = '';
  if (p && !p.gone) crowd.unboard(p, CC.car, scared);
  if (HIRE.paid) flash('− ' + HIRE.paid + ' €');
}
function updateHire(dt) {
  if (!HIRE.p) return;
  if (HIRE.p.gone) { HIRE.p = null; HIRE.st = ''; return; }
  const v = VEHICLES[NOW.veh], fire = NOW.dmg && NOW.dmg.fireT >= 0;
  if (ST.mode !== 'car' || NOW.dead || v.two || v.plane || fire) { endHire(ST.mode === 'car'); return; }
  HIRE.t += dt; const slow = car.speed < 0.6; HIRE.still = slow ? HIRE.still + dt : 0;
  if (HIRE.st === 'ride') {
    if (!slow) HIRE.told = false;
    else if (HIRE.still > 1.2) {
      if (crowd.quiet(car.x, car.z, 22) && !(OPT.traffic !== 'off' && traffic.cars.some((c) => !c.dead && !c.wreck && Math.hypot(c.x - car.x, c.z - car.z) < 20))) { HIRE.st = 'busy'; HIRE.t = 0; HIRE.pay = 1; }
      else if (HIRE.t > 150) endHire(false);
      else if (!HIRE.told) { HIRE.told = true; flash('Troppa gente qui: cerca un posto più tranquillo'); }
    }
  } else {
    if (!slow) { HIRE.st = 'ride'; HIRE.t = 0; return; }   // ripartito: si cerca un altro posto
    if ((HIRE.pay -= dt) <= 0) { if (G.money < 5) { endHire(false); return; } HIRE.pay = 1; addMoney(-5); HIRE.paid += 5; hero.hp = Math.min(125, hero.hp + 5); }   // ogni 5 €, 5 di salute (fino a 125)
    if (HIRE.t > 9) endHire(false);
  }
}
// raccolte: si prendono a piedi passandoci sopra, solo se servono (salute non piena, giubbotto non intero)
const PC = { hero: null, x: 0, z: 0, want: (k) => (k === 'health' ? hero.hp < 100 : k === 'armor' ? hero.armor < 100 : ARM.wants(k)) };
function updatePickups(dt) {
  const foot = ST.mode === 'foot'; PC.hero = foot && !LIFE.dead && ST.started ? hero : null; PC.x = foot ? hero.x : car.x; PC.z = foot ? hero.z : car.z;
  PICK.update(dt, PC);
  if (foot && (PC.seeT = (PC.seeT || 0) - dt) <= 0) { PC.seeT = 1; const w = PICK.nearest('weapon', hero.x, hero.z); if (w && Math.hypot(w.x - hero.x, w.z - hero.z) < 35) help.tip('armaVicina', 'Il punto giallo sulla minimappa è un\'arma che gira a mezz\'aria: passaci sopra a piedi per prenderla. Le armi stanno in posti lontani dalle strade.', 9); }
  for (const e of PICK.events) {
    audio.pickup(e.kind);
    if (e.kind === 'health') { hero.hp = Math.max(hero.hp, 100); flash('Salute al massimo'); }
    else if (ARMS[e.kind]) {
      const A = ARMS[e.kind]; ARM.give(e.kind); audio.reload(e.kind); flash(A.throw ? A.n + ' · ' + A.give : A.rocket ? A.n + ' · ' + A.give + ' razzi' : A.n + (A.clip ? ' · ' + A.give + ' colpi' : ''));
      if (A.throw || A.rocket) help.tip('esplosivi', 'Granate e molotov si lanciano verso chi è a tiro (o una quindicina di metri avanti): la granata scoppia dopo due secondi e mezzo, la molotov appena tocca e lascia fuoco. Il lanciarazzi mira anche ai veicoli. Non stare troppo vicino allo scoppio.', 11);
      help.tip('armi', TIP_ARMI(), 12);
    }
    else { hero.armor = 100; flash('Giubbotto antiproiettile'); help.tip('giubbotto', 'Il giubbotto prende i colpi al posto tuo finché regge (la barra blu); non protegge dalle cadute né dal fuoco. Se ne trovano nascosti, lontano dalle strade.', 9); }
  }
}
// ---- mare: barche ferme, barche al largo, scie, urti della mia barca con quelle che girano, l'idrovolante al suo posto
let sprayT = 0, volava = false;
function updateSea(dt) {
  CAMPI.update(dt, camera.position, renderer.domElement.height);   // (gt59 campo)
  MARINA.update(dt, camPos, world); SEA.update(dt, camPos, world); planeHome(dt);
  const busy = (x, z) => Math.hypot(car.x - x, car.z - z) < 12 || LEFT.some((o) => Math.hypot(o.x - x, o.z - z) < 12);
  MARINA.restore(camPos, busy);
  const S = car.S, fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  // sull'acqua davvero (un aereo sulla pista no): scia, spruzzi, tonfo quando ci si posa
  const naviga = (S.boat || S.plane) && !car.fly && !car.ashore && !car.sink && world.groundAt(car.x, car.z) < -0.2;
  if (volava && naviga && car.speed > 5) for (let i = 0; i < 14; i++) { const a = i * 0.449; FX3.spray(car.x + Math.cos(a) * 1.6, car.y + 0.1, car.z + Math.sin(a) * 1.6, Math.cos(a) * 3 + fx * 4, Math.sin(a) * 3 + fz * 4, 1.3); }
  volava = !!car.fly;
  if (naviga && car.speed > 1.2) WAKES.add('me', car.x - fx * S.L * 0.45, car.z - fz * S.L * 0.45, car.yaw, S.W * 0.4, clamp(car.speed / 12, 0.2, 1), SEA.t);
  if (naviga && car.speed > 5 && (sprayT += dt) > 0.05) {   // baffi di prua: spruzzi ai due lati, più larghi più si va forte (gt59)
    sprayT = 0; const k = clamp((car.speed - 5) / 12, 0.15, 1.2), o = S.L * 0.24, w = S.W * 0.42; for (const s of [-1, 1]) FX3.spray(car.x + fx * o - fz * w * s, car.y + 0.1, car.z + fz * o + fx * w * s, fx * car.speed * 0.25 - fz * s * (1.2 + 2 * k), fz * car.speed * 0.25 + fx * s * (1.2 + 2 * k), k);
  }
  WAKES.update(SEA.t, 0.15 + 0.85 * DN.level);
  if (ST.mode === 'car' && isSea(NOW.veh) && !car.fly) {   // contro le barche che girano: spinta e botta
    for (const c of SEA.colliders()) {
      if (Math.abs(c.x - car.x) > 16 || Math.abs(c.z - car.z) > 16) continue;
      for (const [o, r] of car.circles) {
        const cx = car.x + fx * o, cz = car.z + fz * o, dx = cx - c.x, dz = cz - c.z, d = Math.hypot(dx, dz), m = r + c.r; if (d >= m || d < 1e-3) continue;
        const nx = dx / d, nz = dz / d, pen = m - d; car.x += nx * pen; car.z += nz * pen;
        const bf = Math.sin(c.b.yaw), bz = Math.cos(c.b.yaw), vx = fx * car.u + fz * car.v - bf * c.b.u, vz = fz * car.u - fx * car.v - bz * c.b.u, vn = vx * nx + vz * nz;
        if (vn < 0) { car.u *= 0.6; car.v += (nx * fz - nz * fx) * -vn * 0.3; c.b.u *= 0.5; if (-vn > 2 && crashCD <= 0) { crashCD = 0.3; audio.thud(Math.min(4, 1 + -vn * 0.4)); hurtMe(cx - nx * r, cz - nz * r, nx, nz, crashHp(-vn, NOW.veh)); } }
      }
    }
  }
  if (ST.mode === 'car' && isSea(NOW.veh) && !NOW.dead) { const d = car.speed * dt; if (!car.fly) G.st.seaKm = (G.st.seaKm || 0) + d / 1000; }
}
// elaborazioni in marcia (gt58): fiamme dagli scarichi col NOS e negli scoppiettii. Chi non le ha non paga niente
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, FLAMES = new Flames(); let popSeen = 0;
function tuneFx(dt) {
  const S = car.S, k = S.ev ? 0 : SV.st ? (SV.fire && SV.st === 'menu' ? 0.7 : 0) : ST.mode === 'car' ? car.nosF || 0 : 0;   // le elettriche non hanno scarichi
  if (audio.popN !== popSeen) { popSeen = audio.popN; if (S.exh && ST.mode === 'car' && !NOW.dead) FLAMES.burst(0.6 + 0.3 * S.exh); }
  if (k < 0.02 && !FLAMES.on && FLAMES.pop <= 0) return;
  FLAMES.update(dt, k, flameColor(SV.fire ? OFF.shown : NOW.tune), exhaustOf(NOW.veh, NOW.tune), NOW.group, NOW.two ? 0.75 : 1);
}
// segni e fumo delle gomme (gt63, js/sgommate.js); il suggerimento della sgommata esce la prima volta che ci si ferma frenando
function gommeFx(dt) {
  const on = ST.mode === 'car' && !NOW.dead && !SV.st && !car.rib; SGOMME.update(dt, car, NOW.wheels, on);
  if (on && ST.started && inp.brk > 0.5 && !(inp.thr > 0.1) && car.drive.nuova && !car.S.pedal && !car.S.boat && !car.S.volo && Math.abs(car.u) < 0.4 && !car.air) help.tip(NOW.two ? 'sgommaM' : 'sgomma', NOW.two ? (isTouch ? 'Da fermo tieni GAS e FRENO insieme, anche con un pollice a cavallo: la ruota dietro sgomma, e sterzando la moto si gira attorno a quella davanti. In corsa gli stessi due pedali fanno impennare.' : 'Da fermo tieni W e S insieme: la ruota dietro sgomma, e con A o D la moto si gira attorno a quella davanti. In corsa gli stessi due tasti fanno impennare.') : isTouch ? 'Da fermo tieni GAS e FRENO insieme, anche con un pollice a cavallo: le gomme sgommano, e sterzando l\'auto si gira sul posto. Lascia il freno per partire.' : 'Da fermo tieni W e S insieme: le gomme sgommano, e con A o D l\'auto si gira sul posto. Lascia S per partire.', 9);
}
function carEvents() {
  for (const e of car.events.splice(0)) {   // (gt67) tolti prima di gestirli: se uno dà errore non torna a ogni fotogramma
    if (ST.mode === 'car' && JOY.inUso) { if (e.t === 'hit' || e.t === 'crash') PAD.evento('urto', e.v || 14); else if (e.t === 'smash' || e.t === 'whland') PAD.evento('botta'); else if (e.t === 'land') PAD.evento('salto', e.v); }
    if (VOL.evento(e)) continue;   // (gt59 velivoli)
    if (e.t === 'takeoff') { flash('Decollo!'); G.st.flights = (G.st.flights || 0) + 1; audio.thud(0.6); continue; }   // idrovolante (js/car.js)
    if (e.t === 'splashdown') { flash('Ammarato'); audio.thud(1.6); continue; }
    if (e.t === 'crash') { if (!NOW.dead) { flash('Schianto!'); dmgOf(NOW); explodeVehicle({ M: NOW, x: car.x, y: car.y, z: car.z, me: true }); } continue; }
    if (e.t === 'ruote') { audio.thud(1.4); continue; }   // (gt72) di nuovo sulle ruote
    if (e.t === 'hit') ST.hitT = 0; else if (e.t === 'loop') fallOff(0.7); else if (e.t === 'whland') audio.thud(Math.min(2, e.v * 0.4));   // impennata: ribaltata all'indietro, o la ruota che torna giù
    if (e.t === 'hit' || e.t === 'smash') carHitDamage(e); if (e.t === 'land' && e.v > 8 && !NOW.dead) dmgOf(NOW).hp -= 4 * (e.v - 8) ** 1.5 / TOUGH; if (e.t === 'shift') audio.shiftSound(e.up, car); else if (e.t === 'bov') { if (ST.mode === 'car') audio.blowoff(e.k * 1.1); } else if (e.t === 'hit') audio.thud(e.v); else if (e.t === 'land') audio.thud(e.v * 0.5); else if (e.t === 'smash') { G.st.smash++; if (smashCD <= 0) { audio.smash(e.v, e.m); smashCD = 0.06; } } }
}
// suggerimenti vicino alle porte dei negozi (una volta sola per tipo)
let doorT = 0;
// (ognuno vale finché si è fuori e ancora vicino a quella porta: se in coda aspetta troppo, o si entra altrove, non esce più a sproposito)
function doorTips(dt) {
  if ((doorT -= dt) > 0 || !ST.started || BOARD.on) return; doorT = 0.6;
  const [hx, hz] = herePos(), foot = ST.mode === 'foot';
  for (const d of INT.near) {
    const dd = Math.hypot(d.x - hx, d.z - hz), R = d.c === 'armi' ? 25 : d.c === 'auto' ? 18 : d.c === 'bar' || d.c === 'cibo' ? 12 : 14;
    if (dd > R || (!foot && d.c !== 'armi')) continue;   // in auto solo le armerie (come prima)
    const o = { ok: () => !INT.st && Math.hypot(d.x - herePos()[0], d.z - herePos()[1]) < R + 8 };
    if (d.c === 'armi') help.tip('armeria', 'Armeria (il mirino sulla mappa): cammina contro la porta a vetri per entrare; al bancone compri armi, colpi e giubbotto, o vendi le tue armi.', 10, o);
    else if (d.c === 'cura') help.tip('cura', 'Parrucchiere, barbiere o centro estetico (le forbici sulla mappa): entra dalla porta a vetri e siediti sulla poltrona libera. Taglio, colore e barba li vedi subito allo specchio; paghi solo se confermi.', 11, o);
    else if (d.c === 'moda') help.tip('moda', 'Negozio di vestiti (la maglietta sulla mappa): cammina contro la porta a vetri per entrare; davanti allo specchio ti provi i capi prima di comprarli.', 10, o);
    else if (d.c === 'auto') help.tip(d.k === 'motorcycle' ? 'concm' : 'conc', (d.k === 'motorcycle' ? 'Concessionario di moto (la moto bianca sulla mappa)' : 'Concessionario (l\'auto bianca sulla mappa)') + ': entra a piedi dalla porta a vetri; alla scrivania compri un veicolo nuovo, che ti aspetta qui fuori registrato a tuo nome, o vendi il tuo.', 10, o);
    else if (d.c === 'casa') help.tip(d.own ? 'casaTua' : 'casaVendita', d.own ? 'Casa tua (la casetta verde sulla mappa): entra dal portone; accanto al letto dormi e salvi la partita. Il veicolo lasciato sulle righe gialle qui davanti resta.' : 'Casa in vendita (la casetta rossa sulla mappa, il cartello VENDESI): entra dal portone, l\'agente ti fa vedere l\'appartamento.', 10, o);
    else if (d.c === 'bar' || d.c === 'cibo') help.tip('negozi', 'Nei bar e nei ristoranti si entra a piedi: cammina contro la porta a vetri. Dentro, al bancone, si mangia e si beve per rimettersi in salute.', 10, o);
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  if (ST.bg) { last = now; return; }
  if (!(now > last)) { last = Math.min(last, now); return; }   // il primo fotogramma può avere un orario di poco prima di last: un passo all'indietro lascerebbe il gas su da solo
  if (SVI.reg) SVI.reg.inizio(now - last);   // registratore di scatti (js/scatti.js)
  LAV.inizia(now - last); let dt = Math.min(0.05, LAV.passoLiscio(now - last) / 1000); last = now; if (!FOTO.on) ST.t += dt; LAV.scaduti(); LAV.speso(passoUrti(Math.max(0.8, LAV.quota(0.17, 1, 6))));
  padTick(dt); RUOTA.passo(dt);
  radioAir(dt);
  if (!ST.paused) {
    const rdt = dt; if (LIFE.ph === 'down') dt *= 0.4;   // morte: il mondo al rallentatore
    dt *= STUNT.timeK() * RUOTA.tempo;   // salto unico: rallentatore in volo; ruota delle armi aperta: quasi fermo (gt66)
    if (SVI.on || SVI.attesa) dt = SVI.passo(dt);   // attesa: chi spegne la modalità dalla camera libera deve ancora tornare coi piedi per terra
    readInput(dt); snapAfterTeleport(dt); CORSA.passo(dt);
    if (INT.shown) {   // dentro un negozio: fuori è tutto fermo (traffico, pedoni, scoppi, raccolte, navigatore); passa solo il tempo
      updateFoot(dt); INT.update(dt, false); HEIST.update(dt); FX3.update(dt, camera); MENU.update(dt); updateLife(rdt);
      ARM.draw(dt); updateArmsHud(); audio.update(dt, car, 0, 0); VOL.son.update(dt, car, 0); updateCity(dt);
    } else {
    car.T = SEA.t;   // un orologio solo per le onde: quello del mare disegnato
    if (SVI.fermo) car.events.length = 0;   // camera libera o terreno in arrivo: il giocatore resta fermo dov'è
    else if (ST.mode === 'car') {
      { const a = Math.sin(car.yaw), b = Math.cos(car.yaw); VPRIMA[0] = a * car.u + b * car.v; VPRIMA[1] = b * car.u - a * car.v; }
      car.update(dt, ST.started && !SV.st && !ACT.hold() ? inp : { thr: 0, brk: 0, steer: 0, hand: 1 });   // conto alla rovescia di una gara: fermo
    } else { car.update(dt, CORSA.guida(dt)); updateFoot(dt); }
    updateService(dt); updateNav(dt); guidate(dt);
    { const [hx, hz] = herePos(); INT.update(dt, ST.mode === 'foot' && ST.started && !LIFE.dead && !(hero.down > 0) && !MENU.open && !SV.st && !MAP.open && !BOARD.on, hx, hz, ST.mode === 'car' && ST.started && !LIFE.dead && !MAP.open); }   // le porte attorno a dove si è davvero (anche in auto)
    if (INT.shown) {   // appena entrati (la stanza è pronta e l'eroe ci è dentro): fuori si ferma già da questo fotogramma, non si fa sparire la strada
      ARM.draw(dt); updateArmsHud(); audio.update(dt, car, 0, 0); VOL.son.update(dt, car, 0); updateCity(dt);
    } else {
    doorTips(dt);
    NFX.update(dt, NAV, ST.mode !== 'car', camera.position);
    if (ST.mode === 'car') $('#stam').classList.remove('show');
    carEvents();
    smashCD -= dt; crashCD -= dt; VOL.update(dt); volaAlto(); updateSea(dt); updateLeft(dt); world.updateDebris(dt); if (traffic.caduti) traffic.caduta(dt, camPos.x, camPos.z); updateCaselli(world, dt, ST.mode === 'car' ? car.x : hero.x, ST.mode === 'car' ? car.z : hero.z, ST.mode === 'car' ? car.speed : 0, traffic.cars); if (FLEE.length) updateFlee(dt); if (ST.started && OPT.traffic !== 'off' && !VOL.q.alto) updateTraffic(dt); CAPO.passo(dt); if (ST.started && OPT.peds !== 'off' && !VOL.q.muti) { updateCrowd(dt); updateHire(dt); }
    car.events.length = 0; if (ST.started) updateExplosives(dt); updateDamage(dt); BOARD.tick(dt); updatePickups(dt); updateLife(rdt);
    RACKS.update(dt, camPos); bumpBikes();   // bici in sosta (js/bicycles.js)
    updateActs(dt); updateHomes(dt);
    alarmCD -= dt; if (ST.mode !== 'foot') { ARM.idle(); MS.q = false; } ARM.draw(dt); updateArmsHud();
    audio.update(dt, car, ST.mode === 'car' ? inp.thr : 0, car.S.volo ? 0 : ST.mode === 'car' ? 1 : 0.75 * clamp(1 - Math.hypot(hero.x - car.x, hero.z - car.z) / 30, 0, 1) ** 2);
    updateCity(dt);
    }
    }
    dt = rdt;
  } else { audio.nosHiss(0); VOL.son.update(dt, car, 0); }   // in pausa il sibilo del NOS non resta acceso, e nemmeno elica, rotore e cicalino di stallo (gt59)
  if (FOTO.on) dt = 0;   // (gt71 foto) in posa: anche ruote, pieghe e pose restano a metà gesto. La camera della foto ha il suo orologio
  // auto: posa e ruote
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  const PCg = NOW.group; PCg.position.set(car.x, car.yS + 0.02 + (NOW.rideY || 0), car.z);
  if (car.rib) { PCg.position.copy(car.rib.pos); PCg.quaternion.copy(car.rib.quat); } else {   // (gt72)
  PCg.rotation.set(0, 0, 0); PCg.rotateY(car.yaw + SV.turn); PCg.rotateX(-car.pitch - car.bodyPitch);
  if (NOW.two && car.wh > 0.001 && !NOW.fallen) {   // impennata: gira attorno alla ruota dietro (sale e arretra il centro)
    const b = car.S.b, w = car.wh; PCg.position.x -= fx * b * (1 - Math.cos(w)); PCg.position.z -= fz * b * (1 - Math.cos(w)); PCg.position.y += b * Math.sin(w) + (car.drive.nuova ? car.S.r * (1 - Math.cos(w)) : 0); PCg.rotateX(-w);   // (gt63) la gomma dietro rotola, non affonda
  }
  if (NOW.two) {   // piega in curva (verso l'interno, come vuole la velocità), su un fianco se è caduto
    // in marcia la piega è quella della fisica (car.lean, che si costruisce piano), da fermi sul cavalletto
    const nuova = car.drive.nuova && ST.mode === 'car', PIEGA = nuova ? 0.95 : 0.75, want = NOW.fallen || (BOARD.lean ?? (ST.mode === 'car' ? clamp(-car.lean, -PIEGA, PIEGA) + PEDAL.tilt + MOTO.tilt : 0.18));   // PEDAL.tilt: in bici, dondolio sui pedali e piede a terra   // BOARD.lean: salendo o scendendo
    leanNow += (want - leanNow) * Math.min(1, dt * (NOW.fallen ? 8 : nuova ? 45 : ST.mode === 'car' ? 20 : 6)); PCg.rotateZ(leanNow); if (nuova && !NOW.fallen) PCg.position.y += largoGomma(VEHICLES[NOW.veh].P) / 2 * Math.abs(Math.sin(leanNow));   // coricata poggia sul fianco della gomma: sale di quel tanto, le ruote non affondano
    if (NOW.fallen) PCg.position.y += 0.12 * Math.abs(leanNow) / 1.42;
  } else PCg.rotateZ(clamp(-car.roll, -0.3, 0.3) - car.bodyRoll);   // (gt60) si inclina con la strada: prima su una pendenza di traverso un fianco restava sospeso
  }
  if (HIRE.st === 'busy') { const k = Math.sin(HIRE.t * 8.5); PCg.rotateZ(0.016 * k); PCg.position.y += 0.012 * Math.abs(k); }
  // inclinazione laterale dal terreno: rotazione attorno all'asse longitudinale
  // ruote sulla strada, scocca sulle molle (gt60): ogni asse segue il suolo sotto di sé, entro la corsa (sui due ruote la forcella è un pezzo solo)
  const ferme = NOW.two || car.S.volo || car.S.boat || SV.st || car.air || car.rib, inS = ferme ? 0 : Math.sin(car.pitch + car.bodyPitch), GI = NOW.corsa, corsa = (h, l) => clamp(h - car.dS - inS * l, GI ? GI[0] : -0.09, GI ? GI[1] : 0.07), wF = ferme ? 0 : corsa(car.hF, car.pw), wB = ferme ? 0 : corsa(car.hB, -car.pw), inR = Math.sin(car.bodyRoll);   // inR: la scocca si corica in curva, le ruote restano giù
  for (const w of NOW.wheels) { if (!NOW.two && w.spin.position) w.spin.position.y = (w.front ? wF : wB) + (ferme ? 0 : w.steer.position.x * inR); else if (w.spin.position) w.spin.position.y = car.drive.nuova && !NOW.fallen ? -Math.sin(car.bodyPitch) * w.steer.position.z : 0; if (w.prop || car.S.volo) w.spin.rotation.x = car.wheelRot; else { const d = car.wheelRot - giroV[0] + (w.front ? 0 : car.rotR - giroV[1]); if (d) w.spin.rotation.x = (w.spin.rotation.x + passoVisto(d, passoMax(w.spin.geometry))) % (Math.PI * 2); } if (w.front) w.steer.rotation.y = car.steer * (NOW.two ? 0.5 : 1); }
  giroV[0] = car.wheelRot; giroV[1] = car.rotR;
  poseRider(dt); if (!ST.paused) { tuneFx(dt); gommeFx(dt); }
  NOW.night(ST.mode === 'car' || CORSA.on || (car.S.volo && car.fly) ? luciMie() : 0); neonLevel(NOW, NOW.dead || (ST.mode !== 'car' && !SV.st) ? 0 : SV.st ? 0.5 : 0.1 + 0.6 * DN.lamps);
  NOW.lamps(ST.mode === 'car' && (inp.brk > 0 && car.gear !== -1 || car.hand || car.reg > 0.08), car.gear === -1);   // reg: anche il recupero di un'elettrica accende gli stop (gt65)
  if (ST.siren) NOW.siren((ST.t * 2.4) % 1 + 0.001);
  // mondo
  const [px, pz] = SVI.cam ? SVI.cam.p : herePos();   // con la camera libera il mondo si carica attorno a lei
  if (VOL.q.on && !SVI.cam) { const p = VOL.para.on, V = p ? [VOL.para.vx, 0, VOL.para.vz] : car.A.V; VOL.q.riquadri(px, pz, V[0], V[2]); }   // (gt59 velivoli)
  else { VOL.q.terra(); const lead = ST.mode === 'car' && !SVI.cam ? Math.min(110, 2.8 * car.speed) : 0; world.update(px + fx * lead, pz + fz * lead, LAV.quota(0.18, 1.5, 6)); }
  LAV.speso(world.speso);
  updateCamera(dt); updateOmbre(); if (!ST.paused) SPINTA.passo(dt, camera);
  if (ST.shake > 0 && !FOTO.on) { ST.shake -= dt * 1.5; const k = Math.max(0, ST.shake) * 0.35 * SCOSSE(); camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k; camera.position.z += (Math.random() - 0.5) * k; }
  if (car.nosF > 0.02 && ST.mode === 'car' && !ST.paused && !CALM) { const k = 0.022 * car.nosF; camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k; camera.position.z += (Math.random() - 0.5) * k; }   // NOS: trema appena
  // sole e ombre seguono il giocatore
  const py = SVI.cam ? SVI.cam.suolo : ST.mode === 'car' ? car.y : hero.y;
  dayNight(ST.paused ? 0 : dt, fx, fz);
  sun.position.set(px + SUN_DIR.x * 200, py + SUN_DIR.y * 200, pz + SUN_DIR.z * 200); sun.target.position.set(px, py, pz);
  sky.position.copy(camera.position); if (!INT.shown) world.fac.passo(camera.position.x, camera.position.y, camera.position.z);   // (gt62) balconi veri vicino alla camera; dentro casa restano quelli davanti alla finestra (windowView)
  MARE.update(SEA.t, camera.position);   // stesso orologio delle barche
  // HUD
  if (ST.started) updateCmd(dt);
  streetT -= dt; if (streetT <= 0 && !INT.shown) { streetT = 0.4; const tn = ST.mode === 'car' && world.tunnelAt ? world.tunnelAt(px, pz, car.y) : null; const r = tn ? null : world.nearestRoad(px, pz, 25, true); const nv = tn || (r ? r.name : ''); if (nv !== $('#street').textContent) $('#street').textContent = nv; }
  miniT -= dt; if (miniT <= 0 && OPT.mini && !INT.shown && M3.ora(-miniT)) { miniT = M3.passoMini; drawMini(px, pz, ST.mode === 'car' ? car.yaw : hero.a); }
  if (ST.mode === 'car') drawGauge();
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) $('#flash').classList.remove('show'); }
  if (car.inWater > 2.5 && !SVI.fermo && ST.mode === 'car') { resetCar(); flash('Splash! Ti rimetto in strada'); G.st.splash++; }
  if (ST.started && !ST.paused) updateGame(dt);
  fpsN++; fpsT += dt; if (fpsT > 1) { fps = fpsN / fpsT; fpsN = 0; fpsT = 0; if (showStats) statsEl.textContent = `${fps.toFixed(0)} fps  tiles ${world.tiles.size}  draw ${renderer.info.render.calls}  tri ${(renderer.info.render.triangles / 1000).toFixed(0)}k\n${car.x.toFixed(0)},${car.z.toFixed(0)} rpm ${car.rpm.toFixed(0)} g${car.gear}`; }
  if (MAP.open && M3.pronta) { if (M3.passo(dt)) mapDraw(); }   // (gt73) a mappa aperta si disegna solo lei, e solo quando cambia
  else if (INT.shown) { lampUpdate(camera, INT.lamps); renderer.render(INT.scene, camera); }   // dentro: solo le luci della stanza
  else { cityLights(); world.arriva(ST.started ? 6e5 : 3e6); SCALDA.passo(); PROV.passo(ST.started ? 1 : 8); passoUniti(); GLASSES.update(traffic, world, camera.position); if (!FOTO.ferma) renderer.render(scene, camera); }
  if (M3.pronta && OPT.mini && ST.started && !INT.shown && !FOTO.on && !MAP.open) M3.mostra(!ST.paused, DN.lamps);
  if (FOTO.on) FOTO.dopo();   // (gt71)
  if (!ST.started || (ST.paused && !FOTO.on)) LAV.fila(ST.started ? 8 : 45); else LAV.passo();   // a gioco fermo si va di filato
  if (SVI.on) { RI.calls = renderer.info.render.calls; RI.tri = renderer.info.render.triangles; SVI.fine(dt); if (SVI.reg) SVI.reg.fine(); }
}
requestAnimationFrame(frame);
