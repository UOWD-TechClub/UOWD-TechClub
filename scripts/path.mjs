// The path that runs from the HQ door to the footer, and the people on it.
// Each picture draws its own stretch. They join because every stretch leaves
// at the x the next one starts from.

import { C, CELL, n } from "./lib.mjs";

const NAVY = "#0a1660";

/** Three grid cells wide, everywhere. */
export const ROAD = 3 * CELL;

/** Where the path crosses from one picture into the next, in page pixels. */
export const JOINS = { hq: 14.5 * CELL, about: 2.5 * CELL, campus: 2.5 * CELL, right: 33.5 * CELL };

/** Moves every edge of a convex shape inwards by `d`. The corners run clockwise. */
function inset(pts, d) {
  const edges = pts.map(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length], l = Math.hypot(u - x, v - y), nx = -(v - y) / l, ny = (u - x) / l; return [nx, ny, nx * x + ny * y + d]; });
  return edges.map(([a, b, c], i) => { const [e, f, g] = edges[(i + edges.length - 1) % edges.length], k = a * f - b * e; return [(c * f - b * g) / k, (a * g - c * e) / k]; });
}

/**
 * Paved stretches, each along its centre line. Corners are cut at 45 degrees,
 * like the logo. Stretches that meet flow into each other, and the last one
 * keeps its paving where they cross. A stretch can be { points, wide } to
 * have its own width. `pads` are paved shapes to join in, and `k` is how many
 * units make one page pixel. The dashes follow `guides`.
 */
export const road = (lines, k = 1, pads = [], guides) => paving(lines, k, pads) + dashes(guides ?? (typeof lines[0]?.[0] === "number" ? [lines] : lines.map((l) => l.points ?? l)), k);

const track = (pts) => `M${pts.map((q) => q.map(n).join(" ")).join("L")}`;

/** The dashes that run along the middle. They are the only part of a road that moves. */
export const dashes = (guides, k = 1) => `<path class="dash" fill="none" stroke-linejoin="bevel" transform="scale(${k})" d="${guides.map((pts) => track(pts.map((q) => q.map((v) => v / k)))).join("")}" stroke="${C.cobalt}" stroke-width="4.5" stroke-dasharray="12 ${CELL - 12}"/>`;

/** The road without its dashes. */
export function paving(lines, k = 1, pads = []) {
  const single = typeof lines[0]?.[0] === "number";
  const runs = (single ? [lines] : lines).map((l) => (Array.isArray(l) ? { points: l, wide: ROAD } : l));
  const line = (d, width, colour, extra = "") => `<path d="${d}" stroke="${colour}" stroke-width="${n(width * k)}"${extra}/>`, layer = (more, colour) => runs.map((r) => line(track(r.points), r.wide + more, colour)).join("");
  const dash = (on, off) => ` stroke-dasharray="${n(on * k)} ${n(off * k)}"`;
  const pad = (d, colour, edge = "") => (pads.length ? `<path d="${pads.map((q) => `${track(d ? inset(q, d * k) : q)}Z`).join("")}" fill="${colour}"${edge}/>` : "");
  const navy = ` stroke="${NAVY}" stroke-width="${n(7 * k)}"`;
  return `<g fill="none" stroke-linejoin="bevel"><g transform="translate(0 ${n(6 * k)})">${layer(7, NAVY)}${pad(0, NAVY, navy)}${layer(0, "#8fb0f5")}${pad(0, "#8fb0f5")}</g>
${layer(7, NAVY)}${pad(0, NAVY, navy)}${layer(0, "#fff")}${pad(0, "#fff")}${layer(-9, "#c5d5fb")}${pad(4.5, "#c5d5fb")}
${layer(-13, "#f4f7ff")}${pad(6.5, "#f4f7ff")}${runs.map((r) => `${line(track(r.points), r.wide - 13, "#f4f7ff")}${line(track(r.points), r.wide - 13, "#d5e0fc", dash(2, CELL - 2))}`).join("")}${pad(6.5, "#f4f7ff", ` stroke="#f4f7ff" stroke-width="${n(k)}"`)}</g>`;
}

/**
 * Walkers are 100 units tall with their feet at (0, 0). Side views face right,
 * except the ones marked true, whose art is mirrored. The body is one picture;
 * the legs are separate, so they can step.
 */
