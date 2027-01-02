// Traduttore degli effetti (prova del passo 1, gennaio 2027): prende uno shader scritto per WebGL (GLSL ES 3.00, come esce da three.js dopo i ritocchi del gioco)
// e lo porta a WGSL, la lingua di WebGPU. Il grosso lo fa naga (naga.wasm, progetto wgpu, licenza MIT/Apache 2.0); qui si prepara il testo come lo vuole lui:
//  1. si risolvono #define e #if, e si tiene solo il codice che main() usa davvero;
//  2. le uniformi sciolte finiscono in un blocco solo (std140), e si segna a che byte sta ognuna;
//  3. ogni immagine diventa immagine più campionatore, e le funzioni che ricevono un'immagine si copiano una volta per ogni immagine con cui sono chiamate;
//  4. gli attributi si leggono nel formato in cui stanno davvero in memoria e si convertono;
//  5. la posizione si porta nelle convenzioni di WebGPU: profondità da 0 a 1, e verso l'alto rovesciato, così le immagini disegnate restano come in WebGL.
// Non sa niente del gioco: funziona su tutti i 247 effetti raccolti in piazza Dante di giorno e di sera (prova: prova/gpu/prova_traduci.mjs).

// ---------------------------------------------------------------- pezzi di testo
const RT = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|\n|[A-Za-z_]\w*|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[uUfF]?|0[xX][\da-fA-F]+u?|<<=|>>=|\+\+|--|<=|>=|==|!=|&&|\|\||\^\^|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|##|[^\s]/g;
const pezzi = (s) => (s.replace(/0[xX][\da-fA-F]+u?/g, (h) => h.endsWith('u') ? parseInt(h) + 'u' : '' + parseInt(h)).match(RT) || []).filter((t) => t[0] !== '/' || (t[1] !== '/' && t[1] !== '*'));
const ID = /^[A-Za-z_]/;

// ---------------------------------------------------------------- #define, #if
export function risolvi(src) {
  const M = new Map(), out = [], pila = []; let vivo = true;
  const righe = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\\\r?\n/g, ' ').split('\n');
  const espandi = (T, via) => {
    const R = []; for (let i = 0; i < T.length; i++) {
      const t = T[i], m = ID.test(t) && !(via && via.has(t)) ? M.get(t) : null; if (!m) { R.push(t); continue; }
      const v2 = new Set(via); v2.add(t);
      if (!m.a) { R.push(...espandi(m.c, v2)); continue; }
      if (T[i + 1] !== '(') { R.push(t); continue; }
      let p = 0, k = i + 1; const A = [[]]; for (; k < T.length; k++) { const q = T[k]; if (q === '(') { if (p++) A[A.length - 1].push(q); } else if (q === ')') { if (!--p) break; A[A.length - 1].push(q); } else if (q === ',' && p === 1) A.push([]); else A[A.length - 1].push(q); }
      const V = A.map((a) => espandi(a, via)), c = []; for (const q of m.c) { const n = m.a.indexOf(q); n < 0 ? c.push(q) : c.push(...V[n]); }
      R.push(...espandi(c, v2)); i = k;
    } return R;
  };
  const vero = (e) => {
    const T = pezzi(e), R = []; for (let i = 0; i < T.length; i++) if (T[i] === 'defined') { const p = T[i + 1] === '('; R.push(M.has(T[i + (p ? 2 : 1)]) ? '1' : '0'); i += p ? 3 : 1; } else R.push(T[i]);
    return !!Function('return (' + espandi(R).map((t) => (ID.test(t) ? '0' : t)).join(' ') + ')')();
  };
  let buf = []; const scarica = () => { if (buf.length) { out.push(...espandi(pezzi(buf.join('\n')).filter((t) => t !== '\n'))); buf = []; } };
  for (const r of righe) {
    const d = /^\s*#\s*(\w+)\s*(.*)$/.exec(r); if (!d) { if (vivo) buf.push(r); continue; }
    const [, k, arg0] = d, arg = arg0.replace(/\/\/.*$/, '').trim();
    if (k === 'if' || k === 'ifdef' || k === 'ifndef') { const v = vivo && (k === 'if' ? vero(arg) : M.has(arg) === (k === 'ifdef')); pila.push([vivo, v]); vivo = v; }
    else if (k === 'elif') { const p = pila[pila.length - 1]; vivo = p[0] && !p[1] && vero(arg); if (vivo) p[1] = true; }
    else if (k === 'else') { const p = pila[pila.length - 1]; vivo = p[0] && !p[1]; p[1] = true; }
    else if (k === 'endif') vivo = pila.pop()[0];
    else if (vivo && k === 'define') { scarica(); const q = /^(\w+)(\(([^)]*)\))?\s*([\s\S]*)$/.exec(arg); M.set(q[1], { a: q[2] ? q[3].split(',').map((x) => x.trim()).filter(Boolean) : null, c: pezzi(q[4]) }); }
    else if (vivo && k === 'undef') { scarica(); M.delete(arg); }
  }
  scarica(); return out;
}

