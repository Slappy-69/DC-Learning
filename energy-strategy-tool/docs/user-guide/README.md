# User guide: Data Centre Energy Strategy Tool

The user guide and technical reference for the tool, written on 2026-10-21. It describes the tool **as agreed in the owner's walkthrough of 2026-10-21** and labels everything:

- **Built**: in the current program (engine 0.2.0-site, `main` at commit 441635e). Screenshots are of this version.
- **Agreed, not built yet**: decided in the walkthrough. Pictures of these screens are mock-ups with a striped "MOCK-UP" banner; their layout and wording are illustrative.
- **Open**: not settled. Chapter 56 lists them; `../../brief-v2/OPEN-QUESTIONS.md` holds them as questions for the owner.

It comes in two editions with the same content: an EPUB for Kindle and other e-readers, and an A4 PDF. Neither is stored here; build them with the commands below (about a minute).

## What is where

| Folder | Contents |
|---|---|
| `src/` | The text: chapter Markdown in reading order (`00-front.md` … `08-appx-countries.md`), `metadata.yaml` |
| `src/img/` | The 46 figures: `s*` screenshots of the program, `m*` mock-ups of agreed screens, `d*` diagrams (256-colour PNG) |
| `mock/` | The mock-ups as HTML pages (open one in a browser to see an agreed screen); drawn by `tools/make_mocks.py` |
| `diag/` | The diagrams as HTML pages; drawn by `tools/make_diagrams.py` |
| `data/` | The full T1 example run of 2026-10-21 exported from the engine, and the defaults registry, country data and exchange rates. Every worked example in the guide comes from these files |
| `tools/` | The scripts that build the books and regenerate the figures, appendices and data |
| `build/`, `out/` | Made by the tools; not stored in the repository |

## Build the books

Needs Python 3 with `weasyprint`, `beautifulsoup4`, `Pillow` and `playwright` (with Chromium), pandoc 3, Node and npm, and the Inter font installed for the cover and figures. Optional: Java with EPUBCheck, and qpdf.

```
cd energy-strategy-tool/docs/user-guide/tools
python3 build_epub.py     # out/Data-Centre-Energy-Strategy-Tool-User-Guide.epub
python3 build_pdf.py      # out/Data-Centre-Energy-Strategy-Tool-User-Guide.pdf (fetches the fonts once)
```

Check the EPUB with EPUBCheck (`java -jar epubcheck.jar out/*.epub`, expect no errors) and look at chapter pages the way a small e-reader shows them with `python3 render_epub.py ch005.xhtml`. Rebuilding on 2026-10-22 gave an EPUB with no EPUBCheck messages and a 171-page PDF.

## Keep the guide in step with the program

When a work package of `../BUILD-PLAN.md` is built:

1. In the chapters it touches, change "Agreed, not built yet" to "Built" and describe what the program now does.
2. Replace its mock-up with a screenshot: capture with `tools/screenshots/shot_real.py` (build the app first), cut with `tools/screenshots/crop.py`, and point the chapter at the new `s*` figure. Delete the mock-up when nothing uses it.
3. Update the status table in chapter 56 and the findings in chapter 54.
4. If defaults changed, export the registry again and regenerate the appendices: `node dump-registry.mjs` then `python3 make_appendices.py`.
5. If worked examples changed, export the T1 run again (`node export-run.mjs`, `node export-temps.mjs`), compare it with the files in `data/`, and update the numbers in the text and the diagrams (`python3 make_diagrams.py`, then `python3 shot_diagrams.py`).
6. Rebuild the books only when the owner asks.

Each script says at the top what it reads and writes. On 2026-10-22 every script was run from this folder against `main` (commit 441635e) and reproduced the stored files exactly; the only difference was the run time recorded in `data/t1-scoring.json`.

## Not in the guide yet: the realism rebuild (2026-11-11)

The realism rebuild is in `main` since 2026-11-12. The guide still describes the tool without it. What it changes for an engineer is in `../REALISM-REBUILD-2026-11-11.md`. These parts of the guide need new text and pictures: how an option's buildings get their dates; the late-start highlight; the consent step and the lead times of 2026; the buildability tiers and their tests; the ranking in groups; the cards (strategies, "Step down", "Stands on its own"); the plan check; the country rules for data centres; the new inputs (latest acceptable start, gas network capacity, distance to a protected nature site, the two ticks per nearby plant); and the run setting "Realism rebuild". Appendices: export the registry again (step 4), since 16 defaults were added and 5 lead times changed.

