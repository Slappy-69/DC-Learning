import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { BUILDING_INPUTS, BUILDING_PRESETS, BUILDING_KIND } from '../../engine/building.js';
import { designerModel, siteDesignOf, campusFromMain, DESIGN_TYPES, DESIGN_GROUPS, CHECK_MARK } from './designerModel.js';
import SitePlan, { SourceSwatch, planExtent } from './SitePlan.jsx';
import { placeCampusOnSite } from './campusOnSite.js';
import { roofGrid, setPositions, standbyOf } from './siteScene.js';
import { widenExtent } from '../../engine/sitepicture.js';
import { SOURCE_LABEL } from '../../engine/index.js';
import { rebuildOption } from '../../engine/detail.js';
import { sceneKey, sceneOf, madeScene, plantOnPlan } from './leaderSite.js';
import { Site3DNotes } from './Site3D.jsx';

// The Site tab's building designer (work package 43; OPEN-QUESTIONS 291 to 297; docs/planning/SITE-TAB-DESIGN-NOTE.md):
// the building block of the owner's artifact for the campus of the main inputs, in four views (the building in 3D and
// in plan, the area schedule, the plant and checks, and the comparison with today's tool). Space planning only: it
// changes no result (row 296). The 3D view is drawn with three.js (MIT licence, version 0.128.0, the version the
// artifact used), bundled into the app by esbuild, so nothing is loaded from the internet (the Windows program stays
// offline). A computer that cannot draw WebGL gets the SVG drawing below instead.

const f0 = (n) => Math.round(n).toLocaleString('en-GB');
const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (n) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (x) => `${f0(x * 100)} %`;

// "Buildings on the site" (owner, 2026-12-14; OPEN-QUESTIONS 303 (1) and 307): the designed campus on the real site plan.
export const DESIGN_VIEWS = Object.freeze([['onsite', 'Buildings on the site'], ['building', 'Building'], ['schedule', 'Area schedule'], ['plant', 'Plant and checks'], ['compare', 'Compare with today’s tool']]);

// ---- Inputs ----------------------------------------------------------------------------------------------------

function fmtValue(p, v) {
  if (p.options) { const o = p.options.find((x) => x.value === String(v)); return o ? o.label : String(v); }
  return typeof v === 'number' ? (Number.isInteger(v) ? f0(v) : String(Math.round(v * 1000) / 1000)) : String(v);
}

