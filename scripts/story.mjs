// The club's story: five terraces, one for each year, and a club house that
// grows from a tent to a tower that is still being built.

import { ROUND } from "../game/scene.mjs";
import { HIDDEN, MOTION, bulbs, fit, glow, late, pick, ping, twinkle } from "./effects.mjs";
import { paper } from "./ground.mjs";
import { C, CELL, FLIP_CSS, FLIP_MOTION, W, chamfer, image, logo, n, poses, sprite, svg, text, textWidth } from "./lib.mjs";
import { CROWD, JOINS, PATH_CSS, PATH_MOTION, journey, march, road, traveller, walkTime, walkerSprites } from "./path.mjs";
import { SCREEN_CSS, SCREEN_MOTION } from "./screens.mjs";

const ROWS = 18, H = ROWS * CELL, NAVY = "#0a1660", GOLD = "#ffd24d", STEP = 0.72, SIZE = 0.4;
/** The scene is drawn at twice the size it is shown. */
const K = 0.5, LEFT = 5, TOP = 62, at = (x, y) => [LEFT + x * K, TOP + y * K];
const DOWN = [[JOINS.right, 0], [JOINS.right, H], [JOINS.right, H + 42]];

/** The website's own chapters. `box` is the sign on the terrace wall, in the scene's pixels. */
const YEARS = [
  { box: [34, 610, 244, 83], year: "2022–23", size: "~10 STUDENTS" },
  { box: [290, 556, 242, 84], year: "2023–24", size: "20–30 STUDENTS" },
  { box: [540, 500, 282, 142], year: "2024–25", size: "50 STUDENTS", won: ["CLUB OF THE YEAR"] },
  { box: [832, 438, 282, 206], year: "2025–26", size: "60 STUDENTS", won: ["BEST EVENT", "INNOVATION IN", "STUDENT ENGAGEMENT"] },
  { box: [1126, 362, 254, 282], year: "2026–NOW", done: ["FLOOR WARS", "SECURITYHQ", "AI FESTIVAL", "HACKATHON", "EGG DROP"] },
];

/** Who stands on which terrace: sprite, x, feet y, faces left. More people every year. */
const PEOPLE = [["coder", 96, 610], ["wrench", 332, 552], ["clipboard", 448, 552, true], ["five", 582, 494], ["photo", 728, 494], ["leader", 850, 430], ["friends", 930, 432], ["lab", 1036, 430, true], ["tablet", 1160, 350], ["wrench", 1246, 350, true]];
const SPRITES = ["story", "story-load", "airship", "drone", ...PEOPLE.flatMap(([id]) => [`${id}-a`, `${id}-b`]), ...walkerSprites(CROWD)];

/** One student climbs from the first tent to the newest building, year by year. */
const CLIMB = [[128, 612], [222, 612], [288, 556], [470, 556], [546, 494], [758, 494], [836, 430], [1052, 430], [1134, 352], [1290, 352]].map(([x, y]) => at(x, y)), CLIMBER = 0.27, CLIMB_STEP = 0.5, CLIMB_TIME = Math.ceil(walkTime(CLIMB, CLIMB_STEP, CLIMBER) + 3);

const flag = (x, y, w, h, i) => `<g transform="translate(${x} ${y})"><path class="cloth" ${late(i * 0.4)} d="M0 0Q${n(w * 0.25)} ${n(-h * 0.22)} ${n(w * 0.5)} 0T${w} 0V${h}Q${n(w * 0.75)} ${n(h * 1.22)} ${n(w * 0.5)} ${h}T0 ${h}Z" fill="${C.cobalt}" stroke="${NAVY}" stroke-width="4" stroke-linejoin="round"/></g>`;