## Text only so far: street packs and the input pages' pictures (2026-12-22)

Chapter 3 has the words (OPEN-QUESTIONS 372 and 373). The screenshots of the input pages and the map are older than both and need taking again.

## Not in the guide yet: the detailed map (2026-11-12)

In `main` since 2026-11-12 (OPEN-QUESTIONS 260). The guide's chapter on the location needs new pictures and text: the layers and their sources (Natural Earth, GeoNames, the 2022 ENTSO-E map extract with schematic positions), moving and zooming, the full-screen map, the distance rings and the nearest town and substation.

## The visual rework (2026-12-07 to 09, branch `feature/visual-rework`, merged into `main` on 2026-12-09)

Work package 37 is in the guide: chapter 3 (steps 2 to 4: the unverified ring, the Run button, the verdict, the map card and Run details), chapter 4 (the top bar and the results area) and chapter 26 (the phasing chart), with a new screenshot, `s01-results-first-screen.png` (in place of the header strip's), and `s18-dispatch-phasing.png` taken again, both taken with the app's own Playwright and saved with `tools/common.py`'s `save_figure`. `tools/screenshots/shot_real.py` and `crop.py` follow the new screens; the boxes of `s19` and `s20` need checking before they are cut again, since the phasing chart above them changed height.

Work package 38 (in part) is in chapter 22 (the cards) and chapter 26 (the hourly dispatch and the energy balance), with `s27-top5-cards.png` (new, in place of the mock-up `m06-top5.png`, deleted since nothing used it; `mock/m06-top5.html` is kept until package 40 updates the mock-ups) and `s19-dispatch-hourly.png` and `s20-dispatch-balance.png` taken again the same way. Item 5 (the options table in compact rows, 8 December 2026) is in chapter 22, with `s13-options.png` taken again the same way (from the table's tool row to its twelfth row). Item 6 (the option detail as a panel, 8 December 2026) is in chapter 23, with `s14-detail-a.png` (the panel as it opens over the results column), `s15-detail-b.png` (the whole detail, every fold closed) and `s16-detail-c.png` (the Sizing and All flags folds open), all three taken again the same way from the T1 leader at 1440 px wide.

Work package 39 (2026-12-09) is in chapter 22 (the plan check, above the options table; the "not adequate" words in a compact row), chapter 24 (the trade-off chart), chapter 25 (Compare) and chapter 27 (the tornado, breakevens and Monte Carlo), with three new screenshots, `s28-plan-check.png`, `s29-compare.png` and `s30-uncertainty.png`, and three taken again, `s17-tradeoffs.png`, `s21-sensitivity.png` and `s26-breakevens.png`. The mock-ups `m07-compare.png` and `m08-tornado.png` are replaced by screenshots and deleted; `mock/m07-compare.html` and `mock/m08-tornado.html` were kept until package 40 (deleted then, see below). The screenshots were taken with a short Playwright script at 1440 × 900 (light) from the built single-file page and saved as 256-colour PNG with Pillow, as the others.

Work package 40 (2026-12-09) is in chapter 3 (the inputs column, the Settings button and the full-screen map), chapter 14 (the currency now in Settings), chapter 29 (the PDF in the screens' colours and marks, its new phasing figure), chapter 30 (the Settings panel, renamed from "General settings") and chapter 56, with two new figures, `s31-settings.png` (a screenshot) and `s32-pdf-phasing.png` (page 4 of the T1 report, rendered with pdftoppm at 110 dpi). With it the remaining mock-ups of the visual rework went: the images `m09-pdf.png`, `m10-settings.png` and `m11-tradeoff.png` and the pages `mock/m06-top5.html` to `mock/m11-tradeoff.html`, with their part of `tools/make_mocks.py` (the guide shows screenshots of what is built). `m01` to `m05` stay: they show agreed input screens drawn before the build.

## The Site tab as one page (2026-12-21, branch `feature/site-one-page`, not merged)

In the text of chapters 28 (one page, six views, roads as one network, large campuses), 3a, 4, 4a and 56 (status), and `view.site.smallMultiples` taken out of `data/registry.json` and the registry appendix. Chapter 28 no longer shows `s22-site-plan.png`, `s23-site-fit-a.png`, `s23-site-fit-b.png` or `s24-site-multiples.png` (the removed screens). The files are kept: `tools/screenshots/shot_real.py` and `crop.py` still make them and need changing. No new screenshots of the Site tab yet.

## Fonts and data

The PDF uses Source Serif 4, Inter and JetBrains Mono, all under the SIL Open Font Licence, fetched from npm into `build/fonts`. The data files are outputs of the tool's own engine; the country data in them are the program's synthetic calibration targets, labelled indicative and unverified.

## Work package 36: equipment classes (2026-12-09, branch `feature/packages-36-42`, not merged)

In the text of chapters 8 (the classes and their figures), 20 (the new choice values and section 8, Equipment), 23 (the Equipment fold of the option detail), 29 (the leader's equipment in section 8 of the PDF), 50 (the figures against their sources) and 56 (status). No new screenshots. The registry appendices were last regenerated with work package 20 and are not regenerated here: `node dump-registry.mjs` and `python3 make_appendices.py` would bring in every default changed since (packages 24 to 36 and the realism rebuild).

## Work package 42: runs only when asked (2026-12-09, branch `feature/packages-36-42`, not merged)

In the text of chapters 3 (Step 3 "Run it" and the top bar: "Run simulation", the out-of-date pill and notice), 29 (the out-of-date PDF) and 56 (status). No new screenshots: the pictures of the top bar still show the "Run" button and the "Results up to date" pill of work package 37.

## Work package 41, part 2: known issues 49, 50, 52 and 53 (2026-12-09, branch `feature/packages-36-42`, not merged)

In the text of chapters 22 (the top five's ladder and dates, the options table's column), 23 (the two months in the option detail), 37 (dispatch at the base year's prices and the note), 38 (the two months, "on the programme" and the target flag), 42 (the note and the target flag) and 56 (status). No new screenshots: the pictures of the cards and the table still show "full load".


## Work packages 43 and 44: the building designer and the sizing search (2026-12-10 to 12, branch `feature/packages-36-42`, not merged)

Work package 43 is in the text of chapter 28 (the building designer, Beta) and chapter 56 (status). Work package 44 (the sizing search) is in the text of chapters 20 (the two run settings), 21 (the stage and the run flag), 22 (the "sized by search" tag), 23 (the paragraph in the option detail), 29 (the marks in the PDF), 31 (stage 14 and re-scoring), 34 (step 6, with the T1 comparison) and 56 (status). No new screenshots: the pictures of the options table and the option detail show runs made before the search. The registry appendices are not regenerated (eight run settings and judgement records were added: `settings.sizingMethod`, `settings.searchCount` and `search.*`).

## Work package 45: the look of the app (2026-12-18, branch `feature/app-look`, not merged)

In the text of chapters 3 (Steps 2, 4 and 5: the tabs along the top, the First run box on Project, the results opening on the Overview, the verdict on Options), 4 (the top bar without the Inputs button; "The tabs along the top" in place of "The inputs panel"; the help text; the results views with Overview and "Site plan"), 16 (the number of buildings, the first building date, the gap and the tick box to edit the phases by hand), 22 (a new first section: the Overview's top three and the supply diagram) and 56 (status). Four new screenshots, taken with a short Playwright script at 1440 × 900 (light) from the built single-file page on the T1 example and saved with `tools/common.py`'s `save_figure`: `s33-tabs-project.png` (chapter 3, Step 2), `s34-load-buildings.png` (chapter 16, with T1 changed to 1,500 MW in 7 buildings), `s35-overview.png` (chapter 3, Step 4, in place of `s01-results-first-screen.png`) and `s36-supply-diagram.png` (chapter 22). `s01` and `s04` are no longer used by the text but are kept: `tools/screenshots/crop.py` still makes them, and its boxes follow the old inputs column, so it needs new boxes before it is run again.

## Work package 50: the fixes from the campus studies (2026-12-23, branch `feature/studies-fixes`, not merged)

In the text of chapters 3, 7, 8, 9, 13, 17 to 24, 27 to 29, 34, 35, 39, 41 to 44, 50, 54 and 56, as "Built 23 December 2026" boxes and new table rows. The text describes the joined code at 86723b7, with the fixes made after the independent review. No new pictures: those of the Overview, the cards, the options table, the Requirements page and the Site page are older than the changes. Appendix A (the register) is not made again: 27 records are new and four have a new value or meaning. The worked T1 examples are from before the realism rebuild and are left as they are.
