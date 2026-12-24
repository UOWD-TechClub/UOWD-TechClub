// The eight teams, each on its own island beside the path. A world has scenery,
// moving parts, and a board for everyone who leads the team.

import { ROUND } from "../game/scene.mjs";
import { C, CELL, FLIP_CSS, FLIP_MOTION, W, chamfer, image, n, poses, random, sprite, svg, text, textWidth } from "./lib.mjs";
import { FOLK, JOINS, PATH_CSS, PATH_MOTION, STUDENTS, front, journey, road, walkTime } from "./path.mjs";
import { ROSTER } from "./roster.mjs";

const H = 16 * CELL, NAVY = "#0a1660", GOLD = "#ffc93c";
const ISLE = { x: 5 * CELL, y: CELL, w: 30 * CELL, h: 13 * CELL }, SIDE = 13;
const MAIN = JOINS.campus, DOCK = [6.2 * CELL, 9.5 * CELL], STEP = 0.72, SIZE = 0.4;

/** Boards that hold a name. \`zone\` is the writing area, as fractions of the picture. */
const BOARDS = {
  monitor: { zone: [0.1, 0.15, 0.9, 0.61], name: "#fff", role: "#5dff9e" },
  holo: { zone: [0.09, 0.09, 0.91, 0.41], name: "#0b2f9e", role: "#0a56c9" },
  steel: { zone: [0.15, 0.32, 0.85, 0.77], name: "#fff", role: "#ff8d8d" },
  marquee: { zone: [0.14, 0.17, 0.86, 0.55], name: NAVY, role: "#d9480f" },
  slate: { zone: [0.13, 0.515, 0.89, 0.865], name: "#fff", role: "#ff8cc4" },
  easel: { zone: [0.18, 0.2, 0.82, 0.68], name: "#fff", role: "#ffe27a" },
  book: { zone: [0.1, 0.1, 0.47, 0.6], second: [0.53, 0.1, 0.9, 0.6], name: NAVY, role: "#8a5a16" },
};

/**
 * One entry per world, in the order the path passes them. Things are
 * [picture, x, feet y, width, movement]. People are [name, x, feet y, faces left,
 * and the feet y to sort by, when they stand on something].
 */
export const WORLDS = [
  { id: "core", title: "CORE TEAM", floor: ["#e9efff", "#dbe5ff"], side: "#1042d6", tint: "#b9ccfa",
    boards: ["pennant", 110, [240, 366, 492, 618, 744], 316], things: [["clock", 436, 160, 76, "tick"], ["flags3", 556, 154, 120, "breeze"], ["fountain2", 742, 166, 112, "water"]], people: [["presenter", 656, 160]] },
  { id: "programming", title: "PROGRAMMING", floor: ["#3fcf85", "#35c17a"], side: "#158a52", tint: "#8fe6b8",
    boards: ["monitor", 200, [304, 520], 318], things: [["server", 498, 150, 62, "leds"], ["brackets", 614, 142, 112, "pulse"], ["cloud2", 764, 138, 92, "bits"], ["duck", 684, 224, 72, "bob"], ["mug", 676, 318, 84, "steam"], ["pixeltree", 780, 236, 62, "sway"]], people: [["hacker", 776, 318, true]] },
  { id: "ai", title: "AI", floor: ["#ffdc5c", "#ffd445"], side: "#d99a00", tint: "#ffeaa0",
    boards: ["holo", 188, [304, 514], 322], things: [["neural", 414, 162, 108, "nodes"], ["chip", 560, 146, 96, "core"], ["brain", 706, 164, 104, "think"], ["dog", 772, 320, 70, "wag"], ["robot3", 668, 322, 102, "wave"]], people: [["tablet", 262, 116]] },
  { id: "cyber", title: "CYBER", floor: ["#39425f", "#323a55"], side: "#c22f36", tint: "#ff9a9a",
    boards: ["steel", 200, [304, 520], 322], things: [["firewall", 398, 152, 118, "flames"], ["castle", 556, 166, 134, "banners"], ["radar", 688, 156, 68, "beacon"], ["cctv", 782, 176, 58, "watch"], ["virus", 676, 322, 76, "angry"], ["key", 772, 322, 62, "shine"]], people: [["laptop", 300, 136]] },
  { id: "events", title: "EVENTS", floor: ["#ffab57", "#ffa147"], side: "#cf5a0c", tint: "#ffd2a3",
    boards: ["marquee", 206, [306, 528], 314], things: [["wheel", 430, 162, 112, "spin"], ["stage", 584, 160, 146, "lights"], ["booth", 744, 168, 86], ["balloons", 684, 312, 74, "float"], ["horse", 774, 320, 78, "gallop"]], people: [["singer", 584, 148, false, 161]] },
  { id: "media", title: "MEDIA", floor: ["#ff9cc9", "#ff8fc1"], side: "#c9186d", tint: "#ffc7e0",
    boards: ["slate", 166, [272, 452, 632], 322], things: [["reel", 388, 142, 108, "roll"], ["softbox", 592, 156, 122, "flash"], ["photo", 712, 158, 90], ["palette", 786, 186, 66, "bob"], ["dirchair", 772, 320, 78]], people: [["cameraman", 506, 164]], camera: [468, 164] },
  { id: "projects", title: "PROJECTS", floor: ["#b79bfa", "#ab8cf7"], side: "#5b2fc4", tint: "#d8c9ff",
    boards: ["easel", 138, [256, 400, 544, 688], 318], things: [["launch", 446, 162, 100, "launch"], ["crane", 580, 160, 122, "hoist"], ["printer", 698, 162, 86, "print"], ["gearset", 780, 166, 60, "gears"], ["rover6", 788, 316, 54, "drive"]], people: [["wrench", 366, 160]] },
  { id: "research", title: "RESEARCH & OUTREACH", floor: ["#b5e3fb", "#a6daf7"], side: "#2b7fbe", tint: "#d5effd",
    boards: ["book", 176, [276, 460, 644], 318], things: [["dome", 560, 166, 112, "stars"], ["globe", 668, 166, 76, "bob"], ["planet", 776, 128, 92, "orbit"], ["microscope", 776, 318, 62], ["tubes", 780, 226, 72, "bubbles"]], people: [["scope", 474, 162]] },
];

