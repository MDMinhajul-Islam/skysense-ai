# SkySense AI brand guidelines

## Idea

**Atmospheric Intelligence** combines the calm authority of environmental science with the cadence of editorial publishing. The interface should feel measured, source-aware and useful—not futuristic for its own sake.

## Identity

The SkySense mark is an original four-line atmospheric horizon: three pressure/sky contours resolving into a stable horizon. It is drawn as code-native SVG in `frontend/components/brand-mark.tsx`; favicon, standard PWA and maskable PWA variants use the same geometry. The wordmark uses “SkySense” as the primary name and a quieter cyan “AI” qualifier.

Do not place the mark inside gradients, add glow, distort it, or substitute generic weather clip-art. Maintain clear space equal to half the mark width.

## Color

The core light canvas is warm cloud (`#f2f1ec`) with atmospheric ink (`#102024`). The dark canvas is night atmosphere (`#0b171a`) with cloud white (`#f0f1eb`). Cyan is a functional focus/data accent, not a decorative wash.

Semantic color is reserved for meaning: teal/green for success and acceptable conditions, ochre for heat/caution, red for errors and severe caution, cyan for cold/wind/data focus, and neutral ink for unavailable or uncertain data. Every status also has text or icon support; color is never the only signal.

## Type and numerals

The product uses installed, redistributable system stacks and makes no external font request. Editorial display text uses `ui-serif`, Iowan Old Style, Charter and Georgia fallbacks. Interface text uses Aptos, Segoe UI, Inter and system sans-serif fallbacks. Weather measurements should use tabular numerals where dense alignment matters. Large display type belongs on the landing hero and a few major section openings—not every route.

## Icons, motion and visualization

Lucide icons are used at a consistent optical size for actions and weather concepts. Sparkle imagery is excluded. Motion communicates navigation, live weather and data transitions; it must stop when OS reduced-motion or the persisted Reduce motion preference is active. Visualization must be derived from provider data, clearly estimated where appropriate, remain readable without WebGL, and never imply radar or satellite data that is not present.

