// The path that runs from the HQ door to the footer, and the people on it.
// Each picture draws its own stretch. They join because every stretch leaves
// at the x the next one starts from.

import { C, CELL, n } from "./lib.mjs";

const NAVY = "#0a1660";

/** Three grid cells wide, everywhere. */
export const ROAD = 3 * CELL;

/** Where the path crosses from one picture into the next, in page pixels. */
export const JOINS = { hq: 14.5 * CELL, about: 17.5 * CELL, campus: 16.5 * CELL };

/**
 * A paved stretch along `points` (its centre line). Corners are cut at 45
 * degrees, like the logo. `k` is how many units make one page pixel.
 */
export function road(points, k = 1) {
  const d = `M${points.map((p) => p.map(n).join(" ")).join("L")}`;
  const line = (width, colour, extra = "") => `<path d="${d}" stroke="${colour}" stroke-width="${n(width * k)}"${extra}/>`;
  const dash = (on, off) => ` stroke-dasharray="${n(on * k)} ${n(off * k)}"`;
  return `<g fill="none" stroke-linejoin="bevel"><g transform="translate(0 ${n(6 * k)})">${line(ROAD + 7, NAVY)}${line(ROAD, "#8fb0f5")}</g>
${line(ROAD + 7, NAVY)}${line(ROAD, "#fff")}${line(ROAD - 9, "#c5d5fb")}${line(ROAD - 13, "#f4f7ff")}${line(ROAD - 13, "#d5e0fc", dash(2, CELL - 2))}
<g class="dash" style="--dash:${n(-2 * CELL * k)}px">${line(4.5, C.cobalt, dash(12, CELL - 12))}</g></g>`;
}

/**
 * Walkers are 100 units tall with their feet at (0, 0). Side views face right,
 * except the ones marked true, whose art is mirrored. The body is one picture;
 * the legs are separate, so they can step.
 */
const SIDE = { walker1: [28.6, 74], walker2: [25.8, 78], walker3: [45.3, 71.6], walker4: [52.9, 71.2, true], walker5: [41, 72.4, true] };
const FRONT = { front1: [23, 101.3], front2: [24.7, 100], front3: [33.6, 99.6], front4: [24.7, 101.5], front5: [26.1, 99.1], front6: [24, 101.3] };
const LEG = 26, SWING = 27;

/** Same person from the side and from the front. */
export const FOLK = [["walker1", "front1"], ["walker2", "front2"], ["walker3", "front3"]];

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

/** Units a side walker covers per second, so the foot on the ground doesn't slide. */
export const pace = (step) => (2 * LEG * Math.sin((SWING * Math.PI) / 180)) / (step / 2);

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
  const facing = (dx, dy) => (Math.abs(dx) <= Math.abs(dy) ? "front" : dx > 0 ? "right" : "left");
  const views = ["front", "right", "left"].map((view) => {
    const frames = [...new Set([...turns.map(([t]) => t), ...shown])].sort((a, b) => a - b).filter((t) => t < 1).map((t) => {
      const [, dx, dy] = turns.findLast(([start]) => start <= t);
      return `${at(t)}{opacity:${facing(dx, dy) === view && t >= shown[0] && t < shown[1] ? 1 : 0}}`;
    });
    return `@keyframes ${name}-${view}{${frames.join("")}${at(1)},100%{opacity:0}}.${name}-${view}{animation:${name}-${view} ${seconds}s step-end infinite}`;
  });
  return `@keyframes ${name}{${move.join("")}100%{${put(route.at(-1))}}}.${name}{animation:${name} ${seconds}s linear infinite}${views.join("")}`;
}

/** One person on a journey, drawn once for each way they can face. */
export function traveller(name, [sideId, frontId], size, step, delay) {
  const late = `style="animation-delay:${delay}s"`;
  return `<g class="${name}" ${late}><g transform="scale(${size})"><g class="${name}-front view" ${late}>${front(frontId, step)}</g><g class="${name}-right view" ${late}>${side(sideId, step)}</g><g class="${name}-left view" ${late}><g transform="scale(-1 1)">${side(sideId, step)}</g></g></g></g>`;
}

/** Someone walking to a spot and back again, for as long as the picture is open. */
export function stroll({ id, name = id, step, from, to, size, begin }) {
  const at = ([x, y], turn) => `transform:translate(${n(x)}px,${n(y)}px) scaleX(${turn})`, seconds = (Math.hypot(to[0] - from[0], to[1] - from[1]) / (pace(step) * size)) * 2;
  return {
    body: `<g class="${name}"><g transform="scale(${size})">${side(id, step)}</g></g>`,
    css: `.${name}{${at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], 1)}}`,
    motion: `@keyframes ${name}{0%{${at(from, 1)}}49.8%{${at(to, 1)}}50%{${at(to, -1)}}99.8%{${at(from, -1)}}100%{${at(from, 1)}}}.${name}{animation:${name} ${n(seconds)}s linear ${begin}s infinite}`,
  };
}

export const PATH_CSS = ".view{opacity:0}";
export const PATH_MOTION = `@keyframes dash{to{stroke-dashoffset:var(--dash)}}.dash path{animation:dash 2.4s linear infinite}
@keyframes leg{0%{transform:rotate(-${SWING}deg)}50%{transform:rotate(${SWING}deg)}64%{transform:rotate(14deg) scaleY(.8)}82%{transform:rotate(-16deg) scaleY(.82)}100%{transform:rotate(-${SWING}deg)}}.leg{animation:leg .8s linear infinite}
@keyframes bob{0%,100%{transform:translateY(3px)}50%{transform:none}}.bob{animation:bob .4s ease-in-out infinite}
@keyframes lift{0%,50%,100%{transform:none}25%{transform:translateY(-8px) scaleY(.9)}}.lift{transform-origin:0 -31px;animation:lift .8s ease-in-out infinite}
@keyframes nod{0%,100%{transform:translateY(1.5px)}50%{transform:translateY(-1.5px)}}.nod{animation:nod .4s ease-in-out infinite}`;