const SIDE = { walker1: [28.6, 74], walker2: [25.8, 78], walker3: [45.3, 71.6], walker4: [52.9, 71.2, true], walker5: [41, 72.4, true], walker6: [23.1, 71.9, true], walker7: [26.6, 70.5, true], walker8: [24, 73.6, true] };
const FRONT = { front1: [23, 101.3], front2: [24.7, 100], front3: [33.6, 99.6], front4: [24.7, 101.5], front5: [26.1, 99.1], front6: [24, 101.3] };
const LEG = 26, SWING = 27;

/** Same person from the side and from the front. */
export const FOLK = [["walker1", "front1"], ["walker2", "front2"], ["walker3", "front3"]];
/** The three who join them from the campus. */
export const STUDENTS = [["walker6", "front4"], ["walker7", "front5"], ["walker8", "front6"]];

/** Everyone on the path, in the order they walk. */
export const CROWD = FOLK.flatMap((who, i) => [who, STUDENTS[i]]);

export const walkerSprites = (list) => [...new Set(list.flat())].concat("leg-left", "leg-right");

const shadow = `<ellipse cx="2" cy="0" rx="27" ry="7" fill="${C.navy}" fill-opacity=".32"/>`;

export function side(id, step) {
  const [x, y, mirrored] = SIDE[id];
  const leg = (fill, late) => `<g class="leg" style="animation-duration:${step}s;animation-delay:${n(late ? -step / 2 : 0)}s"><path d="M-8 -5H8V19H-8Z" fill="${NAVY}"/><path d="M-5 -5H5V17H-5Z" fill="${fill}"/><path d="M-8 18H9L12 21V${LEG}H-8Z" fill="#050d36"/><path d="M-6 ${LEG - 3}H10" stroke="#fff" stroke-width="2"/></g>`;
  return `${shadow}<g class="bob" style="animation-duration:${n(step / 2)}s"><g transform="translate(0 ${-LEG})">${leg("#0b36b4", true)}${leg(C.cobalt, false)}</g><g${mirrored ? ` transform="scale(-1 1)"` : ""}><use href="#${id}" x="${-x}" y="${-LEG - y}"/></g></g>`;
}

export function front(id, step) {
  const [x, y] = FRONT[id];
  const leg = (part, dx, late) => `<g class="lift" style="animation-duration:${step}s;animation-delay:${n(late ? -step / 2 : 0)}s"><use href="#leg-${part}" x="${dx}" y="-31.5"/></g>`;
  return `${shadow}${leg("left", -16, false)}${leg("right", -0.3, true)}<g class="nod" style="animation-duration:${n(step / 2)}s"><use href="#${id}" x="${-x}" y="${-y}"/></g>`;
}

/** How long a route takes on foot. Stops can carry a size, like in journey(). */
export const walkTime = (route, step, size = 1) => route.slice(1).reduce((sum, [x, y, k = size], i) => sum + Math.hypot(x - route[i][0], y - route[i][1]) / ((k + (route[i][2] ?? size)) / 2), 0) / pace(step);

/** Units a side walker covers per second, so the foot on the ground doesn't slide. */
export const pace = (step) => (2 * LEG * Math.sin((SWING * Math.PI) / 180)) / (step / 2);

const facing = (dx, dy) => (Math.abs(dx) <= Math.abs(dy) ? "front" : dx > 0 ? "right" : "left");
/** The ways someone faces along a route. Only those get drawn. */
const viewsOn = (route) => [...new Set(route.slice(1).map(([x, y], i) => facing(x - route[i][0], y - route[i][1])))];

/**
 * Runs a loop of keyframes along a route, turning the walker at each corner.
 * `shown` limits which part of the route they are drawn on, so the same person
 * can pass from behind something to in front of it. A stop can carry a size as
 * its third number: people get smaller, and cover less ground, further away.
 */
