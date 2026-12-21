import React, { useMemo, useState } from 'react';
import { designerModel, siteDesignOf } from './designerModel.js';
import { sceneKey, sceneOf, madeScene } from './leaderSite.js';
import Site3D, { Site3DNotes } from './Site3D.jsx';
import CampusPlan, { ITLimit } from './CampusPlan.jsx';
import { BUILDING_INPUTS } from '../../engine/building.js';
import { rebuildOption } from '../../engine/detail.js';
import { geometry as G } from '../../engine/index.js';

// The Site tab's "Site in 3D" view (owner, 2026-12-15; OPEN-QUESTIONS 317): the designed campus and one option's power
// plant on the site. Space planning only (OPEN-QUESTIONS 296): it changes no cost, score, rank, site fit or PDF page.
// nCur: the inputs as they are now (site, buildings); nRun: the inputs of the run the option comes from.
//
// Each building placed on its own, with the MW IT limit (owner, 2026-12-16: "integrate this into the main app";
// OPEN-QUESTIONS 325 to 328): by default each building takes its own place inside the site, and the view gives the most
// IT the site holds with all the infrastructure it needs (plant and drainage ponds); a switch gives back one block. A site
// outline drawn on the plan here becomes the study's site boundary, so: the results go
// out of date until the next run.
const f0 = (x) => Math.round(x).toLocaleString('en-GB');
const ringArea = (r) => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

// The key figures, as the "Advanced site planning" page gives them.
function factsOf(scene, model, L, areaHa) {
  const z = ((L ? L.option : null) || {}).sizing || null;
  const units = (p, what) => (p && p.units > 0 ? [[`${f0(p.units)} × ${p.unitMW.toLocaleString('en-GB', { maximumFractionDigits: 1 })} MW`, what]] : []);
  return [
    [`${L ? L.buildings : scene.placedBuildings} × ${f0(model.campus.mwEach)} MW`, 'data centre buildings'],
    ...(z ? [...units(z.prime, 'prime plant'), ...units(z.backup, 'standby sets'), ...units(z.bridge, 'rented plant')] : []),
    [`${f0(areaHa || 0)} ha`, 'site'],
  ];
}

