// The banner: UTC HQ under attack. A pure function of the game's state, so the
// Worker can draw it on every page view and the build can save a still copy.

import { C, FLIP_CSS, FLIP_MOTION, chamfer, image, logo, n, poses, random, sprite, svg, text, textWidth } from "../scripts/lib.mjs";
import { TEAMS, bossName, teamById } from "./teams.mjs";

const SW = 1536, SH = 1024, CELL = SW / 36;
const PLATE_Y = 272;

/** One loop of the battle, in seconds. The latest hit plays first, then the rooms take turns. */
const LOOP = 14;
const BIG = 0.7;
const pct = (s) => `${n((s / LOOP) * 100)}%`;

const SPRITES = [
  "core1-a", "core1-b", "core2-a", "core2-b", "back-a", "back-b", "girl-a", "girl-b", "gunner-a", "gunner-b", "hijabi-a", "hijabi-b",
  "tablet-a", "tablet-b", "laptop-a", "laptop-b", "singer-a", "singer-b", "crowd1-a", "crowd1-b", "crowd2-a", "crowd2-b",
  "cameraman-a", "cameraman-b", "clapper-a", "clapper-b", "wrench-a", "wrench-b", "scope-a", "scope-b", "clipboard-a", "clipboard-b",
  "robot-a", "robot-b", "rocket", "rocket-fly", "rubble1", "rubble2", "rubble3",
  "walker1", "walker2", "mic",
];

/** The bug's pieces: where each sits in its 1536 x 1024 drawing, and the joint it turns on. */
const BUG = {
  body: [440, 140], eyes: [500, 460],
  "ant-l": [416, 32, 557, 400], "ant-r": [600, 32, 653, 405],
  "leg-1": [38, 450, 485, 575], "leg-2": [340, 628, 505, 650], "leg-3": [582, 646, 800, 690],
  "leg-4": [950, 630, 1005, 690], "leg-5": [1234, 590, 1300, 650],
};
const BUG_AT = { x: 637, y: -3, k: 0.38, skew: 6 };
const onBug = (x, y) => [BUG_AT.x + BUG_AT.k * x, BUG_AT.y + BUG_AT.k * y + Math.tan((BUG_AT.skew * Math.PI) / 180) * BUG_AT.k * x];
const TARGETS = [[930, 330], [1080, 300], [820, 420], [1180, 420], [760, 300], [1000, 480], [1120, 380], [900, 250]].map(([x, y]) => onBug(x, y));

/** A flat w x h picture laid onto a slanted surface, from three of its corners. */
const onto = ([x0, y0], [x1, y1], [x2, y2], w, h) =>
  `matrix(${[(x1 - x0) / w, (y1 - y0) / w, (x2 - x0) / h, (y2 - y0) / h, x0, y0].map((v) => String(Math.round(v * 1e4) / 1e4)).join(" ")})`;
const poly = (points, attrs) => `<polygon points="${points.map((p) => p.map(n).join(",")).join(" ")}" ${attrs}/>`;

function bug() {
  const part = (id, cls, style) => {
    const [x, y, px, py] = BUG[id];
    const origin = px ? `transform-origin:${px}px ${py}px;` : "";
    return `<g class="${cls}" style="${origin}${style ?? ""}"><use href="#bug-${id}" transform="translate(${x} ${y}) scale(2)"/></g>`;
  };
  return `<g transform="translate(${BUG_AT.x} ${BUG_AT.y}) skewY(${BUG_AT.skew}) scale(${BUG_AT.k})"><g class="flinch">
${part("leg-2", "tap", "animation-duration:.9s;animation-delay:-.3s")}${part("ant-l", "sway")}${part("ant-r", "sway", "animation-delay:-.8s")}
<g class="breathe">${part("body", "")}${part("eyes", "glow")}</g>
${part("leg-1", "tap")}${part("leg-3", "tap", "animation-duration:1.7s;animation-delay:-.5s")}${part("leg-4", "tap", "animation-duration:2.1s;animation-delay:-1s")}${part("leg-5", "tap", "animation-duration:1.5s;animation-delay:-.2s")}
<g class="hurt"><use href="#bug-body" transform="translate(440 140) scale(2)" filter="url(#white)"/></g>
</g></g>`;
}