export function journey(name, route, seconds, share, shown = [0, 1]) {
  const sized = route.some((stop) => stop.length > 2), leg = ([x, y, k = 1], [u, v, m = 1]) => Math.hypot(u - x, v - y) / ((k + m) / 2);
  const length = route.slice(1).reduce((sum, stop, i) => sum + leg(route[i], stop), 0);
  let done = 0;
  const at = (v) => `${Math.round(v * share * 1e4) / 100}%`;
  const move = [], turns = [];
  const put = ([x, y, k]) => `transform:translate(${n(x)}px,${n(y)}px)${sized ? ` scale(${n(k)})` : ""}`;
  route.forEach((stop, i) => {
    const [x, y] = stop;
    if (i) done += leg(route[i - 1], stop);
    move.push(`${at(done / length)}{${put(stop)}}`);
    if (i < route.length - 1) turns.push([done / length, route[i + 1][0] - x, route[i + 1][1] - y]);
  });
  const views = viewsOn(route).map((view) => {
    const frames = [...new Set([...turns.map(([t]) => t), ...shown])].sort((a, b) => a - b).filter((t) => t < 1).map((t) => {
      const [, dx, dy] = turns.findLast(([start]) => start <= t);
      return `${at(t)}{opacity:${facing(dx, dy) === view && t >= shown[0] && t < shown[1] ? 1 : 0}}`;
    });
    return `@keyframes ${name}-${view}{${frames.join("")}${at(1)},100%{opacity:0}}.${name}-${view}{animation:${name}-${view} ${seconds}s step-end infinite}`;
  });
  return `@keyframes ${name}{${move.join("")}100%{${put(route.at(-1))}}}.${name}{animation:${name} ${seconds}s linear infinite}${views.join("")}`;
}

/** One person on a journey, drawn once for each way they face on it. */
export function traveller(name, [sideId, frontId], size, step, delay, route) {
  const late = `style="animation-delay:${delay}s"`;
  const look = { front: () => front(frontId, step), right: () => side(sideId, step), left: () => `<g transform="scale(-1 1)">${side(sideId, step)}</g>` };
  return `<g class="${name}" ${late}><g transform="scale(${size})">${viewsOn(route).map((view) => `<g class="${name}-${view} view" ${late}>${look[view]()}</g>`).join("")}</g></g>`;
}

/** All six on one stretch, seven seconds apart. `arrive` is when the first one gets there. */
export const march = (name, route, { arrive, every, size, step }) => CROWD.map((who, i) => traveller(name, who, size, step, n(((arrive + i * 7) % every) - every), route)).join("");

/** Someone walking to a spot and back again, for as long as the picture is open. */
export function stroll({ id, name = id, step, from, to, size, begin }) {
  const at = ([x, y], turn) => `transform:translate(${n(x)}px,${n(y)}px) scaleX(${turn})`, seconds = (Math.hypot(to[0] - from[0], to[1] - from[1]) / (pace(step) * size)) * 2;
  // Art faces right, so whoever sets off to the left has to be turned first.
  const there = to[0] < from[0] ? -1 : 1, back = -there;
  return {
    body: `<g class="${name}"><g transform="scale(${size})">${side(id, step)}</g></g>`,
    css: `.${name}{${at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], there)}}`,
    motion: `@keyframes ${name}{0%{${at(from, there)}}49.8%{${at(to, there)}}50%{${at(to, back)}}99.8%{${at(from, back)}}100%{${at(from, there)}}}.${name}{animation:${name} ${n(seconds)}s linear ${begin}s infinite}`,
  };
}

export const PATH_CSS = ".view{opacity:0}";
export const PATH_MOTION = `@keyframes dash{0%{stroke-dashoffset:0}100%{stroke-dashoffset:-${2 * CELL}}}.dash{animation:dash 2.4s linear infinite}
@keyframes leg{0%{transform:rotate(-${SWING}deg)}50%{transform:rotate(${SWING}deg)}64%{transform:rotate(14deg) scaleY(.8)}82%{transform:rotate(-16deg) scaleY(.82)}100%{transform:rotate(-${SWING}deg)}}.leg{animation:leg .8s linear infinite}
@keyframes bob{0%,100%{transform:translateY(3px)}50%{transform:none}}.bob{animation:bob .4s ease-in-out infinite}
@keyframes lift{0%,50%,100%{transform:none}25%{transform:translateY(-8px) scaleY(.9)}}.lift{transform-origin:0 -31px;animation:lift .8s ease-in-out infinite}
@keyframes nod{0%,100%{transform:translateY(1.5px)}50%{transform:translateY(-1.5px)}}.nod{animation:nod .4s ease-in-out infinite}`;
