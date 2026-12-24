// Life inside the eight rooms: who is there, what they do, and what moves
// around them. Coordinates are in the 1536 x 1024 scene.

import { C, n, poses, random, sprite } from "../scripts/lib.mjs";

/** What you can see of each room between its walls. Nothing in a room is drawn outside this. */
export const INSIDE = {
  core: [[240, 300], [490, 331], [402, 531], [122, 490]],
  programming: [[507, 333], [770, 362], [690, 571], [420, 533]],
  ai: [[787, 365], [1052, 405], [988, 614], [706, 572]],
  cyber: [[1086, 407], [1385, 455], [1360, 535], [1330, 600], [1310, 651], [1015, 612]],
  events: [[108, 510], [383, 545], [295, 775], [80, 750], [50, 714], [50, 605]],
  media: [[412, 553], [673, 585], [597, 797], [520, 789], [505, 798], [318, 775]],
  projects: [[697, 592], [983, 628], [905, 843], [718, 821], [700, 805], [612, 797]],
  research: [[1003, 635], [1310, 672], [1262, 838], [1200, 876], [922, 842]],
};

const SIZE = 0.8;

/**
 * Everyone in the building. x and y are the feet. `behind` people are drawn
 * before the furniture in front of them, and `cut` ones stand at the front
 * wall, which hides their legs.
 */
export const PEOPLE = [
  { room: "core", who: "chair", x: 313, y: 437, every: 2.8, behind: true },
  { room: "core", who: "core1", x: 207, y: 490, every: 2.4 },
  { room: "core", who: "core2", x: 398, y: 480, every: 2.4, delay: 1.2 },
  { room: "programming", who: "girl", x: 490, y: 514, every: 1 },
  { room: "programming", who: "gunner", x: 539, y: 547, every: 2.2 },
  { room: "ai", who: "hijabi", x: 790, y: 578, every: 1 },
  { room: "ai", who: "tablet", x: 966, y: 602, every: 1.2 },
  { room: "cyber", who: "hacker", x: 1116, y: 620, every: 0.6 },
  { room: "cyber", who: "laptop", x: 1246, y: 638, every: 0.7 },
  { room: "events", who: "singer", x: 198, y: 700, every: 0.9 },
  { room: "events", who: "fan1", x: 118, y: 782, size: 0.74, every: 0.8, cut: true },
  { room: "events", who: "fan3", x: 184, y: 789, size: 0.74, every: 1.6, delay: 0.5, cut: true },
  { room: "events", who: "fan2", x: 249, y: 796, size: 0.74, every: 0.8, delay: 0.4, cut: true },
  { room: "media", who: "presenter", x: 524, y: 746, every: 1.8 },
  { room: "media", who: "cameraman", x: 399, y: 768, every: 2.6 },
  { room: "media", who: "clapper", x: 566, y: 784, every: 1.6 },
  { room: "projects", who: "clipboard", x: 899, y: 806, every: 2, behind: true },
  { room: "projects", who: "wrench", x: 690, y: 797, every: 0.8 },
  { room: "research", who: "scope", x: 1036, y: 851, every: 3.2 },
  { room: "research", who: "laptop", x: 1180, y: 864, every: 0.6, delay: 0.3 },
];
export const personSize = SIZE;

export const ROOM_SPRITES = [...new Set(PEOPLE.map((p) => p.who))].flatMap((who) => [`${who}-a`, `${who}-b`]).concat("robot-a", "robot-b", "rocket", "table", "toolbox", "mic", "bunting");

/** A flat w x h picture laid onto a slanted surface, from three of its corners. */
export const onto = ([x0, y0], [x1, y1], [x2, y2], w, h) =>
  `matrix(${[(x1 - x0) / w, (y1 - y0) / w, (x2 - x0) / h, (y2 - y0) / h, x0, y0].map((v) => String(Math.round(v * 1e4) / 1e4)).join(" ")})`;

const points = (list) => list.map((p) => p.map(n).join(",")).join(" ");
const late = (s) => `animation-delay:-${n(s)}s`;
const shade = (x, y, w = 26) => `<ellipse cx="${n(x + 6)}" cy="${n(y - 4)}" rx="${w}" ry="${n(w * 0.3)}" fill="${C.navy}" fill-opacity=".28"/>`;

