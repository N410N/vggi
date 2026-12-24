// Checks the texture-space transforms used by the CGW.
// Tolerance is 1e-6: the matrices are Float32Array, so the pivot comes back
// to itself only to float32 precision (about 1e-8 relative), not to double.
import { texScaleAbout, texRotateAbout } from '../js/matrix.js';

const apply = (M, x, y) => [M[0]*x + M[3]*y + M[6], M[1]*x + M[4]*y + M[7]];
const EPS = 1e-6;
let ok = true;

function check(name, got, want) {
    const d = Math.hypot(got[0] - want[0], got[1] - want[1]);
    const pass = d < EPS;
    ok &&= pass;
    console.log(`${pass ? 'ok  ' : 'FAIL'}  ${name}: (${got.map(v => v.toFixed(6))}) ` +
                `expected (${want.map(v => v.toFixed(6))}), d = ${d.toExponential(1)}`);
}

// The pivot is the fixed point of a transform performed about it.
for (const k of [0.25, 1, 4]) {
    check(`scale k=${k} leaves the pivot in place`,
          apply(texScaleAbout(0.3, 0.7, k), 0.3, 0.7), [0.3, 0.7]);
}
for (const a of [0.4, Math.PI / 2, 3]) {
    check(`rotation a=${a.toFixed(2)} leaves the pivot in place`,
          apply(texRotateAbout(0.3, 0.7, a), 0.3, 0.7), [0.3, 0.7]);
}

// Distances from the pivot scale by exactly k.
check('scale k=2 doubles the offset from the pivot',
      apply(texScaleAbout(0.3, 0.7, 2), 0.4, 0.7), [0.5, 0.7]);

// A quarter turn about the origin maps +s onto +t.
check('rotation by pi/2 about the origin',
      apply(texRotateAbout(0, 0, Math.PI / 2), 1, 0), [0, 1]);

// k = 1 and a = 0 must be the identity.
check('scale k=1 is the identity', apply(texScaleAbout(0.3, 0.7, 1), 0.82, 0.14), [0.82, 0.14]);
check('rotation a=0 is the identity', apply(texRotateAbout(0.3, 0.7, 0), 0.82, 0.14), [0.82, 0.14]);

console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
