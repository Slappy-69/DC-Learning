import React, { useEffect, useMemo, useRef, useState } from 'react';
import SitePlan, { planExtent } from './site/SitePlan.jsx';
import SiteEditor, { TypedCoords } from './site/SiteEditor.jsx';
import BuildingDesigner, { DESIGN_VIEWS } from './site/BuildingDesigner.jsx';
import Site3DPanel from './site/Site3DPanel.jsx';
import SitePicturePanel, { pictureForPlan } from './site/SitePicturePanel.jsx';
import { cleanSitePicture, scaleByTwoPoints, twoPointScaleProblem, widenExtent, PICTURE_MAX_WIDTH_M } from '../engine/sitepicture.js';
import { normalizeInputs, buildSiteModel, siteKey, EXCLUSION_TYPES, geometry as G } from '../engine/index.js';
import { listedOptions } from '../engine/detail.js';
import SiteCloseUp from './site/SiteCloseUp.jsx';
import SiteFacts from './site/SiteFacts.jsx';
import { withFittedLoad } from './site/fitLoad.js';

// Site tab (owner, 2026-12-21: "Yes remove the old plan / I also want the logic of the site tab in the app to be more like
// the artifact"; OPEN-QUESTIONS 360). One page, as the "Advanced site planning" page works: the most IT the site holds, the
// plan to draw the outline on, and the site in 3D (Site3DPanel.jsx). Under it, folded, the site details: the picture to
// trace, the close-up map, the connection points, exclusions, height zones and receptors. Then the building designer's
// views (the building, the area schedule, the plant and checks, the comparison with today's tool). Space planning only:
// nothing here changes a result. The flat block plan that was "Campus layout" is gone.
const SITE_VIEWS = [['site3d', 'Site'], ...DESIGN_VIEWS];

function ViewNav({ view, setView }) {
  return (
    <div className="site-views" role="group" aria-label="Site tab view">
      {SITE_VIEWS.map(([k, l]) => <button key={k} type="button" className="chip-btn" aria-pressed={view === k} onClick={() => setView(k)} data-view={k}>{l}</button>)}
    </div>
  );
}

// Site models by site key (building one rasterises the site, so it is cached; small LRU).
const siteCache = new Map();
// Also used by the Dispatch and Sensitivity tabs, which re-run one option on the run's site model.
export function siteFor(nInputs) {
  const key = siteKey(nInputs);
  let m = siteCache.get(key);
  if (!m) {
    m = buildSiteModel(nInputs);
    siteCache.set(key, m);
    while (siteCache.size > 6) siteCache.delete(siteCache.keys().next().value);
  } else { siteCache.delete(key); siteCache.set(key, m); }
  return m;
}
const PLAN_LAYERS = { boundary: true, setbacks: true, exclusions: true, blocks: false, rings: false, flags: true, points: true, dims: true, edges: false };

function Legend() {
  return (
    <div className="sp-legend" aria-label="Plan legend" role="group">
      <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" width="17" height="12" fill="none" stroke="var(--plan-excl)" strokeWidth="1.5" /><path d="M2,11 L9,2 M8,12 L16,2" stroke="var(--plan-excl)" /></svg> Hard exclusion</span>
      <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" width="17" height="12" fill="none" stroke="var(--plan-soft)" strokeWidth="1.5" strokeDasharray="4 2" /></svg> Soft exclusion</span>
      <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" width="17" height="12" fill="none" stroke="var(--plan-zone)" strokeWidth="1.5" strokeDasharray="2 3" /></svg> Height zone</span>
      <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" width="17" height="12" fill="none" stroke="var(--ink-3)" strokeDasharray="5 3" /></svg> Setback line</span>
      <span><svg className="sw-svg" width="14" height="14" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="5" fill="var(--accent)" /></svg> Grid POC</span>
      <span><svg className="sw-svg" width="14" height="14" aria-hidden="true" focusable="false"><path d="M2,12 L7,2 L12,12 Z" fill="var(--ink-2)" /></svg> Access</span>
      <span><svg className="sw-svg" width="14" height="14" aria-hidden="true" focusable="false"><rect x="2" y="2" width="10" height="10" fill="var(--src-gas)" /></svg> Gas main</span>
      <span><svg className="sw-svg" width="14" height="14" aria-hidden="true" focusable="false"><path d="M7,1 L13,12 L1,12 Z" fill="var(--bad)" /></svg> Noise receptor</span>
    </div>
  );
}

