// Model — the tessellated surface on the GPU.
//
// Layout: a regular (nu+1) x (nv+1) grid of vertices, index
//   idx(i,j) = i*(nv+1) + j,  i along u, j along v.
// Positions and normals live in two VBOs; the triangles live in one index
// buffer (ELEMENT_ARRAY_BUFFER) holding 6 indices per grid cell. Drawing is a
// single gl.drawElements call.
//
// Indices rather than plain drawArrays: every interior vertex is shared by six
// triangles, so an index buffer stores it once instead of six times. At
// nu = nv = 120 that is 14 641 vertices against 86 400 — about six times less
// vertex data, and the post-transform vertex cache can reuse shaded vertices.
// Uint16Array is enough because the sliders cap the grid at 121*121 = 14 641
// vertices, below the 65 536 limit of WebGL 1.0 without OES_element_index_uint.
//
// Winding: for the cell (i,j) the triangles are (v00,v10,v11) and (v00,v11,v01)
// with v00=(i,j), v10=(i+1,j), v11=(i+1,j+1), v01=(i,j+1). Both give
// cross(e1,e2) ~ cross(dP/du, dP/dv), so the facet normals agree in sign with
// the analytic normal.

import { point, dPdu, dPdv, normal as analyticNormal } from './surface.js';
import { staticBuffer } from './gl-utils.js';

export const NORMAL_MODES = {
    analytic: 'Analytic (variant 11)',
    facet:    'Facet average',
    area:     'Facet area weighted',
    angle:    'Facet angle weighted',
};

