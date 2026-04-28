# Avatar sprite prompts — Retro Diffusion (Portrait model)

Paste-ready prompts for the avatar cosmetic catalogue. Generate at **64×64 native**, Portrait model, with one existing avatar (e.g. `sprites/av_kosmonavt.png`) loaded into the style-reference slot for consistency.

Each prompt bakes in:
- **Format**: bust portrait headshot, three-quarter frontal pose, centered, no top-of-head crop.
- **Palette**: limited earthen sepia (burnt sienna, raw umber, madder red, ochre, ivory, charcoal — no pure black/white).
- **Style**: pixel art in the spirit of Russian lubok woodblock prints + Bilibin storybook + Soviet folk poster.
- **Rarity**: legible visual cue — common (plain), rare (halo + embroidery + accent color), epic (halo + ornate frame + gold + jewels).

**Empirically validated style choice (after first test batch):**
- **Commons + epics → keyword** style (keyword epic delivered massive halo, gold crown, four-corner vine frame, crimson + emerald accents — clear winner over verbose).
- **Rares → verbose** style with the **amplified** rare modifier below (verbose gave better character coherence, but the original rare modifier was too subtle — the v2 version below forces the halo size, color contrast, and corner ornaments).

Suggested batch with $0.225 budget (~13 gens at $0.017): **8 commons + 4 rares + 1 epic**.

---

## Negative prompt (reuse for every gen)

```
modern, photorealistic, 3d render, smooth gradient shading, anti-aliased edges, soft blur, glossy highlights, neon, anime, manga, chibi, cute, kawaii, disney, pixar, cartoon, deep saturated blacks, pure white, oversaturated colors, contemporary clothing, sci-fi, fantasy armor, signature, watermark, text, low effort, ugly, deformed face, asymmetric eyes, lazy eye, crossed eyes, extra limbs, blurry, jpeg artifacts, motion blur, depth of field, bokeh, lens flare, hdr
```

---

# Keyword-style prompts (validated working)

## Commons

### 1. Peasant farmer

```
Weathered Russian peasant farmer, ruddy bearded face, fur-trimmed shapka hat pulled low, sheepskin coat with rough wool collar, ice clinging to his beard, kindly tired eyes. Plain undyed wool tunic, no embellishment, simple homespun cloth, muted earthen palette, flat parchment background, no halo, no ornament, restrained and humble. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Aged parchment background, soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 2. Fisherman

```
Weathered northern fisherman, oilskin hood drawn over salt-crusted hair, wind-burned cheeks, squinting pale eyes from staring at horizons, knotted rope across the shoulder. Plain undyed wool tunic, no embellishment, simple homespun cloth, muted earthen palette, flat parchment background, no halo, no ornament, restrained and humble. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Aged parchment background, soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 3. Blacksmith

```
Soot-faced factory blacksmith, broad-shouldered, dark stubble, leather apron over a coarse linen shirt, sweat-shined brow, single iron hammer pendant at the throat. Plain undyed wool tunic, no embellishment, simple homespun cloth, muted earthen palette, flat parchment background, no halo, no ornament, restrained and humble. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Aged parchment background, soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 4. Village fool (durak)

```
Patchwork-clad village fool, lopsided grin showing one front tooth, mismatched cap with bells removed, mussed hair sticking out at odd angles, mischievous bright eyes, threadbare collar. Plain undyed wool tunic, no embellishment, simple homespun cloth, muted earthen palette, flat parchment background, no halo, no ornament, restrained and humble. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Aged parchment background, soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 5. Young sailor

```
Young Russian sailor, smooth-cheeked and sun-bronzed, blue-and-white striped telnyashka shirt under a coarse pea coat, white sailor cap pushed back, eager hopeful eyes. Plain undyed wool tunic, no embellishment, simple homespun cloth, muted earthen palette, flat parchment background, no halo, no ornament, restrained and humble. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Aged parchment background, soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 6. Schoolteacher

```
Stern matron schoolteacher, hair pulled into a tight grey bun, wire pince-nez glasses perched low on a sharp nose, high lace collar, thin lips set in firm composure. Plain undyed wool tunic, no embellishment, simple homespun cloth, muted earthen palette, flat parchment background, no halo, no ornament, restrained and humble. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Aged parchment background, soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 7. Mountain hunter

