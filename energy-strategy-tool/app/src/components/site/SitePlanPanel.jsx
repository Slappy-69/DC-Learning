import React, { useMemo, useState } from 'react';
import Site3D, { Site3DNotes } from './Site3D.jsx';
import { pictureForPlan } from './SitePicturePanel.jsx';
import CampusPlan from './CampusPlan.jsx';
import { PLAN_LIMITS, PLAN_PLANTS, planInputs, planKeyOf, planSpecOf, plantNeedMW } from './sitePlan.js';
import { BUILDING_INPUTS } from '../../engine/building.js';
import { TECH, geometry as G, normalizeInputs, buildSiteModel } from '../../engine/index.js';

// The Site page (owner, 2026-12-22; OPEN-QUESTIONS 365): design the campus, press "Run site plan", see it in 3D, read
// whether everything fits, and send the full load or the load that fits to the simulation. It needs no simulation, and
// changes none until one of the load buttons is pressed.
const f0 = (x) => Math.round(x).toLocaleString('en-GB');
const f1 = (x) => Number(x).toLocaleString('en-GB', { maximumFractionDigits: 1 });
const many = (n, w) => `${f0(n)} ${w}${n === 1 ? '' : 's'}`;
const ringArea = (r) => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

// One number of the design. Empty: the study's own figure (shown as the placeholder) is used.
function Num({ id, label, unit = '', k, value, fallback, onSet, step = 1, hint = null }) {
  const [text, setText] = useState(null), [lo, hi] = PLAN_LIMITS[k];
  const commit = () => {
    if (text == null) return;
    const v = text.trim() === '' ? null : Number(text);
    if (v == null || Number.isFinite(v)) onSet(k, v == null ? null : Math.min(hi, Math.max(lo, k === 'buildings' ? Math.round(v) : v)));
    setText(null);
  };
  return (
    <label className="spl-field" htmlFor={id}><span>{label}</span>
      <span className="spl-in"><input id={id} type="number" inputMode="decimal" min={lo} max={hi} step={step} value={text != null ? text : value == null ? '' : value} placeholder={fallback} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} aria-describedby={hint ? `${id}-h` : undefined} />{unit ? <span className="unit">{unit}</span> : null}</span>
      {hint ? <span className="small" id={`${id}-h`}>{hint}</span> : null}
    </label>
  );
}

function Verdict({ plan, stale, working, onRunLoad, simulating }) {
  const { fits, checks, loads, spec, scene } = plan, L = scene.limit, { full, smaller, fewer } = loads, off = stale || working || simulating;
  const mw = (x) => `${f1(x.mw)} MW`, by = (x) => `${many(x.count, 'building')} of ${f1(x.mwEach)} MW`;
  return (
    <div className={`site-verdict ${fits ? 'ok' : 'bad'}`} id="site-verdict" role="status" data-fits={fits ? 'yes' : 'no'}>
      <p className="sv-title"><span aria-hidden="true">{fits ? '✓ ' : '✕ '}</span>{fits ? 'Everything fits' : 'It does not all fit'}</p>
      <p>{fits
        ? <>{by(full)}, {mw(full)} of IT, stand on the site with their power plant, roads and drainage ponds.{L && L.most > L.wanted ? ` There is room for ${L.atLeast ? 'at least ' : ''}${L.most} such buildings (${f0(L.mwIT)} MW).` : ''}</>
        : <>You designed {by(full)}, {mw(full)} of IT. {L ? (L.buildings ? `This site holds ${L.buildings} of them; the other ${L.wanted - L.buildings} ${L.wanted - L.buildings === 1 ? 'is' : 'are'} drawn beside it, in red.` : 'This site does not hold even one building of this size with all it needs.') : 'What has no room is flagged below.'}</>}</p>
      <ul className="sv-checks">{checks.map((c) => <li key={c.key}><span aria-hidden="true">{c.ok ? '✓ ' : '✕ '}</span><span className="sr-only">{c.ok ? 'Fits: ' : 'Does not fit: '}</span>{c.text}</li>)}</ul>
      <div className="sv-loads" role="group" aria-label="Run the simulation with">
        <p className="sv-ask">{fits ? 'Run the simulation with this load?' : 'Which load should the simulation use?'}</p>
        <div className="btn-row">
          <button type="button" className={fits ? 'chip-btn primary' : 'chip-btn'} id="run-full" disabled={off} onClick={() => onRunLoad(full)}>{fits ? `Run the simulation: ${mw(full)}` : `Full IT load: ${mw(full)}`}</button>
          {!fits && smaller ? <button type="button" className="chip-btn primary" id="run-smaller" disabled={off} onClick={() => onRunLoad(smaller)}>The load that fits: {mw(smaller)}</button> : null}
          {!fits && fewer ? <button type="button" className={`chip-btn${smaller ? '' : ' primary'}`} id="run-fewer" disabled={off} onClick={() => onRunLoad(fewer)}>{smaller ? 'Fewer buildings' : 'The load that fits'}: {mw(fewer)}</button> : null}
        </div>
        {!fits ? (
          <p className="small" id="fit-load-note">
            {plan.pending ? 'Working out the load that fits with every building kept…' : smaller ? `The load that fits keeps all ${spec.buildings} buildings, each of ${f1(smaller.mwEach)} MW instead of ${f1(spec.mwEach)}.` : `No size of building lets all ${spec.buildings} fit.`}
            {fewer ? ` Fewer buildings: ${by(fewer)}, as drawn.` : !smaller && !plan.pending ? ' Try fewer or smaller buildings, less on-site plant, or a larger site.' : ''}
          </p>
        ) : null}
        <p className="small">The load you choose becomes the study’s IT load (the Load page), and the simulation starts. It works out its own power supply{spec.gridMW !== spec.study.gridMW ? `, with the study’s grid connection of ${f0(spec.study.gridMW)} MW and not the ${f0(spec.gridMW)} MW designed here (change it on the Grid page)` : ''}. {stale ? 'The design changed since this plan: run the site plan again first.' : ''}</p>
      </div>
    </div>
  );
}

