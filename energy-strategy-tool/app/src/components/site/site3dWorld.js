import * as THREE from 'three';
import { MAT, CAR_MAT } from './siteScene.js';
import { LAND_MAT } from './siteLandscape.js';
import { geometryOf, grain, SURFACE_OF } from './site3dShapes.js';

// What stands in the site's 3D picture, made once for each scene (Site3D.jsx has the controls and the camera). The
// frame's u, v and up become three.js X, -Z and Y. The order in which things are added to the world is the order in
// which they are drawn, so keep it. `extra` collects what has to be given back to the graphics card at the end.

const COLOURS = { ...MAT, ...CAR_MAT, ...LAND_MAT, mesh: 0x3b444a, white: 0xffffff, whiteFlat: 0xffffff };
export const HAZE = 0xd3dee4;
// Whether something stands on the site in that month.
export const shownAt = (o, month) => (o.from == null || month >= o.from) && (o.to == null || month < o.to);
// A colour as written on the screen, as light.
const paint = (hex) => new THREE.Color(hex).convertSRGBToLinear();
// A phone: a smaller shadow picture and plainer trees.
export const onPhone = () => Math.min(window.screen ? window.screen.width : 1000, window.screen ? window.screen.height : 1000) < 700;
// Materials of flat surfaces, which cast no shadow.
const FLAT = new Set(['grass', 'campus', 'concrete', 'gravel', 'asphalt', 'paving', 'line', 'pad', 'water', 'bank', 'mark', 'dash', 'dashS', 'kerb', 'path', 'verge', 'road', 'securityFence', 'meadow', 'bed']);
// Drawn greenery, hidden while the engineer's satellite picture is the ground: the picture has its own.
const GREEN = new Set(['grass', 'campus', 'meadow', 'bed', 'verge', 'leaf', 'reed', 'hedge', 'tree', 'tree2', 'trunk']);
// The scene's middle and its longer side.
export const extentOf = (E) => ({ span: Math.max(E.x1 - E.x0, E.y1 - E.y0), cx: (E.x0 + E.x1) / 2, cy: (E.y0 + E.y1) / 2 });

export function addLights(world, small) {
  world.add(new THREE.HemisphereLight(paint(0xdde8f4), paint(0x8b8a78), 0.6));
  const sun = new THREE.DirectionalLight(paint(0xfff5e6), 1.05);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.35;
  world.add(sun);
  world.add(sun.target);
  return sun;
}

// The shapes and materials, each made the first time it is asked for and shared after that.
export function sharedKit(small) {
  const geos = {}, mats = {};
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
  const dispose = () => { Object.values(geos).forEach((g) => g.dispose()); Object.values(mats).forEach((m) => m.dispose()); };
  return { geo, mat, dispose };
}

// Every part of the scene. Parts of one shape, material, layer and period are drawn together (instancing), which keeps
// tens of thousands of parts light. Gives the groups.
export function addParts(world, scene, { geo, mat }, small) {
  const meshes = [];
  const parts = [...scene.parts, ...(scene.land || []), ...(scene.around ? scene.around.parts : [])];
  // Plain painted surfaces share one white material and carry their colour with each part, so fewer groups are drawn.
  const plain = (m) => !(SURFACE_OF[m] || ['mesh', 'water', 'glass', 'reed'].includes(m)), stuff = (m) => (plain(m) ? (FLAT.has(m) ? 'whiteFlat' : 'white') : m);
  const groups = new Map();
  const shapeOf = (p) => (p.s === 'cyl' && Math.max(p.dx, p.dy) < 2.8 ? 'post' : p.s), tint = new THREE.Color();
  parts.forEach((p) => { const k = `${shapeOf(p)}|${stuff(p.m)}|${p.l}|${p.from}|${p.to}|${GREEN.has(p.m) ? 'g' : ''}`; const g = groups.get(k); if (g) g.push(p); else groups.set(k, [p]); });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  groups.forEach((ps) => {
    const p0 = ps[0], mesh = new THREE.InstancedMesh(geo(shapeOf(p0)), mat(stuff(p0.m)), ps.length);
    ps.forEach((p, i) => {
      pos.set(p.x, p.z + p.dz / 2, -p.y);
      Q.setFromAxisAngle(up, p.a || 0);
      scl.set(Math.max(p.dx, 0.01), Math.max(p.dz, 0.01), Math.max(p.dy, 0.01));
      M.compose(pos, Q, scl);
      mesh.setMatrixAt(i, M);
      const c = p.c ?? (plain(p.m) ? COLOURS[p.m] ?? 0xcccccc : null);
      if (c != null) mesh.setColorAt(i, tint.setHex(c).convertSRGBToLinear());
    });
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false;
    mesh.castShadow = !FLAT.has(p0.m) && p0.m !== 'mesh' && p0.m !== 'reed' && !(small && p0.l === 'around'); mesh.receiveShadow = p0.m !== 'mesh';
    mesh.userData = { layer: p0.l, veg: GREEN.has(p0.m), from: p0.from, to: p0.to, items: ps.map((p) => p.i), named: ps.some((p) => p.i >= 0) };
    world.add(mesh); meshes.push(mesh);
  });
  return meshes;
}

