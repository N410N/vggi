import * as M from './matrix.js';
import { createProgram, introspect, resizeToDisplaySize } from './gl-utils.js';
import { vertexShader, fragmentShader, withDefines } from './shaders.js';
import { Model } from './model.js';
import { Marker } from './marker.js';
import { Orbit } from './trackball.js';
import { Pivot } from './pivot.js';
import { loadTextures } from './texture.js';
import { params, domain, point } from './surface.js';

const canvas = document.getElementById('webgl-canvas');
const errBox = document.getElementById('err');
const stats  = document.getElementById('stats');
const $ = id => document.getElementById(id);

const Ka = [0.16, 0.16, 0.18];
const Kd = [0.95, 0.95, 0.95];
const Ks = [1.00, 0.98, 0.92];

const MARKER_COLOR = [0.35, 1.00, 0.55];
const MARKER_SIZE  = 13;

// Variant 11 is odd: Gram-Schmidt keeps the tangent, and the operation on the
// texture coordinates is scaling.
const GRAM_SCHMIDT_DEFINE = 'PRIORITIZE_TANGENT';

async function main() {
    const gl = canvas.getContext('webgl', { antialias: true, depth: true });
    if (!gl) throw new Error('WebGL 1.0 is not available in this browser.');

    const program = createProgram(gl,
        withDefines(vertexShader,   [GRAM_SCHMIDT_DEFINE]),
        withDefines(fragmentShader, [GRAM_SCHMIDT_DEFINE]));
    const { attribs, uniforms } = introspect(gl, program);

    const textures = await loadTextures(gl, {
        diffuse:  'textures/diffuse.png',
        specular: 'textures/specular.png',
        normal:   'textures/normal.png',
    });

    const model  = new Model(gl);
    const marker = new Marker(gl);
    const orbit  = new Orbit(canvas, () => {});
    const pivot  = new Pivot();

    const ui = {
        texK: $('texK'), useNormal: $('useNormal'), texScale: $('texScale'),
        shine: $('shine'), nu: $('nu'), nv: $('nv'),
        lr: $('lr'), ly: $('ly'), ls: $('ls'),
        alpha: $('alpha'), k: $('k'), c: $('c'),
    };

    function rebuild() {
        params.alpha = +ui.alpha.value * Math.PI / 180;
        params.k     = +ui.k.value;
        params.c     = +ui.c.value;

        $('out-k2').textContent    = (+ui.texK.value).toFixed(2);
        $('out-ts').textContent    = (+ui.texScale.value).toFixed(1);
        $('out-shine').textContent = ui.shine.value;
        $('out-nu').textContent    = ui.nu.value;
        $('out-nv').textContent    = ui.nv.value;
        $('out-lr').textContent    = (+ui.lr.value).toFixed(1);
        $('out-ly').textContent    = (+ui.ly.value).toFixed(1);
        $('out-ls').textContent    = (+ui.ls.value).toFixed(2);
        $('out-alpha').textContent = ui.alpha.value;
        $('out-k').textContent     = ui.k.value;
        $('out-c').textContent     = (+ui.c.value).toFixed(1);

        model.build(+ui.nu.value, +ui.nv.value, domain, 'analytic');
        stats.textContent = `${model.vertexCount} vertices, ` +
                            `${model.triangleCount} triangles`;
    }

    function showPivot() {
        const [u, v] = pivot.toSurface(domain);
        $('pivot').textContent =
            `s,t = ${pivot.s.toFixed(3)}, ${pivot.t.toFixed(3)}   ` +
            `u,v = ${u.toFixed(3)}, ${v.toFixed(3)}`;
    }

    let last = performance.now();
    const start = last;

    function frame(now) {
        const dt = Math.min((now - last) / 1000, 0.1);   // ignore long stalls
        last = now;
        if (pivot.update(dt)) showPivot();
        draw((now - start) / 1000);
        requestAnimationFrame(frame);
    }

    function draw(t) {
        resizeToDisplaySize(canvas);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0.078, 0.086, 0.102, 1.0);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const rot = M.multiply(M.rotationX(orbit.pitch), M.rotationY(orbit.yaw));
        const modelView = M.multiply(M.translation(0, 0, -orbit.distance), rot);
        const projection = M.perspective(Math.PI / 4,
                                         canvas.width / canvas.height, 0.1, 100);

        const a = t * +ui.ls.value, R = +ui.lr.value;
        const lightEye = M.transformPoint(modelView,
            [R * Math.cos(a), +ui.ly.value, R * Math.sin(a)]);

        // The centre of the scaling. The point is held in normalised
        // coordinates, and the shader applies the tiling factor before this
        // matrix, so the centre has to be expressed in the same tiled space.
        const tile = +ui.texScale.value;
        const texMatrix = M.texScaleAbout(pivot.s * tile, pivot.t * tile,
                                          +ui.texK.value);

        gl.useProgram(program);
        gl.uniformMatrix4fv(uniforms.uModelView, false, modelView);
        gl.uniformMatrix4fv(uniforms.uProjection, false, projection);
        gl.uniformMatrix3fv(uniforms.uNormalMatrix, false, M.normalMatrix(modelView));
        gl.uniformMatrix3fv(uniforms.uTexMatrix, false, texMatrix);
        gl.uniform3fv(uniforms.uLightPos, lightEye);
        gl.uniform3fv(uniforms.uKa, Ka);
        gl.uniform3fv(uniforms.uKd, Kd);
        gl.uniform3fv(uniforms.uKs, Ks);
        gl.uniform1f(uniforms.uShininess, +ui.shine.value);
        gl.uniform1f(uniforms.uTexScale, tile);
        gl.uniform1i(uniforms.uUseNormalMap, ui.useNormal.checked ? 1 : 0);

        [['uDiffuseTex', textures.diffuse],
         ['uSpecularTex', textures.specular],
         ['uNormalTex', textures.normal]].forEach(([name, tex], i) => {
            gl.activeTexture(gl.TEXTURE0 + i);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.uniform1i(uniforms[name], i);
        });

        model.draw(attribs);

        const [pu, pv] = pivot.toSurface(domain);
        marker.draw(point(pu, pv), modelView, projection, MARKER_SIZE, MARKER_COLOR);
    }

    for (const el of Object.values(ui)) {
        el.addEventListener('input', rebuild);
        el.addEventListener('change', rebuild);
    }

    rebuild();
    showPivot();
    requestAnimationFrame(frame);
}

main().catch(e => {
    errBox.textContent = e.message;
    console.error(e);
});
