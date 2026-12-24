// The club in numbers: an arcade where four machines play themselves. Each one
// counts up to a real number, one after the other: 60 members walk in, 70
// events light up, 8 teams are picked, 3 trophies land.

import { ROUND } from "../game/scene.mjs";
import { HIDDEN, MOTION, bubbles, bulbs, glow, late, pick, plate, twinkle } from "./effects.mjs";
import { BAND_MOTION, band } from "./ground.mjs";
import { C, CELL, FLIP_CSS, FLIP_MOTION, W, chamfer, image, n, poses, svg, text } from "./lib.mjs";
import { CROWD, JOINS, PATH_CSS, PATH_MOTION, journey, march, road, walkTime, walkerSprites } from "./path.mjs";
import { SCREEN_CSS, SCREEN_MOTION } from "./screens.mjs";

const ROWS = 24, H = ROWS * CELL, NAVY = "#0a1660", DARK = "#0b1430", STEP = 0.72, SIZE = 0.4;
/** The hall is drawn at twice the size it is shown. */
const K = 0.5, LEFT = 5, TOP = 150, at = (x, y) => [LEFT + x * K, TOP + y * K];

/** The path comes in on the left, crosses over and goes down on the right. */
const LANE = 3.5 * CELL, EAST = [[JOINS.campus, 0], [JOINS.campus, LANE], [JOINS.right, LANE]], SOUTH = [[JOINS.right, LANE], [JOINS.right, H], [JOINS.right, H + 42]];

/** One show lasts 16 seconds: 320 ticks of the shared clock. */
const SHOW = 16, pc = (tick) => `${Math.round((tick / 320) * 1e5) / 1e3}%`, before = (tick) => `${Math.round((tick / 320) * 1e5 - 5) / 1e3}%`;

/** x is the machine's middle in the hall, `from` and `to` are the ticks it counts in. */
const MACHINES = [
  { name: "MEMBERS", count: 60, x: 294, hue: "#7df4ff", from: 10, to: 70 },
  { name: "EVENTS", count: 70, x: 574, hue: "#ffdf5a", from: 90, to: 160 },
  { name: "TEAMS", count: 8, x: 856, hue: "#9bff8a", from: 180, to: 244 },
  { name: "AWARDS", count: 3, x: 1136, hue: "#ffc04d", from: 252, to: 312 },
];
const LANDS = [264, 284, 304];

/** Every event since the club began, in date order, by kind: Cyber, Programming, AI, coMmunity, Industry, Engineering, Design. */
const EVENTS = "CPPPAMCMIEDAIPEIAAPPEAPAEDEIEPAEIAPMMEAPEAACIAEICEIMAPAAAEPACAMPCCIACM";
const KINDS = { C: "#fd4747", P: "#3cdc6a", A: "#ffd303", M: "#ff8a1f", I: "#22c1d6", E: "#9b6bff", D: "#ff5fa8" };

/** Who stands for each team in the choose-your-team game: sprite, where its face is, and the team's colour. */
const FACES = [["leader", 43, "#1042d6"], ["coder", 42, "#2fae4e"], ["vr", 47, "#f0b400"], ["laptop", 53, "#e23b3b"], ["host", 40, "#ff8a1f"], ["photo", 42, "#fd2b90"], ["solder", 40, "#8c59f9"], ["lab", 36, "#22a7d6"]];

const PLAYERS = [["welcomer", 214, 650, 1.1], ["cheer", 398, 652, 0.7], ["dancer", 572, 598, 0.6], ["gamer1", 758, 650, 0.5], ["gamer2", 926, 650, 0.6], ["clawer", 1066, 650, 1.2], ["popcorn", 1300, 650, 1.4]];
const SPRITES = ["arcade", "cup", "starcup", "bulbcup", "claw-open", "claw-shut", ...PLAYERS.flatMap(([id]) => [`${id}-a`, `${id}-b`]), ...FACES.map(([id]) => `${id}-a`), ...walkerSprites(CROWD)];

