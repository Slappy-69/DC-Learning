// The site picture (owner, 2026-12-14: "I want to be able to upload a site picture from satellite, from google earth
// and the site to be drawn with a multiple points figure, and the site tab draws automatically and arranges on top of
// it"; OPEN-QUESTIONS 310). A picture the engineer uploads (a satellite view or a Google Earth screenshot) is laid
// under the site plans at a scale the engineer sets, so the site boundary can be traced on it point by point; the
// building design then arranges itself on top.
//
// Kept with the study (inputs.siteImage) and left out of the run (normalizeInputs, computeKeyOf): the picture is a
// drawing aid only. The site boundary traced on it is the ordinary site boundary, which the run does read.
//
// Pure functions: no imports, no drawing (engine/, so the study file can check a picture). The site is the site model (engine/site.js buildSiteModel): xy are local
// metres, x east and y north, and site.toXY / site.toLatLon convert [lat, lon].

export const PICTURE_MAX_PX = 2400; // the longer side after the upload shrinks it (judgement: sharp enough to trace)
export const PICTURE_MAX_CHARS = 12e6; // about 9 MB of picture in a study file at most
const SRC_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);

// A picture record as stored, or null when it is missing or damaged. Only PNG, JPEG or WebP pictures held in the file
// itself are accepted (no links: the Windows program makes no outside request).
export function cleanSitePicture(p) {
  if (!p || typeof p !== 'object') return null;
  if (typeof p.src !== 'string' || p.src.length > PICTURE_MAX_CHARS || !SRC_RE.test(p.src)) return null;
  const w = num(p.w), h = num(p.h), m = num(p.mPerPx);
  const c = Array.isArray(p.centre) && p.centre.length === 2 ? [num(p.centre[0]), num(p.centre[1])] : [null, null];
  if (!(w > 0) || !(h > 0) || !(m > 0) || c[0] == null || c[1] == null || Math.abs(c[0]) > 90 || Math.abs(c[1]) > 180) return null;
  const rot = num(p.rotDeg) ?? 0, op = num(p.opacity);
  return {
    src: p.src, name: typeof p.name === 'string' ? p.name.slice(0, 200) : '',
    w, h, mPerPx: m, centre: c,
    rotDeg: ((rot % 360) + 540) % 360 - 180, // -180 to 180
    opacity: op == null ? 1 : Math.min(1, Math.max(0.1, op)),
    scaleSet: p.scaleSet === true,
  };
}

// A new picture, centred on the site (the boundary's centre, or the map pin while the site is the area rectangle) and
// scaled at first so that it spans 1.6 times the site's longer side. The scale is marked "not set" until the engineer
// sets it (two points a known distance apart, or the width on the ground).
export function newSitePicture(site, { src, w, h, name = '' }) {
  const xs = site.boundary.xy.map((q) => q[0]), ys = site.boundary.xy.map((q) => q[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 50);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return cleanSitePicture({ src, w, h, name, mPerPx: (1.6 * span) / w, centre: site.toLatLon([cx, cy]), rotDeg: 0, opacity: 1, scaleSet: false });
}

// Where the picture lies on the plan: its centre (xy), its size on the ground (m) and its four corners (xy), turned
// clockwise by rotDeg (a picture whose north is not up is turned until it is).
export function pictureOnPlan(site, p) {
  const c = site.toXY(p.centre), wM = p.w * p.mPerPx, hM = p.h * p.mPerPx;
  const t = (p.rotDeg * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t);
  const at = (x, y) => [c[0] + x * cs + y * sn, c[1] - x * sn + y * cs];
  return {
    centre: c, wM, hM, rotDeg: p.rotDeg,
    corners: [at(-wM / 2, hM / 2), at(wM / 2, hM / 2), at(wM / 2, -hM / 2), at(-wM / 2, -hM / 2)], // NW, NE, SE, SW before the turn
  };
}

// The scale from two points clicked on the plan (xy, m at the picture's present scale) and their true distance (m).
// The picture grows or shrinks about its centre.
export function scaleByTwoPoints(p, a, b, distanceM) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!(d > 0) || !(distanceM > 0)) return p;
  return { ...p, mPerPx: (p.mPerPx * distanceM) / d, scaleSet: true };
}

// The scale from the picture's width on the ground (m).
export function scaleByWidth(p, widthM) {
  return widthM > 0 ? { ...p, mPerPx: widthM / p.w, scaleSet: true } : p;
}

// The picture moved on the ground by east and north metres.
export function movePicture(site, p, dE, dN) {
  const c = site.toXY(p.centre);
  return { ...p, centre: site.toLatLon([c[0] + dE, c[1] + dN]) };
}

// The plan's extent widened to take in some points (the picture's corners, the fence): planExtent ignores far points.
export function widenExtent(ext, pts) {
  const e = { ...ext };
  for (const q of pts) { e.x0 = Math.min(e.x0, q[0]); e.x1 = Math.max(e.x1, q[0]); e.y0 = Math.min(e.y0, q[1]); e.y1 = Math.max(e.y1, q[1]); }
  return e;
}
