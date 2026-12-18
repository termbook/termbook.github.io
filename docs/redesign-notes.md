# Termbook redesign notes

Branch: `redesign/design-content-ux`. This file records the audit (Phase 1), what was changed, what was deliberately left alone, and open questions for the owner.

## Phase 1: audit findings

### Baseline (before any change)
- `npm ci`, `npm test` (21 files, 103 tests), `npm run lint` and `npm run build` all pass on the unmodified repo.
- `npm run test:rules` needs the Firestore emulator (Java and `firebase-tools`). It was not run in this environment.
- Build output: `app` chunk 205 kB (71 kB gzip), SheetJS 429 kB (143 kB gzip), Firebase 571 kB (137 kB gzip). Firebase and SheetJS are already separate chunks.

### Source claims, checked against the repo
| Claim | Result |
|---|---|
| Landing page CSP is a `<meta>` tag with `style-src 'self'` and `script-src 'self'` | **True.** No inline styles or scripts allowed. |
| Privacy and terms pages carry "(draft)" titles, a "Draft for legal review" card and an inline `style=` on `<main>` | **True.** They have no CSP meta, but the inline style is moved into CSS anyway. |
| `CONSENT_VERSION = "draft-1"` in `src/views/auth.js`, consent label says "privacy notice (draft)" and cites NDPA 2023 | **True.** Not changed (legal and data decision). |
| `public/css/app.css` has a "compact" override layer | **True.** Starts at the `/* Compact: ... */` comment near line 524. It overrides earlier `.card`, `.panel`, `.stat`, `.kpi`, `.row-card`, `.btn` and `.tabs` rules. Merging it is a risky mechanical edit without visual regression tooling, so it is documented rather than merged (see "Not done"). |
| `privacy.html` has a bracketed placeholder for operator contact details | **True.** "[Contact details for the platform operator to be added by the owner.]" under "Your rights". Left in place. |
| `setupView` uses pipe-delimited textareas for grades and comment bands, and newline textareas for subjects | **True.** Grades: `lowest mark \| grade \| meaning \| remark`. Bands: `lowest percentage \| comment`. Subjects: one per line for JSS and SS. |
| `onboardingView` is three plain stacked buttons; `waitingView` is a static message | **True.** `waitingView` also has a `school` kind that is defined but not used by `main.js`. |
| Pending school admins can set up before verification | **True.** `overviewView` shows a banner saying so, and admins reach Setup. |
| README lists Young Serif as a font | **False.** `tokens.css` only loads Plus Jakarta Sans and JetBrains Mono. Young Serif is not used. The README line should be corrected by the owner. |
| Emoji used as UI | **Confirmed.** `src/views/scores.js` uses 🥇🥈🥉 in the results table and the podium. `public/index.html` uses the Unicode `☰` menu glyph. No other emoji found in `src/` or `public/*.html`. |
| Landing page is thin | **True.** Hero, three audience cards, four facts, footer; 4 kB of CSS. |

### Other observations
- The service worker (`termbook-shell-v2`) precaches the landing CSS and JS. New landing assets must be added to `SHELL` and the cache name bumped.
- Online/offline indicator (`#net`) only knows `navigator.onLine`. It does not expose a queued or last-synced state, so none is shown.
- `sitemap.xml` lists only `/`. `privacy.html` and `terms.html` are `noindex`, so they stay out of it.
- `README` and the docs say "published" (parents see results after the school publishes the term) and the owner's brief says "release". The app and docs are consistent with "publish". Not renamed.

### Not verifiable in this environment
Lighthouse runs, screen-reader passes, real-device low-end Android timing, and `npm run test:rules` (no emulator). Headless Chrome screenshots are taken where possible.

## Phase 3: what changed

**Landing page** (`public/index.html`, `css/landing.css`, `js/landing.js`; CSP unchanged, no inline styles or scripts)
- Hero keeps the headline; one primary CTA and a secondary Log in.
- Interactive sample with Register, Score sheet and Report card tabs (keyboard operable, `role=tablist`). It is labelled "Sample class. Fictional data. Not a live form". With JavaScript off, the tabs are hidden and the three panels stack, so it still reads. The score demo uses the app's default weights (10/10/10/70) and grade boundaries purely as an illustration; the app's scoring code is untouched.
- Trust strip, four-step stepper, role explorer, feature grid, "built for real conditions" (offline wording taken from `src/lib/firebase.js`: reads come from the device, writes queue and sync), privacy and roles section, FAQ (native `<details>`), closing CTA.
- SVG menu and close icons replace the Unicode glyph; active-section indicator; scroll reveals use `animation-timeline: view()` inside `@supports`, with reduced-motion off-switch.
- Added canonical-compatible Twitter tags and `SoftwareApplication` JSON-LD (price 0).
- Landing JS is about 4 kB unminified.
- Service worker cache bumped to `termbook-shell-v3` and `/js/theme.js` added to the precache.

**Legal pages**: "Key points" box on each (only statements the existing text already makes); inline `style=` moved into a `.legal` class in `base.css`. "(draft)" labels, the "Draft for legal review" banner, `CONSENT_VERSION = "draft-1"` and the consent wording are **unchanged**. No compliance claim added.

**App**
- Emoji medals replaced by CSS rank badges with an accessible "1st place" label (`scores.js`; the one test that looked for the emoji now checks for the rank).
- `empty()` takes an optional icon name and shows a tinted icon badge.
- Setup, Scoring card: live weight balance bar (shows whether the four marks total 100) and live grade-chip preview under the grade textarea. Presentation only: validation, parsing and the stored format are unchanged.
- Opt-in dark theme: toggle in the top bar, saved in `localStorage`, light stays default. `.rc`, `.report` and `#print-area` are forced to black on white on screen and in print.

## Deliberately not changed
Scoring, ranking, grade logic, attendance, report-card builder and print layout, release rules, import validation, `firestore.rules`, `CONSENT_VERSION`, hash routes, role navigation.

## Not done (for a follow-up or owner decision)
- Setup stepper, full grade-boundary row builder, subject chip picker and comment-band builder (the textarea formats are still the source of truth; only the previews above were added).
- Onboarding role cards, waiting-screen status steps, attendance sticky progress and undo, scores status filter pills, score-import stepper, parent-home reshuffle, per-role "today" home, progress chart table toggles, reduced-motion feedback animations.
- Merging the compact override layer in `app.css` (risky without visual regression tests).
- In-site help pages from `docs/`, expanded sitemap, tightened Lighthouse thresholds.
- Lighthouse, screen-reader, real-device and timing comparisons; `npm run test:rules` (no emulator here). Headless Chrome screenshots of the landing page at 360 and 1280 px were checked by eye and showed no CSP errors.

## Open questions (defaults used)
1. Dark theme: added behind a toggle, light default.
2. Guides as in-site pages: not done.
3. Legal wording and a support email: still pending; contact placeholder left in `privacy.html`.
4. Screenshots or logos: none used.
5. "Publish" vs "Release": the app and docs say "publish", the README says "released". Left as is.
6. Other report-card layouts: untouched.
7. Pending admins already can set up before verification (the app allows it).
8. Young Serif: not loaded anywhere; the README line should be corrected.
