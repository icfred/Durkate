# Avatar prompt library — layered system

Prompts for generating cosmetic source assets in a **layered compositing pipeline**:

```
Final sprite = background tile (per rarity)
             + character portrait (tier-neutral, RD)
             + frame overlay (per rarity, procedural)
             + halo overlay (per rarity, procedural)
```

**Generation responsibility:**
- **Characters** → RD Portrait. **5 gens**, one per character. **No rarity language in prompt.** Same character is reused across all three rarity tiers.
- **Background tiles** → RD Tileset (or procedural via `sharp` — likely cheaper). 3 gens, one per rarity tier.
- **Frame overlays** → procedural canvas, no AI.
- **Halo overlays** → procedural canvas, no AI.

**Generation settings (RD):**
- Portrait model, **256×256 native** — matches the layered compose pipeline (`FINAL_SIZE = 256` in `tools/sprites/compose.ts`). The compose script does NOT upscale; RD output IS the final pixel grid.
- **`remove_bg: true`** — enable. RD returns the character with a transparent background.
- Style reference: lock to one of your already-good RD outputs (e.g. the babushka you liked). Single biggest consistency lever.
- Same seed across batch if RD allows — gives consistent face proportions.

**Roster (5 characters):**
1. Babushka (grandmother) — margin-on-all-sides format
2. Peasant farmer — margin-on-all-sides format
3. Folk maiden — **hybrid format** (new — replaces Cossack): margin on top + left + right, chest meets bottom edge with no margin below
4. Orthodox priest — rendered-SMALL-chest-at-bottom format
5. Skomorokh (folk minstrel) — **hybrid format** (new — replaces Bear): same as Maiden

Three formats coexist:
- **Margin-on-all-sides** (Babushka, Peasant) — produces inconsistent output: sometimes margin all around, sometimes chest-at-bottom (which is what we actually want).
- **Rendered-SMALL-chest-at-bottom** (Priest) — explicit chest-at-bottom but uses "rendered SMALL" wording, which can shrink the figure.
- **Hybrid format** (Maiden, Skomorokh — testing) — explicit margin on top + left + right, chest hits the bottom edge with no margin below, shoulders explicitly NOT clipped at sides. Honest description of what we actually want visually. If it works on the new characters, we'll roll it out to the others.

---

## Note on negative prompts

RD Portrait has a **single prompt field — no separate negative-prompt slot**. All rejection language ("no halo, no embroidery, no frame…") is therefore baked directly into the positive prompts below. Each character prompt already includes the full "no X" list — paste as-is.

If RD still adds unwanted ornament despite this, the escalation order is:
1. Lock the style-reference to a clean existing avatar (biggest lever).
2. Prefix the prompt with: `plain unadorned character only, simple isolated portrait, completely empty background, no extra elements,`
3. Repeat the most-violated rejection word three times in the prompt (e.g. `no halo, no halo, no halo`) — diffusion models weight repetition.

## Note on backgrounds

Characters are returned with a **transparent background** when `remove_bg: true` is set in the API call (which is the recommended setting). The prompt still requests a "flat solid neutral grey background" — this is purely a hint to keep the model from drawing busy scenery; `remove_bg` strips whatever it generates.

If for any reason you can't use `remove_bg`, the compose pipeline's flood-fill bg-removal step will key out a flat solid color from the corners — same end result, slightly less reliable.

## Note on framing failures

RD's Portrait model has a strong bias toward face-only close-ups and varies pose/centering across gens. The shared block uses four counter-measures:

1. **Studio headshot analogy** — "CENTERED HEAD-AND-SHOULDERS BUST PORTRAIT, studio headshot framing" leads the prompt with a well-known consistent-framing concept. (Earlier draft used "passport photo / identification document" — those terms triggered content filters and caused generation failures, so they've been swapped for neutral equivalents.)
2. **Pixel-percentage spatial layout** — "head top at 20%, eyes at 35%, chin at 50%, shoulders at 65%" gives coordinates instead of vague descriptions.
3. **Mandatory body-part inclusion list** — "MUST include: top of head, both ears, full face, neck, both shoulders, upper chest" forces the model to render the entire bust.
4. **Frontal-only pose** — drops the contradictory "three-quarter" language. Frontal pose is the most consistent across gens.

**Other terms to avoid in prompts** (often hit content filters): `passport`, `identification`, `ID card`, `mugshot`, `Soviet` (sometimes blocked as politically sensitive), `military`. The current prompt also dropped "Soviet folk poster" → "folk poster" for safety.

The compose pipeline ALSO normalizes inconsistency: it trims transparent edges, scales each character to a consistent target size, and re-centers horizontally on the shoulder midpoint. So minor variance in RD output gets corrected automatically. The prompt buys consistency in *what's drawn*; the script buys consistency in *where it lands*.

If you still get face crops, escalate by prefixing the prompt with: `wide shot, distant framing, the entire upper body fits inside the canvas with empty space all around it, full bust portrait with shoulders fully visible,`

---

# Character prompts (RD Portrait, tier-neutral)

Five subjects. Each prompt produces a clean, plain-clothed character with no rarity signaling. Rarity is added later by the procedural overlay layer.

## 1. Babushka (grandmother)

```
An elderly Russian grandmother, weathered kindly face with deep wrinkles around dark almond eyes, faint warm smile, plain floral headscarf knotted under the chin, plain woolen shawl over rounded shoulders, no embroidery. CENTERED HEAD-AND-SHOULDERS BUST PORTRAIT, studio headshot framing: the character is shown from directly in front in a fully frontal pose, head perfectly upright and centered, eyes looking straight ahead at the viewer, no tilt, no profile, no side view, no looking away, no head turning. Visible body parts that MUST ALL be included in every generation WITHOUT BEING CLIPPED AT ANY CANVAS EDGE: the entire top of the head with full hair or hat, both ears, the complete face from forehead to chin, the full neck, both shoulders, and the upper chest. The figure is centered in the canvas with COMFORTABLE EMPTY MARGIN ON ALL FOUR SIDES — approximately 12 to 15 percent empty margin at the top above the head, 12 to 15 percent empty margin at the bottom below the chest, and 15 to 18 percent empty margin on each side beyond the outermost shoulder pixels. The figure occupies roughly the central 65 to 70 percent of the canvas in both dimensions. EXACT SPATIAL LAYOUT: the very top of the head sits at approximately 12 percent from the top of the canvas, the eyes sit at approximately 32 percent from the top, the chin sits at approximately 55 percent from the top, the shoulders sit at approximately 70 percent from the top, and the bottom of the visible chest sits at approximately 85 percent from the top with empty margin below. The shoulders DO NOT touch the left or right edges, the head DOES NOT touch the top edge, the chest DOES NOT touch the bottom edge — every part of the figure is fully inside the canvas with breathing room around it. NOT a close-up, NOT a face-only crop, NOT zoomed in on the face, NOT cropped at the top of the head, NOT cropped at the sides, NOT cropped at the shoulders, NOT cropped at the bottom, NOT touching any edge of the canvas, NOT filling the canvas, NOT extending off any edge. The figure must be FULLY VISIBLE with empty space surrounding it on every side. Identical centered headshot framing across every generation in this batch for visual consistency — every character uses the same crop, same scale, same composition, same margin on all four sides. Plain undyed earthen garments, simple homespun cloth, no embellishment, no embroidery, no ornament, no halo, no nimbus, no frame, no border, no decoration, no crown, no jewelry, no sunburst, no gold leaf, no cartouche, no scenery, no environment, no parchment, no profile view, no side view, no head tilt, no looking away, no asymmetric pose, no three-quarter angle, no edge-clipping, figure must NOT touch any canvas edge. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Isolated sprite on a completely flat solid neutral background, single uniform mid-grey color field, no texture, no parchment, no pattern, no scenery, no environment, no gradient, no shading — just a clean uniform solid color around the figure for easy background removal in compositing. Soft directionless lighting, no cast shadows. Game character sprite, isolated character only on flat background, centered headshot composition, character only.
```

## 2. Peasant farmer

```
A weathered Russian peasant farmer, ruddy bearded face, plain fur-trimmed shapka hat pulled low, simple sheepskin coat with rough wool collar, ice clinging to his beard, kindly tired eyes, no embroidery. CENTERED HEAD-AND-SHOULDERS BUST PORTRAIT, studio headshot framing: the character is shown from directly in front in a fully frontal pose, head perfectly upright and centered, eyes looking straight ahead at the viewer, no tilt, no profile, no side view, no looking away, no head turning. Visible body parts that MUST ALL be included in every generation WITHOUT BEING CLIPPED AT ANY CANVAS EDGE: the entire top of the head with full hair or hat, both ears, the complete face from forehead to chin, the full neck, both shoulders, and the upper chest. The figure is centered in the canvas with COMFORTABLE EMPTY MARGIN ON ALL FOUR SIDES — approximately 12 to 15 percent empty margin at the top above the head, 12 to 15 percent empty margin at the bottom below the chest, and 15 to 18 percent empty margin on each side beyond the outermost shoulder pixels. The figure occupies roughly the central 65 to 70 percent of the canvas in both dimensions. EXACT SPATIAL LAYOUT: the very top of the head sits at approximately 12 percent from the top of the canvas, the eyes sit at approximately 32 percent from the top, the chin sits at approximately 55 percent from the top, the shoulders sit at approximately 70 percent from the top, and the bottom of the visible chest sits at approximately 85 percent from the top with empty margin below. The shoulders DO NOT touch the left or right edges, the head DOES NOT touch the top edge, the chest DOES NOT touch the bottom edge — every part of the figure is fully inside the canvas with breathing room around it. NOT a close-up, NOT a face-only crop, NOT zoomed in on the face, NOT cropped at the top of the head, NOT cropped at the sides, NOT cropped at the shoulders, NOT cropped at the bottom, NOT touching any edge of the canvas, NOT filling the canvas, NOT extending off any edge. The figure must be FULLY VISIBLE with empty space surrounding it on every side. Identical centered headshot framing across every generation in this batch for visual consistency — every character uses the same crop, same scale, same composition, same margin on all four sides. Plain undyed earthen garments, simple homespun cloth, no embellishment, no embroidery, no ornament, no halo, no nimbus, no frame, no border, no decoration, no crown, no jewelry, no sunburst, no gold leaf, no cartouche, no scenery, no environment, no parchment, no profile view, no side view, no head tilt, no looking away, no asymmetric pose, no three-quarter angle, no edge-clipping, figure must NOT touch any canvas edge. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Isolated sprite on a completely flat solid neutral background, single uniform mid-grey color field, no texture, no parchment, no pattern, no scenery, no environment, no gradient, no shading — just a clean uniform solid color around the figure for easy background removal in compositing. Soft directionless lighting, no cast shadows. Game character sprite, isolated character only on flat background, centered headshot composition, character only.
```

## 3. Folk maiden

```
A young Russian folk maiden, fresh-faced with rosy cheeks, plain kokoshnik headdress crowning her head, long honey-blonde braid falling over one shoulder, plain linen blouse with a small wooden cross at the throat, soft hopeful eyes, no embroidery. CENTERED HEAD-AND-SHOULDERS BUST PORTRAIT, studio headshot framing: the character is shown from directly in front in a fully frontal pose, head perfectly upright and centered, eyes looking straight ahead at the viewer, no tilt, no profile, no side view, no looking away, no head turning. Visible body parts that MUST ALL be included in every generation: the entire top of the head with full hair or hat (NOT clipped at the top), both ears, the complete face from forehead to chin, the full neck, both shoulders FULLY VISIBLE (NOT clipped at the left or right edges), and the upper chest meeting the bottom edge of the canvas. The figure has EMPTY MARGIN ON THREE SIDES ONLY — approximately 12 to 15 percent empty margin at the top above the head, 15 to 18 percent empty margin on the LEFT side beyond the shoulder, and 15 to 18 percent empty margin on the RIGHT side beyond the shoulder. There is NO MARGIN at the bottom: the upper chest meets and is cropped by the bottom edge of the canvas. EXACT SPATIAL LAYOUT: the very top of the head sits at approximately 12 percent from the top of the canvas, the eyes sit at approximately 32 percent from the top, the chin sits at approximately 55 percent from the top, the shoulders sit at approximately 72 percent from the top, and the upper chest meets the bottom edge of the canvas at 100 percent from the top. The shoulders DO NOT touch the left or right edges. The head DOES NOT touch the top edge. The chest DOES touch and is cropped by the bottom edge — there is NO empty space below the chest. NOT a close-up, NOT a face-only crop, NOT zoomed in on the face, NOT cropped at the top of the head, NOT cropped at the sides, NOT cropped at the shoulders, NOT the figure floating with margin below it. The figure must be FULLY VISIBLE on top and sides with empty margin, AND the chest must reach the bottom edge of the canvas with no empty space below. Identical centered headshot framing across every generation in this batch for visual consistency — every character uses the same crop, same scale, same composition. Plain undyed earthen garments, simple homespun cloth, no embellishment, no embroidery, no ornament, no halo, no nimbus, no frame, no border, no decoration, no crown, no jewelry, no sunburst, no gold leaf, no cartouche, no scenery, no environment, no parchment, no profile view, no side view, no head tilt, no looking away, no asymmetric pose, no three-quarter angle, no edge-clipping at top or sides, no empty space below the chest. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Isolated sprite on a completely flat solid neutral background, single uniform mid-grey color field, no texture, no parchment, no pattern, no scenery, no environment, no gradient, no shading — just a clean uniform solid color around the figure for easy background removal in compositing. Soft directionless lighting, no cast shadows. Game character sprite, isolated character only on flat background, centered headshot composition, character only.
```

## 4. Orthodox priest

```
An Orthodox priest in a plain dark klobuk, long flowing grey beard, plain dark cassock, soft contemplative eyes, weathered hands, no embroidery. CENTERED HEAD-AND-SHOULDERS BUST PORTRAIT, studio headshot framing: the character is shown from directly in front in a fully frontal pose, head perfectly upright and centered, eyes looking straight ahead at the viewer, no tilt, no profile, no side view, no looking away, no head turning. Visible body parts that MUST ALL be included in every generation: the entire top of the head with full hair or hat, both ears, the complete face from forehead to chin, the full neck, both shoulders, and the upper chest. The figure is rendered SMALL within a generous canvas with ample empty space surrounding it on all four sides. EXACT SPATIAL LAYOUT: the very top of the head sits at approximately 20 percent from the top of the canvas, the eyes sit at approximately 35 percent from the top, the chin sits at approximately 50 percent from the top, the shoulders sit at approximately 65 percent from the top, and the upper chest meets the bottom edge of the canvas. The figure is centered horizontally with equal empty margin on the left and right sides. NOT a close-up, NOT a face-only crop, NOT zoomed in on the face, NOT cropped at the top of the head, NOT cropped at the sides, NOT cropped at the shoulders. Identical centered headshot framing across every generation in this batch for visual consistency — every character must use the same crop, same scale, same composition. Plain undyed earthen garments, simple homespun cloth, no embellishment, no embroidery, no ornament, no halo, no nimbus, no frame, no border, no decoration, no crown, no jewelry, no sunburst, no gold leaf, no cartouche, no scenery, no environment, no parchment, no profile view, no side view, no head tilt, no looking away, no asymmetric pose, no three-quarter angle. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Isolated sprite on a completely flat solid neutral background, single uniform mid-grey color field, no texture, no parchment, no pattern, no scenery, no environment, no gradient, no shading — just a clean uniform solid color around the figure for easy background removal in compositing. Soft directionless lighting, no cast shadows. Game character sprite, isolated character only on flat background, centered headshot composition, character only.
```

## 5. Skomorokh (folk minstrel)

```
A wandering Russian skomorokh folk minstrel, lopsided knowing grin, plain striped felt cap with a single feather, simple patchwork tunic with a knotted neckerchief, mischievous bright eyes, weathered cheeks, no embroidery. CENTERED HEAD-AND-SHOULDERS BUST PORTRAIT, studio headshot framing: the character is shown from directly in front in a fully frontal pose, head perfectly upright and centered, eyes looking straight ahead at the viewer, no tilt, no profile, no side view, no looking away, no head turning. Visible body parts that MUST ALL be included in every generation: the entire top of the head with full hair or hat (NOT clipped at the top), both ears, the complete face from forehead to chin, the full neck, both shoulders FULLY VISIBLE (NOT clipped at the left or right edges), and the upper chest meeting the bottom edge of the canvas. The figure has EMPTY MARGIN ON THREE SIDES ONLY — approximately 12 to 15 percent empty margin at the top above the head, 15 to 18 percent empty margin on the LEFT side beyond the shoulder, and 15 to 18 percent empty margin on the RIGHT side beyond the shoulder. There is NO MARGIN at the bottom: the upper chest meets and is cropped by the bottom edge of the canvas. EXACT SPATIAL LAYOUT: the very top of the head sits at approximately 12 percent from the top of the canvas, the eyes sit at approximately 32 percent from the top, the chin sits at approximately 55 percent from the top, the shoulders sit at approximately 72 percent from the top, and the upper chest meets the bottom edge of the canvas at 100 percent from the top. The shoulders DO NOT touch the left or right edges. The head DOES NOT touch the top edge. The chest DOES touch and is cropped by the bottom edge — there is NO empty space below the chest. NOT a close-up, NOT a face-only crop, NOT zoomed in on the face, NOT cropped at the top of the head, NOT cropped at the sides, NOT cropped at the shoulders, NOT the figure floating with margin below it. The figure must be FULLY VISIBLE on top and sides with empty margin, AND the chest must reach the bottom edge of the canvas with no empty space below. Identical centered headshot framing across every generation in this batch for visual consistency — every character uses the same crop, same scale, same composition. Plain undyed earthen garments, simple homespun cloth, no embellishment, no embroidery, no ornament, no halo, no nimbus, no frame, no border, no decoration, no crown, no jewelry, no sunburst, no gold leaf, no cartouche, no scenery, no environment, no parchment, no profile view, no side view, no head tilt, no looking away, no asymmetric pose, no three-quarter angle, no edge-clipping at top or sides, no empty space below the chest. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Isolated sprite on a completely flat solid neutral background, single uniform mid-grey color field, no texture, no parchment, no pattern, no scenery, no environment, no gradient, no shading — just a clean uniform solid color around the figure for easy background removal in compositing. Soft directionless lighting, no cast shadows. Game character sprite, isolated character only on flat background, centered headshot composition, character only.
```

---

# Background tile prompts (RD Tileset model — optional)

Three rarity-tier background fields, each a seamless tileable surface. Generate at 256×256 to match the avatar canvas, or skip entirely and let the procedural script handle them.

If RD Tileset is too expensive or unreliable for these, **skip and let the procedural script generate them with `sharp`**. Backgrounds are flat textured fields — code does this trivially.

## BG-Common — Plain parchment

```
Plain aged parchment paper texture, faintly mottled and weathered, warm sepia tone, completely empty surface, no pattern, no ornament, no decoration, no figures, no text, just weathered humble paper. Russian lubok woodblock print aesthetic, pixel art, seamless tileable surface, restrained earthen palette of burnt sienna and raw umber with ivory cream highlights, no pure white, no pure black, muted and aged. Flat directionless lighting, no shadows. Background field tile for layered game compositing.
```

## BG-Rare — Sepia with radiating lines

```
Aged parchment paper with subtle painted radiating lines emanating gently from the center, faint sepia ink wash, warm gradient from center outward, hint of woven linen texture, no figures, no characters, no border ornament, no corner decoration, just a textured paper field with quiet radial energy. Russian lubok woodblock print aesthetic, pixel art, seamless tileable surface, earthen palette of burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream highlights, no pure white, no pure black, muted and aged. Flat directionless lighting, no shadows. Background field tile for layered game compositing.
```

## BG-Epic — Gilded parchment

```
Aged parchment with painted golden flecks scattered across the surface, faint embroidered floral motifs in deep madder red and emerald green ghosting through the paper, subtle ink-wash radiating pattern from center, warm gilded sepia atmosphere, no figures, no characters, no defined border, no corner ornaments, no halo around any object, just an opulent textured paper field. Russian lubok woodblock print aesthetic, pixel art, seamless tileable surface, earthen sepia palette enriched with crimson, emerald, and burnished gold flecks, no pure white, no pure black, muted and aged. Flat directionless lighting, no shadows. Background field tile for layered game compositing.
```

---

# Procedural layers (no AI prompts needed)

These are generated by the Node compositing script using `sharp` + `canvas`. No RD spend.

## Halo overlay

| Tier | Spec |
|---|---|
| Common | None — no overlay drawn. |
| Rare | Sunburst nimbus behind head. ~24 thin radiating rays in burnished gold. Outer radius scales with canvas. Slight irregularity in ray length (lubok hand-cut feel). |
| Epic | Dense sunburst nimbus. ~36 rays, layered short + long, in saturated gold with a few thicker spokes in deep crimson. |

## Frame overlay

| Tier | Spec |
|---|---|
| Common | None — sprite floats on background. |
| Rare | Two upper-corner lubok ornaments. Floral medallion or curling vine motif in burnished gold + madder. |
| Epic | Full four-corner lubok cartouche frame with dashed border. Floral flourishes at each corner, in burnished gold + madder + emerald. |

## Composite stack (bottom to top)

```
1. Background tile (rarity-specific)         256×256 base
2. Character sprite (transparent, centered)  scaled to fit, shoulder-mid centered
3. Halo overlay (rarity-specific, behind face but above bg)
4. Frame overlay (rarity-specific, on top of everything)
```

Output: `av_<character>_<rarity>.png` at 256×256.

---

# Generation order

1. **Run all 5 character prompts** at 256×256 with `remove_bg: true`. Use whichever model tier you can afford — these are long prompts and may need a higher tier.
2. **Inspect** each output: clean transparent background, frontal pose, full head and shoulders visible, no edge clipping.
3. **Re-roll any miss** until all 5 land.
4. **Optional: 3 background tile gens** if you want to test RD's tileset model. Otherwise let the procedural backgrounds handle it.
5. **Procedural layers** — code generates halo + frame + (optional) backgrounds. No AI cost.
6. **Composite script** assembles 5 × 3 = 15 final avatars.

---

# Notes

- Style reference is the single biggest consistency lever. Pick ONE good RD output (the babushka you liked) and lock it across all 5 character gens.
- If RD keeps adding halos/frames despite the "no" list, prefix the positive prompt with: `plain unadorned character only, completely undecorated, no extra elements, simple isolated portrait`.
- The "no embroidery" appears in both the subject clause and shared block intentionally — diffusion models give more weight to repeated tokens.
- Drop generated PNGs into `design-system/sprites/raw-characters/` named `babushka.png`, `farmer.png`, `cossack.png`, `priest.png`, `bear.png`, then run `pnpm sprites:compose`.