function DrawBanner({ edit, draft, onFinish, onUndo, onCancel, onTyped, error, onScale, dist = '', setDist = () => {} }) {
  const poly = edit.shape === 'polygon';
  if (edit.shape === 'line') {
    // The picture's scale (OPEN-QUESTIONS 310): two points a known distance apart, then the distance.
    const d = parseFloat(dist);
    return (
      <div className="draw-banner" role="region" aria-label={`Drawing ${edit.label}`}>
        <p><strong>Set the picture's scale:</strong> click two points on the picture a known distance apart ({draft.length} of 2 so far), for example the two ends of Google Earth's scale bar or of a line you measured there, then type the distance. A third click moves the second point.</p>
        <div className="btn-row">
          <label className="inline" htmlFor="scale-dist">Distance between the two points
            <input id="scale-dist" type="number" inputMode="decimal" min={1} max={PICTURE_MAX_WIDTH_M} step={1} value={dist} onChange={(e) => setDist(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && draft.length === 2 && d > 0) onScale(d); }} /> m
          </label>
          <button type="button" className="chip-btn" disabled={draft.length < 2 || !(d > 0)} onClick={() => onScale(d)}>Set the scale</button>
          <button type="button" className="chip-btn" disabled={!draft.length} onClick={onUndo}>Undo last point</button>
          <button type="button" className="chip-btn" onClick={onCancel}>Cancel</button>
        </div>
        {error ? <p className="flag-text" role="alert">{error}</p> : null}
      </div>
    );
  }
  return (
    <div className="draw-banner" role="region" aria-label={`Drawing ${edit.label}`}>
      <p><strong>{poly ? `Draw ${edit.label}` : `Place ${edit.label}`}:</strong> {poly
        ? `tap or click the plan to add corners (${draft.length} so far), then Finish.`
        : 'tap or click the plan.'} Keyboard: focus the plan; arrow keys move the crosshair 1 m (Shift: 10 m), Enter adds {poly ? 'a corner, Backspace removes the last one, F finishes' : 'the point'}, Escape cancels.</p>
      <div className="btn-row">
        {poly ? <button type="button" className="chip-btn" disabled={draft.length < 3} onClick={onFinish}>Finish shape</button> : null}
        {poly ? <button type="button" className="chip-btn" disabled={!draft.length} onClick={onUndo}>Undo last point</button> : null}
        <button type="button" className="chip-btn" onClick={onCancel}>Cancel</button>
      </div>
      {error ? <p className="flag-text" role="alert">{error}</p> : null}
      <TypedCoords shape={edit.shape} initial={edit.initial || ''} onUse={onTyped} buttonText={poly ? 'Use typed corners' : 'Use typed point'} />
    </div>
  );
}

// The site fit drawn with an option: the leader's was made after the ranking when the run skipped it (work package 13).
function fitOf(run, o) {
  const made = run && run.siteLeader && run.siteLeader.optionId === o.id && run.siteLeader.layout ? run.siteLeader.layout.siteFit : null;
  return made || o.siteFit;
}

// The Site tab's own state, kept while the tab is away (Sonnet review N-4, 2026-12-18). A run takes the results tabs
// away until it finishes (the last run's results are let go when it starts), and choosing another tab does too, so the
// view, a drawing in progress (a site outline, a point or the picture's two-point scale) and the
// last notice would be lost. They are kept here and come back with the tab. A drawing and its notice are dropped when
// the site changed meanwhile ("Load T1 example", "Reset to defaults", another study): their points belong to the
// plan of the site they were drawn on.
const kept = { view: 'site3d', details: false, edit: null, draft: [], drawError: '', notice: '', dist: '', siteKey: null };

