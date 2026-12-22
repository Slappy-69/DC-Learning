// 145 to 149. The leader's site, made by the run (owner, 2026-12-19: "Make the site tab support infrastructure adapt to
// what the best option rank is and automatically create it during the run"; OPEN-QUESTIONS 350 to 354):
// src/components/site/leaderSite.js, called at the end of each run by src/useCompute.js.
// Space planning only: it is made after the ranking and feeds nothing back.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchStudy, normalizeInputs } from '../src/engine/defaults.js';
import { buildSiteModel, layoutForOption, geometry as G } from '../src/engine/index.js';
import { designerModel, siteDesignOf } from '../src/components/site/designerModel.js';
import { placeCampusOnSite } from '../src/components/site/campusOnSite.js';
import { standbyOf } from '../src/components/site/siteScene.js';
import { makeLeaderSite, leaderOf, sceneKey, sceneOf, madeScene, madeLayout, plantOnPlan, LEADER_VIEWS } from '../src/components/site/leaderSite.js';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (p) => readFileSync(join(SRC, p), 'utf8');
const json = (x) => JSON.stringify(x);
// The run as the screens read it, without the leader's site.
const figures = (run) => json({ options: run.options.map((o) => [o.id, o.rank, o.score, o.lcoe, o.npv, o.capex, o.siteFit, o.flags && o.flags.length]), scoring: run.scoring || null });