/** A speech bubble: box, tail and three typing dots. (x, y) is the tip of the tail. */
const bubble = (x, y, lean, delay) => {
  const cx = x + lean, top = y - 38, low = y - 13;
  return `<g class="say" style="transform-origin:${x}px ${y}px;${late(delay)}"><path d="M${cx - 20} ${top}H${cx + 20}V${low}H${cx + 4}L${x} ${y}L${cx - 7} ${low}H${cx - 20}Z" fill="#fff" stroke="${C.navy}" stroke-width="3.5" stroke-linejoin="round"/>${[-10, 0, 10].map((d, i) => `<rect class="dot" style="animation-delay:${n(i * 0.16)}s" x="${cx + d - 2.5}" y="${top + 10}" width="5" height="5" fill="${C.cobalt}"/>`).join("")}</g>`;
};
const steam = (x, y, d) => `<path class="steam" style="${late(d)}" d="M${x} ${y}q-4 -4 0 -8t0 -8" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`;
const star = (x, y, r, d) => `<path class="twinkle" style="transform-origin:${x}px ${y}px;${late(d)}" d="M${x} ${y - r}l${n(r * 0.3)} ${n(r * 0.7)} ${n(r * 0.7)} ${n(r * 0.3)} -${n(r * 0.7)} ${n(r * 0.3)} -${n(r * 0.3)} ${n(r * 0.7)} -${n(r * 0.3)} -${n(r * 0.7)} -${n(r * 0.7)} -${n(r * 0.3)} ${n(r * 0.7)} -${n(r * 0.3)}z" fill="${C.yellow}" stroke="${C.navy}" stroke-width="1.5"/>`;
const spark = (x, y, d, fill, s = 4) => `<rect class="blink" style="${late(d)}" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" fill="${fill}"/>`;

/** Code or text rolling up a small screen. */
function rolling(id, [a, b, c], w, h, back, inks, seed) {
  const rnd = random(seed), rows = Math.ceil(h / 5) + 3, tall = rows * 5;
  const lines = Array.from({ length: rows }, (_, i) => `<rect x="${n(2 + (i % 3) * w * 0.09)}" y="${2 + i * 5}" width="${n(w * (0.25 + rnd() * 0.45))}" height="2.6" fill="${inks[i % inks.length]}"/>`).join("");
  return `<clipPath id="${id}"><rect width="${w}" height="${h}"/></clipPath><g transform="${onto(a, b, c, w, h)}"><g clip-path="url(#${id})"><rect width="${w}" height="${h}" fill="${back}"/><g class="roll" style="--roll:-${tall}px;${late(seed % 4)}">${lines}<g transform="translate(0 ${tall})">${lines}</g></g></g></g>`;
}

const fallen = (art, id, x, y, k) => `<ellipse cx="${x + 4}" cy="${y - 2}" rx="${n(art[id].w * k * 0.55)}" ry="4" fill="${C.navy}" fill-opacity=".3"/>${sprite(id, art[id], x, y, k)}`;