const fit = (font, str, room, most) => Math.min(most, (room / textWidth(font, str, 100)) * 100);
function wrap(font, str, room, size) {
  const lines = [""]; for (const word of str.split(" ")) { const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word; if (lines.at(-1) && textWidth(font, next, size) > room) lines.push(word); else lines[lines.length - 1] = next; } return lines;
}

/** A name with the role under it. The role takes turns with the person's note. */
function label({ head, mono }, [name, role, note], [x0, y0, x1, y1], look, late, apart) {
  const cx = (x0 + x1) / 2, room = x1 - x0, words = name.toUpperCase().split(" "), size = Math.min(...words.map((w) => fit(head, w, room, words.length > 1 ? 23 : 27)));
  const most = room > 130 ? 14 : 12, small = Math.min(most, ...role.toUpperCase().split(" ").map((w) => fit(mono, w, room, most))), roles = wrap(mono, role.toUpperCase(), room, small), notes = wrap(mono, note, room, small);
  const nameHigh = words.length * size * 0.94, lineHigh = small * 1.2, both = apart ? 0 : 5 + Math.max(roles.length, 1) * lineHigh, top = (y0 + y1) / 2 - (nameHigh + both) / 2;
  const area = apart ?? [x0, top + nameHigh + 5, x1, 0], mid = (area[0] + area[2]) / 2;
  const block = (lines, cls) => { const start = apart ? (apart[1] + apart[3]) / 2 - (lines.length * lineHigh) / 2 : area[1] + (Math.max(0, roles.length - lines.length) * lineHigh) / 2; return `<g class="${cls}" style="animation-delay:${n(late)}s">${lines.map((l, i) => text(mono, l, mid, start + small * 0.86 + i * lineHigh, small, { fill: look.role, anchor: "middle" })).join("")}</g>`; };
  return `${words.map((w, i) => text(head, w, cx, top + size * 0.76 + i * size * 0.94, size, { fill: look.name, anchor: "middle" })).join("")}${block(roles, "role")}${block(notes, "note")}`;
}

const ICONS = ["M-9 6V-5L-4 0L0 -8L4 0L9 -5V6Z", "M0 -8L2.4 -2.6L8 -2.2L3.700 1.6L5 7L0 4L-5 7L-3.7 1.6L-8 -2.2L-2.4 -2.6Z".replace("3.700", "3.7"), "M-7 -7H7V0C7 4 3 7 0 8C-3 7 -7 4 -7 0Z", "M-6 -8H3L7 -4V8H-6ZM-3 -2H4M-3 1.5H4M-3 5H2", "M0 -8L8 0L0 8L-8 0ZM0 -3L3 0L0 3L-3 0Z"];

