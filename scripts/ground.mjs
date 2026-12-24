// What the sections stand on: white paper with the grid, or a cobalt band that
// breaks into loose cells where it meets the white, like the club's site.

import { C, CELL, W, n, random } from "./lib.mjs";

const cell = (v) => v * CELL;
const box = ([c, r]) => `M${n(cell(c))} ${n(cell(r))}h${CELL}v${CELL}h-${CELL}z`;
const lines = (from, to) => `${Array.from({ length: 36 }, (_, i) => `M${n(cell(i))} ${n(from)}V${n(to)}`).join("")}${Array.from({ length: Math.round((to - from) / CELL) + 1 }, (_, i) => `M0 ${n(from + i * CELL)}H${W}`).join("")}`;
const page = (h) => `<rect width="${W}" height="${n(h)}" fill="#fff"/><path d="${lines(0, h)}" stroke="${C.line}" stroke-width="1.1"/>`;

/** White paper with a few tinted cells that come and go. Cells are [column, row]. */
export const paper = (rows, tint, cells) => `${page(cell(rows))}${[0, 1, 2].map((k) => `<path class="cell" style="animation-delay:-${n(k * 1.7)}s" d="${cells.filter((_, i) => i % 3 === k).map(box).join("")}" fill="${tint}"/>`).join("")}`;

/** `path` tells at which x the path crosses a row, so no loose cell lands on it. */
export function band(rows, seed, path) {
  const rnd = random(seed), solid = [], loose = [];
  for (const [row, share] of [[0, 0.16], [1, 0.55], [rows - 2, 0.55], [rows - 1, 0.16]]) for (let c = 0; c < 36; c++) {
    if (Math.abs((c + 0.5) * CELL - path(row)) < 2.6 * CELL) continue;
    const r = rnd(); if (r < share) solid.push([c, row]); else if (r < share + 0.12) loose.push([c, row]);
  }
  const glint = Array.from({ length: 12 }, () => [Math.floor(rnd() * 36), 2 + Math.floor(rnd() * (rows - 4))]);
  return `${page(cell(rows))}
<path d="M0 ${cell(2)}H${W}V${cell(rows - 2)}H0Z${solid.map(box).join("")}" fill="${C.cobalt}"/>${loose.map((p) => `<path class="loose" style="animation-delay:-${n(rnd() * 6)}s" d="${box(p)}" fill="${C.cobalt}"/>`).join("")}
${glint.map((p) => `<path class="glint" style="animation-delay:-${n(rnd() * 7)}s" d="${box(p)}" fill="#3f6bea"/>`).join("")}<path d="${lines(cell(2), cell(rows - 2))}" stroke="#fff" stroke-opacity=".14" stroke-width="1.1"/>`;
}

export const BAND_MOTION = `@keyframes loose{0%,45%{opacity:1}55%,90%{opacity:0}100%{opacity:1}}.loose{animation:loose 5s linear infinite}
@keyframes glint{0%,100%{opacity:0}45%,55%{opacity:.8}}.glint{animation:glint 6s linear infinite}`;
