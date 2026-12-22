// 145 to 148. The Site page's own plan (owner, 2026-12-22; OPEN-QUESTIONS 365): src/components/site/sitePlan.js, made when
// "Run site plan" is pressed. Before, every simulation laid out its leader (OPEN-QUESTIONS 350 to 354). Space planning only.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchStudy, normalizeInputs } from '../src/engine/defaults.js';
import { buildSiteModel, geometry as G } from '../src/engine/index.js';
import { designerModel, siteDesignOf } from '../src/components/site/designerModel.js';
import { placeCampusOnSite } from '../src/components/site/campusOnSite.js';
import { standbyOf } from '../src/components/site/siteScene.js';
import { sceneOf, plantOnPlan } from '../src/components/site/leaderSite.js';
import { makeSitePlan, planKeyOf, planSpecOf, studyWithLoad, PLAN_PLANTS } from '../src/components/site/sitePlan.js';
import { computeKeyOf } from '../src/runState.js';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (p) => readFileSync(join(SRC, p), 'utf8');
const json = (x) => JSON.stringify(x);
const leaderOf = (run) => run.options.reduce((a, b) => (b.rank < a.rank ? b : a));
const LEADER_VIEWS = [{ view: 'site3d', engines: 'halls', layout: 'each' }, { view: 'onsite', engines: 'yards', layout: 'campus' }];
// The run as the screens read it, without the leader's site.
const figures = (run) => json({ options: run.options.map((o) => [o.id, o.rank, o.score, o.lcoe, o.npv, o.capex, o.siteFit, o.flags && o.flags.length]), scoring: run.scoring || null });

