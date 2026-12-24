// The biggest events: four windows along a side street. Each one is a stage
// with depth. The back moves one way and the people in front the other way,
// and the front group is bigger than its frame.

import { ROUND } from "../game/scene.mjs";
import { BILLBOARD_ART, BILLBOARD_CSS, BILLBOARD_MOTION, billboard } from "./billboard.mjs";
import { HIDDEN, MOTION, bulbs, fit, glow, late, leds, pick, ping, signal, steam, twinkle } from "./effects.mjs";
import { paper } from "./ground.mjs";
import { C, CELL, FLIP_CSS, FLIP_MOTION, W, chamfer, image, logo, n, sprite, svg, text, textWidth } from "./lib.mjs";
import { CROWD, FOLK, JOINS, PATH_CSS, PATH_MOTION, STUDENTS, journey, march, road, stroll, walkTime, walkerSprites } from "./path.mjs";
import { SCREEN_CSS, SCREEN_MOTION } from "./screens.mjs";

const ROWS = 26, H = ROWS * CELL, NAVY = "#0a1660", STEP = 0.72, SIZE = 0.4;
const DOWN = [[JOINS.right, 0], [JOINS.right, H], [JOINS.right, H + 42]];
/** A card is a window with its name below. The art behind it is 760 wide and hangs over on every side. */
const WIDE = 356, HIGH = 214, BAR = 47, PANE = { w: WIDE - 18, h: HIGH - BAR - 15 }, BACK = (PANE.w + 26) / 760;

/** (x, y) is the card's corner. `front` is where the group stands: its middle, its feet, and its scale. */
const CARDS = [
  { id: "ctf", x: 8, y: 112, accent: "#ff4d4d", name: "UOWD CAPTURE THE FLAG", when: "22 JUNE 2026", who: "DEF-X, HACKTHEBOX", front: [246, 0.425] },
  { id: "ai", x: 382, y: 112, accent: "#ff9a3d", name: "THE AI CHALLENGE", when: "21 FEB 2025", who: "UOWD ALUMNI, DUBAI POLICE", front: [192, 0.46] },
  { id: "odoo", x: 8, y: 388, accent: "#3cdc6a", name: "THE ODOO SERIES", when: "1–8 JUNE 2026", who: "ENGINEERS AUSTRALIA, ODOO", front: [190, 0.43] },
  { id: "inno", x: 382, y: 388, accent: "#ffc93c", name: "AI INNOVATORS HACKATHON", when: "22 JAN 2026", who: "UOWD ALUMNI, KITTY'S CAFÉ", front: [180, 0.395] },
];
const STREET = 359;

/** A flag that waves away from its pole to the left, in strips that rise and fall one after another. */
function flag(x, y, w, h) {
  const strips = 9, wide = w / strips, cloth = `<rect x="${-w}" y="0" width="${w + 1}" height="${h}" fill="${C.cobalt}" stroke="${NAVY}" stroke-width="5"/><path d="M${-w} ${n(h * 0.74)}H1V${h}H${-w}Z" fill="${NAVY}" fill-opacity=".3"/>${logo(-w * 0.86, h * 0.26, w * 0.72, "#fff")}`;
  return `<g transform="translate(${x} ${y})">${Array.from({ length: strips }, (_, i) => `<clipPath id="fl${i}"><rect x="${n(-(i + 1) * wide - (i === strips - 1 ? 5 : 0.4))}" y="-30" width="${n(wide + (i === strips - 1 ? 5 : 0.8))}" height="${h + 60}"/></clipPath><g clip-path="url(#fl${i})"><g class="wave" style="--a:${n(1 + (i / strips) * 9)}px;animation-delay:${n(i * 0.12 - 3)}s">${cloth}</g></g>`).join("")}</g>`;
}

