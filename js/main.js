import * as M from './matrix.js';
import { createProgram, introspect, resizeToDisplaySize } from './gl-utils.js';
import { vertexShader, fragmentShader, withDefines } from './shaders.js';
import { Model } from './model.js';
import { Orbit } from './trackball.js';
import { params, domain } from './surface.js';

const canvas = document.getElementById('webgl-canvas');
const errBox = document.getElementById('err');
const stats  = document.getElementById('stats');
const $ = id => document.getElementById(id);

// Reflection coefficients of the material, constant for the whole surface.
const Ka = [0.10, 0.11, 0.15];
const Kd = [0.30, 0.52, 0.85];
const Ks = [0.85, 0.85, 0.80];

function main() {
    const gl = canvas.getContext('webgl', { antialias: true, depth: true });
    if (!gl) throw new Error('WebGL 1.0 is not available in this browser.');

    // Both shading models are compiled once at start-up; switching the
    // selector only swaps which program is bound.
    const programs = {
        gouraud: build(gl, []),
        phong:   build(gl, ['PHONG']),
    };

    const model = new Model(gl);
    const orbit = new Orbit(canvas, () => {});

    const ui = {
        nu: $('nu'), nv: $('nv'), shading: $('shading'), normalMode: $('normalMode'),
        shine: $('shine'), lr: $('lr'), ly: $('ly'), ls: $('ls'),
        alpha: $('alpha'), k: $('k'), c: $('c'),
    };

    function rebuild() {
        params.alpha = +ui.alpha.value * Math.PI / 180;
        params.k     = +ui.k.value;
        params.c     = +ui.c.value;

        $('out-nu').textContent    = ui.nu.value;
        $('out-nv').textContent    = ui.nv.value;
        $('out-shine').textContent = ui.shine.value;
        $('out-lr').textContent    = (+ui.lr.value).toFixed(1);
        $('out-ly').textContent    = (+ui.ly.value).toFixed(1);
        $('out-ls').textContent    = (+ui.ls.value).toFixed(2);
        $('out-alpha').textContent = ui.alpha.value;
        $('out-k').textContent     = ui.k.value;
        $('out-c').textContent     = (+ui.c.value).toFixed(1);

        model.build(+ui.nu.value, +ui.nv.value, domain, ui.normalMode.value);
        stats.textContent = `${model.vertexCount} vertices, ` +
                            `${model.triangleCount} triangles`;
    }

    const start = performance.now();

    function frame() {
        const t = (performance.now() - start) / 1000;
        draw(t);
        requestAnimationFrame(frame);
    }

    function draw(t) {
        resizeToDisplaySize(canvas);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0.078, 0.086, 0.102, 1.0);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);        // open surface: both sides are drawn
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const rot = M.multiply(M.rotationX(orbit.pitch), M.rotationY(orbit.yaw));
        const modelView = M.multiply(M.translation(0, 0, -orbit.distance), rot);
        const projection = M.perspective(Math.PI / 4,
                                         canvas.width / canvas.height, 0.1, 100);

        // The point light travels on a circle around the surface, in the same
        // space as the surface itself, and is then carried into eye space by
        // the model-view matrix. Passing world coordinates straight to the
        // shader would make the light rotate together with the object.
        const a = t * +ui.ls.value;
        const R = +ui.lr.value;
        const lightWorld = [R * Math.cos(a), +ui.ly.value, R * Math.sin(a)];
        const lightEye = M.transformPoint(modelView, lightWorld);

        const prog = programs[ui.shading.value];
        gl.useProgram(prog.program);
        const u = prog.uniforms;
        gl.uniformMatrix4fv(u.uModelView, false, modelView);
        gl.uniformMatrix4fv(u.uProjection, false, projection);
        gl.uniformMatrix3fv(u.uNormalMatrix, false, M.normalMatrix(modelView));
        gl.uniform3fv(u.uLightPos, lightEye);
        gl.uniform3fv(u.uKa, Ka);
        gl.uniform3fv(u.uKd, Kd);
        gl.uniform3fv(u.uKs, Ks);
        gl.uniform1f(u.uShininess, +ui.shine.value);

        model.draw(prog.attribs.aVertex, prog.attribs.aNormal);
    }

    for (const el of Object.values(ui)) {
        el.addEventListener('input', rebuild);
        el.addEventListener('change', rebuild);
    }

    rebuild();
    frame();
}

function build(gl, defines) {
    const program = createProgram(gl,
        withDefines(vertexShader, defines),
        withDefines(fragmentShader, defines));
    return { program, ...introspect(gl, program) };
}

try {
    main();
} catch (e) {
    errBox.textContent = e.message;
    console.error(e);
}
