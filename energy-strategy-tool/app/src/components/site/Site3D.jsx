import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { MAT, CAR_MAT, LAYERS_3D, ARRANGEMENTS } from './siteScene.js';
import { LAND_MAT, BLOBS } from './siteLandscape.js';

// The whole site in 3D (owner, 2026-12-15). siteScene.js works out every part; this file only draws them, with the
// three.js already bundled for the building view (0.128.0, MIT), so nothing is loaded from the internet. Parts of one
// shape, material, layer and period are drawn together (instancing), which keeps tens of thousands of parts light.

const COLOURS = { ...MAT, ...CAR_MAT, ...LAND_MAT, mesh: 0x3b444a, white: 0xffffff, whiteFlat: 0xffffff };
// The scene's own layers, and the land outside the red line (for show only).
const LAYERS = [...LAYERS_3D, ['around', 'Surroundings (for show)']];
const HAZE = 0xd3dee4;
// Drawn greenery, hidden while the engineer's satellite picture is the ground: the picture has its own.
const GREEN = new Set(['grass', 'campus', 'meadow', 'bed', 'verge', 'leaf', 'reed', 'hedge', 'tree', 'tree2', 'trunk']);
const pad2 = (n) => String(n).padStart(2, '0');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Calendar month of a programme month: worked out from the first phase's date and its planned month.
export function monthDate(m, first) {
  if (!first || !first.date || first.month == null) return null;
  const [y, mo] = String(first.date).split('-').map(Number); if (!y || !mo) return null;
  const t = y * 12 + (mo - 1) + (m - first.month); return `${MONTHS[((t % 12) + 12) % 12]} ${Math.floor(t / 12)}`;
}

// Joins triangle lists into one shape; each piece gives its shade (0 dark to 1 light) from the height of a corner.
function joined(pieces) {
  const pos = [], nor = [], col = [];
  for (const [g0, shade] of pieces) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(...shade(p.getY(i))); }
    if (g !== g0) g.dispose(); g0.dispose();
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out;
}
// A lumpy crown: a ball with its corners pushed in and out, w wide and from y0 to y1 of the tree's height.
function crown(w, y0, y1, dx = 0, dz = 0, lump = 0.22, seed = 1, fine = 1) {
  const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 - lump * (0.5 + 0.5 * Math.sin(x * 5.1 + seed) * Math.cos(z * 4.3 - seed) + 0.3 * Math.sin(y * 6 + seed * 2)); p.setXYZ(i, dx + (x * k * w) / 2, (y0 + y1) / 2 + (y * k * (y1 - y0)) / 2, dz + (z * k * w) / 2); }
  return g;
}
const leafy = (y) => { const v = 0.5 + 0.62 * Math.max(0, Math.min(1, y + 0.5)); return [v, v, v]; }, bark = () => [0.32, 0.27, 0.24];
const trunk = (d, h) => { const g = new THREE.CylinderGeometry(d / 2, d / 2, h, 5, 1, true); g.translate(0, h / 2 - 0.5, 0); return g; };
const upright = (shape) => { const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(0, -0.5, 0); return g; };

