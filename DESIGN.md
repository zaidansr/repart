---
name: RePart
description: Free electronics project catalogue, parts planner, and local hardware exchange for makers in Singapore.
colors:
  bottle-green: "#006957"
  bottle-green-deep: "#064f43"
  pine-active: "#193b33"
  focus-teal: "#127568"
  workshop-ink: "#172321"
  slate-muted: "#556560"
  surface-white: "#ffffff"
  surface-tint: "#f4f8f6"
  mint-wash: "#edf8f3"
  mint-hero: "#dbf7e8"
  sage-line: "#dae2df"
  input-border: "#aabbb4"
  amber-caution: "#8a4f08"
  amber-bg: "#fff8eb"
  terracotta-alert: "#932e20"
  terracotta-bg: "#fff0ee"
typography:
  display:
    fontFamily: "Manrope, DM, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Manrope, DM, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Manrope, DM, sans-serif"
    fontSize: "1.65rem"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "-0.035em"
  subtitle:
    fontFamily: "Manrope, DM, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "-0.022em"
  body:
    fontFamily: "DM, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tabular-nums"
  label:
    fontFamily: "DM, system-ui, sans-serif"
    fontSize: "0.94rem"
    fontWeight: 650
    lineHeight: 1.2
  meta:
    fontFamily: "DM, system-ui, sans-serif"
    fontSize: "0.88rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: "9px"
  md: "10px"
  lg: "12px"
  xl: "15px"
  modal: "18px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "36px"
components:
  button-primary:
    backgroundColor: "{colors.bottle-green}"
    textColor: "{colors.surface-white}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 18px"
  button-primary-hover:
    backgroundColor: "{colors.bottle-green-deep}"
  button-outline:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.workshop-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 18px"
  button-outline-hover:
    backgroundColor: "{colors.surface-tint}"
  chip-category:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.workshop-ink}"
    rounded: "{rounded.pill}"
    height: "41px"
    padding: "0 16px"
  chip-category-active:
    backgroundColor: "{colors.pine-active}"
    textColor: "{colors.surface-white}"
  search-bar:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.slate-muted}"
    rounded: "{rounded.pill}"
    padding: "7px 7px 7px 23px"
  input-field:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.workshop-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "12px 14px"
  badge-tag:
    backgroundColor: "{colors.mint-wash}"
    textColor: "{colors.bottle-green-deep}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
---

# Design System: RePart

## Overview

**Creative North Star: "The Bright Workshop Bench"**

RePart is built for students and hobbyists checking parts lists on a phone under bright campus-workshop lighting. Crisp white surfaces, high-contrast charcoal ink, and saturated bottle-green actions keep every control legible outdoors and on small screens, while a pale mint hero band frames editorial hardware photography without competing with it.

The interface follows a familiar, utility-first marketplace grammar: compact white navigation, a wide centered search pill, category filters, and a dense photographic catalogue where opening any build yields an actionable parts checklist. Decorative gradients, dark-mode chrome, and visual clutter are intentionally absent so makers can scan components, salvage leads, and local offers at a glance.

**Key Characteristics:**
- High-contrast white canvas paired with deep workshop ink and bottle-green interactive accents.
- Editorial 3:2 project photography with floating circular bookmark triggers rather than text-heavy listing cards.
- Tabular numerals (`tabular-nums`) across part quantities, progress counts, and price estimates.
- Mobile-first touch targets (40–44px minimum height) and 16px mobile inputs to prevent iOS zoom.

## Colors

A daylight-legible neutral palette anchored by saturated bottle green, soft mint washes, and restrained semantic alerts.

### Primary
- **Bottle Green** (`#006957`, `--green`): Primary action fills, active navigation underline, inline links, checkboxes, progress bars, and outgoing chat bubbles.
- **Bottle Green Deep** (`#064f43`, `--dark`): Primary button hover fill, tag text, and completion banner headings.
- **Pine Active** (`#193b33`): Selected category filter chip fill for unmistakable active state.
- **Focus Teal** (`#127568`): Keyboard `:focus-visible` outline (`3px solid`, `4px` offset) across interactive controls.

### Neutral
- **Workshop Ink** (`#172321`, `--ink`): Primary headings, body copy, and dark undo-toast background.
- **Slate Muted** (`#556560`, `--muted`): Secondary descriptions, metadata, placeholders, and footer copy.
- **Surface White** (`#ffffff`): Page canvas, header, cards, outline buttons, inputs, and dialogs.
- **Surface Tint** (`#f4f8f6`): Subtle tonal fill for expanded part details, empty states, preview panels, and chat threads.
- **Mint Wash** (`#edf8f3`, `--pale`): Active icon-link backgrounds, saved bookmark state, estimate callouts, and tag pills.
- **Mint Hero** (`#dbf7e8`, `#d6f6e5` on mobile): Full-bleed hero band behind the bench illustration and search pill.
- **Sage Line** (`#dae2df`, `--line`): Hairline 1px borders, list dividers, and header/footer rules.
- **Input Border** (`#aabbb4`): Stronger 1px border reserved for form inputs, textareas, selects, and quantity steppers.

