# Redesign notes

Phase 1 (audit, read-only). Nothing in the app, rules, scoring or legal text has been changed. Items marked **verified** were checked in the repo on 2026-12-18; items marked **false** or **partly true** are source claims that did not hold.

## Verified facts

- The landing page (`public/index.html`, about 6 KB) carries the strict CSP in a `<meta>` tag. It has one script, `public/js/landing.js` (about 1 KB), and about 4 KB of CSS in `landing.css`.
- The landing page has a hero with a small sample register (four fictional students, AM and PM tick boxes, no behaviour), three audience cards and four fact blocks. There is no demo, no steps, no FAQ and no product illustrations.
- The menu button uses the Unicode glyph `☰`.
- `privacy.html` and `terms.html` have "(draft)" titles, a "Draft for legal review" card and an inline `style="max-width:46rem;padding-block:3rem"` on `<main>`. The privacy page ends with the bracketed placeholder "[Contact details for the platform operator to be added by the owner.]". Both pages have `noindex`.
- The landing footer reads "Privacy (draft) · Terms (draft)".
- `src/views/auth.js` has `CONSENT_VERSION = "draft-1"` and the consent label "privacy notice (draft)". Stored with each user's consent record, so it is not touched as a side effect.
- The Results podium and table use emoji medals (`scores.js`, `medal()` and `.pod-medal`). Nothing else in `src` or `public/*.html` uses emoji except the `☰` glyph.
- Light theme only: `color-scheme: light` in `tokens.css`, no `data-theme` rules.
- Fonts actually loaded: Plus Jakarta Sans and JetBrains Mono. **Young Serif is not loaded anywhere**, and the README mentions it only in text. The README line should be corrected.
- `sitemap.xml` lists only the home page. `lighthouserc.json` has empty assertions, so it passes whatever the score.
- The service worker cache is `termbook-shell-v2`. It must be bumped when landing or app assets change.
- `setupView` in `admin.js` still uses a pipe-delimited textarea for grade boundaries (`gradeLine`), one-per-line textareas for JSS and SS subjects and a pipe-delimited textarea for tutor and principal comment templates. The stored format is plain arrays and objects, which the builders can read and write unchanged.
- `onboardingView` is three stacked buttons ("I am registering a school", "I am a teacher joining my school", "I am a parent or student"). `waitingView` is a heading, a sentence and "Log out".
- A school admin waiting for verification can already set up classes and subjects ("You can set up classes and subjects meanwhile"), so the "Continue setting up" action in the brief is allowed by the app.
- There is no "last synced" value or pending-writes count in the data layer, so the connectivity indicator can show online or offline only.

## Source claims that were false or partly true

- "app.css has a compact override layer at lines 524 to 540": **partly true**. That layer exists now, but I added it myself in pull request #35 (compact layout). It is a tidy-up candidate because it overrides earlier padding and shadow rules.
- "README lists Young Serif": **true as text, but the font is not used** (see above).

## Not yet checked (needs the full audit pass in a browser)

- Screenshots at 320, 360, 375, 768, 1024 and 1440 px for each role, and the tap and second counts for taking a register and entering one student's scores.
- Lighthouse numbers for the landing page and login.
- Print preview of report cards, registers and score sheets on A4.
- Keyboard-only and screen-reader pass, and the offline reload tests.
- Score editor sheet behaviour when the phone keyboard opens.

## Proposed order of work

1. Landing page rebuild with the fictional demo, steps, role explorer, feature section, FAQ and closing call to action (CSP-safe, no inline styles).
2. Emoji medals to SVG badges, and the `☰` glyph to an SVG icon.
3. Legal pages: structure, key-points box, config-driven contact block and the inline style moved to a class. Wording and the draft labels are not changed.
4. Admin setup split into steps, with builders for grade boundaries, subjects, comments and weights (same stored format).
5. Onboarding and waiting screens.
6. Scores status filters and score import stepper.
7. Attendance and parent view polish, and illustrated empty states.
8. Dark theme with forced black-on-white report cards, if the owner wants it.
9. In-site help pages from the three guides, if the owner wants them.

## Deliberate non-changes

`firestore.rules`, scoring, ranking, grade boundaries, attendance logic, report-card building and layout, release rules, import validation, `CONSENT_VERSION`, the legal wording, hash routes and the offline strategy.
