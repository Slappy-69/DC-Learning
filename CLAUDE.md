# Working in this repository

This repository holds the concept-design energy strategy tool for data centre campuses (`energy-strategy-tool/`). These notes are for Claude sessions that pick the work up. They apply to every session, whoever starts it.

## Start here

Read these before doing anything, in this order:

1. `energy-strategy-tool/STATUS.md`: where things stand, branches, checks, open items.
2. `energy-strategy-tool/docs/BUILD-PLAN.md`: the agreed changes as work packages, in order, each with the brief sections, the questions to ask the owner first, the acceptance tests and the user-guide chapters and mock-ups that show the agreed design.
3. `energy-strategy-tool/brief-v2/BRIEF.md` (revision 5): the specification. Everything the owner's walkthrough of 2026-10-21 changed is marked "(walkthrough, 2026-10-21)", with "as built" notes where the code still follows an earlier rule. Read it with `OPEN-QUESTIONS.md`, `ASSUMPTIONS.md` and `CHANGELOG.md` in the same folder.
4. `energy-strategy-tool/docs/walkthrough-decisions-2026-10-21.md`: the owner's decision log. Where anything disagrees with it, the log is newer; ask the owner.
5. `energy-strategy-tool/docs/KNOWN-ISSUES.md`: defects found in the built engine. Known issues 1 to 34, 36 and 37 are resolved; 35 and 38 are open; 39 and 40 are fixed (realism rebuild); 41 to 77 are open (45 to 48 found by the visual review of 2026-11-13; 49 to 77 by the numbers audit and the realism review of 2026-11-14, in `verification/`; work package 41 fixes the wrong statements and the screens that disagree, and comes first; its part 1, 45 to 48, 51, 54 to 59, 73 and 76, is fixed and merged (2026-11-23); part 2, 49, 50, 52 and 53, waits for OPEN-QUESTIONS 285 to 288). Add new ones there, each with the owner's decision.
6. `energy-strategy-tool/app/BUILD-NOTES.md`: architecture, every default with its label, decisions and test runs.
7. The user guide, `energy-strategy-tool/docs/user-guide/`: how every number is worked out (Part IV), the defaults checked against published sources (chapter 50), and drawings of the agreed screens (`mock/*.html`).

9. The detailed map (2026-11-12, OPEN-QUESTIONS 260): `app/tools/make-map-detail.mjs` makes `app/src/data/europe-detail.js` from downloads listed in the tool; `app/BUILD-NOTES.md`, "Detailed map".

8. `energy-strategy-tool/docs/REALISM-REBUILD-2026-11-11.md`: the realism rebuild of 2026-11-11 (buildings start when powered, buildability tiers, the ranking in groups, the plan check, country rules). Merged into `main` on 2026-11-12 with the owner's yes. Its decisions are Claude's under the owner's carte blanche (OPEN-QUESTIONS 247 to 255), each reversible; one run setting turns it off, and the earlier tests run with it off (`tests/test-env.mjs`).

**Development restarted on 2026-10-22.** Every package in the build plan (0 to 34, and 3b) is built and merged into `main` with the owner's yes (0 to 15 on 2026-10-24, 16 to 18 on 2026-10-25, 19 to 21 on 2026-11-02, 22 and 23 on 2026-11-06, 24 to 33 on 2026-11-08, 34 (the realism rebuild) on 2026-11-12, 41 part 1 on 2026-11-23, 37 to 40 (the visual rework) on 2026-12-09, and 36, 41 part 2, 42, 43 and 44 with version 1.0 on 2026-12-12); the Site tab came out of Beta on 2026-12-14 (OPEN-QUESTIONS 305); `STATUS.md` has the state, the open decisions and what is waiting for the owner. Build further only when the owner asks, and follow the build plan and `STATUS.md` unless the owner says otherwise.

## Working with the owner

- The owner is a data centre engineer, not a software specialist. Explain GitHub and software terms in plain words. Write in British English, in plain words and short sentences.
- Ask **one question per message**. When a decision is needed, give the options and what each would mean, then wait. Never assume an answer to an open question (`OPEN-QUESTIONS.md` 19–35 have no default on purpose). Record each answer, with its date, in `OPEN-QUESTIONS.md` and the brief.
- Within an agreed work package, work on without check-ins between steps; stop for decisions that are hard to reverse.
- Before an expensive step, such as a long verification, say so: the owner's usage is limited and they may want to pause.

