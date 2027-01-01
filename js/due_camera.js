// La camera delle due ruote (valori di ricerca/fisica/moto_giochi.md, capitolo 5; quelli segnati lì con [S] sono scelte da provare guidando). Da dietro: insegue il
// baricentro e non il punto a terra, cedendo di lato, così le ruote si vedono uscire da sotto a chi guida; rolla di una parte sola della piega, in ritardo; guarda
// un po' dentro la curva; si allontana col gas e si avvicina in frenata. Dal casco: sta negli occhi di chi guida e rolla di più.
//   const S = nuovaCamera(); camera(S, t, dt, cfg); S.applica(camera3)        cfg: { ...CAMERA, vista: 'dietro' | 'casco', sterzo, gx, gy, casco, libera }
// t: il corpo della fisica (p, v, yaw, u, lean, om, becco, h). Non usa three.js per i conti: si prova anche in Node.
export const CAMERA = {
  rollio: 0.28, rollioMax: 15, ritardo: 7,        // quanta piega si vede (0…0,5), fino a quanti gradi, prontezza (rad/s)
  cede: 6, cedeMax: 0.35,                         // cedimento laterale: molla (rad/s) e metri al più. cede 0: inchiodata alla moto
  dist: 3.9, gas: 0.60, freno: 0.65,              // metri; quanto si allontana col gas a 0,8 g e si avvicina frenando a 1 g
  alta: 1.75, mira: 1.0, fov: [58, 74], guarda: 0.20, leva: 0.10,   // altezza dell'occhio e del punto guardato sul suolo; campo visivo da fermo e forte; sguardo in curva
  rollioCasco: 0.40, fovCasco: [68, 80], giuCasco: 0.24, indietro: 0.11,   // dal casco si guarda un po' in giù, così si vedono manubrio e strumenti
  resta: 0.55,                                    // quanto resta indietro nelle svolte piano (0…1): la moto si vede girare, un po' di fianco. Forte no
  trema: 1, liscio: 0, ferma: false };  // liscio: quanto, dal casco, si smorzano i colpi della strada (0…1). ferma: niente rollio, niente tremito, per chi sta male