function SourceNote({ r }) {
  const rec = r.record;
  return (
    <details className="bd-src">
      <summary>Source</summary>
      <p><strong>{rec.project}</strong> · the artifact's label: {BUILDING_KIND[rec.kind]}. {rec.reason}</p>
      {rec.url ? <p><a href={rec.url} target="_blank" rel="noreferrer noopener">{rec.url.replace(/^https:\/\//, '').slice(0, 70)}{rec.url.length > 78 ? '…' : ''}</a></p> : null}
      <p>Source check {rec.check.date}: <strong>{rec.check.result}</strong>{rec.check.found ? `. ${rec.check.found}` : '.'}</p>
    </details>
  );
}

function Field({ r, onSet }) {
  const p = r.input;
  const id = `bd-in-${p.key}`;
  if (r.fromMain) {
    return (
      <div className="bd-field bd-main">
        <span className="bd-label">{p.label}</span>
        <span className="bd-value">{fmtValue(p, r.value)}{p.unit ? ` ${p.unit}` : ''}</span>
        <span className="small">From the main inputs ({p.key === 'siteHa' ? 'site area or boundary' : 'Load and phasing'}).</span>
      </div>
    );
  }
  const shown = r.entered != null ? r.entered : r.value;
  return (
    <div className={`bd-field${r.engineer ? ' bd-eng' : ''}${r.error ? ' bd-err' : ''}`}>
      <label htmlFor={id} className="bd-label">{p.label}{p.unit ? <span className="small"> ({p.unit})</span> : null}{p.drawingOnly ? <span className="small"> · drawing only</span> : null}</label>
      {p.options ? (
        <select id={id} value={String(shown)} onChange={(e) => onSet(p, e.target.value)}>
          {p.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input id={id} type="number" inputMode="decimal" min={p.min} max={p.max} step={p.step} value={shown === '' ? '' : String(shown)}
          aria-describedby={r.error ? `${id}-err` : undefined} aria-invalid={r.error ? true : undefined} onChange={(e) => onSet(p, e.target.value)} />
      )}
      <span className="small bd-lbl">{r.engineer ? <>Your value · preset {fmtValue(p, r.presetValue)}</> : r.record.project}</span>
      {r.error ? <span id={`${id}-err`} className="flag-text small" role="alert">{r.error} The preset's {fmtValue(p, r.presetValue)} is used.</span> : null}
      <SourceNote r={r} />
    </div>
  );
}

function groupLine(group, rs) {
  const pick = { Building: ['density', 'grossUp', 'storeys'], Block: ['itMW', 'hallMW'], 'Standby power': ['genMWe', 'redundancy', 'autonomy'], 'Heat rejection': ['hrLoc', 'hrMW', 'coolRatio'], 'Block extras': ['sprinkler', 'parkRatio'], Campus: ['setback', 'subType', 'subKV'] }[group] || [];
  return pick.map((k) => rs.find((r) => r.input.key === k)).filter(Boolean).map((r) => `${fmtValue(r.input, r.value)}${r.input.unit && !r.input.options ? ` ${r.input.unit}` : ''}`).join(' · ');
}

function DesignerInputs({ model, design, update }) {
  const [askType, setAskType] = useState(null);
  const setValue = (p, raw) => {
    const values = { ...design.values };
    const preset = BUILDING_PRESETS[design.type][p.key];
    const num = p.options ? raw : raw === '' ? '' : Number(raw);
    const v = p.options ? raw : (Number.isFinite(num) ? num : raw);
    if (String(v) === String(preset)) delete values[p.key]; else values[p.key] = v;
    update('siteDesign', { type: design.type, values });
  };
  const chooseType = (t) => {
    if (t === design.type) return;
    if (model.changed > 0 || Object.keys(design.values).length) setAskType(t);
    else update('siteDesign', { type: t, values: {} });
  };
  const typeName = (t) => DESIGN_TYPES.find(([k]) => k === t)[1];
  return (
    <div className="bd-inputs">
      <fieldset className="bd-type">
        <legend>Building type for the whole campus</legend>
        {DESIGN_TYPES.map(([k, l]) => (
          <label key={k}><input type="radio" name="bd-type" value={k} checked={design.type === k} onChange={() => chooseType(k)} /> {l}</label>
        ))}
      </fieldset>
      {askType ? (
        <div className="bd-confirm" role="group" aria-labelledby="bd-confirm-t">
          <p id="bd-confirm-t">Change to {typeName(askType)}? Your {Object.keys(design.values).length} changed value{Object.keys(design.values).length === 1 ? '' : 's'} are dropped and the {typeName(askType)} preset is used.</p>
          <div className="btn-row">
            <button type="button" className="chip-btn" onClick={() => { update('siteDesign', { type: askType, values: {} }); setAskType(null); }}>Change the type</button>
            <button type="button" className="chip-btn" onClick={() => setAskType(null)}>Keep {typeName(design.type)}</button>
          </div>
        </div>
      ) : null}
      <p className="small">One type for every building (OPEN-QUESTIONS 293). The IT load, the campus load and the site area come from the main inputs, one building per phase. {model.changed ? `${model.changed} value${model.changed === 1 ? '' : 's'} changed from the preset. ` : ''}
        {Object.keys(design.values).length ? <button type="button" className="chip-btn" onClick={() => update('siteDesign', { type: design.type, values: {} })}>Use the preset values</button> : null}
      </p>
      {DESIGN_GROUPS.map((g) => {
        const rs = model.records.filter((r) => r.input.group === g);
        const errs = rs.filter((r) => r.error).length;
        return (
          <details key={g} className="bd-group" open={errs > 0 ? true : undefined}>
            <summary><span className="bd-g">{g}</span> <span className="small">{groupLine(g, rs)}{errs ? ` · ${errs} to correct` : ''}</span></summary>
            {rs.map((r) => <Field key={r.input.key} r={r} onSet={setValue} />)}
          </details>
        );
      })}
    </div>
  );
}

// ---- Geometry of the drawings ----------------------------------------------------------------------------------

// Every part of one block as boxes and flat areas, in metres: x east, y north, z up (the building centred on 0).
function blockParts(P, b) {
  const Lb = b.building.lengthM, D = b.building.depthM, Hb = b.building.heightM, g = b.generators, hr = b.heatRejection;
  const boxes = [], flats = [];
  const ext = b.block.extent;
  // The road round the building (the owner's rule, OPEN-QUESTIONS 308): the clear strip, then the road; the yards,
  // the heat rejection yard and the west zone sit outside it.
  const rd = b.block.road || { ringM: 0, clearM: 0, widthM: 0 }, r = rd.ringM, rc = rd.clearM;
  flats.push({ kind: 'ground', x0: ext.x0, x1: ext.x1, y0: ext.y0, y1: ext.y1 });
  if (b.westAreaM2 > 0) flats.push({ kind: 'west', x0: ext.x0, x1: -Lb / 2 - r, y0: -D / 2, y1: D / 2 });
  if (rd.widthM > 0) {
    flats.push({ kind: 'road', x0: -Lb / 2 - r, x1: Lb / 2 + r, y0: D / 2 + rc, y1: D / 2 + r });
    flats.push({ kind: 'road', x0: -Lb / 2 - r, x1: Lb / 2 + r, y0: -D / 2 - r, y1: -D / 2 - rc });
    flats.push({ kind: 'road', x0: -Lb / 2 - r, x1: -Lb / 2 - rc, y0: -D / 2 - rc, y1: D / 2 + rc });
    flats.push({ kind: 'road', x0: Lb / 2 + rc, x1: Lb / 2 + r, y0: -D / 2 - rc, y1: D / 2 + rc });
  }
  boxes.push({ kind: 'building', x0: -Lb / 2, x1: Lb / 2, y0: -D / 2, y1: D / 2, z0: 0, z1: Hb });
  for (const u of roofGrid(P, b)) boxes.push({ kind: 'cooling', x0: u.x0, x1: u.x0 + u.w, y0: u.y0, y1: u.y0 + u.d, z0: Hb, z1: Hb + P.hrH });
  const setW = Math.min(P.pitch * 0.7, 3.5), sets = setPositions(g.sets, b, P);
  const yard = (side, y) => {
    if (!y.sets) return;
    flats.push({ kind: 'yard', x0: -Lb / 2, x1: Lb / 2, y0: side > 0 ? D / 2 + r : -D / 2 - r - y.depthM, y1: side > 0 ? D / 2 + r + y.depthM : -D / 2 - r });
    // A group centred on each hall when they fit, as "Site in 3D" draws them (setPositions).
    for (const q of sets) {
      if (q.side !== side) continue;
      const x0 = q.x, lv = q.lv, yIn = (side > 0 ? D / 2 + r : -D / 2 - r) + side * (q.row * P.yardD + 2);
      const ya = side > 0 ? yIn : yIn - P.genL, yb = ya + Math.min(P.genL, P.yardD - 4);
      boxes.push({ kind: 'set', x0, x1: x0 + setW, y0: ya, y1: yb, z0: lv * P.gantryH, z1: lv * P.gantryH + P.genH });
      if (q.top) {
        const fx = x0 + setW / 2 - 0.4, fy = side > 0 ? ya + 0.5 : yb - 1.3;
        boxes.push({ kind: 'flue', x0: fx, x1: fx + 0.8, y0: fy, y1: fy + 0.8, z0: lv * P.gantryH + P.genH, z1: g.flueHeightM });
      }
    }
  };
  yard(1, g.north); yard(-1, g.south);
  if (hr.onGround > 0) {
    const perCol = Math.max(1, Math.floor((D - 2) / (P.hrL + P.hrEnd)));
    flats.push({ kind: 'hrYard', x0: Lb / 2 + r, x1: Lb / 2 + r + hr.groundDepthM, y0: -D / 2, y1: D / 2 });
    for (let i = 0; i < hr.onGround; i++) {
      const c = Math.floor(i / perCol), k = i % perCol;
      const x0 = Lb / 2 + r + 3 + c * (P.hrW + P.hrSide), y0 = -D / 2 + 1 + k * (P.hrL + P.hrEnd);
      boxes.push({ kind: 'cooling', x0, x1: x0 + P.hrW, y0, y1: y0 + P.hrL, z0: 0, z1: P.hrH });
    }
  }
  return { boxes, flats, ext };
}

const FILL = { road: 'var(--plan-road)', building: 'var(--src-building)', cooling: 'var(--src-cooling)', set: 'var(--src-diesel)', flue: 'var(--ink-3)', ground: 'var(--plan-ground)', west: 'var(--surface-2)', yard: 'var(--surface-2)', hrYard: 'var(--surface-2)' };
const PART_NAME = { road: 'Road round the building', building: 'Building', cooling: 'Heat rejection', set: 'Standby generator sets', flue: 'Flues', yard: 'Generator yard', west: 'Parking, fuel and extras', hrYard: 'Heat rejection yard' };

// ---- 3D view (three.js, the same parts as the plan) ---------------------------------------------------------------

const HEX3 = { road: 0x9da2a8, building: 0xcdbfac, cooling: 0x7d97ad, set: 0x8a9099, flue: 0x50555c, ground: 0xe1e7da, west: 0xd9dcd7, yard: 0xd9dcd7, hrYard: 0xd9dcd7 };

function Building3D({ model }) {
  // Turned to start from the north-west, so the generator yard on the north face is in front (as the SVG drawing).
  const [az, setAz] = useState(145);
  const [zoom, setZoom] = useState(1);
  const [noWebGL, setNoWebGL] = useState(false);
  const parts = useMemo(() => blockParts(model.P, model.block), [model.P, model.block]);
  const hostRef = useRef(null);
  const view = useRef(null);
  const drag = useRef(null);
  const b = model.block, g = b.generators, hr = b.heatRejection;
  const label = `3D view of one building, turned ${((az % 360) + 360) % 360} degrees: ${f0(b.building.lengthM)} m long, ${f0(b.building.depthM)} m deep, ${f1(b.building.topOfRoofPlantM)} m to the top of the roof plant; ${g.sets} generator sets in ${g.twoYards ? 'two yards' : 'one yard'}; ${hr.units} heat rejection units.`;

  // Scene: built once per block (re-built only when the parts change). The site's x (east), y (north) and z (up)
  // become three.js X, -Z and Y.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (err) { setNoWebGL(true); return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 0.66));
    const sun = new THREE.DirectionalLight(0xffffff, 0.62); sun.position.set(-400, 700, 500); scene.add(sun);
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.2); fillLight.position.set(500, 300, -400); scene.add(fillLight);
    const camera = new THREE.PerspectiveCamera(30, 1, 1, 40000);
    const geos = [], mats = {};
    const material = (hex) => { if (!mats[hex]) mats[hex] = new THREE.MeshLambertMaterial({ color: hex }); return mats[hex]; };
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x20262c, transparent: true, opacity: 0.3 });
    const add = (x0, x1, y0, y1, z0, z1, hex, edges) => {
      const geo = new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0); geos.push(geo);
      const mesh = new THREE.Mesh(geo, material(hex)); mesh.position.set((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2); scene.add(mesh);
      if (edges) { const eg = new THREE.EdgesGeometry(geo); geos.push(eg); const line = new THREE.LineSegments(eg, edgeMat); line.position.copy(mesh.position); scene.add(line); }
    };
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, top = 0;
    // Flats sit just under the ground line; the yards and the road a little higher, so they show over the ground.
    for (const f of parts.flats) add(f.x0, f.x1, f.y0, f.y1, -0.2, f.kind === 'ground' ? 0 : f.kind === 'road' ? 0.1 : 0.05, HEX3[f.kind] ?? 0xdddddd, false);
    for (const bx of parts.boxes) add(bx.x0, bx.x1, bx.y0, bx.y1, bx.z0, bx.z1, HEX3[bx.kind] ?? 0xdddddd, bx.kind !== 'flue');
    for (const bx of [...parts.flats, ...parts.boxes]) { x0 = Math.min(x0, bx.x0); x1 = Math.max(x1, bx.x1); y0 = Math.min(y0, bx.y0); y1 = Math.max(y1, bx.y1); top = Math.max(top, bx.z1 ?? 0); }
    const size = Math.max(x1 - x0, y1 - y0, top, 1);
    const v = { renderer, camera, scene, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, size, fitDist: size * 1.9, draw: () => renderer.render(scene, camera) };
    view.current = v;
    const resize = () => {
      const w = host.clientWidth || 600, h = host.clientHeight || 380;
      renderer.setSize(w, h, false);
      const cv = renderer.domElement; cv.style.width = '100%'; cv.style.height = '100%';
      camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); v.draw();
    };
    v.resize = resize;
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(resize); ro.observe(host); } else window.addEventListener('resize', resize);
    resize();
    return () => {
      if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
      geos.forEach((geo) => geo.dispose()); Object.values(mats).forEach((m) => m.dispose()); edgeMat.dispose();
      // Let the browser have the WebGL context back at once (Sonnet review N-9, 2026-12-18): each change of a designer
      // input builds a new renderer, and a browser keeps only about 16 contexts, dropping the oldest with a warning.
      renderer.dispose(); renderer.forceContextLoss(); if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
      view.current = null;
    };
  }, [parts]);

  // Camera: from the turn and zoom. Elevation 30 degrees; the view comes from the north-west at 145 degrees.
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const th = (az * Math.PI) / 180, el = (30 * Math.PI) / 180, d = v.fitDist / zoom;
    const hx = -Math.sin(th), hy = -Math.cos(th);
    v.camera.position.set(v.cx + d * Math.cos(el) * hx, d * Math.sin(el), -(v.cy + d * Math.cos(el) * hy));
    v.camera.lookAt(v.cx, v.size * 0.15, -v.cy);
    v.draw();
  }, [az, zoom, parts]);

  if (noWebGL) return <Building3DSvg model={model} />;
  const onDown = (e) => { drag.current = { x: e.clientX }; };
  const onMove = (e) => { if (!drag.current) return; const dx = e.clientX - drag.current.x; drag.current.x = e.clientX; if (dx) setAz((a) => a - dx * 0.4); };
  const onUp = () => { drag.current = null; };
  return (
    <figure className="bd-3d">
      <div className="btn-row bd-3d-ctl" role="group" aria-label="Turn and zoom the 3D view">
        <button type="button" className="chip-btn" onClick={() => setAz((a) => a - 30)}>Turn left</button>
        <button type="button" className="chip-btn" onClick={() => setAz((a) => a + 30)}>Turn right</button>
        <button type="button" className="chip-btn" onClick={() => setZoom((z) => Math.min(4, z * 1.4))}>Zoom in</button>
        <button type="button" className="chip-btn" onClick={() => setZoom((z) => Math.max(1, z / 1.4))} disabled={zoom <= 1}>Zoom out</button>
        <button type="button" className="chip-btn" onClick={() => { setAz(145); setZoom(1); }}>Reset view</button>
      </div>
      <div id="bd-3d" ref={hostRef} className="bd-gl" role="img" aria-label={label} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      <figcaption className="small">Drawn to scale from the figures; drag or use the buttons to turn it. Sets, flues and units are placed by rule, not designed.</figcaption>
    </figure>
  );
}