/** The core team's pennants: cobalt cloth with a gold edge, on a pole. */
function pennant(fonts, person, i, x, floor, w) {
  const h = 128, top = floor - h - 16, l = x - w / 2 + 5, r = x + w / 2 - 5, cloth = (d) => `M${n(l + d)} ${n(top + 6 + d)}H${n(r - d)}V${n(top + h - 14 - d * 0.4)}L${n(x)} ${n(top + h - 1 - d * 1.3)}L${n(l + d)} ${n(top + h - 14 - d * 0.4)}Z`;
  return `<path d="M${x} ${top}V${floor - 4}" stroke="${NAVY}" stroke-width="8"/><path d="M${x} ${top}V${floor - 4}" stroke="#eef2ff" stroke-width="4"/><path d="${chamfer(x - 20, floor - 9, 40, 9, 3)}" fill="${C.cobalt}" stroke="${NAVY}" stroke-width="2.4"/>
<g class="cloth" style="transform-origin:${x}px ${n(top)}px;animation-delay:-${n(i * 0.53)}s"><path d="${cloth(0)}" fill="${GOLD}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><path d="${cloth(4)}" fill="${C.cobalt}"/><path d="${cloth(4)}" fill="#fff" fill-opacity=".09" clip-path="inset(0 50% 0 0)"/><path transform="translate(${x} ${n(top + 23)})" d="${ICONS[i]}" fill="${i === 3 ? "none" : GOLD}" stroke="${GOLD}" stroke-width="1.8" stroke-linejoin="round" fill-rule="evenodd"/>${label(fonts, person, [l + 9, top + 34, r - 9, top + h - 16], { name: "#fff", role: "#ffdf8a" }, i * -1.4)}</g>
<path d="${chamfer(x - w / 2, top - 4, w, 9, 3)}" fill="#fff" stroke="${NAVY}" stroke-width="2.6"/><circle cx="${n(x - w / 2)}" cy="${n(top)}" r="5.500" fill="${GOLD}" stroke="${NAVY}" stroke-width="2.4"/><circle cx="${n(x + w / 2)}" cy="${n(top)}" r="5.500" fill="${GOLD}" stroke="${NAVY}" stroke-width="2.4"/>`.replaceAll("5.500", "5.5");
}

const star = (x, y, r) => `M${n(x)} ${n(y - r)}L${n(x + r * 0.25)} ${n(y - r * 0.25)}L${n(x + r)} ${n(y)}L${n(x + r * 0.25)} ${n(y + r * 0.25)}L${n(x)} ${n(y + r)}L${n(x - r * 0.25)} ${n(y + r * 0.25)}L${n(x - r)} ${n(y)}L${n(x - r * 0.25)} ${n(y - r * 0.25)}Z`;
const late = (s) => `style="animation-delay:-${n(s)}s"`;

