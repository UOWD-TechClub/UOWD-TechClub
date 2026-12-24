// The university: the real building, with students around it. The main path runs
// past on the left, and the way from the front doors joins it.

import { ROUND } from "../game/scene.mjs";
import { LEAVES as ARRIVE } from "./about.mjs";
import { OPENINGS, PAINT, PLACES, SIGNS, building } from "./building.mjs";
import { C, CELL, FLIP_CSS, FLIP_MOTION, W, image, logo, n, poses, random, sprite, svg } from "./lib.mjs";
import { FOLK, JOINS, PATH_CSS, PATH_MOTION, STUDENTS, dashes, journey, paving, stroll, traveller, walkTime, walkerSprites } from "./path.mjs";

const H = 28 * CELL, INK = "#10183a", NAVY = "#0a1660", STREET = -1.05;

/** Where the picture is taken from, in the building's metres. The lens is kept level, so walls stay upright. */
export const VIEW = { x: 90, y: -15.5, z: 6.8, yaw: 172.6, f: 700, x0: 430, y0: 404 };
const turn = (VIEW.yaw * Math.PI) / 180, ahead = [Math.cos(turn), Math.sin(turn)];
export function look([x, y, z]) {
  const dx = x - VIEW.x, dy = y - VIEW.y, away = dx * ahead[0] + dy * ahead[1];
  return [VIEW.x0 + (VIEW.f * (dx * ahead[1] - dy * ahead[0])) / away, VIEW.y0 - (VIEW.f * (z - VIEW.z)) / away, away];
}
const r1 = (v) => n(Math.round(v * 10) / 10), dot = (p) => { const [x, y] = look(p); return `${r1(x)} ${r1(y)}`; };
const shape = (pts) => `M${pts.map(dot).join("L")}Z`;
/** How many pixels a metre takes up at a place. */
const metre = (p) => VIEW.f / look(p)[2];
/** The place on the ground that shows at a point of the picture. */
function under(sx, sy, z = 0) {
  const away = (VIEW.f * (VIEW.z - z)) / (sy - VIEW.y0), side = ((sx - VIEW.x0) * away) / VIEW.f;
  return [VIEW.x + ahead[0] * away + ahead[1] * side, VIEW.y + ahead[1] * away - ahead[0] * side, z];
}

/** Glass is lighter where it mirrors the sky. */
const SHEEN = { silver: ["#eef4f7", "#8194ab", 0], sky: ["#4b6590", "#7591bb", 1], slate: ["#41526e", "#5b6f90", 1] };
const fill = (paint) => (SHEEN[paint] ? `url(#g-${paint})` : PAINT[paint]);

/** Neighbouring surfaces of the same colour share one path. */
function draw(faces) {
  const out = []; let last = null;
  for (const f of faces) {
    const key = `${f.paint}|${f.line ?? "rule"}|${f.alpha ?? 1}`, d = f.rules ? f.rules.map(([a, b]) => `M${dot(a)}L${dot(b)}`).join("") : shape(f.pts);
    if (last?.key === key) last.d += d; else out.push((last = { key, d, f }));
  }
  return out.map(({ d, f }) => (f.rules ? `<path d="${d}" fill="none" stroke="${PAINT[f.paint]}" stroke-width="${f.paint.endsWith("Joint") ? 0.5 : 0.6}"/>` : `<path d="${d}" fill="${fill(f.paint)}"${f.alpha ? ` fill-opacity="${f.alpha}"` : ""}${f.line ? ` stroke="${INK}" stroke-width="${n(f.line * 1.25)}"` : ""}/>`)).join("");
}

/** Puts a flat drawing on a wall. The drawing is in metres, with y going down from \`z\`. */
function onWall({ on, u, z, out }, d, x = 0, y = 0, k = 1) {
  const at = (px, py) => dot(on.at(u + x + px * k, z - y - py * k, out));
  let px = 0, py = 0;
  return d.replace(/([MLHVQCZ])([^MLHVQCZ]*)/g, (_, cmd, args) => {
    const v = args.trim() ? args.trim().split(/[\s,]+/).map(Number) : [];
    if (cmd === "Z") return "Z";
    if (cmd === "H") px = v[0]; else if (cmd === "V") py = v[0]; else [px, py] = v.slice(-2);
    if (cmd === "H" || cmd === "V") return `L${at(px, py)}`;
    return cmd + Array.from({ length: v.length / 2 }, (_, i) => at(v[i * 2], v[i * 2 + 1])).join(" ");
  });
}