// "Run with the IT load that fits" (owner, 2026-12-21; OPEN-QUESTIONS 356). Shown once the site has an outline.
function FitLoad({ inputs, update, fit, pending }) {
  if (!inputs.site || !inputs.site.boundary) return null;
  const on = inputs.site.fitLoad === true;
  const mw = (v) => v.toLocaleString('en-GB', { maximumFractionDigits: 1 });
  const n = fit ? `${fit.count} building${fit.count === 1 ? '' : 's'}` : '';
  return (
    <div className="fit-load">
      <label><input type="checkbox" id="fit-load" checked={on} onChange={(e) => update('site.fitLoad', e.target.checked ? true : undefined)} /> Run with the IT load that fits</label>
      <p className="small" role="status" id="fit-load-note">
        {pending ? 'Working out what fits on this outline…'
          : !fit ? 'What fits could not be worked out for this outline, so a run uses your typed load.'
            : fit.fits ? `All ${n} of your ${mw(fit.typedMW)} MW of IT fit on this outline.`
              : fit.fittedMW > 0 ? <><strong>This outline holds {mw(fit.fittedMW)} MW of IT: {n} of {mw(fit.mwEach)} MW each. You typed {mw(fit.typedMW)} MW</strong> ({mw(fit.typedEach)} MW each). {on ? 'The next run uses the smaller load; your typed load is not changed.' : 'Ticked, the next run uses the smaller load.'}</>
                : `No building size fits all ${n} on this outline, so a run uses your typed ${mw(fit.typedMW)} MW.`}
        {fit && !pending ? ' Buildings, campus substation and drainage ponds only: the power plant is checked after the run.' : ''}
      </p>
    </div>
  );
}

