# Stylush Design System v2

**Product:** Generative graphic-effect studio for poster designers. Browser-only, non-destructive layers, deterministic seeds.
**Design stance:** A precision instrument with an editorial voice. The tool is calm and neutral so the artwork is the loudest thing on screen. The brand surfaces (landing, nav, reference pages) are expressive, tactile, and typographic.

**Dials per surface**

| Surface | ENERGY | RHYTHM | MOTION | Notes |
| :--- | :---: | :---: | :---: | :--- |
| Studio (inspector, rails, stage) | 2 | 2 | 2 | Quiet, dense, fast. No decoration. |
| Brand (landing, morphing nav, reference pages) | 4 | 3 | 4 | Editorial type, grain, masked reveals, bento. |

When a rule below conflicts with a quick instinct, the rule wins.

---

## 0. Anti-Slop Rules (read first)

These are the failure patterns this system exists to prevent. If a screen shows any of them, fix it before shipping.

1. **No default-looking type.** Never ship Inter, Roboto, Arial, or system-ui as the visible face. Use the roles in section 3.
2. **No one-size radius.** Cards, controls, and pills have different radii (section 5). A page where everything is 12px is slop.
3. **No gradient-on-white purple hero.** Accent color is used sparingly: focus, active state, one live indicator, one highlight per view.
4. **No card soup.** Do not wrap every block in a bordered card. Use cards for grouped, independent content only. Use whitespace, rules, and type scale for everything else.
5. **No centered-everything.** Align to a strong left edge. Center only single-purpose moments (empty state, modal title).
6. **No glow, no soft drop shadows on cards.** Hierarchy comes from surface contrast and 1px borders.
7. **No emoji as icons.** Use one icon family, 1.75px stroke, rounded caps, on a 24px grid.
8. **No lorem, no filler.** Every label, readout, and caption is real product copy.
9. **No uniform spacing.** Space follows a scale and groups related items tighter than unrelated ones (section 4).
10. **No motion for its own sake.** Every animation explains a change of state or location. Otherwise delete it.
11. **No hard-coded color.** Every color is a token. Every token has a value in all three themes.
12. **No em dashes** (`—`) anywhere: UI copy, titles, manifests, docs, code comments.

---

## 1. Themes

Three themes share identical token names. A component must never branch on theme; it only reads tokens.

| Theme | `data-theme` | Use |
| :--- | :--- | :--- |
| Light Workbench | `light` | Default studio. Neutral shell, white floating panels. |
| Darkroom | `dark` | Secondary studio toggle. Void black, inverted CTAs. |
| Tannery | `video` | Brand and reference pages only. Warm architectural palette with orange accent. |

### 1.1 Core tokens

| Token | Light | Dark | Tannery (`video`) | Role |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-page` | `#f9f9f9` | `#000000` | `#181310` | Shell ground |
| `--bg-panel` | `#ffffff` | `#0a0b0e` | `#f6f5f2` | Cards, rails, inspector |
| `--bg-surface` | `#f4f4f6` | `#121318` | `#ece9e2` | Recessed fields, hover wells |
| `--bg-elevated` | `#ffffff` | `#171820` | `#f6f5f2` | Popovers, dock |
| `--stage-bg` | `#f1f1f4` | `#050608` | `#100c09` | Artwork stage well |
| `--ink-primary` | `#111321` | `#ffffff` | `#171412` | Primary text, ink CTA fill |
| `--ink-secondary` | `#3f4459` | `#b8bac6` | `#534c44` | Secondary copy |
| `--ink-muted` | `#5c6178` | `#9497a6` | `#786f66` | Metadata, captions |
| `--border-hairline` | `#eeeef1` | `#1e1f26` | `#dfdbd2` | Structural dividers |
| `--border-strong` | `#dcdde4` | `#2f313d` | `#c9c4b8` | Control borders |
| `--accent` | `#6d52c7` | `#9984d8` | `#ff6a00` | Focus, active indicator, live pip |
| `--accent-contrast` | `#ffffff` | `#000000` | `#171412` | Text on accent |
| `--status-live` | `#15803d` | `#3fcb7f` | `#ff6a00` | Live indicator |