export async function leaderSiteTests(test, { runT1, runT3 }) {
  // The building design as the app opens with it (no values of the engineer's).
  const RAW = (run) => ({ ...run.inputs, siteDesign: { type: 'cloud', values: {} } });

  await test('145. At the end of a run the leader (the option ranked first) is laid out once: the run\'s own layout when the run skipped it, "Site in 3D" (each building on its own, the engines beside the halls) and "Buildings on the site" (the campus as one block, the plant round it); each is the scene the view would make itself, so the Site tab opens on it at once', () => {
    const out = [];
    for (const [name, run] of [['T1', runT1], ['T3', runT3]]) {
      const lead = leaderOf(run);
      assert.equal(lead.rank, 1, `${name}: the leader is not rank 1`);
      assert.equal(lead, run.options.slice().sort((a, b) => a.rank - b.rank)[0]);
      const L = makeLeaderSite(run, RAW(run));
      assert.equal(L.optionId, lead.id); assert.equal(L.rank, 1);
      assert.ok(Number.isFinite(L.ms) && L.ms >= 0, 'no time recorded');
      const n = normalizeInputs(run.inputs), site = buildSiteModel(n), design = siteDesignOf(RAW(run)), model = designerModel(n, design, site.areas.grossM2 / 1e4);
      assert.equal(L.siteKey, site.key);
      // The run's own layout: made here only when the run did not lay the leader out itself.
      if (lead.siteFit && lead.siteFit.skipped) assert.equal(json(L.layout.siteFit), json(layoutForOption(site, n, lead).siteFit)); else assert.equal(L.layout, null);
      const fit = L.layout ? L.layout.siteFit : lead.siteFit, option = fit && lead.siteFit !== fit ? { ...lead, siteFit: fit } : lead;
      assert.equal(Object.keys(L.scenes).length, LEADER_VIEWS.length);
      for (const v of LEADER_VIEWS) {
        const key = sceneKey({ site, nInputs: n, design, optionId: lead.id, fitStatus: fit ? fit.status : '', engines: v.engines, layout: v.layout });
        const made = madeScene({ siteLeader: L }, key);
        assert.ok(made && made.ok, `${name} ${v.view}: no scene kept`);
        assert.equal(json(made), json(sceneOf({ site, model, option, nInputs: n, engines: v.engines, layout: v.layout })), `${name} ${v.view}: the kept scene differs from the view's own`);
        assert.equal(made.optionId, lead.id);
      }
      out.push(`${name}: ${lead.id} laid out in ${L.ms} ms (${Object.entries(L.times).map(([k, t]) => `${k} ${t} ms`).join(', ')})${L.layout ? '; the run\'s own layout made too' : ''}`);
    }
    // No options, no leader: nothing made.
    assert.equal(makeLeaderSite({ options: [], inputs: runT1.inputs }, RAW(runT1)), null);
    return out.join('; ');
  });

  await test('146. Space planning only: laying out the leader changes no option, rank, score, cost, site fit or flag of the run; no engine or report file reads it; the run keeps it as one field (run.siteLeader), so it goes with the run', () => {
    for (const run of [runT1, runT3]) {
      const before = figures(run), keys = Object.keys(run).sort().join(',');
      const lead = leaderOf(run), was = json(lead);
      makeLeaderSite(run, RAW(run));
      assert.equal(figures(run), before, 'the run changed');
      assert.equal(json(lead), was, 'the leader changed');
      assert.equal(Object.keys(run).sort().join(','), keys, 'makeLeaderSite wrote to the run (useCompute keeps it)');
    }
    const walk = (dir) => readdirSync(join(SRC, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
    for (const f of [...walk('engine'), ...walk('report')]) assert.ok(!/leaderSite|siteLeader/.test(read(f)), `${f} reads the leader's site`);
    // Kept on the run, not in a cache of its own (a cache would need joining to runCaches.js on feature/review-fixes-48).
    assert.ok(!/^(const|let|var) \w+ = new (Weak)?(Map|Set)\(/m.test(read('components/site/leaderSite.js')), 'leaderSite.js keeps a cache');
    return 'the figures of T1 and T3 the same before and after; no engine or report file names it; no cache of its own';
  });

  await test('147. The kept scene is used only when it is the one asked for: another option, another building design, other view settings, another site or other phases are made by the view as before; new weights or scoring settings (the app re-scores without a run) keep it; the kept layout is the leader\'s on its own site only', () => {
    const run = runT1, n = normalizeInputs(run.inputs), site = buildSiteModel(n), design = siteDesignOf(RAW(run)), lead = leaderOf(run);
    const L = makeLeaderSite(run, RAW(run)), holder = { siteLeader: L };
    const fit = L.layout ? L.layout.siteFit.status : lead.siteFit ? lead.siteFit.status : '';
    const base = { site, nInputs: n, design, optionId: lead.id, fitStatus: fit, engines: 'halls', layout: 'each' };
    assert.ok(madeScene(holder, sceneKey(base)), 'the leader\'s own key is not found');
    const other = run.options.find((o) => o.rank === 2);
    const misses = [
      ['another option', { optionId: other.id }],
      ['another building design', { design: { type: 'cloud', values: { storeys: 3 } } }],
      ['the AI building type', { design: { type: 'ai', values: {} } }],
      ['engines in yards', { engines: 'yards' }],
      ['one block', { layout: 'campus' }],
      ['another site fit', { fitStatus: 'Fits' === fit ? 'Does not fit' : 'Fits' }],
    ];
    for (const [what, change] of misses) assert.equal(madeScene(holder, sceneKey({ ...base, ...change })), null, `${what} found the leader's scene`);
    const bigger = normalizeInputs({ ...run.inputs, site: { ...run.inputs.site, areaHa: (Number(run.inputs.site.areaHa) || 15) * 2, boundary: null } });
    assert.equal(madeScene(holder, sceneKey({ ...base, site: buildSiteModel(bigger), nInputs: bigger })), null, 'another site found the leader\'s scene');
    const phases = normalizeInputs({ ...run.inputs, load: { ...run.inputs.load, phases: run.inputs.load.phases.map((p, i) => (i === 0 ? { ...p, itMW: Number(p.itMW) + 5 } : p)) } });
    assert.equal(madeScene(holder, sceneKey({ ...base, nInputs: phases })), null, 'other phases found the leader\'s scene');
    // The app's re-scored run: other weights and scoring settings; the site and the campus are the same.
    const rescored = normalizeInputs({ ...run.inputs, weights: { ...run.inputs.weights, cost: (run.inputs.weights.cost || 1) * 3 }, settings: { ...run.inputs.settings, rankCompliantFirst: !run.inputs.settings.rankCompliantFirst } });
    const site2 = buildSiteModel(rescored);
    assert.equal(site2.key, site.key);
    assert.ok(madeScene(holder, sceneKey({ ...base, site: site2, nInputs: rescored })), 'new weights lost the leader\'s scene');
    // The kept layout: the leader's, on its own site.
    const lay = madeLayout(holder, site2, lead);
    if (L.layout) { assert.equal(lay, L.layout); assert.equal(madeLayout(holder, site2, other), null); assert.equal(madeLayout(holder, buildSiteModel(bigger), lead), null); } else assert.equal(lay, null);
    assert.equal(madeScene(null, 'x'), null); assert.equal(madeScene({}, sceneKey(base)), null); assert.equal(madeLayout({}, site, lead), null);
    return `${misses.length + 2} changes made on demand; new weights keep it`;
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

  await test('149. The run lays out its leader after the ranking and before it says it is done, in the workers\' run and on the main thread, only while the Site tab is on, with a notice; a layout that fails leaves the run as it is; each new run sends the Site tab back to its leader; "Site in 3D" and "Buildings on the site" take the kept scene', () => {
    const uc = read('useCompute.js');
    const lighten = uc.indexOf('lightenRun(run); // work package 23'), attach = uc.indexOf('attachLeaderSite(run, inputs);', lighten), done = uc.indexOf("setState({ status: 'done'", lighten);
    assert.ok(lighten > 0 && attach > lighten && done > attach, 'workers: not laid out after the ranking and before done');
    const light = uc.indexOf('const run = lightTransferable(r.value);'), attach2 = uc.indexOf('attachLeaderSite(run, inputs);', light), done2 = uc.indexOf("setState({ status: 'done'", light);
    assert.ok(light > 0 && attach2 > light && done2 > attach2 && attach2 < lighten, 'main thread: not laid out after the run and before done');
    assert.ok(/function attachLeaderSite[\s\S]{0,200}viewSetting\('siteTabBeta'\) !== true\) return;/.test(uc), 'not skipped with the Site tab off');
    assert.ok(/try \{ run\.siteLeader = makeLeaderSite\(run, inputs\); \} catch/.test(uc), 'a failing layout would fail the run');
    assert.equal((uc.match(/notice: LEADER_SITE_NOTICE/g) || []).length, 2, 'no notice while laying out');
    assert.ok(/useEffect\(\(\) => \{ setSiteOptionId\(null\); \}, \[compute\.run\]\);/.test(read('App.jsx')), 'a new run does not go back to the leader');
    assert.ok(/madeScene\(run, key\) \|\| sceneOf\(/.test(read('components/site/Site3DPanel.jsx')), '"Site in 3D" does not take the kept scene');
    assert.ok(/madeScene\(run, key\) \|\| sceneOf\(/.test(read('components/site/BuildingDesigner.jsx')), '"Buildings on the site" does not take the kept scene');
    // The option pickers stay: each starts on the leader (the Site tab's shared option) and can show another.
    assert.ok(/id="site3d-option"/.test(read('components/site/Site3DPanel.jsx')) && /id="onsite-option"/.test(read('components/site/BuildingDesigner.jsx')), 'a picker is missing');
    return 'after the ranking, before done, on both paths; Site tab off: skipped; failure kept out of the run; pickers kept';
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
