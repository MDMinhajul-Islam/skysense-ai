# SkySense AI design system

## Foundations

Tokens live in `frontend/app/globals.css`. The final release layer defines light/dark canvas, surface, ink, muted, line, semantic colors, restrained 3–9px radii, and low-elevation shadows. Spacing follows a practical 4px base with denser 8–16px controls and 24–48px content grouping.

## Composition

- Landing: editorial split composition with a live provider-backed preview and a compact evidence band.
- Product shell: stable desktop rail, compact top bar, mobile drawer and five-item task navigation.
- Dashboard: weather scene first, flat measurement band second, then hourly/forecast and contextual analysis.
- Data workspaces: tables and chart regions use lines and alignment instead of nested decorative cards.
- Copilot: conversation is the primary mobile surface; history and context follow it.

## Components and states

Buttons have visible focus, text/icon names, at least 42px default height, and explicit disabled states. Badges are compact rectangles reserved for provider, mode and status disclosure. Surfaces group related information only. Loading skeletons, retryable errors, unavailable values, empty states and provider provenance remain part of the component contract.

Theme (`system`, `light`, `dark`), measurement unit and reduced-motion choices persist in local storage. The shell exposes them in a real Preferences menu; the unimplemented notification placeholder was removed.

## Responsive rules

Desktop retains contextual breadth; tablet collapses the fixed navigation and major grids; mobile prioritizes a single task flow. Marketing navigation is hidden below 860px, mobile CTA text remains visible at 320px, records summaries compress into a 3-column band, and Copilot places the chat/composer before configuration. Horizontal page overflow is a release blocker.

