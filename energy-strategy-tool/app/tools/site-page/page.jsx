// The "Advanced site planning" page: the Site tab's "Site in 3D" on its own, for the opening study and its leader.
// Built by build.mjs from the tool's own code, so a change to the tool changes this page. See README.md.
//
// Draw a site (owner, 2026-12-16: "a feature where an irregular area is drawn and the artifact automatically repositions
// the buildings in the campus to fit"; OPEN-QUESTIONS 325): the outline drawn on the plan becomes the site boundary, and
// each building is placed on its own inside it (campusOnSite.js, placeEachOnSite). The power plant stays the opening
// study's best option: the run is not repeated for the new site. Space planning only.
import React, { useMemo, useRef, useState } from 'react'; import { createRoot } from 'react-dom/client';
import { launchStudy, normalizeInputs, buildSiteModel } from 'APP/engine/index.js';
import { designerModel, siteDesignOf } from 'APP/components/site/designerModel.js';
import { siteScene, campusForSite } from 'APP/components/site/siteScene.js';
import Site3D, { Site3DNotes } from 'APP/components/site/Site3D.jsx';
import 'APP/styles.css';
import './page.css';
import option from './option.json';
const inputs = launchStudy({ today: new Date('2026-12-15') }), n0 = normalizeInputs(inputs), site0 = buildSiteModel(n0);
const first = { date: n0.load.phases[0].date, month: option.sizing.energise.planned[0] };
// An odd-shaped site of about 175 ha, for trying the placement without drawing (metres east and north of the opening site's centre).
const EXAMPLE = [[-900, -500], [700, -650], [950, 100], [300, 650], [-100, 200], [-650, 600], [-1000, 50]];
const HALF = 1500; // the plan shows 3 × 3 km round the opening site's centre

// The study with the outline as its site boundary (points in the opening site's frame: metres east, north).
function siteFrom(outline) {
  if (!outline) return { inputs, n: n0, site: site0 };
  const inp = structuredClone(inputs);
  inp.site.boundary = { points: outline.map((q) => site0.toLatLon(q)), source: 'drawn' };
  const n = normalizeInputs(inp);
  return { inputs: inp, n, site: buildSiteModel(n) };
}
const ringArea = (r) => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const f0 = (x) => Math.round(x).toLocaleString('en-GB');

