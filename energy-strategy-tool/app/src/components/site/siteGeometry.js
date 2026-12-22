// Small geometry shared by the drawn site: the scene (siteScene.js and its parts), the roads (roadNet.js) and the landscape
// (siteLandscape.js). Pure: no imports, no page. (campusOnSite.js keeps its own point-in-outline test: it imports nothing.)

// A repeatable number from 0 to 1 for each place (trees, parked cars): the same site always looks the same.
export const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// Whether the point (x, y) is inside the ring.
export const inRing = (ring, x, y) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
};

// Where the ring crosses the height y, from west to east: inside is between the first and the second, and so on.
export const ringCuts = (ring, y) => {
  const xs = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y)) xs.push(((bx - ax) * (y - ay)) / (by - ay) + ax);
  }
  return xs.sort((p, q) => p - q);
};

// The smallest rectangle round a list of rectangles.
export const hullOf = (rects) => rects.reduce(
  (m, r) => ({ x0: Math.min(m.x0, r.x0), y0: Math.min(m.y0, r.y0), x1: Math.max(m.x1, r.x1), y1: Math.max(m.y1, r.y1) }),
  { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
);

// The rectangle with two opposite corners at p and q.
export const rectOf = (p, q) => ({ x0: Math.min(p[0], q[0]), y0: Math.min(p[1], q[1]), x1: Math.max(p[0], q[0]), y1: Math.max(p[1], q[1]) });
