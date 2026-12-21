import React, { useEffect, useMemo, useRef, useState } from 'react';
import SitePlan, { SourceSwatch, planExtent } from './site/SitePlan.jsx';
import SiteFitPanel, { FitBadge } from './site/SiteFitPanel.jsx';
import SiteEditor, { TypedCoords } from './site/SiteEditor.jsx';
import BlocksTable from './site/BlocksTable.jsx';
import BuildingDesigner, { DESIGN_VIEWS } from './site/BuildingDesigner.jsx';
import Site3DPanel from './site/Site3DPanel.jsx';
import SitePicturePanel, { pictureForPlan } from './site/SitePicturePanel.jsx';
import { cleanSitePicture, scaleByTwoPoints, twoPointScaleProblem, widenExtent, PICTURE_MAX_WIDTH_M } from '../engine/sitepicture.js';
import { normalizeInputs, buildSiteModel, siteKey, layoutForOption, viewSetting, SOURCE_LABEL, EXCLUSION_TYPES, geometry as G } from '../engine/index.js';
import { listedOptions } from '../engine/detail.js';
import SiteCloseUp from './site/SiteCloseUp.jsx';
import { madeLayout } from './site/leaderSite.js';
import { withFittedLoad } from './site/fitLoad.js';
import { onRunRelease } from '../runCaches.js';

// Site tab (BRIEF §10.7, §10.6, §5.2): 2D plan of one option (the leader unless another is chosen) with
// layers, scale bar, north arrow and dimensions on hover and keyboard focus; site-fit panel; small
// multiples of the top options at one scale; the plan as a table; and the site editor (area + aspect,
// draw, typed coordinates, GeoJSON/KML import). Layouts are recomputed on demand with the run's own
// functions (HOOKS.layout), so the plan is the layout the option's site-fit status came from.
// Work package 43 (OPEN-QUESTIONS 291 to 297): five views; a sixth, "Buildings on the site" (the designed campus on
// the real site plan; owner, 2026-12-14; OPEN-QUESTIONS 307), sits after "Campus layout". "Campus layout" (the first, as before) and the building
// designer's four (the building in 3D and plan, the area schedule, the plant and checks, the comparison with today's
// tool), for space planning only: the designer changes no result and needs no run of its own. Before a run (run is null)
// the same views are shown on the ribbon's "Site" page (owner, 2026-12-19; OPEN-QUESTIONS 355, which changes 311's
// reading 2): the site, the outline and the buildings, with no option, plant layout, site fit or table. A seventh, "Site in 3D" (owner,
// 2026-12-15; OPEN-QUESTIONS 317): the designed campus and the power plant of the option shown, after "Buildings on the site".
const SITE_VIEWS = [['campus', 'Campus layout'], ...DESIGN_VIEWS.filter(([k]) => k === 'onsite'), ['site3d', 'Site in 3D'], ...DESIGN_VIEWS.filter(([k]) => k !== 'onsite')];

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
// Layouts by run and option (rescoring does not change them). Let go when a new run starts (known issue 78). The
// leader's comes with the run (OPEN-QUESTIONS 350): it is put in this cache when shown, so it goes with it.
const layoutCache = new Map();
onRunRelease('site layouts', () => { const n = layoutCache.size; layoutCache.clear(); return n; });
function layoutFor(run, site, nInputs, o) {
  const key = `${run.inputHash || ''}|${site.key}|${o.id}|${o.layoutKey || ''}`;
  let r = layoutCache.get(key);
  if (!r) {
    r = madeLayout(run, site, o) || layoutForOption(site, nInputs, o);
    layoutCache.set(key, r);
    while (layoutCache.size > 48) layoutCache.delete(layoutCache.keys().next().value);
  }
  return r;
}
function cachedLayout(run, site, o) {
  return layoutCache.get(`${run.inputHash || ''}|${site.key}|${o.id}|${o.layoutKey || ''}`) || null;
}

export function smallMultiplesCount() {
  const n = Math.floor(Number(viewSetting('site.smallMultiples')));
  return n >= 0 ? n : 6;
}

const LAYERS = [
  ['boundary', 'Boundary'], ['setbacks', 'Setbacks'], ['exclusions', 'Exclusions and height zones'], ['blocks', 'Blocks'],
  ['rings', 'Clearance rings'], ['flags', 'Flags'], ['points', 'POC, access, gas, receptors'], ['dims', 'Dimensions'], ['edges', 'Edge numbers'],
];

