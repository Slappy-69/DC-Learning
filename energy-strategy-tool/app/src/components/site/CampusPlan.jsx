import React, { useRef } from 'react';

// The plan of a site with each building placed on its own (OPEN-QUESTIONS 325 to 327), and the MW IT limit it holds.
// Shared by the Site tab's "Site in 3D" view and the "Advanced site planning" page. Space planning only.
//
// scene: siteScene / campusForSite with layout 'each'. toXY: a layout-frame point (u, v) to the plan's frame (metres
// east and north). boundary: the site outline in that frame. base: the least box to show { x0, x1, y0, y1 }; the plan
// widens it to take in what is drawn beside the site. drawing: the corners drawn so far (or null); onAdd(xy): a click.

const f0 = (x) => Math.round(x).toLocaleString('en-GB');

export function ITLimit({ limit, mwEach, id }) {
  if (!limit) return null;
  const L = limit;
  return (
    <div className={`site-limit${L.complete ? '' : ' site-limit-short'}`} role="status" data-testid="it-limit" id={id}>
      <span className="site-limit-n">{L.atLeast ? 'At least ' : ''}{f0(L.mwIT)} MW IT</span>
      <span>{L.complete
        ? `The most this site holds with all the infrastructure it needs (plant and drainage ponds): ${L.atLeast ? 'at least ' : ''}${L.most} buildings of ${f0(mwEach)} MW. The study's ${L.wanted} (${f0(L.wantedMW)} MW) fit and are drawn here.`
        : `The most this site holds with all the infrastructure it needs (plant and drainage ponds): ${L.buildings} of the study's ${L.wanted} buildings of ${f0(mwEach)} MW. The study asks for ${f0(L.wantedMW)} MW.`}</span>
    </div>
  );
}

