# Control task — 2 minute video outline

1. **Three textures** (30 s). Diffuse modulates the diffuse term, specular
   modulates the specular term, the normal map supplies the per-pixel normal.
   All three are generated from one height field by tools/make-textures.py, so
   they describe the same relief. 512×512, a power of two, which WebGL 1.0 needs
   for mipmaps and REPEAT.

2. **Texture coordinates and the tangent** (25 s). The parameter domain maps onto
   the unit square, so s grows with u and the tangent is the normalized ∂P/∂u.

3. **Gram-Schmidt** (40 s). Show the fragment shader. Interpolation across a
   triangle destroys both the unit length and the orthogonality of N and T, so
   the basis is rebuilt per fragment. Variant 11 is odd, so the tangent has
   priority: N′ = normalize(N − (N·T)T), then B = N′ × T. Say what the other
   branch would do and what each choice costs — a tangent kept locks the texture
   to the parameter direction but lets the shading normal drift; a normal kept
   keeps shading exact but lets the texture shear.

4. **The effect** (25 s). Toggle the normal map checkbox and show the relief in
   the grout lines appearing and disappearing. Raise the tiling factor.
