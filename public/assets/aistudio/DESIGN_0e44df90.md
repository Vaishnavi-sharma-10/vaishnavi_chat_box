---
name: Nexus OS
colors:
  surface: '#111317'
  surface-dim: '#111317'
  surface-bright: '#37393e'
  surface-container-lowest: '#0c0e12'
  surface-container-low: '#1a1c20'
  surface-container: '#1e2024'
  surface-container-high: '#282a2e'
  surface-container-highest: '#333539'
  on-surface: '#e2e2e8'
  on-surface-variant: '#cbc3d5'
  inverse-surface: '#e2e2e8'
  inverse-on-surface: '#2f3035'
  outline: '#948e9f'
  outline-variant: '#494553'
  surface-tint: '#cebdff'
  primary: '#cebdff'
  on-primary: '#390094'
  primary-container: '#9d7bff'
  on-primary-container: '#320085'
  inverse-primary: '#6844c7'
  secondary: '#7bd0ff'
  on-secondary: '#00354a'
  secondary-container: '#00a6e0'
  on-secondary-container: '#00374d'
  tertiary: '#ccbdff'
  on-tertiary: '#350097'
  tertiary-container: '#997dff'
  on-tertiary-container: '#2f0088'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e8ddff'
  primary-fixed-dim: '#cebdff'
  on-primary-fixed: '#21005e'
  on-primary-fixed-variant: '#5028ae'
  secondary-fixed: '#c4e7ff'
  secondary-fixed-dim: '#7bd0ff'
  on-secondary-fixed: '#001e2c'
  on-secondary-fixed-variant: '#004c69'
  tertiary-fixed: '#e7deff'
  tertiary-fixed-dim: '#ccbdff'
  on-tertiary-fixed: '#1f0060'
  on-tertiary-fixed-variant: '#4d13c8'
  background: '#111317'
  on-background: '#e2e2e8'
  surface-variant: '#333539'
typography:
  display-hero:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.03em
  display-hero-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.03em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.02em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.015em
  title-editorial:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '500'
    lineHeight: 22px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  mono-code:
    fontFamily: JetBrains Mono
    fontSize: 12.5px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: -0.01em
  telemetry-sm:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  micro-label:
    fontFamily: JetBrains Mono
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.06em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-lg: 1.5rem
  margin: 1rem
  margin-md: 1.5rem
  margin-lg: 2rem
  space-3xs: 0.125rem
  space-2xs: 0.25rem
  space-xs: 0.375rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
  space-2xl: 2rem
  space-3xl: 3rem
---

## Brand & Style

This design system establishes an architectural, spatial, and editorial workspace environment tailored for advanced AI orchestration, technical modeling, and creative workflows. It is conceived for systems architects, AI engineers, and computational designers who demand extreme focus, structural clarity, and precision instrumentation.

The visual style synthesizes **Architectural Modernism** with **Disciplined Precision Instrumentation**. It relies on tactile matte surfaces, crisp structural boundaries, deliberate negative space, and calculated atmospheric luminosity. Rather than relying on decorative glassmorphism or saturated generic gradients, the interface behaves like an illuminated precision workstation: dark monolithic planes structured by razor-thin mechanical hairlines, anchored by high-contrast editorial typography and hyper-legible telemetry metadata.

## Colors

The palette operates on a high-order dark theme engineered for visual endurance during prolonged deep-focus sessions. Contrast is maintained strictly via value separation rather than excessive saturation.

- **Obsidian Plane (`#0B0C0E`)**: Deep foundational canvas void. Absorbs ambient light and grounds floating modular panes.
- **Graphite Plate (`#121418`)**: Primary surface plane for modular viewports, sideboards, and docked canvases.
- **Warm Charcoal (`#181B20`)**: Elevated structural surface for interactive floating panels, contextual dialogs, and inspect drawers.
- **Hairline Structural Dividers (`#232730`, `#2E3440`)**: Exact 1px perimeter boundaries providing physical separation without visual clutter.
- **Electric Lavender (`#9D7BFF`)**: Primary accent signifying live intelligence, active agent nodes, and key focal interactions.
- **Ultraviolet (`#7047EB`)**: Structural core for primary button states, deep focus rings, and selection fills.
- **Icy Blue (`#38BDF8`)**: Secondary signal accent strictly reserved for telemetry, streaming generation tokens, and spatial coordinate markers.
- **Warm Bone (`#F1F3F5`)**: High-contrast text foreground, calculated to avoid harsh pure white blinding while delivering crisp legibility against dark slate.
- **Muted Zinc (`#94A3B8`)**: Secondary and descriptive metadata layer, preserving hierarchy without diluting primary focus.

## Typography

Typography balances clean structural modernism with high-density monospaced data instrumentation.

- **Primary Matrix (`Plus Jakarta Sans`)**: Delivers an editorial, architectural clarity. Headlines employ tight tracking (`-0.03em`) for a composed, high-end editorial feel. Body typography maintains precise line heights for sustained reading in dense technical documents and agent logs.
- **Instrumentation Matrix (`JetBrains Mono`)**: Manages telemetry, coordinates, pipeline statuses, execution latencies, and parameter micro-labels. Micro-labels employ uppercase styling with positive tracking (`0.06em`) to guarantee absolute legibility at tiny scale.

## Layout & Spacing

The layout model is governed by a **Disciplined Spatial Grid** built on rigid 4px and 8px rhythmic increments. It functions as an integrated modular operating canvas rather than a series of loosely stacked web components.