function Plan({ S, scene, drawing, onAdd }) {
  const svg = useRef(null);
  // Layout frame (u, v) of the site shown, to the opening site's frame (x east, y north); SVG y runs down.
  const toXY = (q) => site0.toXY(S.site.toLatLon(S.site.toXYfromUV(q)));
  const pts = (ring) => ring.map(([x, y]) => `${x.toFixed(1)},${(-y).toFixed(1)}`).join(' ');
  const rect = (r) => pts([[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map(toXY));
  const mid = (r) => toXY([(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]);
  const click = (e) => {
    if (!drawing) return;
    const s = svg.current, p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(s.getScreenCTM().inverse());
    onAdd([Math.round(q.x), Math.round(-q.y)]);
  };
  const boundary = S.site.boundary.xy.map((q) => site0.toXY(S.site.toLatLon(q)));
  // The plan shows 3 × 3 km round the opening site's centre, widened to take in whatever is drawn beside the site.
  const away = scene && scene.ok ? [...(scene.outside || []), ...scene.compounds.filter((c) => c.off).map((c) => c.rect)] : [];
  const box = away.flatMap((r) => [[r.x0, r.y0], [r.x1, r.y1]]).map(toXY).reduce((m, [x, y]) => ({ x0: Math.min(m.x0, x - 80), x1: Math.max(m.x1, x + 80), y0: Math.min(m.y0, y - 80), y1: Math.max(m.y1, y + 80) }), { x0: -HALF, x1: HALF, y0: -HALF, y1: HALF });
  const side = Math.max(box.x1 - box.x0, box.y1 - box.y0), vx = (box.x0 + box.x1) / 2 - side / 2, vy = -((box.y0 + box.y1) / 2) - side / 2;
  const lines = [];
  for (let v = -HALF; v <= HALF; v += 100) lines.push(<line key={`x${v}`} x1={v} y1={-HALF} x2={v} y2={HALF} className={v % 500 ? 'pl-grid' : 'pl-grid pl-grid5'} />, <line key={`y${v}`} x1={-HALF} y1={v} x2={HALF} y2={v} className={v % 500 ? 'pl-grid' : 'pl-grid pl-grid5'} />);
  const placed = scene && scene.ok ? scene.compounds.filter((c) => !c.beside && c.rect) : [];
  const beside = scene && scene.ok ? scene.compounds.filter((c) => c.beside && c.rect) : [];
  const poc = S.site.points.poc ? site0.toXY(S.site.points.poc.ll) : null;
  const label = scene && scene.ok ? `Site plan: ${f0(S.site.areas.grossM2 / 1e4)} ha, ${scene.placedBuildings} buildings on the site${scene.limit ? `, ${f0(scene.limit.mwIT)} MW of IT` : ''}${drawing ? `; drawing a new outline, ${drawing.length} points so far` : ''}` : 'Site plan';
  return (
    <svg ref={svg} className={`pl-svg${drawing ? ' pl-drawing' : ''}`} viewBox={`${vx} ${vy} ${side} ${side}`} role="img" aria-label={label} onClick={click} data-testid="site-plan">
      <rect x={vx} y={vy} width={side} height={side} className="pl-bg" />
      {lines}
      <polygon points={pts(boundary)} className={drawing ? 'pl-site pl-old' : 'pl-site'} />
      {!drawing && scene && scene.ok ? (
        <g>
          {(scene.plots || []).map((p) => <polygon key={`p${p.building}`} points={rect(p.rect)} className={p.placed ? 'pl-plot' : 'pl-plot pl-off'} />)}
          {scene.campusSub ? <polygon points={rect(scene.campusSub)} className="pl-sub" /> : null}
          {(scene.ponds || []).map((r, i) => <polygon key={`w${i}`} points={rect({ x0: r.x0 + 6, y0: r.y0 + 6, x1: r.x1 - 6, y1: r.y1 - 6 })} className="pl-pond" />)}
          {beside.map((c, i) => <polygon key={`e${i}`} points={rect(c.rect)} className="pl-plant" />)}
          {placed.map((c, i) => <polygon key={`c${i}`} points={rect(c.rect)} className={c.off ? 'pl-plant pl-off' : 'pl-plant'} />)}
          {(scene.beyond || []).map((b) => <polygon key={`x${b.building}`} points={rect(b.rect)} className="pl-plot pl-off" />)}
          {(scene.beyond || []).map((b) => { const c = mid(b.rect); return <text key={`xt${b.building}`} x={c[0]} y={-c[1]} className="pl-label pl-label-off">B{b.building}</text>; })}
          {scene.buildings.map((b) => <polygon key={`b${b.building}`} points={rect(b)} className="pl-bldg" />)}
          {scene.buildings.map((b) => { const c = mid(b); return <text key={`t${b.building}`} x={c[0]} y={-c[1]} className="pl-label">B{b.building}</text>; })}
          {poc ? <g><circle cx={poc[0]} cy={-poc[1]} r={18} className="pl-poc" /><text x={poc[0] + 26} y={-poc[1] + 12} className="pl-small">Grid</text></g> : null}
        </g>
      ) : null}
      {drawing && drawing.length ? (
        <g>
          <polyline points={pts(drawing)} className="pl-line" />
          {drawing.map(([x, y], i) => <circle key={i} cx={x} cy={-y} r={i ? 12 : 18} className="pl-pt" />)}
        </g>
      ) : null}
      <g transform={`translate(${-HALF + 60} ${HALF - 70})`}><rect x={0} y={0} width={500} height={14} className="pl-scale" /><text x={0} y={-12} className="pl-small">0</text><text x={500} y={-12} className="pl-small" textAnchor="end">500 m</text></g>
      <g transform={`translate(${HALF - 90} ${-HALF + 110})`}><path d="M0 -70 L28 20 L0 4 L-28 20 Z" className="pl-north" /><text x={0} y={60} className="pl-small" textAnchor="middle">N</text></g>
    </svg>
  );
}

function Page() {
  const [engines, setEngines] = useState('halls'), [layout, setLayout] = useState('each');
  const [outline, setOutline] = useState(null), [drawing, setDrawing] = useState(null), [problem, setProblem] = useState(null);
  const S = useMemo(() => siteFrom(outline), [outline]);
  const model = useMemo(() => designerModel(S.n, siteDesignOf(S.inputs), S.site.areas.grossM2 / 1e4), [S]);
  // Each building on its own: the largest campus with everything it needs on the site, and its MW IT limit (OPEN-QUESTIONS 326).
  const scene = useMemo(() => (!model.ok ? null : layout === 'each' ? campusForSite({ site: S.site, model, option, nInputs: n0, engines }) : siteScene({ site: S.site, model, option, nInputs: n0, engines, layout })), [S, model, engines, layout]);
  const L = scene && scene.ok ? scene.limit : null, z = (L ? L.option : option).sizing, mwEach = model.campus.mwEach;
  const use = (ring) => {
    const test = siteFrom(ring);
    if (test.site.boundary.fromArea) { setProblem(`That outline cannot be used${test.site.boundary.errors && test.site.boundary.errors.length ? ` (${test.site.boundary.errors.join('; ')})` : ''}. Draw it again without crossing lines.`); return false; }
    setOutline(ring); setProblem(null); return true;
  };
  const finish = () => { if (drawing && drawing.length >= 3 && use(drawing)) setDrawing(null); };
  const facts = [
    [`${L ? L.buildings : model.campus.buildings} × ${f0(mwEach)} MW`, 'data centre buildings'], ['750 MW', 'grid connection'], [`${z.prime.units} × ${z.prime.unitMW} MW`, 'gas engines'],
    [`${z.backup.units} × ${z.backup.unitMW} MW`, 'standby sets on HVO'], [`${z.bridge.units} × ${z.bridge.unitMW} MW`, 'rented engines, months 34 to 36'], [`${f0(S.site.areas.grossM2 / 1e4)} ha`, outline ? 'site as drawn, UK' : 'site, UK'],
  ];
  const status = !scene || !scene.ok ? '' : L
    ? (L.complete ? `All ${L.wanted} buildings fit, with all the infrastructure they need.` : L.buildings ? `${L.buildings} of the ${L.wanted} buildings fit with all the infrastructure they need. The other ${L.wanted - L.buildings} are drawn beside the site, in red.` : `No building fits with the infrastructure it needs. All ${L.wanted} are drawn beside the site, in red.`)
    : `${scene.placedBuildings} of ${scene.buildings.length} buildings on the site${scene.fits ? ', with all the plant' : '. What has no room is drawn beside it, in red'}.`;
  return (
  <main className="own">
    <h1>Advanced site planning</h1>
    <p className="own-lead">A data centre campus in 3D: the study the energy strategy tool opens with, and the plant of its best-ranked option. Every building has two data halls side by side, with the coolers it needs on the roof. The gas engines stand beside the halls they serve, two or three centred on each. Draw your own site outline on the plan and each building finds its own place inside it.</p>
    <h2>The site</h2>
    {L ? (
      <div className={`own-limit${L.complete ? '' : ' own-limit-short'}`} role="status" data-testid="it-limit">
        <span className="own-limit-n">{L.atLeast ? 'At least ' : ''}{f0(L.mwIT)} MW IT</span>
        <span>{L.complete
          ? `The most this site holds with all the infrastructure it needs (plant and drainage ponds): ${L.atLeast ? 'at least ' : ''}${L.most} buildings of ${f0(mwEach)} MW. The study's ${L.wanted} (${f0(L.wantedMW)} MW) fit and are drawn here.`
          : `The most this site holds with all the infrastructure it needs (plant and drainage ponds): ${L.buildings} of the study's ${L.wanted} buildings of ${f0(mwEach)} MW. The study asks for ${f0(L.wantedMW)} MW.`}</span>
      </div>
    ) : null}
    <dl className="own-facts">{facts.map(([a, b]) => <div key={b}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    <div className="own-draw">
      <Plan S={S} scene={scene} drawing={drawing} onAdd={(q) => setDrawing((d) => [...(d || []), q])} />
      <div className="own-draw-side">
        {drawing ? (
          <>
            <p className="small" role="status">Click on the plan to add the corners of the site, in order round it. {drawing.length >= 3 ? `${drawing.length} corners, about ${f0(ringArea(drawing) / 1e4)} ha.` : `${drawing.length} of at least 3 corners.`}</p>
            <p className="own-btns">
              <button type="button" className="chip-btn primary" onClick={finish} disabled={drawing.length < 3}>Finish the outline</button>
              <button type="button" className="chip-btn" onClick={() => setDrawing((d) => d.slice(0, -1))} disabled={!drawing.length}>Undo the last corner</button>
              <button type="button" className="chip-btn" onClick={() => { setDrawing(null); setProblem(null); }}>Cancel</button>
            </p>
          </>
        ) : (
          <>
            <p className="small" role="status">{outline ? 'Your outline.' : 'The opening study’s site: a rectangle of 170 ha.'} {status}</p>
            <p className="own-btns">
              <button type="button" className="chip-btn primary" onClick={() => { setDrawing([]); setProblem(null); }}>Draw a site outline</button>
              <button type="button" className="chip-btn" onClick={() => use(EXAMPLE)}>Try an odd-shaped example</button>
              {outline ? <button type="button" className="chip-btn" onClick={() => { setOutline(null); setProblem(null); }}>Back to the opening site</button> : null}
            </p>
          </>
        )}
        {problem ? <p className="own-problem" role="alert">{problem}</p> : null}
        <p className="own-pick"><label>Buildings <select value={layout} onChange={(e) => setLayout(e.target.value)}><option value="each">Each placed on its own</option><option value="campus">As one campus block</option></select></label></p>
        <p className="own-pick"><label>Gas engines <select value={engines} onChange={(e) => setEngines(e.target.value)}><option value="halls">Beside the halls they serve</option><option value="yards">Together in yards</option></select></label></p>
        <p className="small">The site’s setback (10 m) is kept clear. Each building’s plot keeps 15 m from the next and from the campus substation, which goes nearest the grid connection. A building counts only when its standby yard, road, engines, its share of the campus plant and of the drainage ponds all find room on the site. The plant is the opening study’s best option, scaled to the buildings that fit; it is not worked out again for a new outline.</p>
      </div>
    </div>
    <h2>In 3D</h2>
    {scene && scene.ok ? <Site3D key={JSON.stringify(outline)} scene={scene} first={first} height="clamp(380px, 68vh, 780px)" /> : <p className="own-problem">The site has no room to draw.</p>}
    <h2>What to know about it</h2>
    {scene && scene.ok ? <Site3DNotes scene={scene} /> : null}
    <p className="small">Concept stage: run of {option.runDate}. Default values marked indicative in the tool have not been checked.</p>
  </main>);
}
createRoot(document.getElementById('root')).render(<Page />);
