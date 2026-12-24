# PA2 — 2 minute video outline

1. **What changed since PA1** (20 s). The wireframe is now filled triangles drawn
   with a single `gl.drawElements` call over an index buffer. Show the vertex and
   triangle counts in the panel.

2. **Why indices** (20 s). Every interior vertex is shared by six triangles. At
   nu = nv = 120 that is 14 641 vertices instead of 86 400, and the post-transform
   vertex cache can reuse shaded vertices. Uint16 is enough below 65 536 vertices.

3. **Normals** (35 s). Variant 11 uses the analytic normal: the cross product of
   ∂P/∂u and ∂P/∂v, normalized. Show the function in surface.js. Switch the
   selector to the three facet-based methods and say how each weights the
   adjacent facet normals: equally, by area, by the angle at the vertex.

4. **Shading** (25 s). Variant 11 uses Phong. Switch to Gouraud at a low
   granularity and show the specular highlight breaking up, because the intensity
   is computed only at the vertices. Switch back to Phong.

5. **Light** (20 s). I = Ambient + Diffuse + Specular from a point light orbiting
   the surface. Its position is multiplied by the model-view matrix before being
   passed as a uniform, so it stays fixed in the scene while the mouse rotates
   the object.
