// The "Advanced site planning" page: the Site tab's "Site in 3D" on its own, for the opening study and its leader.
// Built by build.mjs from the tool's own code, so a change to the tool changes this page. See README.md.
import React, { useState } from 'react'; import { createRoot } from 'react-dom/client';
import { launchStudy, normalizeInputs, buildSiteModel } from 'APP/engine/index.js';
import { designerModel, siteDesignOf } from 'APP/components/site/designerModel.js';
import { siteScene } from 'APP/components/site/siteScene.js';
import Site3D, { Site3DNotes } from 'APP/components/site/Site3D.jsx';
import 'APP/styles.css';
import './page.css';
import option from './option.json';
const inputs = launchStudy({ today: new Date('2026-12-15') }), n = normalizeInputs(inputs), site = buildSiteModel(n), model = designerModel(n, siteDesignOf(inputs), site.areas.grossM2 / 1e4);
const scenes = {}, sceneOf = (engines) => scenes[engines] || (scenes[engines] = siteScene({ site, model, option, nInputs: n, engines }));
const first = { date: n.load.phases[0].date, month: option.sizing.energise.planned[0] };
const z = option.sizing, facts = [
  [`${model.campus.buildings} × 125 MW`, 'data centre buildings'], ['750 MW', 'grid connection'], [`${z.prime.units} × ${z.prime.unitMW} MW`, 'gas engines'],
  [`${z.backup.units} × ${z.backup.unitMW} MW`, 'standby sets on HVO'], [`${z.bridge.units} × ${z.bridge.unitMW} MW`, 'rented engines, months 34 to 36'], ['170 ha', 'site, UK'],
];
function Page() {
  const [engines, setEngines] = useState('halls'), scene = sceneOf(engines);
  return (
  <main className="own">
    <h1>Advanced site planning</h1>
    <p className="own-lead">A data centre campus in 3D: the study the energy strategy tool opens with, and the plant of its best-ranked option. Every building has two data halls side by side, with the coolers it needs on the roof. The gas engines stand beside the halls they serve, two or three centred on each. Everything fits on the land.</p>
    <dl className="own-facts">{facts.map(([a, b]) => <div key={b}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    <p className="own-pick"><label>Gas engines <select value={engines} onChange={(e) => setEngines(e.target.value)}><option value="halls">Beside the halls they serve</option><option value="yards">Together in yards</option></select></label></p>
    <Site3D scene={scene} first={first} height="clamp(380px, 68vh, 780px)" />
    <h2>What to know about it</h2>
    <Site3DNotes scene={scene} />
    <p className="small">Concept stage: run of {option.runDate}. Default values marked indicative in the tool have not been checked.</p>
  </main>);
}
createRoot(document.getElementById('root')).render(<Page />);