// The grass far round the site. Gives its mesh.
export function addGround(world, scene, extra) {
  const { span, cx, cy } = extentOf(scene.extent);
  const field = new THREE.PlaneGeometry(span * 14, span * 14); extra.push(field);
  const fm = grain(new THREE.MeshLambertMaterial({ color: paint(0x97a47a) }), 'grass'); extra.push(fm);
  const fieldMesh = new THREE.Mesh(field, fm); fieldMesh.rotation.x = -Math.PI / 2; fieldMesh.position.set(cx, -1, -cy); fieldMesh.receiveShadow = true; world.add(fieldMesh);
  return fieldMesh;
}

// The fields round the site, as one shape: two triangles each, with their colour and the way their rows run.
export function addFields(world, scene, extra) {
  if (!scene.around || !scene.around.fields.length) return null;
  const { cx, cy } = extentOf(scene.extent);
  const P = [], N = [], C = [], W = [], fc = new THREE.Color();
  for (const f of scene.around.fields) {
    fc.setHex(f.c).convertSRGBToLinear();
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, y] = f.q[i];
      P.push(x, -0.6, -y);
      N.push(0, 1, 0);
      C.push(fc.r, fc.g, fc.b);
      W.push(-(x - cx) * Math.sin(f.dir) + (y - cy) * Math.cos(f.dir), f.rows);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('row', new THREE.Float32BufferAttribute(W, 2));
  extra.push(g);
  const m = grain(new THREE.MeshLambertMaterial({ vertexColors: true }), 'field'); extra.push(m);
  const patch = new THREE.Mesh(g, m);
  patch.receiveShadow = true;
  patch.frustumCulled = false;
  patch.userData = { layer: 'around', from: null, to: null, items: [], named: false };
  world.add(patch);
  return patch;
}

// The sky: a pale horizon, bluer above, always round the camera.
export function addSky(world, extra) {
  const dome = new THREE.SphereGeometry(1, 24, 12),
    dm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { low: { value: new THREE.Color(HAZE) }, high: { value: new THREE.Color(0x7fa6c6) } }, vertexShader: 'varying float vUp; void main() { vUp = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 low, high; varying float vUp; void main() { gl_FragColor = vec4(mix(low, high, pow(clamp(vUp * 1.5, 0.0, 1.0), 0.6)), 1.0); }' });
  extra.push(dome, dm);
  const sky = new THREE.Mesh(dome, dm); sky.renderOrder = -10; sky.frustumCulled = false; world.add(sky);
  return sky;
}

