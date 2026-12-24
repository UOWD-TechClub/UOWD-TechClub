// Three islands you can click: LinkedIn, Instagram and email. Each one is its
// own picture, because a README can only link whole pictures. The path runs
// down the right in a fourth one. Side by side they are one scene.

import { ROUND } from "../game/scene.mjs";
import { HIDDEN, MOTION, bulbs, fit, glow, hanging, late, pick, steam, twinkle, underside } from "./effects.mjs";
import { paper } from "./ground.mjs";
import { C, CELL, W, chamfer, image, n, svg, text, textWidth } from "./lib.mjs";
import { CROWD, JOINS, PATH_CSS, PATH_MOTION, dashes, journey, march, paving, walkTime, walkerSprites } from "./path.mjs";
import { SCREEN_CSS, SCREEN_MOTION } from "./screens.mjs";

const ROWS = 14, H = ROWS * CELL, NAVY = "#0a1660", STEP = 0.72, SIZE = 0.4;
/** The README gives an island 28.84% of the width and the path 13.47%. Cut to those sizes, all four end up equally high. */
const WIDE = W * 0.2884, EDGE = WIDE * 3, REST = W * 0.1347;
const DOWN = [[JOINS.right, 0], [JOINS.right, H], [JOINS.right, H + 42]];
/** Islands are drawn at this scale, with a street behind them that leads to the path. */
const K = 0.42, TOP = 9, STREET = 160, BEND = 740;

const GLYPHS = {
  linkedin: `<path d="M20.4 20.5h-3.5v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9v5.7H9.4V9h3.4v1.6c.5-.9 1.6-1.9 3.4-1.9 3.6 0 4.2 2.4 4.2 5.5zM5.3 7.4a2.1 2.1 0 1 1 0-4.1 2.1 2.1 0 0 1 0 4.1zM7.1 20.5H3.6V9h3.5z" fill="currentColor"/>`,
  instagram: `<path d="M7.5 2.5h9a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5zM12 7.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8z" fill="none" stroke="currentColor" stroke-width="2.3"/><circle cx="17.5" cy="6.5" r="1.4" fill="currentColor"/>`,
  email: `<path d="M2.5 5.5h19v13.5h-19zM3 6l9 7.5L21 6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>`,
};
const glyph = (id, x, y, size, colour) => `<g transform="translate(${n(x - size / 2)} ${n(y - size / 2)}) scale(${n((size / 24) * 100) / 100})" color="${colour}">${GLYPHS[id]}</g>`;
const heart = (x, y, i) => `<g transform="translate(${x} ${y})"><path class="bubble" ${late(i * 0.55)} d="M0 13C-21 -2 -12 -15 0 -6C12 -15 21 -2 0 13Z" fill="#ff2d6f" stroke="#fff" stroke-width="3"/></g>`;
const letter = (i) => `<g class="post" ${late(i * 1.1)}><path d="M-25 -17H25V17H-25Z" fill="#fff" stroke="${NAVY}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-24 -16L0 4L24 -16" fill="none" stroke="${C.cobalt}" stroke-width="4" stroke-linejoin="round"/></g>`;

/** `live` is what moves on an island, in its own pixels. */
const LINKS = [
  { id: "linkedin", name: "LINKEDIN", handle: "uowd-tech-club", hue: "#0a66c2",
    live: () => `${glyph("linkedin", 238, 146, 172, "#fff")}<clipPath id="board"><path d="M106 36H372V252H106Z"/></clipPath><g clip-path="url(#board)"><path class="shine" d="M40 30h46l-70 226h-46z" fill="#fff" fill-opacity=".3"/></g>${glow("#eafcff", [230, 268, 60, 32])}${twinkle([121, 24, 12], [355, 24, 12])}` },
  { id: "instagram", name: "INSTAGRAM", handle: "@uowd_tech_club", hue: "#d62976",
    live: () => `${glyph("instagram", 225, 365, 66, "#d62976")}<rect class="snap" x="196" y="139" width="54" height="22" fill="#fff"/><path class="snap" d="M223 92L232 138L290 150L232 162L223 208L214 162L156 150L214 138Z" fill="#fff"/>${twinkle([206, 214, 15])}${heart(346, 330, 0)}${heart(372, 296, 1)}${heart(338, 262, 2)}<circle class="lit" cx="396" cy="168" r="36" fill="none" stroke="#fff" stroke-width="11"/>` },
  { id: "email", name: "EMAIL", handle: "tech.uowd@gmail.com", hue: "#d97b00",
    live: () => `${[0, 1, 2].map(letter).join("")}${glow("#fff6bf", [62, 184, 26, 30])}${bulbs("#fff", 5, [343, 226], [371, 219], [326, 231])}${twinkle([389, 268, 12])}` },
];

