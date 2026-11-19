# FAITH Learn — Design System & Motion Specification

Design reference for **تعلّم مع فيث** (`faith-learn`).

The shared learning interface draws from FAITH visual identity v1.3 and the public site. `assets/brand/faith-tokens.css` defines the palette and `assets/brand/faith-interface.css` applies it to the shared navigation, page headings, controls and workspace surfaces. The catalogue uses the wave artwork from the public site. Desktop uses a side rail. Phone and tablet layouts use a fixed bottom navigation bar with a More menu. Search and appearance controls sit in the top masthead. Toasts and the sticky lesson save controls clear the bottom bar.

---

## Surfaces

- **App Canvas**: Warm-tinted mint-slate (`#F1F6F5`) layered with subtle corner radial glows (`#59B8B3` at 13% alpha, `#F4ECDD` at 55% alpha).
- **Cards & Bento Modules**: `#FFFFFF` elevated surfaces with editorial radii (`24px`–`28px`), hairline borders, and specular light-catching top inner edges (`inset 0 1px 0 rgb(255 255 255 / 90%), var(--faith-shadow-card)`).
- **Dark Gradient Surfaces (`.study-feature`, `.subpage-hero`, `.course-hero`, `.progress-hero`, `.help-contact`, `.cert-frame`)**: Top specular inner highlight `inset 0 1px 0 rgb(255 255 255 / 16%)` paired with ambient `0 18px 40px rgb(7 26 52 / 16%)`.
- **Navigation Shell**:
  - Desktop (`>= 1020px`): Sticky RTL right sidebar (`268px`) with pill active indicators, alert badges, and promo card.
  - Mobile (`< 1020px`): Floating bottom capsule navigation pill (`backdrop-filter: blur(14px)`) + responsive stacking.
- **Reduced Transparency & High Contrast**:
  - `@media (prefers-reduced-transparency: reduce)` disables `backdrop-filter` and elevates frosted layers (`video-skip`, `video-speed-pill`, `save-course`, mobile `.dashboard-nav`) to near-opaque solid surfaces.
  - `@media (prefers-contrast: more)` darkens card and control border tones (`#6B8B88`, `#4D6B68`) for crisp visual separation.
- **Sheets, Modals & Player HUD**: `#outline-sheet` native `<dialog>`, bottom-edge `.learning-toast`, and integrated dark `.learn-media` player shell housing top frosted glass HUD (`14px` desktop) / docked control strip (`<= 620px` mobile).

---

## Color

| Token / Role | Hex | Usage |
| --- | --- | --- |
| Primary Navy (`--faith-navy`) | `#071A34` | Brand chrome, headings (`h1`–`h4`), dark player shell, theme color (dark) |
| Deep Teal Surface (`--faith-deep-teal`) | `#082F32` | Hero welcome banner, active nav/tab pills |
| Primary Teal Ink (`--faith-teal-ink`) | `#145A5A` | Interactive links, input carets, active accents |
| Brand Accent Teal (`--faith-accent`) | `#59B8B3` | Progress rings, striped metric bars, copied code check highlight |
| Warm Cream (`--faith-cream`) | `#F4ECDD` | Warm secondary backgrounds, promo highlights |
| Primary Body Ink (`--faith-ink`) | `#0F2330` | Body copy, list items, table values |
| Dashboard Canvas (`--faith-canvas`) | `#F1F6F5` | Base viewport background, theme color (light) |
| Schedule / Point Accent | `#F59E56` | Weekly schedule badges, streak accents, rating highlights |
| Alert / Coral Accent | `#F26B5B` | Sidebar count badges, warning indicators |
| Scrollbar Thumb | `#84A5A1` | Styled scrollbar thumb over `#E7F0EE` track |

---

## Typography

- **Primary Family & Optical Rendering**: `IBM Plex Sans Arabic` (`assets/brand/fonts.css`), `font-optical-sizing: auto`, `-webkit-font-smoothing: antialiased`, `-moz-osx-font-smoothing: grayscale`, and `font-feature-settings: "kern" 1, "liga" 1, "calt" 1` on `html`.
- **Arabic vs. Latin Letter-Spacing Discipline**:
  - Connected Arabic headings enforce `letter-spacing: 0` (`h1`, `h2`, `h3`) so cursive Arabic letters never separate.
  - Oversized Latin/numeric figures apply `-0.025em` tight display tracking (`.stat-band-figure`, `.lernia-gauge-center strong`, `.points-copy strong`).
  - Micro-labels & brand marks in Latin apply `+0.08em` tracking (`[dir="ltr"].cert-label`, `.brand strong`).
- **Inverse Leading Scale**: `h1 { line-height: 1.16 }`, `h2 { line-height: 1.26 }`, `h3 { line-height: 1.34 }`, body copy `.learn-prose p, .course-reading section > p, .disclosure-body > p { line-height: 1.78; max-inline-size: 65ch; text-wrap: pretty; }`.
- **Heading Balance**: `h1, h2, h3 { text-wrap: balance; }`.
- **Complete Tabular Numerals (`font-variant-numeric: tabular-nums`)**: Applied across all gauges, stats, badges, timestamps (`time`, `.learn-jump`, `.note-time`), `.course-card-rating`, `.course-rating-pill`, `.cal-day strong`, `.progress-caption`, `#learn-assignment-count`, `.learn-quiz-facts dd`, `.study-filters span`, `.schedule-time`, `.ongoing-badge`.
- **Mobile Input Floor**: Under `@media (pointer: coarse)`, `input`, `textarea`, and `select` enforce `16px` font size to prevent auto-zoom on touch devices; `html { -webkit-text-size-adjust: 100%; }`.