### 1.2 Semantic tokens (new, required)

The v1 system had no error, warning, or success colors, which forced ad hoc reds. Add these.

| Token | Light | Dark | Tannery |
| :--- | :--- | :--- | :--- |
| `--danger` | `#b42318` | `#f97066` | `#c2410c` |
| `--danger-bg` | `#fef3f2` | `#1a0d0c` | `#fbeee6` |
| `--warning` | `#9a6700` | `#f5b544` | `#9a6700` |
| `--success` | `#15803d` | `#3fcb7f` | `#3f7d3a` |
| `--focus-ring` | `var(--accent)` | `var(--accent)` | `var(--accent)` |
| `--overlay-scrim` | `rgba(17,19,33,.42)` | `rgba(0,0,0,.62)` | `rgba(16,12,9,.55)` |

### 1.3 Color rules

- Body text must reach **4.5:1**, large text and UI boundaries **3:1**. Verify with a contrast checker before shipping a new pairing; do not assume.
- Accent covers at most **5%** of any screen area.
- Primary CTA is monochrome ink (inverted in dark). Accent is never the CTA fill in studio surfaces. In Tannery, the accent may appear as a small arrow chip or underline on the CTA.
- Artwork is never tinted by UI color. The stage well stays neutral.

---

## 2. Surfaces & Elevation

| Level | Surface | Border | Shadow |
| :--- | :--- | :--- | :--- |
| 0 Shell | `--bg-page` | none | none |
| 1 Panel | `--bg-panel` | `1px --border-hairline` | none |
| 2 Recessed field | `--bg-surface` | `1px --border-strong` | none |
| 3 Popover / dock | `--bg-elevated` | `1px --border-strong` | `0 8px 24px -12px rgba(0,0,0,.25)` (popovers only) |

- Floating panels sit **8px** off the shell edge with a **16px** radius so the shell shows around them.
- Only level 3 may carry a shadow, and only on popovers, menus, and toasts.
- **Film grain** (brand surfaces only): fixed overlay, `opacity: .045`, `mix-blend-mode: overlay`, generated from a seeded canvas tile (128px). Never use grain in the studio inspector.

---

## 3. Typography

### 3.1 Roles

| Role | Token | Face | Weights | Used for |
| :--- | :--- | :--- | :--- | :--- |
| Display | `--font-display` | Manrope | 300, 500, 600, 700 | Colossal hero titles, nav links, study plates |
| UI / Body | `--font-sans` | Manrope | 400, 500, 600 | Controls, labels, minimal UI chrome |
| Technical | `--font-mono` | Geist Mono | 400, 500, 600 | `RES`, `SEED`, `MS`, indices `01` to `43`, hex |

**Implemented:** `Manrope-VariableFont_wght.ttf` and `GeistMono-VariableFont_wght.ttf` are self-hosted in `public/font/` (SIL OFL, zero runtime CDN). Self-hosted `Clash Grotesk`, `Switzer`, and `IBM Plex Mono` remain in `public/font/` for `src/core/typeSdf.ts` poster typography effects. Zero decorative italic-serif accents on headlines.

### 3.2 Scale

Fluid sizes with `clamp()`. Tracking tightens as size grows.

| Step | Size | Line height | Tracking | Face / weight |
| :--- | :--- | :--- | :--- | :--- |
| Hero | `clamp(56px, 9vw, 144px)` | 0.9 | `-0.045em` | Display 600 |
| H1 | `clamp(40px, 5.5vw, 80px)` | 0.95 | `-0.035em` | Display 600 |
| H2 | `clamp(28px, 3.2vw, 44px)` | 1.05 | `-0.03em` | Display 500 |
| H3 | `20px` | 1.2 | `-0.02em` | Display 500 |
| Body L | `17px` | 1.5 | `-0.015em` | Sans 400 |
| Body | `15px` | 1.5 | `-0.02em` | Sans 400 |
| Label | `13px` | 1.3 | `-0.01em` | Sans 500 |
| Caption | `12px` | 1.4 | `0` | Sans 400 |
| Micro / readout | `11px` | 1.2 | `+0.08em`, uppercase | Mono 500 |