export async function leaderSiteTests(test, { runT1, runT3 }) {
  // The building design as the app opens with it (no values of the engineer's).
  const RAW = (run) => ({ ...run.inputs, siteDesign: { type: 'cloud', values: {} } });

  await test('145. "Run site plan" (owner, 2026-12-22; OPEN-QUESTIONS 365): the opening study needs no simulation and all fits, with the plant the grid does not cover; too many buildings do not fit, the plan says so, and both loads it offers do fit when planned; it is plain data a worker can hand over', () => {
    const base = launchStudy({ today: new Date('2026-12-22') }), was = json(base);
    const plan = (over, area = null) => makeSitePlan({ ...base, ...(area ? { site: { ...base.site, areaHa: area } } : {}), siteDesign: { type: 'cloud', values: {}, plan: over } });
    const a = plan(undefined);
    assert.ok(a.ok && a.fits && !a.pending, 'the opening study does not fit');
    assert.deepEqual(a.loads, { full: { count: 10, mwEach: 125, mw: 1250 } });
    assert.ok(a.checks.length >= 3 && a.checks.every((c) => c.ok), json(a.checks));
    assert.equal(a.option.sizing.prime.units, 413, 'the plant is not the 1,125 MW the grid leaves, plus one unit in ten');
    assert.equal(a.scene.compounds.concat([]).length > 0 && a.scene.rows.every((r) => r.ok), true);
    structuredClone(a);
    const seen = [], b = makeSitePlan({ ...base, siteDesign: { type: 'cloud', values: {}, plan: { buildings: 14 } } }, { onScene: (q) => seen.push(q.pending) });
    assert.ok(b.ok && !b.fits && b.checks.some((c) => !c.ok), 'fourteen buildings are said to fit');
    assert.deepEqual(seen, [true], 'the drawing is not shown before the load that fits is known');
    assert.equal(b.loads.full.mw, 1750); assert.equal(b.scene.limit.wanted, 14); assert.equal(b.loads.fewer.count, b.scene.limit.buildings);
    assert.ok(b.loads.smaller.count === 14 && b.loads.smaller.mwEach < 125 && b.loads.fewer.mwEach === 125);
    for (const q of [b.loads.smaller, b.loads.fewer]) assert.ok(plan({ buildings: q.count, mwEach: q.mwEach }).fits, `the load offered (${q.count} × ${q.mwEach} MW) does not fit when planned`);
    const none = plan({ buildings: 4, plant: 'none' }, 3);
    assert.ok(none.ok && !none.fits && !none.loads.smaller && !none.loads.fewer, 'a 3 ha site is offered a load');
    const grid = plan({ buildings: 6, plant: 'none', gridMW: 1200 });
    assert.ok(grid.fits && grid.option.sizing.prime === null);
    for (const [k] of PLAN_PLANTS.slice(1)) { const q = plan({ buildings: 4, gridMW: 300, plant: k, batteryMWh: 200 }); assert.ok(q.ok && q.scene.compounds.some((c) => c.key === 'bess') && q.scene.compounds.some((c) => c.key === 'prime' || c.beside), `${k}: not drawn`); }
    const wrong = makeSitePlan({ ...base, siteDesign: { type: 'cloud', values: { storeys: 99 }, plan: undefined } });
    assert.ok(!wrong.ok && wrong.errors.storeys, 'a wrong building input is not reported');
    assert.equal(json(base), was, 'the inputs changed');
    return `10 × 125 MW fits; 14 × 125 MW does not: ${b.loads.smaller.count} × ${b.loads.smaller.mwEach} MW or ${b.loads.fewer.count} × 125 MW`;
  });

  await test('146. The site plan and the simulation are apart: the design changes no run input and starts none; no engine or report file reads the plan; the simulation lays nothing out for the Site page; an option of a run can lend its plant, scaled with the load', () => {
    const base = launchStudy({ today: new Date('2026-12-22') }), other = { ...base, siteDesign: { type: 'cloud', values: {}, plan: { buildings: 3, mwEach: 40, gridMW: 10, plant: 'gasTurbine' } } };
    assert.equal(computeKeyOf(other), computeKeyOf(base), 'the design makes the results out of date');
    assert.equal(json(normalizeInputs(other)), json(normalizeInputs(base)), 'the design reaches the run');
    const walk = (dir) => readdirSync(join(SRC, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
    for (const f of [...walk('engine'), ...walk('report')]) assert.ok(!/leaderSite|siteLeader|sitePlan\.js|makeSitePlan/.test(read(f)), `${f} reads the site plan`);
    assert.ok(!/leaderSite|sitePlan|siteLeader/.test(read('useCompute.js')), 'a run still makes the site');
    const before = figures(runT1), lead = runT1.options.reduce((x, y) => (y.rank < x.rank ? y : x)), it = lead.sizing.itMW;
    const raw = { ...RAW(runT1), site: { ...runT1.inputs.site, boundary: null, areaHa: 120 } }, one = makeSitePlan(raw, { option: lead, optionIT: it, optionId: lead.id });
    assert.equal(one.option, lead); assert.equal(figures(runT1), before, 'the run changed');
    const s = planSpecOf(raw), two = makeSitePlan({ ...raw, siteDesign: { ...raw.siteDesign, plan: { buildings: s.buildings * 2 } } }, { option: lead, optionIT: it, optionId: lead.id });
    assert.ok(Math.abs(two.option.sizing.backup.units - 2 * lead.sizing.backup.units) <= 1, 'the option\'s plant is not scaled with the load');
    return 'no run input, engine file or run reads it';
  });

  await test('147. A plan is out of date when anything it is made from changes, and not otherwise; a load sent to the simulation keeps the dates it has and leaves the inputs alone when it is already the study\'s', () => {
    const base = launchStudy({ today: new Date('2026-12-22') }), key = planKeyOf(base), P = (q) => ({ ...base, siteDesign: { ...base.siteDesign, plan: q } });
    const changes = { buildings: P({ buildings: 9 }), load: P({ mwEach: 100 }), grid: P({ gridMW: 900 }), plant: P({ plant: 'fuelCell' }), size: P({ plantMW: 500 }), battery: P({ batteryMWh: 100 }), engines: P({ engines: 'yards' }), layout: P({ layout: 'campus' }), area: { ...base, site: { ...base.site, areaHa: 99 } }, building: { ...base, siteDesign: { type: 'ai', values: {} } } };
    for (const [k, v] of Object.entries(changes)) assert.notEqual(planKeyOf(v), key, `${k} leaves the plan as if up to date`);
    assert.notEqual(planKeyOf(base, 'an option'), key);
    assert.equal(planKeyOf({ ...base, weights: { ...base.weights, cost: 9 }, economics: { ...base.economics, wacc: 0.2 } }), key, 'a simulation input makes the plan out of date');
    assert.equal(studyWithLoad(base, 10, 125), base, 'the study\'s own load is rewritten');
    const n = (x) => normalizeInputs(x).load.phases, less = n(studyWithLoad(base, 8, 125)), small = n(studyWithLoad(base, 10, 99));
    assert.deepEqual(less.map((p) => p.date), n(base).slice(0, 8).map((p) => p.date)); assert.ok(small.length === 10 && small.every((p) => Math.abs(p.itMW - 99) < 1e-9));
    // The table edited by hand: the first phases keep their dates, more follow at the last step.
    const hand = { ...base, load: { ...base.load, phasesByHand: true, phases: [{ itMW: 20, date: '2028-01' }, { itMW: 30, date: '2028-10' }] } };
    assert.deepEqual(n(studyWithLoad(hand, 4, 25)).map((p) => [p.date, p.itMW]), [['2028-01', 25], ['2028-10', 25], ['2029-07', 25], ['2030-04', 25]]);
    assert.deepEqual(n(studyWithLoad(hand, 1, 50)).map((p) => [p.date, p.itMW]), [['2028-01', 50]]);
    // The app: sent only by the plan's own buttons.
    const app = read('App.jsx'), panel = read('components/site/SitePlanPanel.jsx');
    assert.equal((app.match(/studyWithLoad\(/g) || []).length, 1); assert.ok(/const runWithSiteLoad = /.test(app));
    for (const id of ['run-site-plan', 'run-full', 'run-smaller', 'run-fewer']) assert.ok(panel.includes(`id="${id}"`), `no ${id} button`);
    return `${Object.keys(changes).length + 1} changes make it out of date`;
  });

  await test('148. "Buildings on the site" with the option\'s supporting infrastructure: every compound of the option (grid substation, gas reception, engines, turbines or fuel cells, batteries, fuel store, rented plant) is one block on the plan, round the fenced campus and clear of it; the generator yards name the option\'s standby sets; the drainage ponds are drawn; on a small site what finds no room is drawn beside it and flagged, never resized; the placement itself is not changed', () => {
    const out = [];
    const hit = (a, b) => a.x0 < b.x1 - 1e-6 && a.x1 > b.x0 + 1e-6 && a.y0 < b.y1 - 1e-6 && a.y1 > b.y0 + 1e-6;
    for (const [name, run, scale] of [['T1', runT1, null], ['T3 on a site four times larger', runT3, 4], ['T3 on a small site', runT3, 0.4]]) {
      const raw = scale ? { ...run.inputs, site: { ...run.inputs.site, boundary: null, areaHa: Math.max(2, (Number(run.inputs.site.areaHa) || 20) * scale) } } : run.inputs;
      const n = normalizeInputs(raw), site = buildSiteModel(n), design = siteDesignOf(RAW(run)), model = designerModel(n, design, site.areas.grossM2 / 1e4);
      // A leader with plant of its own, and one with batteries where the run has one.
      const picks = [leaderOf(run), run.options.find((o) => o.sizing && o.sizing.storage && o.sizing.storage.mwh > 0), run.options.find((o) => o.sizing && o.sizing.prime && o.sizing.prime.units > 0)].filter(Boolean);
      let blocks = 0, offs = 0;
      for (const option of picks) {
        const pl = placeCampusOnSite(site, model), was = json(pl.res);
        const scene = sceneOf({ site, model, option, nInputs: n, engines: 'yards', layout: 'campus' });
        const p = plantOnPlan(pl, scene, site, { model, option, standby: standbyOf(model, option) });
        assert.equal(json(pl.res), was, 'plantOnPlan changed the placement');
        assert.equal(p.res.layout.placed.length, pl.res.layout.placed.length + scene.compounds.length, 'a compound is missing from the plan');
        assert.equal(p.res.bs.ground.length, p.res.layout.placed.length);
        const added = p.res.layout.placed.slice(pl.res.layout.placed.length), fence = scene.fence;
        added.forEach((q, i) => {
          const c = scene.compounds[i], g = p.res.bs.ground[q.index];
          assert.equal(json([q.x0, q.y0, q.x1, q.y1]), json([c.rect.x0, c.rect.y0, c.rect.x1, c.rect.y1]), 'a compound moved');
          assert.equal(q.broken.length > 0, !!c.off, `${c.key}: flag and place disagree`);
          if (!c.off) assert.ok(!hit(q, fence), `${c.key} on the fenced campus`);
          assert.ok(['grid', 'gas', 'bess', 'fuel', 'fuelCell', 'diesel'].includes(g.source), `${c.key}: source ${g.source}`);
          assert.ok(!/undefined|NaN|null/.test(g.name), g.name);
        });
        // Never resized: the units drawn are the option's.
        for (const key of ['prime', 'bridge']) if (option.sizing[key] && option.sizing[key].units > 0 && scene.compounds.some((c) => c.key === key)) assert.equal(scene.compounds.filter((c) => c.key === key).reduce((s, c) => s + c.units, 0), option.sizing[key].units, `${key} resized`);
        assert.equal(p.plantOff, scene.compounds.filter((c) => c.off).length);
        assert.equal(p.plantOff > 0, scene.notes.some((q) => q.level === 'flag' && /^No room on the site/.test(q.text)), 'plant beside the site without its flag');
        if (p.plantOff) assert.ok(p.extraXY.length === 4 * p.plantOff, 'the plan does not widen for the plant beside the site');
        // The standby sets: each yard names the option's sets at its building.
        const st = standbyOf(model, option), yards = p.res.bs.ground.filter((g, k) => k < pl.pieces.length && pl.pieces[k].kind === 'yard');
        for (const y of yards) { const b = Number(/^Building (\d+)/.exec(y.name)[1]), k = st.setsAt(b - 1); assert.ok(k > 0 ? y.name.includes(`${k} standby sets`) : /has no standby sets here/.test(y.name), y.name); }
        assert.equal(p.roadShapes.filter((r) => r.className === 'sp-pond').length, (scene.ponds || []).length);
        assert.ok(!p.scene.notes.some((q) => /month slider/.test(q.text)), 'the plan speaks of a slider it does not have');
        blocks += added.length; offs += p.plantOff;
      }
      if (scale === 4) assert.ok(offs < blocks, `${name}: no plant on the site`);
      out.push(`${name}: ${picks.length} options, ${blocks} compounds drawn, ${offs} beside the site`);
    }
    return out.join('; ');
  });

  await test('151. Roads are one network (OPEN-QUESTIONS 361): in each arrangement, on a rectangular and an odd-shaped outline, every piece of road joins the entrance, and no added road runs through a building, plant or pond', () => {
    const n0 = normalizeInputs(runT1.inputs), s0 = buildSiteModel(n0), lead = leaderOf(runT1);
    const odd = [[-900, -500], [700, -650], [950, 100], [300, 650], [-100, 200], [-650, 600], [-1000, 50]];
    const out = [];
    for (const [name, outline] of [['as entered', null], ['odd outline', odd]]) {
      const raw = structuredClone(RAW(runT1)); if (outline) raw.site.boundary = { points: outline.map((q) => s0.toLatLon(q)), source: 'drawn' };
      const n = normalizeInputs(raw), site = buildSiteModel(n), model = designerModel(n, siteDesignOf(raw), site.areas.grossM2 / 1e4);
      for (const v of LEADER_VIEWS) {
        const scene = sceneOf({ site, model, option: lead, nInputs: n, engines: v.engines, layout: v.layout });
        assert.ok(scene.ok, `${name} ${v.view}: no scene`);
        assert.equal(scene.roads.unconnected, 0, `${name} ${v.view}: ${scene.roads.unconnected} piece(s) of road not joined`);
        const solid = scene.parts.filter((p) => p.s === 'box' && !p.a && p.l !== 'roads' && p.z + p.dz > 0.6 && p.dx > 4 && p.dy > 4);
        const links = scene.parts.filter((p) => p.l === 'roads' && p.i === -1 && p.m === 'asphalt' && (p.dz === 0.09 || p.dz === 0.11));
        for (const r of links) for (const p of solid) assert.ok(Math.abs(r.x - p.x) >= (r.dx + p.dx) / 2 - 2.5 || Math.abs(r.y - p.y) >= (r.dy + p.dy) / 2 - 2.5, `${name} ${v.view}: a road runs through a ${p.l} at ${Math.round(p.x)}, ${Math.round(p.y)}`);
        out.push(`${name} ${v.view}: ${links.length} lengths added, all joined`);
      }
    }
    return out.join('; ');
  });

  await test('161. A planned campus (owner, 2026-12-21): the opening study is laid out as parallel rows on an avenue with all its plant and ponds; four awkward outlines hold at least as many buildings as before there was a plan; the way in never crosses a building or a hard exclusion', () => {
    const option = JSON.parse(readFileSync(new URL('../tools/site-page/option.json', import.meta.url), 'utf8')), base = launchStudy({ today: new Date('2026-12-15') }), s0 = buildSiteModel(normalizeInputs(base)), out = [];
    // The most buildings each held at commit ed6f053, before the plan (measured 2026-12-22).
    const cases = [['opening study', null, null, 10], ['narrow', [[-1500, -260], [1500, -260], [1500, 260], [-1500, 260]], null, 9], ['T shape', [[-900, 100], [-900, 650], [900, 650], [900, 100], [350, 100], [350, -700], [-350, -700], [-350, 100]], null, 9],
      ['small', [[-450, -350], [450, -350], [450, 350], [-450, 350]], null, 3], ['star, blocked entrance', [[-800, -700], [0, -350], [800, -700], [600, 0], [850, 600], [0, 450], [-850, 650], [-550, 0]], [40, 90], 7]];
    for (const [name, outline, block, least] of cases) {
      const inp = structuredClone(base); if (outline) inp.site.boundary = { points: outline.map((q) => s0.toLatLon(q)), source: 'drawn' };
      if (block) { // a hard block 180 m wide, from 40 to 90 m inside the entrance
        const b = buildSiteModel(normalizeInputs(inp)), a = b.points.access[0].xy, xy = b.boundary.xy, c = [0, 1].map((k) => xy.reduce((t, q) => t + q[k], 0) / xy.length), d = Math.hypot(c[0] - a[0], c[1] - a[1]), t = [(c[0] - a[0]) / d, (c[1] - a[1]) / d];
        inp.site.exclusions = [{ id: 'X', name: 'Block', type: 'other', hard: true, points: [[block[0], -90], [block[0], 90], [block[1], 90], [block[1], -90]].map(([u, v]) => s0.toLatLon([a[0] + t[0] * u - t[1] * v, a[1] + t[1] * u + t[0] * v])) }];
      }
      const n = normalizeInputs(inp), site = buildSiteModel(n), model = designerModel(n, siteDesignOf(inp), site.areas.grossM2 / 1e4), c = sceneOf({ site, model, option, nInputs: n, engines: 'halls', layout: 'each' });
      if (!outline) { assert.equal(c.plan.kind, 'planned'); assert.ok(c.plan.avenue.length === 2 && c.limit.complete && c.enginesBeside && c.pondsDone, 'the opening study is not a whole planned campus'); assert.equal(new Set(c.buildings.map((b) => b.x1 - b.x0 > b.y1 - b.y0)).size, 1, 'its buildings are not parallel'); }
      assert.ok(c.limit.most >= least, `${name}: ${c.limit.most} buildings, ${least} before`); assert.equal(c.roads.unconnected, 0, `${name}: a road not joined`);
      const hard = site.exclusions.filter((x) => x.hard).map((x) => x.uv); if (block) assert.equal(hard.length, 1, 'the block is not hard');
      for (const r of c.parts.filter((p) => p.l === 'roads' && p.m === 'asphalt' && p.dz > 0.095 && p.dz < 0.115 && Math.max(p.dx, p.dy) > 20 && (p.i === -1 || c.items[p.i].name === 'Site entrance'))) for (let k = -0.5; k <= 0.5; k += 0.05) {
        const long = lineOf(r), x = r.x + Math.cos(long.a) * long.L * k, y = r.y + Math.sin(long.a) * long.L * k;
        assert.ok(!hard.some((q) => G.pointInRing([x, y], q)), `${name}: a main road in the exclusion`); assert.ok(!c.buildings.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1), `${name}: a main road through a building`);
      }
      out.push(`${name}: ${c.plan.kind}, ${c.limit.buildings} drawn, at most ${c.limit.most} (before: ${least})`);
    }
    return out.join('; ');
  });
}
// The middle line of a straight road part: its angle and length.
const lineOf = (r) => (r.dx >= r.dy ? { a: r.a || 0, L: r.dx } : { a: (r.a || 0) + Math.PI / 2, L: r.dy });