- **Desktop (>= 1280px)**: 12-column variable or 3-pane architectural layout (Left Navigator: fixed 280px; Spatial Center Canvas: fluid flexible; Right Telemetry Inspector: fixed 360px). Gutter spacing is set to `1.5rem` (`gutter-lg`) with external margins pinned at `2rem` (`margin-lg`).
- **Tablet (768px - 1279px)**: Dual-pane layout where the Telemetry Inspector transitions into a sliding overlay drawer. Gutters collapse to `1rem` (`gutter`) and margins compress to `1.5rem` (`margin-md`).
- **Mobile (< 768px)**: Single stacked view. Auxiliary toolbars collapse into a floating tactile bottom bar. Margins settle at `1rem` (`margin`), maximizing active viewable screen area.
- **Structural Rhythm**: Internal component padding follows compact technical density: `space-sm` (8px) and `space-md` (12px) for interactive surfaces, preserving high data density without overcrowding.

## Elevation & Depth

Visual hierarchy is communicated through **Planar Architecture, Surface Density, and Focused Luminescence**. Traditional drop shadows and heavy generic blurs are replaced by matte surfaces framed by structural borders:

1. **Base Void (Level 0 - `#0B0C0E`)**: Canvas foundation. Zero elevation, matte finish.
2. **Structural Slabs (Level 1 - `#121418`)**: Modular workspaces and docked toolbars. Bounded by a crisp 1px hairline border (`#232730`). No shadow.
3. **Floating Inspect Surfaces (Level 2 - `#181B20`)**: Contextual popovers, command palettes, and detached floating inspector nodes. Framed by a 1px border (`#2E3440`) and an ambient, low-profile dark veil: `0 12px 32px -8px rgba(0, 0, 0, 0.65)`.
4. **Active Luminescence (Interactive Highlight)**: Focused input fields, active node selections, and triggered controls emit a disciplined inner boundary tint combined with a subtle atmospheric glow: `0 0 0 1px #9D7BFF, 0 0 20px -4px rgba(157, 123, 255, 0.25)`.

## Shapes

The design system enforces architectural geometries using the **Soft (`1`)** roundedness tier:

- **Micro Controls & Cells**: `rounded` (0.25rem / 4px) for micro-tags, table row highlights, and telemetry indicators.
- **Interactive Units**: `rounded` (0.25rem / 4px) to `rounded-lg` (0.5rem / 8px) for buttons, text inputs, and segmented mode switchers.
- **Structural Panes & Modals**: `rounded-lg` (0.5rem / 8px) to `rounded-xl` (0.75rem / 12px) for workspaces, floating drawers, and node containers.
- **Pill Exceptions**: Pure pill radiuses (`9999px`) are strictly reserved for live agent status capsules (e.g., "IDLE", "STREAMING", "COMPILING") to distinguish dynamic execution state from static architectural framing.

## Components

### Buttons
- **Primary**: Background `#7047EB`, text `#F1F3F5`, 1px solid `#9D7BFF` top border for hardware-machined edge reflection. Hover transitions to `#9D7BFF` with a controlled `0 0 16px -2px rgba(157, 123, 255, 0.35)` glow.
- **Secondary / Ghost**: Background `#181B20`, text `#F1F3F5`, 1px hairline `#232730`. Hover shifts background to `#232730` and border to `#2E3440`.
- **Tertiary / Action Link**: Background transparent, text `#94A3B8`. Hover shifts to `#F1F3F5` with mono typography.

### Input Fields & Search Bars
- Background `#121418`, border 1px solid `#232730`, text `#F1F3F5`, placeholder `#94A3B8`.
- Focus state instantly snaps border to `#9D7BFF` with an integrated hairline inner stroke and an ultra-subtle ambient glow. Inline trailing label displays monospaced shortcut triggers (e.g., `⌘K`) in `#94A3B8`.

### Chips & Telemetry Tags
- Compact height (22px-24px), font `telemetry-sm` (`JetBrains Mono`).
- Static tags: `#181B20` fill with `#232730` border, `#94A3B8` text.
- Live / Accent tags (e.g., Active Inference): `#181B20` fill, 1px solid `#38BDF8`, text `#38BDF8`, accompanied by an animated 4px solid pulse dot.

### Lists & Data Rows
- Zero-gap stacked layout separated by 1px horizontal hairline dividers (`#232730`).
- Hover state lights up row with `#181B20` at full width. Monospaced indicators stay pinned to right coordinates.

### Checkboxes & Toggle Switches
- Checkbox: 14px × 14px square, 2px border radius. Unchecked `#121418` with `#2E3440` border. Checked `#7047EB` with `#F1F3F5` check glyph.
- Architectural Switch: 32px × 18px horizontal rectangle with sharp interior 12px sliding square indicator (mechanical aesthetic), toggling between `#232730` (inactive) and `#9D7BFF` (active).

### Architectural Cards & Spatial Panes
- Background `#121418`, border 1px solid `#232730`, radius 8px (`rounded-lg`).
- Header partitioned by a solid 1px hairline border, featuring an integrated monospaced breadcrumb or coordinates tag on the top right.

### Command Palette & Model Nodes
- Palette anchored to center top canvas (`space-3xl` offset), framed with `#2E3440` and an atmospheric shadow.
- Node elements on canvas display subtle coordinate crosshairs (`+`) at the 4 perimeter corners, accentuating the computational CAD atmosphere.