/** Lines sit centred on the sign, whatever its height. The build stops if one doesn't fit. */
function sign({ head, mono }, { box, year, size, won = [], done = [] }, i) {
  const [x, y] = at(box[0], box[1]), w = box[2] * K, h = box[3] * K, cx = x + w / 2, small = i < 2, room = w - 18, prize = Math.min(12.4, ...won.map((str) => fit(mono, str, room, 12.4)));
  const lines = [[head, year, fit(head, year, room, small ? 21 : 27), "#fff", 0], ...(size ? [[mono, size, small ? 12 : 14.5, "#bfe6ff", small ? 5.5 : 9]] : []), ...won.map((str, k) => [mono, str, prize, GOLD, k ? 6 : 10]), ...done.map((str, k) => [mono, str, 12, "#e6f0ff", k ? 9.5 : 13])];
  const tall = ([, , most]) => most * 0.73, total = lines.reduce((sum, l) => sum + tall(l) + l[4], 0);
  if (total > h - 11 || prize < 11) throw new Error(`The ${year} sign is too low for its text`);
  let base = y + (h - total) / 2;
  return `<path d="${chamfer(x, y, w, h, 9)}" fill="#fff" stroke="${NAVY}" stroke-width="3"/><path d="${chamfer(x + 4.5, y + 4.5, w - 9, h - 9, 6)}" fill="${C.cobalt}" stroke="${NAVY}" stroke-width="1.4"/>${lines.map((l, k) => {
    const [font, str, most, fill, gap] = l, listed = k > lines.length - done.length - 1; base += gap + tall(l);
    if (textWidth(font, str, most) > room - (listed ? 18 : 0)) throw new Error(`${str} doesn't fit the ${year} sign`);
    return listed ? `<path d="M${n(x + 13)} ${n(base - 4.6)}l3.2 3.6 6 -7.4" fill="none" stroke="#5dff9e" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>${text(font, str, x + 28, base, most, { fill })}` : text(font, str, cx, base, most, { fill, anchor: "middle" });
  }).join("")}`;
}

export function renderStory(arrive, { art, fonts, scenes }) {
  const ship = 0.56, [sx, sy] = [12, 4], [dock] = [TOP + 150], bend = W - 4.5 * CELL;
  const people = PEOPLE.map(([id, x, y, flip], i) => { const [a, b] = at(x, y), high = 33; return `<ellipse cx="${n(a)}" cy="${n(b - 0.5)}" rx="8.5" ry="2.2" fill="${NAVY}" fill-opacity=".32"/>${poses(id, art, a, b, high / 112, { flip: Boolean(flip), every: 1.3 + (i % 4) * 0.4, delay: i * 0.31 })}`; }).join("");
  const spinner = (x, y) => `<g transform="translate(${x} ${y})"><g class="whirl"><path d="M0 0Q-9 -20 0 -36Q9 -20 0 0Q-9 20 0 36Q9 20 0 0" fill="#fff" stroke="${NAVY}" stroke-width="4"/></g><circle r="6" fill="${GOLD}" stroke="${NAVY}" stroke-width="3.4"/></g>`;
  const picture = svg({
    w: W, h: H,
    title: "Our story. 2022–23: about 10 students. 2023–24: 20 to 30 students. 2024–25: 50 students, Club of the Year. 2025–26: 60 students, Best Event and Innovation in Student Engagement. 2026 to now: Floor Wars, SecurityHQ visit, Dubai AI Festival, hackathon and Egg Drop.",
    css: `${FLIP_CSS}${PATH_CSS}${SCREEN_CSS}${HIDDEN}.patrol{transform:translate(470px,56px)}`,
    motion: `${FLIP_MOTION}${PATH_MOTION}${pick(MOTION + SCREEN_MOTION, "cell cloth hover twinkle blink chase ping lit turn")}
${journey("down", DOWN, ROUND, walkTime(DOWN, STEP, SIZE) / ROUND)}${journey("climb", CLIMB, CLIMB_TIME, (CLIMB_TIME - 3) / CLIMB_TIME)}
@keyframes patrol{0%,100%{transform:translate(392px,64px)}50%{transform:translate(538px,46px)}}.patrol{animation:patrol 12s ease-in-out infinite}
@keyframes load{0%,100%{transform:translate(0,0)}25%{transform:translate(0,34px)}45%{transform:translate(0,34px)}70%{transform:translate(0,-6px)}}.load{animation:load 7s ease-in-out infinite}
@keyframes whirl{0%{transform:scaleY(1)}50%{transform:scaleY(.12)}100%{transform:scaleY(1)}}.whirl{animation:whirl .3s linear infinite}
@keyframes drift{0%,100%{transform:translate(0,0)}25%{transform:translate(5px,-4px)}50%{transform:translate(9px,1px)}75%{transform:translate(4px,4px)}}.drift{animation:drift 8s ease-in-out infinite}
@keyframes spark{0%{opacity:0;transform:scale(.3)}30%{opacity:1;transform:scale(1)}60%,100%{opacity:0;transform:scale(1.2)}}.spark{transform-box:fill-box;transform-origin:50% 50%;animation:spark .8s linear infinite}`,
    defs: [...new Set(SPRITES)].map((id) => image(id, art[id])).join(""),
    body: `${paper(ROWS, "#c9d9ff", [[16, 0], [17, 0], [19, 2], [20, 1], [22, 0], [16, 5], [15, 7], [9, 8], [11, 9], [2, 9], [0, 11], [24, 1], [25, 3], [6, 8], [13, 6]])}
