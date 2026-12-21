import React from 'react';

// The site itself as a table: areas, exclusions, height zones, connection points, route lengths (shown, not costed) and
// receptors. Kept from the "plan as a table" when the flat block plan was removed (OPEN-QUESTIONS 360).

const n0 = (x) => (Number.isFinite(x) ? Math.round(x).toLocaleString('en-GB') : '—');
const m1 = (x) => (Number.isFinite(x) ? Number(x.toFixed(1)).toLocaleString('en-GB') : '—');
const ll6 = (p) => `${p[0].toFixed(6)}, ${p[1].toFixed(6)}`;

export default function SiteFacts({ site }) {
  const pts = site.points;
  return (
    <table className="mini site-facts">
      <caption className="small">Site facts</caption>
      <tbody>
        <tr><th scope="row">Boundary</th><td>{site.boundary.fromArea ? 'Rectangle from area and aspect' : `${site.boundary.source} polygon`}, {site.edges.length} edges, gross {(site.areas.grossM2 / 10000).toFixed(2)} ha</td></tr>
        <tr><th scope="row">Buildable envelope</th><td>{(site.areas.envelopeM2 / 10000).toFixed(2)} ha (after setbacks {site.edges.some((e) => e.overridden) ? 'per edge' : `${site.uniformSetbackM} m`} and hard exclusions)</td></tr>
        <tr><th scope="row">Net developable</th><td>{(site.areas.netM2 / 10000).toFixed(2)} ha (roads, parking and landscaping {Math.round(site.areas.roadsFraction * 100)} % held back)</td></tr>
        {site.exclusions.map((x) => <tr key={x.id}><th scope="row">{x.name}</th><td>{x.typeLabel}, {x.hard ? 'hard' : 'soft'}, {(x.areaM2 / 10000).toFixed(2)} ha</td></tr>)}
        {site.heightZones.map((z) => <tr key={z.id}><th scope="row">{z.name}</th><td>Height limit {z.limitM} m, {(z.areaM2 / 10000).toFixed(2)} ha (elsewhere {site.heightLimitM} m)</td></tr>)}
        {!site.heightZones.length ? <tr><th scope="row">Height limit</th><td>{site.heightLimitM} m everywhere</td></tr> : null}
        <tr><th scope="row">{pts.poc.name}</th><td>{m1(pts.poc.xy[0])} m E, {m1(pts.poc.xy[1])} m N ({ll6(pts.poc.ll)})</td></tr>
        {pts.access.map((a, i) => <tr key={`a${i}`}><th scope="row">{a.name}</th><td>{m1(a.xy[0])} m E, {m1(a.xy[1])} m N ({ll6(a.ll)})</td></tr>)}
        {pts.gasMain ? <tr><th scope="row">Gas main</th><td>{m1(pts.gasMain.xy[0])} m E, {m1(pts.gasMain.xy[1])} m N ({ll6(pts.gasMain.ll)})</td></tr> : null}
        {site.routes ? <tr><th scope="row">Route lengths (not costed)</th><td>Grid cable {site.routes.pocM == null ? 'none (no buildable area)' : `${n0(site.routes.pocM)} m from the POC`}; gas pipe {site.routes.gasMainM == null ? 'none (no gas main location)' : `${n0(site.routes.gasMainM)} m from the gas main`} (straight line to the buildable envelope; the same for every option)</td></tr> : null}
        {pts.receptors.map((r) => <tr key={r.id}><th scope="row">{r.name}</th><td>{r.kind === 'point' ? `${m1(r.xy[0])} m E, ${m1(r.xy[1])} m N (${ll6(r.ll)})` : `area of ${(r.areaM2 / 10000).toFixed(2)} ha`}</td></tr>)}
      </tbody>
    </table>
  );
}
