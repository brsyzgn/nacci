/**
 * The coin's placeholder emblem — a top-view brilliant — drawn once into a
 * height map the coin stage shades as real relief (white = raised metal,
 * black = the recessed field, grey = a lower plane).
 *
 * These are stand-ins for the customer's own artwork (obverse: the brilliant;
 * reverse: a laurel wreath around a star); they only have to read as struck,
 * frosted-on-mirror coin faces. Drawn with plain Canvas 2D (no filters), so
 * they work in every browser.
 */

const SCALE = 1.22;
const OUTER = 25 * SCALE;
const TABLE = 12.5 * SCALE;

const point = (r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
};
const ring = (r: number, offset: number) => Array.from({ length: 8 }, (_, i) => point(r, offset + i * 45));

export function drawRelief(size = 512): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  const k = size / 100;
  const P = (p: [number, number]) => [p[0] * k, p[1] * k] as const;

  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);

  const outer = ring(OUTER, 22.5);
  const table = ring(TABLE, 22.5);
  const star = ring(OUTER * 0.64, 0);

  const poly = (pts: [number, number][]) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(...P(p)) : g.moveTo(...P(p))));
    g.closePath();
  };

  // Medallion: the whole brilliant stands proud…
  g.fillStyle = "#fff";
  poly(outer);
  g.fill();
  // …its table a step lower…
  g.fillStyle = "#9a9a9a";
  poly(table);
  g.fill();

  // …and the facet lines are engraved into it.
  g.strokeStyle = "#000";
  g.lineWidth = 1.25 * k;
  g.lineJoin = "round";
  g.lineCap = "round";
  poly(table);
  g.stroke();
  outer.forEach((p, i) => {
    g.beginPath();
    g.moveTo(...P(p));
    g.lineTo(...P(table[i]));
    g.stroke();
  });
  star.forEach((p, i) => {
    for (const q of [outer[i], outer[(i + 7) % 8], table[i], table[(i + 7) % 8]]) {
      g.beginPath();
      g.moveTo(...P(p));
      g.lineTo(...P(q));
      g.stroke();
    }
  });

  frame(g, k);
  return canvas;
}

/** A ring of pearls and the raised rim — shared by both faces. */
function frame(g: CanvasRenderingContext2D, k: number) {
  g.fillStyle = "#fff";
  const pearls = 72;
  for (let i = 0; i < pearls; i++) {
    const [x, y] = point(39.5, (i / pearls) * 360);
    g.beginPath();
    g.arc(x * k, y * k, 1.05 * k, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "#fff";
  g.lineWidth = 3.2 * k;
  g.beginPath();
  g.arc(50 * k, 50 * k, 47.6 * k, 0, Math.PI * 2);
  g.stroke();
}

/** Reverse: a laurel wreath around a raised medallion with an engraved eight-point star. */
export function drawReverse(size = 512): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  const k = size / 100;
  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);
  g.fillStyle = "#fff";
  g.strokeStyle = "#fff";

  // Laurel: two branches rising from the foot, a stem and tapering leaf pairs.
  const R = 29;
  for (const side of [-1, 1]) {
    g.lineWidth = 0.9 * k;
    g.beginPath();
    const a0 = 90 + side * 14;
    const a1 = 90 + side * 150;
    for (let i = 0; i <= 40; i++) {
      const [x, y] = point(R, a0 + ((a1 - a0) * i) / 40);
      if (i) g.lineTo(x * k, y * k);
      else g.moveTo(x * k, y * k);
    }
    g.stroke();
    const leaves = 11;
    for (let i = 0; i < leaves; i++) {
      const t = i / (leaves - 1);
      const a = a0 + (a1 - a0) * (0.03 + 0.94 * t);
      const taper = 1 - 0.38 * t;
      for (const out of [1, -1]) {
        const [x, y] = point(R + out * 3.2 * taper, a);
        // Leaves lean along the branch, tips pointing towards the crown.
        const tangent = ((a + side * 90) * Math.PI) / 180;
        g.save();
        g.translate(x * k, y * k);
        g.rotate(tangent + out * side * 0.55);
        g.beginPath();
        g.ellipse(0, 0, 5.6 * taper * k, 2.15 * taper * k, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }
  }

  // Crown star between the branch tips.
  {
    const [cx, cy] = point(R, -90);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const [x, y] = [cx + (i % 2 ? 1.3 : 3.4) * Math.cos(((i * 36 - 90) * Math.PI) / 180), cy + (i % 2 ? 1.3 : 3.4) * Math.sin(((i * 36 - 90) * Math.PI) / 180)];
      if (i) g.lineTo(x * k, y * k);
      else g.moveTo(x * k, y * k);
    }
    g.closePath();
    g.fill();
  }

  // Medallion with a lowered, engraved star.
  g.beginPath();
  g.arc(50 * k, 50 * k, 14.5 * k, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#9a9a9a";
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const [x, y] = point(i % 2 ? 4.6 : 11.4, i * 22.5 - 90);
    if (i) g.lineTo(x * k, y * k);
    else g.moveTo(x * k, y * k);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = "#000";
  g.lineWidth = 0.8 * k;
  g.lineJoin = "round";
  g.stroke();
  g.beginPath();
  g.arc(50 * k, 50 * k, 13 * k, 0, Math.PI * 2);
  g.stroke();

  frame(g, k);
  return canvas;
}
