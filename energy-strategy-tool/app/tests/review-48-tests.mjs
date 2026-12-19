// 140 to 143. Fixes from the Sonnet review of the work of 14 and 15 December 2026 (work package 48, step 3;
// `verification/` holds the review on its own branch). Each test calls the code the page uses.
//  140: the caches that held parts of the last run are let go when a new run starts (N-2, known issue 78).
//  141: opening a study keeps the number of the run on screen, not the run, and the first run after opening is
//       compared with the saved result only when it is of the study's inputs (N-1).
//  142: the site picture: a picture that cannot be placed is refused, and a two-point scale is checked (N-11 (b), (c));
//       the building designer's model is keyed on what it reads, so the picture's fade does not rebuild it (N-11 (a)).
//  143: the launch study's gap values are tagged as example values with their source while they stand (N-11 (d)).

import assert from 'node:assert/strict';
import { lightOption, rebuildOption, detailCacheSize } from '../src/engine/detail.js';
import { slimOption } from '../src/engine/run.js';
import { releaseRunCaches, runCacheNames } from '../src/runCaches.js';
import { computeOnRequest, studyRunNote, IDLE_COMPUTE } from '../src/runState.js';
import { newSitePicture, scaleByTwoPoints, twoPointScaleProblem, PICTURE_MAX_WIDTH_M } from '../src/engine/sitepicture.js';
import { referenceT1, launchStudy, buildDefaultInputs, normalizeInputs, isAtDefault, launchGapSource, LAUNCH_GAP_PATHS, LAUNCH_STUDY_NAME } from '../src/engine/defaults.js';
import { buildSiteModel } from '../src/engine/site.js';
import { campusFromMain } from '../src/components/site/designerModel.js';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export async function review48Tests(test, ctxRuns) {
  await test('140. Known issue 78 (Sonnet review N-2): when a run starts, the page lets go of the last run\'s context and rebuilt options (engine/detail.js), the Site tab\'s layouts and the results of the tornado, the breakevens and the Monte Carlo; the compute hook drops the run itself', async () => {
    // The engine's cache: a light option rebuilt fills it; the release empties it.
    const run = { ...ctxRuns.runT1, ctx: undefined, options: ctxRuns.runT1.options.slice(0, 3).map((o) => lightOption(slimOption(o))) };
    releaseRunCaches();
    assert.equal(detailCacheSize(), 0, 'the cache is not empty to start with');
    const full = rebuildOption(run, run.options[0]);
    assert.ok(full && !full.light && full.eco.ledger.length > 0, 'the light option was not rebuilt');
    const held = detailCacheSize();
    assert.ok(held >= 2, `the context and the rebuilt option are not cached (${held})`);
    const let1 = releaseRunCaches();
    assert.equal(let1.detail, held, `let go: ${JSON.stringify(let1)}`);
    assert.equal(detailCacheSize(), 0, 'the detail cache still holds the last run');
    assert.ok(runCacheNames().includes('detail'));
    // The views' caches, in the views as the page bundles them: each registers its release.
    const vb = await ctxRuns.getViewBundle();
    const names = vb.runCacheNames();
    for (const n of ['detail', 'site layouts', 'sensitivity', 'breakevens', 'monte carlo']) assert.ok(names.includes(n), `no release for ${n}: ${names.join(', ')}`);
    vb.releaseRunCaches();
    vb.renderSite(ctxRuns.runT1, ctxRuns.runT1.inputs); // draws the leader's layout, which is cached
    const let2 = vb.releaseRunCaches();
    assert.ok(let2['site layouts'] >= 1, `the Site tab's layout was not let go: ${JSON.stringify(let2)}`);
    const let3 = vb.releaseRunCaches();
    assert.ok(Object.values(let3).every((x) => x === 0), `a second release found more: ${JSON.stringify(let3)}`);
    // The compute hook: a new request drops the run, keeps the last finished run's tag and start for the notice.
    const done = { ...IDLE_COMPUTE, status: 'done', run: { options: [] }, tag: 'A', ranAt: '2026-12-18T10:00:00Z', runId: 4 };
    const next = computeOnRequest(done, 5, { runId: 5, runMeta: { inputHash: 'h' } });
    assert.ok(next.status === 'running' && next.run === null && next.runId === 5 && next.tag === 'A' && next.ranAt === done.ranAt);
    assert.deepEqual(computeOnRequest(done, 0), IDLE_COMPUTE, 'a cleared request does not go idle');
    return `detail cache ${held} entries let go; views register ${names.join(', ')}; ${let2['site layouts']} site layout let go`;
  });

  await test('141. Opening a study (Sonnet review N-1): the study keeps the number of the run on screen, not the run; that run, and the idle state after it, are not taken for the study\'s run; a run of the study\'s inputs is compared when it finishes; a run of changed inputs is not compared, said at once; a failed run ends the wait', () => {
    const opened = { hash: 'S', before: 7 }; // run 7 was on screen as the study opened
    const st = (status, runId, hash, withRun = status === 'done') => ({ ...IDLE_COMPUTE, status, runId, run: withRun ? { inputHash: hash } : null, runMeta: runId == null ? null : { inputHash: hash } });
    const cases = [
      ['the old run, still on screen for one render', st('done', 7, 'S'), null],
      ['the old run in flight as the study opened', st('running', 7, 'S'), null],
      ['idle after the opening', { ...IDLE_COMPUTE }, null],
      ['a run of the study\'s inputs, running', st('running', 8, 'S'), { kind: 'running', done: false }],
      ['the same run, finished', st('done', 8, 'S'), { kind: 'compare', done: true }],
      ['a run of inputs changed after opening, running', st('running', 8, 'X'), { kind: 'changed', done: true }],
      ['a run of changed inputs, finished', st('done', 8, 'X'), { kind: 'changed', done: true }],
      ['a run of the study\'s inputs that failed', st('error', 8, 'S', false), { kind: 'failed', done: true }],
    ];
    for (const [what, compute, want] of cases) assert.deepEqual(studyRunNote(opened, compute), want, what);
    assert.equal(studyRunNote(null, st('done', 8, 'S')), null, 'no study opened');
    // A study opened with no run before: the first run counts.
    assert.deepEqual(studyRunNote({ hash: 'S', before: null }, st('done', 1, 'S')), { kind: 'compare', done: true });
    return `${cases.length + 2} cases`;
  });

  await test('142. The site picture and the designer (Sonnet review N-11 (a) to (c)): a picture with no site outline to centre on is refused (the panel says why, and keeps any picture there); a two-point scale above 50,000 m, or giving a picture under 10 m or over 50,000 m wide, is refused with the reason and leaves the picture as it was; the designer\'s model is keyed on the phases and the site area only, not on the picture', () => {
    const t1 = referenceT1();
    const site = buildSiteModel(normalizeInputs(t1));
    assert.equal(newSitePicture(null, { src: PNG, w: 100, h: 100 }), null, 'no site');
    assert.equal(newSitePicture({ ...site, boundary: { ...site.boundary, xy: [[0, 0], [1, 1]] } }, { src: PNG, w: 100, h: 100 }), null, 'a two-point outline');
    const pic = newSitePicture(site, { src: PNG, w: 1000, h: 800 });
    assert.ok(pic && pic.mPerPx > 0, 'a picture on T1\'s site');
    const a = [0, 0], b = [100, 0]; // 100 m apart at the guessed scale
    const widthAt = (d) => pic.w * pic.mPerPx * d / 100;
    assert.equal(twoPointScaleProblem(pic, a, b, 250), '', 'a fair distance');
    assert.ok(scaleByTwoPoints(pic, a, b, 250).scaleSet, 'a fair distance sets the scale');
    const refused = [[a, a, 250, /same place/], [a, b, 0, /Type the distance/], [a, b, NaN, /Type the distance/], [a, b, PICTURE_MAX_WIDTH_M + 1, /at most 50,000 m/], [a, b, 1e9, /at most 50,000 m/]];
    // A distance under 50,000 m that still gives a picture over 50 km wide (two points close together).
    const far = [[0, 0], [1, 0], 20000];
    assert.ok(widthAt(far[2] * 100) > PICTURE_MAX_WIDTH_M);
    refused.push([...far, /wide on the ground/]);
    refused.push([[0, 0], [5000, 0], 1, /wide on the ground/]); // under 10 m wide
    for (const [p, q, d, re] of refused) {
      const why = twoPointScaleProblem(pic, p, q, d);
      assert.match(why, re, `distance ${d}: "${why}"`);
      assert.equal(scaleByTwoPoints(pic, p, q, d), pic, `distance ${d} changed the picture`);
    }
    // The designer's key: the picture's fade and turn leave it; a phase or the site area changes it.
    const L = launchStudy();
    const key = (ins) => JSON.stringify(campusFromMain(normalizeInputs(ins), null));
    const k0 = key(L);
    assert.equal(key({ ...L, siteImage: { ...pic, opacity: 0.4 } }), k0, 'the picture changed the key');
    assert.equal(key({ ...L, weights: { ...L.weights, cost: 0.9 } }), k0, 'a weight changed the key');
    assert.notEqual(key({ ...L, site: { ...L.site, areaHa: 171 } }), k0, 'the site area did not change the key');
    // Since work package 45 the launch study's phases come from its number of buildings (automatic phasing): nine
    // buildings make nine phases; a table edited by hand with one phase fewer does the same.
    assert.notEqual(key({ ...L, load: { ...L.load, buildings: 9 } }), k0, 'a phase did not change the key (nine buildings)');
    const hand = normalizeInputs(L).load.phases.slice(0, 9).map((q) => ({ itMW: q.itMW, date: q.date }));
    assert.notEqual(key({ ...L, load: { ...L.load, phasesByHand: true, phases: hand } }), k0, 'a phase did not change the key (a table by hand)');
    return `${refused.length} two-point scales refused, the fair one kept; the designer key holds with the picture`;
  });

  await test('143. The launch study\'s gap values (Sonnet review N-11 (d); OPEN-QUESTIONS 306): the values Claude chose where the owner gave none are not defaults, and each is tagged with its source while the study keeps its name and the value stands; an entered value, a renamed study, the T1 example and the defaults carry no such tag; nothing in a run reads it', () => {
    const L = launchStudy();
    assert.equal(L.project.name, LAUNCH_STUDY_NAME);
    assert.ok(LAUNCH_GAP_PATHS.length >= 6);
    for (const p of LAUNCH_GAP_PATHS) {
      const note = launchGapSource(L, p);
      assert.ok(note && /not entered/.test(note) && /OPEN-QUESTIONS 306/.test(note), `${p}: ${note}`);
      if (p !== 'site.areaHa' && p !== 'load.phases') assert.equal(isAtDefault(L, p), false, `${p} is the registry default, so its ring already shows`);
    }
    assert.equal(launchGapSource({ ...L, site: { ...L.site, areaHa: 171 } }, 'site.areaHa'), null, 'an entered area is tagged');
    assert.equal(launchGapSource({ ...L, project: { ...L.project, name: 'My site' } }, 'site.areaHa'), null, 'a renamed study is tagged');
    assert.equal(launchGapSource(L, 'load.itMW'), null, 'the owner\'s IT load is tagged');
    assert.equal(launchGapSource(L, 'grid.fullMW'), null, 'the owner\'s grid capacity is tagged');
    for (const ins of [referenceT1(), buildDefaultInputs()]) for (const p of LAUNCH_GAP_PATHS) assert.equal(launchGapSource(ins, p), null, `${ins.project.name}: ${p}`);
    // A study saved with another analysis start keeps its tags (the dates count from its own start).
    const later = launchStudy({ analysisStart: '2030-01' });
    assert.ok(launchGapSource(later, 'load.phases') && launchGapSource(later, 'grid.fullDate'));
    return `${LAUNCH_GAP_PATHS.length} gap values tagged: ${LAUNCH_GAP_PATHS.join(', ')}`;
  });
}