/** What moves behind the glass, in the art's own 760 x 409 pixels. */
const BEHIND = {
  ctf: () => `<g transform="translate(380.5 248.5)"><g class="turn">${[0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0 -21V21" stroke="#dfe5f5" stroke-width="5" stroke-linecap="round"/>`).join("")}<circle r="13" fill="none" stroke="#dfe5f5" stroke-width="4"/></g><circle r="6" fill="#ff5a5a"/></g>${signal("#ffb3b3", 5, 2.2, "M0 408L95 353L185 330L275 296", "M760 408L650 342L560 326L470 298", "M95 401L215 338H262L330 298", "M660 401L545 338H505L430 298")}${glow("#ffd0d0", [380, 192, 52, 14], [116, 333, 24, 10], [656, 333, 24, 10], [30, 358, 34, 12], [736, 358, 30, 12])}${bulbs("#ff8080", 7, [297, 95], [445, 95], [110, 140], [158, 160], [570, 160], [618, 140])}<path class="lit" d="M158 57L251 72V140L158 120ZM613 68L540 98V147L616 120Z" fill="#a9fbff"/>`,
  ai: () => `${signal("#fff", 5, 2.6, "M128 116L166 80L238 91L289 94L324 76L386 61L426 78L491 89L527 81L559 106L601 106L667 84")}${ping("#9ff4ff", [289, 94, 14], [426, 78, 12], [491, 89, 14], [601, 106, 14])}${glow("#fff6b0", [386, 206, 14, 20], [386, 120, 8, 40])}${[0, 1, 2, 3, 4].map((i) => `<path class="race" ${late(i * 0.32)} d="M383 292L383 306" stroke="#ffe58a" stroke-width="5"/>`).join("")}<g class="glide"><ellipse cx="221" cy="28" rx="34" ry="3.4" fill="#d6fbff" fill-opacity=".8"/><ellipse cx="582" cy="51" rx="34" ry="3.4" fill="#d6fbff" fill-opacity=".8"/></g>${bulbs("#bff6ff", 8, [114, 307], [652, 307], [195, 295], [576, 295])}`,
  odoo: () => `${signal("#fff", 6, 2.4, "M335 150L230 254", "M360 150L307 254", "M385 150V254", "M409 150L469 254", "M435 150L548 254")}${glow("#fff", [168, 41, 40, 7], [244, 42, 34, 7], [322, 42, 30, 7], [444, 42, 30, 7], [514, 42, 34, 7], [596, 41, 40, 7])}${twinkle([232, 208, 14], [548, 208, 14], [385, 120, 12])}`,
  inno: () => `${bulbs("#fff8d0", 7, [302, 5], [321, 14], [346, 24], [371, 32], [391, 37], [416, 41], [441, 41], [464, 37], [489, 30], [512, 16])}<g transform="translate(668 66)"><path class="hand" d="M0 0V-25" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/><path class="hand slow" d="M0 0V-17" stroke="#e8453c" stroke-width="6" stroke-linecap="round"/><circle r="4.5" fill="${NAVY}"/></g>${glow("#fff", [173, 262, 36, 22], [236, 262, 34, 22], [298, 262, 36, 22], [583, 262, 36, 22], [650, 262, 34, 22], [722, 262, 36, 22])}${steam(112, 146)}${twinkle([372, 86, 9], [410, 100, 8], [340, 104, 8])}`,
};
/** What moves on the group in front, in the sprite's own pixels. */
const AHEAD = {
  ctf: () => `${flag(150, 38, 132, 84)}${twinkle([153, 14, 15])}${leds([237, 249, 262], [275, 304], 9, 9)}${leds([320, 332, 344], [325], 9, 9)}${leds([278, 289, 300], [366], 9, 9)}${glow("#c8ffb0", [124, 327, 40, 26])}`,
  ai: () => `<path class="blink" d="M366 161H410V178H366Z" fill="#dff6ff"/><path class="blink" ${late(0.8)} d="M462 161H510V178H462Z" fill="#ffd9d2"/>${ping("#4db2ff", [388, 168, 20])}${ping("#ff5a5a", [486, 168, 20])}${glow("#fff", [227, 157, 30, 16], [222, 201, 18, 9])}`,
  odoo: () => twinkle([457, 14, 16], [432, 6, 11], [484, 10, 11], [80, 256, 12]),
  inno: () => `<circle class="lit" cx="214" cy="116" r="78" fill="#fff6b0" fill-opacity=".5"/>${bulbs("#fff", 5, [180, 108], [196, 88], [236, 92], [252, 110], [214, 78])}`,
};

function card({ id, x, y, accent, name, when, who, front }, i, { art, fonts }) {
  const { head, mono } = fonts, px = x + 9, py = y + 9, feet = y + HIGH - BAR - 2, [mid, scale] = front, sprite = art[`event-${id}`], room = WIDE - 40;
  const lift = `transform="translate(${n(x + mid - (sprite.w * scale) / 2)} ${n(feet - sprite.h * scale)}) scale(${scale})"`, date = when, size = fit(head, name, room, 23);
  const wide = textWidth(mono, date, 12.6) + 16, partners = fit(mono, `WITH ${who}`, room - wide - 8, 12);
  if (partners < 10.4) throw new Error(`${who} doesn't fit on its card`);
  return `<path d="${chamfer(x, y + 6, WIDE, HIGH, 15)}" fill="#8fb0f5" stroke="${NAVY}" stroke-width="3.4"/><path d="${chamfer(x, y, WIDE, HIGH, 15)}" fill="#fff" stroke="${NAVY}" stroke-width="3.4"/>
<clipPath id="pane${i}"><path d="${chamfer(px, py, PANE.w, PANE.h, 10)}"/></clipPath><g clip-path="url(#pane${i})"><g class="far" ${late(i * 1.7)}><g transform="translate(${n(px - 13)} ${n(py - 24)}) scale(${n(BACK * 1e3) / 1e3})"><use href="#event-${id}-back"/>${BEHIND[id]()}</g></g><path class="sheen" ${late(i * 1.9)} d="M${n(px - 120)} ${n(py)}h46l-52 ${PANE.h}h-46z" fill="#fff" fill-opacity=".28"/></g><path d="${chamfer(px, py, PANE.w, PANE.h, 10)}" fill="none" stroke="${NAVY}" stroke-width="2.6"/>
<path d="${chamfer(px, y + HIGH - BAR, PANE.w, BAR - 7, [0, 0, 9, 9])}" fill="${C.cobalt}" stroke="${NAVY}" stroke-width="2"/><path d="M${n(px)} ${n(y + HIGH - BAR - 3)}h${PANE.w}" stroke="${accent}" stroke-width="5"/>
<g class="near" ${late(i * 1.7)}><ellipse cx="${n(x + mid)}" cy="${n(feet - 3)}" rx="${n(sprite.w * scale * 0.47)}" ry="8" fill="${NAVY}" fill-opacity=".45"/><g ${lift}><use href="#event-${id}"/>${AHEAD[id]()}</g></g>
${text(head, name, x + 20, y + HIGH - 27.5, size, { fill: "#fff" })}<path d="${chamfer(x + 19, y + HIGH - 22.5, wide, 15, 4)}" fill="${accent}"/>${text(mono, date, x + 27, y + HIGH - 10.6, 12.6, { fill: NAVY })}${text(mono, `WITH ${who}`, x + 19 + wide + 8, y + HIGH - 10.8, partners, { fill: "#dbe8ff" })}`;
}