/** What moves on each thing. \`p(u, v)\` finds a spot on the picture, \`w\` is its width. */
const EFFECTS = {
  leds: (p, w) => [0.4, 0.545, 0.69, 0.835].flatMap((v, j) => [0.315, 0.465, 0.64].map((u, i) => { const [x, y] = p(u, v); return `<rect class="blink" ${late(((i * 5 + j * 7) % 11) * 0.23)} x="${n(x - w * 0.05)}" y="${n(y - w * 0.05)}" width="${n(w * 0.1)}" height="${n(w * 0.1)}" fill="#0b1b3d"/>`; })).join(""),
  steam: (p) => [0.32, 0.44, 0.56].map((u, i) => { const [x, y] = p(u, 0.2); return `<path class="steam" ${late(i * 0.7)} d="M${n(x)} ${n(y)}c-5 -5 5 -9 0 -14s5 -9 0 -14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`; }).join(""),
  bits: (p) => [0, 1, 2].map((i) => { const [x, y] = p(0.47, 0.52); return `<rect class="bit" ${late(i * 0.5)} x="${n(x - 2)}" y="${n(y)}" width="4" height="4" fill="#fff"/>`; }).join(""),
  nodes: (p, w) => [[0.5, 0.1], [0.24, 0.22], [0.76, 0.22], [0.1, 0.39], [0.5, 0.39], [0.9, 0.39], [0.24, 0.55], [0.76, 0.55]].map(([u, v], i) => { const [x, y] = p(u, v); return `<circle class="lit" ${late(((i * 3) % 8) * 0.28)} cx="${n(x)}" cy="${n(y)}" r="${n(w * 0.085)}" fill="#fff"/>`; }).join(""),
  core: (p, w) => { const [x, y] = p(0.355, 0.35); return `<rect class="lit" x="${n(x)}" y="${n(y)}" width="${n(w * 0.29)}" height="${n(w * 0.29)}" fill="#fff"/>`; },
  think: (p, w) => [[0.38, 0.4], [0.62, 0.38], [0.3, 0.5], [0.7, 0.5], [0.5, 0.45]].map(([u, v], i) => { const [x, y] = p(u, v); return `<circle class="lit" ${late(i * 0.4)} cx="${n(x)}" cy="${n(y)}" r="${n(w * 0.04)}" fill="#fff"/>`; }).join(""),
  flames: (p) => [[0.145, 0.1], [0.5, 0.06], [0.855, 0.1]].map(([u, v], i) => { const [x, y] = p(u, v + 0.08); return `<path class="flame" style="transform-origin:${n(x)}px ${n(y)}px;animation-delay:-${n(i * 0.23)}s" d="M${n(x - 6)} ${n(y)}Q${n(x - 6)} ${n(y - 9)} ${n(x)} ${n(y - 17)}Q${n(x + 6)} ${n(y - 9)} ${n(x + 6)} ${n(y)}Z" fill="#ffd34d"/>`; }).join(""),
  beacon: (p) => { const [x, y] = p(0.43, 0.07); return `<circle class="ping" cx="${n(x)}" cy="${n(y)}" r="7" fill="none" stroke="#ff5a5a" stroke-width="2.4"/><circle class="ping" ${late(0.8)} cx="${n(x)}" cy="${n(y)}" r="7" fill="none" stroke="#ff5a5a" stroke-width="2.4"/>`; },
  watch: (p) => { const [x, y] = p(0.28, 0.28); return `<path class="sweep" style="transform-origin:${n(x)}px ${n(y)}px" d="M${n(x)} ${n(y)}L${n(x - 74)} ${n(y + 14)}L${n(x - 62)} ${n(y + 42)}Z" fill="#ff5a5a" fill-opacity=".4"/>`; },
  shine: (p) => [[0.3, 0.16], [0.78, 0.6]].map(([u, v], i) => { const [x, y] = p(u, v); return `<path class="twinkle" ${late(i * 1.1)} d="${star(x, y, 9)}" fill="#fff"/>`; }).join(""),
  water: (p) => [[0.5, 0.05], [0.42, 0.1], [0.58, 0.1], [0.2, 0.55], [0.8, 0.55]].map(([u, v], i) => { const [x, y] = p(u, v); return `<circle class="drop" ${late(i * 0.31)} cx="${n(x)}" cy="${n(y)}" r="2.6" fill="#e6fbff"/>`; }).join(""),
  tick: (p, w) => { const [x, y] = p(0.502, 0.505); return `<path class="hand" style="transform-origin:${n(x)}px ${n(y)}px" d="M${n(x)} ${n(y)}V${n(y - w * 0.17)}" stroke="#fd4747" stroke-width="2.2"/>`; },
  lights: (p, w) => [[0.27, 0.2, 1], [0.73, 0.2, -1]].map(([u, v, d], i) => { const [x, y] = p(u, v); return `<path class="beam" ${late(i * 0.9)} d="M${n(x)} ${n(y)}L${n(x + d * w * 0.34)} ${n(y + w * 0.44)}H${n(x + d * w * 0.06)}Z" fill="#fff6b3"/>`; }).join(""),
  flash: (p, w) => [[0.235, 0.28], [0.79, 0.28]].map(([u, v], i) => { const [x, y] = p(u, v); return `<circle class="snap" ${late(i * 0.08)} cx="${n(x)}" cy="${n(y)}" r="${n(w * 0.24)}" fill="#fff"/>`; }).join(""),
  bubbles: (p) => [0.215, 0.495, 0.77].flatMap((u, i) => [0, 1].map((j) => { const [x, y] = p(u + (j ? 0.03 : -0.03), 0.7); return `<circle class="bubble" ${late(i * 0.37 + j * 0.8)} cx="${n(x)}" cy="${n(y)}" r="${2 - j * 0.6}" fill="#fff" fill-opacity=".85"/>`; })).join(""),
  stars: (p) => [[1.02, -0.06], [0.76, -0.2], [1.12, 0.22], [0.1, -0.02]].map(([u, v], i) => { const [x, y] = p(u, v); return `<path class="twinkle" ${late(i * 0.6)} d="${star(x, y, 6 + (i % 2) * 3)}" fill="#fff" stroke="#2b7fbe" stroke-width=".8"/>`; }).join(""),
  launch: (p, w) => { const [x, y] = p(0.42, 0.79); return `<path class="flame" style="transform-origin:${n(x)}px ${n(y)}px" d="M${n(x - w * 0.07)} ${n(y)}H${n(x + w * 0.07)}L${n(x)} ${n(y + w * 0.2)}Z" fill="#ffb020"/>${[-1, 0, 1].map((i) => `<circle class="puff" ${late((i + 1) * 0.5)} cx="${n(x + i * w * 0.2)}" cy="${n(y + w * 0.24)}" r="6" fill="#fff" fill-opacity=".85"/>`).join("")}`; },
  print: (p, w) => { const [x, y] = p(0.505, 0.52); return `<circle class="lit" cx="${n(x)}" cy="${n(y)}" r="${n(w * 0.05)}" fill="#fff3a8"/>`; },
};
/** Things whose whole picture moves as well. */
const MOVES = { sway: "sway", bob: "bob", pulse: "beat", wave: "rock", wag: "rock", float: "drift", gallop: "gallop", angry: "shake", breeze: "sway", orbit: "bob", drive: "drive", think: "", banners: "" };