```
Mountain hunter wrapped in a rough bearskin coat, wind-tousled hair, pale grey eyes alert, weathered cheekbones, a single feather tucked into the fur collar, quiet stillness about the face. Plain undyed wool tunic, no embellishment, simple homespun cloth, muted earthen palette, flat parchment background, no halo, no ornament, restrained and humble. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Aged parchment background, soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 8. Servant girl

```
Young servant girl with a simple kerchief tied behind, single thick honey-blonde braid over the shoulder, freckled cheeks, downcast modest eyes, plain linen blouse with a small wooden cross at the throat. Plain undyed wool tunic, no embellishment, simple homespun cloth, muted earthen palette, flat parchment background, no halo, no ornament, restrained and humble. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Aged parchment background, soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

---

## Rares

### 9. Babushka (village elder)

```
Venerated village elder babushka, the matriarch of her village, weathered kindly face with deep wrinkles around dark almond eyes, floral headscarf knotted under the chin, woolen shawl over rounded shoulders, faint smile. Richly embroidered floral collar in saturated madder red and ochre gold thread, silver folk brooch at the throat, visible painted golden sunburst nimbus radiating behind the head with thin woodblock rays, lubok ornament motifs along the upper border, one bold contrasting accent color of madder red, slightly elevated regal posture. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 10. Cossack ataman

```
Imperial Cossack ataman, tall black papakha hat with a crimson top, drooping silver-grey moustache, fierce kindly eyes, dark brows, scarred cheek, leather strap across one shoulder. Richly embroidered floral collar in saturated madder red and ochre gold thread, silver folk brooch at the throat, visible painted golden sunburst nimbus radiating behind the head with thin woodblock rays, lubok ornament motifs along the upper border, one bold contrasting accent color of madder red, slightly elevated regal posture. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 11. Orthodox priest

```
Orthodox priest in dark klobuk, long flowing grey beard, gold-embroidered stole over dark cassock, soft contemplative eyes, weathered hands clasped at the chest holding a small icon. Richly embroidered floral collar in saturated madder red and ochre gold thread, silver folk brooch at the throat, visible painted golden sunburst nimbus radiating behind the head with thin woodblock rays, lubok ornament motifs along the upper border, one bold contrasting accent color of madder red, slightly elevated regal posture. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 12. Bear-tamer

```
Anthropomorphic bear in a folk waistcoat, dignified upright bearing, brown fur with sepia highlights, thoughtful dark eyes, embroidered red sash across the chest, lubok storybook style. Richly embroidered floral collar in saturated madder red and ochre gold thread, silver folk brooch at the throat, visible painted golden sunburst nimbus radiating behind the head with thin woodblock rays, lubok ornament motifs along the upper border, one bold contrasting accent color of madder red, slightly elevated regal posture. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

---

## Epics (pick one)

### 13a. Boyar prince

```
Boyar prince in fur-trimmed kaftan, regal young noble, dark trimmed beard, jeweled circlet across the brow, gold-embroidered high collar, calm imperious gaze. Ceremonial brocade vestments with gilded gold-leaf threading, large jeweled garnet brooch glowing at the throat, layered fur trim and silk underrobe, full painted golden sunburst halo with dense radiating rays behind the head, ornate four-corner lubok cartouche frame surrounding the figure with floral flourishes and curling vines, deep saturated accents of crimson and emerald breaking the sepia palette, regal heraldic posture, framed icon-like composition. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette enriched with crimson and emerald accents: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

### 13b. Baba Yaga

```
Baba Yaga, ancient witch of Russian folktales, hooked nose, sharp green eyes, wild silver hair under a knotted black headscarf, single iron tooth visible in a crooked grin, gnarled hands holding a wooden mortar. Ceremonial brocade vestments with gilded gold-leaf threading, large jeweled garnet brooch glowing at the throat, layered fur trim and silk underrobe, full painted golden sunburst halo with dense radiating rays behind the head, ornate four-corner lubok cartouche frame surrounding the figure with floral flourishes and curling vines, deep saturated accents of crimson and emerald breaking the sepia palette, mysterious otherworldly posture, framed icon-like composition. Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette enriched with crimson and emerald accents: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

