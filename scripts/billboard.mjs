// The LED billboard: bulbs that run around the frame, and a screen that changes.

import { C, chamfer, logo, n, sprite, text } from "./lib.mjs";

const NAVY = "#0a1660", SCREEN = "#070d2b";
export const BILLBOARD_ART = ["spot", "leg-truss", "speaker"];

/** (x, y) is the frame's top left corner. The legs reach down to `floor`. `second` takes turns with the title. */
export function billboard({ art, fonts, x, y, w, h, floor, title, second }) {
  const mid = x + w / 2, rim = 9, sx = x + rim, sy = y + rim, sw = w - rim * 2, sh = h - rim * 2;
  const leg = (floor - y - h + 6) / art["leg-truss"].h, box = 27 / art.speaker.h, lamp = 0.4;
  // Bulbs sit evenly along the frame. Every third one is lit, and the lit ones move on.
  const across = Math.round((w - 26) / 12), down = Math.round((h - 26) / 12), spots = [];
  for (let i = 0; i <= across; i++) spots.push([x + 13 + ((w - 26) * i) / across, y + 4.6]);
  for (let i = 0; i <= down; i++) spots.push([x + w - 4.6, y + 13 + ((h - 26) * i) / down]);
  for (let i = across; i >= 0; i--) spots.push([x + 13 + ((w - 26) * i) / across, y + h - 4.6]);
  for (let i = down; i >= 0; i--) spots.push([x + 4.6, y + 13 + ((h - 26) * i) / down]);
  const bulbs = [0, 1, 2].map((k) => `<path class="bulb" style="animation-delay:${n(k * 0.3 - 0.9)}s" d="${spots.filter((_, i) => i % 3 === k).map(([a, b]) => `M${n(a)} ${n(b)}h.01`).join("")}" stroke="#ffe66b" stroke-width="4.6" stroke-linecap="round"/>`).join("");
  const dark = `<path d="${spots.map(([a, b]) => `M${n(a)} ${n(b)}h.01`).join("")}" stroke="#c98d1c" stroke-width="5.2" stroke-linecap="round"/>`;
  // Sound bars along the bottom of the screen, in whole screen pixels.
  const count = Math.floor(sw / 7), bars = Array.from({ length: count }, (_, i) => `<rect class="bar" style="animation-delay:-${n(((i * 37) % 23) * 0.11)}s;animation-duration:${n(0.7 + ((i * 13) % 7) * 0.09)}s" x="${n(sx + 3 + i * 7)}" y="${n(sy + sh - 15)}" width="5" height="15" fill="${i % 2 ? C.cobalt : C.bright}"/>`).join("");
  const arrows = (at, dir) => [0, 1].map((i) => `<path class="go" style="animation-delay:${n(i * 0.22 - 1)}s" d="M${n(at + dir * i * 8)} ${n(sy + sh / 2 - 9)}l${5 * dir} 6l${-5 * dir} 6" fill="none" stroke="${C.sky}" stroke-width="2.6"/>`).join("");
  const truss = Array.from({ length: Math.round((w - 60) / 10) }, (_, i) => `L${n(x + 35 + i * 10)} ${n(i % 2 ? y - 9 : y - 1)}`).join("");
  return `${[mid - w * 0.3, mid + w * 0.3].map((a) => sprite("leg-truss", art["leg-truss"], a, floor, leg)).join("")}<g class="thump">${sprite("speaker", art.speaker, x + 11, floor, box)}${sprite("speaker", art.speaker, x + w - 11, floor, box)}</g>
<path d="M${n(x + 25)} ${n(y - 1)}${truss}" fill="none" stroke="${NAVY}" stroke-width="3.6"/><path d="M${n(x + 25)} ${n(y - 1)}${truss}" fill="none" stroke="#dfe7ff" stroke-width="1.6"/><path d="M${n(x + 22)} ${n(y - 10)}H${n(x + w - 22)}" stroke="${NAVY}" stroke-width="4"/><path d="M${n(x + 23)} ${n(y - 10)}H${n(x + w - 23)}" stroke="#fff" stroke-width="1.8"/>
<path d="${chamfer(x, y, w, h, 12)}" fill="#fff" stroke="${NAVY}" stroke-width="3.4"/><path d="${chamfer(sx, sy, sw, sh, 8)}" fill="${SCREEN}" stroke="${NAVY}" stroke-width="2.4"/><clipPath id="led"><path d="${chamfer(sx + 1, sy + 1, sw - 2, sh - 2, 7)}"/></clipPath>
<g clip-path="url(#led)">${bars}<g${second ? ` class="one"` : ""}>${arrows(sx + 7, 1)}${arrows(sx + sw - 7, -1)}${text(fonts.head, title, mid, sy + sh / 2 + 4, 23, { fill: C.bright, anchor: "middle", attrs: 'transform="translate(1.6 1.6)"' })}${text(fonts.head, title, mid, sy + sh / 2 + 4, 23, { fill: "#fff", anchor: "middle" })}</g>${second ? `<g class="two">${logo(mid - 74, sy + 6, 62, "#fff")}${text(fonts.mono, second, mid + 2, sy + sh / 2 + 1, 15, { fill: C.yellow })}</g>` : ""}
<path d="M${n(sx)} ${n(sy)}${Array.from({ length: Math.floor(sh / 3) }, (_, i) => `M${n(sx)} ${n(sy + i * 3)}h${n(sw)}`).join("")}" stroke="#000" stroke-opacity=".28" stroke-width="1"/><rect class="scan" x="${n(sx - 40)}" y="${n(sy)}" width="26" height="${n(sh)}" fill="#fff" fill-opacity=".14"/></g>
${dark}${bulbs}${[[x + 34, false], [x + w - 34, true]].map(([a, flip]) => `<path class="beam" d="M${n(a + (flip ? -6 : 6))} ${n(y - 13)}L${n(a + (flip ? -46 : 46))} ${n(y + h - 6)}H${n(a + (flip ? -8 : 8))}Z" fill="#fff3a8"/>${sprite("spot", art.spot, a, y - 6, lamp, { flip })}`).join("")}`;
}

export const BILLBOARD_CSS = ".two{opacity:0}.beam{opacity:.16}";
export const BILLBOARD_MOTION = `@keyframes bulb{0%,33%{opacity:1}34%,100%{opacity:.12}}.bulb{animation:bulb .9s step-end infinite}
@keyframes bar{0%,100%{transform:scaleY(.18)}50%{transform:scaleY(1)}}.bar{transform-box:fill-box;transform-origin:50% 100%;animation:bar .8s steps(6) infinite}
@keyframes one{0%{opacity:1}62%{opacity:0}98%{opacity:1}}.one{animation:one 9s step-end infinite}
@keyframes two{0%{opacity:0}62%{opacity:1}98%{opacity:0}}.two{animation:two 9s step-end infinite}
@keyframes go{0%,100%{opacity:.15}40%{opacity:1}}.go{animation:go .9s linear infinite}
@keyframes scan{0%,40%{transform:none}70%,100%{transform:translateX(260px)}}.scan{animation:scan 5s linear infinite}
@keyframes beam{0%,100%{opacity:.1}50%{opacity:.26}}.beam{animation:beam 1.8s ease-in-out infinite}
@keyframes thump{0%,100%{transform:none}30%{transform:translateY(-1.2px)}}.thump{animation:thump .5s ease-in-out infinite}`;