// ---------------------------------------------------------------- lettura
const VIA = new Set(['highp', 'mediump', 'lowp', 'invariant', 'smooth', 'centroid']), SAMP = /^[iu]?sampler(2D|3D|Cube|2DArray)(Shadow)?$/;
export function leggi(src) {
  const T = risolvi(src).filter((t) => !VIA.has(t)), P = { uni: new Map(), ins: new Map(), outs: new Map(), strutt: new Map(), funz: [], glob: [] }; let i = 0;
  const fino = (a, b) => { let p = 0, s = i; for (; i < T.length; i++) { if (T[i] === a) p++; else if (T[i] === b && !--p) { i++; return T.slice(s, i); } } return T.slice(s); };
  const num = (D) => { const e = D.join(' '); try { return Function('return (' + e + ')')(); } catch (x) { return NaN; } };
  const nomi = (D) => { const L = []; for (let k = 0; k < D.length; k++) { if (D[k] === ',') continue; const n = D[k]; let a = 0; if (D[k + 1] === '[') { const z = D.indexOf(']', k); a = num(D.slice(k + 2, z)); if (!a) a = -1; k = z; } L.push([n, a]); } return L; };   // a: 0 non è un elenco, -1 elenco vuoto
  while (i < T.length) {
    if (T[i] === ';') { i++; continue; }
    if (T[i] === 'precision') { while (T[i++] !== ';'); continue; }
    if (T[i] === 'layout') { while (T[i++] !== ')'); continue; }
    if (T[i] === 'struct') { const n = T[i + 1]; i += 2; const c = fino('{', '}').slice(1, -1), m = []; let s = 0; for (let k = 0; k < c.length; k++) if (c[k] === ';') { const d = c.slice(s, k); for (const [q, a] of nomi(d.slice(1))) m.push([d[0], q, a]); s = k + 1; } P.strutt.set(n, m); continue; }
    if (T[i] === 'uniform' || T[i] === 'in' || T[i] === 'out' || T[i] === 'flat') {
      const s = i; while (T[i] !== ';') i++; let D = T.slice(s, i++), flat = false; if (D[0] === 'flat') { flat = true; D = D.slice(1); } const q = D[0]; if (D[1] === 'flat') { flat = true; D.splice(1, 1); }
      for (const [n, a] of nomi(D.slice(2))) if (a >= 0) P[q === 'uniform' ? 'uni' : q === 'in' ? 'ins' : 'outs'].set(n, { t: D[1], a, flat }); continue;
    }
    let k = i; while (T[k] !== ';' && T[k] !== '(' && T[k] !== '=' && k < T.length) k++;
    if (T[k] === '(' && ID.test(T[k - 1])) {
      const tipo = T.slice(i, k - 1), nome = T[k - 1]; i = k; const par = fino('(', ')').slice(1, -1); if (T[i] === ';') { i++; continue; } const corpo = fino('{', '}');
      const A = []; let c = [], p = 0; for (const t of par) { if (t === ',' && !p) { A.push(c); c = []; } else { if (t === '[') p++; if (t === ']') p--; c.push(t); } } if (c.length && c[0] !== 'void') A.push(c);
      P.funz.push({ tipo, nome, par: A.map((a) => { const b = a.filter((t) => t !== 'const'); const io = /^(in|out|inout)$/.test(b[0]) ? b.shift() : ''; return { io, t: b[0], n: b[1], r: b.slice(2) }; }), corpo });
    } else { const s = i; let p = 0; while (T[i] !== ';' || p) { if (T[i] === '(' || T[i] === '{') p++; if (T[i] === ')' || T[i] === '}') p--; i++; } i++; P.glob.push(T.slice(s, i)); }
  }
  return P;
}

