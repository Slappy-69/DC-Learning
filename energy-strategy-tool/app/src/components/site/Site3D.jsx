import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { LAYERS_3D, ARRANGEMENTS } from './siteScene.js';
import {
  HAZE, shownAt, onPhone, extentOf, addLights, sharedKit, addParts, addGround, addFields, addSky, addSite, addPicture, groundShade, fitCamera, placeLabels,
} from './site3dWorld.js';

// The whole site in 3D (owner, 2026-12-15). siteScene.js works out every part; this file (the
// controls and the camera) and site3dWorld.js (what stands in the picture) only draw them, with the three.js already
// bundled for the building view (0.128.0, MIT), so nothing is loaded from the internet.

// The scene's own layers, and the land outside the red line (for show only).
const LAYERS = [...LAYERS_3D, ['around', 'Surroundings (for show)']];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Calendar month of a programme month: worked out from the first phase's date and its planned month.
function monthDate(m, first) {
  if (!first || !first.date || first.month == null) return null;
  const [y, mo] = String(first.date).split('-').map(Number); if (!y || !mo) return null;
  const t = y * 12 + (mo - 1) + (m - first.month); return `${MONTHS[((t % 12) + 12) % 12]} ${Math.floor(t / 12)}`;
}

// picture: the site picture as the ground, { src, opacity, uv: its NW, NE, SE and SW corners in the scene's frame }, or null.
export default function Site3D({ scene, first = null, height = 560, idPrefix = 'site3d', picture = null }) {
  const picKey = picture ? `${picture.src.length}|${picture.src.slice(-64)}|${picture.opacity}|${picture.uv.flat().map((q) => q.toFixed(1)).join()}` : '';
  const last = scene.months.length ? scene.months[scene.months.length - 1] : 0;
  const [month, setMonth] = useState(last);
  const [layers, setLayers] = useState(() => Object.fromEntries([...LAYERS, ['picture']].map(([k]) => [k, true])));
  const [tip, setTip] = useState(null);
  const [noWebGL, setNoWebGL] = useState(false);
  const [viewKey, setViewKey] = useState('all');
  const hostRef = useRef(null), labelRef = useRef(null), northRef = useRef(null);
  const V = useRef(null), state = useRef({ month: last, layers });
  const cam = useRef(null);
  state.current = { month, layers };
  useEffect(() => { setMonth(last); }, [last, scene.optionId]);

  // The picture, built once for each set of parts.
  useEffect(() => {
    const host = hostRef.current; if (!host) return undefined;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { setNoWebGL(true); return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    host.insertBefore(renderer.domElement, host.firstChild);
    const world = new THREE.Scene();
    // Colours are worked with as light and shown through a film-like curve, so sunlit roofs and shaded walls both read.
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72;
    world.fog = new THREE.Fog(HAZE, 3200, 9000);
    const small = onPhone(), sun = addLights(world, small), kit = sharedKit(small), extra = [], { span } = extentOf(scene.extent);
    const camera = new THREE.PerspectiveCamera(32, 1, 10, 12000);
    const meshes = addParts(world, scene, kit, small);
    const ground = addGround(world, scene, extra);
    const fields = addFields(world, scene, extra); if (fields) meshes.push(fields);
    const sky = addSky(world, extra), { red, siteMesh } = addSite(world, scene, kit, extra);
    // Shown with the satellite picture as the ground, and without it.
    const v = { renderer, world, camera, sun, meshes, span, pending: 0, onPicture: [], offPicture: [ground, siteMesh] };
    if (picture) {
      const p = addPicture(world, scene, picture, renderer, ground.geometry, extra, () => { if (V.current === v) v.draw(); });
      v.onPicture = p.meshes; v.load = p.load;
    }
    const shade = groundShade(world, scene, extra);
    V.current = v;
    if (v.load) v.load();
    if (!cam.current) { const a = scene.views[0]; cam.current = { az: a.az, el: a.el, x: (a.rect.x0 + a.rect.x1) / 2, y: (a.rect.y0 + a.rect.y1) / 2, d: null, rect: a.rect }; }
    const fit = (rect, el, az) => fitCamera(camera, rect, el, az);
    const draw = () => {
      v.pending = 0;
      const c = cam.current; if (c.d == null) Object.assign(c, fit(c.rect, c.el, c.az));
      const th = (c.az * Math.PI) / 180, el = (c.el * Math.PI) / 180;
      const fx = Math.sin(th), fy = Math.cos(th); // the way the camera looks, on the ground (0: north)
      camera.position.set(c.x - fx * c.d * Math.cos(el), c.d * Math.sin(el), -(c.y - fy * c.d * Math.cos(el)));
      camera.up.set(0, 1, 0); if (c.el > 88) camera.up.set(fx, 0, -fy);
      camera.near = Math.max(1, c.d * 0.04); camera.far = c.d + span * 9; camera.updateProjectionMatrix(); camera.lookAt(c.x, 0, -c.y);
      world.fog.near = c.d + span * 0.35; world.fog.far = c.d + span * 5.5; sky.position.copy(camera.position); sky.scale.setScalar(camera.near * 4);
      red.forEach((l) => { l.scale.z = Math.max(0.5, Math.min(6, c.d * 0.0017)); }); // about the same on the screen near and far
      const s = state.current;
      const onPic = v.onPicture.length > 0 && s.layers.picture;
      v.onPicture.forEach((m) => { m.visible = onPic; }); v.offPicture.forEach((m) => { m.visible = !onPic; });
      for (const m of meshes) { const u = m.userData; m.visible = !!s.layers[u.layer] && shownAt(u, s.month) && !(onPic && (u.veg || u.layer === 'around')); }
      // The sun's shadow follows the part of the site in view, so it stays sharp close up.
      const half = Math.min(span * 0.72, c.d * 0.75), key = `${Math.round(c.x)},${Math.round(c.y)},${Math.round(half)},${s.month},${JSON.stringify(s.layers)}`;
      if (key !== v.shadowKey) {
        const built = `${s.month},${JSON.stringify(s.layers)}`; if (built !== v.shadeKey) { v.shadeKey = built; shade(s); }
        v.shadowKey = key; sun.target.position.set(c.x, 0, -c.y); sun.position.set(c.x + half * 1.15, half * 1.45, -c.y + half * 0.95);
        const o = sun.shadow.camera;
        o.left = -half * 1.25;
        o.right = half * 1.25;
        o.top = half * 1.25;
        o.bottom = -half * 1.25;
        o.near = 1;
        o.far = half * 5;
        o.updateProjectionMatrix();
        sun.shadow.needsUpdate = true;
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(world, camera);
      if (labelRef.current) placeLabels(labelRef.current, host, scene, camera, s);
      if (northRef.current) northRef.current.style.transform = `rotate(${-c.az + (scene.frameAngle * 180) / Math.PI}deg)`;
    };
    v.fit = fit; v.draw = () => { if (!v.pending) v.pending = requestAnimationFrame(draw); }; v.drawNow = draw;
    const resize = () => {
      const w = host.clientWidth || 600, h = host.clientHeight || 400, c = cam.current, auto = c && c.rect;
      renderer.setSize(w, h, false);
      const cv = renderer.domElement;
      cv.style.width = '100%';
      cv.style.height = '100%';
      camera.aspect = w / Math.max(1, h);
      if (auto) c.d = null;
      v.draw();
    };
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(resize); ro.observe(host); } else window.addEventListener('resize', resize);
    resize();
    // The wheel zooms only once the picture is in use (clicked or focused), so it never traps a scrolling page.
    const wheel = (e) => { if (document.activeElement !== host) return; e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.0012)); };
    host.addEventListener('wheel', wheel, { passive: false });
    return () => {
      if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
      host.removeEventListener('wheel', wheel); if (v.pending) cancelAnimationFrame(v.pending); if (v.anim) cancelAnimationFrame(v.anim);
      meshes.forEach((m) => m.dispose && m.dispose()); kit.dispose(); extra.forEach((x) => x.dispose());
      // Give the WebGL context back at once, as the building view does (Sonnet review N-9, 2026-12-18): a browser keeps
      // only about 16 contexts, dropping the oldest with a warning.
      renderer.dispose(); renderer.forceContextLoss(); if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement); V.current = null;
    };
  }, [scene, picKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (V.current) V.current.draw(); }, [month, layers]);

  const limit = () => {
    const c = cam.current, E = scene.extent, m = 200;
    c.el = Math.max(6, Math.min(89, c.el));
    c.d = Math.max(35, Math.min(scene.extent ? V.current.span * 4 : 8000, c.d));
    c.x = Math.max(E.x0 - m, Math.min(E.x1 + m, c.x));
    c.y = Math.max(E.y0 - m, Math.min(E.y1 + m, c.y));
  };
  const change = (fn) => {
    const v = V.current, c = cam.current;
    if (!v || !c) return;
    if (c.d == null) Object.assign(c, v.fit(c.rect, c.el, c.az));
    fn(c);
    c.rect = null;
    limit();
    setViewKey(null);
    v.draw();
  };
  const zoomBy = (k) => change((c) => { c.d *= k; });
  const turnBy = (az, el = 0) => change((c) => { c.az += az; c.el += el; });
  // Moves the point looked at: right and forward, as fractions of the distance.
  const moveBy = (r, f) => change((c) => { const th = (c.az * Math.PI) / 180, k = c.d; c.x += k * (r * Math.cos(th) + f * Math.sin(th)); c.y += k * (-r * Math.sin(th) + f * Math.cos(th)); });
  const goTo = (w) => {
    const v = V.current; setViewKey(w.key); if (w.month != null) setMonth(w.month); else if (!shownAtAny(w)) setMonth(last);
    if (!v) return; const c = cam.current; if (c.d == null) Object.assign(c, v.fit(c.rect, c.el, c.az));
    const a = { ...c }, b = { az: w.az, el: w.el, ...v.fit(w.rect, w.el, w.az) };
    const turn = (((b.az - a.az) % 360) + 540) % 360 - 180; const t0 = performance.now(), ms = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650;
    if (v.anim) cancelAnimationFrame(v.anim);
    const step = (now) => {
      const t = ms ? Math.min(1, (now - t0) / ms) : 1, e = t * t * (3 - 2 * t);
      c.az = a.az + turn * e;
      c.el = a.el + (b.el - a.el) * e;
      c.x = a.x + (b.x - a.x) * e;
      c.y = a.y + (b.y - a.y) * e;
      c.d = a.d * (b.d / a.d) ** e;
      c.rect = t >= 1 ? w.rect : null;
      v.drawNow();
      v.anim = t < 1 ? requestAnimationFrame(step) : 0;
    };
    step(ms ? t0 : t0 + 1);
  };
  const shownAtAny = (w) => !['plant'].includes(w.key) || month >= last;

  // Pointer: drag turns, Shift or the right button moves, two fingers zoom and move; resting on a part names it.
  const ptr = useRef(new Map()), moved = useRef(false), hoverT = useRef(0);
  const pick = (e) => {
    const v = V.current; if (!v) return; const r = hostRef.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((x / r.width) * 2 - 1, 1 - (y / r.height) * 2), v.camera);
    const hits = ray.intersectObjects(v.meshes.filter((m) => m.visible && m.userData.named && m.material !== undefined && !m.material.transparent), false),
      h = hits.find((q) => q.object.userData.items[q.instanceId] >= 0);
    if (!h) { setTip(null); return; }
    const it = scene.items[h.object.userData.items[h.instanceId]]; setTip({ x: Math.min(x, r.width - 250), y, it });
  };
  const onDown = (e) => {
    hostRef.current.focus({ preventScroll: true });
    hostRef.current.setPointerCapture?.(e.pointerId);
    ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
  };
  const onMove = (e) => {
    const p = ptr.current.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') { clearTimeout(hoverT.current); const ev = { clientX: e.clientX, clientY: e.clientY }; hoverT.current = setTimeout(() => pick(ev), 60); } return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.abs(dx) + Math.abs(dy) < 1) return; if (!moved.current) { moved.current = true; setTip(null); }
    if (ptr.current.size === 2) {
      const [o] = [...ptr.current.entries()].filter(([k]) => k !== e.pointerId).map(([, q]) => q), before = Math.hypot(p.x - o.x, p.y - o.y), after = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      if (before > 5 && after > 5) zoomBy(before / after); moveBy(-dx * 0.0006, dy * 0.0006);
    } else if (e.shiftKey || e.buttons === 2) moveBy(-dx * 0.0011, dy * 0.0014); else turnBy(-dx * 0.28, dy * 0.2);
    ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onUp = (e) => { ptr.current.delete(e.pointerId); if (!moved.current) pick(e); };
  const onKey = (e) => {
    const k = e.key,
      f = { ArrowLeft: () => (e.shiftKey ? moveBy(-0.06, 0) : turnBy(-10)), ArrowRight: () => (e.shiftKey ? moveBy(0.06, 0) : turnBy(10)), ArrowUp: () => (e.shiftKey ? moveBy(0, 0.06) : turnBy(0, 5)), ArrowDown: () => (e.shiftKey ? moveBy(0, -0.06) : turnBy(0, -5)), '+': () => zoomBy(1 / 1.25), '=': () => zoomBy(1 / 1.25), '-': () => zoomBy(1.25), Home: () => goTo(scene.views[0]) }[k];
    if (f) { e.preventDefault(); f(); }
  };

  const nItems = scene.items.filter((i) => i.kind === 'building').length;
  const buildingsOn = scene.items.filter((i) => i.kind === 'building' && shownAt(i, month)).length, mw = scene.plant.filter((c) => shownAt(c, month)).reduce((s, c) => s + (c.mw || 0), 0);
  const date = monthDate(month, first);
  const label = `3D picture of the whole site in month ${month}: ${buildingsOn} of ${nItems} buildings${mw ? `, ${Math.round(mw).toLocaleString('en-GB')} MW of plant on site` : ''}. Arrow keys turn it, Shift with the arrow keys moves it, plus and minus zoom, Home shows the whole site. The table below lists what is drawn.`;
  return (
    <div className="s3">
      <div className="s3-bar" role="group" aria-label="3D views">
        {scene.views.map((w) => <button key={w.key} type="button" className="chip-btn" aria-pressed={viewKey === w.key} data-view3d={w.key} onClick={() => goTo(w)}>{w.label}</button>)}
      </div>
      {noWebGL ? <p className="s3-none">This computer cannot draw the 3D picture (WebGL is off or missing). The table below lists what it would show; "Buildings on the site" shows the plan.</p> : (
        <div className="s3-frame" style={{ height }}>
          <div id={idPrefix} ref={hostRef} className="s3-gl" role="application" aria-label={label} tabIndex={0} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={(e) => ptr.current.delete(e.pointerId)} onPointerLeave={() => { clearTimeout(hoverT.current); setTip(null); }} onContextMenu={(e) => e.preventDefault()} onKeyDown={onKey}>
            <div ref={labelRef} className="s3-labels" aria-hidden="true">{scene.labels.map((l, i) => <span key={i} className={`s3-lab s3-${l.kind}`} style={{ display: 'none' }}>{l.text}</span>)}</div>
            <div className="s3-north" aria-hidden="true"><svg ref={northRef} width="34" height="34" viewBox="-17 -17 34 34"><circle r="16" fill="#fff" fillOpacity="0.85" stroke="#39424a" /><path d="M0,-12 L5,8 L0,4 L-5,8 Z" fill="#39424a" /><text y="-4" /></svg><span>N</span></div>
            {tip ? <div className="s3-tip" style={{ left: tip.x + 12, top: Math.max(6, tip.y - 12) }}><strong>{tip.it.name}</strong>{tip.it.lines.map((l, i) => <span key={i}>{l}</span>)}</div> : null}
          </div>
          <div className="s3-zoom" role="group" aria-label="Turn and zoom">
            <button type="button" onClick={() => zoomBy(1 / 1.35)} aria-label="Zoom in">+</button><button type="button" onClick={() => zoomBy(1.35)} aria-label="Zoom out">−</button>
            <button type="button" onClick={() => turnBy(-30)} aria-label="Turn left">↺</button><button type="button" onClick={() => turnBy(30)} aria-label="Turn right">↻</button>
          </div>
        </div>
      )}
      {scene.months.length ? (
        <div className="s3-time">
          <label htmlFor={`${idPrefix}-month`}>Month {month}{date ? ` (${date})` : ''}: {buildingsOn} of {nItems} buildings{mw ? `, ${Math.round(mw).toLocaleString('en-GB')} MW of engines and other plant` : ''}</label>
          <input id={`${idPrefix}-month`} type="range" min={0} max={last} step={1} value={month} onChange={(e) => setMonth(Number(e.target.value))} list={`${idPrefix}-marks`} />
          <datalist id={`${idPrefix}-marks`}>{scene.months.map((m) => <option key={m} value={m} />)}</datalist>
          <div className="s3-months" role="group" aria-label="Months when something changes">{scene.months.map((m) => <button key={m} type="button" className="chip-btn" aria-pressed={m === month} onClick={() => setMonth(m)}>{m}</button>)}</div>
        </div>
      ) : null}
      <fieldset className="s3-layers"><legend>Show</legend>{(picture ? [['picture', 'Satellite picture'], ...LAYERS.filter(([k]) => !(layers.picture && k === 'around'))] : LAYERS).map(([k, l]) => <label key={k}><input type="checkbox" checked={layers[k]} onChange={(e) => setLayers({ ...layers, [k]: e.target.checked })} /> {l}</label>)}</fieldset>
      <p className="small">Drag to turn. Shift and drag, or the right button, to move. Click the picture, then use the wheel to zoom. On a touch screen, one finger turns it and two fingers zoom and move it. Point at anything, or tap it, to see what it is.</p>
    </div>
  );
}

