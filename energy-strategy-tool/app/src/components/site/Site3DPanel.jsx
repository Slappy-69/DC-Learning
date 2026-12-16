import React, { useMemo, useState } from 'react';
import { designerModel, siteDesignOf } from './designerModel.js';
import { siteScene } from './siteScene.js';
import Site3D, { Site3DNotes } from './Site3D.jsx';
import { BUILDING_INPUTS } from '../../engine/building.js';
import { rebuildOption } from '../../engine/detail.js';

// The Site tab's "Site in 3D" view (owner, 2026-12-15; OPEN-QUESTIONS 317): the designed campus and one option's power
// plant on the site. Space planning only (OPEN-QUESTIONS 296): it changes no cost, score, rank, site fit or PDF page.
// nCur: the inputs as they are now (site, buildings); nRun: the inputs of the run the option comes from.
export default function Site3DPanel({ inputs, nCur, nRun, run, site, option: picked, fit, optionList, setOptionId, stale, computing }) {
  // An option kept without its detail is rebuilt; one the run did not lay out takes the site fit of the Site tab's own layout.
  const option = useMemo(() => { const o = picked && picked.light ? rebuildOption(run, picked) : picked; return o && fit && o.siteFit !== fit ? { ...o, siteFit: fit } : o; }, [picked, run, fit]);
  const design = useMemo(() => siteDesignOf(inputs), [inputs]);
  const areaHa = site.areas && site.areas.grossM2 > 0 ? site.areas.grossM2 / 1e4 : null;
  const model = useMemo(() => designerModel(nCur, design, areaHa), [nCur, design, areaHa]);
  const [engines, setEngines] = useState('halls'); // beside the halls they serve, or together in yards (OPEN-QUESTIONS 324)
  const scene = useMemo(() => (model.ok ? siteScene({ site, model, option, nInputs: nRun, engines }) : null), [site, model, option, nRun, engines]);
  const planned = option && option.sizing && option.sizing.energise && option.sizing.energise.planned, phase = nRun.load && nRun.load.phases && nRun.load.phases[0];
  const first = planned && planned[0] != null && phase && phase.date ? { date: phase.date, month: planned[0] } : null;
  return (
    <div className="s3-panel">
      {option ? (
        <label className="small site-pick">Power plant of{' '}
          <select id="site3d-option" value={option.id} onChange={(e) => setOptionId(e.target.value)} title={`#${option.rank} ${option.name}`}>{optionList}</select>
        </label>
      ) : <p className="note">No option to show yet, so only the buildings are drawn. Run the simulation to add the power plant.</p>}
      {scene && scene.ok && scene.enginesChoice ? (
        <label className="small site-pick">Engines{' '}
          <select id="site3d-engines" value={engines} onChange={(e) => setEngines(e.target.value)}><option value="halls">Beside the halls they serve</option><option value="yards">Together in yards</option></select>
        </label>
      ) : null}
      {stale ? <p className="site-stale" role="status">The site inputs changed. The land and the buildings follow them now; the power plant is still the last run's and updates {computing ? 'when the run finishes (running now)' : 'after the next run: press Run simulation'}.</p> : null}
      {!model.ok ? (
        <div className="bd-errors" role="alert">
          <p>The building design needs a correction before the site can be drawn (the "Building" view has the inputs):</p>
          <ul>{Object.entries(model.errors).map(([k, m]) => <li key={k}>{(BUILDING_INPUTS.find((p) => p.key === k) || { label: k }).label}: {m}</li>)}</ul>
        </div>
      ) : !scene || !scene.ok ? <p className="empty">The site has no area to draw. Enter an area or draw a boundary.</p> : (
        <>
          <Site3D scene={scene} first={first} />
          <Site3DNotes scene={scene} />
        </>
      )}
    </div>
  );
}