const FURNITURE = {
  core: {
    back: () => `<g transform="${onto([191, 396], [224, 365], [191, 434], 33, 38)}"><rect width="33" height="38" fill="#fff"/>${[[4, 13, C.cobalt], [13, 21, C.green], [22, 29, C.red]].map(([x, h, c], i) => `<rect class="grow" style="${late(i * 0.7)}" x="${x}" y="${35 - h}" width="7" height="${h}" fill="${c}"/>`).join("")}</g>
<circle cx="375" cy="393" r="13" fill="#fff"/><g stroke="${C.navy}" stroke-width="3" stroke-linecap="round"><path class="spin" style="transform-origin:375px 393px;animation-duration:60s" d="M375 393v-6"/><path class="spin" style="transform-origin:375px 393px;animation-duration:5s" d="M375 393v-10"/></g><circle cx="375" cy="393" r="2" fill="${C.red}"/>`,
    front: () => `<use href="#table" x="231" y="405"/>${rolling("lap1", [[264, 423], [293, 418.5], [267, 447]], 30, 24, "#9fd4fb", ["#fff", "#e3f3ff"], 3)}${rolling("lap2", [[331, 423.5], [359, 433], [327.5, 444]], 29, 21, "#9fd4fb", ["#fff", "#e3f3ff"], 6)}${steam(262, 456, 0)}${steam(342, 460, 0.8)}`,
    over: () => bubble(228, 408, 20, 0.4),
  },
  programming: {
    back: () => `${rolling("mon1", [[522.5, 412.5], [556, 418], [523.5, 431]], 34, 19, C.navy, [C.green, C.sky, C.yellow], 5)}${rolling("mon2", [[592.5, 420.5], [626, 426], [593.5, 439.5]], 34, 19, C.navy, [C.sky, C.green, C.pink], 10)}<rect class="drip" x="672" y="425" width="3" height="5" fill="#6b3a1e"/>${steam(705, 426, 0.3)}`,
    front: () => `<circle class="glow" cx="640" cy="486" r="6" fill="${C.green}"/>`,
  },
  ai: {
    back: (art) => `${fallen(art, "rubble2", 1000, 517, 0.3)}${fallen(art, "rubble3", 966, 511, 0.27)}${[[768, 447, 0], [777, 430, 0.3], [786, 419, 0.6], [791, 409, 0.9]].map(([x, y, d]) => spark(x, y, d, "#fff")).join("")}${[[756, 505, 0.2], [764, 491, 0.5], [772, 478, 0.8], [779, 463, 1]].map(([x, y, d]) => spark(x, y, d, C.yellow)).join("")}<ellipse class="wave" style="transform-origin:892px 528px" cx="892" cy="528" rx="38" ry="20" fill="none" stroke="${C.cobalt}" stroke-width="4"/>`,
    front: (art) => `<ellipse cx="892" cy="532" rx="27" ry="11" fill="${C.navy}" fill-opacity=".35"/><g class="hover">${poses("robot", art, 892, 536, 0.82, { every: 1.4 })}</g>`,
  },
  cyber: {
    back: (art) => `${fallen(art, "rubble1", 1303, 626, 0.27)}<g transform="${onto([1052, 500], [1092, 462], [1048, 566], 40, 66)}"><path class="spin" style="transform-origin:20px 31px;animation-duration:2.6s" d="M20 31V13A18 18 0 0 1 34 20Z" fill="#7dff5a" fill-opacity=".75"/></g>
<path class="alarm" d="M1131 487L1086 466V508ZM1131 487L1178 470V510Z" fill="${C.red}" fill-opacity=".3"/><path class="alarm" d="M1122 480q9 -7 18 0v14h-18z" fill="#ffd0d0"/>
${[[1110, 523], [1110, 538], [1110, 552], [1110, 565], [1135, 527], [1135, 542], [1135, 556], [1135, 568], [1181, 530], [1181, 544], [1181, 558], [1181, 571], [1206, 533], [1206, 547], [1206, 561], [1206, 575]].map(([x, y], i) => `<rect class="blink" style="${late((i * 0.37) % 1.6)};animation-duration:${n(0.7 + ((i * 7) % 5) * 0.22)}s" x="${x - 2.5}" y="${y - 2.5}" width="5" height="5" fill="${i % 4 === 1 ? C.yellow : C.green}"/>`).join("")}
${[[1148, 489, C.sky, 0], [1148, 498, "#fff", 0.9]].map(([x, y, c, d]) => `<rect class="pulse" style="${late(d)}" x="${x}" y="${y}" width="9" height="3.5" fill="${c}"/>`).join("")}
<path class="ring" d="M1296 478l36 13v27q0 28 -36 44q-36 -16 -36 -44v-27z" fill="none" stroke="${C.cobalt}" stroke-width="4"/>`,
  },
  events: {
    back: (art) => `<clipPath id="stage"><rect width="119" height="69"/></clipPath><g transform="${onto([162, 598], [308, 612.5], [162, 667], 146, 69)}" clip-path="url(#stage)">${Array.from({ length: 9 }, (_, i) => `<rect class="eq" style="${late((i * 0.29) % 1)};animation-duration:${n(0.5 + ((i * 3) % 4) * 0.13)}s" x="${4 + i * 13}" y="34" width="8" height="35" fill="${i % 2 ? C.bright : C.cobalt}"/>`).join("")}</g>
${sprite("bunting", art.bunting, 229, 638, 1, { cls: "wind", style: "transform-origin:229px 600px" })}
<polygon class="light" points="163,589 175,597 236,704 184,699" fill="${C.yellow}" fill-opacity=".45"/><polygon class="light" style="${late(0.8)}" points="288,604 298,613 262,712 214,704" fill="#fff3b0" fill-opacity=".45"/>
<use href="#mic" x="228" y="632"/>
${[[98, 663, 8, 0], [98, 685, 10, 0.1], [303, 686, 9, 0], [303, 709, 11, 0.1]].map(([x, y, r, d]) => `<circle class="boom" style="transform-origin:${x}px ${y}px;${late(d)}" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${C.sky}" stroke-width="2.5"/>`).join("")}`,
    over: () => [[266, 648, 0, C.cobalt], [128, 640, 1.2, C.pink], [276, 660, 1.7, C.green]].map(([x, y, d, c]) => `<g class="float" style="${late(d)}"><path d="M${x} ${y}v-16l11 -4v15" fill="none" stroke="${c}" stroke-width="3.5"/><path d="M${x - 7} ${y - 3}h7v6h-7zM${x + 4} ${y - 7}h7v6h-7z" fill="${c}"/></g>`).join(""),
  },
  media: {
    back: () => `<polygon class="off" points="607,610 638,614 638,625 606,621" fill="#7a0c16"/><polygon class="air" points="600,603 645,608 644,632 599,627" fill="none" stroke="${C.red}" stroke-width="3"/>`,
    front: () => `<circle class="blink" cx="450" cy="722" r="3" fill="${C.red}"/><g class="flash" style="transform-origin:602px 660px"><path d="M602 616l9 30 30 -11 -17 26 26 15 -32 4 6 32 -22 -23 -22 23 5 -32 -32 -4 26 -15 -17 -26 30 11z" fill="${C.yellow}"/><polygon points="583,641 620,645 620,678 583,674" fill="#fff"/></g>`,
  },
  projects: {
    back: () => `<g class="print"><rect x="886" y="703" width="12" height="6" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/><path d="M892 709v5" stroke="${C.orange}" stroke-width="3"/></g>`,
    front: (art) => `<use href="#toolbox" x="825" y="759"/>${shade(780, 776, 24)}<g class="shake"><g class="flame" style="transform-origin:782px 768px"><path d="M771 764h22l-3 13 -8 11 -8 -11z" fill="${C.orange}"/><path d="M777 764h10l-2 7 -3 6 -3 -6z" fill="${C.yellow}"/></g>${sprite("rocket", art.rocket, 782, 772, 0.68)}</g>`,
  },
  research: {
    back: () => [[1068, 713, 0], [1086, 727, 0.4], [1101, 716, 0.8], [1121, 725, 1.1], [1097, 738, 0.6]].map(([x, y, d]) => spark(x, y, d, "#fff", 5)).join(""),
    front: () => `${[[1181, 750, 0, "#22c3f5"], [1189, 748, 0.6, "#22c3f5"], [1217, 754, 0.3, C.pink], [1225, 752, 0.9, C.pink]].map(([x, y, d, c]) => `<rect class="fizz" style="${late(d)}" x="${x - 2.5}" y="${y}" width="5" height="5" fill="${c}"/>`).join("")}${star(1150, 722, 9, 0)}${star(1164, 736, 6, 0.6)}`,
  },
};