### 3.3 Typographic rules

- Use `font-variant-numeric: tabular-nums` on every number that changes (sliders, seed, resolution, timing).
- Uppercase is for mono micro labels only. Never uppercase body or headings.
- Max line length **62ch** for paragraphs.
- Hero headline pattern: two short lines with extreme scale and weight contrast (`clamp(56px, 10.5vw, 148px)`, `-0.048em` tracking, `0.88` leading, weight 600 paired with 300). No decorative serif word.
- Minimum UI text size is **11px** (mono readouts only). Interactive labels are **13px** or larger.

### 3.4 Recommended free commercial fonts (Fontshare)

All Fontshare fonts below are free for personal and commercial use under the Indian Type Foundry Free Font License. Fontshare is for web and app use, so self-host the `woff2` files. Check the license page for each family before shipping, since terms can change.

**Display / headings**

| Font | Character | Pair with |
| :--- | :--- | :--- |
| **Clash Grotesk** (current) | Sharp, contemporary, great at large sizes | Switzer, Gambetta |
| **Cabinet Grotesk** | Friendly geometric with personality, strong for posters | Satoshi, Erode |
| **Clash Display** | More expressive and condensed than Clash Grotesk, loud headlines | General Sans |
| **Satoshi** | Clean modern workhorse, also usable as UI face | Sentient, Zodiak |
| **Supreme** | Neutral and elegant, good for calm tool UI | Gambetta |

**UI / body**

| Font | Why |
| :--- | :--- |
| **Switzer** (current) | Swiss-neutral, excellent small-size legibility, variable file |
| **General Sans** | Slightly warmer, very readable in dense panels |
| **Satoshi** | Consistent with Cabinet Grotesk or Clash Display |

**Editorial serif accent (replaces the Didot fallback)**

| Font | Character |
| :--- | :--- |
| **Gambetta** | Soft, high-contrast italic with ink-trap charm. Best default pick |
| **Sentient** | Refined, slightly sharper, great for pull quotes |
| **Erode** | Warm and bookish, works at smaller sizes |
| **Zodiak** | Bold, poster-like serif for large moments |
| **Boska** | High contrast, fashion-editorial feel |

**Mono:** Fontshare has no strong dedicated mono. Keep **IBM Plex Mono** or **JetBrains Mono** (both SIL OFL, free commercial, from Google Fonts or their own repos).

**Recommended pairings**

1. *Current evolved:* Clash Grotesk + Switzer + Gambetta Italic + IBM Plex Mono.
2. *Warmer, friendlier:* Cabinet Grotesk + Satoshi + Erode Italic + JetBrains Mono.
3. *Louder poster brand:* Clash Display + General Sans + Zodiak Italic + IBM Plex Mono.

### 3.5 Font loading

- Ship **variable `woff2`** where available. Subset to Latin, keep `font-display: swap`.
- Preload only the two most used files (Display and Sans).
- Declare size-adjusted fallbacks (`size-adjust`, `ascent-override`) so the swap does not shift layout.
- Never load more than 4 families on one page.

---

## 4. Spacing, Grid & Layout

**Base unit 4px.** Allowed values: `4, 8, 12, 16, 24, 32, 48, 64, 96, 128`. Anything else needs a reason.

| Context | Rule |
| :--- | :--- |
| Control internal padding | `8px 12px` (md), `6px 10px` (sm), min height `36px` |
| Touch target | **44px** minimum on touch devices, even if the visual is smaller |
| Related items | `8px` to `12px` apart |
| Distinct groups in a panel | `24px` apart, with a hairline if still unclear |
| Panel padding | `16px` (inspector), `24px` (brand cards) |
| Page margin | `clamp(20px, 4vw, 48px)` |
| Section gap (brand) | `96px` to `128px` |

