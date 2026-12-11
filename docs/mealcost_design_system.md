---
name: "MealCost Design System"
description: "Kawaii sakura-cream and matcha design system for MealCost, pairing cozy berry-plum structural anchors, pastel sakura highlights, and soft cream surfaces."
---

## Overview

MealCost is a warm, friendly French cooking recipe and cost-per-portion application. Its kawaii visual language pairs cozy berry-plum navigation anchors with soft sakura-cream surfaces, pastel pink accents, and gentle matcha highlights for clear, pleasant recipe budgeting.

- **Brand personality:** Warm, playful, and crystal-clear — cozy without clutter.
- **Target audience:** Home cooks planning recipes, portion costs, and smart grocery lists with joy.
- **Design style:** Soft kawaii SaaS with pastel tonal layering, delicate sakura borders, and high-contrast berry ink.

## Colors

The palette is anchored on MealCost's cozy berry-plum (`#3F1E2B` / `#A52E55`) and pastel sakura (`#FFD6E2`), supported by warm sakura-cream surfaces (`#FFF8F8`) and high-contrast cocoa-berry ink (`#24181C`).

- **Primary & Cozy Berry Anchor:** Deep berry-rose (`#A52E55`) and cozy plum (`sidebar-bg`: `#3F1E2B`, `sidebar-surface`: `#522939`) frame the navigation rail with warmth and clarity.
- **Sakura Accent:** `#FFD6E2` (`mint-accent`) and `#FFEBF0` (`mint-soft`) highlight active navigation, badges, and soft interactive states.
- **Status & Semantic:** Soft matcha (`#2F7A62`) marks recipe savings and per-portion prices; warm peach (`#E88B5A`) marks secondary tags.

```yaml
colors:
  mint-accent: "#FFD6E2"
  mint-soft: "#FFEBF0"
  sidebar-bg: "#3F1E2B"
  sidebar-surface: "#522939"
  sidebar-border: "#6B394D"
  sidebar-text: "#FDE8EF"
  sidebar-muted: "#E2B7C6"
  savings-green: "#2F7A62"
  amber-demo: "#E88B5A"
  amber-bg: "#FFF0E5"
  amber-text: "#8C4726"
  light:
    primary: "#96244A"
    on-primary: "#FFFFFF"
    primary-container: "#A52E55"
    on-primary-container: "#FFD6E2"
    secondary: "#356758"
    on-secondary: "#FFFFFF"
    secondary-container: "#FADBE0"
    on-secondary-container: "#3F1E2B"
    tertiary: "#994529"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#B85D3F"
    on-tertiary-container: "#060606"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD5"
    on-error-container: "#930009"
    background: "#FFF8F8"
    on-background: "#24181C"
    surface: "#FFF8F8"
    surface-dim: "#EAD5D9"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FFF0F2"
    surface-container: "#FEE9ED"
    surface-container-high: "#F8E3E7"
    surface-container-highest: "#F3DDE2"
    on-surface: "#24181C"
    surface-variant: "#FADBE0"
    on-surface-variant: "#564145"
    outline: "#8A7175"
    outline-variant: "#F0CFD6"
    inverse-surface: "#3F1E2B"
    inverse-on-surface: "#FFECF0"
    inverse-primary: "#FFB1C2"
  dark:
    primary: "#FFB1C2"
    on-primary: "#66002B"
    primary-container: "#E96389"
    on-primary-container: "#150005"
    secondary: "#9CD1BE"
    on-secondary: "#00382B"
    secondary-container: "#1D5243"
    on-secondary-container: "#8FC3B0"
    tertiary: "#FFB59E"
    on-tertiary: "#5C1902"
    tertiary-container: "#B85D3F"
    on-tertiary-container: "#110100"
    error: "#FFB4AB"
    on-error: "#690004"
    error-container: "#930009"
    on-error-container: "#FFDAD5"
    background: "#1B1014"
    on-background: "#F3DDE2"
    surface: "#1B1014"
    surface-dim: "#1B1014"
    surface-bright: "#433639"
    surface-container-lowest: "#150B0E"
    surface-container-low: "#24181C"
    surface-container: "#281C20"
    surface-container-high: "#33272A"
    surface-container-highest: "#3E3135"
    on-surface: "#F3DDE2"
    surface-variant: "#564145"
    on-surface-variant: "#DDBFC4"
    outline: "#A48A8F"
    outline-variant: "#6B394D"
    inverse-surface: "#F3DDE2"
    inverse-on-surface: "#3A2D30"
    inverse-primary: "#A83158"
```

## Typography

MealCost pairs **Manrope** for geometric, confident headings and KPI figures with **DM Sans** for clean, legible interface copy and **Spline Sans Mono** for tabular euro amounts, unit prices, and 3D spatial telemetry.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 800
    lineHeight: 42px
    letterSpacing: -1.1px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.8px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.9px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.4px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.2px
  title-sm:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0px
  body-md:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "DM Sans"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "DM Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: -0.2px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop dashboards use a persistent 256px forest-green sidebar (`#14251E`) paired with a fluid main canvas (`max-width: 1440px`) on an 8px spacing rhythm. Mobile collapses the sidebar into a compact top bar or drawer and stacks multi-column grids into a single column.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 32px
```

## Elevation & Depth

Cards sit on `#FFFFFF` (`surface-container-lowest`) over a `#F6F8F6` (`surface`) canvas, separated by crisp 1px `outline-variant` (`#E3EAE3`) borders and subtle ambient shadows (`0 4px 16px rgba(20, 37, 30, 0.04)`). The Three.js 3D Basket Optimization stage uses a deep forest-green architectural canvas (`#14251E`) so glowing mint trajectories, store beacons, and floating ingredient nodes pop with high contrast.

## Shapes

Friendly, structured geometry: 12px–16px radii on panels and 3D stage frames, 8px on buttons and inputs, and full pills (`9999px`) on store badges and status indicators.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

UI transitions are crisp and responsive (150ms–260ms), while the Three.js spatial motion engine combines three synchronized layers: a continuous ambient orbital drift, pointer-reactive camera parallax and raycast node inspection, and scroll-driven camera choreography that transitions between multi-store split view and single-store comparison.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Practical, encouraging, and transparent (`"Optimiser mon panier"`, `"Meilleur panier multi-magasins"`, `"Économie estimée"`).
- **Capitalisation:** Sentence case across headings, buttons, and labels; uppercase reserved only for 10px–11px tracked eyebrows.
- **Numbers & units:** Always use `tabular-nums` (`€` formatted with comma or clean decimal, e.g. `42,80 €`, `-18,40 €`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
