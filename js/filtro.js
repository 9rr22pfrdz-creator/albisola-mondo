// Filtro delle trame viste di taglio (anisotropia), un punto solo (gt74). Ogni trama chiede il suo (t.anisotropy: 8 l'asfalto, 4 quasi tutto il resto); qui si
// fissa il massimo per tutte, e lo si può cambiare a gioco avviato. Senza chiamare fissa() valgono i valori chiesti da ogni trama.
export function filtroTrame(renderer) {
  const cap = renderer.capabilities, scheda = cap.getMaxAnisotropy(); let max = scheda;
  cap.getMaxAnisotropy = () => max;   // three.js lo chiede quando manda una trama: quelle nuove nascono già col limite giusto
  return {
    get max() { return max; },
    // n: 1 nessun filtro, 2, 4… ; radici: dove cercare le trame già mandate (la scena). Quelle fuori scena restano com'erano finché non si rimandano
    fissa(n, ...radici) {
      n = Math.max(1, Math.min(scheda, n)); if (n === max || scheda < 1) return; max = n;
      const gl = renderer.getContext(), e = renderer.extensions.get('EXT_texture_filter_anisotropic'), P = renderer.properties, fatte = new Set();
      const una = (t) => {
        if (Array.isArray(t)) { t.forEach(una); return; } if (!t || !t.isTexture || !(t.anisotropy > 1) || fatte.has(t)) return; fatte.add(t);
        const w = P.get(t).__webglTexture, tipo = t.isDataArrayTexture ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D; if (!w || t.isCubeTexture) return;
        renderer.state.bindTexture(tipo, w); gl.texParameterf(tipo, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, max)); };
      for (const r of radici) r.traverse((o) => { for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k] && m[k].isTexture) una(m[k]); const u = P.get(m).uniforms || m.uniforms; for (const k in u) if (u[k]) una(u[k].value); } });
      renderer.state.unbindTexture();
    },
  };
}