export function renderEvents(arrive, { art, fonts }) {
  // The font has no É, so it is an E with an accent on top.
  const [adv, e] = fonts.mono.glyphs.E, kit = { art, fonts: { ...fonts, mono: { ...fonts.mono, glyphs: { ...fonts.mono.glyphs, "É": [adv, `${e}M250 -790L390 -925L490 -925L345 -790Z`] } } } };
  const bend = W - 4.5 * CELL, visitors = [stroll({ id: FOLK[1][0], name: "visit1", step: STEP, from: [70, STREET + 9], to: [640, STREET + 9], size: SIZE, begin: -9 }), stroll({ id: STUDENTS[0][0], name: "visit2", step: STEP, from: [610, STREET - 3], to: [120, STREET - 3], size: SIZE, begin: -21 })];
  const stop = (id, x, y, s) => sprite(id, art[id], x, y, s), names = [...CARDS.flatMap(({ id }) => [`event-${id}`, `event-${id}-back`]), ...BILLBOARD_ART, "tree", "bush", "lamp", "palm", ...walkerSprites(CROWD)];
  const picture = svg({
    w: W, h: H,
    title: "Our biggest events. UOWD Capture the Flag, 22 June 2026, with DEF-X and HackTheBox. The AI Challenge, 21 February 2025, with UOWD Alumni and Dubai Police. The Odoo Series, 1 to 8 June 2026, with Engineers Australia and Odoo. AI Innovators Hackathon, 22 January 2026, with UOWD Alumni and Kitty's Café.",
    css: `${FLIP_CSS}${PATH_CSS}${SCREEN_CSS}${HIDDEN}${BILLBOARD_CSS}.race{opacity:0}${visitors.map((v) => v.css).join("")}`,
    motion: `${FLIP_MOTION}${PATH_MOTION}${BILLBOARD_MOTION}${pick(MOTION + SCREEN_MOTION, "cell twinkle blink chase run ping steam lit turn")}
${journey("down", DOWN, ROUND, walkTime(DOWN, STEP, SIZE) / ROUND)}${visitors.map((v) => v.motion).join("")}
@keyframes far{0%,100%{transform:translateX(-7px)}50%{transform:translateX(7px)}}.far{animation:far 7s ease-in-out infinite}
@keyframes near{0%,100%{transform:translateX(5px)}50%{transform:translateX(-5px)}}.near{animation:near 7s ease-in-out infinite}
@keyframes sheen{0%,55%{transform:none}80%,100%{transform:translateX(520px)}}.sheen{animation:sheen 7.6s linear infinite}
@keyframes wave{0%,100%{transform:translateY(calc(var(--a)*-1))}50%{transform:translateY(var(--a))}}.wave{animation:wave 1.5s ease-in-out infinite}
@keyframes race{0%{opacity:0;transform:translateY(0) scale(1)}10%{opacity:1;transform:translateY(2px) scale(1)}100%{opacity:1;transform:translateY(112px) scale(1.6)}}.race{transform-origin:383px 292px;animation:race 1.6s ease-in infinite}
@keyframes glide{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.96)}}.glide{animation:glide .2s linear infinite}
@keyframes hand{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}.hand{animation:hand 5s linear infinite}.slow{animation:hand 60s linear infinite}`,
    defs: [...new Set(names)].map((id) => image(id, art[id])).join(""),
    body: `${paper(ROWS, "#c9d9ff", [[1, 1], [3, 0], [6, 2], [28, 1], [30, 0], [26, 3], [0, 3], [9, 1], [23, 0], [31, 3], [5, 24], [14, 25], [22, 24], [29, 25], [10, 25]])}
${stop("palm", 48, 108, 0.62)}${stop("bush", 100, 108, 0.5)}${stop("lamp", 150, 108, 0.6)}${stop("lamp", 596, 108, 0.6)}${stop("bush", 652, 108, 0.5)}${stop("tree", 706, 109, 0.62)}
${billboard({ ...kit, x: 228, y: 26, w: 290, h: 58, floor: 108, title: "BIGGEST EVENTS" })}
${road([{ points: [[-30, STREET], [bend, STREET], [JOINS.right, STREET + JOINS.right - bend]], wide: 2 * CELL }, [[JOINS.right, -CELL], [JOINS.right, H + CELL]]])}
${CARDS.slice(0, 2).map((c, i) => card(c, i, kit)).join("")}${visitors.map((v) => v.body).join("")}${CARDS.slice(2).map((c, i) => card(c, i + 2, kit)).join("")}
${march("down", DOWN, { arrive, every: ROUND, size: SIZE, step: STEP })}`,
  });
  return { picture, leaves: arrive + walkTime(DOWN.slice(0, 2), STEP, SIZE) };
}
