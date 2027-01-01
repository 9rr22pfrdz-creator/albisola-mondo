// Specchio vero per gli interni (gt46): una lastra che riflette la stanza, l'eroe compreso (negozi di vestiti, parrucchieri…).
// Come il Reflector degli esempi di three.js: prima di disegnare la lastra si disegna la stanza vista dalla camera
// specchiata (con il piano dello specchio come piano di taglio) in una tela fuori schermo, poi la lastra la proietta.
// Le luci delle stanze (js/daynight.js lampUpdate) sono nello spazio della camera: per la camera specchiata si ricalcolano e
// dopo si rimettono quelle della camera vera. Si disegna solo quando la lastra è inquadrata e guarda verso la camera.
//   new Mirror(w, h, { lamps, scale, tint }) → .mesh (piano w × h che guarda +z nel suo spazio), .dispose()
import * as THREE from 'three';
import { lampUpdate } from './daynight.js?v=gt102';

const _p = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _v = new THREE.Vector3(), _t = new THREE.Vector3(), _l = new THREE.Vector3();
const _r = new THREE.Matrix4(), _pl = new THREE.Plane(), _cp = new THREE.Vector4(), _q = new THREE.Vector4(), _sz = new THREE.Vector2();
export const CAPO = { f: null };   // (gt89) in prima persona la testa del personaggio non si disegna, ma allo specchio c'è: f(si) la rimette e la ritoglie (js/prima.js)
let busy = false;   // uno specchio non si disegna dentro un altro (niente rimbalzi all'infinito)

export class Mirror {
  constructor(w, h, o = {}) {
    this.lamps = o.lamps || []; this.scale = o.scale ?? 0.6; this.cam = new THREE.PerspectiveCamera();
    this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
    this.tm = new THREE.Matrix4();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: this.rt.texture }, tm: { value: this.tm }, tint: { value: new THREE.Color(o.tint || '#e9eef0') } },
      vertexShader: 'uniform mat4 tm; varying vec4 vUv; void main() { vUv = tm * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D tMap; uniform vec3 tint; varying vec4 vUv; void main() { gl_FragColor = vec4(texture2DProj(tMap, vUv).rgb * tint, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat);
    this.mesh.onBeforeRender = (renderer, scene, camera) => this.draw(renderer, scene, camera);
  }
  draw(renderer, scene, camera) {
    if (busy) return;
    const M = this.mesh, V = this.cam;
    _p.setFromMatrixPosition(M.matrixWorld); _c.setFromMatrixPosition(camera.matrixWorld);
    _r.extractRotation(M.matrixWorld); _n.set(0, 0, 1).applyMatrix4(_r);
    _v.subVectors(_p, _c); if (_v.dot(_n) > 0) return;   // la camera è dietro lo specchio
    // camera specchiata: posizione, punto guardato e "su" riflessi sul piano
    _v.reflect(_n).negate().add(_p);
    _r.extractRotation(camera.matrixWorld); _l.set(0, 0, -1).applyMatrix4(_r).add(_c);
    _t.subVectors(_p, _l).reflect(_n).negate().add(_p);
    V.position.copy(_v); V.up.set(0, 1, 0).applyMatrix4(_r).reflect(_n); V.lookAt(_t);
    V.far = camera.far; V.updateMatrixWorld(); V.projectionMatrix.copy(camera.projectionMatrix);
    this.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(V.projectionMatrix).multiply(V.matrixWorldInverse).multiply(M.matrixWorld);
    // piano di taglio obliquo (non si vede quello che sta dietro lo specchio)
    _pl.setFromNormalAndCoplanarPoint(_n, _p).applyMatrix4(V.matrixWorldInverse); _cp.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant);
    const e = V.projectionMatrix.elements;
    _q.set((Math.sign(_cp.x) + e[8]) / e[0], (Math.sign(_cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    _cp.multiplyScalar(2 / _cp.dot(_q)); e[2] = _cp.x; e[6] = _cp.y; e[10] = _cp.z + 1 - 0.003; e[14] = _cp.w;
    // la tela segue la grandezza dello schermo (un po' più piccola)
    renderer.getDrawingBufferSize(_sz); const tw = Math.max(64, Math.round(_sz.x * this.scale)), th = Math.max(64, Math.round(_sz.y * this.scale));
    if (this.rt.width !== tw || this.rt.height !== th) this.rt.setSize(tw, th);
    busy = true; M.visible = false;
    const old = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    lampUpdate(V, this.lamps); if (CAPO.f) CAPO.f(true);
    renderer.setRenderTarget(this.rt); renderer.state.buffers.depth.setMask(true); if (renderer.autoClear === false) renderer.clear();
    renderer.render(scene, V); if (CAPO.f) CAPO.f(false);
    renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = sh;
    lampUpdate(camera, this.lamps);
    M.visible = true; busy = false;
  }
  dispose() { this.rt.dispose(); this.mat.dispose(); this.mesh.geometry.dispose(); }
}
