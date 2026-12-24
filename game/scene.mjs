// The banner: UTC HQ under attack. A pure function of the game's state, so the
// Worker can draw it on every page view and the build can save a still copy.

import { C, FLIP_CSS, FLIP_MOTION, chamfer, image, logo, n, random, sprite, svg, text, textWidth } from "../scripts/lib.mjs";
import { FOLK, PATH_CSS, PATH_MOTION, journey, pace, road, side, traveller, walkerSprites } from "../scripts/path.mjs";
import { ROOM_CSS, ROOM_MOTION, ROOM_SPRITES, renderRooms, roomDefs } from "./rooms.mjs";
import { WORLD_X, bossName, teamById } from "./teams.mjs";

const SW = 1536, SH = 1024, CELL = SW / 36;
const PLATE_Y = 270;

/** One loop of the battle, in seconds. The latest hit plays first, then the rooms take turns. */
const LOOP = 14;
const BIG = 0.7;
const pct = (s) => `${n((s / LOOP) * 100)}%`;

const SPRITES = [...ROOM_SPRITES, "rocket-fly", "rubble1", "rubble2", "rubble3", ...walkerSprites(FOLK), "walker4", "walker5"];

/** The bug's pieces: where each sits in its 1536 x 1024 drawing, and the joint it turns on. */
const BUG = {
  body: [440, 138], eyes: [496, 460],
  "ant-l": [416, 32, 557, 400], "ant-r": [600, 32, 653, 405],
  "leg-1": [38, 450, 485, 575], "leg-2": [338, 660, 505, 682], "leg-3": [582, 646, 800, 690, 0.83],
  "leg-4": [950, 630, 1005, 690, 1.24], "leg-5": [1234, 590, 1300, 650, 0.93],
};
const BUG_AT = { x: 637, y: -3, k: 0.38, skew: 6 };
const onBug = (x, y) => [BUG_AT.x + BUG_AT.k * x, BUG_AT.y + BUG_AT.k * y + Math.tan((BUG_AT.skew * Math.PI) / 180) * BUG_AT.k * x];
const TARGETS = [[930, 330], [1080, 300], [820, 420], [1180, 420], [760, 300], [1000, 480], [1120, 380], [900, 250]].map(([x, y]) => onBug(x, y));

const poly = (points, attrs) => `<polygon points="${points.map((p) => p.map(n).join(",")).join(" ")}" ${attrs}/>`;

/** How often each leg stamps, in seconds, and where in its cycle it starts. */
const STAMP = { "leg-1": [1.9, 0], "leg-2": [1.1, 0.3], "leg-3": [2.3, 0.7], "leg-4": [2.7, 1.5], "leg-5": [2.1, 1] };
/** The foot touches down this far through the cycle. */
const LANDS = 0.86;

function bug() {
  const part = (id, cls, style = "") => {
    const [x, y, px, py, tall = 1] = BUG[id], at = `href="#bug-${id}" transform="${tall === 1 ? "" : `translate(0 ${n(py * (1 - tall))}) scale(1 ${tall}) `}translate(${x} ${y}) scale(2)"`;
    return `<g class="${cls}" style="${px ? `transform-origin:${px}px ${py}px;` : ""}${style}"><use ${at}/><use class="hurt" ${at} filter="url(#white)"/></g>`;
  };
  const leg = (id) => part(id, "tap", `animation-duration:${STAMP[id][0]}s;animation-delay:-${STAMP[id][1]}s`);
  return `<g transform="translate(${BUG_AT.x} ${BUG_AT.y}) skewY(${BUG_AT.skew}) scale(${BUG_AT.k})"><g class="flinch">
${leg("leg-2")}${part("ant-l", "sway")}${part("ant-r", "sway", "animation-delay:-.8s")}<g class="breathe">${part("body", "")}${part("eyes", "glow")}</g>${["leg-1", "leg-3", "leg-4", "leg-5"].map(leg).join("")}
</g></g>`;
}