/** The Ferris wheel is drawn here, so the cabins can stay upright while it turns. */
function wheel(x, floor, w) {
  const r = w * 0.41, cy = floor - r - w * 0.2, hues = ["#ffc93c", "#fd4747", "#22c1d6", "#3cb95a"], spokes = Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return [Math.cos(a) * r, Math.sin(a) * r]; });
  return `<path d="M${n(x)} ${n(cy)}L${n(x - r * 0.72)} ${n(floor - 6)}M${n(x)} ${n(cy)}L${n(x + r * 0.72)} ${n(floor - 6)}" stroke="${NAVY}" stroke-width="10"/><path d="M${n(x)} ${n(cy)}L${n(x - r * 0.72)} ${n(floor - 6)}M${n(x)} ${n(cy)}L${n(x + r * 0.72)} ${n(floor - 6)}" stroke="${C.cobalt}" stroke-width="5"/><path d="${chamfer(x - r * 0.95, floor - 9, r * 1.9, 9, 3)}" fill="#fff" stroke="${NAVY}" stroke-width="2.6"/>
<g transform="translate(${n(x)} ${n(cy)})"><g class="turn"><circle r="${n(r)}" fill="none" stroke="${NAVY}" stroke-width="7"/><circle r="${n(r)}" fill="none" stroke="#fff" stroke-width="3"/><path d="${spokes.map(([a, b]) => `M0 0L${n(a)} ${n(b)}`).join("")}" stroke="${NAVY}" stroke-width="3"/>${spokes.map(([a, b], i) => `<g transform="translate(${n(a)} ${n(b)})"><g class="turn back"><path d="${chamfer(-9, -6, 18, 15, 4)}" fill="${hues[i % 4]}" stroke="${NAVY}" stroke-width="2.4"/><path d="M-5 -2H-1V3H-5ZM1 -2H5V3H1Z" fill="#fff"/></g></g>`).join("")}</g><circle r="7" fill="${GOLD}" stroke="${NAVY}" stroke-width="2.6"/></g>`;
}

function thing(art, [name, x, floor, w, move]) {
  if (name === "wheel") return wheel(x, floor, w);
  if (name === "gearset") { const k = w / 154, base = floor - 45 * k; return `${sprite("w-gears", art["w-gears"], x, floor, k)}${[["w-gear-2", -38, -34, 1], ["w-gear-3", 38, -34, -1], ["w-gear-1", 0, -85, 1]].map(([id, dx, dy, d]) => `<g transform="translate(${n(x + dx * k)} ${n(base + dy * k + 2)}) scale(${n(k * 100) / 100})"><g class="turn${d < 0 ? " back" : ""}"><use href="#${id}" x="${-art[id].w / 2}" y="${-art[id].h / 2}"/></g></g>`).join("")}`; }
  const id = `w-${name}`, a = art[id], k = w / a.w, h = a.h * k, p = (u, v) => [x - w / 2 + u * w, floor - h + v * h];
  let body = sprite(id, a, x, floor, k); const effect = EFFECTS[move]?.(p, w) ?? "";
  if (move === "roll") { const [cx, cy] = p(0.345, 0.45), d = art["w-reel-disc"]; body += `<g transform="translate(${n(cx)} ${n(cy)}) scale(${n(k * 100) / 100})"><g class="turn"><use href="#w-reel-disc" x="${-d.w / 2}" y="${-d.h / 2}"/></g></g>`; }
  if (move === "hoist") { const [cx, cy] = p(0.77, 0.32); body += `<g class="swing" style="transform-origin:${n(cx)}px ${n(cy)}px">${sprite("w-crane-load", art["w-crane-load"], x, floor, k)}</g>`; }
  const cls = MOVES[move] ?? ""; return cls ? `<g class="${cls}" style="transform-origin:${n(x)}px ${n(floor)}px;animation-delay:-${n((x % 7) * 0.4)}s">${body}${effect}</g>` : body + effect;
}

