import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { MAT, CAR_MAT, LAYERS_3D, ARRANGEMENTS } from './siteScene.js';

// The whole site in 3D (owner, 2026-12-15). siteScene.js works out every part; this file only draws them, with the
// three.js already bundled for the building view (0.128.0, MIT), so nothing is loaded from the internet. Parts of one
// shape, material, layer and period are drawn together (instancing), which keeps tens of thousands of parts light.

const COLOURS = { ...MAT, ...CAR_MAT, mesh: 0x3b444a };
const pad2 = (n) => String(n).padStart(2, '0');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Calendar month of a programme month: worked out from the first phase's date and its planned month.
export function monthDate(m, first) {
  if (!first || !first.date || first.month == null) return null;
  const [y, mo] = String(first.date).split('-').map(Number); if (!y || !mo) return null;
  const t = y * 12 + (mo - 1) + (m - first.month); return `${MONTHS[((t % 12) + 12) % 12]} ${Math.floor(t / 12)}`;
}

function geometryOf(shape) {
  if (shape === 'box') return new THREE.BoxGeometry(1, 1, 1);
  if (shape === 'cyl') return new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
  if (shape === 'post') return new THREE.CylinderGeometry(0.5, 0.5, 1, 8); // flues, fans, insulators: plain enough at their size
  if (shape === 'cone') return new THREE.CylinderGeometry(0, 0.5, 1, 7);
  const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 10); // lying: along u (x) or along v (z)
  if (shape === 'tubeU') g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2);
  return g;
}

const shownAt = (o, month) => (o.from == null || month >= o.from) && (o.to == null || month < o.to);