/** What each stamp does to the wall: chips drop from under the foot, and dust puffs out. */
const FEET = { "leg-1": onBug(113, 938), "leg-3": onBug(655, 690 + 312 * 0.83), "leg-4": onBug(1060, 690 + 272 * 1.24), "leg-5": onBug(1395, 650 + 305 * 0.93) };
function stamps(art) {
  return Object.entries(FEET).map(([id, [x, y]], f) => {
    const [every, begin] = STAMP[id], when = `animation-duration:${every}s;animation-delay:${n(every * LANDS - begin - every)}s`;
    const chips = [[-24, 44, -80, 0.17], [22, 58, 95, 0.21], [34, 36, 150, 0.13]].map(([dx, drop, turn, k], c) => sprite(c % 2 ? "rubble1" : "rubble3", art[c % 2 ? "rubble1" : "rubble3"], x + dx * 0.7, y + 9, k, { cls: "chip", style: `--x:${n(dx * (f === 0 ? -0.5 : 0.8))}px;--y:${drop}px;--r:${turn}deg;transform-origin:${n(x + dx * 0.7)}px ${n(y - 4)}px;${when}` }));
    const dust = [[-26, -5, 11], [-15, -11, 8], [19, -10, 9], [30, -4, 12]].map(([dx, dy, r]) => `<rect class="puff" style="--x:${n(dx * 0.7)}px;--y:${dy}px;transform-origin:${n(x + dx * 0.5)}px ${n(y)}px;${when}" x="${n(x + dx * 0.5 - r / 2)}" y="${n(y - r / 2)}" width="${r}" height="${r}" fill="#c3d3fa" stroke="#7f9be8" stroke-width="2"/>`);
    return chips.concat(dust).join("");
  }).join("\n");
}

/** Rubble that has already come down. It lies still, with its shadow under it. */
const RUBBLE = [["rubble2", 1266, 446, 0.42], ["rubble1", 1343, 457, 0.4]];
const settled = (art) => RUBBLE.map(([id, x, y, k]) => `<ellipse cx="${x + 4}" cy="${y - 2}" rx="${n(art[id].w * k * 0.52)}" ry="5" fill="${C.navy}" fill-opacity=".25"/>${sprite(id, art[id], x, y, k)}`).join("");

/** What each team throws in the skirmish between big hits. */
function shell(team, x, y) {
  const c = team.colour, k = `stroke="${C.navy}" stroke-width="3" stroke-linejoin="round"`;
  const at = (d, extra = "") => `<path transform="translate(${n(x)} ${n(y)})" d="${d}" fill="${c}" ${k}${extra}/>`;
  return {
    core: at("M-4 16v-32h4l20 8 -20 8v16z"),
    programming: at("M-20 0l12 -11v7l-5 4 5 4v7zM20 0l-12 -11v7l5 4 -5 4v7z"),
    ai: at("M4 -18l-16 20h10l-4 16 18 -22h-10z"),
    cyber: at("M0 -17l14 5v10q0 11 -14 18q-14 -7 -14 -18v-10z"),
    events: at("M-6 -14l16 -5v24h-9v-16l-2 1v18h-9v-8h4z"),
    media: at("M0 -20l5 13 14 -5 -8 12 12 7 -15 2 3 14 -11 -10 -11 10 3 -14 -15 -2 12 -7 -8 -12 14 5z"),
    projects: at("M0 -20q10 8 10 20l6 8h-32l6 -8q0 -12 10 -20z"),
    research: at("M-5 -18h10v11l9 18q2 5 -4 5h-20q-6 0 -4 -5l9 -18z"),
  }[team.id];
}