// The site's own ground, and its red line. Gives the ground, and the lines, whose width follows the distance.
export function addSite(world, scene, { mat }, extra) {
  const shape = new THREE.Shape(scene.boundary.map(([u, v]) => new THREE.Vector2(u, v))), sg = new THREE.ShapeGeometry(shape); extra.push(sg);
  const siteMesh = new THREE.Mesh(sg, mat('grass')); siteMesh.rotation.x = -Math.PI / 2; siteMesh.receiveShadow = true; world.add(siteMesh);
  const rm = new THREE.MeshBasicMaterial({ color: paint(0xd0342c), toneMapped: false, fog: false }); extra.push(rm);
  const red = [];
  scene.boundary.forEach((a, i) => {
    const b = scene.boundary[(i + 1) % scene.boundary.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      g = new THREE.BoxGeometry(L + 1, 0.5, 1);
    extra.push(g);
    const l = new THREE.Mesh(g, rm);
    l.position.set((a[0] + b[0]) / 2, 0.25, -(a[1] + b[1]) / 2);
    l.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]);
    world.add(l);
    red.push(l);
  });
  return { red, siteMesh };
}

// The engineer's picture as the ground (owner, 2026-12-22): shown unlit, so its colours stay as uploaded, with the
// buildings' shadows on a clear sheet just above it. A plain dark ground runs on past its edges. field: the shape of the
// ground far round the site. Gives what to show with the picture, and the function that loads it; ready is called then.
export function addPicture(world, scene, picture, renderer, field, extra, ready) {
  const { cx, cy } = extentOf(scene.extent);
  const [nw, ne, se, sw] = picture.uv, at = (q) => [q[0], -0.12, -q[1]], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([nw, sw, ne, ne, sw, se].flatMap(at), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 0], 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
  const tx = new THREE.Texture(), img = new Image();
  tx.encoding = THREE.sRGBEncoding; tx.anisotropy = renderer.capabilities.getMaxAnisotropy();
  img.onload = () => { tx.image = img; tx.needsUpdate = true; ready(); };
  const pm = new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide, transparent: picture.opacity < 1, opacity: picture.opacity, toneMapped: false, fog: false });
  const under = new THREE.MeshBasicMaterial({ color: paint(0x2c332c), toneMapped: false }), sm = new THREE.ShadowMaterial({ opacity: 0.38, depthWrite: false });
  extra.push(g, tx, pm, under, sm);
  const flat = new THREE.Mesh(g, pm), shadows = new THREE.Mesh(g, sm), base = new THREE.Mesh(field, under);
  shadows.position.y = 0.05; shadows.receiveShadow = true; base.rotation.x = -Math.PI / 2; base.position.set(cx, -1, -cy);
  const meshes = [base, flat, shadows];
  meshes.forEach((m) => world.add(m));
  return { meshes, load: () => { img.src = picture.src; } };
}

