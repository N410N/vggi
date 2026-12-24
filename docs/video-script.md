# PA1 — 2 minute video outline

The assignment asks specifically for a description of the data structure that
holds the vertices of the U and V curves.

1. **What is on screen** (15 s). Variant 11, twice oblique trochoid cylindroid,
   drawn as a wireframe. Blue lines are U polylines (v held constant), orange
   lines are V polylines (u held constant). The orange ones are straight because
   the v coordinate lines are the rectilinear generatrices of the cylindroid.

2. **The data structure** (60 s). Open model.js. Every polyline is tessellated
   and all of them are packed one after another into a single Float32Array,
   uploaded as one VBO. A parallel array holds `{first, count, kind}` for each
   polyline, so drawing is one `gl.drawArrays(LINE_STRIP, first, count)` per
   polyline over the same buffer, with no rebinding.

   Say why: one buffer per polyline would mean 82 buffers and 82 bind calls per
   frame at the default granularity. An index buffer would not help, because a
   strip needs no indices. The buffer is rebuilt only when the granularity or a
   geometric parameter changes, never per frame.

3. **The equations** (25 s). Show surface.js, the three parametric equations and
   the source they come from. Mention the check in tools/verify-derivatives.mjs.

4. **Controls** (20 s). Move the U and V sliders and the α, k, c sliders, rotate
   with the mouse.