// ---- The boards with the numbers. Digits roll past a window, like on a slot machine.
const DIGIT = 56, WIDE = 128, HIGH = 70;
function board({ name, count, x, hue }, i, { head }) {
  const [cx] = at(x, 0), y = TOP + 55, two = count > 9, rolls = Math.ceil((count + 1) / 10), clip = `board${i}`;
  const across = 10, down = 5, spots = [];
  for (let k = 0; k <= across; k++) spots.push([cx - WIDE / 2 + 13 + ((WIDE - 26) * k) / across, y + 4.4]);
  for (let k = 0; k <= down; k++) spots.push([cx + WIDE / 2 - 4.4, y + 13 + ((HIGH - 26) * k) / down]);
  for (let k = across; k >= 0; k--) spots.push([cx - WIDE / 2 + 13 + ((WIDE - 26) * k) / across, y + HIGH - 4.4]);
  for (let k = down; k >= 0; k--) spots.push([cx - WIDE / 2 + 4.4, y + 13 + ((HIGH - 26) * k) / down]);
  const strip = (packs) => Array.from({ length: packs }, (_, k) => `<use href="#digits" y="${k * DIGIT * 10}"/>`).join("");
  return `<path d="${chamfer(cx - WIDE / 2, y, WIDE, HIGH, 11)}" fill="#fff" stroke="${NAVY}" stroke-width="3.4"/><path d="${chamfer(cx - WIDE / 2 + 8, y + 8, WIDE - 16, HIGH - 16, 6)}" fill="#070d2b" stroke="${NAVY}" stroke-width="2.2"/><clipPath id="${clip}"><path d="${chamfer(cx - WIDE / 2 + 9, y + 9, WIDE - 18, HIGH - 18, 5)}"/></clipPath>
<g clip-path="url(#${clip})"><g transform="translate(${n(cx)} ${n(y + HIGH / 2)})" color="${hue}">${two ? `<g transform="translate(-21.5)"><g class="tens${i}">${strip(1)}</g></g><g transform="translate(21.5)"><g class="ones${i}">${strip(rolls)}</g></g>` : `<g class="ones${i}">${strip(1)}</g>`}</g><use href="#mesh" x="${n(cx)}" y="${n(y)}"/><rect class="hit${i}" x="${n(cx - WIDE / 2)}" y="${n(y)}" width="${WIDE}" height="${HIGH}" fill="${hue}"/></g>
<path d="${spots.map(([a, b]) => `M${n(a)} ${n(b)}h.01`).join("")}" stroke="#c98d1c" stroke-width="5" stroke-linecap="round"/>${bulbs("#ffe66b", 2.2, ...spots.map((s) => s.map(n)))}
<path d="${chamfer(cx - 57, TOP + 123, 114, 25, 6)}" fill="${NAVY}" stroke="#fff" stroke-width="2"/>${text(head, name, cx, TOP + 141.3, 16.5, { fill: "#fff", anchor: "middle" })}`;
}
const boardCSS = MACHINES.map(({ count }, i) => `.ones${i}{transform:translateY(${-count * DIGIT}px)}.tens${i}{transform:translateY(${-Math.floor(count / 10) * DIGIT}px)}.hit${i}{opacity:0}`).join("");
const boardMotion = MACHINES.map(({ count, from, to }, i) => {
  const y = (v) => `transform:translateY(${-v * DIGIT}px)`, last = Math.floor(count / 10), hit = `@keyframes hit${i}{0%,${before(to)}{opacity:0}${pc(to)}{opacity:.75}${pc(to + 8)},100%{opacity:0}}.hit${i}{animation:hit${i} ${SHOW}s linear infinite}`;
  if (count === 3) return `@keyframes ones${i}{0%{${y(3)}}${pc(from)}{${y(0)}}${LANDS.map((t, k) => `${pc(t)}{${y(k + 1)}}`).join("")}}.ones${i}{animation:ones${i} ${SHOW}s step-end infinite}${hit}`;
  const roll = (name, end, easing) => `@keyframes ${name}{0%,${before(from)}{${y(end)}}${pc(from)}{${y(0)}}${pc(to)},100%{${y(end)}}}.${name}{animation:${name} ${SHOW}s ${easing} infinite}`;
  return `${roll(`ones${i}`, count, count > 9 ? "linear" : `steps(${count})`)}${count > 9 ? roll(`tens${i}`, last, `steps(${last})`) : ""}${hit}`;
}).join("");

