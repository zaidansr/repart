---
name: FindHardware
description: Budget electronics projects and local reuse for students and makers worldwide.
colors:
  sky-button: "#0077af"
  sky-hover: "#005f92"
  sky-active: "#0077af"
  focus-blue: "#006b9f"
  workshop-ink: "#102235"
  slate-muted: "#475f73"
  surface-white: "#ffffff"
  surface-tint: "#f7fafc"
  sky-wash: "#eff8fe"
  sky-hero: "#dff3fe"
  border-line: "#d6e4ee"
  input-border: "#839aab"
  amber-caution: "#70410b"
  amber-bg: "#fff8eb"
  terracotta-alert: "#902a21"
  terracotta-bg: "#fff2f0"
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
    backgroundColor: "{colors.sky-button}"
    textColor: "{colors.surface-white}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 18px"
  button-primary-hover:
    backgroundColor: "{colors.sky-hover}"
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
    backgroundColor: "{colors.sky-active}"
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
    backgroundColor: "{colors.sky-wash}"
    textColor: "{colors.sky-hover}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
---

# FindHardware design

The catalogue helps students answer three questions quickly. What can I build? Which parts could I reuse? How much will the rest cost?

## Colour and typography

Use the paired theme variables in `src/theme.css`. Light mode uses white surfaces and a pale sky blue search area. Dark mode uses a navy canvas, lighter panels and bright blue links. The theme follows the device until the visitor selects the sun or moon. `public/appearance.js` applies the selection before first paint.

- Use `--ink` for copy, `--muted` for supporting text, `--button` for filled controls with white text, and `--green` for the existing blue action links.
- Reserve the mint reuse colours for salvage options and value already on hand. Keep a recycle icon or wording next to the colour cue.
- Use amber for cautions and red for errors. Keep keyboard focus visible in both modes.
- Manrope sets headings. DM Sans sets controls, body and details. Prices use tabular figures.

## Catalogue and navigation

- Keep the search, scrap robot and three task shortcuts together. On phones, size the robot to fit beside the question. The search uses the full width.
- Fit four columns at desktop sizes and two on phones. Keep the project name, estimate and reuse hints together. Put the bookmark over the upper right of the image.
- The globe opens location and currency preferences. Show the currency code even where the country abbreviation is hidden. Keep Projects, Plan a project and More accessible at small widths.
- Use the category selector when the full row of categories would wrap or clip. Put a maximum spend and the reuse filter in the same dialog. Include a direct lowest-cost sort beside the results count.
- Show the remaining estimate when a user has parts. Always use the same rounding on cards, filters and parts lists. Flag missing prices explicitly.

## Images and reuse

Use a credited photo of a corresponding real build. Keep the key component visible in the card crop. If a photo is missing, use the camera invitation and link the plan to the review form. A failed download has a separate unavailable state. Never substitute an unrelated part photo.

A potential source must have a corresponding device guide. Show what to check before reusing it. Only subtract a part when the visitor marks it as owned or selects a zero price. Count each unit separately.

## Review

Check the first screen at 320, 375, 768, 1366 and 1440 pixels. Test light and dark themes, keyboard operation, long region names and currencies with large numeric values. Test both photo states and the path from a partial inventory to a shared wishlist. Keep shop results and pickup details scoped to the user’s selection.
