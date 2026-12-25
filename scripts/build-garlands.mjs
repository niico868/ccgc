/**
 * Draws the site's garlands as small static SVG files in public/holiday/garland/.
 * Run after changing src/lib/garland-curves.ts:  node scripts/build-garlands.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { CURVES, curveY, GARLAND_SIZES } from "../src/lib/garland-curves.ts";

const OUT = new URL("../public/holiday/garland/", import.meta.url);
mkdirSync(OUT, { recursive: true });

function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
const n = (v) => String(Math.round(v * 10) / 10).replace(/^(-?)0\./, "$1.");
const at = (x, y) => `${n(x)} ${n(y)}`;

const DEFS = `<defs>
<radialGradient id="b" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#F0787A"/><stop offset=".35" stop-color="#B5202A"/><stop offset="1" stop-color="#5E0A12"/></radialGradient>
<radialGradient id="o" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#FFFBE6"/><stop offset=".25" stop-color="#F0D27A"/><stop offset=".65" stop-color="#C1922A"/><stop offset="1" stop-color="#6E4C0C"/></radialGradient>
<radialGradient id="l"><stop offset="0" stop-color="#FFFDF0"/><stop offset=".18" stop-color="#FFE9A3" stop-opacity=".95"/><stop offset=".45" stop-color="#FFD25E" stop-opacity=".32"/><stop offset="1" stop-color="#FFD25E" stop-opacity="0"/></radialGradient>
<linearGradient id="e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9C7A0"/><stop offset=".5" stop-color="#6F9A72"/><stop offset=".52" stop-color="#5B8862"/><stop offset="1" stop-color="#3F6B4A"/></linearGradient>
<filter id="s" x="-5%" y="-50%" width="110%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>
<path id="f" d="M0 0C5-7 15-8 23 0C15 8 5 7 0 0Z" fill="url(#e)"/>
<g id="r"><circle r="4.2" cx="-3.6" cy="1.6" fill="url(#b)"/><circle r="4.4" cx="3.8" cy="2.2" fill="url(#b)"/><circle r="4.6" cy="-3.4" fill="url(#b)"/></g>
<g id="g"><path d="M0-13V-6" stroke="#C1922A" stroke-width="1"/><rect x="-2.4" y="-8" width="4.8" height="3.6" rx="1" fill="#C1922A"/><circle cy="4.5" r="9.5" fill="url(#o)"/></g>
</defs>`;

/** line(d) gives the point `d` px along the garland; ends are drawn past the edges so they never show. */
function draw({ width, height, line, length, seed, wrap = false }) {
  const rnd = random(seed);
  const tones = ["#123D25", "#1B5232", "#2B6B40", "#43874F", "#79AD6B"].map((color) => ({
    color,
    d: "",
  }));
  const stems = [];
  let leaves = "";
  let berries = "";
  let lights = "";
  let baubles = "";
  let beads = "";
  let spine = "";

  const put = (x, fn) => {
    // A tile repeats: anything crossing one end is drawn again at the other.
    fn(0);
    if (wrap && x < 50) fn(width);
    if (wrap && x > width - 50) fn(-width);
  };
  const dir = (d) => {
    const a = line(d - 2);
    const b = line(d + 2);
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };

  const start = wrap ? 0 : -16;
  const end = wrap ? length : length + 16;
  for (let d = start; d <= end; d += 6) {
    const [x, y] = line(d);
    spine += `${spine ? "L" : "M"}${at(x, y)}`;
    const bead = y + Math.sin((d / length) * Math.round(length / 74) * Math.PI * 2) * 11;
    beads += `${beads ? "L" : "M"}${at(x, bead)}`;
  }

  // Pine sprigs: dark ones first, lighter ones over them.
  const sprigs = [];
  for (let d = start, i = 0; d < end - (wrap ? 4 : 0); d += 8.5, i++) sprigs.push({ d, i });
  for (const { d, i } of sprigs) {
    const [x, y] = line(d);
    const side = i % 2 ? 1 : -1;
    const a = dir(d) + side * (0.25 + rnd() * 0.75);
    const long = 20 + rnd() * 13;
    const tone = i % 5 === 0 ? 3 : i % 3 === 0 ? 1 : 2;
    put(x, (dx) =>
      stems.push(`M${at(x + dx, y)}L${at(x + dx + Math.cos(a) * long, y + Math.sin(a) * long)}`),
    );
    for (let k = 0; k < 9; k++) {
      const along = (k / 9) * long;
      const sx = x + Math.cos(a) * along;
      const sy = y + Math.sin(a) * along;
      for (const s of [-1, 1]) {
        const na = a + s * (0.42 + rnd() * 0.4);
        const nl = (11 + rnd() * 6) * (1 - (k / 9) * 0.35);
        const t =
          tones[
            Math.max(
              0,
              Math.min(4, tone + (rnd() < 0.25 ? 1 : rnd() < 0.3 ? -1 : 0) - (k < 2 ? 1 : 0)),
            )
          ];
        put(x, (dx) => {
          t.d += `M${at(sx + dx, sy)}l${at(Math.cos(na) * nl, Math.sin(na) * nl)}`;
        });
      }
    }
  }

  // Soft eucalyptus leaves, berries, warm lights and a few gold balls, each at its own uneven pace.
  const scatter = (gap, fn) => {
    for (let d = gap * (0.3 + rnd() * 0.4); d < length - 8; d += gap * (0.75 + rnd() * 0.5))
      fn(d, line(d));
  };
  scatter(34, (d, [x, y]) => {
    const side = rnd() < 0.5 ? -1 : 1;
    const base = (dir(d) * 180) / Math.PI;
    for (const k of [0, 1, 2]) {
      const turn = base + side * (22 + k * 26 + rnd() * 8);
      put(x, (dx) => {
        leaves += `<use href="#f" transform="translate(${at(x + dx + k * 3, y)})rotate(${Math.round(turn)})scale(${n(0.8 + rnd() * 0.35)})"/>`;
      });
    }
  });
  scatter(96, (_d, [x, y]) =>
    put(x, (dx) => (berries += `<use href="#r" x="${n(x + dx)}" y="${n(y + rnd() * 6 - 3)}"/>`)),
  );
  scatter(43, (_d, [x, y]) => {
    const ly = y + rnd() * 26 - 13;
    put(x, (dx) => (lights += `<circle cx="${n(x + dx)}" cy="${n(ly)}" r="10"/>`));
  });
  scatter(205, (_d, [x, y]) =>
    put(x, (dx) => (baubles += `<use href="#g" x="${n(x + dx)}" y="${n(y + 26)}"/>`)),
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${DEFS}
<path d="${spine}" transform="translate(0 9)" fill="none" stroke="#0B2A18" stroke-opacity=".42" stroke-width="30" filter="url(#s)"/>
<path d="${spine}" fill="none" stroke="#123D25" stroke-width="17"/>
${baubles}<path d="${stems.join("")}" stroke="#3B3A22" stroke-width="1.3"/>
<g fill="none" stroke-width="1.35" stroke-linecap="round">${tones.map((t) => `<path stroke="${t.color}" d="${t.d}"/>`).join("")}</g>
${leaves}
<path d="${beads}" fill="none" stroke="#8A6212" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 7"/><path d="${beads}" transform="translate(-.5 -.7)" fill="none" stroke="#F3D987" stroke-width="2.3" stroke-linecap="round" stroke-dasharray="0 7"/>
${berries}<g fill="url(#l)">${lights}</g></svg>`;
}

/** Walks a y(x) line by its real length, so sprigs stay evenly spaced on steep parts. */
function along(y, width) {
  const marks = [[0, 0]];
  for (let x = 1; x <= width; x++) {
    const last = marks[marks.length - 1];
    marks.push([last[0] + Math.hypot(1, y(x) - y(x - 1)), x]);
  }
  const length = marks[width][0];
  const line = (d) => {
    if (d <= 0) return [d, y(0)];
    if (d >= length) return [width + d - length, y(width)];
    let lo = 0;
    let hi = width;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (marks[mid][0] <= d) lo = mid;
      else hi = mid;
    }
    const x = lo + (d - marks[lo][0]) / (marks[hi][0] - marks[lo][0]);
    return [x, y(x)];
  };
  return { line, length };
}

let seed = 11;
for (const name of Object.keys(CURVES)) {
  for (const [size, s] of Object.entries(GARLAND_SIZES)) {
    const edge = name === "nav" ? s.navEdge : s.edge;
    const y = (x) => s.rise + edge * curveY(name, Math.min(1, Math.max(0, x / s.width)));
    const svg = draw({
      width: s.width,
      height: s.rise + edge + s.drop,
      ...along(y, s.width),
      seed: (seed += 101),
    });
    writeFileSync(new URL(`${name}-${size}.svg`, OUT), svg);
    console.log(name, size, `${Math.round(svg.length / 1024)} KB`);
  }
}

// A repeating length for the tops of cards.
{
  const width = 480;
  const y = (x) => 40 + 10 * Math.sin((x / width) * Math.PI * 2);
  const svg = draw({ width, height: 104, ...along(y, width), seed: 7, wrap: true });
  writeFileSync(new URL("tile.svg", OUT), svg);
  console.log("tile", `${Math.round(svg.length / 1024)} KB`);
}
