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

## Second pass (everything else that was practical)
- **Setup** is now six tabs (School, Classes, Term, Grading, Report card, Records), each saving on its own. Grade boundaries use a row builder (mark, grade, meaning, remark) with an "Use Oyo State defaults" button and the live chip preview. Subjects use removable chips with a quick-add box and common Nigerian subject suggestions. Tutor and principal comment bands use `[from %] [comment]` rows. All of these read and write the exact same one-line-per-row text as before (`lineBuilder` and `chipPicker` expose a `value` like a textarea), so saving, validation and stored data are unchanged. Covered by `tests/builders.test.js`.
- **Onboarding**: three icon cards with one-line subtitles. **Waiting screen**: a three-step status for pending teachers ("Account created, Waiting for approval, Full access").
- **Attendance**: "Mark all present", sticky "N of M students marked", and an Undo toast after All AM, All PM, Mark all present and Clear day. The weekly and term tabs already gave the weekly summary.
- **Scores**: status filter pills (All, Not scored, Partial, Complete) with counts; when a typed mark is above the maximum the app still caps it (existing behaviour, unchanged) but now says so in a message instead of doing it silently.
- **Score import**: step indicator (Download template, Upload file, Preview, Confirm) at the top of the preview dialog.
- **Parent**: the child header shows how many report cards have been released.
- **Admin overview**: setup checklist (classes and subjects, term start date, students, approved teachers) and a pending-approvals note.
- **Offline label** in the top bar now reads "Offline: saved on device".
- **Help pages**: `scripts/build-help.mjs` renders the three guides to `public/help/` (run automatically before `npm run build`), linked from the landing footer and listed in `sitemap.xml`. Same CSP as the landing page.
- **Lighthouse**: warning-level thresholds added (they report, they do not fail CI).
- **Tests**: 110 now pass (new: builders, landing demo behaviour, strict-CSP check on the landing HTML).

## Still not done, and why
- Merging the compact override layer in `app.css`: needs visual regression testing I cannot run here; the rule order is documented above.
- Step indicator inside the admin and teacher registration forms: each is a single-page form, so a stepper would misstate progress.
- Teacher "today" home, progress-chart table toggles (charts already have "Show the numbers"), skeleton and optimistic-update changes, View Transitions, tick and ring feedback animations.
- Real-device checks, Lighthouse runs, screen-reader pass, tap and second timing, `npm run test:rules`.

## Open questions (defaults used)
1. Dark theme: added behind a toggle, light default.
2. Guides as in-site pages: done (generated from `docs/`).
3. Legal wording and a support email: still pending; contact placeholder left in `privacy.html`.
4. Screenshots or logos: none used.
5. "Publish" vs "Release": the app and docs say "publish", the README says "released". Left as is.
6. Other report-card layouts: untouched.
7. Pending admins already can set up before verification (the app allows it).
8. Young Serif: not loaded anywhere; the README line should be corrected.

## Third pass (owner decisions applied)
- **Privacy and terms approved by the owner.** Removed every "(draft)" label (landing footer and link, page titles), the "Draft for legal review" banner and the "(draft)" in the consent label. Support email `techbasengr@gmail.com` now fills the contact placeholder in the privacy notice. `CONSENT_VERSION` moved from `"draft-1"` to `"v1"` because the consent wording changed; it is only stored with new sign-ups and never compared, so existing records are unaffected.
- **Wording:** "publish" is the one term (README now says "publishes the term"). README font line corrected to Plus Jakarta Sans and JetBrains Mono.
- **Teacher "Today" screen** (`#/teacher`, first teacher nav item): date, school, session and term; the class register for class teachers; report cards for class teachers; the teacher's subjects with a link to Scores. It reads only the teacher's own profile, so no new data access.
- **Feedback animations** (CSS only, reduced-motion aware): rings sweep in, a tick pops on success toasts, the weight bar eases.
- **Compact override layer in `app.css`: still not merged.** It needs before and after screenshots of logged-in screens, which cannot be produced without a Firebase backend here. Pending, with the rule order documented above.

## Fourth pass: admission numbers and parent codes
- **Students page, admin and owner:** new "Admission numbers and codes" button. "Generate" gives every *current* student (active, not removed) a new random `YYYY/NNNNN` admission number, checked against every student record (including former and removed ones) so nothing can clash, and creates a parent access code for any student without an active one (existing active codes are kept). It then downloads a CSV (name, class, arm, admission no., code). "Download current list" exports the numbers and codes without changing anything.
- Record ids do not change, so scores, attendance and already-linked parents keep working. Old admission numbers stop working for linking *new* parents. Each change is written to the audit log.
- **Visible to the class teacher:** the student dialog shows admission number and code (read only) for students in the teacher's own class. Subject teachers cannot see codes. Admin and owner can also create, replace and revoke, as before.
- **`firestore.rules` changed on owner request:** `accessCodes` read is now allowed for the class teacher of that student's class (write stays admin/owner only). Parents still cannot read codes. New rules test added in `tests/rules.test.js`; the emulator could not be downloaded in this environment, so **run `npm run test:rules` before merging**. Deploy the rules after merging (`firebase deploy --only firestore:rules`) or the class-teacher view will show "No active code".
- Not run against live data: this environment has no access to your Firebase project. The tool runs in the app, by the admin, after deployment.

## Fifth pass: phone polish and CSS merge
- Merged the "compact" override layer into the base rules in `app.css` (computed styles compared before and after on a probe page at 390px and 1100px: no differences except the intended fix below). Removed the 900-959px rule that dropped bottom padding while the tab bar was still showing.
- Cards and panels no longer get a stray 24px gap above their first heading.
- Attendance: AM/PM switches carry visible labels, rings sit side by side, date picker gets its own full-width row (month no longer truncated), rings and progress hide on weekends and holidays, "Today" shows only when another day is open.
- Scores: filter card is sticky only on wider screens; status pills scroll in one row; "Saved" chip sits in the picker corner.
- Students: filters use two columns on phones; the bulk-action bar appears only when someone is ticked.
- Reports: selects share a row.

## Sixth pass: import daily attendance from the older app
- Old app: "Export daily marks" button on its Term tab downloads one row per student per registered day (Date, Name, Gender, AM, PM, Note), with holidays as HOLIDAY rows.
- Termbook: Attendance, Term tab, admin only, "Import daily marks". Students are matched by name inside the chosen class; days that already hold marks are never overwritten; weekends and dates outside the term are skipped; holidays are added only if missing; parents' per-student records are synced like a normal register save.

## Seventh pass: Term attendance matches the older app
- Term tab shows "present / opened" counts with the percentage, a "Times school opened" tile, a Whole class table (Males, Females, Grand total) and the same CSV columns (Times present, Times school opened, Percent, plus total rows). Weekly CSV uses Points, Max, Percent.

## Eighth pass: light only, sitemap
- Owner decided on a light-only app. The dark theme toggle, its saved setting script (`public/js/theme.js`) and the dark colour rules in `tokens.css` were removed. Report cards and printing are unchanged. A saved "dark" setting in a browser is now ignored.
- `sitemap.xml` now lists the help pages as well as the home page (an earlier note said it did, but it did not).
- Service worker cache bumped to `termbook-shell-v5`.