## Rules for the work

- **Branches.** Work on a `feature/<short-name>` branch and push it as the work goes. Never merge into `main` or change repository settings without the owner's yes.
- **Verification.** Builder: Claude Opus. Reviewer: Claude Sonnet (the owner, 2026-12-09: "Just do sonnet reviews instead of opus"; reviews before that date were by Claude Opus). Verifier: Claude Haiku. (The realism rebuild had no Haiku or Opus round: `verification/realism-rebuild/`.) After every three Haiku checks, one Sonnet review. Reports go in `energy-strategy-tool/verification/<slice>/`, with a line in `verification/HISTORY.md`.
- **Defaults.** Every default has a source record (brief §18). Until it is researched it stays labelled "indicative — unverified" (on 2026-11-11, with the realism rebuild on, 589 of 644 records are; 55 carry a source and the label "sourced — not independently checked"); once researched it carries its source, year, link and access date, or the label "judgement" with a reason. Never present an indicative value as verified. Every value the engineer did not enter is flagged on each option that uses it, with its source.
- **Flag, never enforce** (brief §2, principle 5): a breached constraint raises a flag. It never hides, demotes or resizes an option.
- **One ledger.** LCOE, NPV and every cost breakdown come from the same yearly cash-flow ledger.
- **Energy only** (owner, 2026-12-15; OPEN-QUESTIONS 314): the money side covers the power and energy supply only, as headline figures. No building costs; the site layout is not joined to the costs. The grid cable route from the point of connection and the gas connection pipe come out too (owner, 2026-12-15: "just actually remove them again", after first keeping them); not yet in the app: work package 47, built on its own branch `feature/no-route-costs`, not merged. The tool is not a financial study.
- **Offline.** The Windows program must make no network connection (packaging check D12 traces every process). Data is prepared at each release and bundled.
- **Site tab.** Shown by default, with no Beta label, since 2026-12-14 (owner, 2026-12-12: "move the site tab out of beta"; OPEN-QUESTIONS 305). It is space planning only: it changes no score, rank, cost, PDF page or ground-solar land. The site-fit penalty and the site-fit ranking inputs stay Beta controls, off by default. The tab row (and so the Site tab) appears only once a run has finished.
- **Records.** Update `STATUS.md` after every completed step; `app/BUILD-NOTES.md` for defaults, decisions and test runs; the user guide when a feature is built (`docs/user-guide/README.md` says how).
- After changing the app, copy `app/dist/energy-tool-single-file.html` over `energy-strategy-tool/energy-tool-single-file.html`.
- **Phone version: dropped** (owner, "Drop the phone build I don't care" (2026-11-12, 09:48 local); OPEN-QUESTIONS 256). The page at the private Claude link in `STATUS.md` (version 8, 2026-10-30) stays as it is. Do not republish it unless the owner asks. The hosted build (`app/dist/energy-tool-hosted.html`) and its browser checks stay.

## Commands

Needs Node.js 22.

```
cd energy-strategy-tool/app
npm ci
npm run build          # dist/, including energy-tool-single-file.html (build first: test 14 reads dist/)
npm test               # Node suite
npm run test:browser   # Playwright + axe (needs Chromium). GitHub's runner draws with DejaVu Sans, which is wider: check phone-width layouts with it
```

Packaging (installable web app and the Windows program) is in `energy-strategy-tool/packaging/README.md`. The user guide's own tools are in `energy-strategy-tool/docs/user-guide/README.md`.

## GitHub from a Claude session

- Git works only when the repository is attached to the session with push access. The `gh` command does not work in these sessions.
- The checks run on GitHub: `.github/workflows/ci.yml` (Node tests, build, installable web app tests and browser tests) on every push to `main` or a `feature/` branch and on pull requests; `desktop.yml` (the Windows program) when `energy-strategy-tool/packaging/` changes, on a `v*` tag, or by hand.
- Check results can be read from the public GitHub API, for example `https://api.github.com/repos/Slappy-69/DC-Learning/actions/runs`.
