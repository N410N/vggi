"""Generates the three textures used by the ControlTask branch.

All of them come from one height field, so the diffuse colour, the shininess
mask and the per-pixel normals describe the same surface relief instead of
three unrelated images. The course notes suggest the GIMP normal-map plug-in
or Photoshop's Filter > 3D > Generate Normal Map; doing it here keeps the
assets reproducible and keeps their licence unambiguous.

    python tools/make-textures.py

Output: textures/diffuse.png, textures/specular.png, textures/normal.png
512x512, a power of two, which WebGL 1.0 requires for mipmaps and for the
REPEAT wrap mode.
"""
import numpy as np
from PIL import Image
import pathlib

N = 512
TILES = 4
GROUT = 0.055          # half-width of the groove, in tile units
BEVEL = 0.055          # width of the rounded edge of a tile

out = pathlib.Path(__file__).resolve().parent.parent / 'textures'
out.mkdir(exist_ok=True)

# Normalised pixel centres in [0,1).
ax = (np.arange(N) + 0.5) / N
u, v = np.meshgrid(ax, ax, indexing='xy')

# Position inside the current tile, in [0,1).
tu, tv = (u * TILES) % 1.0, (v * TILES) % 1.0
# Distance to the nearest tile border, 0 on the border, 0.5 at the centre.
du = np.minimum(tu, 1.0 - tu)
dv = np.minimum(tv, 1.0 - tv)
d = np.minimum(du, dv)

# Height: flat groove, smooth bevel, flat tile top.
t = np.clip((d - GROUT) / BEVEL, 0.0, 1.0)
height = t * t * (3.0 - 2.0 * t)          # smoothstep

# A little coherent roughness so the specular highlight is not perfectly clean.
rng = np.random.default_rng(11)           # seed = variant number
noise = rng.random((N // 8, N // 8))
noise = np.array(Image.fromarray((noise * 255).astype(np.uint8))
                 .resize((N, N), Image.BICUBIC), dtype=np.float64) / 255.0
height = height + 0.03 * (noise - 0.5)

# --- normal map -----------------------------------------------------------
# n = normalize(-STRENGTH * dh/dx, -STRENGTH * dh/dy, 1), with the gradient
# measured per pixel and taken with wrap-around so the texture tiles
# seamlessly. STRENGTH sets how steep the relief looks: the bevel climbs by 1
# over about BEVEL * N / TILES = 7 pixels, so dh/dx reaches roughly 0.14 there
# and the slope component of the normal reaches 0.14 * STRENGTH.
STRENGTH = 6.0
gx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5
gy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5
nx, ny, nz = -gx * STRENGTH, -gy * STRENGTH, np.ones_like(gx)
ln = np.sqrt(nx * nx + ny * ny + nz * nz)
nx, ny, nz = nx / ln, ny / ln, nz / ln

# OpenGL convention: +Y of the texture points up, components mapped to [0,255].
normal_rgb = np.stack([(nx * 0.5 + 0.5), (ny * 0.5 + 0.5), (nz * 0.5 + 0.5)], -1)
Image.fromarray((normal_rgb * 255).astype(np.uint8)).save(out / 'normal.png')

# --- diffuse --------------------------------------------------------------
# Two alternating tile colours, groove much darker.
cu, cv = (u * TILES).astype(int), (v * TILES).astype(int)
checker = ((cu + cv) % 2).astype(np.float64)
base = np.stack([
    0.52 + 0.16 * checker,
    0.34 + 0.10 * checker,
    0.26 + 0.06 * checker,
], -1)
grout_col = np.array([0.11, 0.10, 0.11])
mask = height[..., None]
diffuse = grout_col * (1 - mask) + base * mask
diffuse *= (0.92 + 0.16 * noise[..., None])
Image.fromarray((np.clip(diffuse, 0, 1) * 255).astype(np.uint8)).save(out / 'diffuse.png')

# --- specular -------------------------------------------------------------
# Glazed tiles reflect; the porous groove does not.
spec = 0.06 + 0.84 * height
spec *= (0.82 + 0.36 * noise)
spec = np.clip(spec, 0, 1)
Image.fromarray((np.stack([spec] * 3, -1) * 255).astype(np.uint8)).save(out / 'specular.png')

print('written to', out)
