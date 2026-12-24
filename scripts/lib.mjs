// Shared drawing helpers. No dependencies, so the Worker can use them too.

import { steady } from "./steady.mjs";

export const C = {
  cobalt: "#1042d6",
  bright: "#1072eb",
  sky: "#b3e4fc",
  pale: "#edefff",
  line: "#dbe3fb",
  ink: "#101418",
  navy: "#0a1a5c",
  white: "#ffffff",
  yellow: "#ffd303",
  green: "#2ae29b",
  red: "#fd4747",
  orange: "#fc7412",
  pink: "#fd2b90",
  purple: "#8c59f9",
};

/** Every section is this wide: GitHub's README column on a desktop window. */
export const W = 846;
/** Grid cell. Section heights are multiples of two cells, so the lines join up. */
export const CELL = 23.5;

export const n = (v) => String(Math.round(v * 100) / 100);

/** Moves and scales an outline made of absolute M, L, H, V, Q, C and Z commands. */
function place(d, x, y, k) {
  let out = "";
  for (const [, cmd, args] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const v = args.trim() ? args.trim().split(/[\s,]+/).map(Number) : [];
    if (cmd === "Z") out += "Z";
    else if (cmd === "H") out += `H${n(v[0] * k + x)}`;
    else if (cmd === "V") out += `V${n(v[0] * k + y)}`;
    else out += cmd + v.map((p, i) => n(p * k + (i % 2 ? y : x))).join(" ");
  }
  return out;
}

export function textWidth(font, str, size, track = 0) {
  let w = 0;
  for (const ch of str) w += ((font.glyphs[ch] ?? font.glyphs["?"])[0] * size) / 1000 + track;
  return w - track;
}

/**
 * Text as an outline, because fonts can't load inside a README image.
 * `y` is the baseline. `anchor` is start, middle or end.
 */
export function text(font, str, x, y, size, { fill = C.cobalt, anchor = "start", track = 0, attrs = "" } = {}) {
  const w = textWidth(font, str, size, track);
  let at = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  let d = "";
  for (const ch of str) {
    const [adv, path] = font.glyphs[ch] ?? font.glyphs["?"];
    if (path) d += place(path, at, y, size / 1000);
    at += (adv * size) / 1000 + track;
  }
  return `<path fill="${fill}"${attrs ? ` ${attrs}` : ""} d="${d}"/>`;
}

/** A rectangle with 45-degree corners cut off. `cut` is one size, or [tl, tr, br, bl]. */
export function chamfer(x, y, w, h, cut) {
  const [a, b, c, d] = Array.isArray(cut) ? cut : [cut, cut, cut, cut];
  return `M${n(x + a)} ${n(y)}H${n(x + w - b)}L${n(x + w)} ${n(y + b)}V${n(y + h - c)}L${n(x + w - c)} ${n(y + h)}H${n(x + d)}L${n(x)} ${n(y + h - d)}V${n(y + a)}Z`;
}

/** The >_UTC mark. Drawn in a 1120 x 448 box, then scaled to `w`. */
export function logo(x, y, w, fill, { cursor = "" } = {}) {
  const pieces = [
    "0,115 183,225 183,277 0,387 0,310 98,251 0,193",
    "116,387 255,387 255,448 116,448",
    "255,116 349,116 349,321 466,321 466,116 567,116 567,402 320,402 255,347",
    "366,0 929,0 929,78 713,78 713,448 607,448 607,78 366,78",
    "758,116 1120,116 1120,198 864,198 864,324 1120,324 1120,408 758,408",
  ];
  return `<g fill="${fill}" transform="translate(${n(x)} ${n(y)}) scale(${n((w / 1120) * 1000) / 1000})">${pieces
    .map((p, i) => `<polygon points="${p}"${i === 1 && cursor ? ` class="${cursor}"` : ""}/>`)
    .join("")}</g>`;
}

/** Faint square grid, aligned to the page so it runs on from one image to the next. */
export function grid(w, h, cell, stroke, id = "g") {
  return `<pattern id="${id}" width="${n(cell)}" height="${n(cell)}" patternUnits="userSpaceOnUse"><path d="M${n(cell)} 0H0V${n(cell)}" fill="none" stroke="${stroke}" stroke-width="1"/></pattern><rect width="${n(w)}" height="${n(h)}" fill="url(#${id})"/>`;
}

/**
 * The file itself. Everything in `css` that moves goes in `motion`, so visitors
 * who ask for less motion get the finished picture, standing still. So does
 * anyone who sees it much smaller than it was drawn, which means a phone. `x` is where
 * the picture starts, for a scene that is cut into pieces.
 */
export function svg({ x = 0, w, h, title, css = "", motion = "", defs = "", body }) {
  title = title.replaceAll("&", "&amp;");
  ({ motion, body } = steady(motion, body));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(x)} 0 ${n(w)} ${n(h)}" width="${n(w)}" height="${n(h)}" role="img" aria-label="${title}"><title>${title}</title><style>${css}@media (prefers-reduced-motion:no-preference) and (min-width:${Math.round(Math.min(w, W) * 0.7)}px){${motion}}</style><defs>${defs}</defs>${body}</svg>`;
}

/** One embedded sprite, kept in <defs> and drawn with sprite(). */
export const image = (id, art) => `<image id="${id}" width="${art.w}" height="${art.h}" href="${art.src}"/>`;

/** Draws a sprite by its feet: (x, y) is the bottom centre. */
export function sprite(id, art, x, y, scale, { flip = false, cls = "", style = "" } = {}) {
  const w = art.w * scale, h = art.h * scale;
  const t = flip ? `translate(${n(x + w / 2)} ${n(y - h)}) scale(${n(-scale)} ${n(scale)})` : `translate(${n(x - w / 2)} ${n(y - h)}) scale(${n(scale)})`;
  return `<g${cls ? ` class="${cls}"` : ""}${style ? ` style="${style}"` : ""}><use href="#${id}" transform="${t}"/></g>`;
}

/** Two poses that take turns. Without motion, only the first one shows. */
export const FLIP_CSS = ".b{opacity:0}";
export const FLIP_MOTION =
  "@keyframes a{0%,49.99%{opacity:1}50%,100%{opacity:0}}@keyframes b{0%,49.99%{opacity:0}50%,100%{opacity:1}}.a{animation:a 1.2s linear infinite}.b{animation:b 1.2s linear infinite}";

export function poses(name, art, x, y, scale, { flip = false, every = 1.2, delay = 0 } = {}) {
  const style = `animation-duration:${every}s;animation-delay:${-delay}s`;
  return ["a", "b"].map((f) => sprite(`${name}-${f}`, art[`${name}-${f}`], x, y, scale, { flip, cls: f, style })).join("");
}

/** A repeatable stand-in for Math.random, so a rebuild gives the same picture. */
export function random(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
