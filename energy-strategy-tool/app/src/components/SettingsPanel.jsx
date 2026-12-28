import React from 'react';
import DetailPanel from './DetailPanel.jsx';
import { UnverifiedTag } from './Field.jsx';
import { COUNTRIES, FX, countryFromPin, isAtDefault } from '../engine/index.js';
import { INSTANT_KINDS } from '../engine/defaults.js';
import { viewSetting, tablePageSize } from '../engine/view.js';

// Visual rework, work package 40 (item 13, accepted point 6; docs/visual-rework/shots/09-general-settings.png): one side
// panel for every setting that is not an input of the study. It gathers the settings that lived in four places: the
// Site tab (Beta) switch (the old general settings), the currency shown and "Sample above cap" (the inputs column), the
// Compact / Full choice of the options table (its tool row, where it also stays) and the rows per page (a note under each
// table); "Load T1 example" and "Reset to defaults" move here from the "More actions" menu. The panel holds the
// keyboard focus while it is open and gives it back to the Settings button when it closes (DetailPanel). There is no
// colour theme switch: the app follows the computer's light or dark setting (checked on 2026-11-13; none is added).
export default function SettingsPanel({ inputs, update, siteBeta, setSiteBeta, tableMode, setTableMode, onLoadT1, onReset, onClose }) {
  const countryNow = inputs.project.country && COUNTRIES[inputs.project.country] ? inputs.project.country : countryFromPin(inputs.project.lat, inputs.project.lon);
  const code = !inputs.project.currency || inputs.project.currency === 'by country' ? COUNTRIES[countryNow].currency : inputs.project.currency;
  const curAtDefault = isAtDefault(inputs, 'project.currency');
  const sampAtDefault = isAtDefault(inputs, 'settings.sampleAboveCap');
  const pageSize = tablePageSize();
  return (
    <DetailPanel label="Settings" onClose={onClose} side="right">
      <section id="general-settings" className="sp" aria-labelledby="gs-title">
        <div className="sp-head">
          <h2 id="gs-title" tabIndex={-1} data-autofocus>Settings</h2>
          <button type="button" className="chip-btn" onClick={onClose}><span aria-hidden="true">✕ </span>Close settings</button>
        </div>
        <p className="sp-note">Settings change what is shown and how a run samples; they change no input of the study, except where a line says it is kept with the study.</p>

        <h3 className="sp-group">Display</h3>
        <div className="sp-card">
          <div className="sp-row">
            <label htmlFor="gs-currency" className="sp-k">Currency shown {curAtDefault ? <UnverifiedTag path="project.currency" compact ring descId="gs-currency-basis" /> : null}</label>
            <select id="gs-currency" value={inputs.project.currency || 'by country'} onChange={(e) => update('project.currency', e.target.value)} aria-describedby={`gs-currency-desc${curAtDefault ? ' gs-currency-basis' : ''}`}>
              {[['by country', `By country (${COUNTRIES[countryNow].currency})`], ['EUR', 'Euro (€)'], ...Object.keys(FX).filter((c) => c !== 'EUR').map((c) => [c, c])].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <p id="gs-currency-desc" className="sp-hint">Results and the PDF in this currency, at the fixed ECB reference rate of the release (1 € = {FX[code] ?? 1} {code}). Inputs stay in euro. Kept with the study.</p>
          </div>
          <div className="sp-row">
            <span className="sp-k" id="gs-table-k">Options table</span>
            <div className="seg" role="group" aria-labelledby="gs-table-k">
              <button type="button" aria-pressed={tableMode === 'compact'} onClick={() => setTableMode('compact')}>Compact</button>
              <button type="button" aria-pressed={tableMode === 'full'} onClick={() => setTableMode('full')}>Full</button>
            </div>
            <p className="sp-hint">Compact: one short row for each option, its marks with their words on hover. Full: every column, and every badge in words. The same switch is in the table's tool row.</p>
          </div>
        </div>

        <h3 className="sp-group">Run</h3>
        <div className="sp-card">
          <div className="sp-row sp-row-inline">
            <input id="gs-sample" type="checkbox" checked={!!inputs.settings.sampleAboveCap} onChange={(e) => update('settings.sampleAboveCap', e.target.checked)} aria-describedby={`gs-sample-desc${sampAtDefault ? ' gs-sample-basis' : ''}`} />
            <label htmlFor="gs-sample" className="sp-k">Sample above cap {sampAtDefault ? <UnverifiedTag path="settings.sampleAboveCap" compact ring descId="gs-sample-basis" /> : null}</label>
            <p id="gs-sample-desc" className="sp-hint">Above the generation cap ({Number(inputs.settings.generationCap).toLocaleString('en-GB')} options) and above "Screen every combination below", the run samples; off screens every combination (slow above the cap). Kept with the study. The cap and the other run settings are in "Run and dispatch settings" at the end of the inputs.</p>
          </div>
          <div className="sp-row">
            <span className="sp-k">Rows per page <UnverifiedTag path="view.table.pageSize" compact ring /></span>
            <p className="sp-hint">{pageSize} rows per page in the options table and in the trade-off table. Set in the program, not from the screen; its source shows on the ring.</p>
          </div>
        </div>

        <InstantEquipment inputs={inputs} update={update} />

        <h3 className="sp-group">Features</h3>
        <div className="sp-card">
          <div className="sp-row sp-row-inline">
            <input id="gs-site-beta" type="checkbox" checked={siteBeta} onChange={(e) => setSiteBeta(e.target.checked)} aria-describedby="gs-site-beta-desc" />
            <label htmlFor="gs-site-beta" className="sp-k">Site tab (building design, site layout and site fit; changes no score or rank) {siteBeta === (viewSetting('siteTabBeta') === true) ? <UnverifiedTag path="view.siteTabBeta" compact ring /> : null}</label>
            <p id="gs-site-beta-desc" className="sp-hint">Site layout, boundary drawing, GeoJSON/KML import and site fit. Shown by default. It never affects the ranking or the PDF export.</p>
          </div>
        </div>

        <h3 className="sp-group">Study</h3>
        <div className="sp-card">
          <div className="sp-row sp-row-action">
            <div><span className="sp-k">Load T1 example</span><p className="sp-hint">Replaces the inputs with the reference example. The earlier results are cleared; press Run simulation to run it.</p></div>
            <button type="button" className="chip-btn" onClick={onLoadT1}>Load T1 example</button>
          </div>
          <div className="sp-row sp-row-action">
            <div><span className="sp-k">Reset to defaults</span><p className="sp-hint">Replaces the inputs with the defaults. The earlier results are cleared; press Run simulation to run them.</p></div>
            <button type="button" className="chip-btn" onClick={onReset}>Reset to defaults</button>
          </div>
        </div>
      </section>
    </DetailPanel>
  );
}

// "Equipment available at once" (owner, 2026-12-28; OPEN-QUESTIONS 411): one tick for each kind, and one for all.
export function InstantEquipment({ inputs, update }) {
  const on = Array.isArray(inputs.settings.instantEquipment) ? inputs.settings.instantEquipment : [];
  const ids = INSTANT_KINDS.map((x) => x[0]), all = ids.every((id) => on.includes(id));
  const put = (next) => update('settings.instantEquipment', ids.filter((id) => next.includes(id)));
  return (
    <>
      <h3 className="sp-group">What if equipment were available at once?</h3>
      <div className="sp-card" id="gs-instant" role="group" aria-label="Equipment available at once" aria-describedby="gs-instant-desc">
        <div className="sp-row"><p id="gs-instant-desc" className="sp-hint">Ticked: no delivery time, whatever the size of the order. Building time and consents still count. It shows the best option for the size without supply chain limits; for a fair comparison, tick all. The next run uses it, and the results say so. Kept with the study.</p></div>
        <div className="sp-row sp-row-inline">
          <input id="gs-instant-all" type="checkbox" checked={all} onChange={(e) => put(e.target.checked ? ids : [])} />
          <label htmlFor="gs-instant-all" className="sp-k">All equipment</label>
        </div>
        {INSTANT_KINDS.map(([id, name]) => (
          <div className="sp-row sp-row-inline" key={id}>
            <input id={`gs-instant-${id}`} type="checkbox" checked={on.includes(id)} onChange={(e) => put(e.target.checked ? [...on, id] : on.filter((x) => x !== id))} />
            <label htmlFor={`gs-instant-${id}`}>{name}</label>
          </div>
        ))}
      </div>
    </>
  );
}