function board(kit, kind, person, i, x, floor, w) {
  if (kind === "pennant") return pennant(kit.fonts, person, i, x, floor, w);
  const { art, fonts } = kit, look = BOARDS[kind], a = art[`w-${kind}`], k = w / a.w, h = a.h * k, area = ([u0, v0, u1, v1]) => [x - w / 2 + u0 * w, floor - h + v0 * h, x - w / 2 + u1 * w, floor - h + v1 * h], wait = i * -2.3;
  let out = sprite(`w-${kind}`, a, x, floor, k); const zone = area(look.zone);
  if (kind === "slate") { const [hx, hy] = [x - w / 2 + 0.1 * w, floor - h + 0.33 * h]; out += `<g class="clap" style="transform-origin:${n(hx)}px ${n(hy)}px;animation-delay:${n(wait)}s">${sprite("w-slate-arm", art["w-slate-arm"], x, floor, k)}</g>`; }
  if (kind === "marquee") { const spots = []; for (let q = 0; q <= 10; q++) spots.push([0.1 + q * 0.08, 0.07], [0.1 + q * 0.08, 0.632]); for (let q = 0; q <= 3; q++) spots.push([0.062, 0.18 + q * 0.12], [0.938, 0.18 + q * 0.12]); out += [0, 1].map((g) => `<path class="bulb" style="animation-delay:-${g * 0.45}s" d="${spots.filter((_, q) => (q >> 1) % 2 === g).map(([u, v]) => { const [px, py] = area([u, v, u, v]); return `M${n(px)} ${n(py)}h.01`; }).join("")}" stroke="#fff7c2" stroke-width="6.5" stroke-linecap="round"/>`).join(""); }
  out += label(fonts, person, zone, look, wait, look.second && area(look.second));
  if (kind === "holo") out += `<path class="scan" d="M${n(zone[0] - 5)} ${n(zone[1])}H${n(zone[2] + 5)}" stroke="#fff" stroke-width="3" stroke-opacity=".7"/>`;
  if (kind === "monitor") out += `<rect class="caret" style="animation-delay:-${i * 0.4}s" x="${n(zone[0])}" y="${n(zone[3] - 3)}" width="9" height="3.500" fill="#5dff9e"/>`.replace("3.500", "3.5");
  return out;
}

/** The team's name as big letters that stand on the ground. */
function heading(fonts, title, x, y, size, world) {
  const d = text(fonts.head, title, x, y, size, { fill: "#fff" }).match(/ d="([^"]+)"/)[1], wide = textWidth(fonts.head, title, size);
  return `<defs><path id="title" d="${d}"/><clipPath id="face"><use href="#title"/></clipPath></defs><g stroke-linejoin="round">${Array.from({ length: 7 }, (_, i) => `<use href="#title" y="${7 - i}" fill="${world.side === "#1042d6" ? "#0b2f9e" : world.side}" stroke="${NAVY}" stroke-width="5"/>`).join("")}<use href="#title" fill="#fff" stroke="${NAVY}" stroke-width="5"/><use href="#title" fill="#fff"/></g><g clip-path="url(#face)"><path class="gleam" d="M${n(x - 60)} ${n(y + 10)}L${n(x - 30)} ${n(y - size)}H${n(x - 8)}L${n(x - 38)} ${n(y + 10)}Z" fill="${world.id === "core" ? "#9db8fb" : world.floor[0]}" style="--far:${n(wide + 90)}px"/></g>`;
}

/** Everyone on the path, in the order they walk: three from the HQ, three from the campus. */
const CROWD = FOLK.flatMap((who, i) => [who[1], STUDENTS[i][1]]);
const DOWN = [[MAIN, 0], [MAIN, H], [MAIN, H + 42]];
/** How long someone needs from the top of a world to the bottom. */
export const CROSS = walkTime(DOWN.slice(0, 2), STEP, SIZE);