function skirmish(skip) {
  const order = ["cyber", "events", "ai", "projects", "programming", "research", "core", "media"].filter((id) => id !== skip);
  const shots = order.map((id, i) => ({ team: teamById[id], at: 3.4 + i * 1.45, to: TARGETS[i % TARGETS.length] }));
  const parts = shots.map(({ team, at, to }) => {
    const [x, y] = team.from, d = `animation-delay:${n(at)}s`;
    return `<g class="room" style="${d}">${poly(team.room, `fill="${team.colour}" fill-opacity=".12" stroke="${team.colour}" stroke-width="8" stroke-linejoin="round"`)}</g>
<g class="shot" style="--x:${n(to[0] - x)}px;--y:${n(to[1] - y)}px;${d}">${shell(team, x, y)}</g>
<g class="pop" style="transform-origin:${n(to[0])}px ${n(to[1])}px;${d}">${burst(to[0], to[1], 26, team.colour)}</g>`;
  });
  // The pointer walks from room to room and presses each one just before it fires.
  const stops = shots.flatMap(({ team, at }) => {
    const t = `translate(${team.press[0]}px,${team.press[1]}px)`;
    return [`${pct(at - 0.25)}{transform:${t}}`, `${pct(at)}{transform:${t} scale(.8)}`, `${pct(at + 0.12)},${pct(at + 0.5)}{transform:${t}}`];
  });
  const start = `translate(${shots[0].team.press[0]}px,${shots[0].team.press[1]}px)`;
  return {
    css: `.pointer{transform:${start}}`,
    motion: `@keyframes pointer{0%{transform:${start}}${stops.join("")}100%{transform:${start}}}.pointer{animation:pointer ${LOOP}s ease-in-out infinite}`,
    hits: shots.map((s) => s.at + 0.5),
    body: parts.join("\n"),
    pointer: `<g class="pointer"><path d="M0 0l0 44 11 -10 8 19 11 -5 -8 -18h15z" fill="#fff" stroke="${C.navy}" stroke-width="5" stroke-linejoin="round"/></g>`,
  };
}

