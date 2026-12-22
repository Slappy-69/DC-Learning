// Imported first by the Node test runners: the suite pins sampled reference runs (T1 2,000 of 17,344 options), so it
// switches off "screen every combination below" (work package 23) unless a test sets it on its inputs (test 54).
process.env.ESTOOL_SCREEN_ALL_BELOW = process.env.ESTOOL_SCREEN_ALL_BELOW ?? '0';
// Work package 24 (2026-11-08): the suite's pinned reference figures (T1 and T3 are in Great Britain) were set with the
// indicative country adders; the researched adders are switched off for it, and test 56 checks them on their own.
process.env.ESTOOL_LEGACY_ADDERS = process.env.ESTOOL_LEGACY_ADDERS ?? '1';
// Realism rebuild (2026-11-11, OPEN-QUESTIONS 247 onward): the suite's pinned figures are those of the engine as merged on
// 2026-11-11, so the rebuild is switched off for it (settings.realism defaults to off, the lead times keep their earlier
// values). The engine version is the same either way (0.5.2 since 2026-12-19). tests/realism-tests.mjs checks the rebuild on its own, with the switch on.
process.env.ESTOOL_LEGACY_ENGINE = process.env.ESTOOL_LEGACY_ENGINE ?? '1';
// Work package 36 (2026-12-09, OPEN-QUESTIONS 261–269): the suite's pinned figures were set with the earlier equipment
// figures, so the research of November 2026 is switched off for it; tests/equipment-tests.mjs checks it on its own.
process.env.ESTOOL_LEGACY_EQUIPMENT = process.env.ESTOOL_LEGACY_EQUIPMENT ?? '1';
// Work package 44 (2026-12-12, owner's option B, OPEN-QUESTIONS 2): the suite's pinned figures are those of the menu alone,
// so the sizing search is switched off for it (settings.sizingMethod defaults to 'menu'); tests/search-tests.mjs checks the
// search on its own, with the method set on its inputs.
process.env.ESTOOL_LEGACY_SIZING = process.env.ESTOOL_LEGACY_SIZING ?? '1';
// Research of December 2026 (2026-12-22): the pinned figures were set with the earlier prices; tests/prices-tests.mjs checks the new ones.
process.env.ESTOOL_LEGACY_PRICES = process.env.ESTOOL_LEGACY_PRICES ?? '1';
