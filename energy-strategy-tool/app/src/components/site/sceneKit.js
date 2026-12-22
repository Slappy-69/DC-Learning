// What every part of the drawn site uses (siteScene.js): numbers as text, and the pen that collects the parts.

export const f0 = (n) => Math.round(n).toLocaleString('en-GB');
export const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-GB', { maximumFractionDigits: 1 });
export const plural = (n, s, p = `${s}s`) => `${f0(n)} ${n === 1 ? s : p}`;

// ---- Drawing helper ------------------------------------------------------------------------------------------------
// Collects parts in the site frame. A frame is { pt([x, y]) -> [u, v], swap }: swap when the frame is turned a quarter.
export class Pen {
  constructor() {
    this.parts = [];
    this.items = [];
    this.labels = [];
    this.fr = { pt: (q) => q, swap: false };
    this.layer = 'roads';
    this.item = -1;
    this.from = null;
    this.to = null;
  }

  with(o, fn) {
    const keep = { fr: this.fr, layer: this.layer, item: this.item, from: this.from, to: this.to };
    Object.assign(this, o);
    fn();
    Object.assign(this, keep);
  }

  // Something to name when pointed at.
  thing(o) { this.items.push({ ...o, from: o.from ?? this.from, to: o.to ?? this.to }); return this.items.length - 1; }

  add(s, m, x, y, z, dx, dy, dz, a = 0) {
    this.parts.push({ s, m, x, y, z, dx, dy, dz, a, l: this.layer, i: this.item, from: this.from, to: this.to });
  }

  box(x0, x1, y0, y1, z0, z1, m) {
    const p = this.fr.pt([x0, y0]), q = this.fr.pt([x1, y1]);
    this.add('box', m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z0, Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]), z1 - z0);
  }

  flat(x0, x1, y0, y1, m, z = 0.1) { this.box(x0, x1, y0, y1, z - 0.09, z, m); }

  cyl(cx, cy, d, z0, z1, m, dy = d) {
    const c = this.fr.pt([cx, cy]);
    this.add('cyl', m, c[0], c[1], z0, this.fr.swap ? dy : d, this.fr.swap ? d : dy, z1 - z0);
  }

  cone(cx, cy, d, z0, z1, m) { const c = this.fr.pt([cx, cy]); this.add('cone', m, c[0], c[1], z0, d, d, z1 - z0); }

  // A lying cylinder along x (ax 'x') or y, from a to b on that axis.
  tube(ax, a, b, at, d, z, m) {
    const p = this.fr.pt(ax === 'x' ? [a, at] : [at, a]), q = this.fr.pt(ax === 'x' ? [b, at] : [at, b]);
    const alongU = (ax === 'x') !== this.fr.swap;
    this.add(
      alongU ? 'tubeU' : 'tubeV', m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z - d / 2, alongU ? Math.abs(q[0] - p[0]) : d,
      alongU ? d : Math.abs(q[1] - p[1]), d
    );
  }

  // A fence round a rectangle: posts and a mesh panel on each side, with an optional gate gap on the south side.
  fence(x0, x1, y0, y1, h = 2.4, gate = null) {
    const t = 0.12;
    this.box(x0, x1, y1 - t, y1, 0, h, 'mesh'); this.box(x0, x0 + t, y0, y1, 0, h, 'mesh'); this.box(x1 - t, x1, y0, y1, 0, h, 'mesh');
    if (gate) {
      this.box(x0, gate[0], y0, y0 + t, 0, h, 'mesh');
      this.box(gate[1], x1, y0, y0 + t, 0, h, 'mesh');
    } else {
      this.box(x0, x1, y0, y0 + t, 0, h, 'mesh');
    }
  }

  // A road between two rectangles (outer and inner), as four strips.
  ring(o, i, m = 'asphalt', z = 0.12) {
    this.flat(o.x0, o.x1, i.y1, o.y1, m, z); this.flat(o.x0, o.x1, o.y0, i.y0, m, z);
    this.flat(o.x0, i.x0, i.y0, i.y1, m, z); this.flat(i.x1, o.x1, i.y0, i.y1, m, z);
  }

  label(text, x, y, z, kind = 'plant') {
    const c = this.fr.pt([x, y]);
    this.labels.push({ text, x: c[0], y: c[1], z, kind, layer: this.layer, from: this.from, to: this.to });
  }
}

// A frame inside another one: local (0, 0) at (x, y), not turned.
export const shifted = (fr, x, y) => ({ swap: fr.swap, pt: ([a, b]) => fr.pt([x + a, y + b]) });
// The frame of a rectangle placed in the site frame: local x along w, y along h, turned a quarter when turn is 1.
export const placedFrame = (r, turn, w) => (turn
  ? { swap: true, pt: ([x, y]) => [r.x0 + y, r.y0 + (w - x)] }
  : { swap: false, pt: ([x, y]) => [r.x0 + x, r.y0 + y] });