---

## Spacing & layout

- **Desktop 3-Column Lesson Centering (`#/learn/*`)**: Right FAITH sidebar (`268px`), centered `.lesson-main` / `.learn-workspace` stage (`minmax(0, 1fr)`, player capped at `max-inline-size: 860px` centered inside), left `محتوى الكورس` rail (`minmax(280px, 326px)`), aligned along a unified `.workspace-topbar`.
- **Desktop 3-Column Bento Dashboard (`#/library`)**: Right FAITH sidebar (`268px`), flexible central schedule/hero/metrics column, secondary profile/calendar/ongoing-course summary rail.
- **`break-ui` `320px` Viewport Resilience**:
  - `min-inline-size: 0; overflow-wrap: anywhere;` across card and flex text wrappers (`.ongoing-copy`, `.schedule-featured-body`, `.stat-research-head > div`, `.instructor-card-head > div`, `.grade-row > div`, `.note-card header`, `.explore-feature-body`).
  - `@media (max-width: 360px)` tightens gutter (`12px`), collapses `.topbar-search-pill` minimum width to `0` (`width: 100%`), and tightens card padding to `16px` so even `320px` viewports have zero horizontal overflow.
- **Viewport Contract**: `width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content`.

---

## Motion

- **Easing Tokens**:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` — responsive entrance, accordion & panel resize, snap-back, and press scale.
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` — symmetric view/tab pill glides and course cover transitions.
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` — modal/sheet vertical glide (`420ms` transform paired with `250ms` opacity fade).
- **Speed Budget (`<300ms` UI standard)**:
  - Container entrance: `260ms` (`page-enter`); non-uniform stagger `[0, 50, 90, 120, 140]` ms (`choreograph`).
  - Measured-height `<details>` accordions: `200ms var(--ease-out)` via WAAPI.
  - **Sliding Pill Glides & Resizing Panel Crossfades (`animate` / `choreograph`)**: Lesson tab switches (`selectTab`) and catalog topic pills (`bindCatalog`) glide horizontally from trigger's previous bounding rect (`200–220ms var(--ease-in-out)`) while lesson tab panels smoothly animate height (`220ms var(--ease-out)`) alongside subtle `filter: blur(2px)` masking (`tab-enter`).
  - **Completion Checkmark Draw**: `@keyframes check-draw` (`320ms var(--ease-out)`) draws SVG checkmark strokes inside `.learn-complete`, `.outline-completed`, and `.learn-notice--success`.
  - **Copy Code Morph (`[data-copy-code][data-copied]`)**: Swaps icon and Arabic label in place (`160ms var(--ease-out)` scale + opacity + `blur(2px)`).
  - Sonner-style toast: `400ms ease` bottom-edge `@starting-style` slide/fade.
- **Restraint**: Zero `transition: all`, zero bare `ease-in`, zero infinite decorative loops, keyboard-driven navigation stays instant (`lastInputWasKeyboard`).

---

## Interaction

- **Complete Tactile `:active` Press Coverage (`160ms var(--ease-out)`)**: Applies `scale(0.97)` across `.button`, `.study-cta`, `.save-course`, `.dashboard-primary a`, `.catalog-filters button`, `.studio-button`, `.schedule-invite-btn`, `.schedule-mini-chip`, `.sidebar-promo-btn`, `.lesson-tabs button`, `.course-section-nav button`, `.outline-row`, `.ongoing-item`, `.explore-feature`, `.learn-jump`, `.cue-save`, `.note-open-link`, `.learn-option`.
- **Hover Gating**: Elevation and translation hover micro-interactions are strictly scoped inside `@media (hover: hover) and (pointer: fine)` (including `.sidebar-promo-btn:hover` and card lifts).
- **Native Touch Discipline**: `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, `overscroll-behavior: none` on `html`, `user-select: none` + `-webkit-touch-callout: none` on interactive UI chrome only.
- **Direct-Manipulation Gestures (`gestures` & `apple-design`)**:
  - **Multi-Touch Guarded 1:1 Pointer Capture** on `.learning-toast` and `#outline-sheet .dialog-head`: ignores secondary touch points while dragging (`if (drag) return`), sets direct `style.transform`, applies damped resistance on upward over-drag (`0.25x` / `rubberband()`).
  - **Instantaneous Release Velocity & Momentum Projection**: Tracks recent sample delta (`dt > 16ms`) and computes Apple's projection (`dy + releaseVelocity * 0.992 / 0.008 * 0.18`) so crisp short flicks dismiss seamlessly; handles `pointercancel` by snapping back (`200ms–240ms var(--ease-out)`).
  - **Hold-to-Confirm Destructive Reset (`button[data-action="reset"]`)**: `clip-path` fill (`1.4s linear` hold / `200ms var(--ease-out)` release).