/**
 * The street behind the islands and where it joins the path. Its dashes stand
 * still, because they cross from one picture into the next.
 */
const LANE = [[60, STREET], [BEND, STREET], [JOINS.right, STREET + JOINS.right - BEND]];
const street = `${paving([{ points: LANE, wide: 1.6 * CELL }, [[JOINS.right, -CELL], [JOINS.right, H + CELL]]])}<path d="M${LANE.map((p) => p.map(n).join(" ")).join("L")}" fill="none" stroke="${C.cobalt}" stroke-width="4" stroke-dasharray="11 ${CELL - 11}"/>`;
const ground = () => paper(ROWS, "#c9d9ff", [[1, 0], [0, 12], [5, 13], [8, 1], [12, 13], [18, 0], [14, 0], [17, 13], [22, 1], [28, 0], [24, 13], [27, 12], [34, 5]]);

function island({ id, name, handle, hue, live }, i, { art, fonts, scenes }) {
  const { head, mono } = fonts, x = i * WIDE, sprite = art[`link-${id}`], left = x + (WIDE - sprite.w * K) / 2, scene = scenes[`link-${id}`], wide = 222, sx = x + (WIDE - wide) / 2, y = H - 65, from = sx + 54, room = wide - 88;
  if (textWidth(mono, handle, 11.4) > room + 14) throw new Error(`${handle} doesn't fit its sign`);
  const face = `<path d="${chamfer(sx + 13, y + 12, 32, 32, 6)}" fill="${hue}" stroke="#fff" stroke-width="1.6"/>${glyph(id, sx + 29, y + 28, 22, "#fff")}${text(head, name, from, y + 27, fit(head, name, room, 21), { fill: "#fff" })}${text(mono, handle, from, y + 43, 11.4, { fill: "#9fe0ff" })}<path class="nudge" d="M${sx + wide - 29} ${y + 23}l9 -9M${sx + wide - 28} ${y + 13}h8v8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`;
  return svg({
    x, w: WIDE, h: H, title: `${name[0]}${name.slice(1).toLowerCase()}: ${handle}`,
    css: `${SCREEN_CSS}${HIDDEN}.post{opacity:0}`,
    motion: `${pick(MOTION + SCREEN_MOTION, "cell hang twinkle bubble snap chase lit")}
@keyframes shine{0%,50%{transform:none}80%,100%{transform:translateX(420px)}}.shine{animation:shine 5s linear infinite}
@keyframes nudge{0%,100%{transform:none}50%{transform:translate(2.5px,-2.5px)}}.nudge{animation:nudge .9s ease-in-out infinite}
@keyframes post{0%{opacity:0;transform:translate(420px,-6px) scale(1)}12%{opacity:1;transform:translate(384px,16px) scale(1)}45%{opacity:1;transform:translate(262px,84px) scale(.95)}70%{opacity:1;transform:translate(192px,146px) scale(.7)}78%,100%{opacity:0;transform:translate(180px,158px) scale(.6)}}.post{animation:post 3.3s linear infinite}`,
    defs: image(`link-${id}`, sprite),
    body: `${ground()}${street}${hanging({ x: sx, y, wide, high: 56, top: underside(scene, K, left, TOP), frame: "#fff", panel: "#0b1430", turn: i * 1.3 }, face)}<g transform="translate(${n(left)} ${TOP}) scale(${K})"><use href="#link-${id}"/>${live()}</g>`,
  });
}

export function renderLinks(arrive, kit) {
  const down = walkTime(DOWN, STEP, SIZE);
  const path = svg({
    x: EDGE, w: REST, h: H, title: "The path goes on",
    css: PATH_CSS, motion: `${PATH_MOTION}${pick(MOTION, "cell")}${journey("down", DOWN, ROUND, down / ROUND)}`,
    defs: walkerSprites(CROWD.map(([, seen]) => [seen])).map((id) => image(id, kit.art[id])).join(""),
    body: `${ground()}${street}${dashes([[[JOINS.right, -CELL], [JOINS.right, H + CELL]]])}${march("down", DOWN, { arrive, every: ROUND, size: SIZE, step: STEP })}`,
  });
  return { pictures: [...LINKS.map((link, i) => [`link-${link.id}`, island(link, i, kit)]), ["link-path", path]], leaves: arrive + walkTime(DOWN.slice(0, 2), STEP, SIZE) };
}
