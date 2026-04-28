# Decorative panels, surface textures, and visual effects — prompt library

Companion to `avatar-prompts-layered.md`. Same RD account, same cheap model with Texture variant.

**Important:** these prompts deliberately avoid the word "card" (and "rank", "suit", "pips", "playing card") because mentioning them in *any* context — even negatively — primes the model to generate Ace/King artifacts. Each prompt is framed as a generic rectangular pattern or surface texture. Code maps them to card backs / fronts / effects downstream.

## Generation settings

| Category | Size | Variant | `remove_bg` | Notes |
|---|---|---|---|---|
| Decorative panels (`cb_*`) | **256×384** | Texture | `false` | Full opaque rectangular surface |
| Surface textures (`cf_*`) | **256×384** | Texture | `false` | Subtle uniform texture, no focal point |
| Visual effects (`fx_*`) | **256×256** | Texture | **`true`** | Icon-style overlays, transparent bg |

**Cost at ~$0.02/gen:** 14 gens ≈ $0.28.

---

# Decorative panels (→ card backs)

Whole-surface ornamental designs. The pattern IS the focal point.

## 1. cb_geometric (common) — Folk geometric panel

```
A pixel art decorative panel texture, ornamental folk geometric pattern of interlocking diamonds and small dots arranged in a tessellating field, fully covering the rectangular surface from edge to edge with even rhythm. Russian lubok woodblock aesthetic, limited earthen sepia palette: burnt sienna, raw umber, ochre, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Hand-inked outlines, no anti-aliasing, woodcut simplification, flat coloring. The pattern fills the entire rectangular surface uniformly with a thin 1-pixel charcoal border around the outer edge. NO figures, NO characters, NO numerals, NO letters, NO text, NO symbols of any kind, NO portraits, NO faces — just a repeating geometric pattern.
```

## 2. cb_crosshatch (common) — Linen weave panel

```
A pixel art decorative panel texture, fine crosshatch weave pattern resembling aged linen fabric, regular diagonal lines crossing in two directions creating a textile mesh, fully covering the rectangular surface uniformly. Russian lubok woodblock aesthetic, limited earthen sepia palette: burnt sienna, raw umber, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Hand-inked, no anti-aliasing, flat coloring, restrained and subtle. The crosshatch fills the entire rectangular surface with a thin 1-pixel charcoal border around the outer edge. NO figures, NO characters, NO numerals, NO letters, NO text, NO symbols, NO portraits, NO faces — just a repeating textile pattern.
```

## 3. cb_archive (common) — Aged archive panel

```
A pixel art decorative panel texture, layered aged parchment with subtle swirling ink doodles and abstract folk symbols ghosting through the paper, scattered ink-dot constellations, weathered uneven character, fully covering the rectangular surface. Russian lubok woodblock aesthetic, earthen sepia palette: burnt sienna, raw umber, ochre yellow, ivory cream, deep charcoal outlines — no pure black, no pure white, muted and aged. Hand-inked, no anti-aliasing, flat coloring, slight charming asymmetry. The texture fills the entire rectangular surface with a thin 1-pixel charcoal border around the outer edge. NO figures, NO characters, NO numerals, NO letters, NO text, NO recognizable symbols, NO portraits, NO faces — just abstract aged paper with archival ink ghosting.
```

## 4. cb_damask (rare) — Folk damask panel

```
A pixel art decorative panel texture, repeating folk damask floral pattern with stylized roses and curling vines arranged in a tessellating ornamental field with vertical symmetry, fully covering the rectangular surface. Russian lubok woodblock aesthetic with faded madder red accents, earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Hand-inked outlines, no anti-aliasing, woodcut simplification, flat coloring, slight charming asymmetry in repeated motifs. The pattern fills the entire rectangular surface with a thin 1-pixel charcoal border around the outer edge. NO figures, NO characters, NO numerals, NO letters, NO text, NO symbols beyond floral motifs, NO portraits, NO faces — just a repeating ornamental floral pattern.
```

## 5. cb_tsar (epic) — Heraldic emblem panel