// le funzioni che ricevono immagini: una copia per ogni immagine. E si tiene solo quello che main() raggiunge
function snoda(P) {
  const per = new Map(); for (const f of P.funz) { if (!per.has(f.nome)) per.set(f.nome, []); per.get(f.nome).push(f); }
  const fatte = new Map(), ord = [];
  const visita = (f, sost) => {
    const chiave = f.nome + '/' + f.par.map((a) => a.t).join(',') + '/' + Object.values(sost).join(','); if (fatte.has(chiave)) return fatte.get(chiave);
    const nuovo = f.nome + Object.values(sost).map((s) => '_' + s).join(''); fatte.set(chiave, nuovo);
    const loc = new Set(f.par.filter((a) => !SAMP.test(a.t)).map((a) => a.n)), C = f.corpo.map((t, k, L) => (sost[t] && L[k - 1] !== '.' ? sost[t] : t)), R = [];
    for (let i = 0; i < C.length; i++) {
      const t = C[i], g = C[i + 1] === '(' && C[i - 1] !== '.' && per.get(t); if (!g) { R.push(t); continue; }
      if (!g.some((x) => x.par.some((a) => SAMP.test(a.t)))) { for (const x of g) visita(x, {}); R.push(t); continue; }
      let p = 0, k = i + 1; const A = [[]]; for (; k < C.length; k++) { const q = C[k]; if (q === '(' || q === '[') { if (p++) A[A.length - 1].push(q); } else if (q === ')' || q === ']') { if (!--p) break; A[A.length - 1].push(q); } else if (q === ',' && p === 1) A.push([]); else A[A.length - 1].push(q); }
      const x = g.find((h) => h.par.length === A.length), s = {}, resta = []; x.par.forEach((a, n) => { if (SAMP.test(a.t)) s[a.n] = A[n].length === 4 ? A[n][0] + '_' + A[n][2] : A[n][0]; else resta.push(A[n]); });
      C.splice(i, k - i + 1, visita(x, s), '(', ...resta.flatMap((a, n) => (n ? [',', ...a] : a)), ')'); R.push(C[i]);
    }
    ord.push({ ...f, nome: nuovo, par: f.par.filter((a) => !SAMP.test(a.t)), corpo: R, loc }); return nuovo;
  };
  for (const f of per.get('main')) visita(f, {}); return ord;
}

// ---------------------------------------------------------------- misure std140
const MIS = { float: [4, 4], int: [4, 4], uint: [4, 4], bool: [4, 4], vec2: [8, 8], vec3: [12, 16], vec4: [16, 16], ivec2: [8, 8], ivec3: [12, 16], ivec4: [16, 16], uvec2: [8, 8], uvec3: [12, 16], uvec4: [16, 16], mat2: [32, 16], mat3: [48, 16], mat4: [64, 16] };
const su = (x, a) => Math.ceil(x / a) * a;