export default function Site3DPanel({ inputs, nCur, nRun, run, site, option: picked, optionList, setOptionId, stale, computing, update = null }) {
  // An option kept without its detail is rebuilt; one the run did not lay out takes the site fit of the Site tab's own layout.
  const option = useMemo(() => {
    const o = picked && picked.light ? rebuildOption(run, picked) : picked;
    // The leader's site fit is kept with the run's own layout of it, which is how the run's scene of it was keyed.
    const made = run && run.siteLeader && o && run.siteLeader.optionId === o.id && run.siteLeader.layout ? run.siteLeader.layout.siteFit : null;
    return made && o.siteFit !== made ? { ...o, siteFit: made } : o;
  }, [picked, run]);
  const design = useMemo(() => siteDesignOf(inputs), [inputs]);
  const areaHa = site.areas && site.areas.grossM2 > 0 ? site.areas.grossM2 / 1e4 : null;
  const model = useMemo(() => designerModel(nCur, design, areaHa), [nCur, design, areaHa]);
  const [engines, setEngines] = useState('halls'); // beside the halls they serve, or together in yards (OPEN-QUESTIONS 324)
  const [layout, setLayout] = useState('each'); // each building on its own (OPEN-QUESTIONS 325), or the campus as one block
  const [drawing, setDrawing] = useState(null), [problem, setProblem] = useState(null);
  // The leader's scene comes with the run (OPEN-QUESTIONS 350): made after the ranking, for the view's first settings.
  // Another option, other settings or changed inputs: made here, as before.
  const key = useMemo(() => (option ? sceneKey({ site, nInputs: nCur, design, optionId: option.id, fitStatus: option.siteFit ? option.siteFit.status : '', engines, layout }) : null), [site, nCur, design, option, engines, layout]);
  const fromRun = !!(key && madeScene(run, key));
  const scene = useMemo(() => (!model.ok ? null : madeScene(run, key) || sceneOf({ site, model, option, nInputs: nRun, engines, layout })), [run, key, site, model, option, nRun, engines, layout]);
  const planned = option && option.sizing && option.sizing.energise && option.sizing.energise.planned, phase = nRun.load && nRun.load.phases && nRun.load.phases[0];
  const first = planned && planned[0] != null && phase && phase.date ? { date: phase.date, month: planned[0] } : null;
  const L = scene && scene.ok ? scene.limit : null;
  // The plan, in the site's own frame (metres east and north); room round the site to draw a bigger one.
  const xy = site.boundary.xy, ext = xy.reduce((m, [x, y]) => ({ x0: Math.min(m.x0, x), x1: Math.max(m.x1, x), y0: Math.min(m.y0, y), y1: Math.max(m.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const half = Math.max(300, 0.85 * Math.max(ext.x1 - ext.x0, ext.y1 - ext.y0)), cx = (ext.x0 + ext.x1) / 2, cy = (ext.y0 + ext.y1) / 2;
  const finish = () => {
    if (!drawing || drawing.length < 3 || !update) return;
    const v = G.validateRing(drawing);
    if (!v.ok) { setProblem(`That outline cannot be used: ${v.errors.join('; ')}. Draw it again without crossing lines.`); return; }
    update('site.setbackByEdge', null); update('site.boundary', { points: drawing.map((q) => site.toLatLon(q)), source: 'drawn' });
    setDrawing(null); setProblem(null);
  };
  const planLabel = scene && scene.ok ? `Site plan: ${f0(areaHa || 0)} ha, ${scene.placedBuildings} buildings on the site${L ? `, ${f0(L.mwIT)} MW of IT` : ''}${drawing ? `; drawing a new outline, ${drawing.length} corners so far` : ''}` : 'Site plan';
  return (
    <div className="s3-panel" data-from-run={fromRun ? 'yes' : 'no'} data-leader-ms={run && run.siteLeader && run.siteLeader.ms != null ? run.siteLeader.ms : ''}>
      {option ? (
        <label className="small site-pick">Power plant of{' '}
          <select id="site3d-option" value={option.id} onChange={(e) => setOptionId(e.target.value)} title={`#${option.rank} ${option.name}`}>{optionList}</select>
        </label>
      ) : <p className="note">No option to show yet, so only the buildings are drawn. Run the simulation to add the power plant.</p>}
      <div className="s3-picks">
      <label className="small site-pick">Buildings{' '}
        <select id="site3d-layout" value={layout} onChange={(e) => setLayout(e.target.value)}><option value="each">Each placed on its own</option><option value="campus">As one campus block</option></select>
      </label>
      {scene && scene.ok && scene.enginesChoice ? (
        <label className="small site-pick">Engines{' '}
          <select id="site3d-engines" value={engines} onChange={(e) => setEngines(e.target.value)}><option value="halls">Beside the halls they serve</option><option value="yards">Together in yards</option></select>
        </label>
      ) : null}
      </div>
      {stale ? <p className="site-stale" role="status">The site inputs changed. The land and the buildings follow them now; the power plant is still the last run's and updates {computing ? 'when the run finishes (running now)' : 'after the next run: press Run simulation'}.</p> : null}
      {!model.ok ? (
        <div className="bd-errors" role="alert">
          <p>The building design needs a correction before the site can be drawn (the "Building" view has the inputs):</p>
          <ul>{Object.entries(model.errors).map(([k, m]) => <li key={k}>{(BUILDING_INPUTS.find((p) => p.key === k) || { label: k }).label}: {m}</li>)}</ul>
        </div>
      ) : !scene || !scene.ok ? <p className="empty">The site has no area to draw. Enter an area or draw a boundary.</p> : (
        <>
          <ITLimit limit={L} mwEach={model.campus.mwEach} id="site3d-limit" />
          <dl className="s3-facts">{factsOf(scene, model, L, areaHa).map(([a, b]) => <div key={b}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
          <div className="s3-plan">
            <CampusPlan scene={scene} toXY={(q) => site.toXYfromUV(q)} boundary={xy} poc={site.points.poc ? site.points.poc.xy : null} label={planLabel} testId="site3d-plan"
              base={{ x0: cx - half, x1: cx + half, y0: cy - half, y1: cy + half }} drawing={drawing} onAdd={(q) => setDrawing((d) => [...(d || []), q])} />
            <div className="s3-plan-side">
              {drawing ? (
                <>
                  <p className="small" role="status">Click on the plan to add the corners of the site, in order round it. {drawing.length >= 3 ? `${drawing.length} corners, about ${f0(ringArea(drawing) / 1e4)} ha.` : `${drawing.length} of at least 3 corners.`}</p>
                  <p className="site-btns">
                    <button type="button" className="chip-btn primary" onClick={finish} disabled={drawing.length < 3}>Finish the outline</button>
                    <button type="button" className="chip-btn" onClick={() => setDrawing((d) => d.slice(0, -1))} disabled={!drawing.length}>Undo the last corner</button>
                    <button type="button" className="chip-btn" onClick={() => { setDrawing(null); setProblem(null); }}>Cancel</button>
                  </p>
                </>
              ) : (
                <>
                  <p className="small" role="status">{L ? (L.complete ? `All ${L.wanted} buildings fit, with all the infrastructure they need.` : L.buildings ? `${L.buildings} of the ${L.wanted} buildings fit with all the infrastructure they need. The other ${L.wanted - L.buildings} are drawn beside the site, in red.` : `No building fits with the infrastructure it needs. All ${L.wanted} are drawn beside the site, in red.`) : `The campus as one block${scene.enclosed ? ' fits inside the buildable area' : ' does not fit inside the buildable area'}.`}</p>
                  {update ? <p className="site-btns"><button type="button" className="chip-btn primary" onClick={() => { setDrawing([]); setProblem(null); }}>Draw a site outline</button>{inputs.site && inputs.site.boundary ? <button type="button" className="chip-btn" onClick={() => { update('site.setbackByEdge', null); update('site.boundary', null); }}>Remove the outline, use the site area</button> : null}</p> : null}
                </>
              )}
              {problem ? <p className="site-problem" role="alert">{problem}</p> : null}
              <p className="small">The outline drawn here becomes the study's site boundary, so the results go out of date until the next run. The site's setback is kept clear. Each building's plot keeps the building design's gap from the next and from the campus substation, which goes nearest the grid connection. A building counts only when its standby yard, road, engines and its share of the campus plant and drainage ponds all find room. With fewer buildings, the option's plant is scaled to them; the run is not repeated.</p>
            </div>
          </div>
          <Site3D scene={scene} first={first} />
          <Site3DNotes scene={scene} />
        </>
      )}
    </div>
  );
}
