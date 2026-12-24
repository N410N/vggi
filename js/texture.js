// Texture loading.
//
// Image decoding is asynchronous, so nothing can be drawn with a texture
// until its Image has fired `load`. The surface would otherwise appear black
// on the first frames. loadTextures() resolves once every image is on the GPU.
//
// The images are 512x512 — a power of two — which WebGL 1.0 requires before
// it will build mipmaps or use the REPEAT wrap mode. A non-power-of-two
// texture is limited to CLAMP_TO_EDGE and to non-mipmapped filtering.

function fromImage(gl, image) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);

    // WebGL's texture origin is bottom-left while an HTML image is decoded
    // top-down, so without this flip the texture appears mirrored in t.
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.bindTexture(gl.TEXTURE_2D, null);
    return tex;
}

function loadImage(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`cannot load ${url}`));
        img.src = url;
    });
}

// urls: { name: path }. Resolves to { name: WebGLTexture }.
export async function loadTextures(gl, urls) {
    const names = Object.keys(urls);
    const images = await Promise.all(names.map(n => loadImage(urls[n])));
    const out = {};
    names.forEach((n, i) => { out[n] = fromImage(gl, images[i]); });
    return out;
}