function Legend({ res }) {
  const srcs = res ? [...new Set([...res.bs.ground.map((b) => b.source), ...(res.layout.fill && res.layout.fill.areaM2 > 0 ? ['solar'] : [])])] : [];
  return (
    <div className="sp-legend" aria-label="Plan legend" role="group">
      {srcs.map((s) => <span key={s}><SourceSwatch src={s} /> {SOURCE_LABEL[s] || s}</span>)}
      <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" width="17" height="12" fill="none" stroke="var(--plan-excl)" strokeWidth="1.5" /><path d="M2,11 L9,2 M8,12 L16,2" stroke="var(--plan-excl)" /></svg> Hard exclusion</span>
      <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" width="17" height="12" fill="none" stroke="var(--plan-soft)" strokeWidth="1.5" strokeDasharray="4 2" /></svg> Soft exclusion</span>
      <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" width="17" height="12" fill="none" stroke="var(--plan-zone)" strokeWidth="1.5" strokeDasharray="2 3" /></svg> Height zone</span>
      <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" width="17" height="12" fill="none" stroke="var(--ink-3)" strokeDasharray="5 3" /></svg> Setback line</span>
      <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="1.5" y="1.5" width="15" height="10" fill="none" stroke="var(--bad)" strokeWidth="2.5" /></svg> Flagged block (!)</span>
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

function SmallMultiples({ run, site, items, selectedId, onSelect }) {
  const ext = useMemo(() => planExtent(site), [site]);
  const [ready, setReady] = useState(0);
  const sig = items.map((o) => o.id).join(',');
  useEffect(() => { setReady(0); }, [sig, site]);
  useEffect(() => {
    if (ready >= items.length) return undefined;
    const t = setTimeout(() => {
      const nIn = normalizeInputs(run.inputs);
      layoutFor(run, site, nIn, items[ready]);
      setReady((r) => r + 1);
    }, 0);
    return () => clearTimeout(t);
  }, [ready, sig, site]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!items.length) return null;
  const spanM = Math.round(ext.x1 - ext.x0);
  return (
    <section className="site-multiples" aria-labelledby="mult-h">
      <h3 id="mult-h">Top {items.length} options at the same scale</h3>
      <p className="note">Each thumbnail spans {spanM.toLocaleString('en-GB')} m east–west, north up. Choose one to show its plan, site fit and table above.</p>
      <div className="multiples">
        {items.map((o, i) => {
          const r = cachedLayout(run, site, o);
          const sf = o.siteFit && o.siteFit.skipped && r ? r.siteFit : o.siteFit;
          const lt = sf && !sf.skipped ? sf.landTakeHa : null;
          return (
            <button key={o.id} type="button" className="multiple" aria-pressed={o.id === selectedId} onClick={() => onSelect(o.id)} data-id={o.id}>
              {r ? <SitePlan site={site} res={r} small extent={ext} initialWidth={240} svgId={`mult-${i}`} /> : <span className="mult-wait" aria-hidden="true">Laying out…</span>}
              <span className="mt">#{o.rank} {o.name}</span>
              <span className="mt">{sf ? <FitBadge s={sf.status} /> : null}{lt != null ? ` ${lt.toFixed(2)} ha on site` : ''}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// The Site tab's own state, kept while the tab is away (Sonnet review N-4, 2026-12-18). A run takes the results tabs
// away until it finishes (the last run's results are let go when it starts), and choosing another tab does too, so the
// view, the plan's layers, a drawing in progress (a site outline, a point or the picture's two-point scale) and the
// last notice would be lost. They are kept here and come back with the tab. A drawing and its notice are dropped when
// the site changed meanwhile ("Load T1 example", "Reset to defaults", another study): their points belong to the
// plan of the site they were drawn on.
const kept = { view: 'campus', layers: null, edit: null, draft: [], drawError: '', notice: '', dist: '', siteKey: null };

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
  const res = option && !stale ? layoutFor(run, runSite, nRun, option) : null;
  // An option the run did not lay out (large campus, work package 13) takes the site fit of its on-demand layout. The
  // option shown gives that status in the list too, so its line there, the closed control's title and the badge agree
  // (browser check B20, 2026-12-14: the launch study's leader read "Not laid out" in the list, "Does not fit" beside it).
  const f = option ? (option.siteFit && option.siteFit.skipped && res ? res.siteFit : option.siteFit) : null;
  const fShown = f ? f.status : '';
  const optionList = useMemo(() => listedOptions(ranked, option).map((o) => <option key={o.id} value={o.id}>#{o.rank} {o.name} · {o === option ? fShown : o.siteFit ? o.siteFit.status : ''}</option>), [ranked, option, fShown]);
  const nMult = smallMultiplesCount();
  const multiples = useMemo(() => ranked.slice(0, nMult), [ranked, nMult]);

  const sameSite = kept.siteKey === editSite.key; // the kept drawing belongs to this site's plan
  const [layers, setLayers] = useState(() => kept.layers || { boundary: true, setbacks: true, exclusions: true, blocks: true, rings: false, flags: true, points: true, dims: true, edges: false });
  const [edit, setEdit] = useState(() => (sameSite ? kept.edit : null)); // { kind, shape, label, meta, initial }
  const [draft, setDraft] = useState(() => (sameSite ? kept.draft : []));
  const [drawError, setDrawError] = useState(() => (sameSite ? kept.drawError : ''));
  const [scaleDist, setScaleDist] = useState(() => (sameSite ? kept.dist : ''));
  const [active, setActive] = useState(null);
  const [notice, setNotice] = useState(() => (sameSite ? kept.notice : ''));
  const [view, setView] = useState(() => kept.view);
  const planRef = useRef(null);
  useEffect(() => { Object.assign(kept, { view, layers, edit, draft, drawError, notice, dist: scaleDist, siteKey: editSite.key }); });

  const site = editSite; // the plan always shows the current site inputs; blocks only when the run matches them
  // "Skip to site plan" (review O4): focus the plan once the Site tab has rendered it.
  useEffect(() => {
    if (!focusPlan) return;
    if (view !== 'campus') { setView('campus'); return; } // the plan is on "Campus layout"; a kept view may be another
    const el = typeof document !== 'undefined' ? document.getElementById('site-plan') : null;
    if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start' }); }
    if (onPlanFocused) onPlanFocused();
  }, [focusPlan, view]); // eslint-disable-line react-hooks/exhaustive-deps
  const startEdit = (e) => {
    setEdit(e); setDraft([]); setDrawError(''); setNotice(''); setScaleDist('');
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
    return (
      <section className="site" aria-labelledby="site-h">
        <div className="site-head"><h2 id="site-h">Site in 3D</h2></div>
        <ViewNav view={view} setView={setView} />
        {fitBox}
        <p className="small bd-intro">The buildings of the building design and the power plant of one option, on the site, with the most IT the site holds. Space planning only: it changes no cost, score, rank or PDF page.</p>
        <Site3DPanel inputs={inputs} nCur={nCur} nRun={nRun} run={run} site={editSite} option={option} fit={f} optionList={optionList} setOptionId={setOptionId} stale={stale} computing={computing} update={update} />
      </section>
    );
  }
  if (view !== 'campus') {
    return (
      <section className="site" aria-labelledby="site-h">
        <div className="site-head"><h2 id="site-h">Site: building design</h2></div>
        <ViewNav view={view} setView={setView} />
        {fitBox}
        <p className="small bd-intro">Space planning only: the building design changes no cost, score, rank or PDF page. It needs no run (OPEN-QUESTIONS 296 and 355).</p>
        {view === 'onsite' ? <SitePicturePanel inputs={inputs} site={editSite} update={update} startEdit={startEdit} editing={edit} idPrefix="pic-onsite" /> : null}
        {view === 'onsite' && notice ? <p className="small" role="status">{notice}</p> : null}
        {view === 'onsite' ? banner : null}
        {view === 'onsite' && stale ? <p className="site-stale" role="status">The site inputs changed. The drawing follows them now; the results update {computing ? 'when the run finishes (running now)' : 'after the next run: press Run simulation'}.</p> : null}
        <BuildingDesigner inputs={inputs} nInputs={nCur} update={update} view={view} run={run} site={editSite} picture={picPlan} planEdit={planEdit}
          siteAreaHa={editSite.areas && editSite.areas.grossM2 > 0 ? editSite.areas.grossM2 / 1e4 : null}
          plant={view === 'onsite' ? { option, fit: f, optionList, setOptionId, nRun, stale, computing } : null} />
      </section>
    );
  }
  if (run && !option) return <section className="site"><h2>Site</h2><ViewNav view={view} setView={setView} /><p className="empty">No options to lay out. Site fit needs a site boundary or an area.</p></section>;
  const placedN = res ? res.layout.placed.length : 0;
  const planLabel = edit ? `Site plan, ${edit.shape === 'polygon' ? 'drawing' : 'placing'} ${edit.label}` : !option ? 'Site plan, before the run: no plant laid out' : `Site plan of #${option.rank} ${option.name}: ${f ? f.status : ''}${res ? `, ${placedN} blocks placed${res.layout.unplaced.length ? `, ${res.layout.unplaced.length} not placed` : ''}` : ''}`;

  return (
    <section className="site" aria-labelledby="site-h">
      <div className="site-head">
        <h2 id="site-h">Site layout</h2>
        {option ? <label className="small site-pick">Option shown{' '}
          {/* Every screened option, in rank order (none hidden). Names run to 180 characters, so the closed control
              is width-bound with an ellipsis (review O3); the open list and the title show the full name. */}
          <select value={option.id} onChange={(e) => setOptionId(e.target.value)} title={`#${option.rank} ${option.name} · ${f ? f.status : ''}`}>
            {optionList}
          </select>
        </label> : null}
        {f ? <FitBadge s={f.status} /> : null}
      </div>
      <ViewNav view={view} setView={setView} />
      {fitBox}
      {!run ? <p className="note" id="site-noplant">{computing ? 'The run is in progress: the plant layout appears in Results when it finishes.' : 'The plant layout appears after the run. Press "Run simulation" to lay out the power plant and see the site fit.'}</p> : null}
      {stale ? <p className="site-stale" role="status">The site inputs changed. The plan shows the new site; layouts and site-fit statuses update {computing ? 'when the run finishes (running now)' : 'after the next run: press Run simulation'}.</p> : null}
      {notice ? <p className="small" role="status">{notice}</p> : null}

      <div className="site-columns">
        <div className="site-plan-wrap">
          <fieldset className="sp-layers">
            <legend className="sr-only">Plan layers</legend>
            {LAYERS.map(([k, l]) => (
              <label key={k}><input type="checkbox" checked={!!layers[k]} onChange={(e) => setLayers({ ...layers, [k]: e.target.checked })} /> {l}</label>
            ))}
          </fieldset>
          <SitePicturePanel inputs={inputs} site={editSite} update={update} startEdit={startEdit} editing={edit} idPrefix="pic-campus" />
          {banner}
          <div ref={planRef}>
            <SitePlan site={site} res={res} layers={layers} mode={planMode} draft={draft} picture={picPlan} extent={picPlan ? widenExtent(planExtent(site, draft), picPlan.corners) : null}
              onAddPoint={onAddPoint} onFinish={onFinish} onCancel={() => endEdit('Drawing cancelled.')} onUndo={() => setDraft((d) => d.slice(0, -1))}
              svgId="site-plan" label={planLabel} describeId="site-plan-desc" onActiveChange={setActive} />
          </div>
          <p id="site-plan-desc" className="note">
            {edit ? 'Drawing mode.' : run ? 'Arrow keys move between blocks in placement order (Home, End, Escape); the focused or hovered block shows its dimensions and details.' : ''}{' '}
            {run ? <><a href="#site-table-h">The plan as a table</a> lists the same blocks. </> : null}Plain plan, no map tiles; flat ground.
          </p>
          <Legend res={res} />
          <SiteCloseUp inputs={inputs} site={editSite} />
          <SiteEditor inputs={inputs} site={editSite} update={update} startEdit={startEdit} editing={edit} />
        </div>
        <div className="site-side">
          {res ? <SiteFitPanel res={res} option={option} inputs={nRun} /> : <p className="small">{run ? "Site fit appears when the run for the current site finishes." : "Site fit and the table of blocks appear after the run."}</p>}
        </div>
      </div>

      {run && !stale ? <SmallMultiples run={run} site={runSite} items={multiples} selectedId={option.id} onSelect={setOptionId} /> : null}
      {option ? <BlocksTable site={site} res={res} option={option} activeIndex={active} /> : null}
    </section>
  );
}