// UN EFFETTO: { vs, fs } in GLSL. Torna { uni, tex, att, var, testo(stadio, forma) }
export function prepara(vs, fs) {
  const V = leggi(vs), F = leggi(fs), E = { stadi: [], tex: [], uni: [], att: [], punti: false }, tx = new Map();
  for (const [k, P] of [V, F].entries()) {
    const fz = snoda(P), usati = new Set(); for (const f of fz) for (const t of f.corpo) if (ID.test(t)) usati.add(t); for (const g of P.glob) for (const t of g) if (ID.test(t)) usati.add(t); for (const f of fz) usati.add(f.nome);
    // elenchi di immagini: uLuceT[0] diventa uLuceT_0
    const el = new Set([...P.uni].filter(([, u]) => SAMP.test(u.t) && u.a).map(([n]) => n));
    if (el.size) for (const f of fz) for (let i = 0; i < f.corpo.length; i++) if (el.has(f.corpo[i]) && f.corpo[i + 1] === '[') { usati.add(f.corpo[i] + '_' + f.corpo[i + 2]); f.corpo.splice(i, 4, f.corpo[i] + '_' + f.corpo[i + 2]); }
    const S = new Map(), B = []; for (const [n, u] of P.uni) {
      if (!SAMP.test(u.t)) { if (usati.has(n)) B.push([n, u]); continue; }
      for (let j = 0; j < (u.a || 1); j++) { const q = u.a ? n + '_' + j : n; if (!usati.has(q)) continue; let t = tx.get(q); if (!t) { t = { n: u.a ? `${n}[${j}]` : n, q, t: u.t, i: E.tex.length, st: 0, a: u.a ? n : '', j }; tx.set(q, t); E.tex.push(t); } t.st |= 1 << k; S.set(q, t); }
    }
    E.stadi.push({ P, fz, usati, S, B });
  }
  // varianti in comune
  const vr = [...F.ins.keys()].filter((n) => E.stadi[1].usati.has(n) && V.outs.has(n)); E.vr = vr;
  E.stadi[0].fuori = vr; E.stadi[1].dentro = vr; E.punti = E.stadi[0].usati.has('gl_PointSize'); E.att = [...V.ins].filter(([n]) => E.stadi[0].usati.has(n)).map(([n, u]) => ({ n, t: u.t, c: /^mat/.test(u.t) ? +u.t[3] : 1 })); { let l = 0; for (const a of E.att) { a.l = l; l += a.c; } }   // c: colonne (una matrice occupa più posti), l: primo posto
  // blocchi: uno per stadio, con le stesse regole
  E.stadi.forEach((s, k) => {
    const ST = s.P.strutt, mis = (t, a) => { let m = MIS[t]; if (!m) { let o = 0; const L = []; for (const [tt, n, aa] of ST.get(t)) { const q = mis(tt, aa); o = su(o, q.al); L.push([n, tt, aa, o, q]); o += q.sz; } if (!L.some((l) => l[4].al === 16)) o = su(o, 16) + 16; m = [su(o, 16), 16]; m.L = L; } if (a) { const p = su(m[0], 16); return { sz: p * a, al: 16, p, L: m.L }; } return { sz: m[0], al: m[1], p: 0, L: m.L }; };
    let o = 0; s.mem = []; if (k === 0 && E.punti) { s.mem.push(['vec4 zz_vp']); o = 16; }
    for (const [n, u] of s.B) {
      const q = mis(u.t, u.a), riga = u.a && q.L === undefined && MIS[u.t][0] < 12; o = su(o, q.al); s.mem.push([`${riga ? (u.t[0] === 'i' ? 'ivec4' : 'vec4') : u.t === 'bool' ? 'int' : u.t} ${n}${u.a ? `[${u.a}]` : ''}`]);
      if (q.L) for (let j = 0; j < (u.a || 1); j++) for (const [m, t, a, d, z] of q.L) E.uni.push({ n: `${n}${u.a ? `[${j}]` : ''}.${m}${a ? '[0]' : ''}`, t, a, st: k, o: o + j * q.p + d, p: z.p }); else E.uni.push({ n: n + (u.a ? '[0]' : ''), t: u.t, a: u.a, st: k, o, p: q.p, riga });
      o += q.sz;
    }
    s.byte = su(Math.max(o, 16), 16);
    for (const n of new Set(s.B.filter(([, u]) => ST.has(u.t)).map(([, u]) => u.t))) if (!mis(n, 0).L.some((l) => l[4].al === 16)) ST.get(n).push(['vec4', 'zz_p', 0]);
  });
  return E;
}

const nT = { '2D': 'texture2D', '3D': 'texture3D', Cube: 'textureCube', '2DArray': 'texture2DArray' };
const scrivi = (T) => { let s = '', n = 0; for (const t of T) { s += t; if (t === ';' || t === '{' || t === '}' || ++n % 30 === 0) s += '\n'; else s += ' '; } return s; };
// un attributo letto a mano dalla memoria, quando gli elenchi sono più di quelli che la scheda collega
const leva = (i, f) => { const w = (j) => `t_${i}.d[q + ${j}]`, n = +(/x(\d)$/.exec(f.f) || [0, 1])[1], k = f.f.replace(/x\d$/, ''), V = (g) => (n > 1 ? `${f.t}(${Array.from({ length: n }, (_, j) => g(j)).join(', ')})` : g(0));
  const e = k === 'float32' ? V((j) => `uintBitsToFloat(${w(j)})`) : k === 'unorm8' ? `unpackUnorm4x8(${w(0)})` : k === 'snorm8' ? `unpackSnorm4x8(${w(0)})` : k === 'uint8' ? V((j) => `((${w(0)} >> ${j * 8}) & 255u)`) : k === 'sint8' ? V((j) => `((int(${w(0)}) << ${24 - j * 8}) >> 24)`) : k === 'unorm16' ? V((j) => `(float((${w(j >> 1)} >> ${(j & 1) * 16}) & 65535u) / 65535.0)`) : k === 'snorm16' ? V((j) => `max(float((int(${w(j >> 1)}) << ${16 - (j & 1) * 16}) >> 16) / 32767.0, -1.0)`) : k === 'uint16' ? V((j) => `((${w(j >> 1)} >> ${(j & 1) * 16}) & 65535u)`) : k === 'sint16' ? V((j) => `((int(${w(j >> 1)}) << ${16 - (j & 1) * 16}) >> 16)`) : V((j) => w(j));
  return `layout(std430, set = 2, binding = ${f.tira}) readonly buffer T_${i} { uint d[]; } t_${i};\n${f.t} leva_${i}() { int q = int(${f.ist ? 'gl_InstanceIndex' : 'gl_VertexIndex'}) * ${f.s} + ${f.o}; return ${e}; }`; };