### Semantic
- **Amber Caution** (`#8a4f08` on `#fff8eb`, border `#f0d7a8`): Salvage safety warnings, stale-plan notices, and medium-difficulty level bars (`#bb7604`).
- **Terracotta Alert** (`#932e20` on `#fff0ee`): Error banners, destructive remove actions (`#8e3427`), unread badges (`#a22d18`), and advanced-difficulty level bars (`#ac5032`).

### Named Rules
**The Bright-Bench Contrast Rule.** Body text, buttons, and form borders must maintain daylight legibility on white or `#f4f8f6` surfaces; never place pale green text on mint washes.

**The Single-Accent Discipline.** Reserve `#006957` for primary actions, active states, and clickable links so makers immediately spot what can be tapped or checked off.

## Typography

**Display & Headings:** `Manrope` (variable 200–800, fallback `DM, sans-serif`) at heavy `800` weight with tight negative tracking (`-0.035em` to `-0.04em`) and `text-wrap: balance` for compact, punchy titles.
**Body & Controls:** `DM` (DM Sans variable 100–1000, fallback `system-ui, sans-serif`) at `16px/1.5` with `font-variant-numeric: tabular-nums` so quantities, counts, and S$ estimates align cleanly.

### Hierarchy
- **Display** (`800`, `3rem` / `48px` desktop scaling to `1.76rem` mobile, `1.18` line-height, `-0.04em` tracking): Hero headline on the catalogue landing band.
- **Headline** (`800`, `2.25rem` / `36px` scaling to `1.65rem` mobile, `1.18` line-height, `-0.035em` tracking): Top-level page titles (project detail, exchange, guides).
- **Title** (`800`, `1.65rem` / `26.4px` scaling to `1.17rem` mobile, `1.18` line-height, `-0.035em` tracking): Section headings and catalog title lines.
- **Subtitle** (`800`, `1.125rem` / `18px`, `1.18` line-height, `-0.022em` tracking): Project card titles and expandable part rows.
- **Body** (`400`, `1rem` / `16px`, `1.5`–`1.62` line-height): Descriptions, guide prose, and form values.
- **Label** (`650`, `0.94rem` / `15px`, `1.2` line-height): Buttons, navigation links, and form labels.
- **Meta** (`500`, `0.88rem` / `14px` scaling to `0.77rem` mobile, `1.4` line-height): Card metadata (part count, difficulty bars, salvage counts) and timestamps.

## Layout

Centered container `.wrap` caps at `min(1240px, 90%)` (`92%` below `1050px`, `91%` below `650px`) with a `320px` minimum viewport width.

- **Catalogue Grid:** 4 equal columns (`repeat(4, minmax(0, 1fr))`, `34px 23px` gap) on desktop, stepping to 3 columns at `<=1050px`, and 2 columns (`24px 14px` gap) at `<=820px`.
- **Detail & Planner Split:** Two-column `.split` (`0.92fr / 1.1fr`, `6%` gap) with a sticky left feature column (`top: 26px`); collapses to a single vertical stack at `<=820px`.
- **Inbox & Exchange:** Inbox uses `1.2fr / 0.85fr` (`36px` gap) collapsing to 1 column at `<=820px`; exchange filter bar uses `1fr 190px 190px` collapsing to 2 columns at `<=820px` and 1 column at `<=420px`.
- **Spacing Rhythm:** Built on 4px/8px increments (`8px`, `12px`, `16px`, `24px`, `36px`) with generous section padding (`36px 0 65px` catalog, `30px 0 86px` subpages).

## Elevation & Depth

RePart is predominantly flat, relying on hairline borders (`1px solid #dae2df`) and subtle tonal surface steps (`#ffffff` -> `#f4f8f6` -> `#edf8f3`) rather than drop shadows. Shadows are reserved exclusively for floating overlays that sit over imagery or the hero band.

### Shadow Vocabulary
- **Search Float** (`0 6px 22px #194e3814, 0 2px 4px #194e3810`): Lifts the white pill search bar off the mint hero band.
- **Bookmark Float** (`0 2px 7px #0d2b1814`): Separates the translucent white (`#fffe`) circular bookmark button from project photography.
- **Dialog Backdrop** (`rgb(9 32 24 / 0.43)`): Dims the page behind modal dialogs without heavy drop shadows on the dialog box itself.

### Named Rules
**The Flat-Bench Rule.** Cards, list rows, and panels never carry drop shadows; use `1px solid #dae2df` or a `#f4f8f6` surface shift to define boundaries.