/**
 * The front wall. Each room gets its own windows, evenly spaced across its
 * width and lit in its colour, and a pillar marks where a dividing wall ends.
 */
const LEFT = { top: (x) => 773 + (x - 90) * 0.1118, low: (x) => 864 + (x - 90) * 0.1105 };
const RIGHT = { top: (x) => 847 + (x - 740) * 0.1089, low: (x) => 932 + (x - 740) * 0.1045 };
const FRONT = [
  { wall: LEFT, from: 80, to: 294, count: 2, glass: "#ff9c1a", light: "party" },
  { wall: LEFT, from: 320, to: 488, count: 2, glass: "#ff5aad", light: "snap" },
  { wall: RIGHT, from: 744, to: 902, count: 2, glass: "#a95cf5", light: "weld" },
  { wall: RIGHT, from: 924, to: 1204, count: 3, glass: "#6cc9fb", light: "calm" },
];
const PILLARS = [[296, 318, LEFT], [903, 923, RIGHT]];
const WIDE = 54, TALL = 45;

function front() {
  const pillars = PILLARS.map(([a, b, { top, low }]) => `<polygon points="${points([[a, top(a) - 3], [b, top(b) - 3], [b, low(b)], [a, low(a)]])}" fill="#fff"/><polygon points="${points([[b - 7, top(b - 7) - 3], [b, top(b) - 3], [b, low(b)], [b - 7, low(b - 7)]])}" fill="#b4c8f7"/><path d="M${a} ${n(top(a) - 3)}V${n(low(a))}M${b} ${n(top(b) - 3)}V${n(low(b))}" stroke="#0a1660" stroke-width="3.5"/>`);
  const windows = FRONT.flatMap(({ wall, from, to, count, glass, light }, r) => {
    const gap = (to - from - count * WIDE) / (count + 1);
    return Array.from({ length: count }, (_, i) => {
      const x = from + gap + i * (WIDE + gap), y = wall.top(x) + 21;
      return `<g transform="${onto([x, y], [x + WIDE, wall.top(x + WIDE) + 21], [x, y + TALL], WIDE, TALL)}"><rect x="-4" y="${TALL - 1}" width="${WIDE + 8}" height="7" fill="#fff" stroke="#0a1660" stroke-width="3"/><rect width="${WIDE}" height="${TALL}" fill="#0a1660"/><rect x="3.5" y="3.5" width="${WIDE - 7}" height="${TALL - 7}" fill="#fff"/><rect x="6.5" y="6.5" width="${WIDE - 13}" height="${TALL - 13}" fill="${glass}"/><rect class="${light}" style="${late(r * 0.4 + i * 0.7)}" x="6.5" y="6.5" width="${WIDE - 13}" height="${TALL - 13}" fill="#fff"/><path d="M6.5 6.5h${WIDE - 13}v6h-${WIDE - 13}z" fill="#0a1660" fill-opacity=".22"/><path d="M12 38L24 12.5h6L18 38zM21.5 38l12 -25.5h3L24.500 38z" fill="#fff" fill-opacity=".55"/><path d="M${WIDE / 2} 5v${TALL - 10}M5 ${TALL / 2}h${WIDE - 10}" stroke="#fff" stroke-width="3"/></g>`;
    });
  });
  return pillars.concat(windows).join("\n");
}