**Studio shell:** 3 columns, `rail 64px / stage 1fr / inspector 320px`, 8px gaps. Inspector scrolls independently; the stage never scrolls.

**Bento (brand):** 12-column grid, 12px gap. Use a deliberate 2:1 or 3:2 size contrast between the feature tile and its neighbors. Never a grid of equal tiles. Each bento set has exactly one dark tile for rhythm.

**Responsive:** breakpoints `640 / 1024 / 1440`. Under 1024 the inspector becomes a bottom sheet; the rail becomes a 5-item tab bar.

---

## 5. Shape

| Element | Radius |
| :--- | :--- |
| Floating cards, panels, bento tiles | `16px` (`rounded-2xl`) |
| Brand mark, small tiles | `8px` |
| Buttons, inputs, segmented controls | `6px` (`rounded-md`) |
| Pills, theme toggle, status chip, menu trigger | `999px` |
| Nested element inside a card | card radius minus padding (never larger than parent) |

Borders are **1px**. Focus outline is **2px**, offset **3px**, in `--focus-ring`.

---

## 6. Motion

Two tiers. Studio uses only the micro tier. Brand surfaces use both.

### 6.1 Tokens

| Token | Value | Use |
| :--- | :--- | :--- |
| `--ease-out` | `cubic-bezier(.2, 0, 0, 1)` | Micro transitions |
| `--ease-expo` | `cubic-bezier(.16, 1, .3, 1)` | Entrances, reveals, overlay morph |
| `--ease-spring` | `cubic-bezier(.22, 1.24, .36, 1)` | Press and hover on pills and triggers |
| `--ease-curtain` | `cubic-bezier(.77, 0, .175, 1)` | Clip-path wipes between images |
| `--dur-micro` | `120ms` | Color, border, opacity on controls |
| `--dur-short` | `240ms` | Hover and state color shifts (brand) |
| `--dur-medium` | `460ms` | Panel and overlay position changes |
| `--dur-long` | `680ms` to `860ms` | Masked text reveals, curtain wipes |
| `--dur-hero` | `1100ms` | Hero backdrop settle only |
| `--stagger` | `45ms` | Delay step between sibling reveals |

### 6.2 Choreography rules

- **Entrance:** masked line reveal (`translate3d(0,118%,0) rotate(1.1deg)` to rest) at `--dur-long`, staggered by `--stagger`. Max 6 staggered items.
- **Morphing nav:** trigger pill expands into the overlay; backdrop scales `1.03` to `1.09` and darkens while open; scrim fades in at `--dur-medium`; bento tiles enter staggered by `70ms`.
- **Category switch:** feature text swaps with a masked reveal, photo swaps with a `clip-path` curtain, accent color cross-fades. All three start within 90ms of each other.
- **Only animate** `transform`, `opacity`, `clip-path`, `filter`. Never animate `width`, `height`, `top`, or `left` for layout.
- Hover movement is at most **2px** or **1.04x** scale. Anything bigger is a distraction.
- Close is faster than open (about 70% of the duration).
- Use `will-change` only during an active animation, and remove it after.

### 6.3 Reduced motion

`@media (prefers-reduced-motion: reduce)`: remove parallax, scale, translate, rotate, and curtain wipes. **Replace** them with a `120ms` opacity cross-fade so state changes stay perceivable. Do not simply set everything to `transition: none`.

---

## 7. Components

### 7.1 Interaction state matrix

