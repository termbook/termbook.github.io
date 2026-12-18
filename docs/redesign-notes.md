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