/** Things that keep moving in each room, whether or not anyone clicks. */
function rooms(art) {
  const shade = (x, y, w = 27) => `<ellipse cx="${x + 7}" cy="${y - 4}" rx="${w}" ry="${n(w * 0.3)}" fill="${C.navy}" fill-opacity=".26"/>`;
  const p = (name, x, y, opt) => shade(x, y) + poses(name, art, x, y, 0.64, opt);
  const rnd = random(7);
  const code = (cls) => Array.from({ length: 9 }, (_, i) => `<rect class="${cls}" x="${3 + (i % 3) * 4}" y="${3 + i * 6}" width="${n(9 + rnd() * 18)}" height="3" fill="${[C.green, C.sky, C.yellow][i % 3]}"/>`).join("");
  const screen = (id, a, b, c) => `<g transform="${onto(a, b, c, 40, 22)}" clip-path="url(#mon)"><rect width="40" height="22" fill="${C.navy}"/><g class="scroll" style="animation-delay:-${id}s">${code("")}<g transform="translate(0 54)">${code("")}</g></g></g>`;
  const led = (x, y, i) => `<rect class="blink" style="animation-delay:-${n((i * 0.37) % 1.6)}s;animation-duration:${n(0.7 + ((i * 7) % 5) * 0.22)}s" x="${x - 3}" y="${y - 3}" width="6" height="6" fill="${i % 4 === 1 ? C.yellow : C.green}"/>`;
  const leds = [[1106, 513], [1106, 531], [1106, 547], [1106, 561], [1133, 515], [1133, 533], [1133, 548], [1133, 563], [1183, 519], [1183, 537], [1183, 554], [1183, 569], [1211, 524], [1211, 541], [1211, 558], [1211, 572]];
  const bars = Array.from({ length: 11 }, (_, i) => `<rect class="eq" style="animation-delay:-${n((i * 0.29) % 1)}s;animation-duration:${n(0.5 + ((i * 3) % 4) * 0.13)}s" x="${5 + i * 13}" y="14" width="8" height="58" fill="${i % 2 ? C.bright : C.cobalt}"/>`).join("");
  const bubble = (x, y, mark, delay, flip) => `<g class="say" style="transform-origin:${x}px ${y}px;animation-delay:-${delay}s"><path d="M${x - 16} ${y - 32}h32v19h-${flip ? 10 : 18}l${flip ? 3 : -3} 10l${flip ? -11 : 11} -10h-${flip ? 14 : 6}z" fill="#fff" stroke="${C.navy}" stroke-width="3.5" stroke-linejoin="round"/>${mark}</g>`;
  const dots = (x, y) => [-8, 0, 8].map((d) => `<rect x="${x + d - 2}" y="${y - 25}" width="4" height="4" fill="${C.cobalt}"/>`).join("");
  const note = (x, y, d, c) => `<path class="float" style="animation-delay:-${d}s" d="M${x} ${y}v-20l14 -5v19" fill="none" stroke="${c}" stroke-width="4"/><path class="float" style="animation-delay:-${d}s" d="M${x - 8} ${y - 3}h8v7h-8zM${x + 6} ${y - 8}h8v7h-8z" fill="${c}"/>`;
  const lit = [[[170, 808], [213, 813], [170, 842]], [[243, 817], [286, 822], [243, 851]], [[315, 825], [359, 830], [315, 859]], [[851, 883], [895, 888], [851, 917]], [[925, 890], [969, 895], [925, 925]], [[999, 898], [1044, 903], [999, 932]]]
    .map(([a, b, c], i) => `<g class="lamp" style="animation-delay:-${n((i * 2.7) % 9)}s" transform="${onto(a, b, c, 43, 34)}"><rect width="43" height="34" fill="${C.yellow}"/><path d="M14 34v-9h3v-5h9v5h3v9z" fill="${C.navy}"/></g>`).join("");
  return `
<g>${screen(0, [549, 413], [587, 418], [548, 435])}${screen(1.9, [611, 421], [650, 426], [610, 443])}</g>
<g class="sprout">${poly([[431, 384], [421, 372], [412, 358], [406, 349], [420, 351], [430, 362]], `fill="${C.green}"`)}</g>
<g>${leds.map(([x, y], i) => led(x, y, i)).join("")}</g>
<g class="ring"><path d="M1296 484l34 12v30q0 24 -34 38q-34 -14 -34 -38v-30z" fill="none" stroke="${C.cobalt}" stroke-width="5"/></g>
<g transform="${onto([158, 590], [310, 605], [158, 666], 152, 76)}" clip-path="url(#stage)">${bars}</g>
<g class="beam-l">${poly([[143, 566], [176, 690], [226, 694]], `fill="${C.yellow}" fill-opacity=".5"`)}</g><g class="beam-r">${poly([[326, 588], [250, 700], [300, 704]], `fill="${C.pink}" fill-opacity=".38"`)}</g>
<use href="#mic" x="230" y="624"/>
<g clip-path="url(#back-row)">${p("core1", 236, 488, { every: 2.6 })}${p("core2", 388, 492, { every: 2.6, delay: 1.3 })}${p("back", 314, 512, { every: 3.4, delay: 0.6 })}
${bubble(250, 408, dots(250, 408), 0)}${bubble(376, 412, dots(376, 412), 2, true)}
${p("girl", 484, 531, { every: 0.9 })}${p("gunner", 542, 545, { every: 2.2 })}
${p("hijabi", 796, 577, { every: 1 })}${shade(893, 592, 40)}<g class="hover">${poses("robot", art, 893, 588, 0.84, { every: 1.4 })}</g>${p("tablet", 970, 601, { every: 1.1 })}
${p("back", 1150, 626, { every: 4.2, delay: 1 })}${p("laptop", 1252, 639, { every: 0.5 })}</g>
${p("singer", 200, 702, { every: 0.8 })}${note(286, 640, 0, C.cobalt)}${note(140, 640, 1.2, C.pink)}
<g clip-path="url(#crowd)">${p("crowd1", 146, 792, { every: 0.8 })}${p("crowd2", 226, 802, { every: 0.8, delay: 0.4 })}</g>
<g clip-path="url(#front-row)">${p("cameraman", 406, 768, { every: 2.4 })}${p("clapper", 552, 783, { every: 1.6 })}
<circle class="blink" cx="487" cy="684" r="5" fill="${C.red}"/>
<g class="flash" style="transform-origin:602px 660px"><path d="M602 612l10 32 32 -12 -18 28 28 16 -34 4 6 34 -24 -24 -24 24 6 -34 -34 -4 28 -16 -18 -28 32 12z" fill="${C.yellow}"/><path d="M583 640l38 5v33l-38 -5z" fill="#fff"/></g>
${p("wrench", 692, 793, { every: 0.7 })}${p("laptop", 900, 810, { every: 0.6, delay: 0.3 })}
<g class="shake"><g class="flame" style="transform-origin:800px 762px"><path d="M786 758h28l-4 16 -10 14 -10 -14z" fill="${C.orange}"/><path d="M793 758h14l-3 9 -4 8 -4 -8z" fill="${C.yellow}"/></g>${sprite("rocket", art.rocket, 800, 764, 0.62)}</g>
${p("scope", 1024, 848, { every: 3.2 })}${p("clipboard", 1184, 864, { every: 1.8 })}</g>
${[[1212, 742, 0], [1222, 740, 0.7], [1255, 742, 0.35], [1266, 740, 1.05]].map(([x, y, d]) => `<rect class="fizz" style="animation-delay:-${d}s" x="${x}" y="${y}" width="6" height="6" fill="${x > 1240 ? C.pink : "#19d5e8"}"/>`).join("")}
${[[1158, 712, 0], [1172, 730, 0.5], [1150, 694, 1]].map(([x, y, d]) => `<path class="twinkle" style="transform-origin:${x}px ${y}px;animation-delay:-${d}s" d="M${x} ${y - 10}l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="${C.yellow}" stroke="${C.navy}" stroke-width="2"/>`).join("")}
${lit}`;
}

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
    return `<g class="room" style="${d}">${poly(team.room, `fill="${team.colour}" fill-opacity=".22" stroke="${team.colour}" stroke-width="8" stroke-linejoin="round"`)}</g>
<g class="shot" style="--x:${n(to[0] - x)}px;--y:${n(to[1] - y)}px;${d}">${shell(team, x, y)}</g>
<g class="pop" style="transform-origin:${n(to[0])}px ${n(to[1])}px;${d}">${burst(to[0], to[1], 26, team.colour)}</g>`;
  });
  // The pointer walks from room to room and presses each one just before it fires.
  const stops = shots.flatMap(({ team, at }) => {
    const [x, y] = team.centre, t = `translate(${n(x + 26)}px,${n(y + 6)}px)`;
    return [`${pct(at - 0.25)}{transform:${t}}`, `${pct(at)}{transform:${t} scale(.8)}`, `${pct(at + 0.12)},${pct(at + 0.5)}{transform:${t}}`];
  });
  const [fx, fy] = shots[0].team.centre;
  const start = `translate(${n(fx + 26)}px,${n(fy + 6)}px)`;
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
  return `<g class="charge">${poly(team.room, `fill="${team.colour}" fill-opacity=".28" stroke="${team.colour}" stroke-width="10" stroke-linejoin="round"`)}</g>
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
  const tag = text(fonts.mono, ">_ DEFEND UTC HQ", 36, 180, 34);
  const lead = top && teamById[top.team].name, chip = top && Math.max(300, 144 + textWidth(fonts.head, lead, 27) + 34 + textWidth(fonts.mono, fmt(top.damage), 22) - 20);
  const best = top && `<g><path d="${chamfer(38, 204, chip, 48, [0, 14, 0, 14])}" fill="${C.cobalt}"/>${text(fonts.mono, "TOP", 56, 237, 24, { fill: C.sky })}<rect class="blink" x="112" y="217" width="20" height="20" fill="${teamById[top.team].colour}"/>${text(fonts.head, lead, 144, 237, 27, { fill: "#fff" })}${text(fonts.mono, fmt(top.damage), 38 + chip - 18, 237, 22, { fill: "#fff", anchor: "end" })}</g>`;
  return `${logo(42, 23, 258, C.cobalt)}${tag}<rect class="cursor" x="${n(44 + textWidth(fonts.mono, ">_ DEFEND UTC HQ", 34))}" y="154" width="18" height="28" fill="${C.cobalt}"/>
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

/**
 * Someone walking up and down in front of the building. The legs swing from the
 * hip, and the pace is set by the length of the step, so the feet don't slide.
 */
const LEG = 27, SWING = 27, WALK = 0.62;
const STROLLERS = [
  { id: "walker1", hip: [30, 77], step: 0.72, start: 890, slope: 0.096, begin: -6 },
  { id: "walker2", hip: [27, 82], step: 0.84, start: 902, slope: 0.09, begin: -41 },
];
const X0 = 96, X1 = 1176;

function strollers() {
  const leg = (cls, fill, step, late) => `<g class="${cls}" style="animation-duration:${step}s;animation-delay:${n(late ? -step / 2 : 0)}s"><path d="M-8 -4H8V19H-8Z" fill="${C.navy}"/><path d="M-5 -4H5V17H-5Z" fill="${fill}"/><path d="M-8 18H9L12 21V${LEG}H-8Z" fill="#050d36"/></g>`;
  return STROLLERS.map(({ id, hip, step }) => `<g class="${id}"><g transform="scale(${WALK})"><ellipse cx="2" cy="0" rx="26" ry="6" fill="${C.navy}" fill-opacity=".45"/><g class="bob" style="animation-duration:${n(step / 2)}s"><g transform="translate(0 ${-LEG})">${leg("leg", "#0b36b4", step, true)}${leg("leg", C.cobalt, step, false)}</g><use href="#${id}" x="${-hip[0]}" y="${-LEG - hip[1]}"/></g></g></g>`).join("");
}

function strollMotion() {
  // Two steps cover twice the gap between the feet at full stretch.
  const stride = 2 * LEG * Math.sin((SWING * Math.PI) / 180) * WALK;
  return `@keyframes leg{0%{transform:rotate(-${SWING}deg)}50%{transform:rotate(${SWING}deg)}64%{transform:rotate(14deg) scaleY(.8)}82%{transform:rotate(-16deg) scaleY(.82)}100%{transform:rotate(-${SWING}deg)}}.leg{animation:leg .8s linear infinite}
@keyframes bob{0%,100%{transform:translateY(3px)}50%{transform:none}}.bob{animation:bob .4s ease-in-out infinite}` +
    STROLLERS.map(({ id, step, start, slope, begin }) => {
      const at = (x, turn) => `transform:translate(${x}px,${n(start + (x - X0) * slope)}px) scaleX(${turn})`;
      return `@keyframes ${id}{0%{${at(X0, 1)}}49.8%{${at(X1, 1)}}50%{${at(X1, -1)}}99.8%{${at(X0, -1)}}100%{${at(X0, 1)}}}.${id}{animation:${id} ${n(((X1 - X0) / (stride / (step / 2))) * 2)}s linear ${begin}s infinite}`;
    }).join("");
}

const CSS = `${FLIP_CSS}.lamp,.flash,.room,.shot,.pop,.hurt,.spark,.ring,.cell,.dust{opacity:0}.walker1{transform:translate(330px,909px)}.walker2{transform:translate(1010px,983px)}`;

function motion(hits, killed) {
  const shake = [...hits.map((t) => [t, 9]), [BIG + 0.2, 26]].sort((a, b) => a[0] - b[0]);
  const flinch = shake.map(([t, d]) => `${pct(t - 0.02)}{transform:none}${pct(t + 0.05)}{transform:translate(${d}px,${-d / 2}px)}${pct(t + 0.13)}{transform:translate(${-d / 2}px,${d / 4}px)}${pct(t + 0.22)}{transform:none}`).join("");
  const once = (name, stops) => `@keyframes ${name}{${stops}}.${name}{animation:${name} ${LOOP}s linear infinite backwards}`;
  return `${FLIP_MOTION}
@keyframes blink{0%,60%{opacity:1}61%,100%{opacity:.15}}.blink{animation:blink 1.1s linear infinite}
@keyframes cursor{0%,55%{opacity:1}56%,100%{opacity:0}}.cursor{animation:cursor 1.1s linear infinite}
@keyframes sway{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg)}}.sway{animation:sway 1.6s ease-in-out infinite}
@keyframes tap{0%,60%,100%{transform:none}75%{transform:rotate(4deg)}85%{transform:rotate(-1deg)}}.tap{animation:tap 1.3s ease-in-out infinite}
@keyframes breathe{0%,100%{transform:none}50%{transform:translateY(9px)}}.breathe{animation:breathe 1.8s ease-in-out infinite}
@keyframes glow{0%,42%,50%,100%{opacity:1}45%,47%{opacity:.1}70%{opacity:.55}}.glow{animation:glow 3s linear infinite}
@keyframes flinch{0%{transform:none}${flinch}100%{transform:none}}.flinch{animation:flinch ${LOOP}s linear infinite}
@keyframes scroll{to{transform:translateY(-54px)}}.scroll{animation:scroll 4s linear infinite}
@keyframes sprout{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(5deg)}}.sprout{transform-origin:431px 386px;animation:sprout 2.4s ease-in-out infinite}
@keyframes eq{0%,100%{transform:scaleY(.2)}50%{transform:scaleY(1)}}.eq{transform-origin:0 72px;animation:eq .7s ease-in-out infinite}
@keyframes beamside{0%,100%{opacity:.15}50%{opacity:1}}.beam-l{animation:beamside 1.6s linear infinite}.beam-r{animation:beamside 1.6s linear -.8s infinite}
@keyframes say{0%,6%{transform:scale(0)}10%,44%{transform:none}48%,100%{transform:scale(0)}}.say{animation:say 4s linear infinite}
@keyframes float{0%{transform:translateY(14px);opacity:0}25%{opacity:1}100%{transform:translate(8px,-34px);opacity:0}}.float{animation:float 2.4s linear infinite}
@keyframes hover{0%,100%{transform:none}50%{transform:translateY(-6px)}}.hover{animation:hover 2.1s ease-in-out infinite}
@keyframes ring{0%,40%{opacity:0;transform:none}45%{opacity:1}100%{opacity:0;transform:scale(1.5)}}.ring{transform-origin:1296px 524px;animation:ring 2.6s ease-out infinite}
@keyframes flash{0%,88%{opacity:0;transform:scale(.6)}90%,94%{opacity:1;transform:none}100%{opacity:0}}.flash{animation:flash 3.2s linear infinite}
@keyframes shake{0%,100%{transform:none}25%{transform:translate(1.5px,-1px)}75%{transform:translate(-1.5px,1px)}}.shake{animation:shake .16s linear infinite}
@keyframes flame{0%,100%{transform:scaleY(.7)}50%{transform:scaleY(1.25)}}.flame{animation:flame .24s linear infinite}
@keyframes fizz{0%{transform:none;opacity:1}100%{transform:translateY(-46px);opacity:0}}.fizz{animation:fizz 1.4s linear infinite}
@keyframes twinkle{0%,100%{transform:scale(.2)}50%{transform:none}}.twinkle{animation:twinkle 1.5s ease-in-out infinite}
@keyframes lamp{0%,48%{opacity:0}50%,96%{opacity:1}98%,100%{opacity:0}}.lamp{animation:lamp 9s linear infinite}
@keyframes cell{0%,100%{opacity:0}40%,60%{opacity:.9}}.cell{animation:cell 5s linear infinite}
@keyframes loose{0%,45%{opacity:1}55%,90%{opacity:0}100%{opacity:1}}.loose{animation:loose 5s linear infinite}
${strollMotion()}
@keyframes tumble{0%,70%,100%{transform:none}78%{transform:translate(6px,-34px) rotate(24deg)}88%{transform:translate(3px,0) rotate(4deg)}92%{transform:translate(2px,-7px)}}.tumble{animation:tumble 3.4s ease-in-out infinite}
@keyframes fall{0%{transform:none;opacity:0}5%{opacity:1}30%{transform:translateY(120px) rotate(80deg);opacity:1}40%,100%{transform:translateY(120px) rotate(80deg);opacity:0}}.fall{animation:fall 5s ease-in infinite}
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
    `<clipPath id="mon"><rect width="40" height="22"/></clipPath><clipPath id="stage"><rect width="152" height="76"/></clipPath><clipPath id="crowd"><path d="M60 560H330V776L90 747L60 736Z"/></clipPath>
<clipPath id="back-row"><path d="M0 0H1536V676L1290 650L1060 620L760 578L480 540L200 499L0 471Z"/></clipPath>
<clipPath id="front-row"><path d="M0 0H1536V909L1200 872L900 840L720 820L708 804L650 798L512 786L495 795L360 780L0 740Z"/></clipPath>
<filter id="white"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>`;
  const stones = [["rubble1", 925, 372, 0.44, 0], ["rubble3", 1052, 398, 0.5, 1.1], ["rubble2", 1262, 432, 0.46, 2], ["rubble1", 1342, 452, 0.4, 0.6], ["rubble3", 842, 352, 0.4, 1.7]];
  const body = `${backdrop()}
<use href="#plate" y="${PLATE_Y}"/>
${rooms(art)}
${strollers()}
<g class="${state.last.killed ? "land" : ""}">${bug()}</g>
${stones.map(([id, x, y, k, d]) => sprite(id, art[id], x, y, k, { cls: "tumble", style: `transform-origin:${x}px ${y - 16}px;animation-delay:-${d}s` })).join("")}
${[[1020, 432, 0], [1234, 438, 2.1]].map(([x, y, d]) => sprite("rubble3", art.rubble3, x, y, 0.28, { cls: "fall dust", style: `transform-origin:${x}px ${y - 10}px;animation-delay:-${d}s` })).join("")}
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