/** Dark covers that slide away, so a row fills from left to right in time with the number. */
const covers = (name, rows, per, ticks, from) => ({
  at: (x, y, w, h, fill, k) => `<rect class="${name}${k}" style="transform-origin:${n(x + w)}px 0" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"/>`,
  css: Array.from({ length: rows }, (_, k) => `.${name}${k}{transform:scaleX(0)}`).join(""),
  motion: Array.from({ length: rows }, (_, k) => { const a = from + k * per * ticks, b = a + per * ticks; return `@keyframes ${name}${k}{0%,${before(from)}{transform:scaleX(0)}${pc(from)}${a > from ? `,${pc(a)}` : ""}{transform:scaleX(1)}${pc(b)},100%{transform:scaleX(0)}}.${name}${k}{animation:${name}${k} ${SHOW}s ${ticks > 1 ? `steps(${per})` : "linear"} infinite}`; }).join(""),
});
const queue = covers("queue", 5, 12, 1, 10), wall = covers("wall", 7, 10, 1, 90), team = covers("team", 2, 4, 8, 180);

/** Sixty people, five rows of twelve. */
function members() {
  const x0 = 203, y0 = 306, dx = 14.2, dy = 22.8, spots = Array.from({ length: 60 }, (_, i) => [x0 + (i % 12) * dx + dx / 2, y0 + Math.floor(i / 12) * dy]), of = (count, k, shift = 0) => spots.filter((_, i) => (i * 7 + shift + Math.floor(i / 12) * 3) % count === k);
  const dots = (list, dy2, size, fill) => `<path d="${list.map(([x, y]) => `M${n(x)} ${n(y + dy2)}h.01`).join("")}" stroke="${fill}" stroke-width="${size}" stroke-linecap="round"/>`;
  return `<g class="shuffle">${["#fff", "#4d86ff", "#7df4ff", "#ffd84d"].map((fill, k) => `<path d="${of(4, k).map(([x, y]) => `M${n(x - 5)} ${n(y + 19)}v-4q0 -4 5 -4t5 4v4z`).join("")}" fill="${fill}"/>`).join("")}${["#2b1a12", "#6b3f1f", "#1b2d6e"].map((fill, k) => dots(of(3, k, 1), 5.6, 9.6, fill)).join("")}${["#ffd2a8", "#c98a5a", "#8d5a3a"].map((fill, k) => dots(of(3, k, 2), 7.2, 7.4, fill)).join("")}${Array.from({ length: 5 }, (_, k) => queue.at(x0 - 1, y0 - 1 + k * dy, dx * 12 + 2, dy, DARK, k)).join("")}</g>`;
}
/** Seventy events, each in the colour of its kind. */
function events() {
  const x0 = 484, y0 = 300, dx = 17.2, dy = 17.6, box = (i) => `M${n(x0 + (i % 10) * dx + 1.3)} ${n(y0 + Math.floor(i / 10) * dy + 1.3)}h14.6v15h-14.6z`, all = [...EVENTS].map((_, i) => i);
  return `${Object.entries(KINDS).map(([kind, fill]) => `<path d="${all.filter((i) => EVENTS[i] === kind).map(box).join("")}" fill="${fill}"/>`).join("")}<path d="${all.map((i) => `M${n(x0 + (i % 10) * dx + 3)} ${n(y0 + Math.floor(i / 10) * dy + 4)}h8`).join("")}" stroke="#fff" stroke-opacity=".6" stroke-width="2.6"/>${[0, 1].map((k) => `<path class="disco" ${late(k * 0.6)} d="${all.filter((i) => ((i % 10) + Math.floor(i / 10)) % 2 === k).map(box).join("")}" fill="${DARK}"/>`).join("")}${Array.from({ length: 7 }, (_, k) => wall.at(x0, y0 + k * dy, dx * 10, dy, DARK, k)).join("")}`;
}
/** Eight teams on a choose-your-player screen. */
const seat = (i) => [757 + (i % 4) * 51.5, 304 + Math.floor(i / 4) * 59.5], HOPS = [[0, 7], [16, 2], [30, 5], [46, 0], [62, 6], [78, 3], [94, 1], [110, 4], [126, 7], [142, 2], [158, 5], [172, 0], ...Array.from({ length: 8 }, (_, i) => [180 + i * 8, i]), [252, 4], [268, 1], [284, 6], [302, 3]];
const teams = () => `${FACES.map(([id, face, hue], i) => { const [x, y] = seat(i); return `<svg x="${x}" y="${y}" width="47" height="54" viewBox="${face - 26} -3 52 59.7"><rect x="${face - 26}" y="-3" width="52" height="60" fill="${hue}"/><path d="M${face - 26} 57L${face + 26} 20V57Z" fill="#fff" fill-opacity=".22"/><use href="#${id}-a"/></svg>`; }).join("")}${[0, 1].map((k) => team.at(756, 303 + k * 59.5, 206, 56, DARK, k).replace("<rect ", '<rect fill-opacity=".84" ')).join("")}<g class="choose"><rect x="757" y="304" width="47" height="54" fill="none" stroke="${NAVY}" stroke-width="8"/><rect x="757" y="304" width="47" height="54" fill="none" stroke="#ffe14d" stroke-width="4.5"/></g>`;