## Shapes

Friendly, pragmatic rounded corners scale proportionally with container size:
- **Inputs & Steppers (`9px`):** Crisp form fields and quantity steppers.
- **Buttons, Notices & Errors (`10px`):** Standard interactive controls and inline banners.
- **Panels & Upload Zones (`12px`):** Expanded part details, thread rows, and dashed upload areas (`1.5px dashed #9fb5ad`).
- **Media & Cards (`15px`–`16px`, `11px` on mobile):** 3:2 project and listing thumbnails (`aspect-ratio: 1.5`) and empty-state containers.
- **Dialogs (`18px`):** Native `<dialog>` modals.
- **Pills & Circles (`999px` / `50%`):** Search bar, category chips, tags, unread counters, and circular icon/bookmark buttons.

## Components

### Buttons
Crisp, high-contrast triggers with `44px` minimum height (`41px` for toolbar filters, `39px` on mobile header) and `170ms cubic-bezier(0.22, 0.85, 0.34, 1)` transitions.
- **Primary (`.primary`):** `#006957` fill, white text, `10px` radius, `0 18px` padding; hover `#064f43`, active `translateY(1px)`, disabled `0.48` opacity.
- **Outline (`.outline`):** White fill, `1px solid #dae2df`, `#172321` text; hover `#f1f6f4`; `.chosen` switches text and border to `#006957`.
- **Icon (`.icon`):** `42px` circle, transparent fill; hover `#f1f6f4` with `#006957` icon; active route uses `#edf8f3` fill.
- **Text / Back (`.text`, `.back`):** Inline flex with `6px` gap, `#006957` (or `#556560` for `.back`), underline on hover.

### Category Chips
Horizontal scrollable pill bar (`.categories`, collapsing to a native `<select>` at `<=950px`) with `24px` radius, `41px` height, `0 16px` padding, and `1px solid #dae2df`. Active chips (`aria-pressed="true"`) invert to `#193b33` fill with white text.

### Search Bar
Wide centered pill (`.search`, `max-width: 680px`, `40px` radius) with `7px 7px 7px 23px` padding, white fill, and Search Float shadow. Contains a borderless `46px` input and an embedded `26px`-radius primary submit button; `:focus-within` applies a `3px solid #006957` ring.

### Project & Listing Cards
Borderless photographic cards with a `15px`-radius `3:2` image container (`.picture` / `.listing-image`, `#eef2f0` fallback) that scales `1.035` on hover (`300ms ease`). A `35px` circular bookmark button floats at `top: 12px; right: 12px` (`#fffe` fill, switching to `#edf8f3` + `#006957` when active). Below sit the bold `h3` title (turns `#006957` on hover), metadata row with `3px` dot separators and 3-bar difficulty indicator (`.level`), and optional `.tag` pills.

### Form Inputs & Quantity Steppers
Standard inputs, textareas, and selects use `12px 14px` padding, `1px solid #aabbb4`, `9px` radius, and `#687571` placeholders (locked to `16px` font size on `<=650px`). Quantity steppers (`.planner-stepper`) group `36×40px` minus/plus buttons around a centered `54px` numeric input inside a single `9px`-radius bordered capsule.

### Navigation
Single-row `77px` white header (`border-bottom: 1px solid #e4eae7`) with brand wordmark, primary nav links (`#475551`, `3px` bottom `#006957` bar on `[aria-current]`), and right-aligned utility icons + primary CTA. Below `820px`, nav links wrap onto a full-width `52px` second row.

### Notices, Tags & Progress
- **Tag (`.tag`):** `999px` pill, `3px 10px` padding, `#edf8f3` fill, `#064f43` `0.78rem` bold text.
- **Notice (`.notice`):** `10px` radius, `#f2f8f5` fill, `1px solid #d5e6de`, `#2d4a43` text with leading `#006957` icon.
- **Progress (`progress`):** `6px` tall pill track (`#e5eeea`) filled with `#006957`.

## Do's and Don'ts

### Do:
- **Do** use `Manrope` (800) for headings and `DM` with `tabular-nums` for body text, quantities, and price estimates.
- **Do** keep interactive controls at least `40–44px` tall on touch screens and keep mobile inputs at `16px` font size.
- **Do** use `1px solid #dae2df` borders and `#f4f8f6` / `#edf8f3` surface tints for hierarchy instead of drop shadows.
- **Do** preserve `3px solid #127568` focus rings and honor `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** add drop shadows to catalogue cards, list rows, or form panels.
- **Don't** introduce secondary brand hues or gradients outside `#006957` / `#064f43` / `#193b33` and the amber/terracotta semantic states.
- **Don't** use editorial project photography as user-created exchange listings; keep reference builds visually distinct from community offers.
- **Don't** hide essential actions behind hover-only states on mobile viewports.