// fine: 1, or 0 on a phone, where tree crowns have a quarter of the faces.
function geometryOf(shape, fine = 1) {
  if (shape === 'oak') return joined([[crown(0.92, -0.28, 0.5, 0, 0, 0.24, 1, fine), leafy], [crown(0.6, -0.24, 0.26, 0.22, 0.12, 0.2, 4, 0), leafy], [trunk(0.07, 0.4), bark]]);
  if (shape === 'ash') return joined([[crown(1, -0.26, 0.5, 0, 0, 0.26, 2.4, fine), leafy], [trunk(0.06, 0.4), bark]]);
  if (shape === 'fir') { const cone = (d, y0, y1) => { const g = new THREE.CylinderGeometry(0.02, d / 2, y1 - y0, 7, 1, true); g.translate(0, (y0 + y1) / 2, 0); return g; }; return joined([[cone(1, -0.4, 0.1), leafy], [cone(0.72, -0.12, 0.34), leafy], [cone(0.44, 0.14, 0.5), leafy], [trunk(0.09, 0.15), bark]]); }
  if (shape === 'shrub') return joined([[crown(1, -0.7, 0.5, 0, 0, 0.25, 3, 0), leafy]]);
  if (shape === 'reed') return joined([[0, 0, 1], [0.24, 0.1, 0.8], [-0.2, 0.2, 0.9], [-0.12, -0.26, 0.75], [0.2, -0.22, 0.85]].map(([x, z, h]) => { const g = new THREE.CylinderGeometry(0, 0.13, h, 3, 1, true); g.rotateZ(-x * 0.7); g.rotateX(z * 0.7); g.translate(x, h / 2 - 0.5, z); return [g, leafy]; })); // a tuft of five blades
  if (shape.startsWith('blob')) return upright(new THREE.Shape(BLOBS[Number(shape[4])].map(([x, y]) => new THREE.Vector2(x, y))));
  if (shape === 'fillet') { const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.absarc(0.5, 0.5, 1, -Math.PI / 2, -Math.PI, true); s.lineTo(-0.5, -0.5); return upright(s); }
  if (shape === 'gable') { const s = new THREE.Shape([[-0.5, -0.5], [0.5, -0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2); return g; }
  if (shape === 'box') return new THREE.BoxGeometry(1, 1, 1);
  if (shape === 'cyl') return new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
  if (shape === 'post') return new THREE.CylinderGeometry(0.5, 0.5, 1, 8); // flues, fans, insulators: plain enough at their size
  if (shape === 'cone') return new THREE.CylinderGeometry(0, 0.5, 1, 7);
  const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 10); // lying: along u (x) or along v (z)
  if (shape === 'tubeU') g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2);
  return g;
}