function cross(ax, ay, az, bx, by, bz) {
    return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

export class Model {
    constructor(gl) {
        this.gl = gl;
        this.vertexBuffer = null;
        this.normalBuffer = null;
        this.tangentBuffer = null;
        this.texCoordBuffer = null;
        this.indexBuffer = null;
        this.indexCount = 0;
        this.vertexCount = 0;
        this.triangleCount = 0;
    }

    build(nu, nv, domain, normalMode) {
        const { uMin, uMax, vMin, vMax } = domain;
        const nI = nu + 1, nJ = nv + 1;
        const count = nI * nJ;

        const positions = new Float32Array(count * 3);
        const normals   = new Float32Array(count * 3);
        const tangents  = new Float32Array(count * 3);
        const texCoords = new Float32Array(count * 2);
        const us = new Float32Array(count), vs = new Float32Array(count);

        for (let i = 0; i < nI; i++) {
            const u = uMin + (uMax - uMin) * i / nu;
            for (let j = 0; j < nJ; j++) {
                const v = vMin + (vMax - vMin) * j / nv;
                const k = i * nJ + j;
                const P = point(u, v);
                positions[k * 3] = P[0]; positions[k * 3 + 1] = P[1]; positions[k * 3 + 2] = P[2];
                us[k] = u; vs[k] = v;

                // The parameter domain is mapped straight onto the unit
                // texture square, so s grows with u and t grows with v.
                texCoords[k * 2]     = i / nu;
                texCoords[k * 2 + 1] = j / nv;

                // Tangent = direction in which the texture coordinate s grows,
                // which by the mapping above is the direction of dP/du.
                const T = dPdu(u, v);
                const tl = Math.hypot(T[0], T[1], T[2]) || 1;
                tangents[k * 3] = T[0] / tl;
                tangents[k * 3 + 1] = T[1] / tl;
                tangents[k * 3 + 2] = T[2] / tl;
            }
        }

        // Index buffer.
        const indices = new Uint16Array(nu * nv * 6);
        let t = 0;
        for (let i = 0; i < nu; i++) {
            for (let j = 0; j < nv; j++) {
                const v00 = i * nJ + j, v10 = (i + 1) * nJ + j;
                const v11 = (i + 1) * nJ + j + 1, v01 = i * nJ + j + 1;
                indices[t++] = v00; indices[t++] = v10; indices[t++] = v11;
                indices[t++] = v00; indices[t++] = v11; indices[t++] = v01;
            }
        }

        if (normalMode === 'analytic') {
            for (let k = 0; k < count; k++) {
                const n = analyticNormal(us[k], vs[k]);
                normals[k * 3] = n[0]; normals[k * 3 + 1] = n[1]; normals[k * 3 + 2] = n[2];
            }
        } else {
            this._accumulateFacetNormals(positions, indices, normals, normalMode);
        }

        const gl = this.gl;
        for (const b of [this.vertexBuffer, this.normalBuffer, this.tangentBuffer,
                         this.texCoordBuffer, this.indexBuffer]) {
            if (b) gl.deleteBuffer(b);
        }
        this.vertexBuffer   = staticBuffer(gl, gl.ARRAY_BUFFER, positions);
        this.normalBuffer   = staticBuffer(gl, gl.ARRAY_BUFFER, normals);
        this.tangentBuffer  = staticBuffer(gl, gl.ARRAY_BUFFER, tangents);
        this.texCoordBuffer = staticBuffer(gl, gl.ARRAY_BUFFER, texCoords);
        this.indexBuffer    = staticBuffer(gl, gl.ELEMENT_ARRAY_BUFFER, indices);
        this.indexCount   = indices.length;
        this.vertexCount  = count;
        this.triangleCount = indices.length / 3;
    }

    // Sums the normals of the facets adjacent to each vertex.
    //   'facet' — unit facet normals, equal weight;
    //   'area'  — the raw cross product, whose length is twice the facet area,
    //             so the area acts as the weight by itself;
    //   'angle' — unit facet normals scaled by the angle the facet subtends at
    //             that vertex, which removes the bias that appears where many
    //             thin triangles meet.
    _accumulateFacetNormals(positions, indices, out, mode) {
        const P = (k, o) => positions[k * 3 + o];

        for (let t = 0; t < indices.length; t += 3) {
            const a = indices[t], b = indices[t + 1], c = indices[t + 2];

            const e1x = P(b,0)-P(a,0), e1y = P(b,1)-P(a,1), e1z = P(b,2)-P(a,2);
            const e2x = P(c,0)-P(a,0), e2y = P(c,1)-P(a,1), e2z = P(c,2)-P(a,2);
            const fn = cross(e1x, e1y, e1z, e2x, e2y, e2z);
            const len = Math.hypot(fn[0], fn[1], fn[2]);
            if (len < 1e-12) continue;              // degenerate triangle

            let wx, wy, wz;
            if (mode === 'area') {
                [wx, wy, wz] = fn;                  // |fn| = 2 * area
            } else {
                wx = fn[0] / len; wy = fn[1] / len; wz = fn[2] / len;
            }

            const tri = [a, b, c];
            for (let s = 0; s < 3; s++) {
                const v = tri[s], p = tri[(s + 1) % 3], q = tri[(s + 2) % 3];
                let w = 1;
                if (mode === 'angle') {
                    const d1 = [P(p,0)-P(v,0), P(p,1)-P(v,1), P(p,2)-P(v,2)];
                    const d2 = [P(q,0)-P(v,0), P(q,1)-P(v,1), P(q,2)-P(v,2)];
                    const l1 = Math.hypot(...d1), l2 = Math.hypot(...d2);
                    if (l1 < 1e-12 || l2 < 1e-12) continue;
                    const cosA = (d1[0]*d2[0] + d1[1]*d2[1] + d1[2]*d2[2]) / (l1 * l2);
                    w = Math.acos(Math.min(1, Math.max(-1, cosA)));
                }
                out[v * 3]     += wx * w;
                out[v * 3 + 1] += wy * w;
                out[v * 3 + 2] += wz * w;
            }
        }

        for (let k = 0; k < out.length; k += 3) {
            const l = Math.hypot(out[k], out[k + 1], out[k + 2]);
            if (l > 1e-12) { out[k] /= l; out[k + 1] /= l; out[k + 2] /= l; }
            else { out[k] = 0; out[k + 1] = 0; out[k + 2] = 1; }
        }
    }

    draw(attribs) {
        const gl = this.gl;
        const bind = (loc, buffer, size) => {
            if (loc === undefined || loc < 0) return;
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
        };
        bind(attribs.aVertex,   this.vertexBuffer,   3);
        bind(attribs.aNormal,   this.normalBuffer,   3);
        bind(attribs.aTangent,  this.tangentBuffer,  3);
        bind(attribs.aTexCoord, this.texCoordBuffer, 2);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
        gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
    }
}