/** The university's crest and name, as they hang on the building. */
function sign(place, font, shade = "") {
  const put = (d, colour, x, y, k) => `<path d="${onWall(place, d, x, y, k)}" fill="${colour}"/>`;
  const shield = "M0 0L1 .06L2 0V1.5C2 1.95 1.5 2.25 1 2.5C.5 2.25 0 1.95 0 1.5Z", flower = (x) => `M${x} .22L${x + 0.2} .4L${x + 0.12} .62H${x - 0.12}L${x - 0.2} .4Z`;
  let name = "";
  ["UNIVERSITY", "OF WOLLONGONG", "IN DUBAI"].forEach((line, i) => { let x = 2.35; for (const ch of line) { const [wide, d] = font.glyphs[ch]; if (d) name += onWall(place, d, x, 0.62 + i * 0.72, 0.00079); x += wide * 0.00079; } });
  if (shade) return `<g fill-opacity=".5">${put(shield, shade)}<path d="${name}" fill="${shade}"/></g>`;
  return `${put(shield, INK, -0.09, -0.09, 1.09)}${put(shield, "#fff")}${put("M.14 .78H1.86V1.46C1.86 1.84 1.42 2.1 1 2.31C.58 2.1 .14 1.84 .14 1.46Z", "#1d2a4d")}${put(flower(0.45) + flower(1) + flower(1.55), "#1d2a4d")}${put("M.42 1.02L.95 1.12V1.72L.42 1.6ZM1.58 1.02L1.05 1.12V1.72L1.58 1.6Z", "#fff")}<path d="${name}" fill="#fff"/>`;
}

