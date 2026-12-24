// About: a hero with the club flag, talking in a dialogue box, with the path
// winding around it.

import { CROSSING, ROUND } from "../game/scene.mjs";
import { BILLBOARD_ART, BILLBOARD_CSS, BILLBOARD_MOTION, billboard } from "./billboard.mjs";
import { C, CELL, W, chamfer, image, logo, n, random, sprite, svg, text, textWidth } from "./lib.mjs";
import { FOLK, JOINS, PATH_CSS, PATH_MOTION, journey, road, traveller, walkTime, walkerSprites } from "./path.mjs";

const H = 16 * CELL, NAVY = "#0a1660";
const cell = (v) => v * CELL;

/** The dialogue box, in whole grid cells. */
const BOX = { x: cell(5), y: cell(5), w: cell(30), h: cell(8) };

const ROUTE = [[JOINS.hq, -CELL], [JOINS.hq, cell(2.5)], [JOINS.about, cell(2.5)], [JOINS.about, H + CELL]];
const SIZE = 0.4, STEP = 0.72;
const WALK = [[JOINS.hq, 0], [JOINS.hq, cell(2.5) + 8], [JOINS.about, cell(2.5) + 8], [JOINS.about, H], [JOINS.about, H + 42]];
/** When the first walker crosses into the next picture. */
export const LEAVES = CROSSING + walkTime(WALK.slice(0, -1), STEP, SIZE);

const MENU = [
  ["LEARN", "Workshops led by members,", "from first code to full-stack."],
  ["BUILD", "Hackathons and team projects", "that ship."],
  ["CONNECT", "Meetups and talks with", "members and industry."],
];

/** White page, then cobalt that breaks into loose cells at both ends, like the club's site. */
function ground() {
  const rnd = random(23), solid = [], loose = [];
  const near = (c, x) => Math.abs((c + 0.5) * CELL - x) < 2.6 * CELL;
  for (const [row, share] of [[0, 0.16], [1, 0.55], [14, 0.55], [15, 0.16]]) for (let c = 0; c < 36; c++) {
    if (near(c, row < 9 ? JOINS.hq : JOINS.about)) continue;
    const r = rnd(); if (r < share) solid.push([c, row]); else if (r < share + 0.12) loose.push([c, row]);
  }
  const box = ([c, r]) => `M${n(cell(c))} ${n(cell(r))}h${CELL}v${CELL}h-${CELL}z`;
  const lines = (from, to) => `${Array.from({ length: 36 }, (_, i) => `M${n(cell(i))} ${n(from)}V${n(to)}`).join("")}${Array.from({ length: Math.round((to - from) / CELL) + 1 }, (_, i) => `M0 ${n(from + i * CELL)}H${W}`).join("")}`;
  const glint = Array.from({ length: 12 }, () => [Math.floor(rnd() * 36), 2 + Math.floor(rnd() * 12)]);
  return `<rect width="${W}" height="${H}" fill="#fff"/><path d="${lines(0, H)}" stroke="${C.line}" stroke-width="1.1"/>
<path d="M0 ${cell(2)}H${W}V${cell(14)}H0Z${solid.map(box).join("")}" fill="${C.cobalt}"/>${loose.map((p) => `<path class="loose" style="animation-delay:-${n(rnd() * 6)}s" d="${box(p)}" fill="${C.cobalt}"/>`).join("")}
${glint.map((p) => `<path class="glint" style="animation-delay:-${n(rnd() * 7)}s" d="${box(p)}" fill="#3f6bea"/>`).join("")}<path d="${lines(cell(2), cell(14))}" stroke="#fff" stroke-opacity=".14" stroke-width="1.1"/>`;
}

/** The flag is cut into strips that rise and fall one after another. */
function flag(x, y, w, h, lean) {
  const strips = 11, wide = w / strips;
  const cloth = `<rect x="-2" y="0" width="${w + 2}" height="${h}" fill="${C.cobalt}" stroke="#0b0d1c" stroke-width="3.4"/><path d="M0 ${h * 0.72}H${w}V${h}H0Z" fill="${NAVY}" fill-opacity=".3"/>${logo(w * 0.15, h * 0.26, w * 0.7, "#fff")}`;
  return `<g transform="translate(${n(x)} ${n(y)}) skewX(${lean})">${Array.from({ length: strips }, (_, i) => `<clipPath id="fl${i}"><rect x="${n(i * wide - (i ? 0 : 4))}" y="-20" width="${n(wide + (i ? 0.6 : 4.6) + (i === strips - 1 ? 3 : 0))}" height="${h + 40}"/></clipPath><g clip-path="url(#fl${i})"><g class="wave" style="--a:${n(0.4 + (i / strips) * 5.2)}px;animation-delay:${n(i * 0.11 - 3)}s">${cloth}</g></g>`).join("")}</g>`;
}