/** A square-edged splash, so it sits with the pixel art. */
function burst(x, y, r, colour) {
  const s = r / 5, cells = [[-1, -3], [0, -3], [-2, -2], [-1, -2], [0, -2], [1, -2], [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [-1, 2], [0, 2], [-4, -4], [3, -4], [4, 1], [-5, 2], [2, 4], [-2, 4], [0, -6]];
  return `<path fill="${colour}" d="${cells.map(([a, b]) => `M${n(x + a * s)} ${n(y + b * s)}h${n(s + 0.3)}v${n(s + 0.3)}h-${n(s + 0.3)}z`).join("")}"/>`;
}

/** The latest visitor's attack, replayed at the start of every loop. */
function bigHit({ team: id, damage, crit, killed }, kit) {
  const { fonts, art } = kit, team = teamById[id], [x, y] = team.from, [tx, ty] = killed ? TARGETS[5] : TARGETS[id.length % TARGETS.length];
  const line = (w, c, cls = "") => `<path class="${cls}" pathLength="100" d="M${n(x)} ${n(y)}L${n(tx)} ${n(ty)}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
  const len = Math.hypot(tx - x, ty - y), nx = -(ty - y) / len, ny = (tx - x) / len;
  const along = (f, off) => [x + (tx - x) * f + nx * off, y + (ty - y) * f + ny * off];
  let attack;
  if (id === "projects") {
    attack = `<g class="fly" style="--x:${n(x - tx)}px;--y:${n(y - ty)}px">${sprite("rocket-fly", art["rocket-fly"], tx - 30, ty + 76, 0.8)}</g>`;
  } else if (id === "events" || id === "core") {
    // A crowd of flags or notes instead of one beam.
    attack = Array.from({ length: 9 }, (_, i) => { const [a, b] = along(0.14 + i * 0.095, i % 2 ? 24 : -24); return `<g class="march" style="animation-delay:${n(BIG + i * 0.05)}s"><g transform="translate(${n(a)} ${n(b)}) scale(1.7)">${shell(team, 0, 0)}</g></g>`; }).join("");
  } else if (id === "media") {
    attack = `<g class="beam">${poly([[x, y], along(1, 74), along(1, -74)], `fill="${team.colour}" fill-opacity=".45"`)}${poly([[x, y], along(1, 34), along(1, -34)], `fill="#fff" fill-opacity=".85"`)}</g>`;
  } else {
    const twin = id === "ai" ? `<g transform="translate(${n(nx * 13)} ${n(ny * 13)})">${line(11, team.colour, "draw")}</g><g transform="translate(${n(-nx * 13)} ${n(-ny * 13)})">${line(11, team.colour, "draw")}</g>` : line(20, team.colour, "draw") + line(7, "#fff", "draw");
    attack = `<g class="beam">${twin}</g>`;
  }
  const rnd = random(id.length * 97 + damage);
  const sparks = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2 + rnd() * 0.4, r = 70 + rnd() * 90, s = n(8 + rnd() * 9); return `<rect class="spark" style="--x:${n(Math.cos(a) * r)}px;--y:${n(Math.sin(a) * r)}px" x="${n(tx - 6)}" y="${n(ty - 6)}" width="${s}" height="${s}" fill="${i % 3 ? team.colour : "#fff"}"/>`; }).join("");
  const word = killed ? "SQUASHED!" : `${team.attack}!`;
  const ww = textWidth(fonts.head, word, 40) + 44, wx = 655 - ww / 2, wy = 112;
  const dark = id === "ai" || id === "programming" ? C.navy : "#fff";
  const num = `${crit ? "CRIT " : ""}-${damage}`, size = crit ? 66 : 62;
  const nw = textWidth(fonts.head, num, size), numX = Math.min(tx, 1118 - nw / 2), numY = Math.max(ty - 34, 96);
  return `<g class="charge">${poly(team.room, `fill="${team.colour}" fill-opacity=".16" stroke="${team.colour}" stroke-width="10" stroke-linejoin="round"`)}</g>
${attack}
<g class="splash" style="transform-origin:${n(tx)}px ${n(ty)}px">${burst(tx, ty, crit ? 74 : 54, team.colour)}${burst(tx, ty, crit ? 34 : 24, "#fff")}</g>${sparks}
<g class="word" style="transform-origin:${n(wx + ww / 2)}px ${wy + 30}px"><path d="${chamfer(wx, wy, ww, 58, 12)}" fill="${team.colour}" stroke="${C.navy}" stroke-width="5"/>${text(fonts.head, word, wx + ww / 2, wy + 43, 40, { fill: dark, anchor: "middle" })}</g>
<g class="damage">${text(fonts.head, num, numX, numY, size, { fill: "#fff", anchor: "middle", attrs: `stroke="${C.navy}" stroke-width="12" stroke-linejoin="round" paint-order="stroke"` })}</g>`;
}

function hud({ boss, hp, max, last, top, squashed }, kit) {
  const { fonts } = kit, x = 1145, y = 23, w = 372, h = 142, bx = x + 32, by = y + 60, bw = w - 60, bh = 30;
  const size = Math.min(40, (40 * (w - 56)) / textWidth(fonts.head, bossName(boss), 40));
  const now = Math.max(0, hp / max), was = Math.min(1, (hp + (last.killed ? 0 : last.damage)) / max);
  const ticks = Array.from({ length: 9 }, (_, i) => `<rect x="${n(bx + (bw / 10) * (i + 1) - 1.5)}" y="${by}" width="3" height="${bh}" fill="${C.cobalt}"/>`).join("");
  const fmt = (v) => String(Math.max(0, Math.round(v))).replace(/\B(?=(\d{3})+$)/g, ",");
  const tag = text(fonts.mono, ">_ DEFEND UTC HQ", 36, 199, 34);
  const lead = top && teamById[top.team].name, chip = top && Math.max(300, 144 + textWidth(fonts.head, lead, 27) + 34 + textWidth(fonts.mono, fmt(top.damage), 22) - 20);
  const best = top && `<g><path d="${chamfer(38, 218, chip, 48, [0, 14, 0, 14])}" fill="${C.cobalt}"/>${text(fonts.mono, "TOP", 56, 251, 24, { fill: C.sky })}<rect class="blink" x="112" y="231" width="20" height="20" fill="${teamById[top.team].colour}"/>${text(fonts.head, lead, 144, 251, 27, { fill: "#fff" })}${text(fonts.mono, fmt(top.damage), 38 + chip - 18, 251, 22, { fill: "#fff", anchor: "end" })}</g>`;
  return `${logo(42, 42, 258, C.cobalt)}${tag}<rect class="cursor" x="${n(44 + textWidth(fonts.mono, ">_ DEFEND UTC HQ", 34))}" y="173" width="18" height="28" fill="${C.cobalt}"/>
${best || ""}
<path d="${chamfer(x, y, w, h, [12, 12, 30, 30])}" fill="${C.cobalt}"/>${text(fonts.head, bossName(boss), x + w / 2, y + 44, size, { fill: "#fff", anchor: "middle" })}
<rect x="${bx - 5}" y="${by - 5}" width="${bw + 10}" height="${bh + 10}" fill="none" stroke="#fff" stroke-width="4"/>
<rect x="${bx}" y="${by}" width="${n(bw * now)}" height="${bh}" fill="#fff"/><rect class="drain" style="transform-origin:${n(bx + bw * now)}px 0" x="${n(bx + bw * now)}" y="${by}" width="${n(bw * (was - now))}" height="${bh}" fill="${C.red}"/>${ticks}
${text(fonts.mono, `${fmt(hp)} / ${fmt(max)}`, x + w / 2, y + 126, 30, { fill: "#fff", anchor: "middle" })}
${squashed ? text(fonts.mono, "SQUASHED", 1500, 972, 24, { fill: C.bright, anchor: "end" }) + text(fonts.head, String(squashed), 1500, 1004, 32, { anchor: "end" }) : ""}`;
}

/** White page, faint grid, and the site's cobalt cells creeping in from the top. */
function backdrop() {
  const rnd = random(11), cell = (c, r, cls, fill, i) => `<rect class="${cls}" style="animation-delay:-${n(rnd() * 8)}s;animation-duration:${n(3 + rnd() * 5)}s" x="${n(c * CELL)}" y="${n(r * CELL)}" width="${n(CELL + 0.4)}" height="${n(CELL + 0.4)}" fill="${fill}"/>`;
  const solid = [...Array(11).keys()].map((i) => [9 + i, 0]).concat([[11, 1], [12, 1], [13, 1], [14, 1], [15, 1], [14, 2]]);
  const loose = [[8, 0], [20, 0], [22, 0], [23, 0], [9, 1], [10, 1], [16, 1], [13, 2], [15, 2], [12, 2]];
  const lit = [[2, 5], [5, 6], [12, 4], [9, 5], [31, 6], [33, 5], [34, 8], [35, 12], [33, 14], [34, 18], [31, 21], [1, 22], [12, 22], [27, 22], [35, 22], [0, 8]];
  return `<rect width="${SW}" height="${SH}" fill="#fff"/><path d="${Array.from({ length: 36 }, (_, i) => `M${n(i * CELL)} 0V${SH}`).join("")}${Array.from({ length: 24 }, (_, i) => `M0 ${n(i * CELL)}H${SW}`).join("")}" stroke="${C.line}" stroke-width="2" fill="none"/>
${lit.map(([c, r], i) => cell(c, r, "cell", i % 3 ? "#d3defc" : C.sky)).join("")}${solid.map(([c, r]) => `<rect x="${n(c * CELL)}" y="${n(r * CELL)}" width="${n(CELL + 0.4)}" height="${n(CELL + 0.4)}" fill="${C.cobalt}"/>`).join("")}${loose.map(([c, r]) => cell(c, r, "loose", C.cobalt)).join("")}`;
}

/** Two students strolling up and down in front of the building. */
const STROLLERS = [
  { id: "walker4", step: 0.72, start: 890, slope: 0.096, begin: -6 },
  { id: "walker5", step: 0.84, start: 902, slope: 0.09, begin: -41 },
];
const X0 = 96, X1 = 1176, TALL = 0.7;

const strollers = () => STROLLERS.map(({ id, step }) => `<g class="${id}"><g transform="scale(${TALL})">${side(id, step)}</g></g>`).join("");

const strollMotion = () => STROLLERS.map(({ id, step, start, slope, begin }) => {
  const at = (x, turn) => `transform:translate(${x}px,${n(start + (x - X0) * slope)}px) scaleX(${turn})`;
  return `@keyframes ${id}{0%{${at(X0, 1)}}49.8%{${at(X1, 1)}}50%{${at(X1, -1)}}99.8%{${at(X0, -1)}}100%{${at(X0, 1)}}}.${id}{animation:${id} ${n(((X1 - X0) / (pace(step) * TALL)) * 2)}s linear ${begin}s infinite}`;
}).join("");

/**
 * The way out: doors that slide open, two steps down, and the start of the
 * path. Every 14 seconds someone leaves, and the next picture picks them up as
 * they cross the bottom edge.
 */
const K = SW / 846, DOOR = [[544, 867], [656, 878], [656, 935], [544, 924]], STEP = 0.72;
/** Seconds: when the first person starts, and how long all three take to come round. */
export const LEAVE = 3.28, ROUND = 42;
const WAY = [[606, 918], [602, 936], [580.7, SH], [580.7, SH + 78]];
const wayLength = WAY.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - WAY[i][0], y - WAY[i][1]), 0);
/** When their feet cross into the next picture. */
export const CROSSING = LEAVE + (wayLength - 78) / (pace(STEP) * TALL);

