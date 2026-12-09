// Equipment suggestions in the option detail (work package 36; owner 2026-11-13, OPEN-QUESTIONS 261, 262, 269): the
// named models that fit each plant of the option best, and for rented plant the rental providers. Advice only: worked
// out from the option's own record; no figure of the option changes and nothing re-runs.
import React, { useMemo } from 'react';
import { equipmentSuggestions, deliveryText } from '../engine/equipment.js';
import { CATALOGUE_SOURCE } from '../data/equipment-catalogue.js';

const ROLE = { bridging: 'Bridging plant', prime: 'Firm plant', standby: 'Standby gensets', battery: 'Battery', rented: 'Rented plant' };
const sig = (x, n = 3) => (x == null ? '–' : Number(Number(x).toPrecision(n)).toLocaleString('en-GB'));
const pctE = (x) => (x == null ? 'not published' : `${(x * 100).toFixed(1)} %`);
const noxT = (m) => (m.noxMg == null ? 'not published' : `${sig(m.noxMg)} mg/Nm³`);

export function SuggestionTables({ sg, headingLevel = 5 }) {
  const H = `h${headingLevel}`;
  if (!sg) return null;
  return (
    <>
      {sg.plants.map((p) => (
        <div key={`${p.role}-${p.tech}`} className="eq-sugg">
          <H className="eq-sugg-h">{ROLE[p.role] || p.role}: {p.name}</H>
          <p className="small">{p.role === 'battery' ? `${sig(p.needMW)} MW / ${sig(p.needMWh)} MWh needed` : `${sig(p.needMW)} MW needed${p.hours ? `; runs up to ${Math.round(p.hours).toLocaleString('en-GB')} h a year` : ''}`}. Class delivery time: {deliveryText(p.delivery)}.</p>
          {p.picks.length ? (
            <table className="mini eq-sugg-table">
              <caption className="sr-only">{ROLE[p.role] || p.role}: the three best-fit models</caption>
              <thead><tr><th scope="col">#</th><th scope="col">Model</th><th scope="col">Units</th><th scope="col">{p.role === 'battery' ? 'MW / MWh installed' : 'MW installed'}</th><th scope="col">{p.role === 'battery' ? 'Round trip' : 'Efficiency'}</th><th scope="col">Start</th>{p.role === 'battery' ? null : <th scope="col">NOx (15 % O₂)</th>}<th scope="col">Why</th></tr></thead>
              <tbody>
                {p.picks.map((c) => (
                  <tr key={c.model.id}>
                    <td className="num">{c.rank}</td>
                    <th scope="row">{c.model.maker} {c.model.model}{c.model.hz50 == null ? <span className="small"> (50 Hz not stated)</span> : null}</th>
                    <td className="num">{c.units}</td>
                    <td className="num">{p.role === 'battery' ? `${sig(c.installedMW)} / ${sig(c.installedMWh)}` : sig(c.installedMW)}</td>
                    <td>{p.role === 'battery' ? pctE(c.model.rte) : c.model.effText || pctE(c.model.eff)}</td>
                    <td className="small">{c.model.startText}</td>
                    {p.role === 'battery' ? null : <td className="small">{noxT(c.model)}</td>}
                    <td className="small">{c.why}{c.model.note ? ` ${c.model.note}` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="small">No model in the catalogue fits this plant.</p>}
          {p.ruledOut.length ? <p className="small">Ruled out: {p.ruledOut.map((x) => `${x.model.maker} ${x.model.model} (${x.why})`).join('; ')}.</p> : null}
        </div>
      ))}
      {sg.rental ? (
        <div className="eq-sugg">
          <H className="eq-sugg-h">{ROLE.rented}: {sg.rental.name}</H>
          <p className="small">{sig(sg.rental.needMW)} MW needed. Rental providers {sg.rental.asOf}; no prices are published.</p>
          <table className="mini eq-sugg-table">
            <caption className="sr-only">Rented plant: the three best-fit rental providers</caption>
            <thead><tr><th scope="col">#</th><th scope="col">Provider</th><th scope="col">Where</th><th scope="col">Units ({sg.rental.fuel === 'hvo' ? 'HVO' : 'gas'})</th><th scope="col">European data centre reference</th><th scope="col">Delivery claim</th></tr></thead>
            <tbody>
              {sg.rental.picks.map((x) => (
                <tr key={x.provider.id}>
                  <td className="num">{x.rank}</td>
                  <th scope="row">{x.provider.name}</th>
                  <td className="small">{x.inCountry ? '' : 'Not listed in this country: '}{x.provider.footprint}</td>
                  <td className="small">{x.provider.unitText[x.fuel]}{x.units ? `; about ${x.units} units with one spare` : ''}</td>
                  <td className="small">{x.provider.reference || 'none found'}</td>
                  <td className="small">{x.provider.delivery}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}

export default function EquipmentSuggestions({ o, run }) {
  const country = run ? run.country || (run.meta && run.meta.country) || null : null;
  // The run's own equipment figures (the class delivery times shown) are put back first: this page may have run others.
  const sg = useMemo(() => equipmentSuggestions(o, country, run ? run.inputs : null), [o, country, run]);
  if (!sg || (!sg.plants.length && !sg.rental)) return <p className="small">This option has no on-site plant to suggest equipment for.</p>;
  return (
    <div className="eq-suggestions">
      <p className="small">Named models from the bundled catalogue ({sg.asOf}) that fit this option's plant best: ruled out without a 50 Hz rating, standby sets that cannot start in 10 s or take the full load in one step, and running plant with a standby rating only; then ranked on the fewest spare MW, efficiency for plant that runs most of the year, start time for standby and bridging plant, and NOx without SCR (OPEN-QUESTIONS 262). <strong>Advice only:</strong> no figure of this option changes and nothing re-runs. No prices: the makers publish none per model. Source: {CATALOGUE_SOURCE}.</p>
      <SuggestionTables sg={sg} />
    </div>
  );
}