// forma: per i vertici, come sta in memoria ogni attributo: { nome: { t: tipo letto (vec4, ivec4, uvec4, float…), e: espressione da «$» } }. Chi manca vale quello che dice il motore (k: costante)
export function testo(E, k, forma) {
  const s = E.stadi[k], P = s.P, O = ['#version 450'], punti = E.punti, U = new Map(s.B);
  for (const [n, m] of P.strutt) O.push(`struct ${n} { ${m.map(([t, q, a]) => `${t === 'bool' && s.B.some(([, u]) => u.t === n) ? 'int' : t} ${q}${a ? `[${a}]` : ''};`).join(' ')} };`);
  if (s.mem.length) O.push(`layout(std140, set = 0, binding = ${k}) uniform Blocco {\n${s.mem.map((m) => m[0] + ';').join('\n')}\n};`);
  for (const t of s.S.values()) { const m = SAMP.exec(t.t), pre = /^[iu]/.test(t.t) ? t.t[0] : ''; O.push(`layout(set = 1, binding = ${t.i * 2}) uniform ${pre}${nT[m[1]]} ${t.q}_t;\nlayout(set = 1, binding = ${t.i * 2 + 1}) uniform sampler${m[2] ? 'Shadow' : ''} ${t.q}_s;`); }
  const src = E.stadi[0].P.outs; let L = 0; const loc = {}; for (const n of E.vr) { loc[n] = L; const u = src.get(n); L += (/^mat(\d)/.exec(u.t) ? +u.t[3] : 1) * (u.a || 1); }
  for (const n of E.vr) { const u = src.get(n); O.push(`layout(location = ${loc[n]}) ${u.flat ? 'flat ' : ''}${k ? 'in' : 'out'} ${u.t} ${n}${u.a ? `[${u.a}]` : ''};`); }
  if (punti) O.push(`layout(location = ${L}) ${k ? 'in' : 'out'} vec2 zz_pc;`);
  const pro = []; if (!k) {
    for (const [n, u] of P.outs) if (!E.vr.includes(n) && s.usati.has(n)) O.push(`${u.t} ${n}${u.a ? `[${u.a}]` : ''};`);   // scritta ma mai letta
    E.att.forEach(({ n, t, c, l }) => { O.push(`${t} ${n};`); if (c > 1) { for (let q = 0; q < c; q++) { const g = forma[n + q]; if (g.tira !== undefined) { O.push(leva(l + q, g)); pro.push(`${n}[${q}] = vec${c}(${g.e.replaceAll('$', `leva_${l + q}()`)});`); continue; } O.push(`layout(location = ${l + q}) in ${g.t} a_${l + q};`); pro.push(`${n}[${q}] = vec${c}(${g.e.replaceAll('$', 'a_' + (l + q))});`); } return; }
      const i = l, f = forma[n]; if (f && f.tira !== undefined) { O.push(leva(i, f)); pro.push(`${n} = ${t}(${f.e.replaceAll('$', `leva_${i}()`)});`); } else if (f && f.t) { O.push(`layout(location = ${i}) in ${f.t} a_${i};`); pro.push(`${n} = ${t}(${f.e.replaceAll('$', 'a_' + i)});`); } else pro.push(`${n} = ${t}(${f && f.k || (t === 'vec4' ? '0.0, 0.0, 0.0, 1.0' : '0')});`); });
    if (punti) O.push('float gl_PointSize_;');
  } else { for (const [n, u] of P.ins) if (!E.vr.includes(n) && s.usati.has(n)) O.push(`${u.t} ${n} = ${u.t}(0);`); for (const [n, u] of P.outs) O.push(`layout(location = 0) out ${u.t} ${n};`); }
  if (s.usati.has('modf')) O.push('float zz_modf(float x, out float i) { i = trunc(x); return x - i; } vec3 zz_modf(vec3 x, out vec3 i) { i = trunc(x); return x - i; }');
  if (s.usati.has('isinf')) O.push('bool zz_isinf(float x) { return abs(x) > 3.0e38; }');
  const tratta = (C, loc) => { const R = []; for (let i = 0; i < C.length; i++) { const t = C[i]; if (!ID.test(t) || C[i - 1] === '.' || loc.has(t)) { R.push(t); continue; }
    const S = s.S.get(t); if (S) { const m = SAMP.exec(S.t), pre = /^[iu]/.test(S.t) ? S.t[0] : ''; R.push(`${pre}sampler${m[1]}${m[2] || ''}(${t}_t, ${t}_s)`); continue; }
    const u = U.get(t); if (u && u.t === 'bool' && !u.a) { R.push(`(${t} != 0)`); continue; }
    if (u && u.a && MIS[u.t] && MIS[u.t][0] < 12 && C[i + 1] === '[') { let p = 0, z = i + 1; for (; z < C.length; z++) { if (C[z] === '[') p++; else if (C[z] === ']' && !--p) break; } R.push(t, '[', ...tratta(C.slice(i + 2, z), loc), ']', u.t.endsWith('2') ? '.xy' : '.x'); i = z; continue; }
    if (!k && t === 'texture' && C[i + 1] === '(') { let p = 0, z = i + 1; for (; z < C.length; z++) { if (C[z] === '(') p++; else if (C[z] === ')' && !--p) break; } R.push('textureLod', '(', ...tratta(C.slice(i + 2, z), loc), ', 0.0', ')'); i = z; continue; }   // nei vertici una lettura senza livello è il livello 0
    R.push(t === 'gl_VertexID' ? (punti ? 'int(gl_InstanceIndex)' : 'int(gl_VertexIndex)') : t === 'gl_InstanceID' ? 'int(gl_InstanceIndex)' : t === 'gl_PointSize' ? 'gl_PointSize_' : t === 'gl_PointCoord' ? 'zz_pc' : t === 'isinf' ? 'zz_isinf' : t === 'modf' ? 'zz_modf' : t); } return R; };
  // nomi dichiarati dentro una funzione: coprono le uniformi con lo stesso nome
  const TIPI = new Set([...Object.keys(MIS), ...P.strutt.keys(), 'mat2', 'mat3', 'mat4', 'bvec2', 'bvec3', 'bvec4']);
  const locali = (f) => { const l = new Set(f.loc), C = f.corpo; for (let i = 0; i < C.length; i++) if (TIPI.has(C[i]) && ID.test(C[i + 1] || '') && C[i + 1] !== 'in') { let p = 0; for (let j = i + 1; j < C.length && C[j] !== ';' && p >= 0; j++) { if (j === i + 1 || (C[j - 1] === ',' && !p)) if (ID.test(C[j])) l.add(C[j]); if (C[j] === '(' || C[j] === '[') p++; if (C[j] === ')' || C[j] === ']') p--; } } return l; };
  for (const g of P.glob) O.push(scrivi(tratta(g, new Set())));
  for (const f of s.fz) O.push(`${f.tipo.join(' ')} ${f.nome === 'main' ? 'main_' : f.nome}(${f.par.map((a) => `${a.io} ${a.t} ${a.n} ${a.r.join('')}`).join(', ')})\n${scrivi(tratta(f.corpo, locali(f)))}`);
  O.push(k ? 'void main() { main_(); }' : `void main() {\n${pro.join('\n')}\nmain_();\n${punti ? 'vec2 zc = vec2((gl_VertexIndex & 1) * 2 - 1, (gl_VertexIndex >> 1) * 2 - 1); zz_pc = vec2(zc.x, - zc.y) * 0.5 + 0.5; gl_Position.xy += zc * gl_PointSize_ / zz_vp.xy * gl_Position.w;\n' : ''}gl_Position.y = - gl_Position.y; gl_Position.z = (gl_Position.z + gl_Position.w) * 0.5;\n}`);
  return O.join('\n');
}

// ---------------------------------------------------------------- naga
export async function apriNaga(byte) {
  const { instance: { exports: X } } = await WebAssembly.instantiate(byte, {}), te = new TextEncoder(), td = new TextDecoder();
  return (glsl, k) => { const b = te.encode(glsl), p = X.prendi(b.length); new Uint8Array(X.memory.buffer, p, b.length).set(b); const ok = X.traduci_c(p, b.length, k); X.lascia(p, b.length); const t = td.decode(new Uint8Array(X.memory.buffer, X.dove(), X.quanto())); if (!ok) throw new Error(t); return 'diagnostic(off, derivative_uniformity);\n' + t; };
}