export function renderWorld(index, arrive, kit) {
  const world = WORLDS[index], { art, fonts } = kit, [kind, wide, xs, floor] = world.boards, people = ROSTER[world.id], { x, y, w, h } = ISLE, rnd = random(31 + index * 7);
  const loose = Array.from({ length: 16 }, () => { const edge = rnd(); return edge < 0.4 ? [5 + Math.floor(rnd() * 30), 0] : edge < 0.75 ? [5 + Math.floor(rnd() * 30), 15] : [35, 1 + Math.floor(rnd() * 13)]; });
  const items = [...world.things.map((t) => [t[2], thing(art, t)]), ...people.map((p, i) => [floor, board(kit, kind, p, i, xs[i], floor, wide)]), ...world.people.map(([id, px, py, flip, order = py], i) => [order + 0.5, `<ellipse cx="${px}" cy="${py - 1}" rx="17" ry="4" fill="${NAVY}" fill-opacity=".3"/>${poses(id, art, px, py, 62 / art[`${id}-a`].h, { flip: Boolean(flip), every: 1.3 + i * 0.4 })}`])];
  if (world.camera) items.push([world.camera[1] + 0.2, `${sprite("w-filmcam", art["w-filmcam"], world.camera[0], world.camera[1], 0.42)}<circle class="blink" cx="${world.camera[0] - 5}" cy="${world.camera[1] - 41}" r="3.4" fill="#fd4747"/>`]);
  const ids = new Set(["leg-left", "leg-right", ...CROWD, ...world.people.flatMap(([id]) => [`${id}-a`, `${id}-b`])]);
  for (const [name, , , , move] of world.things) for (const id of name === "wheel" ? [] : name === "gearset" ? ["w-gears", "w-gear-1", "w-gear-2", "w-gear-3"] : [`w-${name}`, ...(move === "roll" ? ["w-reel-disc"] : move === "hoist" ? ["w-crane-load"] : [])]) ids.add(id);
  if (kind !== "pennant") ids.add(`w-${kind}`); if (kind === "slate") ids.add("w-slate-arm"); if (world.camera) ids.add("w-filmcam");
  const lines = `${Array.from({ length: 36 }, (_, i) => `M${n(i * CELL)} 0V${H}`).join("")}${Array.from({ length: 16 }, (_, i) => `M0 ${n(i * CELL)}H${W}`).join("")}`;
  const [dx, dy] = DOCK, bend = 4.4 * CELL, pad = [[dx - 23, dy - 33], [dx + 23, dy - 33], [dx + 33, dy - 23], [dx + 33, dy + 23], [dx + 23, dy + 33], [dx - 23, dy + 33], [dx - 33, dy + 23], [dx - 33, dy - 23]];
  const size = fit(fonts.head, world.title, 300, 40), who = (i) => `style="animation-delay:${n(((arrive + i * 7) % ROUND) - ROUND)}s"`;
  return svg({
    w: W, h: H,
    title: `${world.title[0]}${world.title.slice(1).toLowerCase()}: ${people.map(([name, role]) => `${name}, ${role}`).join("; ")}.`,
    css: `${FLIP_CSS}${PATH_CSS}.note,.lit,.snap,.ping,.puff,.steam,.bit,.drop,.bubble{opacity:0}.gleam{transform:translateX(-60px)}.beam{opacity:.2}`,
    motion: `${FLIP_MOTION}${PATH_MOTION}${journey("down", DOWN, ROUND, walkTime(DOWN, STEP, SIZE) / ROUND)}${MOTION}`,
    defs: `${[...ids].map((id) => image(id, art[id])).join("")}<pattern id="tiles" width="${2 * CELL}" height="${2 * CELL}" patternUnits="userSpaceOnUse"><path d="M0 0H${CELL}V${CELL}H0ZM${CELL} ${CELL}H${2 * CELL}V${2 * CELL}H${CELL}Z" fill="${world.floor[1]}"/></pattern>`,
    body: `<rect width="${W}" height="${H}" fill="#fff"/><path d="${lines}" stroke="${C.line}" stroke-width="1.1"/>${loose.map(([a, b]) => `<rect class="cell" ${late(rnd() * 5)} x="${n(a * CELL)}" y="${n(b * CELL)}" width="${CELL}" height="${CELL}" fill="${world.tint}"/>`).join("")}
<path d="${chamfer(x, y + SIDE, w, h, 24)}" fill="${world.side}" stroke="${NAVY}" stroke-width="3.6"/><path d="${chamfer(x, y, w, h, 24)}" fill="${world.floor[0]}"/><path d="${chamfer(x, y, w, h, 24)}" fill="url(#tiles)"/><path d="${chamfer(x + 5, y + 5, w - 10, h - 10, 21)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.4"/><path d="${chamfer(x, y, w, h, 24)}" fill="none" stroke="${NAVY}" stroke-width="3.6"/>
${road([{ points: [[dx, dy], [bend, dy], [MAIN, dy + bend - MAIN]], wide: 2 * CELL }, [[MAIN, -CELL], [MAIN, H + CELL]]], 1, [pad], [[[dx - 30, dy], [bend, dy], [MAIN, dy + bend - MAIN]], [[MAIN, -CELL], [MAIN, H + CELL]]])}${text(fonts.head, String(index + 1), dx + 1, dy + 13, 36, { anchor: "middle", fill: world.id === "core" ? C.cobalt : world.side })}
${heading(fonts, world.title, 146, 70, size, world)}
${items.sort((a, b) => a[0] - b[0]).map(([, body]) => body).join("\n")}
${CROWD.map((id, i) => `<g class="down" ${who(i)}><g transform="scale(${SIZE})"><g class="down-front view" ${who(i)}>${front(id, STEP)}</g></g></g>`).join("")}`,
  });
}