| Family | Default | Hover | Focus-visible | Active / Selected | Disabled |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary button** | `--ink-primary` fill, `--bg-page` text | `92%` opacity | 2px `--focus-ring` | Scale `.98`, 120ms | `40%` opacity, `not-allowed`, no hover |
| **Secondary button** | `--bg-surface`, `--border-strong` | Border to `--ink-primary` | 2px ring | Scale `.98` | `40%` opacity |
| **Segmented control** | `--bg-surface`, `--ink-secondary` | `--ink-primary` label | 2px ring | Inverted fill, `600` weight | Hidden via `visibleWhen` |
| **Range slider** | Hairline track, ink range and thumb | Thumb `1.1x` | 2px ring on thumb | Live preview while dragging; double-click label or badge resets | Clamped to `[min, max]` |
| **Color swatch** | Circle with `--border-strong`, hex readout | Border to `--ink-primary` | 2px ring | Selected ring plus hex popover | Hidden via `visibleWhen` |
| **Switch** | `--border-strong` track, thumb left | Track contrast up | 2px ring | `--ink-primary` track, thumb `+16px` | Hidden or `40%` |
| **Text input** | `--bg-elevated`, `--border-strong` | Border darkens | `--accent` border plus ring | Debounced re-render (250ms) | `--bg-surface`, muted text |
| **Preset chip** | `--bg-surface`, title and subtitle | `--border-strong` | 2px ring | Applies preset, snapshots undo | N/A |
| **Group header** | Mono uppercase, `+` / `-` | `80%` opacity | Visible ring | Expands or collapses children | N/A |
| **Export button** | Primary inverted | Opacity shift | 2px ring | Starts worker render | Disabled during export, shows progress |
| **Menu trigger pill** | Pill, dot, label, two bars | Spring lift 1px | 2px ring | Bars rotate to X, label swaps to Close | N/A |

### 7.2 Component rules

- **Every control has all six states** designed: default, hover, focus-visible, active, disabled, and error where input applies. No state falls back to browser defaults except focus on native elements.
- **Error:** `--danger` border plus an inline message beneath, never color alone. Message is plain language and says how to fix it.
- **Slider anatomy:** label left, tabular value right, modified-state badge in `--accent` that resets on click. The value is editable by typing.
- **Toast:** bottom-center, `--bg-elevated`, 4s auto dismiss, pause on hover, `role="status"`. Never blocks the stage.
- **Tooltip:** appears after 400ms, mono 11px, max 2 lines. Shows keyboard shortcut on the right.

### 7.3 Navigation & showcase specifics (Nav 07 + Portfolio 01)

- Trigger sits top right, pill radius, `z-index` above the overlay.
- Overlay (`DiagonalNavOverlay`) sweeps in diagonally from top-right via `clip-path: polygon(...)`, traps focus (`role="dialog"`, `aria-modal`), closes on `Escape`, returns focus to trigger, and locks body scroll.
- Left column: 3:4 hover preview plate with directional `clip-path` curtain wipe. Right column: giant `Manrope` route links (`Studio`, `Studies`, `Index`, `GitHub Docs`) with `Geist Mono` indices and theme switcher.
- Showcase (`PhotoRowShowcase`): edge-to-edge horizontal inertia strip with inner parallax and FLIP expansion into a fullscreen plate with one `Open in studio` action.

---

## 8. Imagery, Icons & Data Readouts

- **Hero image treatment:** apply the theme's `--hero-filter` plus a vignette gradient. Text on image must sit on the dark end of the gradient to hold contrast.
- **Photo captions:** mono 11px, filename left, seed right.
- **Icons:** single family, 24px grid, 1.75px stroke, rounded caps and joins, `currentColor`. Sizes `16 / 20 / 24` only.
- **Readouts:** `RES 3840x2160`, `SEED 0842`, `MS 18.4`. Mono, tabular, uppercase labels in `--ink-muted`, values in `--ink-primary`. Use a real multiplication sign or the letter `x`, never an em dash.
- **Indices:** two digits, zero padded (`01` to `43`).

---

## 9. Copywriting

- **Zero em dashes** (`—`). Use a period, comma, colon, or a new sentence.
- Sentence case for buttons, labels, and headings. Title Case only for proper nouns and effect names.
- Verbs first on actions: `Export PNG`, `Randomize seed`, `Undo`. Not `Click here to export`.
- Voice: precise, calm, a little editorial. No hype words (`revolutionary`, `magical`, `seamless`, `powerful`, `unleash`).
- Numbers over adjectives: `43 deterministic effects` beats `tons of effects`.
- Error format: what happened, then what to do. `Preset link is invalid. Loaded defaults instead.`
- Empty state format: one line of what this is, one action. `Drop an image to start, or try a demo.`

