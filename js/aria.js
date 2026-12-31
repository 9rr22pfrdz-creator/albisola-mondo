// Aria e tono (gt91). Due cose che valgono per tutto quello che si disegna, cambiate in un punto solo dentro i pezzi di shader di three.js:
//  - il tono: una curva da pellicola al posto di ACES. Sui grigi dà gli stessi valori (scarto sotto 4/255), sui colori forti non vira al bianco:
//    l'ambra di un lampione resta ambra. Esce già in sRGB, quindi la conversione dei colori dopo non serve più. In fondo la gradazione: ombre fredde, luci calde
//  - l'aria: velo in distanza più nebbia bassa che si assottiglia in quota, col colore del cielo in quella direzione. Il conto si fa nei vertici: nel punto
//    resta una moltiplicazione e una somma, meno di prima. Cielo, nebbia e mare usano la stessa funzione: all'orizzonte non c'è gradino
// Va importato prima che si compili qualunque shader (js/daynight.js lo importa per primo). Il cielo, il mare e la nebbia non passano dal tono: i loro colori
// sono già quelli dello schermo.
import * as THREE from 'three';

// 0 orizzonte, velo (1/m) · 1 zenit, nebbia bassa a quota zero (1/m) · 2 fascia del tramonto, 1/altezza della nebbia · 3 alone del sole, - · 4 verso il sole, - · 5 chiarore della città, -
export const ARIA = new Float32Array(24);
// matrice 3x3 per colonne: esposizione, saturazione in più, quanto le luci forti tengono la tinta · tinta delle ombre · tinta delle luci
export const TONO = new Float32Array([1, 0.06, 0.7, 1, 1, 1, 1, 1, 1]);
export const STATO = { alto: 0 };   // quanto si è in quota (js/quota.js): da lassù l'aria è più limpida

export const ARIA_GLSL = `
uniform vec4 uAria[ 6 ];
vec3 ariaSpalla( vec3 c ) { float m = max( c.r, max( c.g, c.b ) ); return m > 0.6 ? c * ( ( 1.0 - 0.16 / ( m - 0.2 ) ) / m ) : c; }   // i chiari si comprimono senza cambiare tinta
vec3 ariaCielo( vec3 d ) {   // d: direzione dello sguardo, nel mondo. Colore lineare, già da schermo
	float h = max( d.y, 0.0 ), b = 1.0 - h, s = max( dot( d, uAria[ 4 ].xyz ), 0.0 ), s3 = s * s * s, s6 = s3 * s3; b *= b; b *= b;
	vec3 c = mix( uAria[ 0 ].rgb, uAria[ 1 ].rgb, h / sqrt( h + 0.02 ) );
	c += uAria[ 2 ].rgb * ( b * ( 0.22 * b + 0.78 * s3 ) ) + uAria[ 3 ].rgb * ( s6 * s6 * clamp( 1.0 + d.y * 16.0, 0.0, 1.0 ) ) + uAria[ 5 ].rgb * ( b * b * ( 0.65 - 0.5 * d.z ) );
	return ariaSpalla( c );
}
`;
// quanto resta di quello che si vede a s metri nella direzione w (non normalizzata, w.y = dislivello in metri)
export const ARIA_VELO = `
float ariaPassa( vec3 w, float s ) {
	float k = uAria[ 2 ].w, h = w.y * k, a = exp( - max( cameraPosition.y * k, - 1.0 ) ), z = exp( - clamp( ( cameraPosition.y + w.y ) * k, - 1.0, 60.0 ) );
	return exp( - s * ( uAria[ 0 ].w + uAria[ 1 ].w * ( abs( h ) > 0.02 ? ( a - z ) / h : a ) ) );
}
`;
export const ARIA_SRGB = 'vec3 ariaSrgb( vec3 c ) { vec3 r = sqrt( c ); return max( r * 1.04021 + sqrt( r ) * 0.14242 - c * 0.13736 - 0.04826, vec3( 0.0 ) ); }\n';   // come in js/mare.js: scarto sotto 1/255