const MOTION = `
@keyframes role{0%,60%{opacity:1}64%,96%{opacity:0}100%{opacity:1}}.role{animation:role 9s linear infinite}
@keyframes note{0%,60%{opacity:0}64%,96%{opacity:1}100%{opacity:0}}.note{animation:note 9s linear infinite}
@keyframes cell{0%,100%{opacity:.15}50%{opacity:1}}.cell{animation:cell 5s ease-in-out infinite}
@keyframes gleam{0%,55%{transform:translateX(-60px)}85%,100%{transform:translateX(var(--far))}}.gleam{animation:gleam 6s ease-in-out infinite}
@keyframes sway{0%,100%{transform:rotate(-1.5deg)}50%{transform:rotate(1.7deg)}}.sway{animation:sway 3s ease-in-out infinite}
@keyframes cloth{0%,100%{transform:skewX(-1.2deg)}50%{transform:skewX(1.400deg) scaleY(1.012)}}.cloth{animation:cloth 2.6s ease-in-out infinite}
@keyframes bob{0%,100%{transform:none}50%{transform:translateY(-4px)}}.bob{animation:bob 2.4s ease-in-out infinite}
@keyframes drift{0%,100%{transform:rotate(-2.500deg)}50%{transform:rotate(3deg) translateY(-6px)}}.drift{animation:drift 3.4s ease-in-out infinite}
@keyframes beat{0%,100%{transform:none}50%{transform:scale(1.06)}}.beat{animation:beat 1.6s ease-in-out infinite}
@keyframes rock{0%,100%{transform:rotate(-2.2deg)}50%{transform:rotate(2.2deg)}}.rock{animation:rock .9s ease-in-out infinite}
@keyframes gallop{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}.gallop{animation:gallop 1.7s ease-in-out infinite}
@keyframes shake{0%,70%,100%{transform:none}73%,81%,89%{transform:rotate(-4deg)}77%,85%,93%{transform:rotate(4deg)}}.shake{animation:shake 3s linear infinite}
@keyframes drive{0%,100%{transform:translateX(-6px)}50%{transform:translateX(5px)}}.drive{animation:drive 3s ease-in-out infinite}
@keyframes turn{to{transform:rotate(360deg)}}.turn{animation:turn 14s linear infinite}.back{animation-direction:reverse}
@keyframes blink{0%,58%{opacity:0}59%,100%{opacity:1}}.blink{animation:blink 1.4s step-end infinite}
@keyframes lit{0%,60%,100%{opacity:0}30%{opacity:.8}}.lit{animation:lit 2.2s ease-in-out infinite}
@keyframes steam{0%{opacity:0;transform:translateY(6px)}40%{opacity:.9}100%{opacity:0;transform:translateY(-12px)}}.steam{animation:steam 2.1s ease-out infinite}
@keyframes bit{0%{opacity:1;transform:none}60%{opacity:1;transform:translate(0,22px)}100%{opacity:0;transform:translate(14px,30px)}}.bit{animation:bit 1.5s linear infinite}
@keyframes flame{0%,100%{transform:scaleY(.8)}35%{transform:scaleY(1.2) skewX(6deg)}70%{transform:scaleY(.95) skewX(-6deg)}}.flame{animation:flame .5s ease-in-out infinite}
@keyframes ping{0%{opacity:1;r:4px}100%{opacity:0;r:22px}}.ping{animation:ping 1.6s ease-out infinite}
@keyframes sweep{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(24deg)}}.sweep{animation:sweep 4s ease-in-out infinite}
@keyframes twinkle{0%,100%{opacity:0}50%{opacity:1}}.twinkle{animation:twinkle 1.9s ease-in-out infinite}
@keyframes drop{0%{opacity:1;transform:none}100%{opacity:0;transform:translateY(22px)}}.drop{animation:drop 1s ease-in infinite}
@keyframes hand{to{transform:rotate(360deg)}}.hand{animation:hand 6s steps(12) infinite}
@keyframes beam{0%,100%{opacity:.12}50%{opacity:.5}}.beam{animation:beam 1.8s ease-in-out infinite}
@keyframes snap{0%,88%{opacity:0}90%{opacity:.95}100%{opacity:0}}.snap{animation:snap 4s linear infinite}
@keyframes bubble{0%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-22px)}}.bubble{animation:bubble 1.7s linear infinite}
@keyframes puff{0%{opacity:.9;transform:none}100%{opacity:0;transform:translateY(9px) scale(1.02)}}.puff{animation:puff 1.5s ease-out infinite}
@keyframes swing{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}.swing{animation:swing 2.8s ease-in-out infinite}
@keyframes clap{0%,84%,100%{transform:none}89%{transform:rotate(13deg)}92%{transform:rotate(11deg)}}.clap{animation:clap 5s ease-in infinite}
@keyframes bulb{0%,50%{opacity:1}51%,100%{opacity:0}}.bulb{animation:bulb .9s step-end infinite}
@keyframes scan{0%{transform:none}100%{transform:translateY(58px)}}.scan{animation:scan 2.6s linear infinite}
@keyframes caret{0%,55%{opacity:1}56%,100%{opacity:0}}.caret{animation:caret 1s linear infinite}`.replaceAll("1.400deg", "1.4deg").replaceAll("2.500deg", "2.5deg");