/** A flag on a pole, cut into strips that rise and fall one after another. */
function flag(id, [x, y], cloth) {
  const [px, py] = look([x, y, 0]), k = metre([x, y, 0]), top = py - 11.6 * k, w = 1.75 * k, h = 1 * k, strips = 7, wide = w / strips;
  return `<path d="M${r1(px)} ${r1(py)}V${r1(top)}" stroke="${INK}" stroke-width="4.4"/><path d="M${r1(px)} ${r1(py)}V${r1(top)}" stroke="#eef2fb" stroke-width="2.2"/><circle cx="${r1(px)}" cy="${r1(top - 1)}" r="2.6" fill="${C.yellow}" stroke="${INK}"/>
<g transform="translate(${r1(px + 1.6)} ${r1(top + 4)})">${Array.from({ length: strips }, (_, i) => `<clipPath id="${id}${i}"><rect x="${r1(i * wide - (i ? 0 : 2))}" y="-12" width="${r1(wide + (i === strips - 1 ? 2 : i ? 0.5 : 2.5))}" height="${r1(h + 24)}"/></clipPath><g clip-path="url(#${id}${i})"><g class="wave" style="--a:${n(0.3 + i * 0.45)}px;animation-delay:${n(i * 0.13 - 2)}s"><g transform="scale(${n(w / 40)} ${n(h / 20)})"><path d="M-1 -1H41V21H-1Z" fill="${INK}"/>${cloth}</g></g></g>`).join("")}</g>`;
}
const star = (x, y, r) => `M${Array.from({ length: 14 }, (_, i) => { const a = (i * Math.PI) / 7 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return `${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`; }).join("L")}Z`;
const UAE = `<path d="M0 0H40V20H0Z" fill="#fff"/><path d="M0 0H40V6.7H0Z" fill="#00843d"/><path d="M0 13.3H40V20H0Z" fill="#101010"/><path d="M0 0H10.5V20H0Z" fill="#ef2b2d"/>`;
const AUSTRALIA = `<path d="M0 0H40V20H0Z" fill="#012169"/><path d="M0 0L20 10M20 0L0 10" stroke="#fff" stroke-width="2.4"/><path d="M0 0L20 10M20 0L0 10" stroke="#e4002b" stroke-width="1"/><path d="M10 0V10M0 5H20" stroke="#fff" stroke-width="3.6"/><path d="M10 0V10M0 5H20" stroke="#e4002b" stroke-width="2"/><path d="${star(10, 15, 3)}${star(30, 3.6, 1.7)}${star(30, 16.4, 1.7)}${star(25.6, 9, 1.7)}${star(34.6, 8, 1.7)}${star(32, 11.4, 0.9)}" fill="#fff"/>`;

// ---- The ground in front, in metres. The courtyard opens towards the south-east.
const along = [0.857, -0.515], across = [0.515, 0.857], DOOR = [31.6, 0.3], MOUTH = [42.65, -7.2];
const from = ([x, y], a, c, z = 0) => [x + along[0] * a + across[0] * c, y + along[1] * a + across[1] * c, z];
const TOP = 2.6, TREAD = 0.42, STEPS = 7, FOOT = TOP + TREAD * STEPS, HALF = 3.7;

// ---- The paths, in page pixels: the main one on the left, and the one from the
// steps, which bends into it the way traffic joins a road.
const MAIN = JOINS.campus, LANE = 24.5 * CELL, BEND = 5.5 * CELL, STEP = 0.72;
const LANDING = [[370, 530], [489, 537], [499, 548], [499, 587], [475, 611], [352, 611], [352, 541]];
const BRANCH = [[425, LANE], [BEND, LANE], [MAIN, LANE + BEND - MAIN]], TRUNK = [[MAIN, -CELL], [MAIN, H + CELL]];
const GUIDES = [[[430, 545], [430, 557], [411, LANE], ...BRANCH.slice(1)], TRUNK];

function ground() {
  const rnd = random(5), out = [], left = 98, front = 23 * CELL;
  // Paving with joints that run towards the horizon. It ends in loose tiles.
  const joints = Array.from({ length: 41 }, (_, i) => { const x = i * 47 - 487, f = (440 - VIEW.y0) / (front - VIEW.y0); return `M${x} ${n(front)}L${r1(VIEW.x0 + (x - VIEW.x0) * f)} 440`; }).join("") + [446, 453, 462, 474, 490, 511].map((y) => `M${left} ${y}H${W}`).join("");
  const tiles = []; for (const [row, share] of [[23, 0.8], [24, 0.42], [25, 0.14]]) for (let c = 6; c < 36; c++) if (rnd() < share) tiles.push(`M${n(c * CELL)} ${n(row * CELL)}h${CELL}v${CELL}h-${CELL}z`);
  out.push(`<clipPath id="site"><path d="M${left} 0H${W}V${H}H${left}Z"/></clipPath><g clip-path="url(#site)"><path d="M${left} 440H${W}V${n(front)}H${left}Z${tiles.join("")}" fill="#dfe8fb"/><path d="${joints}" stroke="#c4d3f5" stroke-width="1" fill="none"/>`);
  // Raised lawns either side of the steps, each with a stone edge.
  const lawn = (pts) => {
    const down = pts.map(([x, y]) => [x, y, STREET]), up = pts.map(([x, y]) => [x, y, 0]), wall = pts.slice(1).map((_, i) => [down[i], down[i + 1], up[i + 1], up[i]]), seams = [];
    for (const [a, b, , d] of wall) { const k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let j = 1; j < k; j++) { const x = a[0] + ((b[0] - a[0]) * j) / k, y = a[1] + ((b[1] - a[1]) * j) / k; seams.push(`M${dot([x, y, STREET])}L${dot([x, y, 0])}`); } }
    return `<path d="${wall.map(shape).join("")}" fill="#c3d0ea" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/><path d="${seams.join("")}" stroke="#94a6cf" stroke-width=".7" fill="none"/><path d="${shape(up)}" fill="#f3efe4" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`;
  };
  const west = [[100, 466], [100, 523.5], [352, 519.5], [371, 512], [396, 502]].map(([x, y]) => under(x, y)), east = [[53, -5.6], [55, 0.4], [46.5, 11], [18, 38], [-2, 60]];
  out.push(lawn(west), lawn(east));
  // Grass sits inside the stone edge.
  const grass = [[[100, 460], [100, 519], [350, 515.2], [368, 508.5], [384, 502], [420, 480]], [[528, 525], [642, 529], [724, 505], [833, 463.5], [846, 459], [846, 446], [700, 470], [560, 505]]];
  const turf = (pts) => `M${pts.map((p) => p.map(n).join(" ")).join("L")}Z`;
  out.push(`<path d="${grass.map(turf).join("")}" fill="#58b368"/><clipPath id="turf"><path d="${grass.map(turf).join("")}"/></clipPath><g clip-path="url(#turf)"><path d="${Array.from({ length: 9 }, (_, i) => `M${100 + i * 90} 440L${20 + i * 112} 540H${76 + i * 112}L${145 + i * 90} 440Z`).join("")}" fill="#66c077"/></g>`);
  const tufts = Array.from({ length: 40 }, () => { const west = rnd() < 0.6, x = west ? 104 + rnd() * 240 : 545 + rnd() * 270, y = west ? 497 + rnd() * 17 : 529 - Math.max(0, x - 640) * 0.31 - 3 - rnd() * 14; return `M${r1(x)} ${r1(y)}l1.6 -4 1.6 4 1.6 -4`; }).join("");
  out.push(`<path d="${tufts}" fill="none" stroke="#2f8c4a" stroke-width="1.2"/></g>`);
  return out.join("");
}

