import React, { useMemo, useState } from 'react';
import { paths, eachPath, places, substations, kvClass, nearest } from '../mapdetail.js';
import { cleanSitePicture } from '../../engine/sitepicture.js';

// Close-up of the area round the pin (owner, 2026-12-21: option 3, the zoomed built-in map with the engineer's own picture
// on top; OPEN-QUESTIONS 358). No network: the layers are the location map's bundled ones (mapdetail.js). They are coarse
// (Natural Earth 1:10m, a schematic grid map), so the panel is a few kilometres across and says so; the site plan itself
// is left as it is. The site outline and the picture are drawn at their true place and size. Drawing only.

const W = 640, H = 440;
const SPANS = [5, 15, 50]; // km across
const KM_LAT = 110.54, kmLon = (lat) => 111.32 * Math.cos((lat * Math.PI) / 180);

export default function SiteCloseUp({ inputs, site }) {
  const lat = Number(inputs.project.lat), lon = Number(inputs.project.lon);
  const [span, setSpan] = useState(SPANS[0]);
  const ok = Number.isFinite(lat) && Number.isFinite(lon);
  const g = useMemo(() => {
    if (!ok) return null;
    const dLon = (span / 2 / kmLon(lat)) * 1.05, dLat = ((span * H) / W / 2 / KM_LAT) * 1.05;
    const area = [lon - dLon, lat - dLat, lon + dLon, lat + dLat], tol = span / 20000;
    const inside = (x, y) => x > area[0] && x < area[2] && y > area[1] && y < area[3];
    return {
      land: eachPath('land', area, tol), urban: paths('urban', area, tol), lakes: paths('lakes', area, tol), rivers: paths('rivers', area, tol),
      rail: paths('rail', area, tol), roads: paths('roads', area, tol, () => true, (f) => `c${f.cls}`),
      grid: paths('grid', area, tol, () => true, (f) => `${kvClass(f.kv, f.dc)}${f.uc ? ' uc' : ''}`),
      subs: substations().filter((s) => inside(s[3] / 1000, s[4] / 1000)),
      towns: places().filter((p) => inside(p.lon, p.lat)).slice(0, 12),
      near: nearest(lat, lon),
    };
  }, [ok, lat, lon, span]);
  const pic = useMemo(() => cleanSitePicture(inputs.siteImage), [inputs.siteImage]); // its centre is [lat, lon]
  if (!g) return null;
  const k = W / span; // pixels per km
  const kx = k * kmLon(lat), ky = k * KM_LAT;
  const X = (o) => W / 2 + (o - lon) * kx, Y = (a) => H / 2 - (a - lat) * ky;
  const outline = inputs.site.boundary && site ? site.boundary.xy.map((q) => site.toLatLon(q)) : null;
  const bar = span / 5;
  const n = g.near;
  const km = (v) => `${v < 10 ? v.toFixed(1) : Math.round(v)} km`;
  return (
    <section className="close-up" aria-labelledby="close-up-h">
      <h3 id="close-up-h">Close-up of the area</h3>
      <div className="btn-row" role="group" aria-label="Width of the close-up">
        {SPANS.map((s) => <button key={s} type="button" className="chip-btn" aria-pressed={span === s} onClick={() => setSpan(s)}>{s} km across</button>)}
      </div>
      <svg id="close-up-map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Map ${span} km across, centred on the site pin, north up${outline ? ', with the site outline' : ''}${pic ? ' and your site picture' : ''}.`}>
        <rect width={W} height={H} className="map-sea" />
        {/* The bundled layers are in degrees (x = longitude, y = minus latitude). */}
        <g transform={`matrix(${kx} 0 0 ${ky} ${W / 2 - lon * kx} ${H / 2 + lat * ky})`}>
          {g.land.map(({ f, d }, i) => <path key={i} d={d} className={f.iso ? 'map-land map-builtin' : 'map-land'} fillRule="evenodd" />)}
          {g.urban.get('') ? <path d={g.urban.get('')} className="map-urban" /> : null}
          {g.lakes.get('') ? <path d={g.lakes.get('')} className="map-lake" fillRule="evenodd" /> : null}
          {g.rivers.get('') ? <path d={g.rivers.get('')} className="map-river map-river-r1" /> : null}
          {g.rail.get('') ? <path d={g.rail.get('')} className="map-rail" /> : null}
          {['c3', 'c2', 'c1', 'c0'].map((c) => (g.roads.has(c) ? <path key={`k${c}`} d={g.roads.get(c)} className={`map-road-case map-road-${c}`} /> : null))}
          {['c3', 'c2', 'c1', 'c0'].map((c) => (g.roads.has(c) ? <path key={c} d={g.roads.get(c)} className={`map-road map-road-${c}`} /> : null))}
          {[...g.grid.keys()].map((c) => <path key={c} d={g.grid.get(c)} className={`map-grid map-grid-${c.replace(' ', ' map-grid-')}`} />)}
        </g>
        {pic ? (() => {
          const cx = X(pic.centre[1]), cy = Y(pic.centre[0]), w = ((pic.w * pic.mPerPx) / 1000) * k, h = ((pic.h * pic.mPerPx) / 1000) * k;
          return <image className="cu-picture" href={pic.src} x={cx - w / 2} y={cy - h / 2} width={w} height={h} preserveAspectRatio="none" opacity={pic.opacity} transform={pic.rotDeg ? `rotate(${pic.rotDeg} ${cx} ${cy})` : undefined} />;
        })() : null}
        {g.subs.map((s, i) => <rect key={i} x={X(s[3] / 1000) - 4} y={Y(s[4] / 1000) - 4} width={8} height={8} className={`map-sub map-grid-${kvClass(s[0], s[2])}`} />)}
        {g.towns.map((p, i) => <g key={i}><circle cx={X(p.lon)} cy={Y(p.lat)} r={2.5} className="map-town-dot" /><text x={X(p.lon) + 5} y={Y(p.lat) + 4} className="map-label cu-label">{p.name}</text></g>)}
        {outline ? <path className="cu-outline" d={`M${outline.map(([a, o]) => `${X(o).toFixed(1)},${Y(a).toFixed(1)}`).join('L')}Z`} /> : null}
        <g className="map-pin"><circle cx={X(lon)} cy={Y(lat)} r={6} /><circle cx={X(lon)} cy={Y(lat)} r={2} className="map-pin-dot" /></g>
        <g className="cu-scale"><path d={`M14,${H - 16}h${bar * k}`} /><text x={14} y={H - 22} className="map-label cu-label">{bar < 1 ? `${bar * 1000} m` : `${bar} km`}</text></g>
      </svg>
      <p className="note">
        {n && n.sub ? `Nearest substation on the built-in map: ${n.sub.kv} kV, ${km(n.sub.km)}. ` : ''}{n && n.town ? `Nearest town: ${n.town.name}, ${km(n.town.km)}. ` : ''}
        Main roads, railways, towns, water and the high-voltage grid only; no fields or buildings. Positions can be out by several hundred metres.{!pic ? ' Add a picture above to see the ground in detail.' : pic.scaleSet ? '' : ' The scale of your picture is not set, so its size here is a guess: set it above.'}
      </p>
    </section>
  );
}
