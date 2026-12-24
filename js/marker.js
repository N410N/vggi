// One-vertex point sprite marking the centre of the texture transform.

import { createProgram, introspect } from './gl-utils.js';
import { markerVertexShader, markerFragmentShader } from './shaders.js';

export class Marker {
    constructor(gl) {
        this.gl = gl;
        this.program = createProgram(gl, markerVertexShader, markerFragmentShader);
        Object.assign(this, introspect(gl, this.program));
        this.buffer = gl.createBuffer();
        this.data = new Float32Array(3);
    }

    draw(position, modelView, projection, size, color) {
        const gl = this.gl;
        this.data.set(position);

        gl.useProgram(this.program);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        // DYNAMIC_DRAW: this one vertex is rewritten every frame the point moves.
        gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(this.attribs.aVertex);
        gl.vertexAttribPointer(this.attribs.aVertex, 3, gl.FLOAT, false, 0, 0);

        gl.uniformMatrix4fv(this.uniforms.uModelView, false, modelView);
        gl.uniformMatrix4fv(this.uniforms.uProjection, false, projection);
        gl.uniform1f(this.uniforms.uPointSize, size);
        gl.uniform3fv(this.uniforms.uColor, color);

        // The marker sits exactly on the surface, so the depth test would make
        // it flicker against the triangles it lies on. Drawing it without
        // depth testing keeps it visible, including where it is on the far
        // side, which is what a position indicator should do.
        gl.disable(gl.DEPTH_TEST);
        gl.drawArrays(gl.POINTS, 0, 1);
        gl.enable(gl.DEPTH_TEST);
    }
}
