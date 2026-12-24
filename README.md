# VGGI — Visualization of Graphical and Geometric Information

Movchan Anastasiia, group TR-62mp. **Variant 11.**

Surface: **Twice Oblique Trochoid Cylindroid**
(Krivoshapko SN, Ivanov VN. *Encyclopedia of Analytical Surfaces*, §1.2.2, p. 97).

```
x(u,v) = c*u + v*(sin u + b*cos u*cos T)
y(u,v) =       v*b*sin T
z(u,v) = H   + v*(b*sin u*cos T - cos u)
T = p*u + T0,  p = k*PI,  b = tan(alpha),  -1 <= u <= 1
```

## What the variant fixes

| Task | Requirement for variant 11 |
|------|----------------------------|
| PA1  | wireframe of the surface, U and V polyline sets |
| PA2  | **Phong** shading, **analytic** vertex normal |
| ControlTask | Gram-Schmidt gives priority to the **tangent** |
| CGW  | **scaling** of texture coordinates about a movable point |

## Branches

| Branch | Content |
|--------|---------|
| `PA1` | wireframe rendering |
| `PA2` | VBO with indices, lighting, shading |
| `ControlTask` | diffuse / specular / normal textures |
| `CGW` | operations on texture coordinates + report |

## Running

WebGL 1.0 and plain ES modules, no dependencies and no build step.
Open `index.html` through the VS Code **Live Server** extension, or:

```
node tools/serve.mjs 8080      # then http://localhost:8080/
```

Opening `index.html` as a `file://` URL does **not** work: ES modules are
blocked by the browser's cross-origin rules for that scheme.

`package.json` exists only so that Node treats the files in `tools/` as ES
modules. Nothing is installed and nothing is bundled.

## Textures

`textures/*.png` are generated, not hand-painted, so that the diffuse colour,
the specular mask and the normals all describe the same relief:

```
python tools/make-textures.py
```

## Checks

```
node tools/verify-derivatives.mjs     # partial derivatives vs finite differences,
                                      # and |dP/dv|^2 vs the book's B^2
node tools/verify-tex-transform.mjs   # the pivot is the fixed point of the
                                      # texture-space scaling and rotation
node tools/verify-pivot.mjs           # keyboard movement, clamping, s,t -> u,v
```