/** The courtyard floor with its guide line, and the steps with their handrails. */
function steps() {
  const out = [], drop = (i) => (STREET * i) / STEPS, bar = (d) => `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#e8eefb" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  out.push(`<path d="${shape([from(DOOR, -0.6, -2.6), from(MOUTH, TOP, -HALF), from(MOUTH, TOP, HALF), from(DOOR, -0.6, 2.6)])}" fill="#f4f7ff" stroke="${NAVY}" stroke-width="1.6"/>`);
  const run = Math.hypot(MOUTH[0] - DOOR[0], MOUTH[1] - DOOR[1]) + TOP, lineTo = (a, c) => { const t = a / run, end = from(MOUTH, TOP, 0); return [DOOR[0] + (end[0] - DOOR[0]) * t + across[0] * c, DOOR[1] + (end[1] - DOOR[1]) * t + across[1] * c, 0]; };
  out.push(`<path d="${Array.from({ length: 11 }, (_, i) => { const a = 0.8 + i * 1.35, half = 2.6 + ((HALF - 2.6) * a) / run - 0.12; return `M${dot(lineTo(a, -half))}L${dot(lineTo(a, half))}`; }).join("")}" stroke="#d5e0fc" stroke-width="1" fill="none"/><path d="${Array.from({ length: 9 }, (_, i) => shape([lineTo(1 + i * 1.6, -0.14), lineTo(1.9 + i * 1.6, -0.14), lineTo(1.9 + i * 1.6, 0.14), lineTo(1 + i * 1.6, 0.14)])).join("")}" fill="${C.cobalt}"/>`);
  for (let i = 0; i < STEPS; i++) {
    const a = TOP + i * TREAD, z = drop(i), z2 = drop(i + 1);
    out.push(`<path d="${shape([from(MOUTH, a, -HALF, z), from(MOUTH, a, HALF, z), from(MOUTH, a, HALF, z2), from(MOUTH, a, -HALF, z2)])}" fill="#8fa5d8" stroke="${NAVY}" stroke-width=".9"/><path d="${shape([from(MOUTH, a, -HALF, z2), from(MOUTH, a, HALF, z2), from(MOUTH, a + TREAD, HALF, z2), from(MOUTH, a + TREAD, -HALF, z2)])}" fill="${i % 2 ? "#eef3ff" : "#fff"}" stroke="${NAVY}" stroke-width=".9"/>`);
  }
  // Low stone walls close the steps off at both ends.
  for (const c of [-HALF - 0.3, HALF]) out.push(`<path d="${shape([from(MOUTH, TOP - 0.1, c, 0.12), from(MOUTH, FOOT + 0.1, c, STREET + 0.12), from(MOUTH, FOOT + 0.1, c, STREET), from(MOUTH, TOP - 0.1, c, STREET)])}" fill="#c3d0ea" stroke="${NAVY}" stroke-width="1"/><path d="${shape([from(MOUTH, FOOT + 0.1, c, STREET + 0.12), from(MOUTH, FOOT + 0.1, c + 0.3, STREET + 0.12), from(MOUTH, FOOT + 0.1, c + 0.3, STREET), from(MOUTH, FOOT + 0.1, c, STREET)])}" fill="#c3d0ea" stroke="${NAVY}" stroke-width="1"/><path d="${shape([from(MOUTH, TOP - 0.1, c, 0.12), from(MOUTH, TOP - 0.1, c + 0.3, 0.12), from(MOUTH, FOOT + 0.1, c + 0.3, STREET + 0.12), from(MOUTH, FOOT + 0.1, c, STREET + 0.12)])}" fill="#fffdf6" stroke="${NAVY}" stroke-width="1"/>`);
  for (const c of [-HALF + 0.15, HALF - 0.15]) {
    const at = (a, z) => dot(from(MOUTH, a, c, z)), posts = [[TOP - 0.3, 0], [(TOP + FOOT) / 2, STREET / 2], [FOOT + 0.1, STREET]];
    out.push(bar(`M${at(TOP - 0.9, 0.95)}L${at(TOP - 0.3, 0.95)}L${at(FOOT + 0.1, STREET + 0.95)}L${at(FOOT + 0.7, STREET + 0.95)}`), bar(posts.map(([a, z]) => `M${at(a, z)}L${at(a, z + 0.95)}`).join("")));
  }
  return out.join("");
}