---

## 10. Accessibility

- Focus ring visible on every interactive element, never removed without replacement.
- All functionality available by keyboard. No hover-only affordances.
- Touch targets 44px minimum.
- Icon-only buttons have `aria-label`. Toggle buttons use `aria-pressed` or `aria-expanded`.
- Live changes (toast, export progress, theme label) use `aria-live="polite"`.
- Color is never the only signal for state. Pair with text, icon, or shape.
- Respect `prefers-reduced-motion` per section 6.3 and `prefers-color-scheme` for the initial theme.

### Keyboard map

`Tab` / `Shift+Tab` inspector order. `ArrowLeft` / `ArrowRight` adjust slider by one `step`; `Shift+Arrow` by 10 steps. `Space` / `Enter` toggle switches and segments. `R` (outside text inputs) randomizes the layer seed. `Ctrl/Cmd+Z` undo, `Ctrl/Cmd+Shift+Z` redo. `Escape` closes popovers, menus, and the Effect Picker.

---

## 11. System & Async States

- **Loading / scanning:** `ScanOverlay` shows scan telemetry while `scan.worker.ts` runs. Sliders stay interactive and use the last completed mask. Show a skeleton, never a spinner on the stage.
- **Empty:** `CanvasStage` shows a dropzone with demo loaders. Poster-mode effects like `18 SWISS GRID` preview on archival paper stock.
- **Error and recovery:** corrupt hash presets return `null`, fall back to defaults, and show a toast. Out-of-range numbers clamp and snap to step via `sanitizeParams`.
- **Success:** preset apply, undo/redo, and export completion emit a non-blocking `Toast`.

---

## 12. UI Upgrade Checklist (use when reviewing or rewriting a screen)

Work top to bottom. Fix, then re-check.

1. **Tokens:** zero hard-coded colors, sizes, or radii outside the token set.
2. **Type:** correct role for every text node; scale steps only; tabular numbers on live values; extreme scale contrast instead of serif gimmicks.
3. **Hierarchy:** squint test. One clear focal point per view. If three things compete, demote two.
4. **Spacing:** every gap is on the 4px scale; related items closer than unrelated.
5. **Surfaces:** correct elevation level; no stray shadows; no nested cards deeper than 2.
6. **Shape:** radius matches the element table; nested radii are smaller than their parent.
7. **States:** all six states implemented for every control.
8. **Motion:** every animation has a reason, uses the tokens, and has a reduced-motion replacement.
9. **Copy:** no em dashes, no hype words, sentence case, verbs first.
10. **A11y:** keyboard path, focus ring, labels, contrast checked, 44px targets.
11. **All themes:** screenshot in light, dark, and Tannery. Nothing may break or lose contrast.
12. **Responsive:** check 390, 768, 1280, and 1920 widths.

### Prompt snippet for AI agents

> Redesign this screen to match DESIGN.md. Use only tokens from section 1. Apply the roles in section 3 and the spacing scale in section 4. Follow the anti-slop rules in section 0. Keep studio surfaces at ENERGY 2 / MOTION 2 and brand surfaces at ENERGY 4 / MOTION 4. Implement all six control states. Output the changed files and a short list of which checklist items (section 12) you verified.

---

## 13. Phase 2 ReactBits Shader Backlog

- `Dither-TS-TW` for `04 DITHER` (`/tool/dither`)
- `MetallicPaint-TS-TW` for `16D Y2K CHROME` (`/tool/y2k-chrome`)
- `Noise-TS-TW` for `08B GRAIN & PAPER` (`/tool/grain-paper`)
- `Crosshair-TS-TW` for `17 CV HUD` and `18 SWISS GRID`
- `PixelTransition-TS-TW` for `CanvasStage` demo and before/after transitions
- `RippleGrid-TS-TW` / `ChromaGrid-TS-TW` for `06 RGB SPLIT` and `10 LIQUID WARP`

Shader layers must degrade to a static frame under `prefers-reduced-motion` and when WebGL is unavailable.