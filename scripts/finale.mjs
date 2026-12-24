// The end of the walk. The path turns to the middle and opens onto a plaza,
// where the crowd says goodbye. Whoever steps on the teleporter is sent back to
// the HQ at the top. The club's logo sits below, in the stepped bowl from the site.

import { ROUND } from "../game/scene.mjs";
import { HIDDEN, MOTION, bubbles, flag, glow, late, pick, ping, twinkle } from "./effects.mjs";
import { BAND_MOTION, paper } from "./ground.mjs";
import { C, CELL, FLIP_CSS, FLIP_MOTION, W, image, logo, n, poses, random, sprite, svg, text } from "./lib.mjs";
import { CROWD, JOINS, PATH_CSS, PATH_MOTION, journey, march, road, walkTime, walkerSprites } from "./path.mjs";
import { SCREEN_CSS, SCREEN_MOTION } from "./screens.mjs";

const ROWS = 28, H = ROWS * CELL, NAVY = "#0a1660", STEP = 0.72, SIZE = 0.4, MID = W / 2;
/** The plaza is drawn at twice the size it is shown. */
const K = 0.5, LEFT = 57, TOP = 88.5, at = (x, y) => [LEFT + x * K, TOP + y * K];
const LANE = 2 * CELL, PAD = [MID, TOP + 215], HOME = [[JOINS.right, 0], [JOINS.right, LANE], [MID, LANE], PAD];

/** Half the bowl's width in cells, row by row, from the plaza down. */
const BOWL = [15, 15, 14, 14, 13, 12, 11, 9, 6], FIRST = ROWS - BOWL.length;

/** Everyone who came to wave: sprite, x, feet y, height in the picture. */
const PEOPLE = [["wave", 236, 420, 47], ["host", 354, 388, 47], ["wave2", 176, 524, 48], ["flagger", 308, 516, 48], ["five", 420, 604, 47], ["robot", 392, 492, 52], ["photo", 1122, 372, 47], ["leader", 1040, 600, 48], ["jumper", 1136, 478, 49], ["cheer", 1246, 508, 49], ["snapper", 1318, 428, 48], ["lab", 1184, 604, 48]];
const SITTERS = [["sitter", 566, 690, 45], ["sitter", 904, 690, 45, true]];
const SPRITES = ["plaza", "plaza-1", "plaza-2", "cat", ...[...PEOPLE, ...SITTERS].flatMap(([id]) => [`${id}-a`, `${id}-b`]), ...walkerSprites(CROWD)];

function bowl() {
  const rnd = random(19), box = (c, r) => `M${n(c * CELL)} ${n(r * CELL)}h${CELL}v${CELL}h-${CELL}z`, loose = BOWL.flatMap((half, i) => [-1, 1].flatMap((side) => [0, 1].filter(() => rnd() < 0.42).map((out) => [side < 0 ? 18 - half - 1 - out : 18 + half + out, FIRST + i]))).filter(([c]) => c >= 0 && c < 36);
  const lines = BOWL.map((half, i) => { const a = (18 - half) * CELL, b = (18 + half) * CELL, y = (FIRST + i) * CELL; return `M${n(a)} ${n(y)}H${n(b)}${Array.from({ length: half * 2 - 1 }, (_, k) => `M${n(a + (k + 1) * CELL)} ${n(y)}v${CELL}`).join("")}`; }).join("");
  return `<path d="${BOWL.map((half, i) => `M${n((18 - half) * CELL)} ${n((FIRST + i) * CELL)}h${n(half * 2 * CELL)}v${CELL}h-${n(half * 2 * CELL)}z`).join("")}" fill="${C.cobalt}"/>${loose.map(([c, r]) => `<path class="loose" ${late(rnd() * 5)} d="${box(c, r)}" fill="${C.cobalt}"/>`).join("")}${Array.from({ length: 9 }, () => { const r = Math.floor(rnd() * BOWL.length), c = 18 - BOWL[r] + Math.floor(rnd() * BOWL[r] * 2); return `<path class="glint" ${late(rnd() * 6)} d="${box(c, FIRST + r)}" fill="#3f6bea"/>`; }).join("")}<path d="${lines}" stroke="#fff" stroke-opacity=".14" stroke-width="1.1"/>`;
}