---

# Verbose prose-style — A/B test against keyword versions

These three are the same subjects as items 9, 10, 13a above, rewritten as flowing prose. Generate one verbose vs one keyword for each subject, **same seed if RD allows**, and compare which the model interprets better.

### V1b. Babushka (rare) — verbose, amplified rarity (recommended)

```
A bust portrait, framed from the chest up and centered on aged parchment, of a venerated babushka — the matriarch of her village, the kind of grandmother whose hand has rocked three generations to sleep. Her face is weathered and warm, deeply lined around dark almond eyes that crinkle with quiet authority, and a faint knowing smile rests on her mouth. A floral headscarf in saturated madder red is knotted carefully under her chin and a heavy woolen shawl drapes across her rounded shoulders. The figure faces the viewer in a gentle three-quarter pose with a lifted chin, occupying the central two-thirds of the composition with the unhurried dignity of folk-tale royalty.

Because she is a rare-tier matriarch, her presence is elevated by unmistakable visible markers of station. A prominent painted golden sunburst halo radiates behind her head — larger than her head itself — with bold woodblock-printed rays in burnished gold, the kind of nimbus painted around saints in village icons. The collar of her shawl is richly embroidered in saturated madder red and ochre gold thread with traditional folk floral motifs in clear visible patterning, and a silver folk brooch in the shape of a folk star clasps the throat with a soft glint. Her madder-red headscarf is the dominant color of the composition, breaking firmly through the muted sepia palette as a single bold accent that immediately signals her rarity. At the upper-left and upper-right corners of the composition, small lubok ornament flourishes — curling vines or floral medallions — frame her figure, hinting at the border of an icon panel without enclosing her fully.

The image is rendered as deliberate pixel art in the spirit of Russian lubok woodblock prints — those bright, flat narrative broadsheets of village life — softened by the storybook sensibility of Ivan Bilibin's fairy-tale illustrations and the restrained iconography of mid-century Soviet folk posters. Every pixel feels placed by a woodcutter's hand: slightly asymmetric, hand-inked with thick charcoal-brown outlines, no anti-aliasing, no smooth gradient shading, just flat planes of color separated by clean lines. The composition is iconic and emblem-like.

The palette is earthen sepia anchored by a bold madder-red garment: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, and a charcoal outline that never quite reaches pure black. No pure white anywhere in the image. The whole scene feels weathered, warm, and aged — as if printed onto folk parchment a century ago. Lighting is soft and directionless, with no cast shadows. This is a game character sprite intended for use as an avatar in a Russian folk-themed card game.
```

### V1. Babushka (rare) — verbose, original (kept for reference)

```
A bust portrait, framed from the chest up and centered on aged parchment, of a venerated babushka — the matriarch of her village, the kind of grandmother whose hand has rocked three generations to sleep. Her face is weathered and warm, deeply lined around dark almond eyes that crinkle with quiet authority, and a faint knowing smile rests on her mouth. A floral headscarf is knotted carefully under her chin and a heavy woolen shawl drapes across her rounded shoulders. The figure faces the viewer in a gentle three-quarter pose, occupying the central two-thirds of the composition with the unhurried dignity of folk-tale royalty.

Because she is a rare-tier matriarch, her presence is elevated by visible markers of station: the collar of her shawl is richly embroidered in saturated madder red and ochre gold thread with traditional folk floral motifs, a small silver brooch in the shape of a folk star clasps the throat, and behind her head a painted golden sunburst nimbus radiates outward in thin woodblock-printed rays — a quiet halo befitting her standing. Along the upper edges of the composition, small lubok ornament flourishes hint at the border of an icon panel, framing her without crowding her.

The image is rendered as deliberate pixel art in the spirit of Russian lubok woodblock prints — those bright, flat narrative broadsheets of village life — softened by the storybook sensibility of Ivan Bilibin's fairy-tale illustrations and the restrained iconography of mid-century Soviet folk posters. Every pixel feels placed by a woodcutter's hand: slightly asymmetric, hand-inked with thick charcoal-brown outlines, no anti-aliasing, no smooth gradient shading, just flat planes of color separated by clean lines. The composition is iconic and emblem-like.

The palette is strictly earthen sepia: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, and a charcoal outline that never quite reaches pure black. No pure white anywhere in the image. The whole scene feels weathered, warm, and aged — as if printed onto folk parchment a century ago. Lighting is soft and directionless, with no cast shadows. This is a game character sprite intended for use as an avatar in a Russian folk-themed card game.
```