// What is drawn against the option, what to know about it, and where each arrangement comes from.
// tableId, caption: the table's id and caption; plan: on the "Buildings on the site" plan (OPEN-QUESTIONS 350), not the picture.
export function Site3DNotes({ scene, tableId = 's3-table', caption = 'What is drawn, against the option', plan = false, own = false }) {
  const arrs = [...new Set((scene.enginesBeside ? ['engineStrip'] : []).concat(scene.compounds.map((c) => c.arr).concat(scene.items.filter((i) => i.arr).map((i) => i.arr))))].filter((k) => ARRANGEMENTS[k]);
  return (
    <div className="s3-notes">
      <ul className="s3-list">{scene.notes.filter((n) => !(plan && n.only3D)).map((n, i) => <li key={i} className={n.level === 'flag' ? 's3-flagged' : ''}><span aria-hidden="true">{n.level === 'flag' ? '▲ ' : '· '}</span>{n.text}</li>)}</ul>
      <table className="bd-table" id={tableId}>
        <caption>{caption}</caption>
        <thead><tr><th scope="col">Item</th><th scope="col">Drawn</th><th scope="col">{own ? 'The design' : 'The option'}</th><th scope="col">Arranged as</th></tr></thead>
        <tbody>{scene.rows.map((r) => <tr key={r.what}><th scope="row">{r.what}</th><td><span aria-hidden="true">{r.ok ? '✓ ' : '▲ '}</span>{r.drawn}{r.ok ? '' : ' (short)'}</td><td>{r.option}</td><td>{r.basis}</td></tr>)}</tbody>
      </table>
      <details className="bd-src"><summary>Where the arrangements come from ({arrs.length})</summary>
        {arrs.map((k) => {
          const a = ARRANGEMENTS[k];
          return <p key={k}><strong>{a.title}</strong> · {a.basis === 'measured' ? 'measured by Claude from the planning drawing, 2026-12-15; not independently checked' : a.basis === 'stated' ? 'stated in the document, read 2026-12-15; not independently checked' : 'judgement'}. {a.text}{a.doc ? ` ${a.doc}.` : ''}</p>;
        })}
      </details>
      {plan ? null : <p className="small">Space planning only: this picture changes no cost, score, rank or PDF page. The buildings are the building design's; the plant is {own ? 'the site plan’s own' : 'the option’s'}. Sizes of single items (a silencer, a window) are for show.</p>}
    </div>
  );
}