```
A pixel art decorative panel texture with a central ornamental folk emblem — a stylized double-headed eagle medallion or imperial sunburst — surrounded by a lubok ornamental border with curling vines and floral flourishes in each corner, balanced symmetric composition fully covering the rectangular surface. Russian lubok woodblock aesthetic with imperial Russian heraldic flair, earthen sepia palette enriched with deep madder red and burnished gold: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Hand-inked outlines, no anti-aliasing, woodcut simplification, flat coloring. The composition fills the entire rectangular surface with a thin 1-pixel charcoal border around the outer edge. NO numerals, NO letters, NO text, NO portraits, NO human faces, NO playing pieces — just an ornamental heraldic emblem and decorative border.
```

---

# Surface textures (→ card fronts)

Clean readable surface textures. Subtle, no central focal point, no high-contrast pattern in the central two-thirds — the rendered glyphs (drawn in code, not by RD) need clean ground to sit on.

## 1. cf_ivory (common) — Clean ivory surface

```
A pixel art surface texture, clean ivory parchment with very subtle aged grain, faintly mottled but predominantly readable and uniform across the entire rectangular surface, no central design or focal point, no pattern. Russian lubok woodblock aesthetic, very light earthen palette: ivory cream, paper, faint raw umber edge shadows, charcoal outlines — no pure black, no pure white, restrained. Hand-inked thin border outline, no anti-aliasing, flat coloring. The texture covers the entire rectangular surface uniformly with a thin 1-pixel charcoal border around the outer edge. NO numerals, NO letters, NO text, NO figures, NO portraits, NO faces, NO symbols, NO central design, NO patterns — just a clean readable parchment surface.
```

## 2. cf_linen (common) — Subtle linen surface

```
A pixel art surface texture, subtle linen weave providing very fine fabric-like grain, restrained and uniform across the entire rectangular surface, predominantly light cream with delicate raw-umber threading, no central focal point, no recognizable motif. Russian lubok woodblock aesthetic, very light earthen palette: ivory cream, raw umber, charcoal outlines — no pure black, no pure white, restrained and quiet. Hand-inked thin border outline, no anti-aliasing, flat coloring. The texture covers the entire rectangular surface uniformly with a thin 1-pixel charcoal border around the outer edge. NO numerals, NO letters, NO text, NO figures, NO portraits, NO faces, NO symbols, NO central design — just a quiet readable woven surface.
```

## 3. cf_folk_paper (common) — Aged folk paper surface

```
A pixel art surface texture, aged folk paper with pronounced grain and small fiber inclusions, slightly more weathered than ivory parchment but still readable and uniform across the entire rectangular surface, no central focal point, no pattern. Russian lubok woodblock aesthetic, light earthen palette: ivory cream, raw umber, ochre, charcoal outlines — no pure black, no pure white, muted and aged. Hand-inked thin border outline, no anti-aliasing, flat coloring. The texture covers the entire rectangular surface uniformly with a thin 1-pixel charcoal border around the outer edge. NO numerals, NO letters, NO text, NO figures, NO portraits, NO faces, NO symbols, NO central design, NO patterns — just an aged readable paper surface.
```

## 4. cf_kraft (rare) — Rough kraft paper surface

```
A pixel art surface texture, rougher kraft paper with visible fiber strands and uneven aging spots, slightly darker than ivory parchment but still readable, with faint warm madder edge tinting, no central focal point, no pattern. Russian lubok woodblock aesthetic, mid earthen palette: kraft tan, raw umber, faded madder edge wash, ochre, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Hand-inked thin border outline, no anti-aliasing, flat coloring. The texture covers the entire rectangular surface uniformly with a thin 1-pixel charcoal border around the outer edge. NO numerals, NO letters, NO text, NO figures, NO portraits, NO faces, NO symbols, NO central design, NO patterns — just a rougher readable paper surface.
```

## 5. cf_silk (epic) — Smooth silk-finish surface