export default function SitePlanPanel({ inputs, update, site, run, option, optionList, optionId, setOptionId, planner, onRunPlan, onRunLoad, simulating }) {
  const { plan, status, step, error } = planner, working = status === 'running';
  const spec = useMemo(() => planSpecOf(inputs), [inputs]);
  const key = useMemo(() => planKeyOf(inputs, optionId), [inputs, optionId]);
  const stale = !!plan && plan.key !== key;
  const own = (inputs.siteDesign && inputs.siteDesign.plan) || {}, has = (k) => spec.given.includes(k);
  const set = (k, v) => { const next = { ...own }; if (v == null) delete next[k]; else next[k] = v; update('siteDesign.plan', next); };
  const [drawing, setDrawing] = useState(null), [problem, setProblem] = useState(null);
  const planSite = useMemo(() => (plan && plan.ok ? buildSiteModel(normalizeInputs(planInputs(plan.inputs, plan.spec))) : null), [plan && plan.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const scene = plan && plan.ok ? plan.scene : null, sameSite = !!planSite && planSite.key === site.key, shown = sameSite ? planSite : site;
  const areaHa = site.areas && site.areas.grossM2 > 0 ? site.areas.grossM2 / 1e4 : 0;
  const need = plantNeedMW({ ...spec, plantMW: null });
  // After a simulation the page still draws the design's own plant until an option's is picked, and says so (study
  // finding B-13; the owner, 2026-12-22, OPEN-QUESTIONS 365: the page runs apart from the simulation).
  const leader = run && optionList.length ? optionList[0] : null;
  // The plan's month slider counts from the first building's date (the design's own plant) or as the run did (an option's).
  const first = useMemo(() => {
    if (!plan || !plan.ok) return null;
    const ph = normalizeInputs(planInputs(plan.inputs, plan.spec)).load.phases[0], en = plan.option && plan.option.sizing && plan.option.sizing.energise, m = en && en.planned ? en.planned[0] : null;
    return ph && ph.date && m != null ? { date: ph.date, month: m } : null;
  }, [plan && plan.key]); // eslint-disable-line react-hooks/exhaustive-deps
  // The plan, in the site's own frame (metres east and north); room round the site to draw a bigger one.
  // The site picture, in the plan's frame and (for the 3D view) the scene's.
  const picOn = useMemo(() => pictureForPlan(inputs, shown), [inputs.siteImage, shown]); // eslint-disable-line react-hooks/exhaustive-deps
  const pic3d = picOn && planSite ? (() => { const p = pictureForPlan(inputs, planSite); return { src: p.src, opacity: p.opacity, uv: p.corners.map((q) => planSite.toUV(q)) }; })() : null;
  const xy = shown.boundary.xy, ext = xy.reduce((m, [x, y]) => ({ x0: Math.min(m.x0, x), x1: Math.max(m.x1, x), y0: Math.min(m.y0, y), y1: Math.max(m.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const half = Math.max(300, 0.85 * Math.max(ext.x1 - ext.x0, ext.y1 - ext.y0)), cx = (ext.x0 + ext.x1) / 2, cy = (ext.y0 + ext.y1) / 2;
  const finish = () => {
    if (!drawing || drawing.length < 3) return;
    const v = G.validateRing(drawing);
    if (!v.ok) { setProblem(`That outline cannot be used: ${v.errors.join('; ')}. Draw it again without crossing lines.`); return; }
    update('site.setbackByEdge', null); update('site.boundary', { points: drawing.map((q) => site.toLatLon(q)), source: 'drawn' });
    setDrawing(null); setProblem(null);
  };
  const planLabel = `Site plan: ${f0(areaHa)} ha${scene && sameSite && !drawing ? `, ${scene.placedBuildings} buildings on the site` : ''}${drawing ? `; drawing a new outline, ${drawing.length} corners so far` : ''}`;
  const z = plan && plan.ok && plan.option ? (scene.limit && scene.limit.option ? scene.limit.option : plan.option).sizing : null, units = (p, what) => (p && p.units > 0 ? [[`${f0(p.units)} × ${f1(p.unitMW)} MW`, what]] : []);
  const facts = plan && plan.ok ? [[`${scene.limit ? scene.limit.buildings : scene.placedBuildings} × ${f1(plan.model.mwEach)} MW`, 'buildings on the site'], [`${f0(plan.spec.gridMW)} MW`, 'grid connection'], ...units(z.prime, 'on-site plant'), ...units(z.backup, 'standby sets'), ...units(z.bridge, z.bridge && TECH[z.bridge.tech] && TECH[z.bridge.tech].rental ? 'rented plant' : plan.option.v && plan.option.v.C3 === 'remove' ? 'bridging plant, owned' : 'bridging plant, owned, then kept'), [`${f0(plan.areaHa)} ha`, 'site']] : [];
  return (
    <div className="s3-panel spl" data-plan={status} data-ms={plan ? plan.ms : ''}>
      <div className="spl-design">
        <div>
        <fieldset className="spl-inputs">
          <legend>Design the site</legend>
          <div className="spl-grid">
            <Num id="spl-buildings" k="buildings" label="Number of buildings" value={has('buildings') ? spec.buildings : null} fallback={String(spec.study.buildings)} onSet={set} />
            <Num id="spl-mweach" k="mwEach" label="IT load of each" unit="MW" step={0.5} value={has('mwEach') ? spec.mwEach : null} fallback={f1(spec.study.mwEach)} onSet={set} />
            <Num id="spl-grid" k="gridMW" label="Grid connection" unit="MW" value={has('gridMW') ? spec.gridMW : null} fallback={f0(spec.study.gridMW)} onSet={set} />
            {inputs.site.boundary ? null : <Num id="spl-area" k="areaHa" label="Site area" unit="ha" value={inputs.site.areaHa} fallback="" onSet={(k, v) => { if (v != null) update('site.areaHa', v); }} />}
            <label className="spl-field" htmlFor="spl-plant"><span>On-site power plant</span>
              <select id="spl-plant" value={option ? `run:${option.id}` : spec.plant} onChange={(e) => { const v = e.target.value; if (v.startsWith('run:')) setOptionId(v.slice(4)); else { setOptionId(null); set('plant', v); } }}>
                {PLAN_PLANTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                {run && optionList.length ? <optgroup label="From the last simulation">{optionList.map((o) => <option key={o.id} value={`run:${o.id}`}>#{o.rank} {o.name}</option>)}</optgroup> : null}
              </select>
            </label>
            {option || spec.plant === 'none' ? null : <Num id="spl-plantmw" k="plantMW" label="Size of the plant" unit="MW" value={has('plantMW') ? spec.plantMW : null} fallback={f0(need)} onSet={set} />}
            {option ? null : <Num id="spl-bess" k="batteryMWh" label="Batteries" unit="MWh" step={10} value={has('batteryMWh') ? spec.batteryMWh : null} fallback="0" onSet={set} />}
          </div>
          <p className="small" id="spl-sum"><strong>{many(spec.buildings, 'building')} of {f1(spec.mwEach)} MW: {f1(spec.itMW)} MW of IT</strong> on {f0(areaHa)} ha. Empty boxes use the figure shown in grey{option ? '; the plant is the simulation’s, scaled to this load' : spec.plant !== 'none' && spec.plantMW == null ? need > 0 ? `: the plant covers what the grid does not at ${spec.peakFactor.toLocaleString('en-GB', { maximumFractionDigits: 3 })} × the IT load (the maximum PUE entered), plus one spare unit in ten` : `: the grid connection carries the whole load at ${spec.peakFactor.toLocaleString('en-GB', { maximumFractionDigits: 3 })} × the IT load (the maximum PUE entered), so no plant is drawn` : ''}. Change the building itself under “Building”.</p>
          {leader ? (
            <p className="small spl-whose" id="spl-whose">{option
              ? <><strong>This is the plant of #{option.rank} of the last simulation</strong>{option.id === leader.id ? ', the leader' : ''}: {option.name}.{option.id === leader.id ? '' : <> <button type="button" className="link-btn" onClick={() => setOptionId(leader.id)}>Use the leader’s plant (#{leader.rank})</button></>}</>
              : <><strong>This is the design’s own plant, not the leader’s.</strong> The last simulation’s leader is #{leader.rank} {leader.name}. <button type="button" className="link-btn" id="spl-use-leader" onClick={() => setOptionId(leader.id)}>Use the leader’s plant</button></>}</p>
          ) : null}
          <details className="spl-more"><summary>How it is laid out</summary>
            <div className="s3-picks">
              <label className="small site-pick">Buildings{' '}<select id="site3d-layout" value={spec.layout} onChange={(e) => set('layout', e.target.value === 'each' ? null : e.target.value)}><option value="each">Each placed on its own</option><option value="campus">As one campus block</option></select></label>
              <label className="small site-pick">High-speed engines{' '}<select id="site3d-engines" value={spec.engines} onChange={(e) => set('engines', e.target.value === 'halls' ? null : e.target.value)}><option value="halls">Beside the halls they serve</option><option value="yards">Together in yards</option></select></label>
            </div>
          </details>
        </fieldset>
      <div className="spl-run">
        <button type="button" className="btn-primary" id="run-site-plan" onClick={onRunPlan} disabled={working && !stale}><span aria-hidden="true">▶ </span>Run site plan</button>
        <p className="small" role="status" id="site-plan-status">{working ? <><span className="spinner" aria-hidden="true" /> {step || 'Working'}…</> : error ? `The site plan could not be made: ${error}` : stale ? <><span aria-hidden="true">▲ </span><strong>Out of date:</strong> the design changed since this plan. Press Run site plan to update it.</> : plan ? `Up to date. Made in ${f1(plan.ms / 1000)} s.` : 'No simulation is needed for this.'}</p>
      </div>
        </div>
        <div className="spl-map">
          <CampusPlan scene={sameSite ? scene : null} toXY={(q) => shown.toXYfromUV(q)} boundary={xy} picture={picOn} poc={site.points.poc ? site.points.poc.xy : null} label={planLabel} testId="site3d-plan"
            base={{ x0: cx - half, x1: cx + half, y0: cy - half, y1: cy + half }} drawing={drawing} onAdd={(q) => setDrawing((d) => [...(d || []), q])} />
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
            <p className="site-btns">
              <button type="button" className="chip-btn" onClick={() => { setDrawing([]); setProblem(null); }}>Draw a site outline</button>
              {inputs.site.boundary ? <button type="button" className="chip-btn" onClick={() => { update('site.setbackByEdge', null); update('site.boundary', null); }}>Remove the outline, use the site area</button> : null}
            </p>
          )}
          {problem ? <p className="site-problem" role="alert">{problem}</p> : null}
        </div>
      </div>
      {plan && !plan.ok ? (
        <div className="bd-errors" role="alert"><p>The site plan needs a correction first{plan.errors.site ? '' : ' (the “Building” view has the inputs)'}:</p>
          <ul>{Object.entries(plan.errors).map(([k, m]) => <li key={k}>{k === 'site' ? '' : `${(BUILDING_INPUTS.find((p) => p.key === k) || { label: k }).label}: `}{m}</li>)}</ul></div>
      ) : plan ? (
        <>
          <Verdict plan={plan} stale={stale} working={working} onRunLoad={onRunLoad} simulating={simulating} />
          <dl className="s3-facts">{facts.map(([a, b]) => <div key={b}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
          <Site3D key={plan.key} scene={scene} first={first} picture={pic3d} />
          {pic3d ? null : <p className="small">To draw this over a satellite picture of the site, upload one under “Site details” below.</p>}
          <Site3DNotes scene={scene} caption="What is drawn, against the design" own={!!(plan.option && plan.option.own)} />
        </>
      ) : null}
    </div>
  );
}
