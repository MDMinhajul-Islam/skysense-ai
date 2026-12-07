# Performance report

## Release approach

The landing weather scene, 3D Earth and map remain dynamically loaded; system font stacks eliminate third-party font requests. React Query reuses weather responses, the backend provides Redis response caching and distributed rate limiting, and reduced-motion preference suppresses nonessential animation. The product retains WebGL/2D fallbacks rather than removing meaningful functionality for a score.

## Measured environment and limitations

Measurements were taken against the local production Docker image on Windows with a Chromium-based browser. Five warm localhost HTTP samples produced a 12.3ms median for `/` (8.9–57.3ms range, including the first sample) and 15.5ms median for `/dashboard` (14.2–30.2ms range). These measure server response only, not rendering. Browser QA found 261 DOM nodes on the landing route and no horizontal overflow at inspected widths. Browser instrumentation in the available in-app session did not expose the Performance API or Lighthouse. Therefore LCP, INP and CLS are **not claimed**. The production image compiled and prerendered all 14 routes successfully.

Core Web Vitals targets used for future field validation are LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 at the 75th percentile: https://web.dev/articles/vitals

## Follow-up

Run Lighthouse and real-user monitoring on the eventual production origin, profile lower-tier Android GPU behavior, and set bundle budgets before commercial launch. Do not interpret localhost response time as field experience.