```
A pixel art surface texture, smooth silk-finish parchment with a delicate sheen suggested by very faint horizontal grain bands, premium feel, ivory cream background with subtle gold-fleck accents scattered very sparsely across the rectangular surface, no central focal point, no pattern. Russian lubok woodblock aesthetic, light earthen palette enriched with sparse gold flecks: ivory cream, paper, ochre gold flecks, raw umber edge shadows, charcoal outlines — no pure black, no pure white, refined. Hand-inked thin border outline, no anti-aliasing, flat coloring. The texture covers the entire rectangular surface uniformly with a thin 1-pixel charcoal border around the outer edge. NO numerals, NO letters, NO text, NO figures, NO portraits, NO faces, NO symbols, NO central design, NO patterns — just a refined readable surface with sparse gold flecks.
```

---

# Visual effects

Icon-style overlay sprites with transparent backgrounds. Generic decorative motifs — code applies them to game contexts.

## 1. fx_trump_sparkle — Gold star burst

```
A pixel art sparkle icon, a single bright gold star-burst with eight radiating rays of varying length, central radiant glow, in burnished ochre and warm yellow with ivory highlights at the very center. Russian lubok woodblock aesthetic, limited gold palette: ochre yellow, ivory cream highlights, warm madder accents, charcoal outlines — no pure black, no pure white. Hand-inked sharp outlines, no anti-aliasing, flat coloring, sharp star points. Centered composition with comfortable margin around the sparkle, taking up the central 60 percent of the canvas. Isolated icon on a fully transparent background. NO frame, NO scenery, NO surface beneath the icon, NO figures, NO numerals, NO letters, NO text — just the sparkle icon.
```

## 2. fx_bubbles — Drifting orbs

```
A pixel art bubble icon, a cluster of three or four soft glowing orbs of varying sizes loosely arranged drifting upward, each orb in warm ochre and ivory tones with a subtle ivory highlight on the upper-left of each, decorative floating effect. Russian lubok woodblock aesthetic, limited earthen palette: ochre yellow, ivory cream highlights, faded madder edge tint, charcoal thin outlines — no pure black, no pure white. Hand-inked thin outlines, no anti-aliasing, flat coloring with one highlight per orb. Centered composition with the orb cluster occupying the central 60 percent of the canvas. Isolated icon on a fully transparent background. NO frame, NO scenery, NO surface beneath, NO figures, NO numerals, NO letters, NO text — just the orb cluster.
```

## 3. fx_slam_burst — Radial impact lines

```
A pixel art impact icon, a radial burst of short woodblock lines emanating from a central point, exclamation-energy radiating outward with lines of varying length and thickness, in burnished madder red and ochre with a tiny central circle of ivory cream. Russian lubok woodblock aesthetic, earthen palette with crimson accents: madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white. Hand-inked sharp outlines, no anti-aliasing, flat coloring, dramatic radial composition. Centered composition with the burst occupying the central 70 percent of the canvas. Isolated icon on a fully transparent background. NO frame, NO scenery, NO surface beneath, NO figures, NO numerals, NO letters, NO text — just the radial burst.
```

## 4. fx_flip_glint — Diagonal light streak

```
A pixel art light glint icon, a single diagonal streak of bright ivory and ochre light running across the canvas at a 45-degree angle, narrow and slightly tapered at both ends with a brighter highlight at the center of the streak. Russian lubok woodblock aesthetic, limited bright palette: ivory cream highlights, ochre yellow, soft madder edge fade, charcoal outlines — no pure black, no pure white. Hand-inked clean lines, no anti-aliasing, flat coloring, simple geometric streak. Centered diagonal composition spanning most of the canvas diagonal. Isolated icon on a fully transparent background. NO frame, NO scenery, NO surface beneath, NO figures, NO numerals, NO letters, NO text — just the diagonal streak.
```

---

# Notes

- All references to "card", "rank", "suit", "pips", "playing card" are deliberately absent — these primed RD to generate Ace/King artifacts even when listed negatively. Each prompt is framed as a generic rectangular panel, surface texture, or icon.
- The "thin 1-pixel charcoal border around the outer edge" gives panels a clean defined edge for the renderer to reason about.
- If RD's Texture variant rejects 256×384, fall back to whatever ratio it accepts. The compose pipeline will resize to spec downstream.
- For effects, if `remove_bg: true` leaves a grey halo, a `sharp` alpha-threshold pass in the compose pipeline can clean it.
