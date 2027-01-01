// Il peso negli urti (gt63): la scocca che balla sulle molle dopo una botta (la mia auto, quelle spinte, il traffico) e la spinta
// della camera, che va dove andava l'auto e torna con un paio di oscillazioni. Sotto i 4 m/s di colpo la camera non si muove.
import { urtato } from './ribalta.js?v=gt102';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// b.mol: i numeri delle sue molle (gt72, js/molle.js), gli stessi di quando la si guida: una sportiva sussulta poco e si ferma subito
// veicolo libero (js/bodies.js): cambio di velocità (dx, dz) nel mondo → beccheggio b.bp e rollio b.br (rad) che si smorzano da soli
export function sussulta(b, dx, dz, peso = 1) {   // peso: quanto conta per ribaltarsi (gt72)
  urtato(b, dx, dz, peso);
  const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), k = 0.26 * clamp(1500 / (b.m || 1500), 0.45, 1.3) * (b.mol ? b.mol.uk : 1); if (dx * dx + dz * dz < 0.6) return;
  b.bpv = clamp((b.bpv || 0) + (dx * fx + dz * fz) * k, -3, 3); b.brv = clamp((b.brv || 0) - (dx * fz - dz * fx) * k * 1.2, -3.4, 3.4); b.balla = true;
}
export function ballo(b, dt) {
  if (!b.balla) return; const M = b.mol, w = M ? M.uw : 13, z = M ? 2 * M.uz * w : 5.5; b.bp = b.bp || 0; b.br = b.br || 0; b.bpv = b.bpv || 0; b.brv = b.brv || 0;
  b.bpv += (-w * w * b.bp - z * b.bpv) * dt; b.bp += b.bpv * dt; b.brv += (-w * w * b.br - z * b.brv) * dt; b.br += b.brv * dt;
  if (Math.abs(b.bp) + Math.abs(b.br) < 0.002 && Math.abs(b.bpv) + Math.abs(b.brv) < 0.03) { b.bp = b.br = b.bpv = b.brv = 0; b.balla = false; }
}
export class Spinta {
  constructor() { this.x = this.y = this.z = this.vx = this.vy = this.vz = this.r = this.vr = 0; this.on = false; }
  // (dx, dz): cambio di velocità dell'auto (m/s); k: quanto ne vuole il giocatore (0..1). La camera, per inerzia, va dalla parte opposta
  dai(dx, dz, k = 1) {
    const v = Math.hypot(dx, dz); if (v < 4 || k <= 0) return; const a = clamp((v - 4) / 20, 0, 1) ** 0.8 * k * (5 + 4.5 * clamp((v - 13) / 15, 0, 1)) / v;   // oltre i 50 all'ora il colpo cresce più in fretta
    this.vx = clamp(this.vx - dx * a, -9.5, 9.5); this.vz = clamp(this.vz - dz * a, -9.5, 9.5); this.vy = clamp(this.vy - v * a * 0.45, -4, 4); this.vr += (Math.random() < 0.5 ? -1 : 1) * v * a * 0.16; this.on = true;
  }
  passo(dt, cam) {
    if (!this.on) return; const w = 20, z = 13; dt = Math.min(dt, 0.034);
    for (let i = 0; i < 2; i++) for (const [p, q] of ASSI) { this[q] += (-w * w * this[p] - z * this[q]) * dt / 2; this[p] += this[q] * dt / 2; }
    cam.position.x += this.x; cam.position.y += this.y; cam.position.z += this.z; cam.rotateZ(this.r);
    if (Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z) + Math.abs(this.r) < 0.001 && Math.abs(this.vx) + Math.abs(this.vy) + Math.abs(this.vz) + Math.abs(this.vr) < 0.02) { this.x = this.y = this.z = this.vx = this.vy = this.vz = this.r = this.vr = 0; this.on = false; }
  }
}
const ASSI = [['x', 'vx'], ['y', 'vy'], ['z', 'vz'], ['r', 'vr']];
