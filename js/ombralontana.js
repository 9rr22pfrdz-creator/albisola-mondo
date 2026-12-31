// Ombre lontane (gt92). L'ombra del sole arriva a 70 metri (js/daynight.js): oltre, le vie strette sembravano tutte al sole e l'ombra dei palazzi compariva
// avvicinandosi. Qui una seconda tela, larga 640 metri e grossolana (63 cm a quadretto; 31 in alta sul computer, che ha memoria), con i soli palazzi: chi è fuori dalla prima legge questa, una lettura sola.
// I palazzi stanno fermi: la tela si rifà quando ci si è spostati, quando il sole ha girato di mezzo grado o quando arriva un riquadro, e si rifà a tappe,
// due riquadri per fotogramma e non più di una volta ogni due secondi, su una tela di riserva; finita, le due si scambiano.
import * as THREE from 'three';
export const LONTANA = { K: new Float32Array(16), T: null, on: false };
const M = 320, PROF = 1400, GIRO = Math.cos(0.5 * Math.PI / 180), SPOSTA = 45;
// prima di ogni materiale. In K passa dal posto nella prima tela al posto nella seconda; tutta zero: niente ombra lontana
export function lontanaSetup(attiva) {
  const C = THREE.ShaderChunk; LONTANA.on = attiva; if (!attiva) return;
  const T = LONTANA.T = new THREE.DepthTexture(1, 1, THREE.UnsignedShortType); T.compareFunction = THREE.LessEqualCompare; T.minFilter = T.magFilter = THREE.LinearFilter; T.version = 0;
  for (const k of ['lambert', 'phong', 'standard', 'physical', 'toon']) { const U = THREE.ShaderLib[k].uniforms; U.uLon = { value: [T] }; U.uLonK = { value: LONTANA.K }; }
  const cambia = (a, b) => { const t = C.shadowmap_pars_fragment.replace(a, b); if (t === C.shadowmap_pars_fragment) console.error('ombra lontana: manca ' + a.slice(0, 40)); C.shadowmap_pars_fragment = t; };
  cambia('float ombraSole( vec2 lato', `uniform highp sampler2DShadow uLon[ 1 ]; uniform mat4 uLonK;
	float ombraLontana( vec3 c ) {
		vec3 d = ( uLonK * vec4( c, 1.0 ) ).xyz; vec2 b = min( d.xy, 1.0 - d.xy ); float q = min( b.x, b.y ); if ( q <= 0.0 || d.z > 1.0 ) return 1.0;
		return mix( 1.0, texture( uLon[ 0 ], d ), smoothstep( 0.0, 0.08, q ) );
	}
	float ombraSole( vec2 lato`);
  cambia('if ( o < 0.0 || c.z > 1.0 ) return 1.0;', 'float lon = o < 0.14 ? mix( 1.0, ombraLontana( c ), forza ) : 1.0; if ( o < 0.0 || c.z > 1.0 ) return lon;');
  cambia('return mix( 1.0, luce, forza * smoothstep( 0.0, 0.14, o ) );', 'return mix( lon, mix( 1.0, luce, forza ), smoothstep( 0.0, 0.14, o ) );');
}
const _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _B = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
export class OmbraLontana {
  constructor(renderer, lato) {
    this.R = renderer; this.lato = lato; this.mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, fog: false, toneMapped: false }); this.cam = new THREE.OrthographicCamera(-M, M, M, -M, 1, PROF); this.cam.matrixAutoUpdate = false; this.cam.matrixWorldAutoUpdate = false;
    this.sc = new THREE.Scene(); this.sc.matrixAutoUpdate = this.sc.matrixWorldAutoUpdate = false; this.pool = []; this.fila = null; this.D = new THREE.Vector3(); this.P = new THREE.Vector3(1e9, 0, 0); this.cambi = -1; this.largo = M; this.t = 0; this.farM = new THREE.Matrix4(); this.pronta = false; this.crea();
    renderer.domElement.addEventListener('webglcontextrestored', () => { this.via(); this.crea(); });
  }
  crea() {
    const n = this.lato; this.tele = [0, 1].map(() => { const d = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d }); });
    const R = this.R, t = R.getRenderTarget(); for (const q of this.tele) { R.setRenderTarget(q); R.clear(); } R.setRenderTarget(t); this.i = 0; this.mostra(); LONTANA.K.fill(0); this.pronta = false; this.fila = null; this.P.x = 1e9;
  }
  via() { for (const q of this.tele) { q.depthTexture.dispose(); q.dispose(); } }
  mostra() { const p = this.R.properties; p.get(LONTANA.T).__webglTexture = p.get(this.tele[this.i].depthTexture).__webglTexture; }   // i materiali tengono sempre la stessa trama: le si cambia solo il contenuto
  // ogni fotogramma, prima di disegnare; D: verso il sole; sole: la luce, già al suo posto
  passo(dt, world, D, x, y, z, sole) {
    if (!sole.shadow.intensity) { this.fila = null; this.P.x = 1e9; return; } this.t += dt;
    // (gt94) in volo e in autostrada il centro sta avanti, dove si sta andando, e la tela si rifà ogni secondo e mezzo circa: a 300 all'ora prima si rifaceva due volte al secondo
    { const q = this.qui || (this.qui = [x, z, 0, 0]), k = dt > 0 ? Math.min(1, dt * 2) : 0; let u = dt > 0 ? (x - q[0]) / dt : 0, w = dt > 0 ? (z - q[1]) / dt : 0; if (Math.hypot(u, w) > 400) u = w = q[2] = q[3] = 0; q[0] = x; q[1] = z; q[2] += (u - q[2]) * k; q[3] += (w - q[3]) * k; }
    const vx = this.qui[2], vz = this.qui[3], vel = Math.hypot(vx, vz), corre = Math.max(0, vel - 25), avanti = Math.min(120, corre * 1.6), passo = Math.max(SPOSTA, Math.min(160, corre * 2)); if (avanti) { x += vx / vel * avanti; z += vz / vel * avanti; }
    let largo = M; { const g = world.groundAt(x, z), h = y - g; if (h > (this.largo > M ? 45 : 60)) largo = M * 1.75; if (h > 20) y = g; }   // dall'alto si vede più lontano e la tela si allarga; col sole basso, da 90 metri di quota la tela cadeva un quarto di chilometro più in là
    if (!this.fila) {
      const via = Math.hypot(x - this.P.x, z - this.P.z), nuovi = this.cambi !== world.cambi; if (via > passo || largo !== this.largo || D.dot(this.D) < GIRO || nuovi && this.t > (this.pronta ? 2 : 0)) {
        this.cambi = world.cambi; this.P.set(x, y, z); this.D.copy(D); this.t = 0; const c = this.cam; if (largo !== this.largo) { this.largo = largo; c.left = c.bottom = -largo; c.right = c.top = largo; c.updateProjectionMatrix(); } c.position.copy(this.P).addScaledVector(D, PROF / 2); c.up.set(0, 1, 0); if (Math.abs(D.y) > 0.99) c.up.set(0, 0, 1); c.lookAt(this.P); c.updateMatrix(); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrixWorld).invert();
        const T = world.TILE, L = []; for (const t of world.tiles.values()) if (t.ready && t.group) { const a = world.x0 + (t.i + 0.5) * T - x, b = world.z0 + (t.j + 0.5) * T - z; if (Math.abs(a) < largo + T && Math.abs(b) < largo + T) L.push([Math.hypot(a, b), t]); }
        L.sort((a, b) => b[0] - a[0]); this.fila = L.map((q) => q[1]); this.nuova = true;
      }
    }
    if (this.fila) {
      const R = this.R, S = this.sc; let n = 0; S.children.length = 0;
      for (let k = 0; k < (this.pronta ? 2 : 6) && this.fila.length; k++) { const t = this.fila.pop(); if (t.dead || !t.group) continue; t.group.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.castShadow || !o.visible || o.soloOmbra || o.geometry.isInstancedBufferGeometry) return; let p = this.pool[n]; if (!p) { p = this.pool[n] = new THREE.Mesh(o.geometry, this.mat); p.matrixAutoUpdate = p.matrixWorldAutoUpdate = false; p.frustumCulled = false; } p.geometry = o.geometry; p.matrixWorld.copy(o.matrixWorld); S.children.push(p); n++; }); }
      const t0 = R.getRenderTarget(), ac = R.autoClear, se = R.shadowMap.enabled, I = R.info.render, ca = I.calls, tr = I.triangles; R.setRenderTarget(this.tele[1 - this.i]); if (this.nuova) { R.clear(); this.nuova = false; } R.autoClear = false; R.shadowMap.enabled = false; if (n) R.render(S, this.cam); R.shadowMap.enabled = se; R.autoClear = ac; R.setRenderTarget(t0); I.calls = ca; I.triangles = tr; S.children.length = 0;
      if (!this.fila.length) { this.fila = null; this.i = 1 - this.i; this.mostra(); this.pronta = true; this.farM.multiplyMatrices(_B, _m.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse)); }
    }
    if (!this.pronta) return; sole.updateMatrixWorld(); sole.target.updateMatrixWorld(); if (sole.shadow.autoUpdate || sole.shadow.needsUpdate) sole.shadow.updateMatrices(sole); _n.copy(sole.shadow.matrix).invert().premultiply(this.farM); _n.elements[14] -= 1.1 / PROF; LONTANA.K.set(_n.elements);   // 1,1 m di scarto: i muri non si fanno ombra da soli. In quota la prima tela è ferma (js/quota.js): se si muovesse la sua matrice, l'ombra scivolerebbe con l'aereo
  }
}
