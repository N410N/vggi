// GLSL ES 1.00 sources for PA1. Flat colour per polyline set; no lighting yet.

export const vertexShader = `
attribute vec3 aVertex;

uniform mat4 uModelView;
uniform mat4 uProjection;

void main() {
    gl_Position = uProjection * uModelView * vec4(aVertex, 1.0);
}
`;

export const fragmentShader = `
precision mediump float;

uniform vec3 uColor;

void main() {
    gl_FragColor = vec4(uColor, 1.0);
}
`;
