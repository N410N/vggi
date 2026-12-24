// Unit test for the keyboard-driven point, with a stub for `window` so the
// module can be loaded outside a browser.
const listeners = {};
globalThis.window = {
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
};
const fire = (type, ev) => (listeners[type] || []).forEach(fn => fn(ev));
const key = code => ({ code, preventDefault() {} });

const { Pivot } = await import('../js/pivot.js');

let ok = true;
const check = (name, cond, extra = '') => {
    ok &&= cond;
    console.log(`${cond ? 'ok  ' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
};

const p = new Pivot(0.5);          // 0.5 units per second
check('starts at the centre of the domain', p.s === 0.5 && p.t === 0.5);

// D moves along u in the positive direction.
fire('keydown', key('KeyD'));
p.update(1.0);
check('D advances s by speed * dt', Math.abs(p.s - 1.0) < 1e-12, `s = ${p.s}`);

// Clamping, not wrapping, at the edge of the patch.
p.update(1.0);
check('s is clamped at 1', p.s === 1, `s = ${p.s}`);
fire('keyup', key('KeyD'));

// A and D cancel out when both are held.
p.s = 0.5;
fire('keydown', key('KeyA'));
fire('keydown', key('KeyD'));
p.update(1.0);
check('A and D held together cancel', Math.abs(p.s - 0.5) < 1e-12, `s = ${p.s}`);
fire('keyup', key('KeyA'));
fire('keyup', key('KeyD'));

// W and S move along v.
fire('keydown', key('KeyW'));
p.update(0.4);
check('W advances t', Math.abs(p.t - 0.7) < 1e-12, `t = ${p.t}`);
fire('keyup', key('KeyW'));
fire('keydown', key('KeyS'));
p.update(2.0);
check('S decreases t and clamps at 0', p.t === 0, `t = ${p.t}`);
fire('keyup', key('KeyS'));

// With nothing held, update() reports no movement.
check('update() returns false when idle', p.update(1.0) === false);

// Keys other than WASD are ignored.
fire('keydown', key('KeyQ'));
check('unrelated keys are ignored', p.update(1.0) === false);

// Mapping onto the surface parameters.
p.s = 0.5; p.t = 0.5;
const [u, v] = p.toSurface({ uMin: -1, uMax: 1, vMin: -1.5, vMax: 1.5 });
check('the centre maps to the middle of the domain',
      Math.abs(u) < 1e-12 && Math.abs(v) < 1e-12, `u,v = ${u}, ${v}`);
p.s = 1; p.t = 0;
const [u2, v2] = p.toSurface({ uMin: -1, uMax: 1, vMin: -1.5, vMax: 1.5 });
check('the corner maps to the domain corner',
      u2 === 1 && v2 === -1.5, `u,v = ${u2}, ${v2}`);

console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