### V2. Cossack ataman (rare) — verbose

```
A bust portrait, framed from the chest up and centered on aged parchment, of an imperial Cossack ataman — the seasoned chieftain of a riverside host. His tall black papakha hat sits atop a brow of dark eyebrows, and a long silver-grey moustache droops past his jaw with the gravity of years on horseback. A scar traces one cheekbone, his fierce kindly eyes hold the still attention of a man who has watched a great deal of country pass by, and a leather strap crosses his shoulder beneath a high-collared coat. The figure faces the viewer in a slight three-quarter pose, occupying the central two-thirds of the composition with the relaxed authority of someone used to being obeyed.

Because he is a rare-tier ataman, his costume carries visible signs of standing: the collar of his coat is richly embroidered in saturated madder red and ochre gold thread, a silver folk brooch in the shape of a sword-and-star fastens his throat, and a painted golden sunburst nimbus radiates behind his head in thin woodblock rays — a halo befitting a man whose name is sung in village squares. Along the upper edges of the composition, small lubok ornament flourishes hint at the border of an icon panel.

The image is rendered as deliberate pixel art in the spirit of Russian lubok woodblock prints, softened by the storybook sensibility of Ivan Bilibin and the restrained iconography of Soviet folk posters. Every pixel is placed by a woodcutter's hand: slightly asymmetric, hand-inked with thick charcoal-brown outlines, no anti-aliasing, no gradient shading, just flat planes of color separated by clean lines. The composition is emblem-like, the silhouette unmistakable even at thumbnail size.

The palette is strictly earthen sepia: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, and a charcoal outline that never quite reaches pure black. No pure white anywhere in the image. The whole scene feels weathered and warm, as if printed onto folk parchment a century ago. Lighting is soft and directionless, with no cast shadows. This is a game character sprite intended for use as an avatar in a Russian folk-themed card game.
```

### V3. Boyar prince (epic) — verbose

```
A bust portrait, framed from the chest up and centered within an ornate decorative cartouche on aged parchment, of a young boyar prince — the kind of noble whose grandfather rode beside the Tsar and whose grandsons will do the same. His face is calm and imperious, framed by a neatly trimmed dark beard, his eyes carrying the cool surety of inherited power. A jeweled circlet rests across his brow. He wears a fur-trimmed kaftan with a high gold-embroidered collar layered over silk, and his three-quarter pose is composed and regal, occupying the central two-thirds of the composition with the still gravity of a saint in an iconostasis.

Because he is an epic-tier figure, the entire image is treated as a venerated icon. His vestments are ceremonial brocade with gilded gold-leaf threading visible across the shoulders. A large jeweled garnet brooch glows at his throat with a deep red light. Layered fur trim and silk underrobe show beneath the kaftan in saturated crimson and emerald accents that break the otherwise sepia palette. Behind his head a full painted golden sunburst halo radiates with dense, deliberate rays in the manner of Russian icon painting. Surrounding the figure on all four sides is an ornate lubok cartouche frame — curling vines, painted floral flourishes, and folk geometric motifs in burnished gold and madder, transforming the sprite into a framed icon panel rather than a portrait floating in space.

The image is rendered as deliberate pixel art in the spirit of Russian lubok woodblock prints, softened by the storybook sensibility of Ivan Bilibin and elevated by the gilded restraint of Orthodox icon painting. Every pixel is placed by a woodcutter's hand: slightly asymmetric, hand-inked with thick charcoal-brown outlines, no anti-aliasing, no gradient shading, just flat planes of color separated by clean lines and gold-leaf accents. The composition is heraldic, framed, icon-like.

The palette is earthen sepia enriched with epic-tier accents: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, deep crimson, emerald green, and burnished gold leaf, all bound by a charcoal outline that never quite reaches pure black. No pure white anywhere in the image. The whole scene feels venerated, regal, and aged — as if printed onto folk parchment a century ago and then gilded by a monk in a candlelit scriptorium. Lighting is soft and directionless, with no cast shadows. This is a game character sprite intended for use as an avatar in a Russian folk-themed card game.
```