export function renderAbout({ art, fonts }) {
  const { head, mono } = fonts;
  // Hero: his sprite is 350 x 388, with the pole's tip at (219, 4) and his fist at (295, 242).
  const k = 0.44, hx = BOX.x + 8, hy = BOX.y + BOX.h - 388 * k - 2, at = (x, y) => [hx + x * k, hy + y * k];
  const [fx, fy] = at(222, 12);
  const pose = (id, cls) => `<use class="${cls}" href="#${id}" transform="translate(${n(hx)} ${n(hy)}) scale(${k})"/>`;

  const tx = BOX.x + 222, size = 35, line1 = BOX.y + 43, line2 = BOX.y + 82;
  // A highlighter runs over the two key words, one after the other.
  const word = (before, str, y, i) => {
    const x = tx + textWidth(head, before, size), w = textWidth(head, str, size);
    const late = `animation-delay:${i * 1.2}s`, box = `x="${n(x - 5)}" y="${n(y - 31)}" width="${n(w + 6)}" height="37"`;
    return `<clipPath id="hl${i}"><rect class="sweep" style="${late};transform-origin:${n(x - 5)}px 0" ${box}/></clipPath><g class="mark" style="${late}"><g clip-path="url(#hl${i})"><rect ${box} fill="${C.cobalt}"/>${text(head, str, x, y, size, { fill: "#fff" })}</g></g>`;
  };
  const menu = MENU.map(([name, a, b], i) => {
    const y = BOX.y + 112 + i * 24, late = `style="animation-delay:${i * 3 - 9}s"`;
    return `${text(mono, name, tx + 20, y, 17)}<g class="pick${i ? "" : " first"}" ${late}><path d="${chamfer(tx - 4, y - 16.5, 104, 21, [0, 6, 0, 0])}" fill="${C.cobalt}"/><path class="nudge" d="M${tx + 4} ${y - 11.5}l7 5.5 -7 5.5" fill="none" stroke="#fff" stroke-width="3"/>${text(mono, name, tx + 20, y, 17, { fill: "#fff" })}${text(mono, a, tx + 128, BOX.y + 128, 15.5)}${text(mono, b, tx + 128, BOX.y + 150, 15.5)}</g>`;
  }).join("");

  const stop = (id, x, y, s, extra) => `<ellipse cx="${x + 3}" cy="${y - 2}" rx="${n(art[id].w * s * 0.48)}" ry="4.5" fill="${NAVY}" fill-opacity=".35"/>${sprite(id, art[id], x, y, s, extra)}`;
  const names = ["hero-a", "hero-b", "hero-c", ...BILLBOARD_ART, "lamp", "palm", "bench", "tree", "bush", "cat", ...walkerSprites(FOLK)];

  return svg({
    w: W, h: H,
    title: "About UTC. A club run by students, for builders. Learn: workshops led by members, from first code to full-stack. Build: hackathons and team projects that ship. Connect: meetups and talks with members and industry.",
    css: `${PATH_CSS}${BILLBOARD_CSS}.say,.wink,.mark,.pick,.glint{opacity:0}.first{opacity:1}`,
    motion: `${PATH_MOTION}${BILLBOARD_MOTION}${journey("trip", WALK, ROUND, walkTime(WALK, STEP, SIZE) / ROUND)}
@keyframes loose{0%,45%{opacity:1}55%,90%{opacity:0}100%{opacity:1}}.loose{animation:loose 5s linear infinite}
@keyframes glint{0%,100%{opacity:0}45%,55%{opacity:.8}}.glint{animation:glint 6s linear infinite}
@keyframes wave{0%,100%{transform:translateY(calc(var(--a)*-1))}50%{transform:translateY(var(--a))}}.wave{animation:wave 1.5s ease-in-out infinite}
@keyframes say{0%,5%,10%,15%,20%,25%,30%,36%,100%{opacity:0}2.5%,7.5%,12.5%,17.5%,22.5%,27.5%,33%{opacity:1}}.say{animation:say 5s step-end infinite}
@keyframes wink{0%,60%,63%,82%,85%,100%{opacity:0}61%,83%{opacity:1}}.wink{animation:wink 5s step-end infinite}
@keyframes cheer{0%,100%{transform:none}50%{transform:translateY(-2.5px)}}.cheer{animation:cheer 1.5s ease-in-out infinite}
@keyframes mark{0%,48%{opacity:1}48.1%,100%{opacity:0}}.mark{animation:mark 9s linear infinite}
@keyframes sweep{0%{transform:scaleX(0)}7%,100%{transform:none}}.sweep{animation:sweep 9s ease-out infinite}
@keyframes pick{0%,33.2%{opacity:1}33.3%,100%{opacity:0}}.pick{animation:pick 9s step-end infinite}
@keyframes nudge{0%,100%{transform:none}50%{transform:translateX(3px)}}.nudge{animation:nudge .7s ease-in-out infinite}
@keyframes cursor{0%,55%{opacity:1}56%,100%{opacity:0}}.cursor{animation:cursor 1.1s linear infinite}
@keyframes hop{0%,100%{transform:none}50%{transform:translateY(4px)}}.hop{animation:hop .9s ease-in-out infinite}
@keyframes rustle{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.8deg)}}.rustle{animation:rustle 2.8s ease-in-out infinite}
@keyframes light{0%,100%{opacity:.2}50%{opacity:.5}}.light{animation:light 2.2s ease-in-out infinite}
@keyframes purr{0%,100%{transform:none}50%{transform:scaleY(1.025)}}.purr{animation:purr 1.7s ease-in-out infinite}`,
    defs: names.map((id) => image(id, art[id])).join(""),
    body: `${ground()}
${stop("palm", cell(33.4), cell(4.55), 0.78, { cls: "rustle", style: `transform-origin:${cell(33.4)}px ${cell(4.55)}px` })}${stop("bench", cell(29.4), cell(4.55), 0.62)}<circle class="light" cx="${cell(26)}" cy="${cell(1.25)}" r="22" fill="${C.yellow}"/>${stop("lamp", cell(26), cell(4.55), 0.72)}
${billboard({ art, fonts, x: 390, y: 24, w: 200, h: 58, floor: cell(4.6), title: "ABOUT UTC", second: "EST. 2022" })}
${road(ROUTE)}
${FOLK.map((who, i) => traveller("trip", who, SIZE, STEP, n(CROSSING + i * 14 - ROUND), WALK)).join("")}
<path d="${chamfer(BOX.x, BOX.y + 7, BOX.w, BOX.h, 22)}" fill="#8fb0f5" stroke="${NAVY}" stroke-width="4"/><path d="${chamfer(BOX.x, BOX.y, BOX.w, BOX.h, 22)}" fill="#fff" stroke="${NAVY}" stroke-width="4"/>
<g class="cheer">${flag(fx, fy, 78, 56, 17.7)}${pose("hero-a", "")}${pose("hero-b", "say")}${pose("hero-c", "wink")}</g>
<path d="M${BOX.x + 206} ${BOX.y + 14}V${BOX.y + BOX.h - 14}" stroke="${C.cobalt}" stroke-width="4"/>
${text(head, "A CLUB RUN BY STUDENTS,", tx, line1, size)}${text(head, "FOR BUILDERS", tx, line2, size)}<rect class="cursor" x="${n(tx + textWidth(head, "FOR BUILDERS", size) + 5)}" y="${line2 - 4}" width="20" height="5" fill="${C.cobalt}"/>
${word("A CLUB RUN BY ", "STUDENTS", line1, 0)}${word("FOR ", "BUILDERS", line2, 1)}
${menu}<path d="M${tx + 113} ${BOX.y + 98}V${BOX.y + BOX.h - 18}" stroke="${C.sky}" stroke-width="2.5"/>
<path class="hop" d="M${BOX.x + BOX.w - 78} ${BOX.y + BOX.h - 26}h18l-9 10z" fill="${C.cobalt}"/>
${stop("tree", cell(34.3), cell(15.5), 0.6)}${stop("bush", cell(31.6), cell(15.6), 0.6, { cls: "rustle", style: `transform-origin:${cell(31.6)}px ${cell(15.6)}px` })}${stop("cat", cell(27.8), cell(15.5), 0.44, { cls: "purr", style: `transform-origin:${cell(27.8)}px ${cell(15.5)}px` })}`,
  });
}
