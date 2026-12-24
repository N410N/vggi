// GLSL ES 1.00. One source pair serves both shading models; `#define PHONG`
// is prepended by withDefines() to switch between them.
//
// Gouraud: the intensity is evaluated at the vertices and the resulting colour
//          is interpolated across the triangle by the hardware.
// Phong:   the normal and the eye-space position are interpolated instead
//          (`varying`), and the intensity is evaluated per fragment.
// Variant 11 requires Phong; Gouraud stays available for comparison.
//
// Every uniform and varying carries an explicit precision qualifier. The
// default float precision is highp in a vertex shader but only mediump in a
// fragment shader, so anything shared between the two stages must say which
// precision it uses or linking fails with a precision mismatch.

// Shared lighting code. uLightPos arrives already multiplied by the
// model-view matrix, so every quantity here is in eye space.
const LIGHTING = `
uniform mediump vec3  uLightPos;
uniform mediump vec3  uKa;
uniform mediump vec3  uKd;
uniform mediump vec3  uKs;
uniform mediump float uShininess;

mediump vec3 lighting(mediump vec3 n, mediump vec3 pos) {
    mediump vec3 N = normalize(n);

    // The cylindroid is an open ruled surface, so its back side is visible.
    // Flipping the normal towards the viewer lights both sides instead of
    // leaving the far one black.
    if (N.z < 0.0) N = -N;

    mediump vec3 L = normalize(uLightPos - pos);

    // Global viewer model: the direction to the eye is taken as a constant
    // +Z instead of normalize(-pos), which is the simplification the course
    // notes allow.
    mediump vec3 V = vec3(0.0, 0.0, 1.0);
    mediump vec3 R = reflect(-L, N);

    mediump float diffuse  = max(dot(N, L), 0.0);
    mediump float specular = diffuse > 0.0
                           ? pow(max(dot(R, V), 0.0), uShininess)
                           : 0.0;

    return uKa + uKd * diffuse + uKs * specular;
}
`;

export const vertexShader = `
attribute vec3 aVertex;
attribute vec3 aNormal;

uniform mat4 uModelView;
uniform mat4 uProjection;
uniform mat3 uNormalMatrix;

varying mediump vec3 vNormal;
varying mediump vec3 vPosition;
varying mediump vec3 vColor;

${LIGHTING}

void main() {
    vec4 eye = uModelView * vec4(aVertex, 1.0);
    vec3 n   = uNormalMatrix * aNormal;

    vPosition = eye.xyz;
    vNormal   = n;

#ifdef PHONG
    vColor = vec3(0.0);
#else
    vColor = lighting(n, eye.xyz);
#endif

    gl_Position = uProjection * eye;
}
`;

export const fragmentShader = `
precision mediump float;

varying mediump vec3 vNormal;
varying mediump vec3 vPosition;
varying mediump vec3 vColor;

${LIGHTING}

void main() {
#ifdef PHONG
    // The interpolated normal is not unit length — lighting() normalizes it.
    mediump vec3 c = lighting(vNormal, vPosition);
#else
    mediump vec3 c = vColor;
#endif
    gl_FragColor = vec4(c, 1.0);
}
`;

// The GLSL ES 1.00 preprocessor accepts #define at the top of the source,
// so the two shading models need no duplicated source files.
export function withDefines(source, defines) {
    return defines.map(d => `#define ${d}\n`).join('') + source;
}
