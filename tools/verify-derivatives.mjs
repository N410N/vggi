// Checks the hand-derived partial derivatives of the surface against central
// finite differences, and |dP/dv|^2 against the book's coefficient B^2.
import { point, dPdu, dPdv, params } from '../js/surface.js';

const h = 1e-6;
let worst = 0;

for (const [u, v] of [[0.3, 0.7], [-0.8, 1.2], [0.9, -1.1], [0, 0], [1, 1.5], [-1, -1.5]]) {
    for (const [fn, du, dv] of [[dPdu, h, 0], [dPdv, 0, h]]) {
        const a = point(u + du, v + dv), c = point(u - du, v - dv);
        const analytic = fn(u, v);
        for (let i = 0; i < 3; i++) {
            worst = Math.max(worst, Math.abs((a[i] - c[i]) / (2 * h) - analytic[i]));
        }
    }
}

const b = Math.tan(params.alpha);
const d = dPdv(0.37, 0);
const len2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;

console.log('max |analytic - numeric| =', worst.toExponential(2));
console.log('|dP/dv|^2 =', len2.toFixed(12), '  1 + b^2 =', (1 + b * b).toFixed(12));

const ok = worst < 1e-5 && Math.abs(len2 - (1 + b * b)) < 1e-12;
console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
