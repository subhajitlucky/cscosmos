# CSCosmos live page review · 28 December 2026

The local production build has 253 topics across eight domains. Of these, 56 visualizer engines and three curriculum modules are live. The remaining 194 entries open planned topic pages.

## Discovery and navigation

- All 59 live entries have distinct summaries. Search on `/topics` matches concepts in those summaries. The live filter combines with domain, time and difficulty filters.
- Browser Internals and the shared visualizer router use public domain paths for navigation. The short server routes still redirect.
- JavaScript’s old data types path and Python’s duplicate learning index remain reachable. Their canonical links point to the primary pages. Neither alias appears in the sitemap.
- The offline page and the shared mock interview report declare `noindex` and are excluded from the sitemap. DBMS and operating systems practice titles include problem numbers.

## Verification

Run `npm run test:e2e` for a production build and Chromium tests. The live route list comes from `src/data/topics.ts`. The suite includes serious and critical axe checks in both themes and 390px checks for overflow, one main landmark and one primary heading at every live topic root.

Run `npm run start` after building, then `npm run sitemap:check` in a second terminal with the same port. The checker makes requests only to the local server. It checks rendered HTML for errors, duplicate titles, canonical URLs, noindex tags and heading counts, then checks additional internal link paths. The final pass covered 5,108 sitemap pages and 1,555 additional internal paths with zero reported issues. These checks exclude actions, query-specific states, fragment targets and external destinations.

An additional Chromium pass at 320px covered the catalog and all 59 live topic roots. Eleven topics initially overflowed. After the responsive changes all 60 pages fit, with one primary heading, the expected canonical URL and no uncaught page errors. The load balancing diagram can scroll within its own panel.

This review used the local production build. It does not establish production deployment status, full WCAG conformance or the accuracy of every lesson.