// Large surfaces get a fine grain worked out from the place on the ground, so they are not one flat colour. The grain
// fades where it would be smaller than a dot on the screen. Nothing is loaded: it is all sums in the drawing program.
const GRAIN = `
varying vec3 vPlace;
float h21(vec2 p) { p = fract(p * vec2(0.1234, 0.3417)); p += dot(p, p + 23.45); return fract(p.x * p.y * 91.7); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const SURFACE = {
  grass: 'float a = vn(q / 46.0), b = vn(q / 9.0 + 7.0), c = vn(q / 1.3); k *= mix(vec3(0.87, 0.92, 0.86), vec3(1.13, 1.06, 1.0), a * 0.65 + b * 0.35); k *= 1.0 + (c - 0.5) * 0.2 * near(1.3);',
  campus: 'float a = vn(q / 30.0), c = vn(q / 0.9); k *= 0.95 + 0.1 * a + (c - 0.5) * 0.16 * near(0.9); k *= 1.0 + 0.05 * (step(0.5, fract((q.x + q.y * 0.0) / 6.0)) - 0.5) * near(3.0);',
  field: 'float a = vn(q / 120.0), b = vn(q / 17.0), c = vn(q / 1.7); k *= 0.9 + 0.14 * a + 0.07 * b + (c - 0.5) * 0.22 * near(1.7); float r = fract(vRow.x / 24.0); k *= 1.0 - vRow.y * 0.16 * (smoothstep(0.0, 0.035, r) - smoothstep(0.045, 0.08, r)) * near(1.5); k *= 1.0 - vRow.y * 0.07 * step(0.5, fract(vRow.x / 6.0)) * near(3.0);',
  asphalt: 'float a = vn(q / 14.0), c = vn(q / 0.35); k *= 0.92 + 0.14 * a + (c - 0.5) * 0.22 * near(0.35);',
  gravel: 'float a = vn(q / 11.0), c = vn(q / 0.6); k *= 0.92 + 0.13 * a + (c - 0.5) * 0.3 * near(0.6);',
  concrete: 'float a = vn(q / 8.0); vec2 j = abs(fract(q / 6.0) - 0.5); k *= 0.95 + 0.09 * a; k *= 1.0 - 0.14 * step(0.49, max(j.x, j.y)) * near(0.3);',
  roofing: 'float a = vn(q / 21.0), b = vn(q / 4.0); k *= 0.95 + 0.07 * a + 0.03 * b;',
  water: 'float a = vn(q / 38.0), b = vn(vec2(q.x / 3.0, q.y / 1.1)); k *= 0.88 + 0.2 * a + (b - 0.5) * 0.1 * near(1.1);',
  hedge: 'float a = vn(q / 5.0), b = vn(q / 1.6); k *= 0.72 + 0.35 * a + 0.25 * b * near(1.6);',
  leaf: 'float a = vn(q * 0.9 + vPlace.y); k *= 1.0 + (a - 0.5) * 0.3 * near(1.0);',
  dash: 'if (fract((q.x + q.y) / 9.0) > 0.45) discard;',
  dashS: 'if (fract((q.x + q.y) / 1.5) > 0.6) discard;',
  fence: 'float p = abs(fract((q.x + q.y) / 3.0) - 0.5); alpha = mix(0.3, 0.95, step(0.475, p) * near(0.2)); alpha = max(alpha, 0.9 * step(2.68, vPlace.y));',
};
const SURFACE_OF = { grass: 'grass', meadow: 'grass', bed: 'gravel', water: 'water', verge: 'grass', bank: 'grass', campus: 'campus', asphalt: 'asphalt', road: 'asphalt', paving: 'asphalt', gravel: 'gravel', pad: 'gravel', path: 'gravel', concrete: 'concrete', roofing: 'roofing', hedge: 'hedge', leaf: 'leaf', dash: 'dash', dashS: 'dashS', securityFence: 'fence' };
function grain(m, kind) {
  m.extensions = { derivatives: true };
  m.onBeforeCompile = (sh) => {
    const row = kind === 'field';
    sh.vertexShader = `varying vec3 vPlace;\n${row ? 'attribute vec2 row; varying vec2 vRow;\n' : ''}${sh.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 place = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        place = instanceMatrix * place;
      #endif
      vPlace = (modelMatrix * place).xyz;${row ? ' vRow = row;' : ''}`);
    sh.fragmentShader = `${GRAIN}${row ? 'varying vec2 vRow;\n' : ''}float dotM;\nfloat near(float s) { return 1.0 - smoothstep(0.35, 1.1, dotM / s); }\n${sh.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vPlace.xz; dotM = length(fwidth(q)) * 0.75; vec3 k = vec3(1.0); float alpha = diffuseColor.a; ${SURFACE[kind]} diffuseColor.rgb *= k; diffuseColor.a = alpha; }`);
  };
  m.customProgramCacheKey = () => `grain-${kind}`;
  return m;
}

const shownAt = (o, month) => (o.from == null || month >= o.from) && (o.to == null || month < o.to);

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

  // Scene, built once for each set of parts. The frame's u, v and up become three.js X, -Z and Y.
  useEffect(() => {
    const host = hostRef.current; if (!host) return undefined;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (err) { setNoWebGL(true); return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    host.insertBefore(renderer.domElement, host.firstChild);
    const world = new THREE.Scene();
    // Colours are worked with as light and shown through a film-like curve, so sunlit roofs and shaded walls both read.
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72;
    const paint = (hex) => new THREE.Color(hex).convertSRGBToLinear();
    world.fog = new THREE.Fog(HAZE, 3200, 9000);
    world.add(new THREE.HemisphereLight(paint(0xdde8f4), paint(0x8b8a78), 0.6));
    const small = Math.min(window.screen ? window.screen.width : 1000, window.screen ? window.screen.height : 1000) < 700; // a phone: a smaller shadow picture
    const sun = new THREE.DirectionalLight(paint(0xfff5e6), 1.05); sun.castShadow = true; sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; world.add(sun); world.add(sun.target);
    const camera = new THREE.PerspectiveCamera(32, 1, 10, 12000);
    const geos = {}, mats = {}, extra = [], meshes = [];
    const geo = (s) => { if (!geos[s]) geos[s] = geometryOf(s, small ? 0 : 1); return geos[s]; };
    const mat = (m) => {
      if (!mats[m]) {
        const color = paint(COLOURS[m] ?? 0xcccccc), kind = SURFACE_OF[m];
        mats[m] = m === 'mesh' ? new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.17, depthWrite: false })
          : m === 'securityFence' ? grain(new THREE.MeshLambertMaterial({ color, transparent: true, depthWrite: false }), 'fence')
          : m === 'leaf' ? grain(new THREE.MeshLambertMaterial({ color, vertexColors: true }), 'leaf')
          : m === 'reed' ? new THREE.MeshLambertMaterial({ color, vertexColors: true })
          : m === 'water' || m === 'glass' ? new THREE.MeshPhongMaterial({ color, shininess: m === 'water' ? 24 : 70, specular: m === 'water' ? 0x0c1114 : 0x39424a }) : new THREE.MeshLambertMaterial({ color });
        if (kind && !['leaf', 'securityFence'].includes(m)) grain(mats[m], kind);
      }
      return mats[m];
    };
    const FLAT = new Set(['grass', 'campus', 'concrete', 'gravel', 'asphalt', 'paving', 'line', 'pad', 'water', 'bank', 'mark', 'dash', 'dashS', 'kerb', 'path', 'verge', 'road', 'securityFence', 'meadow', 'bed']);
    const parts = [...scene.parts, ...(scene.land || []), ...(scene.around ? scene.around.parts : [])];
    // Plain painted surfaces share one white material and carry their colour with each part, so fewer groups are drawn.
    const plain = (m) => !(SURFACE_OF[m] || ['mesh', 'water', 'glass', 'reed'].includes(m)), stuff = (m) => (plain(m) ? (FLAT.has(m) ? 'whiteFlat' : 'white') : m);
    const groups = new Map();
    const shapeOf = (p) => (p.s === 'cyl' && Math.max(p.dx, p.dy) < 2.8 ? 'post' : p.s), tint = new THREE.Color();
    parts.forEach((p) => { const k = `${shapeOf(p)}|${stuff(p.m)}|${p.l}|${p.from}|${p.to}|${GREEN.has(p.m) ? 'g' : ''}`; const g = groups.get(k); if (g) g.push(p); else groups.set(k, [p]); });
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3();
    groups.forEach((ps) => {
      const p0 = ps[0], mesh = new THREE.InstancedMesh(geo(shapeOf(p0)), mat(stuff(p0.m)), ps.length);
      ps.forEach((p, i) => { pos.set(p.x, p.z + p.dz / 2, -p.y); Q.setFromAxisAngle(up, p.a || 0); scl.set(Math.max(p.dx, 0.01), Math.max(p.dz, 0.01), Math.max(p.dy, 0.01)); M.compose(pos, Q, scl); mesh.setMatrixAt(i, M); const c = p.c ?? (plain(p.m) ? COLOURS[p.m] ?? 0xcccccc : null); if (c != null) mesh.setColorAt(i, tint.setHex(c).convertSRGBToLinear()); });
      mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false;
      mesh.castShadow = !FLAT.has(p0.m) && p0.m !== 'mesh' && p0.m !== 'reed' && !(small && p0.l === 'around'); mesh.receiveShadow = p0.m !== 'mesh';
      mesh.userData = { layer: p0.l, veg: GREEN.has(p0.m), from: p0.from, to: p0.to, items: ps.map((p) => p.i), named: ps.some((p) => p.i >= 0) };
      world.add(mesh); meshes.push(mesh);
    });
    const v = { renderer, world, camera, sun, meshes, span: 0, pending: 0 };
    // The ground, the site and its red line.
    const E = scene.extent, span = Math.max(E.x1 - E.x0, E.y1 - E.y0), cx = (E.x0 + E.x1) / 2, cy = (E.y0 + E.y1) / 2;
    const field = new THREE.PlaneGeometry(span * 14, span * 14); extra.push(field);
    const fm = grain(new THREE.MeshLambertMaterial({ color: paint(0x97a47a) }), 'grass'); extra.push(fm);
    const fieldMesh = new THREE.Mesh(field, fm); fieldMesh.rotation.x = -Math.PI / 2; fieldMesh.position.set(cx, -1, -cy); fieldMesh.receiveShadow = true; world.add(fieldMesh);
    // The fields round the site, as one shape: two triangles each, with their colour and the way their rows run.
    if (scene.around && scene.around.fields.length) {
      const P = [], N = [], C = [], W = [], fc = new THREE.Color();
      for (const f of scene.around.fields) { fc.setHex(f.c).convertSRGBToLinear(); for (const i of [0, 1, 2, 0, 2, 3]) { const [x, y] = f.q[i]; P.push(x, -0.6, -y); N.push(0, 1, 0); C.push(fc.r, fc.g, fc.b); W.push(-(x - cx) * Math.sin(f.dir) + (y - cy) * Math.cos(f.dir), f.rows); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('row', new THREE.Float32BufferAttribute(W, 2)); extra.push(g);
      const m = grain(new THREE.MeshLambertMaterial({ vertexColors: true }), 'field'); extra.push(m);
      const patch = new THREE.Mesh(g, m); patch.receiveShadow = true; patch.frustumCulled = false; patch.userData = { layer: 'around', from: null, to: null, items: [], named: false }; world.add(patch); meshes.push(patch);
    }
    // The sky: a pale horizon, bluer above, always round the camera.
    const dome = new THREE.SphereGeometry(1, 24, 12), dm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { low: { value: new THREE.Color(HAZE) }, high: { value: new THREE.Color(0x7fa6c6) } }, vertexShader: 'varying float vUp; void main() { vUp = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 low, high; varying float vUp; void main() { gl_FragColor = vec4(mix(low, high, pow(clamp(vUp * 1.5, 0.0, 1.0), 0.6)), 1.0); }' }); extra.push(dome, dm);
    const sky = new THREE.Mesh(dome, dm); sky.renderOrder = -10; sky.frustumCulled = false; world.add(sky);
    const shape = new THREE.Shape(scene.boundary.map(([u, v]) => new THREE.Vector2(u, v))), sg = new THREE.ShapeGeometry(shape); extra.push(sg);
    const siteMesh = new THREE.Mesh(sg, mat('grass')); siteMesh.rotation.x = -Math.PI / 2; siteMesh.receiveShadow = true; world.add(siteMesh);
    const rm = new THREE.MeshBasicMaterial({ color: paint(0xd0342c), toneMapped: false, fog: false }); extra.push(rm);
    const red = [];
    scene.boundary.forEach((a, i) => { const b = scene.boundary[(i + 1) % scene.boundary.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.BoxGeometry(L + 1, 0.5, 1); extra.push(g); const l = new THREE.Mesh(g, rm); l.position.set((a[0] + b[0]) / 2, 0.25, -(a[1] + b[1]) / 2); l.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); world.add(l); red.push(l); });

    // The engineer's picture as the ground (owner, 2026-12-22): shown unlit, so its colours stay as uploaded, with the
    // buildings' shadows on a clear sheet just above it. A plain dark ground runs on past its edges.
    const onPicture = [], offPicture = [fieldMesh, siteMesh];
    if (picture) {
      const [nw, ne, se, sw] = picture.uv, at = (q) => [q[0], -0.12, -q[1]], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([nw, sw, ne, ne, sw, se].flatMap(at), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 0], 2));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
      const tx = new THREE.Texture(), img = new Image();
      tx.encoding = THREE.sRGBEncoding; tx.anisotropy = renderer.capabilities.getMaxAnisotropy();
      img.onload = () => { if (V.current !== v) return; tx.image = img; tx.needsUpdate = true; v.draw(); };
      const pm = new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide, transparent: picture.opacity < 1, opacity: picture.opacity, toneMapped: false, fog: false });
      const under = new THREE.MeshBasicMaterial({ color: paint(0x2c332c), toneMapped: false }), sm = new THREE.ShadowMaterial({ opacity: 0.38, depthWrite: false });
      extra.push(g, tx, pm, under, sm);
      const flat = new THREE.Mesh(g, pm), shadows = new THREE.Mesh(g, sm), base = new THREE.Mesh(field, under);
      shadows.position.y = 0.05; shadows.receiveShadow = true; base.rotation.x = -Math.PI / 2; base.position.set(cx, -1, -cy);
      onPicture.push(base, flat, shadows); onPicture.forEach((m) => world.add(m));
      v.load = () => { img.src = picture.src; };
    }
    v.onPicture = onPicture; v.offPicture = offPicture;

    // Soft shade on the ground close to buildings and tall plant: their outlines, blurred, on one sheet over the site. It is
    // drawn again when the month changes what stands there.
    const tall = scene.parts.filter((p) => p.z < 1.5 && p.z + p.dz > 2.4 && p.dx * p.dy > 9 && !p.a && p.m !== 'mesh'), side = 1024, pad = 30, sheet = document.createElement('canvas'), tiny = document.createElement('canvas'); let shade = null;
    { const k = side / (span + 2 * pad), w = Math.max(1, Math.round((E.x1 - E.x0 + 2 * pad) * k)), h = Math.max(1, Math.round((E.y1 - E.y0 + 2 * pad) * k)); sheet.width = w; sheet.height = h; tiny.width = Math.ceil(w / 5); tiny.height = Math.ceil(h / 5);
      const tx = new THREE.CanvasTexture(sheet), g = new THREE.PlaneGeometry(E.x1 - E.x0 + 2 * pad, E.y1 - E.y0 + 2 * pad), m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, fog: false }); extra.push(tx, g, m);
      const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(cx, 0.24, -cy); mesh.renderOrder = 1; world.add(mesh);
      shade = (s) => { const a = tiny.getContext('2d'), b = sheet.getContext('2d'); if (!a || !b) return; a.clearRect(0, 0, tiny.width, tiny.height); a.fillStyle = 'rgba(24,30,34,0.62)'; const q = k / 5; for (const p of tall) if (s.layers[p.l] && shownAt(p, s.month)) a.fillRect((p.x - p.dx / 2 - 2.5 - E.x0 + pad) * q, (E.y1 + pad - p.y - p.dy / 2 - 2.5) * q, (p.dx + 5) * q, (p.dy + 5) * q); b.clearRect(0, 0, w, h); b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high'; b.globalAlpha = 0.25; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.drawImage(tiny, i * 2.5, j * 2.5, w, h); tx.needsUpdate = true; }; }

    v.span = span;
    V.current = v;
    if (v.load) v.load();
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
  }, [scene, picKey]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const hits = ray.intersectObjects(v.meshes.filter((m) => m.visible && m.userData.named && m.material !== undefined && !m.material.transparent), false), h = hits.find((q) => q.object.userData.items[q.instanceId] >= 0);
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

  const nItems = scene.items.filter((i) => i.kind === 'building').length;
  const buildingsOn = scene.items.filter((i) => i.kind === 'building' && shownAt(i, month)).length, mw = scene.plant.filter((c) => shownAt(c, month)).reduce((s, c) => s + (c.mw || 0), 0);
  const date = monthDate(month, first), n = scene.buildings.length;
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
        {arrs.map((k) => { const a = ARRANGEMENTS[k]; return <p key={k}><strong>{a.title}</strong> · {a.basis === 'measured' ? 'measured by Claude from the planning drawing, 2026-12-15; not independently checked' : a.basis === 'stated' ? 'stated in the document, read 2026-12-15; not independently checked' : 'judgement'}. {a.text}{a.doc ? ` ${a.doc}.` : ''}</p>; })}
      </details>
      {plan ? null : <p className="small">Space planning only: this picture changes no cost, score, rank or PDF page. The buildings are the building design's; the plant is {own ? 'the site plan’s own' : 'the option’s'}. Sizes of single items (a silencer, a window) are for show.</p>}
    </div>
  );
}
