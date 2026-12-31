// (gt90) I file di dati (.bin) sono compressi con gzip: GitHub Pages li manda così come sono. Chi non è compresso passa intero (tools/comprimi.py li prepara)
export async function scomprimi(buf) {
  const b = new Uint8Array(buf, 0, 2); if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