export default function CampusPlan({ scene, toXY, boundary, poc = null, base, drawing = null, onAdd = null, picture = null, label, testId = 'site-plan', grid = 100 }) {
  const svg = useRef(null);
  const pts = (ring) => ring.map(([x, y]) => `${x.toFixed(1)},${(-y).toFixed(1)}`).join(' ');
  const rect = (r) => pts([[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map(toXY));
  const mid = (r) => toXY([(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]);
  const ok = scene && scene.ok;
  const away = ok ? [...(scene.outside || []), ...scene.compounds.filter((c) => c.off).map((c) => c.rect)] : [];
  const box = away.flatMap((r) => [[r.x0, r.y0], [r.x1, r.y1]]).map(toXY).reduce((m, [x, y]) => ({ x0: Math.min(m.x0, x - 80), x1: Math.max(m.x1, x + 80), y0: Math.min(m.y0, y - 80), y1: Math.max(m.y1, y + 80) }), { ...base });
  const side = Math.max(box.x1 - box.x0, box.y1 - box.y0), vx = (box.x0 + box.x1) / 2 - side / 2, vy = -((box.y0 + box.y1) / 2) - side / 2;
  const k = side / 3000; // text and lines scale with the view (sized for a view 3 km across)
  const click = (e) => {
    if (!drawing || !onAdd) return;
    const s = svg.current, p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(s.getScreenCTM().inverse());
    onAdd([Math.round(q.x), Math.round(-q.y)]);
  };
  const lines = [], g0 = Math.floor(vx / grid) * grid, h0 = Math.floor(vy / grid) * grid;
  for (let v = g0; v <= vx + side; v += grid) lines.push(<line key={`x${v}`} x1={v} y1={vy} x2={v} y2={vy + side} className={Math.round(v) % (grid * 5) ? 'pl-grid' : 'pl-grid pl-grid5'} style={{ strokeWidth: (Math.round(v) % (grid * 5) ? 2 : 4) * k }} />);
  for (let v = h0; v <= vy + side; v += grid) lines.push(<line key={`y${v}`} x1={vx} y1={v} x2={vx + side} y2={v} className={Math.round(v) % (grid * 5) ? 'pl-grid' : 'pl-grid pl-grid5'} style={{ strokeWidth: (Math.round(v) % (grid * 5) ? 2 : 4) * k }} />);
  const placed = ok ? scene.compounds.filter((c) => !c.beside && c.rect) : [];
  const beside = ok ? scene.compounds.filter((c) => c.beside && c.rect) : [];
  const text = (cls, size) => ({ className: cls, style: { fontSize: size * k, strokeWidth: cls === 'pl-label' || cls === 'pl-label pl-label-off' ? 8 * k : undefined } });
  const bar = Math.pow(10, Math.floor(Math.log10(side / 5))), barM = side / 5 / bar >= 5 ? 5 * bar : side / 5 / bar >= 2 ? 2 * bar : bar;
  return (
    <svg ref={svg} className={`pl-svg${drawing ? ' pl-drawing' : ''}${picture ? ' pl-on-picture' : ''}`} viewBox={`${vx} ${vy} ${side} ${side}`} role="img" aria-label={label} onClick={click} data-testid={testId}>
      <rect x={vx} y={vy} width={side} height={side} className="pl-bg" />
      {picture ? <image href={picture.src} x={-picture.wM / 2} y={-picture.hM / 2} width={picture.wM} height={picture.hM} preserveAspectRatio="none" opacity={picture.opacity} transform={`translate(${picture.centre[0]} ${-picture.centre[1]}) rotate(${picture.rotDeg})`} /> : lines}
      <polygon points={pts(boundary)} className={drawing ? 'pl-site pl-old' : 'pl-site'} style={{ strokeWidth: 6 * k }} />
      {!drawing && ok ? (
        <g>
          {scene.plots ? scene.plots.map((p) => <polygon key={`p${p.building}`} points={rect(p.rect)} className={p.placed ? 'pl-plot' : 'pl-plot pl-off'} />) : scene.fence ? <polygon points={rect(scene.fence)} className="pl-plot" /> : null}
          {scene.campusSub ? <polygon points={rect(scene.campusSub)} className="pl-sub" /> : null}
          {(scene.ponds || []).map((r, i) => <polygon key={`w${i}`} points={rect({ x0: r.x0 + 6, y0: r.y0 + 6, x1: r.x1 - 6, y1: r.y1 - 6 })} className="pl-pond" />)}
          {beside.map((c, i) => <polygon key={`e${i}`} points={rect(c.rect)} className="pl-plant" />)}
          {placed.map((c, i) => <polygon key={`c${i}`} points={rect(c.rect)} className={c.off ? 'pl-plant pl-off' : 'pl-plant'} />)}
          {(scene.beyond || []).map((b) => <polygon key={`x${b.building}`} points={rect(b.rect)} className="pl-plot pl-off" />)}
          {(scene.beyond || []).map((b) => { const c = mid(b.rect); return <text key={`xt${b.building}`} x={c[0]} y={-c[1]} {...text('pl-label pl-label-off', 48)}>B{b.building}</text>; })}
          {scene.buildings.map((b) => <polygon key={`b${b.building}`} points={rect(b)} className="pl-bldg" />)}
          {scene.buildings.map((b) => { const c = mid(b); return <text key={`t${b.building}`} x={c[0]} y={-c[1]} {...text('pl-label', 48)}>B{b.building}</text>; })}
          {poc ? <g><circle cx={poc[0]} cy={-poc[1]} r={18 * k} className="pl-poc" /><text x={poc[0] + 26 * k} y={-poc[1] + 12 * k} {...text('pl-small', 40)}>Grid</text></g> : null}
        </g>
      ) : null}
      {drawing && drawing.length ? (
        <g>
          <polyline points={pts(drawing)} className="pl-line" style={{ strokeWidth: 8 * k }} />
          {drawing.map(([x, y], i) => <circle key={i} cx={x} cy={-y} r={(i ? 12 : 18) * k} className="pl-pt" />)}
        </g>
      ) : null}
      <g transform={`translate(${vx + 60 * k} ${vy + side - 70 * k})`}><rect x={0} y={0} width={barM} height={14 * k} className="pl-scale" /><text x={0} y={-12 * k} {...text('pl-small', 40)}>0</text><text x={barM} y={-12 * k} textAnchor="end" {...text('pl-small', 40)}>{f0(barM)} m</text></g>
      <g transform={`translate(${vx + side - 90 * k} ${vy + 110 * k}) scale(${k})`}><path d="M0 -70 L28 20 L0 4 L-28 20 Z" className="pl-north" /><text x={0} y={60} className="pl-small" textAnchor="middle">N</text></g>
    </svg>
  );
}