---

# Component reference — mix-your-own

If you want to assemble more variations beyond the 14 above, drop in a subject + rarity modifier + the shared style block.

## Subject clauses

**Common-tier subjects** (peasant, fisherman, blacksmith, fool, sailor, schoolteacher, hunter, servant girl):
- See items 1–8 above for full clauses.

**Rare-tier subjects** (village elder, ataman, priest, bear-tamer, also: bear-rider, falconer, scholar in fur-lined cap, master shipwright, master beekeeper, gusli player):
- See items 9–12 above for the full embroidery + halo + accent block.

**Epic-tier subjects** (boyar prince, Baba Yaga, also: firebird-tamer Tsarevna, Koschei the Deathless, Tsar's huntsman with falcon, Sadko the merchant-bard, Vasilisa the Wise):
- See items 13a/13b for the gold + frame + halo block.

## Rarity modifiers (drop-in blocks)

**Common:**
```
Plain undyed wool tunic, no embellishment, simple homespun cloth, muted earthen palette, flat parchment background, no halo, no ornament, restrained and humble.
```

**Rare (v1 — original, too subtle, kept for reference):**
```
Richly embroidered floral collar in saturated madder red and ochre gold thread, silver folk brooch at the throat, visible painted golden sunburst nimbus radiating behind the head with thin woodblock rays, lubok ornament motifs along the upper border, one bold contrasting accent color of madder red, slightly elevated regal posture.
```

**Rare (v2 — amplified, use this):**
```
Prominent painted golden sunburst halo behind the head with bold radiating rays, the halo larger than the head itself, richly embroidered floral collar in saturated madder red and ochre gold thread with visible folk patterning, silver folk brooch glinting at the throat, two small lubok corner ornaments at the upper edges of the composition framing the figure, saturated madder red as the dominant garment color breaking the muted sepia palette, slightly elevated regal posture, lifted chin.
```

**Epic:**
```
Ceremonial brocade vestments with gilded gold-leaf threading, large jeweled garnet brooch glowing at the throat, layered fur trim and silk underrobe, full painted golden sunburst halo with dense radiating rays behind the head, ornate four-corner lubok cartouche frame surrounding the figure with floral flourishes and curling vines, deep saturated accents of crimson and emerald breaking the sepia palette, regal heraldic posture, framed icon-like composition.
```

## Shared style block (use after subject + rarity)

**For common/rare** (use this version):
```
Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Aged parchment background, soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```

**For epic** (palette opens up to crimson/emerald accents):
```
Bust portrait headshot, head and shoulders, frontal three-quarter pose, centered composition, character fills central 70% of frame, no cropping at top of head. Pixel art in the style of Russian lubok woodblock prints fused with Ivan Bilibin storybook illustration and Soviet folk poster restraint. Limited earthen sepia palette enriched with crimson and emerald accents: burnt sienna, raw umber, faded madder red, ochre yellow, ivory cream, charcoal outlines — no pure black, no pure white, muted and aged. Thick deliberate hand-inked outlines, no anti-aliasing, every pixel placed by hand, woodcut simplification, flat dignified iconography, slight charming asymmetry. Soft directionless lighting, no cast shadows. Game character sprite, emblem-like, heraldic clarity, folk-tale dignity.
```
