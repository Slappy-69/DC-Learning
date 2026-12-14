// The site picture (owner, 2026-12-14; OPEN-QUESTIONS 310): a satellite picture under the site plans, scaled by the
// engineer, to trace the site boundary on. A drawing aid kept with the study: no run reads it.
import assert from 'node:assert/strict';
import { cleanSitePicture, newSitePicture, pictureOnPlan, scaleByTwoPoints, scaleByWidth, movePicture, widenExtent } from '../src/engine/sitepicture.js';
import { referenceT1, normalizeInputs } from '../src/engine/defaults.js';
import { buildSiteModel } from '../src/engine/site.js';
import { computeKeyOf } from '../src/runState.js';
import { hashInputs } from '../src/engine/runlog.js';
import { studyFile, readStudyFile } from '../src/engine/study.js';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} against ${b}`);

export async function sitePictureTests(test) {
  await test('117. The site picture (owner, 2026-12-14; OPEN-QUESTIONS 310): only a picture held in the file (PNG, JPEG or WebP) is accepted; a new picture is centred on the site at a guessed scale marked "not set"; two points and their distance, or the width on the ground, set the scale about the centre; the north turn and a move place it; it is kept with the study and left out of the run, its key and its hash', () => {
    // What is accepted.
    assert.equal(cleanSitePicture(null), null);
    assert.equal(cleanSitePicture({ src: 'https://example.com/site.png', w: 10, h: 10, mPerPx: 1, centre: [52, -1.5] }), null, 'no links: the Windows program makes no outside request');
    assert.equal(cleanSitePicture({ src: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=', w: 10, h: 10, mPerPx: 1, centre: [52, -1.5] }), null, 'no SVG');
    assert.equal(cleanSitePicture({ src: PNG, w: 10, h: 10, mPerPx: 0, centre: [52, -1.5] }), null, 'a scale is needed');
    const ok = cleanSitePicture({ src: PNG, w: 1000, h: 600, mPerPx: 0.5, centre: [52.29, -1.53], rotDeg: 370, opacity: 3, scaleSet: true });
    assert.ok(ok && ok.rotDeg === 10 && ok.opacity === 1 && ok.scaleSet === true);
    // A new picture on T1's site (the area rectangle): centred on it, 1.6 times its longer side, scale not set.
    const t1 = referenceT1('2027-01');
    const site = buildSiteModel(normalizeInputs(t1));
    const xs = site.boundary.xy.map((q) => q[0]), ys = site.boundary.xy.map((q) => q[1]);
    const longSide = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const pic = newSitePicture(site, { src: PNG, w: 1200, h: 800, name: 'satellite.png' });
    assert.ok(pic && pic.scaleSet === false && pic.name === 'satellite.png');
    const on = pictureOnPlan(site, pic);
    near(on.wM, 1.6 * longSide, 1e-6, 'width on the ground');
    near(on.centre[0], (Math.max(...xs) + Math.min(...xs)) / 2, 1e-6, 'centre east'); near(on.centre[1], (Math.max(...ys) + Math.min(...ys)) / 2, 1e-6, 'centre north');
    // North up: the corners square to the axes; turned 90 degrees, the width runs north-south.
    near(on.corners[0][1], on.corners[1][1], 1e-6, 'top edge level');
    const turned = pictureOnPlan(site, { ...pic, rotDeg: 90 });
    near(Math.max(...turned.corners.map((q) => q[1])) - Math.min(...turned.corners.map((q) => q[1])), on.wM, 1e-6, 'turned 90 degrees');
    // The scale: two points 100 m apart at the guessed scale that are truly 250 m apart; or the width.
    const a = [on.centre[0] - 50, on.centre[1]], b = [on.centre[0] + 50, on.centre[1]];
    const sc = scaleByTwoPoints(pic, a, b, 250);
    near(sc.mPerPx, pic.mPerPx * 2.5, 1e-12, 'metres a pixel'); assert.ok(sc.scaleSet && sc.centre === pic.centre, 'the scale changes about the centre');
    assert.equal(scaleByTwoPoints(pic, a, a, 250), pic, 'two points on top of each other change nothing');
    const sw = scaleByWidth(pic, 600);
    near(pictureOnPlan(site, sw).wM, 600, 1e-9, 'width set'); assert.ok(sw.scaleSet);
    // A move of 10 m east and 5 m south.
    const mv = pictureOnPlan(site, movePicture(site, pic, 10, -5));
    near(mv.centre[0] - on.centre[0], 10, 1e-6, 'moved east'); near(mv.centre[1] - on.centre[1], -5, 1e-6, 'moved south');
    // The plan takes in the picture however far it reaches.
    const e = widenExtent({ x0: 0, y0: 0, x1: 10, y1: 10 }, [[-5, 3], [20, 40]]);
    assert.deepEqual(e, { x0: -5, y0: 0, x1: 20, y1: 40 });
    // Left out of the run: the run's inputs, its key and its hash do not change with the picture.
    const withPic = { ...t1, siteImage: sc };
    const n = normalizeInputs(withPic);
    assert.ok(!('siteImage' in n), 'normalizeInputs leaves the picture out');
    assert.equal(computeKeyOf(withPic), computeKeyOf(t1), 'a picture needs no run');
    assert.equal(hashInputs(n), hashInputs(normalizeInputs(t1)), 'a picture leaves the input hash');
    // Kept with the study; a damaged picture is left out with a notice; an older study has none, without a notice.
    const back = readStudyFile(JSON.stringify(studyFile(withPic, null, { savedAt: new Date('2026-12-14T21:00:00Z') })));
    assert.ok(back.ok && back.inputs.siteImage && back.inputs.siteImage.src === PNG && back.inputs.siteImage.scaleSet === true, 'kept with the study');
    const bad = studyFile({ ...t1, siteImage: { ...sc, src: 'https://example.com/x.png' } }, null);
    const backBad = readStudyFile(JSON.stringify(bad));
    assert.ok(backBad.ok && backBad.inputs.siteImage === null && backBad.warnings.some((w) => /site picture/.test(w)), 'a damaged picture is left out, with a notice');
    const old = studyFile(t1, null); delete old.inputs.siteImage;
    const backOld = readStudyFile(JSON.stringify(old));
    assert.ok(backOld.ok && backOld.inputs.siteImage === null && !backOld.added.includes('siteImage'), 'an older study opens without a picture and without a notice');
    return `T1: a ${Math.round(on.wM)} m wide picture at first (1.6 × ${Math.round(longSide)} m), scale not set; two points 100 m apart that are 250 m: × 2.5; kept with the study, left out of the run`;
  });
}