/** Three trophies under the claw. The claw sets them down one after the other. */
const SEATS = [1070, 1140, 1209], CUPS = ["cup", "starcup", "bulbcup"], FLOOR = 430, UP = -52;
const awards = (art) => `<clipPath id="glass"><path d="M1006 292H1254V462H1006Z"/></clipPath><g clip-path="url(#glass)"><path d="M1006 303H1254" stroke="${NAVY}" stroke-width="10"/><path d="M1006 303H1254" stroke="#c9d6f5" stroke-width="5"/>${CUPS.map((id, i) => { const s = 58 / art[id].h; return `<g class="land${i}"><use href="#${id}" transform="translate(${n(SEATS[i] - (art[id].w * s) / 2)} ${FLOOR - 58}) scale(${n(s)})"/></g>`; }).join("")}
<g class="reach"><path d="M0 -200V${FLOOR - 108}" stroke="${NAVY}" stroke-width="7"/><path d="M0 -200V${FLOOR - 108}" stroke="#c9d6f5" stroke-width="3"/>${[["claw-open", "loose-grip"], ["claw-shut", "tight-grip"]].map(([id, cls]) => { const s = 0.5; return `<g class="${cls}"><use href="#${id}" transform="translate(${n(-art[id].w * s / 2)} ${FLOOR - 112}) scale(${s})"/></g>`; }).join("")}</g>
<path d="M1020 440L1150 292H1186L1038 462H1020ZM1070 462L1222 292H1236L1088 462Z" fill="#fff" fill-opacity=".13"/></g>`;
const grip = LANDS.flatMap((t) => [[t - 12, 1], [t - 1, 0]]), gripStops = (shown) => [[0, 0], ...grip].map(([t, on]) => `${pc(t)}{opacity:${on === shown ? 1 : 0}}`).join("");
const awardsCSS = `.reach{transform:translate(1209px,${UP}px)}.tight-grip{opacity:0}`;
const go = (x, y) => `transform:translate(${x}px,${y}px)`;
const awardsMotion = `@keyframes reach{0%{${go(1209, UP)}}${pc(60)}{${go(1070, UP)}}${pc(120)}{${go(1209, UP)}}${pc(180)}{${go(1070, UP)}}${pc(228)}{${go(1140, UP)}}${pc(246)},${pc(252)}{${go(1070, UP)}}${LANDS.map((t, i) => `${pc(t - 4)},${pc(t)}{${go(SEATS[i], 0)}}${pc(t + 5)}{${go(SEATS[i], UP)}}${pc(t + 8)}{${go(SEATS[Math.min(2, i + 1)], UP)}}`).join("")}100%{${go(1209, UP)}}}.reach{animation:reach ${SHOW}s linear infinite}
@keyframes loose-grip{${gripStops(0)}}.loose-grip{animation:loose-grip ${SHOW}s step-end infinite}@keyframes tight-grip{${gripStops(1)}}.tight-grip{animation:tight-grip ${SHOW}s step-end infinite}
${LANDS.map((t, i) => `@keyframes land${i}{0%,${before(252)}{opacity:1;transform:none}${pc(252)},${before(t - 12)}{opacity:0;transform:translateY(${UP}px)}${pc(t - 12)}{opacity:1;transform:translateY(${UP}px)}${pc(t - 4)},100%{opacity:1;transform:none}}.land${i}{animation:land${i} ${SHOW}s linear infinite}`).join("")}`;

