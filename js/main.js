import * as M from './matrix.js';
import { createProgram, introspect, resizeToDisplaySize } from './gl-utils.js';
import { vertexShader, fragmentShader } from './shaders.js';
import { Model } from './model.js';
import { Orbit } from './trackball.js';
import { params, domain } from './surface.js';

const canvas = document.getElementById('webgl-canvas');
const errBox = document.getElementById('err');
const stats  = document.getElementById('stats');

const COLORS = {
    u: [0.42, 0.71, 1.00],   // U-polylines, v = const
    v: [1.00, 0.55, 0.35],   // V-polylines = rectilinear generatrices
};

const $ = id => document.getElementById(id);

function main() {
    const gl = canvas.getContext('webgl', { antialias: true, depth: true });
    if (!gl) throw new Error('WebGL 1.0 is not available in this browser.');

    const program = createProgram(gl, vertexShader, fragmentShader);
    const { attribs, uniforms } = introspect(gl, program);

    const model = new Model(gl);
    const orbit = new Orbit(canvas, requestDraw);

    const ui = { nu: $('nu'), nv: $('nv'), alpha: $('alpha'), k: $('k'), c: $('c') };

    function rebuild() {
        params.alpha = +ui.alpha.value * Math.PI / 180;
        params.k     = +ui.k.value;
        params.c     = +ui.c.value;

        const nu = +ui.nu.value, nv = +ui.nv.value;

        $('out-nu').textContent    = nu + 1;      // V-polylines, one per u step
        $('out-nv').textContent    = nv + 1;      // U-polylines, one per v step
        $('out-alpha').textContent = ui.alpha.value;
        $('out-k').textContent     = ui.k.value;
        $('out-c').textContent     = (+ui.c.value).toFixed(1);

        model.build(nu, nv, domain);
        stats.textContent = `${model.ranges.length} polylines, ` +
                            `${model.vertexCount} vertices`;
        requestDraw();
    }

    let pending = false;
    function requestDraw() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => { pending = false; draw(); });
    }

    function draw() {
        resizeToDisplaySize(canvas);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0.078, 0.086, 0.102, 1.0);
        gl.enable(gl.DEPTH_TEST);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        // ModelView: rotate the object, then push it away from the camera.
        const rot = M.multiply(M.rotationX(orbit.pitch), M.rotationY(orbit.yaw));
        const modelView = M.multiply(M.translation(0, 0, -orbit.distance), rot);
        const projection = M.perspective(Math.PI / 4,
                                         canvas.width / canvas.height, 0.1, 100);

        gl.useProgram(program);
        gl.uniformMatrix4fv(uniforms.uModelView, false, modelView);
        gl.uniformMatrix4fv(uniforms.uProjection, false, projection);

        model.draw(attribs.aVertex, uniforms.uColor, COLORS);
    }

    for (const el of Object.values(ui)) el.addEventListener('input', rebuild);
    window.addEventListener('resize', requestDraw);

    rebuild();
}

try {
    main();
} catch (e) {
    errBox.textContent = e.message;
    console.error(e);
}