/** Up to the threshold they are behind the strollers. After it, in front. */
const THRESHOLD = 27 / wayLength;
const leavers = (name) => FOLK.map((who, i) => traveller(name, who, TALL, STEP, n(LEAVE + i * 14 - ROUND))).join("");

function entrance() {
  const ink = `stroke="#0a1660" stroke-width="5" stroke-linejoin="round"`;
  const edge = (t, drop, wide) => [[531 - 0.42 * t - wide, 926 + t + drop - wide * 0.095], [669 - 0.42 * t + wide, 939 + t + drop + wide * 0.095]];
  const slab = (t0, t1, drop, wide) => { const [a, b] = edge(t0, drop, wide), [d, c] = edge(t1, drop, wide); return `${poly([d, c, [c[0], c[1] + 8], [d[0], d[1] + 8]], `fill="#8fb0f5" ${ink}`)}${poly([a, b, c, d], `fill="#fff" ${ink}`)}`; };
  const panel = (cls, x, dy) => `<g class="${cls}">${poly([[x, 867 + dy], [x + 56, 872.5 + dy], [x + 56, 929.5 + dy], [x, 924 + dy]], `fill="#e6edfd" stroke="#0a1660" stroke-width="4"`)}<path d="M${x + (cls === "door-l" ? 41 : 9)} ${895 + dy}v15" stroke="${C.cobalt}" stroke-width="7"/></g>`;
  return `${road([[590.5, 939.5], [580.7, 1000], [580.7, SH + 60]], K)}${slab(15, 31, 8, 13)}${slab(0, 15, 0, 5)}
<g clip-path="url(#door)">${poly(DOOR, `fill="#ffe08a"`)}${poly([[544, 912], [656, 923], [656, 940], [544, 930]], `fill="#f0b93f"`)}${poly([[544, 867], [656, 878], [656, 886], [544, 875]], `fill="#c98d1c"`)}</g>
<g clip-path="url(#way-out)">${leavers("inside")}</g>
<g clip-path="url(#door)">${panel("door-l", 544, 0)}${panel("door-r", 600, 5.5)}</g>`;
}