/** A ceiling lamp shines on the machine that is counting. */
const lights = () => [306, 577, 851, 1130].map((x, i) => `<path class="shine${i}" d="M${x - 15} 96H${x + 15}L${x + 150} 606H${x - 150}Z" fill="#fff3a8"/>`).join("");
const lightsMotion = MACHINES.map(({ from, to }, i) => `@keyframes shine${i}{0%,${pc(from - 6)}{opacity:0}${pc(from)},${pc(to + 4)}{opacity:.26}${pc(to + 12 > 320 ? 320 : to + 12)}${to + 12 < 320 ? ",100%" : ""}{opacity:0}}.shine${i}{animation:shine${i} ${SHOW}s linear infinite}`).join("");

export function renderArcade(arrive, { art, fonts }) {
  const { head, mono } = fonts, east = walkTime(EAST, STEP, SIZE), south = walkTime(SOUTH, STEP, SIZE), dock = TOP + 285, bend = W - 4.5 * CELL, [px, py] = at(732, 676);
  const players = PLAYERS.map(([id, x, y, every], i) => { const [a, b] = at(x, y); return `<ellipse cx="${n(a)}" cy="${n(b - 1)}" rx="22" ry="4.5" fill="#050b30" fill-opacity=".5"/>${poses(id, art, a, b, K, { every, delay: i * 0.23 })}`; }).join("");
  const mesh = `<g id="mesh"><path d="${Array.from({ length: 34 }, (_, i) => `M${n(-55 + i * 3.3)} 8V${HIGH - 8}`).join("")}${Array.from({ length: 17 }, (_, i) => `M-56 ${n(9 + i * 3.3)}H56`).join("")}" stroke="#070d2b" stroke-opacity=".3" stroke-width=".9"/></g>`;
  const digits = `<g id="digits">${Array.from({ length: 10 }, (_, d) => text(head, String(d), 0, d * DIGIT + 22.5, 64, { fill: "currentColor", anchor: "middle" })).join("")}</g>`;
  const picture = svg({
    w: W, h: H,
    title: "The club in numbers: 60 members, 70 events, 8 teams and 3 awards. Founded in 2022.",
    css: `${FLIP_CSS}${PATH_CSS}${SCREEN_CSS}${HIDDEN}${boardCSS}${queue.css}${wall.css}${team.css}${awardsCSS}.disco,.pad,.shine0,.shine1,.shine2,.shine3{opacity:0}.choose{transform:translate(154.5px,59.5px)}`,
    motion: `${FLIP_MOTION}${PATH_MOTION}${BAND_MOTION}${pick(MOTION + SCREEN_MOTION, "twinkle chase bubble lit")}
${journey("east", EAST, ROUND, east / ROUND)}${journey("south", SOUTH, ROUND, south / ROUND)}${boardMotion}${queue.motion}${wall.motion}${team.motion}${awardsMotion}${lightsMotion}
@keyframes shuffle{0%{transform:translate(-3px,0)}25%{transform:translate(0,-2.5px)}50%{transform:translate(3px,0)}75%{transform:translate(0,-2.5px)}}.shuffle{animation:shuffle 1.2s step-end infinite}
@keyframes disco{0%{opacity:.34}50%{opacity:0}}.disco{animation:disco 1.2s step-end infinite}
@keyframes pad{0%{opacity:.9}25%{opacity:0}}.pad{animation:pad 1.2s step-end infinite}
@keyframes choose{${HOPS.map(([t, i]) => { const [x, y] = seat(i); return `${pc(t)}{transform:translate(${n(x - 757)}px,${n(y - 304)}px)}`; }).join("")}}.choose{animation:choose ${SHOW}s step-end infinite}`,
    defs: `${[...new Set(SPRITES)].map((id) => image(id, art[id])).join("")}${digits}${mesh}`,
    body: `${band(ROWS, 41, (row) => (row < 9 ? JOINS.campus : JOINS.right))}
${road([{ points: [[LEFT + 676, dock], [bend, dock], [JOINS.right, dock + JOINS.right - bend]], wide: 2 * CELL }, [[JOINS.campus, -CELL], [JOINS.campus, LANE], [JOINS.right, LANE], [JOINS.right, H + CELL]]])}
<g transform="translate(${LEFT} ${TOP}) scale(${K})"><use href="#arcade"/>${bulbs("#fff", 11, ...Array.from({ length: 20 }, (_, i) => [n(142 + i * 61.4), 34]), ...[72, 131, 188, 243, 302, 360, 418, 477, 537, 595, 658, 721, 783, 847, 908, 973, 1043, 1109, 1172, 1233, 1290, 1346, 1400].map((x) => [x, 676]))}
<path class="lit" d="M69 175L131 205M1326 200L1414 165M1378 264Q1386 250 1410 256" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>${lights()}<path d="M197 300H378V424H193ZM483 298H658V425H483ZM753 299H964L967 425H750Z" fill="${DARK}"/>${members()}${events()}${teams()}${awards(art)}${glow("#fff", [506, 439, 30, 8], [570, 439, 30, 8], [634, 439, 30, 8])}
${["M487 533H566L560 556H476Z", "M582 533H656L668 556H578Z", "M579 561H672L682 586H582Z", "M470 561H559L556 586H460Z"].map((d, i) => `<path class="pad" ${late(1.2 - i * 0.3)} d="${d}" fill="#fff"/>`).join("")}${bubbles([1312, 424], [1336, 430])}${twinkle([1088, 384, 12], [1140, 380, 12], [1216, 384, 12])}</g>
${MACHINES.map((m, i) => board(m, i, fonts)).join("")}${players}${plate(head, "HIGH SCORES", LEFT + 366, TOP + 3, 262, 31)}
<path d="${chamfer(px - 78, py - 13, 156, 26, 7)}" fill="#fff" stroke="${NAVY}" stroke-width="2.6"/>${text(mono, "FOUNDED 2022", px, py + 5.6, 16.5, { anchor: "middle", fill: C.cobalt })}
${march("east", EAST, { arrive, every: ROUND, size: SIZE, step: STEP })}${march("south", SOUTH, { arrive: arrive + east, every: ROUND, size: SIZE, step: STEP })}`,
  });
  return { picture, leaves: arrive + east + walkTime(SOUTH.slice(0, 2), STEP, SIZE) };
}
