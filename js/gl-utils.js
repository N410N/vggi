// Thin helpers over the raw WebGL 1.0 API: shader compilation, program linking,
// buffer creation. No third-party code.

export function createShader(gl, type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        const kind = type === gl.VERTEX_SHADER ? 'vertex' : 'fragment';
        throw new Error(`${kind} shader:\n${log}`);
    }
    return sh;
}

export function createProgram(gl, vsSource, fsSource) {
    const vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error('link: ' + gl.getProgramInfoLog(prog));
    }
    // Shaders stay referenced by the program; detaching lets the driver free them.
    gl.detachShader(prog, vs); gl.deleteShader(vs);
    gl.detachShader(prog, fs); gl.deleteShader(fs);
    return prog;
}

// Looks up every attribute and uniform once, at init time.
// Doing getUniformLocation per frame is a classic WebGL performance mistake.
export function introspect(gl, prog) {
    const attribs = {}, uniforms = {};
    const na = gl.getProgramParameter(prog, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) {
        const name = gl.getActiveAttrib(prog, i).name;
        attribs[name] = gl.getAttribLocation(prog, name);
    }
    const nu = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) {
        const name = gl.getActiveUniform(prog, i).name.replace(/\[0\]$/, '');
        uniforms[name] = gl.getUniformLocation(prog, name);
    }
    return { attribs, uniforms };
}

export function staticBuffer(gl, target, data) {
    const buf = gl.createBuffer();
    gl.bindBuffer(target, buf);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return buf;
}

// Resizes the drawing buffer to match the CSS size of the canvas.
// Returns true when the size actually changed.
export function resizeToDisplaySize(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(canvas.clientWidth  * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        return true;
    }
    return false;
}
