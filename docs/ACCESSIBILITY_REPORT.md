# Accessibility report

Target: WCAG 2.2 AA. This is an engineering audit, not an accessibility certification.

## Implemented

- A keyboard-visible skip link targets the main content on marketing and product routes.
- Focus-visible outlines remain high contrast across themes.
- The invalid nested Planner control was replaced with adjacent named buttons.
- Global search, location inputs, dates, activity selection, composer and destructive conversation controls have accessible names.
- Dynamic chat content retains an `aria-live` region; status and missing-data messages use text as well as color.
- OS reduced motion and a persisted in-product preference disable nonessential transition/animation duration.
- Mobile horizontal overflow was removed at 390px and 320px; primary controls retain practical touch dimensions.
- Charts keep textual headings, summaries, units and surrounding data views rather than relying on graphics alone.

## Manual checks

Rendered route inspection covered landing, dashboard, globe, analytics, planner, records, Copilot, About, Privacy and Terms. Keyboard checks covered initial skip-link focus, search/menu controls and logical task navigation. Responsive checks covered 1440, 1280, 768, 390 and 320px widths. No unnamed buttons or images without `alt` were detected in the inspected dashboard DOM.

## Remaining risk

No full screen-reader matrix or automated axe run was available. Canvas/WebGL content depends on the accessible 2D/location alternatives. Color contrast was reviewed visually and through token selection, but should receive independent instrumentation before commercial certification. WCAG references: https://www.w3.org/TR/WCAG22/