const CSS = `${FLIP_CSS}${ROOM_CSS}${PATH_CSS}.room,.shot,.pop,.hurt,.spark,.cell,.chip,.puff{opacity:0}.walker4{transform:translate(330px,912px)}.walker5{transform:translate(1010px,984px)}`;

function motion(hits, killed) {
  const shake = [...hits.map((t) => [t, 9]), [BIG + 0.2, 26]].sort((a, b) => a[0] - b[0]);
  const flinch = shake.map(([t, d]) => `${pct(t - 0.02)}{transform:none}${pct(t + 0.05)}{transform:translate(${d}px,${-d / 2}px)}${pct(t + 0.13)}{transform:translate(${-d / 2}px,${d / 4}px)}${pct(t + 0.22)}{transform:none}`).join("");
  const once = (name, stops) => `@keyframes ${name}{${stops}}.${name}{animation:${name} ${LOOP}s linear infinite backwards}`;
  return `${FLIP_MOTION}
${ROOM_MOTION}
@keyframes blink{0%,60%{opacity:1}61%,100%{opacity:.15}}.blink{animation:blink 1.1s linear infinite}
@keyframes cursor{0%,55%{opacity:1}56%,100%{opacity:0}}.cursor{animation:cursor 1.1s linear infinite}
@keyframes sway{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg)}}.sway{animation:sway 1.6s ease-in-out infinite}
@keyframes tap{0%,52%,100%{transform:none}72%{transform:rotate(5deg)}80%{transform:rotate(5.5deg)}86%{transform:rotate(-.8deg)}92%{transform:none}}.tap{animation:tap 2s ease-in-out infinite}
@keyframes breathe{0%,100%{transform:none}50%{transform:translateY(9px)}}.breathe{animation:breathe 1.8s ease-in-out infinite}
@keyframes glow{0%,42%,50%,100%{opacity:1}45%,47%{opacity:.1}70%{opacity:.55}}.glow{animation:glow 3s linear infinite}
@keyframes flinch{0%{transform:none}${flinch}100%{transform:none}}.flinch{animation:flinch ${LOOP}s linear infinite}
@keyframes cell{0%,100%{opacity:0}40%,60%{opacity:.9}}.cell{animation:cell 5s linear infinite}
@keyframes loose{0%,45%{opacity:1}55%,90%{opacity:0}100%{opacity:1}}.loose{animation:loose 5s linear infinite}
${PATH_MOTION}
${strollMotion()}
${[["inside", [0, THRESHOLD]], ["outside", [THRESHOLD, 1]]].map(([name, shown]) => journey(name, WAY, ROUND, wayLength / (pace(STEP) * TALL) / ROUND, shown)).join("")}
@keyframes door-l{0%,20%,43%,100%{transform:none}24%,38%{transform:translate(-47px,-4.6px)}}.door-l{animation:door-l 14s ease-in-out infinite}
@keyframes door-r{0%,20%,43%,100%{transform:none}24%,38%{transform:translate(47px,4.6px)}}.door-r{animation:door-r 14s ease-in-out infinite}
@keyframes chip{0%{transform:none;opacity:1}7%{transform:translate(calc(var(--x)*.35),-7px) rotate(calc(var(--r)*.3));opacity:1}30%{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:1}38%,100%{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:0}}.chip{animation:chip 2s ease-in infinite}
@keyframes puff{0%{transform:scale(.4);opacity:.95}26%,100%{transform:translate(var(--x),var(--y)) scale(1.6);opacity:0}}.puff{animation:puff 2s ease-out infinite}
@keyframes room{0%{opacity:1}7%,100%{opacity:0}}.room{animation:room ${LOOP}s linear infinite}
@keyframes shot{0%{transform:none;opacity:1}3.5%{transform:translate(var(--x),var(--y)) rotate(20deg);opacity:1}3.6%,100%{opacity:0;transform:translate(var(--x),var(--y))}}.shot{animation:shot ${LOOP}s linear infinite}
@keyframes pop{0%,3.5%{opacity:0;transform:scale(.3)}3.6%{opacity:1}6%{opacity:1;transform:none}7.2%,100%{opacity:0;transform:scale(1.2)}}.pop{animation:pop ${LOOP}s linear infinite}
${once("charge", `0%{opacity:0}${pct(BIG - 0.4)}{opacity:1}${pct(BIG - 0.25)}{opacity:.2}${pct(BIG)}{opacity:1}${pct(BIG + 1)}{opacity:1}${pct(BIG + 1.3)},100%{opacity:0}`)}
${once("beam", `0%,${pct(BIG - 0.01)}{opacity:0}${pct(BIG)}{opacity:1}${pct(BIG + 0.5)}{opacity:.75}${pct(BIG + 0.6)}{opacity:1}${pct(BIG + 1.1)}{opacity:1}${pct(BIG + 1.25)},100%{opacity:0}`)}
${once("draw", `0%,${pct(BIG)}{stroke-dasharray:0 100}${pct(BIG + 0.18)},100%{stroke-dasharray:100 0}`)}
@keyframes march{0%{opacity:0;transform:translateY(30px)}1.5%{opacity:1;transform:none}8%{opacity:1;transform:none}9%,100%{opacity:0}}.march{animation:march ${LOOP}s linear infinite backwards}
${once("fly", `0%,${pct(BIG - 0.01)}{opacity:0;transform:translate(var(--x),var(--y))}${pct(BIG)}{opacity:1;transform:translate(var(--x),var(--y))}${pct(BIG + 0.5)}{opacity:1;transform:none}${pct(BIG + 0.55)},100%{opacity:0;transform:none}`)}
${once("splash", `0%,${pct(BIG + 0.16)}{opacity:0;transform:scale(.2)}${pct(BIG + 0.24)}{opacity:1;transform:scale(1.15)}${pct(BIG + 0.5)}{opacity:1;transform:scale(.9)}${pct(BIG + 0.8)}{opacity:1;transform:none}${pct(BIG + 1.3)},100%{opacity:0;transform:scale(1.3)}`)}
${once("spark", `0%,${pct(BIG + 0.2)}{opacity:0;transform:none}${pct(BIG + 0.24)}{opacity:1}${pct(BIG + 0.9)},100%{opacity:0;transform:translate(var(--x),var(--y))}`)}
${once("word", `0%,${pct(BIG + 0.05)}{opacity:0;transform:scale(.4)}${pct(BIG + 0.2)}{opacity:1;transform:scale(1.12)}${pct(BIG + 0.3)},${pct(BIG + 1.9)}{opacity:1;transform:none}${pct(BIG + 2.1)},100%{opacity:0;transform:none}`)}
${once("damage", `0%,${pct(BIG + 0.2)}{opacity:0;transform:translateY(20px)}${pct(BIG + 0.32)}{opacity:1;transform:translateY(-12px)}${pct(BIG + 1.8)}{opacity:1;transform:translateY(-34px)}${pct(BIG + 2.2)},100%{opacity:0;transform:translateY(-54px)}`)}
${once("hurt", `0%,${pct(BIG + 0.18)}{opacity:0}${pct(BIG + 0.2)},${pct(BIG + 0.27)}{opacity:.9}${pct(BIG + 0.3)}{opacity:0}${pct(BIG + 0.4)},${pct(BIG + 0.46)}{opacity:.7}${pct(BIG + 0.5)},100%{opacity:0}`)}
${once("drain", `0%,${pct(BIG + 0.5)}{transform:none}${pct(BIG + 1.3)},100%{transform:scaleX(0)}`)}
${killed ? `@keyframes land{0%{transform:translateY(-620px)}60%{transform:none}75%{transform:translateY(-34px)}100%{transform:none}}.land{animation:land 1.1s ease-in .1s backwards}` : ""}`;
}