const { sin, cos, atan2, exp, min, max, abs, PI } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, giro = (a) => atan2(sin(a), cos(a));
const molla = (o, x, v, c, dt, w, z) => { const f = 1 + 2 * dt * z * w, d = f + dt * dt * w * w; o[v] = (o[v] + dt * w * w * (c - o[x])) / d; o[x] += dt * o[v]; return o[x]; };
export function nuovaCamera() {
  return { nuova: true, pos: [0, 2, 0], mira: [0, 1, 0], roll: 0, fov: 60, y: 0, h: 0, sg: 0, ro: 0, rv: 0, lx: 0, lv: 0, d: 0, dv: 0, ax: 0, u0: 0, t: 0, xx: 0, zz: 0, vista: '',
    applica(c) { c.up.set(0, 1, 0); c.position.set(this.pos[0], this.pos[1], this.pos[2]); c.lookAt(this.mira[0], this.mira[1], this.mira[2]); c.rotateZ(this.roll); if (abs(c.fov - this.fov) > 0.02) { c.fov = this.fov; c.updateProjectionMatrix(); } } };
}
// gli occhi di chi è attaccato al mezzo (casco, cofano) su un cordolo: l'altezza che la camera prende davvero in F.a, il becco in F.b. Segue salite e dossi senza restare indietro (sa anche quanto in fretta
// si sale), e si tiene solo una parte dei colpi secchi: al più 12 cm. k: 0 come viene, 1 il più liscio. Chi salta di colpo da un'altra parte ricomincia da lì
export const liscia = (F, y, b, dt, k) => { if (!F.va || abs(y - F.y) > 1.5) { F.va = true; F.y = y; F.v = 0; F.q = b; } F.y += F.v * dt; const e = y - F.y; F.y += e * (1 - exp(-dt * 12)); F.v += e * 36 * min(dt, 0.03); F.q += (b - F.q) * (1 - exp(-dt * 7)); F.a = y - k * clamp(y - F.y, -0.12, 0.12); F.b = mix(b, F.q, k); return F; };
export function camera(S, t, dt, cfg = CAMERA) {
  const K = cfg, v = Math.hypot(t.v[0], t.v[2]), km = v * 3.6, r = clamp(t.om[1], -2, 2), s = -clamp(K.sterzo || 0, -1, 1), phi = clamp(t.lean, -1.3, 1.3), suolo = t.p[1] - altezza(t), nuova = S.nuova || S.vista !== K.vista; dt = clamp(dt, 1e-4, 0.1); S.t += dt;
  const dove = v > 2 && t.u > 0 ? atan2(t.v[0], t.v[2]) : t.yaw, rotta = t.yaw + clamp(giro(dove - t.yaw), -0.8, 0.8) * sst(2, 8, v) * 0.75;
  if (nuova) { S.nuova = false; if (S.li) S.li.va = false; S.vista = K.vista; S.y = rotta; S.h = suolo; S.sg = S.ro = S.rv = S.lx = S.lv = S.d = S.dv = S.ax = 0; S.u0 = t.u; S.fov = 0; }
  S.ax += (clamp((t.u - S.u0) / dt / 9.81, -1.4, 1.4) - S.ax) * min(1, dt * 10); S.u0 = t.u; S.h += (suolo - S.h) * (1 - exp(-dt * (suolo > S.h ? 6 : 10)));
  // sguardo dentro la curva, campo visivo, rollio
  const casco = K.vista === 'casco', G = casco ? 0.35 : 0.20, sg = clamp((casco ? 0.25 : K.guarda) * r + (casco ? 0.12 : K.leva) * s * sst(2, 8, v), -G, G); S.sg += (sg - S.sg) * (1 - exp(-dt / (casco ? 0.22 : 0.35)));
  const F = casco ? K.fovCasco : K.fov, fo = mix(F[0], F[1], 0.25 * sst(15, 50, km) + 0.75 * sst(45, 200, km));   // un quarto si apre già in città: a 30 all'ora la strada deve scorrere
  S.fov = S.fov ? S.fov + (fo - S.fov) * (1 - exp(-dt / 0.3)) : fo; const gr = K.ferma ? 0 : casco ? K.rollioCasco : K.rollio, mx = (casco ? 32 : K.rollioMax) * PI / 180; molla(S, 'ro', 'rv', mx * Math.tanh(gr * phi / mx), dt, casco ? 12 : K.ritardo, 1);
  // tremito: onde di passo diverso che non si ripetono, mai un numero a caso per fotogramma
  const tr = K.ferma ? 0 : K.trema * (casco ? 0.5 : 1) * sst(110, 200, km) * 0.15 * PI / 180, n1 = (sin(S.t * 97) + sin(S.t * 131 + 1) + sin(S.t * 157 + 2)) / 2.2, n2 = (sin(S.t * 109 + 0.5) + sin(S.t * 143 + 2)) / 1.7, gx = K.gx || 0, gy = K.gy || 0;
  if (casco) {
    const o = K.casco || testa(t, K), a = t.yaw + S.sg + gx, L = K.liscio > 0 ? liscia(S.li || (S.li = { va: false, y: 0, v: 0, q: 0, a: 0, b: 0 }), o[1], t.becco || 0, dt, K.liscio) : null, b = clamp((L ? L.b : t.becco || 0) * 0.5, -0.5, 0.5) - (K.giuCasco ?? 0.24) - gy * 0.5 + tr * n2; const di = K.indietro ?? 0.11; S.pos[0] = o[0] - sin(t.yaw) * di; S.pos[1] = (L ? L.a : o[1]) - di * 0.35; S.pos[2] = o[2] - cos(t.yaw) * di; S.mira[0] = S.pos[0] + sin(a) * cos(b); S.mira[1] = S.pos[1] + sin(b); S.mira[2] = S.pos[2] + cos(a) * cos(b); S.roll = S.ro + tr * n1; return S;   // da dietro e dal casco la piega a sinistra inclina la camera a sinistra: il mondo va dall'altra parte
  }
  S.y += giro(rotta - S.y) * (1 - exp(-dt * mix(mix(5.5, 1.5, K.resta ?? 0), 6, sst(35, 95, km)))); const a = S.y + gx, bx = -sin(a), bz = -cos(a), lx = cos(a), lz = -sin(a);
  // cedimento di lato: la camera insegue lo spostamento del baricentro rispetto alla strada che stava facendo
  if (K.cede > 0) { const vl = t.v[0] * lx + t.v[2] * lz, des = K.cedeMax * Math.tanh(vl / K.cede / max(0.01, K.cedeMax)); molla(S, 'lx', 'lv', des, dt, K.cede, 0.9); } else S.lx = 0;
  const allunga = clamp(S.ax / 0.8, 0, 1) * K.gas + clamp(S.ax, -1, 0) * K.freno; molla(S, 'd', 'dv', allunga, dt, 4, 0.8); let D = (K.dist + S.d) * (K.stretta || 1); const ty = S.h + K.mira, ay = S.h + K.alta + gy * 4, px = t.p[0] - lx * S.lx, pz = t.p[2] - lz * S.lx;
  if (K.libera) D = K.libera(px, ty, pz, bx, bz, D, ay);   // la pagina dice quanto spazio c'è prima del muro
  S.pos[0] = px + bx * D; S.pos[1] = mix(ty, ay, min(1, D / K.dist)); S.pos[2] = pz + bz * D; const q = S.y + gx + S.sg * 0.6, L = 4.5; S.mira[0] = px + sin(q) * L + lx * tr * n1 * 8; S.mira[1] = ty - 0.02 + tr * n2 * 8; S.mira[2] = pz + cos(q) * L + lz * tr * n1 * 8; S.roll = S.ro; return S;
}
const altezza = (t) => { const h = t.h || 0.6, c = cos(clamp(t.lean, -1.3, 1.3)); return (h - 0.07) * c + 0.07; };   // dal suolo al baricentro con le gomme tonde
const _o = [0, 0, 0]; function testa(t, K) { const R = t.R, y = (K.occhi || 0.86), z = K.occhiZ || 0.12; for (let i = 0; i < 3; i++) _o[i] = t.p[i] + R[3 + i] * y + R[6 + i] * z; return _o; }
