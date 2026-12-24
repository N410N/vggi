// Minimal column-major 4x4 matrix / 3-vector math.
// Column-major: m[col*4 + row], the layout WebGL expects in uniformMatrix4fv.
// Written from scratch — the course forbids glMatrix and similar libraries.

export function identity() {
    return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
}

// C = A * B  (apply B first, then A — standard OpenGL convention)
export function multiply(a, b) {
    const c = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
        for (let row = 0; row < 4; row++) {
            let s = 0;
            for (let k = 0; k < 4; k++) s += a[k * 4 + row] * b[col * 4 + k];
            c[col * 4 + row] = s;
        }
    }
    return c;
}

export function translation(tx, ty, tz) {
    const m = identity();
    m[12] = tx; m[13] = ty; m[14] = tz;
    return m;
}

export function scaling(s) {
    const m = identity();
    m[0] = m[5] = m[10] = s;
    return m;
}

export function rotationX(a) {
    const c = Math.cos(a), s = Math.sin(a), m = identity();
    m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
    return m;
}

export function rotationY(a) {
    const c = Math.cos(a), s = Math.sin(a), m = identity();
    m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
    return m;
}

// Single-point (one vanishing point) perspective projection.
// fov in radians, looking down -Z.
export function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = (far + near) / (near - far);
    m[11] = -1;
    m[14] = (2 * far * near) / (near - far);
    return m;
}

export function orthographic(l, r, b, t, n, f) {
    const m = identity();
    m[0]  = 2 / (r - l);
    m[5]  = 2 / (t - b);
    m[10] = -2 / (f - n);
    m[12] = -(r + l) / (r - l);
    m[13] = -(t + b) / (t - b);
    m[14] = -(f + n) / (f - n);
    return m;
}

/* ---------- vec3 helpers ---------- */

export function sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }

export function cross(a, b) {
    return [a[1]*b[2] - a[2]*b[1],
            a[2]*b[0] - a[0]*b[2],
            a[0]*b[1] - a[1]*b[0]];
}

export function dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }

export function length(a) { return Math.hypot(a[0], a[1], a[2]); }

export function normalize(a) {
    const l = length(a);
    return l > 1e-9 ? [a[0]/l, a[1]/l, a[2]/l] : [0, 0, 0];
}

// Transform a point (w = 1) by a column-major 4x4 matrix.
export function transformPoint(m, p) {
    return [
        m[0]*p[0] + m[4]*p[1] + m[8]*p[2]  + m[12],
        m[1]*p[0] + m[5]*p[1] + m[9]*p[2]  + m[13],
        m[2]*p[0] + m[6]*p[1] + m[10]*p[2] + m[14],
    ];
}
