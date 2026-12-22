import * as THREE from 'three';
import { BLOBS } from './siteLandscape.js';

// The shapes and surfaces of the site's 3D picture (Site3D.jsx). Each part is one of these shapes, made one unit in size
// and stretched to the part; the large surfaces get a grain.

// Joins triangle lists into one shape; each piece gives its shade (0 dark to 1 light) from the height of a corner.
function joined(pieces) {
  const pos = [], nor = [], col = [];
  for (const [g0, shade] of pieces) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(...shade(p.getY(i))); }
    if (g !== g0) g.dispose(); g0.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
// A lumpy crown: a ball with its corners pushed in and out, w wide and from y0 to y1 of the tree's height.
function crown(w, y0, y1, dx = 0, dz = 0, lump = 0.22, seed = 1, fine = 1) {
  const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i),
      k = 1 - lump * (0.5 + 0.5 * Math.sin(x * 5.1 + seed) * Math.cos(z * 4.3 - seed) + 0.3 * Math.sin(y * 6 + seed * 2));
    p.setXYZ(i, dx + (x * k * w) / 2, (y0 + y1) / 2 + (y * k * (y1 - y0)) / 2, dz + (z * k * w) / 2);
  }
  return g;
}
const leafy = (y) => { const v = 0.5 + 0.62 * Math.max(0, Math.min(1, y + 0.5)); return [v, v, v]; }, bark = () => [0.32, 0.27, 0.24];
const trunk = (d, h) => { const g = new THREE.CylinderGeometry(d / 2, d / 2, h, 5, 1, true); g.translate(0, h / 2 - 0.5, 0); return g; };
const upright = (shape) => { const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(0, -0.5, 0); return g; };

// fine: 1, or 0 on a phone, where tree crowns have a quarter of the faces.
export function geometryOf(shape, fine = 1) {
  if (shape === 'oak') return joined([[crown(0.92, -0.28, 0.5, 0, 0, 0.24, 1, fine), leafy], [crown(0.6, -0.24, 0.26, 0.22, 0.12, 0.2, 4, 0), leafy], [trunk(0.07, 0.4), bark]]);
  if (shape === 'ash') return joined([[crown(1, -0.26, 0.5, 0, 0, 0.26, 2.4, fine), leafy], [trunk(0.06, 0.4), bark]]);
  if (shape === 'fir') {
    const cone = (d, y0, y1) => {
      const g = new THREE.CylinderGeometry(0.02, d / 2, y1 - y0, 7, 1, true);
      g.translate(0, (y0 + y1) / 2, 0);
      return g;
    };
    return joined([[cone(1, -0.4, 0.1), leafy], [cone(0.72, -0.12, 0.34), leafy], [cone(0.44, 0.14, 0.5), leafy], [trunk(0.09, 0.15), bark]]);
  }
  if (shape === 'shrub') return joined([[crown(1, -0.7, 0.5, 0, 0, 0.25, 3, 0), leafy]]);
  // a tuft of five blades
  if (shape === 'reed') {
    return joined([[0, 0, 1], [0.24, 0.1, 0.8], [-0.2, 0.2, 0.9], [-0.12, -0.26, 0.75], [0.2, -0.22, 0.85]].map(([x, z, h]) => {
      const g = new THREE.CylinderGeometry(0, 0.13, h, 3, 1, true);
      g.rotateZ(-x * 0.7);
      g.rotateX(z * 0.7);
      g.translate(x, h / 2 - 0.5, z);
      return [g, leafy];
    }));
  }
  if (shape.startsWith('blob')) return upright(new THREE.Shape(BLOBS[Number(shape[4])].map(([x, y]) => new THREE.Vector2(x, y))));
  if (shape === 'fillet') { const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.absarc(0.5, 0.5, 1, -Math.PI / 2, -Math.PI, true); s.lineTo(-0.5, -0.5); return upright(s); }
  if (shape === 'gable') {
    const s = new THREE.Shape([[-0.5, -0.5], [0.5, -0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y))),
      g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
    g.translate(0, 0, -0.5);
    g.rotateY(Math.PI / 2);
    return g;
  }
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
export const SURFACE_OF = { grass: 'grass', meadow: 'grass', bed: 'gravel', water: 'water', verge: 'grass', bank: 'grass', campus: 'campus', asphalt: 'asphalt', road: 'asphalt', paving: 'asphalt', gravel: 'gravel', pad: 'gravel', path: 'gravel', concrete: 'concrete', roofing: 'roofing', hedge: 'hedge', leaf: 'leaf', dash: 'dash', dashS: 'dashS', securityFence: 'fence' };
export function grain(m, kind) {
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
