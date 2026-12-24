// Model — holds the wireframe of the surface on the GPU.
//
// Data structure (this is the part to describe in the PA1 video):
// every polyline is tessellated into points and ALL of them are packed, one
// after another, into a single Float32Array -> a single VBO. A parallel plain
// array `ranges` stores {first, count} for each polyline, so drawing is
// one gl.drawArrays(LINE_STRIP, first, count) per polyline over the same
// buffer, with no rebinding.
//
// Why not one buffer per polyline: with nu = nv = 40 that would be 80 buffers
// and 80 bind calls per frame. Why not gl.LINES with an index buffer: a strip
// needs no indices at all here, and the vertex count is the same.
// Cost: 3 floats * (nv*(nu+1) + nu*(nv+1)) vertices, uploaded once per
// granularity change, not per frame.

import { point } from './surface.js';
import { staticBuffer } from './gl-utils.js';

export class Model {
    constructor(gl) {
        this.gl = gl;
        this.buffer = null;
        this.ranges = [];
        this.vertexCount = 0;
    }

    // nu — segments along u, nv — segments along v.
    // Produces nv+1 U-polylines (v fixed, u running) and
    //          nu+1 V-polylines (u fixed, v running).
    build(nu, nv, domain) {
        const { uMin, uMax, vMin, vMax } = domain;
        const verts = [];
        const ranges = [];

        const push = (u, v) => {
            const P = point(u, v);
            verts.push(P[0], P[1], P[2]);
        };

        // U-polylines: v is held constant, u sweeps the domain.
        for (let j = 0; j <= nv; j++) {
            const v = vMin + (vMax - vMin) * j / nv;
            const first = verts.length / 3;
            for (let i = 0; i <= nu; i++) push(uMin + (uMax - uMin) * i / nu, v);
            ranges.push({ first, count: nu + 1, kind: 'u' });
        }

        // V-polylines: u is held constant, v sweeps the domain.
        // These are the rectilinear generatrices, so two points would be
        // enough geometrically; they are tessellated anyway to keep the
        // structure uniform and to stay correct if the domain is ever curved.
        for (let i = 0; i <= nu; i++) {
            const u = uMin + (uMax - uMin) * i / nu;
            const first = verts.length / 3;
            for (let j = 0; j <= nv; j++) push(u, vMin + (vMax - vMin) * j / nv);
            ranges.push({ first, count: nv + 1, kind: 'v' });
        }

        const data = new Float32Array(verts);
        const gl = this.gl;
        if (this.buffer) gl.deleteBuffer(this.buffer);
        this.buffer = staticBuffer(gl, gl.ARRAY_BUFFER, data);
        this.ranges = ranges;
        this.vertexCount = data.length / 3;
    }

    draw(aVertex, uColor, colors) {
        const gl = this.gl;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.enableVertexAttribArray(aVertex);
        gl.vertexAttribPointer(aVertex, 3, gl.FLOAT, false, 0, 0);

        let current = null;
        for (const r of this.ranges) {
            if (r.kind !== current) {           // one uniform update per set
                current = r.kind;
                gl.uniform3fv(uColor, colors[current]);
            }
            gl.drawArrays(gl.LINE_STRIP, r.first, r.count);
        }
    }
}
