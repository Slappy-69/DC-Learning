// The "Advanced site planning" page: the Site tab's "Site in 3D" on its own, for the opening study and its leader.
// Built by build.mjs from the tool's own code, so a change to the tool changes this page. See README.md.
//
// Draw a site (owner, 2026-12-16: "a feature where an irregular area is drawn and the artifact automatically repositions
// the buildings in the campus to fit"; OPEN-QUESTIONS 325): the outline drawn on the plan becomes the site boundary, and
// each building is placed on its own inside it (campusOnSite.js, placeEachOnSite). The power plant stays the opening
// study's best option: the run is not repeated for the new site. Space planning only.
import React, { useMemo, useState } from 'react'; import { createRoot } from 'react-dom/client';
import { launchStudy, normalizeInputs, buildSiteModel } from 'APP/engine/index.js';
import { designerModel, siteDesignOf } from 'APP/components/site/designerModel.js';
import { siteScene, campusForSite } from 'APP/components/site/siteScene.js';
import { withRoads } from 'APP/components/site/leaderSite.js';
import Site3D, { Site3DNotes } from 'APP/components/site/Site3D.jsx';
import CampusPlan, { ITLimit } from 'APP/components/site/CampusPlan.jsx';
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

function Page() {
  const [engines, setEngines] = useState('halls'), [layout, setLayout] = useState('each');
  const [outline, setOutline] = useState(null), [drawing, setDrawing] = useState(null), [problem, setProblem] = useState(null);
  const S = useMemo(() => siteFrom(outline), [outline]);
  const model = useMemo(() => designerModel(S.n, siteDesignOf(S.inputs), S.site.areas.grossM2 / 1e4), [S]);
  // Each building on its own: the largest campus with everything it needs on the site, and its MW IT limit (OPEN-QUESTIONS 326).
  const scene = useMemo(() => (!model.ok ? null : withRoads(layout === 'each' ? campusForSite({ site: S.site, model, option, nInputs: n0, engines }) : siteScene({ site: S.site, model, option, nInputs: n0, engines, layout }), S.site)), [S, model, engines, layout]);
  const L = scene && scene.ok ? scene.limit : null, z = (L ? L.option : option).sizing, mwEach = model.campus.mwEach;
  const use = (ring) => {
    const test = siteFrom(ring);
    if (test.site.boundary.fromArea) {
      setProblem(`That outline cannot be used${test.site.boundary.errors && test.site.boundary.errors.length ? ` (${test.site.boundary.errors.join('; ')})` : ''}. Draw it again without crossing lines.`);
      return false;
    }
    setOutline(ring); setProblem(null); return true;
  };
  const finish = () => { if (drawing && drawing.length >= 3 && use(drawing)) setDrawing(null); };
  const facts = [
    [`${L ? L.buildings : model.campus.buildings} × ${f0(mwEach)} MW`, 'data centre buildings'], ['750 MW', 'grid connection'], [`${z.prime.units} × ${z.prime.unitMW} MW`, 'gas engines'],
    [`${z.backup.units} × ${z.backup.unitMW} MW`, 'standby sets on HVO'], [`${z.bridge.units} × ${z.bridge.unitMW} MW`, 'rented engines, months 34 to 36'], [`${f0(S.site.areas.grossM2 / 1e4)} ha`, outline ? 'site as drawn, UK' : 'site, UK'],
  ];
  const planLabel = scene && scene.ok ? `Site plan: ${f0(S.site.areas.grossM2 / 1e4)} ha, ${scene.placedBuildings} buildings on the site${L ? `, ${f0(L.mwIT)} MW of IT` : ''}${drawing ? `; drawing a new outline, ${drawing.length} corners so far` : ''}` : 'Site plan';
  const status = !scene || !scene.ok ? '' : L
    ? (L.complete ? `All ${L.wanted} buildings fit, with all the infrastructure they need.` : L.buildings ? `${L.buildings} of the ${L.wanted} buildings fit with all the infrastructure they need. The other ${L.wanted - L.buildings} are drawn beside the site, in red.` : `No building fits with the infrastructure it needs. All ${L.wanted} are drawn beside the site, in red.`)
    : `${scene.placedBuildings} of ${scene.buildings.length} buildings on the site${scene.fits ? ', with all the plant' : '. What has no room is drawn beside it, in red'}.`;
  return (
  <main className="own">
    <h1>Advanced site planning</h1>
    <p className="own-lead">A data centre campus in 3D: the study the energy strategy tool opens with, and the plant of its best-ranked option. Every building has two data halls side by side, with the coolers it needs on the roof. The gas engines stand beside the halls they serve, two or three centred on each. Draw your own site outline on the plan and each building finds its own place inside it.</p>
    <h2>The site</h2>
    <ITLimit limit={L} mwEach={mwEach} />
    <dl className="own-facts">{facts.map(([a, b]) => <div key={b}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    <div className="own-draw">
      <CampusPlan scene={scene} drawing={drawing} onAdd={(q) => setDrawing((d) => [...(d || []), q])} label={planLabel}
        toXY={(q) => site0.toXY(S.site.toLatLon(S.site.toXYfromUV(q)))} boundary={S.site.boundary.xy.map((q) => site0.toXY(S.site.toLatLon(q)))}
        poc={S.site.points.poc ? site0.toXY(S.site.points.poc.ll) : null} base={{ x0: -HALF, x1: HALF, y0: -HALF, y1: HALF }} />
      <div className="own-draw-side">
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
            <p className="small" role="status">{outline ? 'Your outline.' : 'The opening study’s site: a rectangle of 170 ha.'} {status}</p>
            <p className="site-btns">
              <button type="button" className="chip-btn primary" onClick={() => { setDrawing([]); setProblem(null); }}>Draw a site outline</button>
              <button type="button" className="chip-btn" onClick={() => use(EXAMPLE)}>Try an odd-shaped example</button>
              {outline ? <button type="button" className="chip-btn" onClick={() => { setOutline(null); setProblem(null); }}>Back to the opening site</button> : null}
            </p>
          </>
        )}
        {problem ? <p className="site-problem" role="alert">{problem}</p> : null}
        <p className="own-pick"><label>Buildings <select value={layout} onChange={(e) => setLayout(e.target.value)}><option value="each">Each placed on its own</option><option value="campus">As one campus block</option></select></label></p>
        <p className="own-pick"><label>Gas engines <select value={engines} onChange={(e) => setEngines(e.target.value)}><option value="halls">Beside the halls they serve</option><option value="yards">Together in yards</option></select></label></p>
        <p className="small">The site’s setback (10 m) is kept clear. Each building’s plot keeps 15 m from the next and from the campus substation, which goes nearest the grid connection. A building counts only when its standby yard, road, engines, its share of the campus plant and of the drainage ponds all find room on the site. The plant is the opening study’s best option, scaled to the buildings that fit; it is not worked out again for a new outline.</p>
      </div>
    </div>
    <h2>In 3D</h2>
    {scene && scene.ok ? <Site3D key={JSON.stringify(outline)} scene={scene} first={first} height="clamp(380px, 68vh, 780px)" /> : <p className="site-problem">The site has no room to draw.</p>}
    <h2>What to know about it</h2>
    {scene && scene.ok ? <Site3DNotes scene={scene} /> : null}
    <p className="small">Concept stage: run of {option.runDate}. Default values marked indicative in the tool have not been checked.</p>
  </main>);
}
createRoot(document.getElementById('root')).render(<Page />);