${road([{ points: [[LEFT + 700, dock], [bend, dock], [JOINS.right, dock + JOINS.right - bend]], wide: 1.4 * CELL }, [[JOINS.right, -CELL], [JOINS.right, H + CELL]]])}
<g transform="translate(${LEFT} ${TOP}) scale(${K})"><use href="#story"/>
${flag(195, 468, 32, 21, 0)}${flag(442, 368, 32, 21, 1)}${flag(1115, 70, 32, 21, 2)}
<g transform="translate(728.5 256)"><g class="turn">${[0, 120, 240].map((a) => `<path transform="rotate(${a})" d="M-3 -2Q-9 -22 -1 -40Q7 -24 3 -2Z" fill="#fff" stroke="${NAVY}" stroke-width="3.6" stroke-linejoin="round"/>`).join("")}</g><circle r="6" fill="${GOLD}" stroke="${NAVY}" stroke-width="3.4"/></g>
<g class="load"><path d="M1219 20V58" stroke="${NAVY}" stroke-width="5"/><path d="M1219 20V58" stroke="#aeb9dc" stroke-width="2"/><use href="#story-load" x="1184" y="54"/></g><path d="M1207 38H1231V54H1207Z" fill="#dfe6fb" stroke="${NAVY}" stroke-width="4"/>
${bulbs("#fff", 5.5, [112, 546], [133, 548], [153, 546], [172, 548], [190, 544])}${glow("#bdf3ff", [141, 567, 24, 12])}${ping("#4d86ff", [592, 262, 22], [850, 98, 18])}
${[[575, 330, 44, 18], [708, 330, 40, 18], [580, 366, 44, 18], [712, 366, 40, 18], [578, 407, 44, 20], [712, 407, 40, 20], [348, 442, 20, 20], [382, 442, 20, 20]].map(([x, y, w, h], i) => `<rect class="blink" style="animation-duration:${n(3 + (i % 3) * 1.4)}s;animation-delay:-${n(i * 1.3)}s" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="#14307e" fill-opacity=".72"/>`).join("")}
<path d="M860 254H996V330H860Z" fill="#0b1430"/>${logo(876, 270, 104, "#fff")}<path class="lit" d="M860 254H996V330H860Z" fill="#5ab0ff" fill-opacity=".35"/>${twinkle([876, 362, 13], [986, 362, 13], [647, 406, 13], [1022, 96, 15])}
${glow("#fff3b0", [45, 554, 15], [270, 478, 17], [348, 652, 17], [628, 652, 17], [881, 652, 17], [1125, 645, 18], [1088, 260, 13], [1383, 259, 13])}<rect class="blink" x="1123" y="291" width="38" height="13" fill="#fff" fill-opacity=".85"/><rect class="blink" ${late(0.8)} x="1182" y="304" width="38" height="12" fill="#fff" fill-opacity=".85"/>
${[[1262, 210], [1196, 268], [1160, 172]].map(([x, y], i) => `<path class="spark" ${late(i * 0.27)} d="M${x - 12} ${y}H${x + 12}M${x} ${y - 12}V${y + 12}M${x - 8} ${y - 8}L${x + 8} ${y + 8}M${x + 8} ${y - 8}L${x - 8} ${y + 8}" stroke="#ffe14d" stroke-width="3.4" stroke-linecap="round"/>`).join("")}</g>
${YEARS.map((y, i) => sign(fonts, y, i)).join("")}${people}${[0, 1].map((i) => traveller("climb", CROWD[i * 3 + 1], CLIMBER, CLIMB_STEP, n(-i * CLIMB_TIME / 2 - 2), CLIMB)).join("")}
<g class="patrol"><g class="hover">${sprite("drone", art.drone, 0, 0, 0.36)}</g></g>
<g class="drift"><g transform="translate(${sx} ${sy}) scale(${ship})">${spinner(150, 231)}${spinner(451, 231)}<use href="#airship"/>${glow("#fff", [268, 231, 14], [304, 231, 14], [341, 231, 14])}</g>${text(fonts.head, "OUR STORY", sx + 322 * ship, sy + 125 * ship, fit(fonts.head, "OUR STORY", 340 * ship, 40), { fill: "#fff", anchor: "middle" })}</g>
${march("down", DOWN, { arrive, every: ROUND, size: SIZE, step: STEP })}`,
  });
  return { picture, leaves: arrive + walkTime(DOWN.slice(0, 2), STEP, SIZE) };
}