export default function Site3D({ scene, first = null, height = 560, idPrefix = 'site3d' }) {
  const last = scene.months.length ? scene.months[scene.months.length - 1] : 0;
  const [month, setMonth] = useState(last);
  const [layers, setLayers] = useState(() => Object.fromEntries(LAYERS_3D.map(([k]) => [k, true])));
  const [tip, setTip] = useState(null);
  const [noWebGL, setNoWebGL] = useState(false);
  const [viewKey, setViewKey] = useState('all');
  const hostRef = useRef(null), labelRef = useRef(null), northRef = useRef(null);
  const V = useRef(null), state = useRef({ month: last, layers });
  const cam = useRef(null);
  state.current = { month, layers };
  useEffect(() => { setMonth(last); }, [last, scene.optionId]);

  // Scene, built once for each set of parts. The frame's u, v and up become three.js X, -Z and Y.
  useEffect(() => {
    const host = hostRef.current; if (!host) return undefined;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (err) { setNoWebGL(true); return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    host.insertBefore(renderer.domElement, host.firstChild);
    const world = new THREE.Scene();
    world.fog = new THREE.Fog(0xdfe8ee, 3200, 9000);
    world.add(new THREE.HemisphereLight(0xeaf2ff, 0x9a9a86, 0.56));
    const sun = new THREE.DirectionalLight(0xfff1d8, 0.58); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; world.add(sun); world.add(sun.target);
    const camera = new THREE.PerspectiveCamera(32, 1, 10, 12000);
    const geos = {}, mats = {}, extra = [], meshes = [];
    const geo = (s) => { if (!geos[s]) geos[s] = geometryOf(s); return geos[s]; };
    const mat = (m) => {
      if (!mats[m]) {
        const color = COLOURS[m] ?? 0xcccccc;
        mats[m] = m === 'mesh' ? new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.17, depthWrite: false })
          : m === 'water' || m === 'glass' ? new THREE.MeshPhongMaterial({ color, shininess: 70, specular: 0x55606a }) : new THREE.MeshLambertMaterial({ color });
      }
      return mats[m];
    };
    const FLAT = new Set(['grass', 'campus', 'concrete', 'gravel', 'asphalt', 'paving', 'line', 'pad', 'water', 'bank']);
    const groups = new Map();
    const shapeOf = (p) => (p.s === 'cyl' && Math.max(p.dx, p.dy) < 2.8 ? 'post' : p.s);
    scene.parts.forEach((p) => { const k = `${shapeOf(p)}|${p.m}|${p.l}|${p.from}|${p.to}`; const g = groups.get(k); if (g) g.push(p); else groups.set(k, [p]); });
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3();
    groups.forEach((ps) => {
      const p0 = ps[0], mesh = new THREE.InstancedMesh(geo(shapeOf(p0)), mat(p0.m), ps.length);
      ps.forEach((p, i) => { pos.set(p.x, p.z + p.dz / 2, -p.y); Q.setFromAxisAngle(up, p.a || 0); scl.set(Math.max(p.dx, 0.01), Math.max(p.dz, 0.01), Math.max(p.dy, 0.01)); M.compose(pos, Q, scl); mesh.setMatrixAt(i, M); });
      mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false;
      mesh.castShadow = !FLAT.has(p0.m) && p0.m !== 'mesh'; mesh.receiveShadow = p0.m !== 'mesh';
      mesh.userData = { layer: p0.l, from: p0.from, to: p0.to, items: ps.map((p) => p.i) };
      world.add(mesh); meshes.push(mesh);
    });
    // The ground, the site and its red line.
    const E = scene.extent, span = Math.max(E.x1 - E.x0, E.y1 - E.y0), cx = (E.x0 + E.x1) / 2, cy = (E.y0 + E.y1) / 2;
    const field = new THREE.PlaneGeometry(span * 12, span * 12); extra.push(field);
    const fm = new THREE.MeshLambertMaterial({ color: 0xc6cbb4 }); extra.push(fm);
    const fieldMesh = new THREE.Mesh(field, fm); fieldMesh.rotation.x = -Math.PI / 2; fieldMesh.position.set(cx, -0.6, -cy); fieldMesh.receiveShadow = true; world.add(fieldMesh);
    const shape = new THREE.Shape(scene.boundary.map(([u, v]) => new THREE.Vector2(u, v))), sg = new THREE.ShapeGeometry(shape); extra.push(sg);
    const siteMesh = new THREE.Mesh(sg, mat('grass')); siteMesh.rotation.x = -Math.PI / 2; siteMesh.receiveShadow = true; world.add(siteMesh);
    const rm = new THREE.MeshBasicMaterial({ color: 0xd0342c }); extra.push(rm);
    const red = [];
    scene.boundary.forEach((a, i) => { const b = scene.boundary[(i + 1) % scene.boundary.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.BoxGeometry(L + 1, 0.5, 1); extra.push(g); const l = new THREE.Mesh(g, rm); l.position.set((a[0] + b[0]) / 2, 0.25, -(a[1] + b[1]) / 2); l.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); world.add(l); red.push(l); });

    const v = { renderer, world, camera, sun, meshes, span, pending: 0 };
    V.current = v;
    if (!cam.current) { const a = scene.views[0]; cam.current = { az: a.az, el: a.el, x: (a.rect.x0 + a.rect.x1) / 2, y: (a.rect.y0 + a.rect.y1) / 2, d: null, rect: a.rect }; }
    // The camera that shows a rectangle whole and centred (its corners, and 25 m above them), for this shape of window.
    const fit = (rect, elDeg, azDeg) => {
      const th = (azDeg * Math.PI) / 180, el = (elDeg * Math.PI) / 180, t = Math.tan((camera.fov * Math.PI) / 360), asp = camera.aspect;
      const pts = [[rect.x0, rect.y0], [rect.x1, rect.y0], [rect.x1, rect.y1], [rect.x0, rect.y1]].flatMap(([x, y]) => [[x, y, 0], [x, y, 25]]);
      let x = (rect.x0 + rect.x1) / 2, y = (rect.y0 + rect.y1) / 2, d = Math.hypot(rect.x1 - rect.x0, rect.y1 - rect.y0) * 2;
      for (let k = 0; k < 14; k++) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const [px, py, pz] of pts) { const side = (px - x) * Math.cos(th) - (py - y) * Math.sin(th), ahead = (px - x) * Math.sin(th) + (py - y) * Math.cos(th), w = Math.max(d * 0.1, d + ahead * Math.cos(el) - pz * Math.sin(el)), nx = side / (w * t * asp), ny = (ahead * Math.sin(el) + pz * Math.cos(el)) / (w * t); x0 = Math.min(x0, nx); x1 = Math.max(x1, nx); y0 = Math.min(y0, ny); y1 = Math.max(y1, ny); }
        const sx = ((x0 + x1) / 2) * d * t * asp, sy = (((y0 + y1) / 2) * d * t) / Math.max(0.3, Math.sin(el));
        x += sx * Math.cos(th) + sy * Math.sin(th); y += -sx * Math.sin(th) + sy * Math.cos(th); d *= Math.max((x1 - x0) / 1.9, (y1 - y0) / 1.86);
      }
      return { x, y, d };
    };
    const draw = () => {
      v.pending = 0;
      const c = cam.current; if (c.d == null) Object.assign(c, fit(c.rect, c.el, c.az));
      const th = (c.az * Math.PI) / 180, el = (c.el * Math.PI) / 180;
      const fx = Math.sin(th), fy = Math.cos(th); // the way the camera looks, on the ground (0: north)
      camera.position.set(c.x - fx * c.d * Math.cos(el), c.d * Math.sin(el), -(c.y - fy * c.d * Math.cos(el)));
      camera.up.set(0, 1, 0); if (c.el > 88) camera.up.set(fx, 0, -fy);
      camera.near = Math.max(1, c.d * 0.04); camera.far = c.d + span * 8; camera.updateProjectionMatrix(); camera.lookAt(c.x, 0, -c.y);
      world.fog.near = c.d + span * 1.2; world.fog.far = c.d + span * 7;
      red.forEach((l) => { l.scale.z = Math.max(0.5, Math.min(5, c.d * 0.0013)); }); // about the same on the screen near and far
      const s = state.current;
      for (const m of meshes) { const u = m.userData; m.visible = !!s.layers[u.layer] && shownAt(u, s.month); }
      // The sun's shadow follows the part of the site in view, so it stays sharp close up.
      const half = Math.min(span * 0.72, c.d * 0.75), key = `${Math.round(c.x)},${Math.round(c.y)},${Math.round(half)},${s.month},${JSON.stringify(s.layers)}`;
      if (key !== v.shadowKey) {
        v.shadowKey = key; sun.target.position.set(c.x, 0, -c.y); sun.position.set(c.x + half * 1.1, half * 1.7, -c.y + half * 0.9);
        const o = sun.shadow.camera; o.left = -half * 1.25; o.right = half * 1.25; o.top = half * 1.25; o.bottom = -half * 1.25; o.near = 1; o.far = half * 5; o.updateProjectionMatrix(); sun.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(world, camera);
      // Labels: names over the picture, the nearest first, dropped where two would overlap.
      const box = labelRef.current, W = host.clientWidth, H = host.clientHeight;
      if (box) {
        const kids = box.children, used = [], q = new THREE.Vector3(), order = [];
        scene.labels.forEach((l, i) => { q.set(l.x, l.z, -l.y).project(camera); order.push({ i, x: ((q.x + 1) / 2) * W, y: ((1 - q.y) / 2) * H, z: q.z, show: s.layers.labels && s.layers[l.layer] !== false && shownAt(l, s.month) && q.z < 1 }); });
        order.sort((a, b) => (scene.labels[a.i].kind === 'building' ? 1 : 0) - (scene.labels[b.i].kind === 'building' ? 1 : 0) || a.z - b.z);
        for (const o of order) {
          const k = kids[o.i]; if (!k) continue; const w = 12 + scene.labels[o.i].text.length * 6.6, h = 20, r = { x0: o.x - w / 2, x1: o.x + w / 2, y0: o.y - h, y1: o.y };
          const ok = o.show && r.x0 > 0 && r.x1 < W && r.y0 > 0 && r.y1 < H && !used.some((u) => u.x0 < r.x1 && u.x1 > r.x0 && u.y0 < r.y1 && u.y1 > r.y0);
          k.style.display = ok ? '' : 'none'; if (ok) { used.push(r); k.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px) translate(-50%, -100%)`; }
        }
      }
      if (northRef.current) northRef.current.style.transform = `rotate(${-c.az + (scene.frameAngle * 180) / Math.PI}deg)`;
    };
    v.fit = fit; v.draw = () => { if (!v.pending) v.pending = requestAnimationFrame(draw); }; v.drawNow = draw;
    const resize = () => { const w = host.clientWidth || 600, h = host.clientHeight || 400, c = cam.current, auto = c && c.rect; renderer.setSize(w, h, false); const cv = renderer.domElement; cv.style.width = '100%'; cv.style.height = '100%'; camera.aspect = w / Math.max(1, h); if (auto) c.d = null; v.draw(); };
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(resize); ro.observe(host); } else window.addEventListener('resize', resize);
    resize();
    // The wheel zooms only once the picture is in use (clicked or focused), so it never traps a scrolling page.
    const wheel = (e) => { if (document.activeElement !== host) return; e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.0012)); };
    host.addEventListener('wheel', wheel, { passive: false });
    return () => {
      if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
      host.removeEventListener('wheel', wheel); if (v.pending) cancelAnimationFrame(v.pending); if (v.anim) cancelAnimationFrame(v.anim);
      meshes.forEach((m) => m.dispose && m.dispose()); Object.values(geos).forEach((g) => g.dispose()); Object.values(mats).forEach((m) => m.dispose()); extra.forEach((x) => x.dispose());
      // Give the WebGL context back at once, as the building view does (Sonnet review N-9, 2026-12-18): a browser keeps
      // only about 16 contexts, dropping the oldest with a warning.
      renderer.dispose(); renderer.forceContextLoss(); if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement); V.current = null;
    };
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (V.current) V.current.draw(); }, [month, layers]);

  const limit = () => { const c = cam.current, E = scene.extent, m = 200; c.el = Math.max(6, Math.min(89, c.el)); c.d = Math.max(35, Math.min(scene.extent ? V.current.span * 4 : 8000, c.d)); c.x = Math.max(E.x0 - m, Math.min(E.x1 + m, c.x)); c.y = Math.max(E.y0 - m, Math.min(E.y1 + m, c.y)); };
  const change = (fn) => { const v = V.current, c = cam.current; if (!v || !c) return; if (c.d == null) Object.assign(c, v.fit(c.rect, c.el, c.az)); fn(c); c.rect = null; limit(); setViewKey(null); v.draw(); };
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
    const step = (now) => { const t = ms ? Math.min(1, (now - t0) / ms) : 1, e = t * t * (3 - 2 * t); c.az = a.az + turn * e; c.el = a.el + (b.el - a.el) * e; c.x = a.x + (b.x - a.x) * e; c.y = a.y + (b.y - a.y) * e; c.d = a.d * (b.d / a.d) ** e; c.rect = t >= 1 ? w.rect : null; v.drawNow(); v.anim = t < 1 ? requestAnimationFrame(step) : 0; };
    step(ms ? t0 : t0 + 1);
  };
  const shownAtAny = (w) => !['plant'].includes(w.key) || month >= last;

  // Pointer: drag turns, Shift or the right button moves, two fingers zoom and move; resting on a part names it.
  const ptr = useRef(new Map()), moved = useRef(false), hoverT = useRef(0);
  const pick = (e) => {
    const v = V.current; if (!v) return; const r = hostRef.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((x / r.width) * 2 - 1, 1 - (y / r.height) * 2), v.camera);
    const hits = ray.intersectObjects(v.meshes.filter((m) => m.visible && m.material !== undefined && !m.material.transparent), false), h = hits.find((q) => q.object.userData.items[q.instanceId] >= 0);
    if (!h) { setTip(null); return; }
    const it = scene.items[h.object.userData.items[h.instanceId]]; setTip({ x: Math.min(x, r.width - 250), y, it });
  };
  const onDown = (e) => { hostRef.current.focus({ preventScroll: true }); hostRef.current.setPointerCapture?.(e.pointerId); ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = false; };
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
    const k = e.key, f = { ArrowLeft: () => (e.shiftKey ? moveBy(-0.06, 0) : turnBy(-10)), ArrowRight: () => (e.shiftKey ? moveBy(0.06, 0) : turnBy(10)), ArrowUp: () => (e.shiftKey ? moveBy(0, 0.06) : turnBy(0, 5)), ArrowDown: () => (e.shiftKey ? moveBy(0, -0.06) : turnBy(0, -5)), '+': () => zoomBy(1 / 1.25), '=': () => zoomBy(1 / 1.25), '-': () => zoomBy(1.25), Home: () => goTo(scene.views[0]) }[k];
    if (f) { e.preventDefault(); f(); }
  };

  const buildingsOn = scene.items.filter((i) => i.kind === 'building' && shownAt(i, month)).length, mw = scene.plant.filter((c) => shownAt(c, month)).reduce((s, c) => s + (c.mw || 0), 0);
  const date = monthDate(month, first), n = scene.buildings.length;
  const label = `3D picture of the whole site in month ${month}: ${buildingsOn} of ${n} buildings${mw ? `, ${Math.round(mw).toLocaleString('en-GB')} MW of plant on site` : ''}. Arrow keys turn it, Shift with the arrow keys moves it, plus and minus zoom, Home shows the whole site. The table below lists what is drawn.`;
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
          <label htmlFor={`${idPrefix}-month`}>Month {month}{date ? ` (${date})` : ''}: {buildingsOn} of {n} buildings{mw ? `, ${Math.round(mw).toLocaleString('en-GB')} MW of engines and other plant` : ''}</label>
          <input id={`${idPrefix}-month`} type="range" min={0} max={last} step={1} value={month} onChange={(e) => setMonth(Number(e.target.value))} list={`${idPrefix}-marks`} />
          <datalist id={`${idPrefix}-marks`}>{scene.months.map((m) => <option key={m} value={m} />)}</datalist>
          <div className="s3-months" role="group" aria-label="Months when something changes">{scene.months.map((m) => <button key={m} type="button" className="chip-btn" aria-pressed={m === month} onClick={() => setMonth(m)}>{m}</button>)}</div>
        </div>
      ) : null}
      <fieldset className="s3-layers"><legend>Show</legend>{LAYERS_3D.map(([k, l]) => <label key={k}><input type="checkbox" checked={layers[k]} onChange={(e) => setLayers({ ...layers, [k]: e.target.checked })} /> {l}</label>)}</fieldset>
      <p className="small">Drag to turn. Shift and drag, or the right button, to move. Click the picture, then use the wheel to zoom. On a touch screen, one finger turns it and two fingers zoom and move it. Point at anything, or tap it, to see what it is.</p>
    </div>
  );
}

// What is drawn against the option, what to know about it, and where each arrangement comes from.
// tableId, caption: the table's id and caption; plan: on the "Buildings on the site" plan (OPEN-QUESTIONS 350), not the picture.
export function Site3DNotes({ scene, tableId = 's3-table', caption = 'What is drawn, against the option', plan = false }) {
  const arrs = [...new Set((scene.enginesBeside ? ['engineStrip'] : []).concat(scene.compounds.map((c) => c.arr).concat(scene.items.filter((i) => i.arr).map((i) => i.arr))))].filter((k) => ARRANGEMENTS[k]);
  return (
    <div className="s3-notes">
      <ul className="s3-list">{scene.notes.map((n, i) => <li key={i} className={n.level === 'flag' ? 's3-flagged' : ''}><span aria-hidden="true">{n.level === 'flag' ? '▲ ' : '· '}</span>{n.text}</li>)}</ul>
      <table className="bd-table" id={tableId}>
        <caption>{caption}</caption>
        <thead><tr><th scope="col">Item</th><th scope="col">Drawn</th><th scope="col">The option</th><th scope="col">Arranged as</th></tr></thead>
        <tbody>{scene.rows.map((r) => <tr key={r.what}><th scope="row">{r.what}</th><td><span aria-hidden="true">{r.ok ? '✓ ' : '▲ '}</span>{r.drawn}{r.ok ? '' : ' (short)'}</td><td>{r.option}</td><td>{r.basis}</td></tr>)}</tbody>
      </table>
      <details className="bd-src"><summary>Where the arrangements come from ({arrs.length})</summary>
        {arrs.map((k) => { const a = ARRANGEMENTS[k]; return <p key={k}><strong>{a.title}</strong> · {a.basis === 'measured' ? 'measured by Claude from the planning drawing, 2026-12-15; not independently checked' : a.basis === 'stated' ? 'stated in the document, read 2026-12-15; not independently checked' : 'judgement'}. {a.text}{a.doc ? ` ${a.doc}.` : ''}</p>; })}
      </details>
      {plan ? null : <p className="small">Space planning only: this picture changes no cost, score, rank or PDF page. The buildings are the building design's; the plant is the option's. Sizes of single items (a silencer, a window) are for show.</p>}
    </div>
  );
}