export const roomDefs = () => Object.entries(INSIDE).map(([id, shape]) => `<clipPath id="in-${id}"><polygon points="${points(shape)}"/></clipPath>`).join("");

export function renderRooms(art) {
  const stand = ({ who, x, y, size = SIZE, every, delay }) => shade(x, y) + poses(who, art, x, y, size, { every, delay });
  const rooms = Object.keys(INSIDE).map((id) => {
    const here = PEOPLE.filter((p) => p.room === id).sort((a, b) => a.y - b.y), { back, front, over } = FURNITURE[id];
    // Far to near: walls and screens, people behind furniture, the furniture, then everyone else.
    return `<g clip-path="url(#in-${id})">${back?.(art) ?? ""}${here.filter((p) => p.behind).map(stand).join("")}${front?.(art) ?? ""}${here.filter((p) => !p.behind).map(stand).join("")}</g>${over?.(art) ?? ""}`;
  });
  return rooms.concat(front()).join("\n");
}

/** Hidden until their animation runs. */
export const ROOM_CSS = ".party,.snap,.weld,.calm,.flash,.ring,.wave,.off,.air,.alarm,.steam,.drip,.pulse{opacity:0}";

export const ROOM_MOTION = `@keyframes roll{to{transform:translateY(var(--roll))}}.roll{animation:roll 5s linear infinite}
@keyframes grow{0%,100%{transform:scaleY(.45)}50%{transform:scaleY(1)}}.grow{transform-origin:0 35px;animation:grow 2.6s ease-in-out infinite}
@keyframes spin{to{transform:rotate(360deg)}}.spin{animation:spin 4s linear infinite}
@keyframes steam{0%{opacity:0;transform:translateY(5px)}30%{opacity:.95;transform:translate(.9px,-.7px)}100%{opacity:0;transform:translate(3px,-14px)}}.steam{animation:steam 1.8s linear infinite}
@keyframes drip{0%{opacity:1;transform:none}40%{opacity:1;transform:translateY(8px)}41%,100%{opacity:0;transform:translateY(8px)}}.drip{animation:drip 1.3s linear infinite}
@keyframes say{0%,4%{transform:scale(0)}8%{transform:scale(1.1)}11%,60%{transform:none}64%,100%{transform:scale(0)}}.say{animation:say 5s linear infinite}
@keyframes dot{0%,60%,100%{transform:none}30%{transform:translateY(-4px)}}.dot{animation:dot .9s ease-in-out infinite}
@keyframes hover{0%,100%{transform:none}50%{transform:translateY(-7px)}}.hover{animation:hover 2.1s ease-in-out infinite}
@keyframes wave{0%{opacity:.9;transform:none}100%{opacity:0;transform:scale(1.45)}}.wave{animation:wave 1.7s ease-out infinite}
@keyframes ring{0%,40%{opacity:0;transform:none}45%{opacity:1;transform:scale(1.03)}100%{opacity:0;transform:scale(1.35)}}.ring{transform-origin:1296px 520px;animation:ring 2.6s ease-out infinite}
@keyframes alarm{0%,49.9%{opacity:1}50%,100%{opacity:0}}.alarm{animation:alarm .9s linear infinite}
@keyframes pulse{0%{opacity:1;transform:none}100%{opacity:1;transform:translate(98px,15px)}}.pulse{animation:pulse 1.8s linear infinite}
@keyframes eq{0%,100%{transform:scaleY(.2)}50%{transform:scaleY(1)}}.eq{transform-origin:0 69px;animation:eq .7s ease-in-out infinite}
@keyframes wind{0%,100%{transform:skewX(-7deg)}50%{transform:skewX(8deg)}}.wind{animation:wind 1.9s ease-in-out infinite}
@keyframes light{0%,100%{opacity:.25}50%{opacity:1}}.light{animation:light 1.6s linear infinite}
@keyframes boom{0%,100%{transform:scale(.72)}20%{transform:scale(1.12)}}.boom{animation:boom .8s ease-out infinite}
@keyframes float{0%{transform:translateY(12px);opacity:0}25%{transform:translate(2px,.5px);opacity:1}100%{transform:translate(8px,-34px);opacity:0}}.float{animation:float 2.4s linear infinite}
@keyframes off{0%,64%{opacity:0}65%,100%{opacity:1}}.off{animation:off 1.4s linear infinite}
@keyframes air{0%,64%{opacity:1}65%,100%{opacity:0}}.air{animation:air 1.4s linear infinite}
@keyframes flash{0%,88%{opacity:0;transform:scale(.6)}90%,94%{opacity:1;transform:none}100%{opacity:0;transform:none}}.flash{animation:flash 3.2s linear infinite}
@keyframes print{0%,100%{transform:translateX(-7px)}50%{transform:translateX(8px)}}.print{animation:print 1.1s linear infinite}
@keyframes shake{0%,100%{transform:none}25%{transform:translate(1.5px,-1px)}75%{transform:translate(-1.5px,1px)}}.shake{animation:shake .16s linear infinite}
@keyframes flame{0%,100%{transform:scaleY(.7)}50%{transform:scaleY(1.25)}}.flame{animation:flame .24s linear infinite}
@keyframes fizz{0%{transform:none;opacity:1}100%{transform:translateY(-40px);opacity:0}}.fizz{animation:fizz 1.4s linear infinite}
@keyframes twinkle{0%,100%{transform:scale(.2)}50%{transform:none}}.twinkle{animation:twinkle 1.5s ease-in-out infinite}
@keyframes party{0%,100%{opacity:0}25%{opacity:.55}50%{opacity:.1}75%{opacity:.4}}.party{animation:party 1.6s linear infinite}
@keyframes snap{0%,86%,100%{opacity:0}89%{opacity:1}}.snap{animation:snap 3.2s linear infinite}
@keyframes weld{0%,20%,30%,44%,100%{opacity:0}24%{opacity:.8}36%{opacity:.6}40%{opacity:.1}}.weld{animation:weld 2.6s linear infinite}
@keyframes calm{0%,100%{opacity:0}50%{opacity:.4}}.calm{animation:calm 4s ease-in-out infinite}`;