/** Everything that never moves: ground, building, paths and steps. bake.mjs turns it into one picture. */
export function campusStill() {
  const shades = Object.entries(SHEEN).map(([id, [a, b, down]]) => `<linearGradient id="g-${id}" x1="0" y1="0" x2="${1 - down}" y2="${down || 0.25}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${shades}</defs>${ground()}<g stroke-linejoin="round">${draw(building(VIEW.z))}</g>${paving([BRANCH, TRUNK], 1, [LANDING])}${logo(441, 566, 46, "#b9ccfa")}${steps()}</svg>`;
}

export function renderCampus({ art, fonts }) {
  const foot = look(from(MOUTH, FOOT, 0, STREET)), mouth = look(from(MOUTH, TOP, 0)), door = look([...DOOR, 0]), man = (p) => (metre(p) * 1.8) / 100;
  /** Things that stand on the ground, sorted so nearer ones cover the ones behind. */
  const things = [], add = (p, body) => things.push({ away: look(p)[2], body });
  const shadow = (x, y, rx, ry) => `<ellipse cx="${r1(x)}" cy="${r1(y - 1)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${NAVY}" fill-opacity=".3"/>`;
  const stand = (id, p, high, extra = {}) => { const [x, y] = look(p), k = (metre(p) * high) / art[id].h; add(p, `${shadow(x, y, art[id].w * k * 0.42, Math.max(2, art[id].w * k * 0.07))}${sprite(id, art[id], x, y, k, extra)}`); };
  const sway = (id, p, high, late) => { const [x, y] = look(p); stand(id, p, high, { cls: "sway", style: `transform-origin:${r1(x)}px ${r1(y)}px;animation-delay:-${n(late)}s` }); };
  const people = (id, p, high, every, flip = false) => { const [x, y] = look(p), k = (metre(p) * high) / art[`${id}-a`].h; add(p, `${shadow(x, y, art[`${id}-a`].w * k * 0.42, 2.6)}${poses(id, art, x, y, k, { every, flip })}`); };

  PLACES.trees.forEach(([x, y], i) => sway("streettree", [x, y, 0], 5.2, i * 0.7));
  stand("totem", [...PLACES.totem, 0], 4.2); [[826, 463], [800, 470]].forEach(([x, y], i) => sway("fanpalm", under(x, y), 8.6, i * 0.9));
  stand("planter", [52.6, 9, STREET], 4); stand("planter", [43.5, 18.4, STREET], 4); stand("flowers", under(128, 508), 1.4); stand("flowers", under(352, 508), 1.4); stand("flowers", [51, 0.4, 0], 1.4); stand("flowers", [34, 21, 0], 1.6);
  stand("roo1", [46.6, 7.4, 0], 2.7); stand("roo2", [41.6, 13, 0], 2.3);
  people("reader", under(196, 515), 1.5, 3.4); people("friends", under(268, 515), 1.55, 2.6); people("selfie", under(560, 568, STREET), 1.9, 2.3); people("five", under(660, 566, STREET), 1.9, 1.7); people("coffee", under(806, 562, STREET), 1.95, 1.5);
  add([51, -4.4, 0], flag("uae", PLACES.poles[0], UAE)); add([48.4, -0.9, 0], flag("aus", PLACES.poles[1], AUSTRALIA));

  // Someone strolls along the front, and someone rides a scooter up and down.
  const lane = 588, walk = stroll({ id: "walker4", step: STEP, begin: -9, size: (metre(under(0, lane, STREET)) * 1.85) / 100, from: [530, lane], to: [W + 30, lane] }); add(under(600, lane, STREET), walk.body);
  const ride = 612, size = (metre(under(0, ride, STREET)) * 2.05) / art["scooter-a"].h, riding = (x, turn) => `transform:translate(${n(x)}px,${ride}px) scaleX(${turn})`;
  add(under(600, ride, STREET), `<g class="ride">${shadow(0, 0, 16, 2.6)}${poses("scooter", art, 0, 0, size, { every: 0.9 })}</g>`);

  // Three walk down the main path. Three more come out of the doors and join it between them.
  const down = [[MAIN, 0], [MAIN, H], [MAIN, H + 42]], downTime = walkTime(down, STEP, 0.4), leave = ARRIVE + walkTime(down.slice(0, 2), STEP, 0.4);
  const out = [[door[0], door[1], man([...DOOR, 0])], [mouth[0], mouth[1], man(from(MOUTH, TOP, 0))], [foot[0], foot[1], man(from(MOUTH, FOOT, 0, STREET))], [432, 562, 0.36], [412, LANE + 8, 0.38], [BEND, LANE + 8, 0.4], [MAIN, LANE + BEND - MAIN + 8, 0.4], [MAIN, H, 0.4], [MAIN, H + 42, 0.4]], outTime = walkTime(out, STEP), start = leave + 7 - walkTime(out.slice(0, -1), STEP);
  const trio = (name, folk, size, begin, route) => folk.map((who, i) => traveller(name, who, size, STEP, n(begin + i * 14 - ROUND * 2), route)).join("");

  const names = [...new Set([...walkerSprites([...FOLK, ...STUDENTS]), "walker4", ...["friends", "reader", "scooter", "five", "selfie", "coffee"].flatMap((p) => [`${p}-a`, `${p}-b`]), "planter", "fanpalm", "streettree", "flowers", "totem", "roo1", "roo2", "lamp", "bench", "campus-still"])];
  const rnd = random(77), cells = Array.from({ length: 26 }, () => [Math.floor(rnd() * 36), Math.floor(rnd() * 17), rnd()]);
  const cloud = (y, k, late, wide) => `<g class="cloud" style="animation-duration:${wide}s;animation-delay:-${late}s"><path transform="translate(0 ${y}) scale(${k})" d="M0 24H12V12H24V0H60V8H72V16H92V24H104V36H0Z" fill="#e3edff"/></g>`;
  const faces = building(VIEW.z), panes = (...paints) => faces.filter((f) => f.pts && !f.alpha && paints.includes(f.paint)).map((f) => shape(f.pts)).join("");
  const lines = `${Array.from({ length: 36 }, (_, i) => `M${n(i * CELL)} 0V${H}`).join("")}${Array.from({ length: 28 }, (_, i) => `M0 ${n(i * CELL)}H${W}`).join("")}`;
  const beside = (id, x, y, k) => `${shadow(x, y, art[id].w * k * 0.45, 3)}${sprite(id, art[id], x, y, k)}`;

  return {
    leaves: leave,
    picture: svg({
      w: W, h: H,
      title: "The University of Wollongong in Dubai: the campus building in Dubai Knowledge Park, with students walking, reading and riding around it.",
      css: `${FLIP_CSS}${PATH_CSS}${walk.css}.ride{${riding(560, 1)}}`,
      motion: `${FLIP_MOTION}${PATH_MOTION}${walk.motion}${journey("pass", down, ROUND, downTime / ROUND)}${journey("leave", out, ROUND, outTime / ROUND)}
@keyframes ride{0%{${riding(W + 40, -1)}}42%{${riding(536, -1)}}42.1%{${riding(536, 1)}}84%,100%{${riding(W + 40, 1)}}}.ride{animation:ride 19s linear -4s infinite}
@keyframes wave{0%,100%{transform:translateY(calc(var(--a)*-1))}50%{transform:translateY(var(--a))}}.wave{animation:wave 1.3s ease-in-out infinite}
@keyframes sway{0%,100%{transform:rotate(-1.3deg)}50%{transform:rotate(1.5deg)}}.sway{animation:sway 3.4s ease-in-out infinite}
@keyframes cloud{0%{transform:translateX(-160px)}100%{transform:translateX(${W + 60}px)}}.cloud{animation:cloud 70s linear infinite}
@keyframes mirror{0%{transform:translateX(-10px)}100%{transform:translateX(${W}px)}}.mirror{animation:mirror 52s linear infinite}
@keyframes cell{0%,100%{opacity:.25}50%{opacity:1}}.cell{animation:cell 5s ease-in-out infinite}`,
      defs: `${names.map((id) => image(id, art[id])).join("")}<clipPath id="panes"><path d="${panes("sky", "silver", "slate")}"/></clipPath><clipPath id="open"><path d="${OPENINGS.map(shape).join("")}${panes("slate")}"/></clipPath>`,
      body: `<rect width="${W}" height="${H}" fill="#fff"/><path d="${lines}" stroke="${C.line}" stroke-width="1.1"/>${cells.map(([x, y, k]) => `<rect class="cell" style="animation-delay:-${n(k * 5)}s" x="${n(x * CELL)}" y="${n(y * CELL)}" width="${CELL}" height="${CELL}" fill="${k < 0.4 ? "#d9f1fd" : C.pale}"/>`).join("")}
${cloud(46, 1, 8, 74)}${cloud(150, 0.8, 52, 90)}${cloud(250, 0.7, 30, 82)}<use href="#campus-still" transform="scale(${n(W / art["campus-still"].w)})"/>
<g clip-path="url(#open)"><g clip-path="url(#panes)">${sign({ ...SIGNS[0], u: SIGNS[0].u + 1.1, z: SIGNS[0].z - 0.9 }, fonts.sign, "#0c1428")}${[[150, 1.1, 5], [232, 0.8, 30], [350, 0.9, 18], [452, 0.7, 41]].map(([y, k, late]) => `<g class="mirror" style="animation-delay:-${late}s"><path transform="translate(0 ${y}) scale(${k})" d="M0 24H12V12H24V0H60V8H72V16H92V24H104V36H0Z" fill="#fff" fill-opacity=".15"/></g>`).join("")}</g></g>${SIGNS.map((s) => sign(s, fonts.sign)).join("")}
${dashes(GUIDES)}
${things.sort((a, b) => b.away - a.away).map((t) => t.body).join("\n")}${beside("lamp", 214, 652, 0.55)}${beside("bench", 274, 652, 0.5)}${beside("lamp", 334, 652, 0.55)}${trio("leave", STUDENTS, 1, start, out)}${trio("pass", FOLK, 0.4, ARRIVE, down)}`,
    }),
  };
}
