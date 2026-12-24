// Comandi di volo (gt59): traduce tastiera, dita e controller negli ingressi di js/volo.js (pitch, roll, yaw, thr, brk).
//   levetta (telefono: la zona dello sterzo diventa a due assi; controller: levetta sinistra; tastiera: frecce o WASD)
//     di lato inclina, tirata verso di sé (giù) alza il muso, spinta avanti (su) lo abbassa. «inverti» scambia su e giù
//   GAS (Maiusc, il grilletto del gas, zona GAS) alza la manetta, FRENO (Spazio, il grilletto del freno, zona FRENO) la abbassa; sull'elicottero sale e scende
//   timone: Q ed E, i due tasti del controller (js/pad.js), i due pulsanti sul telefono (touch.yawL, touch.yawR)
// A terra W (freccia su) vale anche da gas, come in auto, finché non la si lascia dopo il decollo: chi prova come con la macchina
// decolla lo stesso, e da lì in poi W abbassa il muso. Lo stesso S (freccia giù) a terra frena.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fine = (v, e) => Math.sign(v) * Math.abs(v) ** e;   // più fine al centro
const S = { p: 0, r: 0, y: 0, su: false, giu: false };
export function azzeraVolo() { S.p = S.r = S.y = 0; S.su = S.giu = false; }
// inp: gli stessi ingressi della guida (li riscrive); C: { K tasti, touch, pad, car, inverti, tilt: inclinazione del telefono o null }
export function comandiVolo(dt, inp, C) {
  const { K, touch, pad, car } = C, A = car.A, fly = car.fly, heli = !!car.S.volo.heli, h = A ? A.h : 0;
  const su = !!(K.ArrowUp || K.KeyW), giu = !!(K.ArrowDown || K.KeyS), dx = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0);
  // W e S presi a terra restano gas e freno finché non si lasciano; con la manetta su S è già la cloche, per staccare il muso (sull'elicottero fino a sei metri, poi W porta avanti)
  if (!fly) { S.su = su; S.giu = giu && (S.giu || heli || !A || (A.lev < 0.3 && !(K.ShiftLeft || K.ShiftRight))); } else { if (!su || (heli && h > 6)) S.su = false; if (!giu) S.giu = false; }
  let thr = Math.max(K.ShiftLeft || K.ShiftRight ? 1 : 0, S.su ? 1 : 0, touch.gas || 0), brk = Math.max(K.Space ? 1 : 0, S.giu ? 1 : 0, touch.brake || 0, touch.hand || 0);
  // i tasti non sono una levetta: ci si arriva in un quarto di secondo, così un colpetto è una correzione piccola
  const kp = (giu && !S.giu ? 1 : 0) - (su && !S.su ? 1 : 0), ky = (K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0), go = (k, t, up) => { const d = t - S[k], v = (t && Math.sign(t) !== -Math.sign(S[k]) ? up : 7) * dt; S[k] += clamp(d, -v, v); };
  go('p', kp, 3.6); go('r', dx, 4.2); go('y', ky, 4);
  let p = S.p, r = S.r, y = S.y;
  if (touch.slide || touch.slideY) { r = fine(touch.slide || 0, 1.35); p = fine(touch.slideY || 0, 1.35); }
  if (C.tilt !== null && C.tilt !== undefined && !touch.slide) r = C.tilt;
  if (touch.yawL || touch.yawR) y = (touch.yawR ? 1 : 0) - (touch.yawL ? 1 : 0);
  if (pad) {
    if (pad.lx || pad.ly) { r = fine(pad.lx, 1.4); p = fine(pad.ly, 1.4); }
    const ys = pad.tenuto('timoneSx'), yd = pad.tenuto('timoneDx'); thr = Math.max(thr, pad.forza('gas')); brk = Math.max(brk, pad.forza('freno')); if (ys || yd) y = (yd ? 1 : 0) - (ys ? 1 : 0);   // le azioni e i loro tasti stanno in js/pad.js
  }
  // l'elicottero va dove si spinge la levetta: «inverti» vale solo per il muso degli aerei
  if (C.inverti && !heli) p = -p;
  inp.thr = clamp(thr, 0, 1); inp.brk = clamp(brk, 0, 1); inp.pitch = clamp(p, -1, 1); inp.roll = clamp(r, -1, 1); inp.yaw = clamp(y, -1, 1);
  inp.hand = 0; inp.nos = 0; inp.wh = 0; inp.steer = 0; inp.analog = true;
  return inp;
}
