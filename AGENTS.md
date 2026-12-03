# Catfish Atlas (`catfish-atlas/`) — Project Governance & Architecture Guide

> Scope: `/Users/tristanzh/agent/igapo_Gemini/catfish-atlas`  
> Positioning: Lightweight, museum-grade naturalist web atlas for ornamental catfishes (*Siluriformes*), designed for beginner aquarists to grasp at a single glance: **① Catalog Code (L/LDA/C/CW), ② Authentic 2D Appearance, ③ Native Origin, ④ Core Care Parameters (Temperature & pH required; Substrate & Hardscape optional when verified)**.

---

## 1. Visual Design System & UX Philosophy

Inspired by [bird.mykkai.com](https://bird.mykkai.com/) (*19th-Century Naturalist Field-Plate* aesthetic), adapted specifically for ornamental catfishes:

- **Color Palette**:
  - Primary Canvas: Warm aged archival parchment (`#EEE5CE` / `#F5EFE0`)
  - Primary Ink: Deep sepia-charcoal (`#1F1A14`)
  - Accent: Warm ochre-terracotta (`#8C3B2A`) paired with subtle blackwater river-amber tones (`#5A3C22` / `#3B2818`)
  - Muted Hairlines & Rules: Warm taupe (`rgba(60, 44, 28, 0.16)`)
- **Typography**:
  - Display & Body: Classical Chinese Song/Serif (`Noto Serif SC` / `Songti SC` / `STSong` / `Georgia` serif)
  - Scientific Binomials: Italic serif (`Cormorant Garamond` / `Georgia` italic)
  - Catalog Numbers & Measurements (`L014`, `PLATE VI`, `26–30°C`, `pH 6.0–7.2`): Crisp monospace (`JetBrains Mono` / `SFMono-Regular` / `ui-monospace`)
- **Primary Desktop Canvas & Views**:
  - **Default Desktop View (`复古博物画布`)**: Organic naturalist specimen plate floating cleanly above a **2D stylized Amazon blackwater riverbed frieze** (tannin-stained sand/pebble bed, submerged driftwood roots & sunken branches, fallen forest leaves rendered in harmonious 2D watercolor-ink style).
  - **Card Grid View (`博物卡片`)**: Lightweight card grid (also the default compact/mobile 2-column layout) showing Code, clean left-facing 2D fish illustration, Chinese/scientific name, Origin, Temperature, and pH at a glance.
  - **Water Parameter Star Map (`✦ 水质生态星图`)**: Interactive 2D scatter atlas plotting species by **pH (X-axis)** × **Temperature (Y-axis)** so beginners immediately see compatible water zones.
  - **Detail Modal (`<dialog>`)**:
    - Left stage: Large 2D specimen with gentle living fin-sway animation toggle (`暂停动态`) + 360° Water Comfort Dial (Temperature & pH gauge).
    - Right info column: Catalog code, scientific name, required parameters (`温度`, `pH`, `成年体长`, `食性`), stylized **South American River Basin SVG Map** highlighting exact native rivers (Rio Xingu, Rio Iriri, Rio Tapajós, Rio Tocantins, etc.), **strictly conditional Substrate & Hardscape module** (only rendered when accurate verified data exists), beginner-actionable care notes, and non-profit source citations.

---

## 2. Authoritative Non-Profit Data Sources

Commercial retailer sites and Chinese mirror/sales sites are strictly **excluded**. Every species entry must cross-verify against non-profit / community-scholarly databases (prioritizing Germany, Japan, USA, and international non-profit hubs):

1. **PlanetCatfish** (`https://www.planetcatfish.com/arn/numbers.php?mode=l`) — Global community non-profit Cat-eLog (L/LDA/C/CW taxonomy, parameters, localities, galleries).
2. **L-Welse.com** (`https://www.l-welse.com/index.php?page=l1`) & **Südamerikafans.de / Wels-Datenbank** (`https://www.suedamerikafans.de/wels-datenbank/`) — German private non-commercial L-number databases (temperature, pH, GH, substrate *Bodengrund*, hardscape *Einrichtung*, breeding/care).
3. **All Catfish Species Inventory (ACSI)** (`https://silurus.acnatsci.org/`, USA NSF / Academy of Natural Sciences non-profit) & **Auburn University Loricariidae Database** (`https://webhome.auburn.edu/~armbrjw/`, USA academic non-profit).
4. **Supplemental Non-Profit Verification & Reference Sources**:
   - **ScotCat** (`https://www.scotcat.com/`, UK non-profit catfish education/conservation sanctuary)
   - **Seriously Fish** (`https://www.seriouslyfish.com/`, biotope & substrate cross-checks)
   - **Wikimedia Commons** & **iNaturalist** (open-license field specimen references)
   - **NPO法人 WEB魚図鑑** (`https://zukan.com/fish/`, Japan registered NPO, auxiliary reference only; commercial sites like `aqualassic.com` owned by Charm Co., Ltd. are excluded).

---

## 3. Image Sourcing & Style A 2D Conversion Standards

**Zero Direct Photo Reuse (Copyright Compliance)**: Never publish external photographs directly. All site fish assets are freshly converted into unified **Style A — Full-Color Naturalist Watercolor & Soft Ink** illustrations.

### Mandatory Specimen Rules
1. **Reference Selection**: Prioritize **healthy adult male** specimens in complete pure lateral side profile (proactively expanding across databases if the primary source lacks a clean lateral shot).
2. **Unified Orientation**: All final processed fish illustrations MUST have the **head facing LEFT**.
3. **Pure Isolated Subject**: Remove 100% of background tank glass, caves, substrate, plants, hands, reflections, and timestamps. Zero aquascaping inside individual fish images. Output transparent PNG/WebP (`assets/fish/<slug>.png`) so specimens composite cleanly over parchment and cards.
4. **Anatomical Realism (Zero Exaggeration)**: Never chibi-fy or exaggerate eye size, fin length, mouth, or barbels. Faithfully reflect body proportions, bony dermal plates, odontodes, dorsal/adipose/caudal fin rays, and true individual pattern geometry.
5. **Style A Final Micro-Tuning**:
   - **Full Natural Color Preservation**: Preserve authentic biological hues (e.g., golden-yellow spots, tangerine-orange fin margins, olive-umber plates) via CIELAB watercolor harmonization — never flatten colorful species to monochrome sepia.
   - **Soft, Delicate Linework**: Outer contour and fin-ray ink lines must be subtle, thin, and low-opacity (`~0.35–0.45`, warm umber-sepia) — never harsh thick black cartoon borders.
   - **Wet-Skin Specular Glare Suppression**: Attenuate bright low-saturation camera-flash reflections on wet scales/mucus while preserving true saturated color spots and crisp labyrinth markings.
   - **Restrained Healthy Fin Restoration**: When high confidence exists that a fin margin is torn/frayed due to wild capture or tank reflection (e.g., V-notches in dorsal/caudal fins), smoothly restore an intact healthy fin contour. When uncertain about a species' natural fin shape, preserve the reference faithfully without over-editing.

---

## 4. Data Schema (`data/catfish.json`) & Field Rules

- **Required Fields** (must always be present & displayed): `id`, `code`, `codeSystem`, `genus`, `scientificName`, `nameZh`, `nameEn`, `origin` (`country`, `basin`, `riverIds`, `biotope`), `water` (`tempMin`, `tempMax`, `phMin`, `phMax`), `sizeCm`, `diet`, `careNotes`, `image`, `sources`.
- **Strictly Optional Fields** (`environment.substrate`, `environment.hardscape`):
  - Only populate when authoritative non-profit sources provide accurate, consistent guidance.
  - If unavailable or uncertain, set to `null` or omit — the UI **must completely hide** missing optional fields rather than displaying placeholders or guessing.

---

## 5. Phased Genus Expansion Roadmap

- **Batch 1 (Current MVP)**: Genus ***Scobinancistrus*** (达摩异型属 / 锉钩鲶属) — `L014`, `L048`, `L082`, `L133`, `L253`, `L368`.
- **Future Batches (User-Requested Appends)**: Append new genera (e.g., *Hypancistrus* L046/L333/L066, *Panaque*, *Baryancistrus*, *Corydoras* C/CW numbers) by adding processed left-facing Style A transparent assets to `assets/fish/` and appending validated JSON entries to `data/catfish.json`. All views (vintage plate, cards, water star map, genus filter, index) update dynamically from `data/catfish.json`.

---

## 6. Project Structure

```text
catfish-atlas/
├── AGENTS.md                 # This project specification & maintenance handbook
├── index.html                # Main single-page Catfish Atlas application
├── css/
│   └── styles.css            # Parchment museum theme, responsive dual-layout, animations
├── js/
│   └── app.js                # Plate canvas, Amazon riverbed parallax, cards, star map, modal, filters
├── data/
│   └── catfish.json          # Structured species catalog (Batch 1: Genus Scobinancistrus)
├── assets/
│   ├── fish/                 # Transparent left-facing Style A 2D fish illustrations (.png)
│   └── scenery/              # 2D stylized Amazon blackwater riverbed & driftwood artwork (.svg)
└── tools/
    └── stylize_fish.py       # Reproducible Style A watercolor + glare-removal + transparent cutout pipeline
```