const C = THREE.ShaderChunk, metti = (k, v, prova) => { if (!C[k] || !C[k].includes(prova)) console.error('aria: three.js è cambiato', k); C[k] = v; };
metti('fog_pars_vertex', `#ifdef USE_FOG
	uniform vec3 fogColor;   // non è un colore: r = 1 se si scrive in sRGB (schermo), 0 se lineare (specchi, vista dalle finestre). Vedi ariaNebbia
	uniform float fogNear, fogFar;
	varying mediump vec4 vAria;   // luce dell'aria già pesata; quanto resta della cosa
${ARIA_GLSL}${ARIA_VELO}${ARIA_SRGB}#endif`, 'vFogDepth');
metti('fog_vertex', `#ifdef USE_FOG
	{ vec3 w = mvPosition.xyz * mat3( viewMatrix ); float s = max( length( w ), 1e-3 ), t = ariaPassa( w, s ) * ( 1.0 - smoothstep( max( fogNear, fogFar * 0.6 ), fogFar, - mvPosition.z ) ); 
	// davanti a un monte c'è meno aria che davanti al cielo: sopra l'orizzonte il velo è più scuro del cielo, se no le sagome sparirebbero; all'orizzonte terra, mare e cielo combaciano
	vec3 c = ariaCielo( w / s ) * ( 1.0 - 0.34 * smoothstep( 0.0, 0.08, w.y / s ) ); vAria = vec4( ( fogColor.r > 0.5 ? ariaSrgb( c ) : c ) * ( 1.0 - t ), t ); }
#endif`, 'vFogDepth');
metti('fog_pars_fragment', '#ifdef USE_FOG\n\tvarying mediump vec4 vAria;\n#endif', 'fogColor');
metti('fog_fragment', '#ifdef USE_FOG\n\tgl_FragColor.rgb = gl_FragColor.rgb * vAria.a + vAria.rgb;\n#endif', 'fogFactor');
metti('tonemapping_pars_fragment', `#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform mat3 toneMappingExposure;
#define TONO( x ) ( ( x ) * ( 5.92 * ( x ) + 2.02 ) / ( ( x ) * ( 5.92 * ( x ) + 2.51 ) + 0.44 ) )
vec3 CustomToneMapping( vec3 color ) {
	mediump vec3 c = clamp( color * toneMappingExposure[ 0 ].x, 0.0, 60.0 );
	mediump float m = max( c.r, max( c.g, max( c.b, 1e-3 ) ) ), f = TONO( m );
	mediump vec3 o = mix( TONO( c ), sqrt( c / m ) * f, toneMappingExposure[ 0 ].z * f * f );
	mediump float l = dot( o, vec3( 0.3, 0.55, 0.15 ) );
	return saturate( ( o + ( o - l ) * toneMappingExposure[ 0 ].y ) * mix( toneMappingExposure[ 1 ], toneMappingExposure[ 2 ], l ) );
}`, 'CustomToneMapping');
metti('tonemapping_fragment', '#if defined( TONE_MAPPING )\n\tgl_FragColor.rgb = toneMapping( gl_FragColor.rgb );\n\t#define TONO_SRGB\n#endif', 'toneMapping');
metti('colorspace_fragment', '#ifndef TONO_SRGB\n\tgl_FragColor = linearToOutputTexel( gl_FragColor );\n#endif', 'linearToOutputTexel');
// l'array passa per riferimento nella copia delle uniformi di ogni materiale (come i lampioni): chi ha fog lo riceve da qui
THREE.UniformsLib.fog.uAria = { value: ARIA };
for (const S of Object.values(THREE.ShaderLib)) if (S.uniforms && S.uniforms.fogColor) S.uniforms.uAria = { value: ARIA };

// scene.fog resta un THREE.Fog (near e far li muovono js/quota.js e js/prima.js), ma del colore serve sapere solo in che spazio si scrive: three.js lo chiede qui
export function ariaNebbia(fog) { fog.color.getRGB = (t, cs) => { t.r = cs === THREE.SRGBColorSpace ? 1 : 0; t.g = t.b = 0; return t; }; return fog; }
export function ariaTono(renderer) { renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = TONO; }
