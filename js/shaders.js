// GLSL ES 1.00 — CGW.
//
// Same three textures as the ControlTask, with one addition: the texture
// coordinates pass through uTexMatrix before they are sampled. That matrix
// carries the scaling about the user-specified point (variant 11 is odd, so
// the operation is scaling, not rotation). It is built on the CPU once per
// frame in matrix.js:texScaleAbout and uploaded as a uniform, which costs one
// 3x3 upload per frame instead of rebuilding and re-uploading the whole
// texture-coordinate VBO whenever the point or the factor changes.
//
// Three textures are applied to the surface:
//   uDiffuseTex  modulates the diffuse term,
//   uSpecularTex modulates the specular term,
//   uNormalTex   supplies the per-pixel normal in tangent space.
//
// Lighting is evaluated per fragment (Phong shading, variant 11).
//
// Every uniform and varying carries an explicit precision qualifier: the
// default float precision is highp in the vertex stage but mediump in the
// fragment stage, and a shared declaration that does not say which it uses
// makes linking fail with a precision mismatch.

export const vertexShader = `
attribute vec3 aVertex;
attribute vec3 aNormal;
attribute vec3 aTangent;
attribute vec2 aTexCoord;

uniform mat4 uModelView;
uniform mat4 uProjection;
uniform mat3 uNormalMatrix;

varying mediump vec3 vNormal;
varying mediump vec3 vTangent;
varying mediump vec3 vPosition;
varying mediump vec2 vTexCoord;

void main() {
    vec4 eye = uModelView * vec4(aVertex, 1.0);

    // Both the normal and the tangent are direction vectors attached to the
    // surface, so both go through the normal matrix.
    vNormal   = uNormalMatrix * aNormal;
    vTangent  = uNormalMatrix * aTangent;
    vPosition = eye.xyz;
    vTexCoord = aTexCoord;

    gl_Position = uProjection * eye;
}
`;

export const fragmentShader = `
precision mediump float;

varying mediump vec3 vNormal;
varying mediump vec3 vTangent;
varying mediump vec3 vPosition;
varying mediump vec2 vTexCoord;

uniform sampler2D uDiffuseTex;
uniform sampler2D uSpecularTex;
uniform sampler2D uNormalTex;

uniform mediump vec3  uLightPos;      // eye space
uniform mediump vec3  uKa;
uniform mediump vec3  uKd;
uniform mediump vec3  uKs;
uniform mediump float uShininess;
uniform mediump float uTexScale;
uniform mediump mat3  uTexMatrix;
uniform bool          uUseNormalMap;

void main() {
    // Tiling first, then the scaling about the point: the point is given in
    // the same tiled space, so the two compose in this order.
    mediump vec3 st3 = uTexMatrix * vec3(vTexCoord * uTexScale, 1.0);
    mediump vec2 st = st3.xy;

    // --- tangent basis ---------------------------------------------------
    // Interpolation across a triangle destroys both the unit length and the
    // mutual orthogonality of N and T, so the basis is rebuilt per fragment.
    mediump vec3 N = normalize(vNormal);
    mediump vec3 T = normalize(vTangent);

#ifdef PRIORITIZE_TANGENT
    // Variant 11: the tangent is kept exactly as interpolated and the normal
    // is projected onto the plane perpendicular to it,
    //     N' = normalize(N - (N . T) T).
    // The texture then stays locked to the parameter direction, at the cost
    // of a normal that can drift from the true surface normal where the
    // parametrization is strongly skewed.
    N = normalize(N - dot(N, T) * T);
#else
    // The alternative: the normal is kept and the tangent is corrected,
    //     T' = normalize(T - (T . N) N).
    // Shading stays exact, but the texture direction can shear.
    T = normalize(T - dot(T, N) * N);
#endif

    mediump vec3 B = cross(N, T);
    mediump mat3 TBN = mat3(T, B, N);

    // --- per-pixel normal -------------------------------------------------
    mediump vec3 Nshade = N;
    if (uUseNormalMap) {
        mediump vec3 nt = texture2D(uNormalTex, st).rgb * 2.0 - 1.0;
        Nshade = normalize(TBN * nt);
    }

    // The cylindroid is an open ruled surface, so its far side is visible;
    // turning the shading normal towards the viewer lights both sides.
    if (Nshade.z < 0.0) Nshade = -Nshade;

    // --- lighting ---------------------------------------------------------
    mediump vec3 L = normalize(uLightPos - vPosition);
    mediump vec3 V = vec3(0.0, 0.0, 1.0);          // global viewer model
    mediump vec3 R = reflect(-L, Nshade);

    mediump float diffuse  = max(dot(Nshade, L), 0.0);
    mediump float specular = diffuse > 0.0
                           ? pow(max(dot(R, V), 0.0), uShininess)
                           : 0.0;

    mediump vec3 albedo   = texture2D(uDiffuseTex,  st).rgb;
    mediump float specMap = texture2D(uSpecularTex, st).r;

    mediump vec3 color = uKa * albedo
                       + uKd * albedo  * diffuse
                       + uKs * specMap * specular;

    gl_FragColor = vec4(color, 1.0);
}
`;

export function withDefines(source, defines) {
    return defines.map(d => `#define ${d}\n`).join('') + source;
}

// --- marker -----------------------------------------------------------
// A single point sprite drawn at the surface point P(u,v) that the keyboard
// moves, so the centre of the scaling is visible on the surface itself.

export const markerVertexShader = `
attribute vec3 aVertex;

uniform mat4 uModelView;
uniform mat4 uProjection;
uniform mediump float uPointSize;

void main() {
    gl_Position = uProjection * uModelView * vec4(aVertex, 1.0);
    gl_PointSize = uPointSize;
}
`;

export const markerFragmentShader = `
precision mediump float;

uniform mediump vec3 uColor;

void main() {
    // gl_PointCoord runs from 0 to 1 across the sprite; discarding outside
    // the inscribed circle turns the square sprite into a round dot.
    mediump vec2 d = gl_PointCoord - vec2(0.5);
    mediump float r = length(d);
    if (r > 0.5) discard;

    // A darker rim keeps the marker readable over a light texture.
    mediump float edge = smoothstep(0.5, 0.34, r);
    gl_FragColor = vec4(uColor * (0.35 + 0.65 * edge), 1.0);
}
`;
