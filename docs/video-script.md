# CGW — 2 minute video outline

1. **What it is** (15 s). Variant 11, twice oblique trochoid cylindroid, textured
   as in the Control task. The work adds scaling of the texture coordinates about
   a point the user moves.

2. **The point** (25 s). Hold A/D and W/S, show the green marker travelling over
   the surface and the s,t / u,v readout changing. Mention that the point is kept
   in normalised coordinates, clamped to the patch, and that the step is scaled by
   frame time.

3. **The transform** (40 s). Drag the Factor slider from 1 up to 2.5 and down to
   0.4. Point out that the marker stays where it is: it is the fixed point of
   M = T(c)·S(k)·T(−c). Say that k > 1 is a minification and k < 1 a magnification.

4. **Where it is applied** (25 s). Show `texScaleAbout` in matrix.js and the one
   line in the fragment shader. Explain that the matrix is a uniform, so moving the
   point costs nine floats per frame rather than rebuilding the whole
   texture-coordinate buffer.

5. **Move the point, then scale** (15 s). Move the marker to a corner, raise k, and
   show that the pattern now converges on the new position.
