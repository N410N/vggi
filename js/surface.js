// Variant 11 — Twice Oblique Trochoid Cylindroid.
// Source: Krivoshapko SN, Ivanov VN. Encyclopedia of Analytical Surfaces,
// section 1.2.2 "Twice Oblique Cylindroids", p. 97.
//
//   x(u,v) = c*u + v*(sin u + b*cos u*cos T)
//   y(u,v) =       v*b*sin T
//   z(u,v) = H   + v*(b*sin u*cos T - cos u)
//   T = T(u) = p*u + T0,   p = k*PI,   b = tan(alpha)
//
// Geometry: the ruling l meets the rotation axis J at S under the angle alpha.
// J lies in the xOz plane, tilts with u and translates along Ox by c*u,
// while the ruling spins around J by the angle T.
// Writing the point as  P = S + v*d  with  S = (c*u, 0, H)  and
//   d = j + b*(cos T * m + sin T * n),
//   j = (sin u, 0, -cos u)   unit vector along J,
//   m = (cos u, 0,  sin u),  n = (0, 1, 0)   an orthonormal pair across J,
// gives |d|^2 = 1 + b^2 = 1/cos^2(alpha), which is exactly the coefficient
// B^2 of the first fundamental form printed in the book. The signs below
// are therefore verified, not guessed.
//
// v is the signed distance parameter along the ruling, so the v coordinate
// lines are the rectilinear generatrices of the cylindroid.

export const params = {
    alpha: Math.PI / 4,   // angle between the ruling and the rotation axis
    k:     2,             // integer; p = k*PI, number of half-turns of the ruling
    T0:    0,             // initial position of the ruling
    c:     1.5,           // translation of the axis along Ox per unit of u
    H:     0,             // height of S above the origin
};

// Domain. u is taken from the book (-1 <= u <= 1); v is the ruling extent.
export const domain = { uMin: -1, uMax: 1, vMin: -1.5, vMax: 1.5 };

const p = () => params.k * Math.PI;
const b = () => Math.tan(params.alpha);

// Surface point.
export function point(u, v) {
    const B = b(), T = p() * u + params.T0;
    const su = Math.sin(u), cu = Math.cos(u);
    const sT = Math.sin(T), cT = Math.cos(T);
    return [
        params.c * u + v * (su + B * cu * cT),
                       v * (B * sT),
        params.H     + v * (B * su * cT - cu),
    ];
}

// dP/du. T depends on u, so dT/du = p contributes through the chain rule.
export function dPdu(u, v) {
    const B = b(), P = p(), T = P * u + params.T0;
    const su = Math.sin(u), cu = Math.cos(u);
    const sT = Math.sin(T), cT = Math.cos(T);
    return [
        params.c + v * (cu - B * su * cT - B * P * cu * sT),
                   v * (B * P * cT),
                   v * (B * cu * cT - B * P * su * sT + su),
    ];
}

// dP/dv — the direction of the rectilinear generatrix, independent of v.
export function dPdv(u, v) {
    const B = b(), T = p() * u + params.T0;
    const su = Math.sin(u), cu = Math.cos(u);
    const sT = Math.sin(T), cT = Math.cos(T);
    return [su + B * cu * cT, B * sT, B * su * cT - cu];
}

// Analytic normal — variant 11.
// n = (dP/du x dP/dv) / |dP/du x dP/dv|, i.e. the cross product of the two
// tangent vectors of the parametrization, normalized.
export function normal(u, v) {
    const a = dPdu(u, v), b = dPdv(u, v);
    const n = [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ];
    const len = Math.hypot(n[0], n[1], n[2]);
    return len > 1e-9 ? [n[0] / len, n[1] / len, n[2] / len] : [0, 0, 1];
}