export default function SiteView({ fit = null, fitPending = false, run, inputs, update, optionId, setOptionId, computing, focusPlan = false, onPlanFocused = null }) {
  // With no run the "run" site is the one being edited: nothing is out of date, and there is no option to show.
  const nRun = useMemo(() => normalizeInputs(run ? run.inputs : inputs), [run ? run.inputs : inputs]); // eslint-disable-line react-hooks/exhaustive-deps
  const runSite = useMemo(() => siteFor(nRun), [nRun]);
  // With the tick box on, the buildings are drawn at the size the next run will use (OPEN-QUESTIONS 356).
  const nCur = useMemo(() => normalizeInputs(withFittedLoad(inputs, fit)), [inputs, fit]);
  const fitBox = <FitLoad inputs={inputs} update={update} fit={fit} pending={fitPending} />;
  const editSite = useMemo(() => siteFor(nCur), [nCur]);
  const stale = !!run && editSite.key !== runSite.key;

  const ranked = useMemo(() => (run ? run.options.slice().sort((a, b) => a.rank - b.rank) : []), [run && run.options]); // eslint-disable-line react-hooks/exhaustive-deps
  const option = (optionId != null && ranked.find((o) => o.id === optionId)) || ranked[0] || null;
  const optionList = useMemo(() => listedOptions(ranked, option).map((o) => <option key={o.id} value={o.id}>#{o.rank} {o.name}</option>), [ranked, option]);
  const sameSite = kept.siteKey === editSite.key; // the kept drawing belongs to this site's plan
  const [edit, setEdit] = useState(() => (sameSite ? kept.edit : null)); // { kind, shape, label, meta, initial }
  const [draft, setDraft] = useState(() => (sameSite ? kept.draft : []));
  const [drawError, setDrawError] = useState(() => (sameSite ? kept.drawError : ''));
  const [scaleDist, setScaleDist] = useState(() => (sameSite ? kept.dist : ''));
  const [notice, setNotice] = useState(() => (sameSite ? kept.notice : ''));
  const [view, setView] = useState(() => kept.view);
  const [detailsOpen, setDetailsOpen] = useState(() => kept.details); // "Site details" stays as the reader left it
  const planRef = useRef(null);
  useEffect(() => { Object.assign(kept, { view, edit, draft, drawError, notice, dist: scaleDist, siteKey: editSite.key }); });

  const site = editSite; // the plan always shows the current site inputs; blocks only when the run matches them
  // "Skip to site plan" (review O4): focus the plan once the Site tab has rendered it.
  useEffect(() => {
    if (!focusPlan) return;
    if (view !== 'site3d') { setView('site3d'); return; } // the plan is on the first view; a kept view may be another
    const el = typeof document !== 'undefined' ? document.getElementById('site-plan') : null;
    if (el) { const box = el.closest('details'); if (box) box.open = true; el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start' }); }
    if (onPlanFocused) onPlanFocused();
  }, [focusPlan, view]); // eslint-disable-line react-hooks/exhaustive-deps
  const startEdit = (e) => {
    setEdit(e); setDraft([]); setDrawError(''); setNotice(''); setScaleDist('');
    kept.details = true; setDetailsOpen(true);
    setTimeout(() => { const el = document.getElementById('site-plan'); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); } }, 0);
  };
  const endEdit = (msg) => { setEdit(null); setDraft([]); setDrawError(''); if (msg) setNotice(msg); };
  const commitShape = (e, ll) => {
    const s = inputs.site;
    const ex = Array.isArray(s.exclusions) ? s.exclusions : [];
    const zs = Array.isArray(s.heightZones) ? s.heightZones : [];
    const rs = Array.isArray(s.receptors) ? s.receptors : [];
    switch (e.kind) {
      case 'boundary': update('site.setbackByEdge', null); update('site.boundary', { points: ll, source: e.typed ? 'typed' : 'drawn' }); return run ? 'Site boundary set. All options are re-screened.' : 'Site boundary set.';
      case 'exclusion': update('site.exclusions', [...ex, { name: `${EXCLUSION_TYPES[e.meta.type].label} ${ex.length + 1}`, type: e.meta.type, points: ll }]); return 'Exclusion added.';
      case 'zone': update('site.heightZones', [...zs, { name: `Height zone ${zs.length + 1}`, limitM: e.meta.limitM, points: ll }]); return 'Height zone added.';
      case 'receptorArea': update('site.receptors', [...rs, { name: `Receptor ${rs.length + 1}`, points: ll }]); return 'Receptor area added.';
      case 'receptor': update('site.receptors', [...rs, { name: `Receptor ${rs.length + 1}`, point: ll[0] }]); return 'Receptor added.';
      case 'poc': update('site.poc', ll[0]); return 'Grid POC placed.';
      case 'gas': update('site.gasMain', ll[0]); return 'Gas main placed.';
      case 'access': update('site.access', [...(Array.isArray(s.access) ? s.access : []), ll[0]]); return 'Access point added.';
      default: return '';
    }
  };
  const onAddPoint = (xy) => {
    if (!edit) return;
    if (edit.shape === 'point') { endEdit(commitShape(edit, [site.toLatLon(xy)])); return; }
    setDrawError('');
    if (edit.shape === 'line') { setDraft((d) => (d.length >= 2 ? [d[0], xy] : [...d, xy])); return; }
    setDraft((d) => [...d, xy]);
  };
  const onFinish = () => {
    if (!edit || edit.shape !== 'polygon') return;
    if (draft.length < 3) { setDrawError('Add at least 3 corners.'); return; }
    const v = G.validateRing(draft);
    if (!v.ok) { setDrawError(`Shape not valid: ${v.errors.join('; ')}.`); return; }
    endEdit(commitShape(edit, draft.map((p) => site.toLatLon(p))));
  };
  const onTyped = (ll) => { if (edit) endEdit(commitShape({ ...edit, typed: true }, ll)); };
  // The site picture (OPEN-QUESTIONS 310): its scale from two clicked points, and what the plans draw.
  const onScale = (distanceM) => {
    const pic = cleanSitePicture(inputs.siteImage);
    if (!edit || edit.kind !== 'scale' || !pic || draft.length < 2) return;
    // A distance that would make the picture smaller or larger than its width field allows is refused, with the reason
    // (Sonnet review N-11 (c): 1e9 m stretched the plan to the picture's corners).
    const why = twoPointScaleProblem(pic, draft[0], draft[1], distanceM);
    if (why) { setDrawError(why); return; }
    update('siteImage', scaleByTwoPoints(pic, draft[0], draft[1], distanceM));
    endEdit('Picture scale set. Draw the site outline on the picture when it lines up.');
  };
  const picPlan = useMemo(() => pictureForPlan(inputs, editSite), [inputs.siteImage, editSite]); // eslint-disable-line react-hooks/exhaustive-deps
  const banner = edit ? <DrawBanner edit={edit} draft={draft} error={drawError} onFinish={onFinish} onUndo={() => setDraft((d) => d.slice(0, -1))} onCancel={() => endEdit('Drawing cancelled.')} onTyped={onTyped} onScale={onScale} dist={scaleDist} setDist={setScaleDist} /> : null;
  const planMode = edit ? (edit.shape === 'point' ? 'place' : 'draw') : 'view';
  const planEdit = { mode: planMode, draft, onAddPoint, onFinish, onCancel: () => endEdit('Drawing cancelled.'), onUndo: () => setDraft((d) => d.slice(0, -1)), editing: !!edit };

  if (view === 'site3d') {
    const planLabel = edit ? `Site plan, ${edit.shape === 'polygon' ? 'drawing' : 'placing'} ${edit.label}` : 'Site plan: outline, constraints and connection points';
    return (
      <section className="site" aria-labelledby="site-h">
        <div className="site-head"><h2 id="site-h">Site</h2></div>
        <ViewNav view={view} setView={setView} />
        {fitBox}
        <p className="small bd-intro">Draw your site outline and each building finds its own place inside it, with the most IT the site holds. Space planning only: it changes no cost, score, rank or PDF page.</p>
        <Site3DPanel inputs={inputs} nCur={nCur} nRun={nRun} run={run} site={editSite} option={option} optionList={optionList} setOptionId={setOptionId} stale={stale} computing={computing} update={update} />
        <details className="site-details" open={detailsOpen || !!edit} onToggle={(e) => { kept.details = e.currentTarget.open; setDetailsOpen(e.currentTarget.open); }}>
          <summary>Site details: picture, map, connection points and exclusions</summary>
          {notice ? <p className="small" role="status">{notice}</p> : null}
          <SitePicturePanel inputs={inputs} site={editSite} update={update} startEdit={startEdit} editing={edit} idPrefix="pic-campus" />
          {banner}
          <SitePlan site={editSite} res={null} layers={PLAN_LAYERS} mode={planMode} draft={draft} picture={picPlan} extent={picPlan ? widenExtent(planExtent(editSite, draft), picPlan.corners) : null}
            onAddPoint={onAddPoint} onFinish={onFinish} onCancel={() => endEdit('Drawing cancelled.')} onUndo={() => setDraft((d) => d.slice(0, -1))}
            svgId="site-plan" label={planLabel} describeId="site-plan-desc" />
          <p id="site-plan-desc" className="note">{edit ? 'Drawing mode. ' : ''}Plain plan, no map tiles; flat ground.</p>
          <Legend />
          <SiteFacts site={editSite} />
          <SiteCloseUp inputs={inputs} site={editSite} />
          <SiteEditor inputs={inputs} site={editSite} update={update} startEdit={startEdit} editing={edit} />
        </details>
      </section>
    );
  }
  return (
    <section className="site" aria-labelledby="site-h">
      <div className="site-head"><h2 id="site-h">Site: building design</h2></div>
      <ViewNav view={view} setView={setView} />
      {fitBox}
      <p className="small bd-intro">Space planning only: the building design changes no cost, score, rank or PDF page. It needs no run (OPEN-QUESTIONS 296 and 355).</p>
      {view === 'onsite' && stale ? <p className="site-stale" role="status">The site inputs changed. The drawing follows them now; the results update {computing ? 'when the run finishes (running now)' : 'after the next run: press Run simulation'}.</p> : null}
      {view === 'onsite' && notice ? <p className="small" role="status">{notice}</p> : null}
      {view === 'onsite' ? <SitePicturePanel inputs={inputs} site={editSite} update={update} startEdit={startEdit} editing={edit} idPrefix="pic-onsite" /> : null}
      {view === 'onsite' ? banner : null}
      <BuildingDesigner inputs={inputs} nInputs={nCur} update={update} view={view} run={run} site={editSite} picture={picPlan} planEdit={planEdit} siteAreaHa={editSite.areas && editSite.areas.grossM2 > 0 ? editSite.areas.grossM2 / 1e4 : null}
        plant={view === 'onsite' && option ? { option, fit: fitOf(run, option), optionList, setOptionId, nRun, stale, computing } : null} />
    </section>
  );
}