export function renderFinale(arrive, { art, fonts }) {
  const walk = walkTime(HOME, STEP, SIZE), [px, py] = PAD, person = ([id, x, y, high, flip], i) => { const [a, b] = at(x, y); return poses(id, art, a, b, high / art[`${id}-a`].h, { flip: Boolean(flip), every: 0.9 + (i % 5) * 0.22, delay: i * 0.37 }); };
  const shadow = ([, x, y]) => { const [a, b] = at(x, y); return `<ellipse cx="${n(a)}" cy="${n(b - 1)}" rx="13" ry="3.2" fill="${NAVY}" fill-opacity=".3"/>`; }, crowd = [...PEOPLE].sort((a, b) => a[2] - b[2]);
  // The teleporter flashes each time someone reaches it: every seven seconds.
  const flash = n(((arrive + walk) % 7) - 7 - 0.5), hues = ["#ffd24d", "#4d86ff", "#ff5fa8", "#3cdc6a"], rnd = random(4);
  const paperBits = hues.map((fill, k) => `<path class="fall" ${late(k * 1.05)} d="${Array.from({ length: 9 }, () => { const x = n(110 + rnd() * 626), y = n(86 + rnd() * 110); return `M${x} ${y}l5 2.5 -2.5 5 -5 -2.5z`; }).join("")}" fill="${fill}" stroke="${NAVY}" stroke-width=".9"/>`).join("");
  return svg({
    w: W, h: H,
    title: "The end of the walk: students wave goodbye on a plaza above the UOWD Tech Club logo, and a teleporter sends the walkers back to the HQ.",
    css: `${FLIP_CSS}${PATH_CSS}${SCREEN_CSS}${HIDDEN}.ray,.fall{opacity:0}`,
    motion: `${FLIP_MOTION}${PATH_MOTION}${BAND_MOTION}${pick(MOTION + SCREEN_MOTION, "cell twinkle ping bubble lit")}
${journey("home", HOME, ROUND, walk / ROUND)}
@keyframes ray{0%{opacity:0;transform:scaleY(.2)}6%,14%{opacity:.95;transform:scaleY(1)}24%,100%{opacity:0;transform:scaleY(1)}}.ray{animation:ray 7s linear infinite}
@keyframes wave{0%,100%{transform:translateY(calc(var(--a)*-1))}50%{transform:translateY(var(--a))}}.wave{animation:wave 1.5s ease-in-out infinite}
@keyframes fall{0%{opacity:1;transform:translateY(-20px)}80%{opacity:1;transform:translateY(200px)}100%{opacity:0;transform:translateY(250px)}}.fall{animation:fall 4.2s linear infinite}
@keyframes bunt{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}.bunt{animation:bunt 2.4s ease-in-out infinite}`,
    defs: `${[...new Set(SPRITES)].map((id) => image(id, art[id])).join("")}<linearGradient id="ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8ff4ff" stop-opacity=".95"/><stop offset=".55" stop-color="#8ff4ff" stop-opacity=".5"/><stop offset="1" stop-color="#8ff4ff" stop-opacity="0"/></linearGradient>`,
    body: `${paper(ROWS, "#c9d9ff", [[1, 1], [4, 0], [8, 2], [12, 0], [13, 3], [30, 4], [34, 6], [1, 6], [0, 21], [2, 24], [3, 26], [34, 22], [33, 25], [31, 27], [6, 27]])}${bowl()}
${road([[JOINS.right, -CELL], [JOINS.right, LANE], [MID, LANE], [MID, TOP + 136]])}
<g transform="translate(${LEFT} ${TOP}) scale(${K})">${flag(243, 34, 92, 52, { id: "west" })}${flag(1239, 34, 92, 52, { id: "east" })}<use href="#plaza"/><g class="bunt" style="transform-origin:1080px 84px"><use href="#plaza-1" x="941" y="80"/></g><g class="bunt" style="transform-origin:384px 84px;animation-delay:-1.1s"><use href="#plaza-2" x="247" y="80"/></g>
<path d="M670 258H794" stroke="#f2b632" stroke-width="5"/>${glow("#fff", [732, 424, 60, 14])}${ping("#bdf8ff", [732, 424, 62, 0.42], [732, 424, 62, 0.42], [732, 424, 62, 0.42])}${twinkle([600, 312, 14], [866, 312, 14], [600, 436, 14], [866, 436, 14])}<circle class="lit" cx="1192" cy="278" r="11" fill="#fff"/></g>
${crowd.map(shadow).join("")}${crowd.map(person).join("")}${sprite("cat", art.cat, ...at(1006, 372), 0.27)}
${march("home", HOME, { arrive, every: ROUND, size: SIZE, step: STEP })}
<path class="ray" style="transform-origin:${px}px ${n(py + 4)}px;animation-delay:${flash}s" d="M${px - 44} ${n(py + 1)}Q${px} ${n(py + 22)} ${px + 44} ${n(py + 1)}V${n(py - 170)}H${px - 44}Z" fill="url(#ray)"/>${bubbles([px - 20, n(py)], [px + 18, n(py - 3)])}
${SITTERS.map(person).join("")}${paperBits}
${logo(MID - 146, 474, 292, "#fff")}${text(fonts.head, "UOWD TECH CLUB", MID, 624, 24, { fill: "#fff", anchor: "middle", track: 1.5 })}`,
  });
}