// Soft shade on the ground close to buildings and tall plant: their outlines, blurred, on one sheet over the site. It is
// drawn again when the month changes what stands there: this gives the function that draws it for a month and layers.
export function groundShade(world, scene, extra) {
  const E = scene.extent, { span, cx, cy } = extentOf(E);
  const tall = scene.parts.filter((p) => p.z < 1.5 && p.z + p.dz > 2.4 && p.dx * p.dy > 9 && !p.a && p.m !== 'mesh'),
    side = 1024, pad = 30, sheet = document.createElement('canvas'), tiny = document.createElement('canvas');
  const k = side / (span + 2 * pad), w = Math.max(1, Math.round((E.x1 - E.x0 + 2 * pad) * k)),
    h = Math.max(1, Math.round((E.y1 - E.y0 + 2 * pad) * k));
  sheet.width = w;
  sheet.height = h;
  tiny.width = Math.ceil(w / 5);
  tiny.height = Math.ceil(h / 5);
  const tx = new THREE.CanvasTexture(sheet), g = new THREE.PlaneGeometry(E.x1 - E.x0 + 2 * pad, E.y1 - E.y0 + 2 * pad),
    m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  extra.push(tx, g, m);
  const mesh = new THREE.Mesh(g, m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(cx, 0.24, -cy);
  mesh.renderOrder = 1;
  world.add(mesh);
  return (s) => {
    const a = tiny.getContext('2d'), b = sheet.getContext('2d');
    if (!a || !b) return;
    a.clearRect(0, 0, tiny.width, tiny.height);
    a.fillStyle = 'rgba(24,30,34,0.62)';
    const q = k / 5;
    for (const p of tall) {
      if (s.layers[p.l] && shownAt(p, s.month)) {
        a.fillRect((p.x - p.dx / 2 - 2.5 - E.x0 + pad) * q, (E.y1 + pad - p.y - p.dy / 2 - 2.5) * q, (p.dx + 5) * q, (p.dy + 5) * q);
      }
    }
    b.clearRect(0, 0, w, h);
    b.imageSmoothingEnabled = true;
    b.imageSmoothingQuality = 'high';
    b.globalAlpha = 0.25;
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.drawImage(tiny, i * 2.5, j * 2.5, w, h);
    tx.needsUpdate = true;
  };
}

// The camera that shows a rectangle whole and centred (its corners, and 25 m above them), for this shape of window.
export function fitCamera(camera, rect, elDeg, azDeg) {
  const th = (azDeg * Math.PI) / 180, el = (elDeg * Math.PI) / 180, t = Math.tan((camera.fov * Math.PI) / 360), asp = camera.aspect;
  const pts = [[rect.x0, rect.y0], [rect.x1, rect.y0], [rect.x1, rect.y1], [rect.x0, rect.y1]].flatMap(([x, y]) => [[x, y, 0], [x, y, 25]]);
  let x = (rect.x0 + rect.x1) / 2, y = (rect.y0 + rect.y1) / 2, d = Math.hypot(rect.x1 - rect.x0, rect.y1 - rect.y0) * 2;
  for (let k = 0; k < 14; k++) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [px, py, pz] of pts) {
      const side = (px - x) * Math.cos(th) - (py - y) * Math.sin(th),
        ahead = (px - x) * Math.sin(th) + (py - y) * Math.cos(th),
        w = Math.max(d * 0.1, d + ahead * Math.cos(el) - pz * Math.sin(el)), nx = side / (w * t * asp),
        ny = (ahead * Math.sin(el) + pz * Math.cos(el)) / (w * t);
      x0 = Math.min(x0, nx);
      x1 = Math.max(x1, nx);
      y0 = Math.min(y0, ny);
      y1 = Math.max(y1, ny);
    }
    const sx = ((x0 + x1) / 2) * d * t * asp, sy = (((y0 + y1) / 2) * d * t) / Math.max(0.3, Math.sin(el));
    x += sx * Math.cos(th) + sy * Math.sin(th); y += -sx * Math.sin(th) + sy * Math.cos(th); d *= Math.max((x1 - x0) / 1.9, (y1 - y0) / 1.86);
  }
  return { x, y, d };
}

// Labels: names over the picture, the nearest first, dropped where two would overlap.
export function placeLabels(box, host, scene, camera, s) {
  const W = host.clientWidth, H = host.clientHeight;
  const kids = box.children, used = [], q = new THREE.Vector3(), order = [];
  scene.labels.forEach((l, i) => {
    q.set(l.x, l.z, -l.y).project(camera);
    order.push({ i, x: ((q.x + 1) / 2) * W, y: ((1 - q.y) / 2) * H, z: q.z, show: s.layers.labels && s.layers[l.layer] !== false && shownAt(l, s.month) && q.z < 1 });
  });
  order.sort((a, b) => (scene.labels[a.i].kind === 'building' ? 1 : 0) - (scene.labels[b.i].kind === 'building' ? 1 : 0) || a.z - b.z);
  for (const o of order) {
    const k = kids[o.i]; if (!k) continue; const w = 12 + scene.labels[o.i].text.length * 6.6, h = 20, r = { x0: o.x - w / 2, x1: o.x + w / 2, y0: o.y - h, y1: o.y };
    const ok = o.show && r.x0 > 0 && r.x1 < W && r.y0 > 0 && r.y1 < H && !used.some((u) => u.x0 < r.x1 && u.x1 > r.x0 && u.y0 < r.y1 && u.y1 > r.y0);
    k.style.display = ok ? '' : 'none'; if (ok) { used.push(r); k.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px) translate(-50%, -100%)`; }
  }
}