/** What to show before anyone has played. */
export const FRESH = { boss: 0, hp: 5000, max: 5000, squashed: 0, top: null, last: { team: "programming", damage: 42, crit: false, killed: false } };

export function renderScene(state, kit) {
  const { art } = kit, fight = skirmish(state.last.team);
  const defs = SPRITES.map((id) => image(id, art[id])).join("") + Object.keys(BUG).map((id) => image(`bug-${id}`, art[`bug-${id}`])).join("") + image("plate", art.plate) +
    `${roomDefs()}<clipPath id="door"><polygon points="544,867 656,878 656,935 544,924"/></clipPath><clipPath id="way-out"><path d="M544 867L656 878V929H760V1100H400V924H544Z"/></clipPath><filter id="white"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>`;
  const body = `${backdrop()}
<g transform="translate(${WORLD_X} 0)"><use href="#plate" y="${PLATE_Y}"/>
${renderRooms(art)}
${entrance()}
${strollers()}${leavers("outside")}
${settled(art)}</g>
${stamps(art)}
<g class="${state.last.killed ? "land" : ""}">${bug()}</g>
${fight.body}
${bigHit(state.last, kit)}
${hud(state, kit)}
${fight.pointer}`;
  return svg({
    w: SW, h: SH,
    title: `Defend UTC HQ. ${bossName(state.boss)} has ${state.hp} of ${state.max} health left. Click a team's room to attack.`,
    css: CSS + fight.css,
    motion: motion(fight.hits, state.last.killed) + fight.motion,
    defs, body,
  });
}