// The SVG drawing (orthographic, turned about the vertical), used when the computer cannot draw WebGL.
function Building3DSvg({ model }) {
  // Seen from the north-east at first, so the generator yard on the north face is in front.
  const [az, setAz] = useState(145);
  const [zoom, setZoom] = useState(1);
  const parts = useMemo(() => blockParts(model.P, model.block), [model.P, model.block]);
  const el = (30 * Math.PI) / 180, th = (az * Math.PI) / 180;
  const cs = Math.cos(th), sn = Math.sin(th), se = Math.sin(el), ce = Math.cos(el);
  const rot = (x, y) => [x * cs - y * sn, x * sn + y * cs];
  const proj = (x, y, z) => { const [rx, ry] = rot(x, y); return [rx, -ry * se - z * ce]; };
  const depth = (x, y, z) => { const [, ry] = rot(x, y); return ry * ce - z * se; };
  const polys = [];
  for (const f of parts.flats) {
    const pts = [[f.x0, f.y0], [f.x1, f.y0], [f.x1, f.y1], [f.x0, f.y1]].map(([x, y]) => proj(x, y, 0));
    polys.push({ d: 1e9 - (f.kind === 'ground' ? 0 : 1), pts, fill: FILL[f.kind], kind: f.kind, op: f.kind === 'ground' ? 0.55 : 0.9 });
  }
  for (const b of parts.boxes) {
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
    const d = depth(cx, cy, cz);
    // Vertical faces facing the viewer (rotated outward normal pointing to the viewer's side), then the top.
    const faces = [
      [[1, 0], [[b.x1, b.y0], [b.x1, b.y1]]], [[-1, 0], [[b.x0, b.y1], [b.x0, b.y0]]],
      [[0, 1], [[b.x1, b.y1], [b.x0, b.y1]]], [[0, -1], [[b.x0, b.y0], [b.x1, b.y0]]],
    ];
    for (const [[nx, ny], [[ax, ay], [bx, by]]] of faces) {
      const [, rny] = rot(nx, ny);
      if (rny >= 0) continue;
      const pts = [proj(ax, ay, b.z0), proj(bx, by, b.z0), proj(bx, by, b.z1), proj(ax, ay, b.z1)];
      polys.push({ d, pts, fill: FILL[b.kind], kind: b.kind, shade: 0.25 + 0.2 * Math.abs(rot(nx, ny)[0]) });
    }
    polys.push({ d: d - 1e-3, pts: [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].map(([x, y]) => proj(x, y, b.z1)), fill: FILL[b.kind], kind: b.kind, shade: 0 });
  }
  polys.sort((a, b) => b.d - a.d);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of polys) for (const [x, y] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = (x1 - x0) / zoom, h = (y1 - y0) / zoom, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, pad = 0.04 * Math.max(w, h);
  const vb = `${mx - w / 2 - pad} ${my - h / 2 - pad} ${w + 2 * pad} ${h + 2 * pad}`;
  const b = model.block, g = b.generators, hr = b.heatRejection;
  const label = `3D view of one building, turned ${((az % 360) + 360) % 360} degrees: ${f0(b.building.lengthM)} m long, ${f0(b.building.depthM)} m deep, ${f1(b.building.topOfRoofPlantM)} m to the top of the roof plant; ${g.sets} generator sets in ${g.twoYards ? 'two yards' : 'one yard'}; ${hr.onRoof} heat rejection units on the roof${hr.onGround ? ` and ${hr.onGround} on the ground` : ''}; flues ${f1(g.flueHeightM)} m.`;
  return (
    <figure className="bd-3d">
      <div className="btn-row bd-3d-ctl" role="group" aria-label="Turn and zoom the 3D view">
        <button type="button" className="chip-btn" onClick={() => setAz((a) => a - 30)}>Turn left</button>
        <button type="button" className="chip-btn" onClick={() => setAz((a) => a + 30)}>Turn right</button>
        <button type="button" className="chip-btn" onClick={() => setZoom((z) => Math.min(4, z * 1.4))}>Zoom in</button>
        <button type="button" className="chip-btn" onClick={() => setZoom((z) => Math.max(1, z / 1.4))} disabled={zoom <= 1}>Zoom out</button>
        <button type="button" className="chip-btn" onClick={() => { setAz(145); setZoom(1); }}>Reset view</button>
      </div>
      <svg id="bd-3d" className="bd-svg" viewBox={vb} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
        {polys.map((p, i) => (
          <polygon key={i} points={p.pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')} fill={p.fill} fillOpacity={p.op ?? 1}
            stroke="var(--ink)" strokeOpacity={p.kind === 'ground' ? 0.25 : 0.5} strokeWidth={0.6} vectorEffect="non-scaling-stroke" style={p.shade ? { filter: `brightness(${1 - p.shade})` } : undefined} />
        ))}
      </svg>
      <figcaption className="small">Drawn to scale from the figures; turn it with the buttons. Sets, flues and units are placed by rule, not designed.</figcaption>
    </figure>
  );
}

// ---- Plan (SVG, to scale, north up) ---------------------------------------------------------------------------

function ScaleBar({ x, y, span }) {
  const step = span > 400 ? 100 : span > 150 ? 50 : 20;
  return (
    <g aria-hidden="true">
      <rect x={x} y={y} width={step} height={2} fill="var(--ink)" />
      <text x={x} y={y - 2} fontSize={Math.max(4, span / 60)} fill="var(--ink-2)">0</text>
      <text x={x + step} y={y - 2} fontSize={Math.max(4, span / 60)} fill="var(--ink-2)" textAnchor="end">{step} m</text>
    </g>
  );
}

function BuildingPlan({ model }) {
  const { P, block: b } = model;
  const parts = useMemo(() => blockParts(P, b), [P, b]);
  const e = parts.ext, W = e.x1 - e.x0, H = e.y1 - e.y0, pad = 0.06 * Math.max(W, H);
  const fs = Math.max(4, W / 70);
  const Lb = b.building.lengthM, D = b.building.depthM;
  const label = `Plan of one block, north up: ${f0(b.block.lengthM)} by ${f0(b.block.widthM)} m (${f0(b.block.areaM2)} m²); the building ${f0(Lb)} by ${f0(D)} m with ${b.halls.count} halls${b.halls.across === 2 ? ', two across the building' : ''}; ${b.generators.twoYards ? 'generator yards on both long faces' : 'the generator yard on the north face'}.`;
  const R = (r) => ({ x: r.x0, y: -r.y1, width: r.x1 - r.x0, height: r.y1 - r.y0 });
  // The cross-section bands, south to north (computeBlock's order).
  const NAMES = { electrical: 'Electrical', mechanical: 'Mechanical', halls: 'Halls' };
  const bands = b.building.bands.map((x) => ({ ...x, kind: NAMES[x.kind] }));
  const sx = -Lb / 2 + b.building.supportStripM, hl = (Lb / 2 - sx) / b.halls.perRow;
  // The walls between the halls of each row.
  const walls = bands.filter((x) => x.kind === 'Halls').flatMap((x) => Array.from({ length: b.halls.perRow - 1 }, (_, i) => ({ x: sx + (i + 1) * hl, y0: x.y0, y1: x.y1 })));
  return (
    <figure className="bd-plan">
      <svg id="bd-plan" className="bd-svg" viewBox={`${e.x0 - pad} ${-e.y1 - pad} ${W + 2 * pad} ${H + 2 * pad + fs * 3}`} role="img" aria-label={label}>
        {parts.flats.map((f, i) => <rect key={`f${i}`} {...R(f)} fill={FILL[f.kind]} fillOpacity={f.kind === 'ground' ? 0.5 : 0.9} stroke="var(--ink-3)" strokeWidth={0.3} strokeDasharray={f.kind === 'ground' ? '2 1.5' : undefined} />)}
        <rect {...R({ x0: -Lb / 2, x1: Lb / 2, y0: -D / 2, y1: D / 2 })} fill="var(--surface)" stroke="var(--ink)" strokeWidth={0.6} />
        {bands.map((x, i) => <rect key={`b${i}`} {...R({ x0: sx, x1: Lb / 2, y0: x.y0, y1: x.y1 })} fill={x.kind === 'Halls' ? 'var(--src-building)' : 'var(--surface-2)'} fillOpacity={0.7} stroke="var(--ink-3)" strokeWidth={0.25} />)}
        {walls.map((w, i) => <line key={`w${i}`} x1={w.x} x2={w.x} y1={-w.y0} y2={-w.y1} stroke="var(--ink-2)" strokeWidth={0.4} />)}
        <rect {...R({ x0: -Lb / 2, x1: sx, y0: -D / 2, y1: D / 2 })} fill="var(--surface-2)" stroke="var(--ink-3)" strokeWidth={0.25} />
        {parts.boxes.filter((x) => x.kind === 'set' || x.kind === 'cooling' || x.kind === 'flue').map((x, i) => (
          <rect key={`x${i}`} {...R(x)} fill={x.z0 >= b.building.heightM - 1e-6 && x.kind === 'cooling' ? 'none' : FILL[x.kind]} stroke={FILL[x.kind]} strokeWidth={0.3} />
        ))}
        {bands.map((x, i) => <text key={`t${i}`} x={sx + 3} y={-(x.y0 + x.y1) / 2 + fs / 3} fontSize={fs} fill="var(--ink)">{x.kind}</text>)}
        <text x={e.x0} y={-e.y0 + fs * 1.4} fontSize={fs} fill="var(--ink-2)">{f0(Lb)} × {f0(D)} m building · block {f0(b.block.lengthM)} × {f0(b.block.widthM)} m</text>
        <ScaleBar x={e.x0} y={-e.y0 + pad + fs * 2} span={W} />
        <g aria-hidden="true" transform={`translate(${e.x1 - fs}, ${-e.y1 + fs})`}>
          <path d={`M0,${-fs} L${fs / 2},${fs / 2} L0,0 L${-fs / 2},${fs / 2} Z`} fill="var(--ink)" />
          <text x={0} y={fs * 1.6} fontSize={fs} textAnchor="middle" fill="var(--ink)">N</text>
        </g>
      </svg>
      <figcaption className="small">One block to scale. Filled squares beside the building: generator sets; outlined on the roof: heat rejection units{b.heatRejection.onGround ? '; filled at the east end: heat rejection on the ground' : ''}. Offices and loading at the west end.</figcaption>
    </figure>
  );
}

function CampusPlan({ model }) {
  const C = model.campus, n = C.buildings, Lc = C.block.block.lengthM, Wc = C.block.block.widthM;
  const ring = model.P.loopRoad + model.P.fenceZone, sb = model.P.setback;
  const Lf = C.fenceLengthM, Wf = C.fenceWidthM;
  const W = Lf + 2 * sb, H = Wf + 2 * sb, fs = Math.max(5, W / 60);
  const siteSide = Math.sqrt(Math.max(0, model.main.siteHa) * 1e4);
  const span = Math.max(W, siteSide), pad = 0.05 * span;
  // North up: a substation on the north side sits above the grid of blocks.
  const north = C.substationSide !== 'east', top = north ? C.substationWidthM + C.gapM : 0;
  const blocks = [];
  for (let i = 0; i < n; i++) {
    const c = i % C.columns, r = Math.floor(i / C.columns);
    blocks.push({ x: sb + ring + c * (Lc + C.gapM), y: sb + ring + top + r * (Wc + C.gapM), n: i + 1 });
  }
  const sub = north
    ? { x: sb + ring, y: sb + ring, w: C.gridLengthM, h: C.substationWidthM }
    : { x: sb + ring + C.gridLengthM + C.gapM, y: sb + ring, w: C.substationLengthM, h: C.gridWidthM };
  const label = `Campus from the building design: ${n} building${n === 1 ? '' : 's'} of ${f1(C.mwEach)} MW IT in ${C.columns} column${C.columns === 1 ? '' : 's'} and ${C.rows} row${C.rows === 1 ? '' : 's'}, the substation on the ${C.substationSide} side; ${f2(model.needHa)} ha needed against the site's ${f2(model.main.siteHa)} ha.`;
  return (
    <figure className="bd-campus">
      <svg id="bd-campus" className="bd-svg" viewBox={`${-pad} ${-pad} ${span + 2 * pad} ${Math.max(H, siteSide) + 2 * pad + fs * 2}`} role="img" aria-label={label}>
        {siteSide > 0 ? <rect x={0} y={0} width={siteSide} height={siteSide} fill="none" stroke="var(--accent)" strokeWidth={Math.max(0.6, span / 400)} strokeDasharray="6 4" /> : null}
        <rect x={0} y={0} width={W} height={H} fill="var(--plan-ground)" fillOpacity={0.35} stroke="var(--ink-3)" strokeWidth={0.4} />
        <rect x={sb} y={sb} width={Lf} height={Wf} fill="var(--surface-2)" stroke="var(--ink-2)" strokeWidth={0.6} />
        <rect x={sb + ring} y={sb + ring} width={C.insideLengthM} height={C.insideWidthM} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={0.3} />
        {blocks.map((b) => (
          <g key={b.n}>
            <rect x={b.x} y={b.y} width={Lc} height={Wc} fill="var(--src-building)" fillOpacity={0.75} stroke="var(--ink)" strokeWidth={0.4} />
            <text x={b.x + Lc / 2} y={b.y + Wc / 2 + fs / 3} fontSize={fs} textAnchor="middle" fill="var(--ink)">{b.n}</text>
          </g>
        ))}
        <rect x={sub.x} y={sub.y} width={sub.w} height={sub.h} fill="var(--src-grid)" fillOpacity={0.7} stroke="var(--ink)" strokeWidth={0.4} />
        <text x={0} y={Math.max(H, siteSide) + fs * 1.4} fontSize={fs} fill="var(--ink-2)">Fence {f0(Lf)} × {f0(Wf)} m; site needed {f2(model.needHa)} ha{siteSide > 0 ? `; dashed square: the site's ${f2(model.main.siteHa)} ha` : ''}</text>
        <ScaleBar x={span - 120 > 0 ? span - 120 : 0} y={-pad / 2} span={span} />
      </svg>
      <figcaption className="small">The building design's own campus, as the artifact arranges it: equal blocks on a grid, the substation (blue) at the {C.substationSide === 'east' ? 'east end' : 'north side'}, the loop road and fence round them and the setback outside. The site's real shape and the run's own site layout are on the "Campus layout" view; the dashed square only compares the areas.</figcaption>
    </figure>
  );
}

// ---- Tables ----------------------------------------------------------------------------------------------------

function ScheduleTable({ caption, rows, total, id, perMW = 'm² per MW IT', ha = false }) {
  return (
    <table className="bd-table" id={id}>
      <caption>{caption}</caption>
      <thead><tr><th scope="col">Part</th><th scope="col" className="num">m²</th>{ha ? <th scope="col" className="num">ha</th> : null}<th scope="col" className="num">{perMW}</th><th scope="col" className="num">Share</th></tr></thead>
      <tbody>
        {rows.map((r) => <tr key={r.key}><th scope="row">{r.label}</th><td className="num">{f0(r.m2)}</td>{ha ? <td className="num">{f2(r.ha)}</td> : null}<td className="num">{f0(r.m2PerMW)}</td><td className="num">{pct(r.share)}</td></tr>)}
      </tbody>
      {total ? <tfoot><tr><th scope="row">{total.label}</th><td className="num">{f0(total.m2)}</td>{ha ? <td className="num">{f2(total.ha)}</td> : null}<td className="num">{f0(total.m2PerMW)}</td><td className="num">{pct(total.share)}</td></tr></tfoot> : null}
    </table>
  );
}

function Checks({ checks }) {
  return (
    <ul className="plain bd-checks" aria-label="Checks of the building design">
      {checks.map((c, i) => <li key={i} className={`bd-check bd-${c.level}`}><span className="bd-mark" aria-hidden="true">{CHECK_MARK[c.level]}</span> <span className="sr-only">{c.level}: </span>{c.text}</li>)}
    </ul>
  );
}

function KV({ rows }) {
  return <dl className="bd-kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

function PlantView({ model }) {
  const b = model.block, g = b.generators, hr = b.heatRejection, fu = b.fuel, C = model.campus, P = model.P;
  const red = { P10: 'one spare per ten', N1: 'N+1', N2: 'N+2', DR: 'distributed, 4 make 3', N2N: '2N' }[P.redundancy] || P.redundancy;
  return (
    <div className="bd-plant">
      <h4>Checks</h4>
      <Checks checks={model.checks} />
      <p className="small">Each check is a flag, never a limit: nothing is hidden, moved or resized (brief §2, principle 5).</p>
      <div className="bd-kv-grid">
        <section aria-labelledby="bd-gen-h"><h4 id="bd-gen-h">Standby generators, per building</h4>
          <KV rows={[['Peak facility load', `${f1(g.peakMW)} MW (IT × ${P.facFactor})`], ['Sets', `${g.sets} × ${f2(g.setMWe)} MWe (${g.needed} needed + ${g.spare} spare, ${red})`], ['Installed', `${f1(g.installedMWe)} MWe, ${f2(g.mwePerMWIT)} MWe per MW IT`], ['Yards', `${g.twoYards ? 'two, on both long faces' : 'one, on the north face'}; ${Math.max(g.north.rows, g.south.rows)} row${Math.max(g.north.rows, g.south.rows) === 1 ? '' : 's'}; ${g.levels} level${g.levels === 1 ? '' : 's'}`], ['Yard area', `${f0(g.yardAreaM2)} m²`], ['Transformers', g.transformers === 'yard' ? 'pads in the yard' : 'indoors'], ['Flues', `${f1(g.flueHeightM)} m`]]} />
        </section>
        <section aria-labelledby="bd-hr-h"><h4 id="bd-hr-h">Heat rejection, per building</h4>
          <KV rows={[['Installed', `${f1(hr.installedMW)} MW (IT × ${P.coolRatio})`], ['Units', `${hr.units} of ${f2(hr.unitMW)} MW`], ['On the roof', `${hr.onRoof} (roof holds ${hr.roofCapacity}; ${pct(hr.roofShare)} of the usable roof)`], ['On the ground', hr.onGround ? `${hr.onGround}, ${f0(hr.groundAreaM2)} m²` : 'none']]} />
        </section>
        <section aria-labelledby="bd-fuel-h"><h4 id="bd-fuel-h">Fuel and extras, per building</h4>
          <KV rows={[['Belly tanks', `${f0(fu.bellyM3PerSet)} m³ per set (${P.bellyH} h)`], ['Bulk fuel', fu.bulkM3 > 0 ? `${f0(fu.bulkM3)} m³ for ${fu.bulkHours} h; tank farm ${f0(fu.tankFarmM2)} m²` : 'none beyond the belly tanks'], ['Tanker stand', `${f0(fu.tankerStandM2)} m²`], ['Sprinklers and pump house', `${f0(P.sprinkler)} m²`], ['Parking', `${b.parking.spaces} spaces, ${f0(b.parking.areaM2)} m²`]]} />
        </section>
        <section aria-labelledby="bd-sub-h"><h4 id="bd-sub-h">Substation, for the campus</h4>
          <KV rows={[['Grid import', `${f0(C.importMVA)} MVA (${model.main.campusMW.toLocaleString('en-GB')} MW IT × ${P.importRatio})`], ['Type', `${P.subType === 'AIS' ? 'air-insulated (AIS)' : 'gas-insulated (GIS)'}, ${C.substation.text}`], ['Area', `${f2(C.substation.ha)} ha${C.substation.stations > 1 ? ` in ${C.substation.stations} stations` : ''}`]]} />
        </section>
      </div>
    </div>
  );
}

function CompareTool({ model, run }) {
  const lead = run && run.options && run.options.length ? run.options.reduce((a, b) => (a.rank < b.rank ? a : b)) : null;
  const sf = lead && lead.siteFit && !lead.siteFit.skipped ? lead.siteFit : null;
  const b = model.block;
  const rows = [
    ['Site needed for the campus', `${f2(model.needHa)} ha`, `${f2(model.toolTodayHa)} ha`, 'The artifact’s reading of today’s rules: 733 m² of building and 68 m² of standby yard per MW IT, the substation (GIS 0.4 ha, AIS 1.2 ha), a 10 m setback, 15 % held back, a square site.'],
    ['Building and yards per MW IT', `${f0(b.block.buildingAndYardsM2 / model.P.itMW)} m²`, '801 m²', 'Today: 733 m² of building (1.5 kW/m², gross-up 2.2, 2 storeys) and 68 m² of yard (T1’s leader).'],
    ['Buildings', `${model.campus.buildings} × ${f1(model.campus.mwEach)} MW IT, ${f0(b.building.lengthM)} × ${f0(b.building.depthM)} m, ${b.building.storeys} storeys`, 'one block per phase, sized by the site layout', 'Both read the phases of the main inputs.'],
    ['Substation', `${f2(model.campus.substation.ha)} ha (${model.P.subType})`, model.P.subType === 'AIS' ? '1.2 ha' : '0.4 ha', 'Today’s figure at 110 to 150 kV.'],
  ];
  return (
    <div className="bd-compare">
      <table className="bd-table" id="bd-compare-t">
        <caption>The building design against today's tool</caption>
        <thead><tr><th scope="col">Figure</th><th scope="col">Building design</th><th scope="col">Today's tool</th><th scope="col">Note</th></tr></thead>
        <tbody>{rows.map(([k, a, t, n]) => <tr key={k}><th scope="row">{k}</th><td>{a}</td><td>{t}</td><td className="small">{n}</td></tr>)}</tbody>
      </table>
      <p className="small">{sf ? `The run's own site layout of the leader (#${lead.rank}) takes ${f2(sf.landTakeHa ?? (sf.landTakeM2 || 0) / 1e4)} ha on the site; it sets the land for ground solar and the site-fit statuses, as before.` : 'The run’s own site layout (the "Campus layout" view) sets the land for ground solar and the site-fit statuses, as before.'} The building design changes no result: the costs, the ranking and the PDF do not read it (OPEN-QUESTIONS 296).</p>
    </div>
  );
}

// ---- The designed buildings on the site plan (owner, 2026-12-14; OPEN-QUESTIONS 303 (1) and 307) -------------------

const ONSITE_PARTS = [['building', 'Building (data halls)'], ['diesel', 'Generator yard'], ['cooling', 'Heat rejection on the ground'], ['fuel', 'Parking, fuel and extras'], ['grid', 'Campus substation']];

// The supporting infrastructure of one option (the leader unless another is chosen) round the designed campus (owner,
// 2026-12-19: "Make the site tab support infrastructure adapt to what the best option rank is and automatically create it
// during the run"; OPEN-QUESTIONS 350): its plant on the land the fenced campus leaves, the engines in yards, as the
// "Site in 3D" view places them with the campus as one block; its standby sets in the building design's yards; the
// drainage ponds. The leader's comes with the run. Space planning only.
function OnSite({ model, site, picture = null, planEdit = null, plant = null, run = null, design = null, nInputs = null }) {
  const pl0 = useMemo(() => placeCampusOnSite(site, model), [site, model]);
  const picked = plant && plant.option ? plant.option : null, fit = plant ? plant.fit : null;
  const option = useMemo(() => { const o = picked && picked.light && run ? rebuildOption(run, picked) : picked; return o && fit && o.siteFit !== fit ? { ...o, siteFit: fit } : o; }, [picked, run, fit]);
  const key = useMemo(() => (option && site ? sceneKey({ site, nInputs, design, optionId: option.id, fitStatus: option.siteFit ? option.siteFit.status : '', engines: 'yards', layout: 'campus' }) : null), [site, nInputs, design, option]);
  const fromRun = !!(key && madeScene(run, key));
  const scene = useMemo(() => (!option || !pl0 || !plant || !plant.nRun ? null : madeScene(run, key) || sceneOf({ site, model, option, nInputs: plant.nRun, engines: 'yards', layout: 'campus' })), [run, key, site, model, option, pl0, plant && plant.nRun]); // eslint-disable-line react-hooks/exhaustive-deps
  const pl = useMemo(() => (scene ? plantOnPlan(pl0, scene, site, { model, option, standby: standbyOf(model, option) }) : pl0), [pl0, scene, site, model, option]);
  // The plan takes in the fence, the site picture (OPEN-QUESTIONS 310) and any plant drawn beside the site, however far they reach.
  const ext = useMemo(() => (pl ? widenExtent(planExtent(site), [...pl.outlines[0].xy, ...(picture ? picture.corners : []), ...(pl.extraXY || [])]) : null), [site, pl, picture]);
  const editing = !!(planEdit && planEdit.editing);
  if (!site) return <p className="small">The site plan needs a site boundary or an area.</p>;
  if (!pl) return <p className="small">The building design could not be placed on the site.</p>;
  const n = pl.buildings.length;
  const parts = new Set(pl.pieces.map((p) => p.source));
  const plantSrc = [...new Set((pl.plant || []).map((q) => q.source))];
  const off = pl.plantOff || 0;
  const byBuilding = new Map();
  for (const p of pl.flagged) {
    const k = p.building == null ? 'Campus substation' : `Building ${p.building}`;
    const list = byBuilding.get(k) || new Set();
    const placedRule = p.outsideShare > 0 ? 'partly outside the buildable area' : null;
    if (placedRule) list.add(`${p.kind === 'building' ? 'the building' : p.kind === 'yard' ? 'a generator yard' : p.kind === 'hr' ? 'the heat rejection yard' : p.kind === 'west' ? 'the parking, fuel and extras zone' : 'the substation'} ${placedRule}`);
    if (p.soft) list.add(`${p.kind === 'building' ? 'the building' : 'a part'} on a soft exclusion`);
    if (p.overHeight) list.add(`the building above the ${p.heightLimitM} m height limit`);
    byBuilding.set(k, list);
  }
  const label = `Site plan with the building design: ${n} building${n === 1 ? '' : 's'} of ${f1(model.campus.mwEach)} MW IT and the campus substation inside a fence of ${f0(pl.lengthM)} by ${f0(pl.widthM)} m; ${pl.fits ? 'it fits inside the buildable area' : `it does not fit: about ${f2(pl.outsideHa)} ha lies outside the buildable area`}${scene ? `; the plant of option #${option.rank}: ${pl.plant.length} compounds${off ? `, ${off} with no room on the site, drawn beside it` : ', all on the site'}` : ''}.`;
  const phases = model.main.buildings;
  return (
    <div className="bd-onsite" data-from-run={fromRun ? 'yes' : 'no'}>
      {option ? (
        <label className="small site-pick">Supporting infrastructure of{' '}
          <select id="onsite-option" value={option.id} onChange={(e) => plant.setOptionId(e.target.value)} title={`#${option.rank} ${option.name}`}>{plant.optionList}</select>
        </label>
      ) : <p className="note" id="bd-onsite-noplant">No run yet, so only the building design is drawn. Run the simulation to add the leader's supporting infrastructure (grid substation, generation, batteries, fuel and gas).</p>}
      {scene ? (
        <p className={`bd-fit ${off ? 'bad' : 'ok'}`} id="bd-onsite-plant">
          <span aria-hidden="true">{off ? '▲ ' : '✓ '}</span>
          {option.rank === 1 ? 'The leader' : `Option #${option.rank}`}'s supporting infrastructure: {pl.plant.length} compound{pl.plant.length === 1 ? '' : 's'} round the campus{off ? <>, <strong>{off} with no room on the site</strong>, drawn beside it and flagged (never resized)</> : ', all on the site'}; its standby sets stand in the building design's yards.{option.rank === 1 ? ' Laid out by the run, after the ranking.' : ''}
        </p>
      ) : null}
      <p className={`bd-fit ${pl.fits ? 'ok' : 'bad'}`} id="bd-onsite-fit">
        <span aria-hidden="true">{pl.fits ? '✓ ' : '✕ '}</span>
        {pl.fits
          ? <>The fenced campus, {f0(pl.lengthM)} × {f0(pl.widthM)} m, <strong>fits inside the site's buildable area</strong> (inside the setbacks and clear of hard exclusions).</>
          : <>The fenced campus, {f0(pl.lengthM)} × {f0(pl.widthM)} m, <strong>does not fit inside the site's buildable area</strong>: about {f2(pl.outsideHa)} ha of it lies outside. It is drawn where most of it is on buildable land, with every building shown (a flag, not a limit).</>}
      </p>
      {pl.road && pl.road.widthM > 0 ? <p className="small" id="bd-onsite-road">A {f1(pl.road.widthM)} m road runs round every face of each building, {f1(pl.road.clearM)} m clear of it; the generator yards and the parking zone sit outside the road (the owner's rule; the inputs "Road round each building" and "Clear strip" under Campus).</p> : null}
      <p className="small">Turned {pl.alongLongSide ? 'along' : 'across'} the site's long side{pl.mirrored.x || pl.mirrored.y ? ' and mirrored' : ''} so that the substation sits nearest the grid POC, about {f0(pl.subPocM)} m from it{pl.pocIsDefault ? ' (the POC is still the default point; place it on the "Campus layout" view)' : ''}. The building design needs {f2(model.needHa)} ha in all, with its landscaping, drainage and corridors, against the site's {f2(model.main.siteHa)} ha.</p>
      {byBuilding.size ? (
        <ul className="bd-onsite-flags">
          {[...byBuilding.entries()].map(([k, set]) => <li key={k}><span aria-hidden="true">▲ </span>{k}: {[...set].join('; ')}.</li>)}
        </ul>
      ) : null}
      {/* While the outline or the picture's scale is being drawn, the buildings step aside so the picture shows. */}
      <SitePlan site={site} res={editing ? null : pl.res} outlines={editing ? [] : pl.outlines} underlays={editing ? [] : pl.roadShapes} extent={ext} layers={{ rings: false, edges: false }}
        picture={picture} mode={planEdit ? planEdit.mode : 'view'} draft={planEdit ? planEdit.draft : []} onAddPoint={planEdit ? planEdit.onAddPoint : undefined}
        onFinish={planEdit ? planEdit.onFinish : undefined} onCancel={planEdit ? planEdit.onCancel : undefined} onUndo={planEdit ? planEdit.onUndo : undefined}
        svgId="bd-site-plan" label={editing ? 'Site plan with the site picture: drawing' : label} describeId="bd-site-plan-desc" />
      <p id="bd-site-plan-desc" className="note">Arrow keys move between the buildings and their parts; the focused or hovered part shows its size. North up. The site, its setbacks, exclusions and points are the main inputs'; the buildings are the building design's (the inputs on the left).</p>
      <div className="sp-legend" role="group" aria-label="Plan legend">
        {ONSITE_PARTS.filter(([s]) => parts.has(s)).map(([s, l]) => <span key={s}><SourceSwatch src={s} /> {l}</span>)}
        {plantSrc.filter((s) => !parts.has(s) || s === 'grid').map((s) => <span key={`p-${s}`}><SourceSwatch src={s} /> {s === 'grid' ? 'Grid substation' : SOURCE_LABEL[s] || s} ({option ? `#${option.rank}` : 'option'})</span>)}
        {pl.scene && (pl.scene.ponds || []).length ? <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="1" y="1" width="16" height="11" className="sp-pond" /></svg> Drainage ponds</span> : null}
        <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="1" y="1" width="16" height="11" className="sp-fence" /></svg> Fence</span>
        <span><svg className="sw-svg" width="18" height="13" aria-hidden="true" focusable="false"><rect x="1" y="1" width="16" height="11" className="sp-road-ring" /></svg> Roads{pl.road && pl.road.widthM > 0 ? ` (${f1(pl.road.widthM)} m round each building, ${f1(pl.road.clearM)} m clear of its faces)` : ''}</span>
      </div>
      <table className="bd-table" id="bd-onsite-t">
        <caption>The buildings on the site</caption>
        <thead><tr><th scope="col">Building</th><th scope="col" className="num">MW IT</th><th scope="col">Phase date</th><th scope="col">On buildable land</th></tr></thead>
        <tbody>
          {pl.buildings.map((b) => {
            const ph = phases[b.building - 1];
            const all = pl.pieces.filter((p) => p.building === b.building);
            const out = all.some((p) => p.outsideShare > 0);
            return <tr key={b.building}><th scope="row">{b.building}</th><td className="num">{f1(model.campus.mwEach)}</td><td>{ph && ph.date ? ph.date : '—'}</td><td>{out ? <><span aria-hidden="true">▲ </span>Partly outside</> : <><span aria-hidden="true">✓ </span>Yes</>}</td></tr>;
          })}
        </tbody>
      </table>
      {pl.scene ? <Site3DNotes scene={pl.scene} tableId="bd-onsite-plant-t" caption={`What is drawn, against option #${option.rank}`} plan /> : null}
      <p className="small">Space planning only: this drawing changes no cost, score, rank or PDF page. The run's own layout of each option (the "Campus layout" view) still sets the land for ground solar and the site-fit statuses (OPEN-QUESTIONS 296).</p>
    </div>
  );
}

// ---- The designer ---------------------------------------------------------------------------------------------

export default function BuildingDesigner({ inputs, nInputs, update, view, run = null, siteAreaHa = null, site = null, picture = null, planEdit = null, plant = null }) {
  // Memoised on what the model reads (Sonnet review N-11 (a), 2026-12-18): the designer's own inputs, and the phases
  // and site area of the main inputs (campusFromMain). Before, any input change rebuilt it, so each tick of the site
  // picture's fade slider placed the campus on the site again (up to 300 ms on a small site).
  const design = useMemo(() => siteDesignOf(inputs), [inputs.siteDesign]); // eslint-disable-line react-hooks/exhaustive-deps
  const mainKey = JSON.stringify(campusFromMain(nInputs, siteAreaHa));
  const model = useMemo(() => designerModel(nInputs, design, siteAreaHa), [mainKey, design]); // eslint-disable-line react-hooks/exhaustive-deps
  const title = DESIGN_VIEWS.find(([k]) => k === view)[1];
  return (
    <div className="bd" data-view={view}>
      <div className="bd-columns">
        <DesignerInputs model={model} design={design} update={update} />
        <div className="bd-main">
          <h3 id="bd-view-h">{title}: {model.type === 'ai' ? 'AI, liquid-cooled' : 'cloud, air-cooled'} buildings</h3>
          {!model.ok ? (
            <div className="bd-errors" role="alert">
              <p>The building design needs {Object.keys(model.errors).length === 1 ? 'one input' : `${Object.keys(model.errors).length} inputs`} corrected:</p>
              <ul>{Object.entries(model.errors).map(([k, m]) => <li key={k}>{(BUILDING_INPUTS.find((p) => p.key === k) || { label: k }).label}: {m}</li>)}</ul>
            </div>
          ) : view === 'onsite' ? <OnSite model={model} site={site} picture={picture} planEdit={planEdit} plant={plant} run={run} design={design} nInputs={nInputs} />
          : view === 'building' ? (
            <>
              <p className="bd-tiles">
                <span><strong>{model.campus.buildings}</strong> building{model.campus.buildings === 1 ? '' : 's'} of {f1(model.campus.mwEach)} MW IT</span>
                <span><strong>{f0(model.block.building.lengthM)} × {f0(model.block.building.depthM)} m</strong>, {model.block.building.storeys} storeys, {f1(model.block.building.topOfRoofPlantM)} m high</span>
                <span><strong>{model.block.halls.count}</strong> halls of {f1(model.block.halls.hallMW)} MW{model.block.halls.across === 2 ? ', two across' : ''}</span>
                <span><strong>{f2(model.needHa)} ha</strong> needed, site {f2(model.main.siteHa)} ha</span>
              </p>
              <div className="bd-drawings">
                <Building3D model={model} />
                <BuildingPlan model={model} />
              </div>
            </>
          ) : view === 'schedule' ? (
            <>
              <ScheduleTable id="bd-block-t" caption={`One block: ${f1(model.block.itMW)} MW IT`} rows={model.schedule.parts} total={model.schedule.total} />
              <ScheduleTable id="bd-floor-t" caption="Inside the building" rows={model.schedule.inside} total={model.schedule.grossFloor} />
              <ScheduleTable id="bd-campus-t" caption={`The campus: ${model.campus.buildings} × ${f1(model.campus.mwEach)} MW IT`} rows={model.campusSchedule.rows} total={model.campusSchedule.total} perMW="m² per MW IT" ha />
              <CampusPlan model={model} />
            </>
          ) : view === 'plant' ? <PlantView model={model} /> : <CompareTool model={model} run={run} />}
        </div>
      </div>
    </div>
  );
}
