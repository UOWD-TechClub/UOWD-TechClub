// Small movements the scenes share, and the plates and signs they are named with.

import { C, chamfer, logo, n, text, textWidth } from "./lib.mjs";

const NAVY = "#0a1660";
export const late = (s) => `style="animation-delay:-${n(s)}s"`;
/** A four-pointed star. */
export const star = (x, y, r) => `M${n(x)} ${n(y - r)}L${n(x + r * 0.25)} ${n(y - r * 0.25)}L${n(x + r)} ${n(y)}L${n(x + r * 0.25)} ${n(y + r * 0.25)}L${n(x)} ${n(y + r)}L${n(x - r * 0.25)} ${n(y + r * 0.25)}L${n(x - r)} ${n(y)}L${n(x - r * 0.25)} ${n(y - r * 0.25)}Z`;

/** Stars that come and go. Each spot is [x, y, size]. */
export const twinkle = (...at) => at.map(([x, y, r = 15], i) => `<path class="twinkle" ${late(i * 0.7)} d="${star(x, y, r)}" fill="#fff" stroke="${NAVY}" stroke-width="1.6"/>`).join("");
/** Lights that pulse. Each spot is [x, y, width, height], from its centre. */
export const glow = (colour, ...at) => at.map(([x, y, w, h = w], i) => `<rect class="lit" ${late(i * 0.31)} x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${w}" height="${h}" fill="${colour}"/>`).join("");
/** Bulbs that run around in threes. */
export const bulbs = (colour, r, ...at) => [0, 1, 2].map((k) => `<path class="chase" ${late(k * 0.3)} d="${at.filter((_, i) => i % 3 === k).map(([x, y]) => `M${x} ${y}h.01`).join("")}" stroke="${colour}" stroke-width="${r * 2}" stroke-linecap="round"/>`).join("");
/** Dark covers that make status lights blink. */
export const leds = (xs, ys, w = 12, h = 10) => ys.flatMap((y, j) => xs.map((x, i) => (((i * 5 + j * 3) % 4) ? `<rect class="blink" ${late(((i * 7 + j * 11) % 13) * 0.2)} x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="#0b1b3d"/>` : ""))).join("");
/** A pulse that travels along a line. */
export const signal = (colour, width, seconds, ...paths) => paths.map((d, i) => `<path class="run" style="animation-duration:${seconds}s;animation-delay:-${n(i * 0.6)}s" d="${d}" pathLength="100" stroke-dasharray="7 93" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
/** Rings that spread. `flat` presses them onto the floor. */
export const ping = (colour, ...at) => at.map(([x, y, r = 16, flat = 1], i) => `<g transform="translate(${x} ${y}) scale(1 ${flat})"><circle class="ping" ${late(i * 0.45)} r="${r}" fill="none" stroke="${colour}" stroke-width="4"/></g>`).join("");
export const steam = (x, y) => [-9, 0, 9].map((dx, i) => `<path class="steam" ${late(i * 0.7)} d="M${x + dx} ${y}c-7 -8 7 -13 0 -21s7 -13 0 -21" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`).join("");
export const flames = (...at) => at.map(([x, y, s = 1], i) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="flame" ${late(i * 0.17)} d="M-15 0Q-18 -16 -7 -26Q-4 -18 0 -36Q5 -20 9 -26Q19 -14 15 0Z" fill="#ff5a1f"/><path class="flame" ${late(i * 0.17 + 0.2)} d="M-8 0Q-9 -11 0 -21Q9 -11 8 0Z" fill="#ffd34d"/></g>`).join("");
export const bubbles = (...at) => at.flatMap(([x, y], i) => [0, 1].map((j) => `<circle class="bubble" ${late(i * 0.4 + j * 0.8)} cx="${x + j * 11 - 5}" cy="${y}" r="${5 - j * 1.6}" fill="#fff" fill-opacity=".85"/>`)).join("");
export const drops = (...at) => at.map(([x, y], i) => `<circle class="drop" ${late(i * 0.27)} cx="${x}" cy="${y}" r="5" fill="#d8f6ff"/>`).join("");
export const spin = (x, y, body) => `<g transform="translate(${x} ${y})"><g class="turn">${body}</g></g>`;

/**
 * The club's flag, flying from a pole at (x, y). It is cut into strips that rise
 * and fall one after another. Needs the `wave` movement.
 */
export function flag(x, y, w, h, { id, left = false }) {
  const strips = 9, wide = w / strips, from = left ? -w : -1, cloth = `<g id="${id}"><rect x="${from}" y="0" width="${w + 1}" height="${h}" fill="${C.cobalt}" stroke="${NAVY}" stroke-width="5"/><path d="M${from} ${n(h * 0.74)}h${w + 1}V${h}H${from}Z" fill="${NAVY}" fill-opacity=".3"/>${logo(from + w * 0.14, h * 0.26, w * 0.72, "#fff")}</g>`;
  return `<g transform="translate(${x} ${y})">${Array.from({ length: strips }, (_, i) => { const last = i === strips - 1, a = left ? -(i + 1) * wide - (last ? 5 : 0.4) : i * wide - (i ? 0.4 : 4); return `<clipPath id="${id}${i}"><rect x="${n(a)}" y="-30" width="${n(wide + (last || (!left && !i) ? 5 : 0.8))}" height="${h + 60}"/></clipPath><g clip-path="url(#${id}${i})"><g class="wave" style="--a:${n(1 + (i / strips) * h * 0.107)}px;animation-delay:${n(i * 0.12 - 3)}s">${i ? `<use href="#${id}"/>` : cloth}</g></g>`; }).join("")}</g>`;
}

/** The largest size, up to `most`, at which a text fits its room. */
export const fit = (font, str, room, most) => Math.min(most, (room / textWidth(font, str, 100)) * 100);

/** A name plate with a white rim. (x, y) is its centre. */
export const plate = (font, title, x, y, wide, size, { high = 46, fill = "#1042d6", ink = "#fff" } = {}) => `<path d="${chamfer(x - wide / 2, y - high / 2, wide, high, 10)}" fill="#fff" stroke="${NAVY}" stroke-width="3.4"/><path d="${chamfer(x - wide / 2 + 5, y - high / 2 + 5, wide - 10, high - 10, 7)}" fill="${fill}" stroke="${NAVY}" stroke-width="1.6"/>${text(font, title, x, y + size * 0.36, size, { fill: ink, anchor: "middle" })}`;

/** How low a floating scene reaches at a page x, so chains can start there. */
export const underside = ({ w, under }, scale, left, top) => (x) => { const at = Math.max(0, Math.min(47.999, ((x - left) / (w * scale)) * 48)), i = Math.floor(at); return top + scale * (under[i] + (under[i + 1] - under[i]) * (at - i)) - 5; };

/**
 * A sign on two chains that sways a little, unless it is `still`. `top` says how
 * high the chains reach at a given x, and `face` draws what is on the sign.
 */
export function hanging({ x, y, wide, high, top, frame, panel, turn = 0, still = false }, face) {
  const chains = [x + 20, x + wide - 20].map((a) => `M${n(a)} ${n(Math.min(top(a), y - 9))}V${n(y + 1)}`).join("");
  return `<g${still ? "" : ` class="hang" style="transform-origin:${n(x + wide / 2)}px ${n(y - 14)}px;animation-delay:-${n(turn * 0.8)}s"`}><path d="${chains}" stroke="${NAVY}" stroke-width="6.5"/><path d="${chains}" stroke="${frame}" stroke-width="3" stroke-dasharray="4 2.6"/><path d="${chamfer(x, y, wide, high, 11)}" fill="${frame}" stroke="${NAVY}" stroke-width="3.2"/><path d="${chamfer(x + 6, y + 6, wide - 12, high - 12, 7)}" fill="${panel}" stroke="${NAVY}" stroke-width="2"/>${[x + 20, x + wide - 20].map((a) => `<circle cx="${n(a)}" cy="${n(y + 3)}" r="3.4" fill="#fff" stroke="${NAVY}" stroke-width="1.8"/>`).join("")}${face}</g>`;
}

/** Things that are only there while they move. */
export const HIDDEN = ".snap,.ping,.puff,.steam,.drop,.bubble,.toss,.twinkle,.blink,.chase,.zap{opacity:0}.beam{opacity:.25}";

/** Takes single movements out of a longer list, by name. */
export const pick = (css, names) => names.split(" ").map((name) => css.match(new RegExp(`@keyframes ${name}\\{(?:[^{}]*\\{[^{}]*\\})+\\s*\\}\\.${name}\\{[^}]*\\}`))?.[0] ?? (() => { throw new Error(`No movement called ${name}`); })()).join("\n");

export const MOTION = `
@keyframes cell{0%,100%{opacity:.2}50%{opacity:1}}.cell{animation:cell 5s ease-in-out infinite}
@keyframes hang{0%,100%{transform:rotate(-.7deg)}50%{transform:rotate(.7deg)}}.hang{animation:hang 4s ease-in-out infinite}
@keyframes cloth{0%,100%{transform:skewY(-4deg)}50%{transform:skewY(5deg)}}.cloth{animation:cloth 1.1s ease-in-out infinite}
@keyframes hover{0%,100%{transform:none}50%{transform:translateY(-11px)}}.hover{animation:hover 2.6s ease-in-out infinite}
@keyframes sail{0%,100%{transform:translate(-26px,4px)}50%{transform:translate(20px,-9px)}}.sail{animation:sail 9s ease-in-out infinite}
@keyframes twinkle{0%,100%{opacity:0}50%{opacity:1}}.twinkle{animation:twinkle 1.9s ease-in-out infinite}
@keyframes blink{0%,54%{opacity:0}55%,100%{opacity:1}}.blink{animation:blink 1.6s step-end infinite}
@keyframes chase{0%,32%{opacity:1}33%,100%{opacity:0}}.chase{animation:chase .9s step-end infinite}
@keyframes run{0%{stroke-dashoffset:107}100%{stroke-dashoffset:0}}.run{animation:run 3s linear infinite}
@keyframes ping{0%{opacity:.95;transform:scale(.35)}100%{opacity:0;transform:scale(1.5)}}.ping{animation:ping 1.8s ease-out infinite}
@keyframes steam{0%{opacity:0;transform:translateY(8px)}40%{opacity:.9;transform:translateY(-5px)}100%{opacity:0;transform:translateY(-24px)}}.steam{animation:steam 2.1s linear infinite}
@keyframes flame{0%,100%{transform:scaleY(.82)}35%{transform:scaleY(1.16)}70%{transform:scaleY(.95)}}.flame{animation:flame .5s ease-in-out infinite}
@keyframes bubble{0%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-40px)}}.bubble{animation:bubble 1.7s linear infinite}
@keyframes drop{0%{opacity:1;transform:none}100%{opacity:0;transform:translateY(38px)}}.drop{animation:drop 1s ease-in infinite}
@keyframes tick{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}.tick{animation:tick 12s steps(12) infinite}
@keyframes count{0%{stroke-dashoffset:0}100%{stroke-dashoffset:-100}}.count{animation:count 12s steps(12) infinite}
@keyframes beam{0%,100%{opacity:.12}50%{opacity:.5}}.beam{animation:beam 1.8s ease-in-out infinite}
@keyframes snap{0%,88%{opacity:0}89%{opacity:.95}100%{opacity:0}}.snap{animation:snap 4s linear infinite}
@keyframes puff{0%{opacity:.9;transform:none}100%{opacity:0;transform:translateY(16px)}}.puff{animation:puff 1.5s ease-out infinite}
@keyframes zap{0%,100%{opacity:0}50%{opacity:.9}}.zap{animation:zap .8s ease-in-out infinite}
@keyframes read{0%,100%{transform:none}50%{transform:translateY(34px)}}.read{animation:read 1.6s ease-in-out infinite}
@keyframes toss{0%{opacity:1;transform:none}70%{opacity:1;transform:translate(var(--x),var(--y))}100%{opacity:0;transform:translate(var(--x),calc(var(--y) + 40px))}}.toss{animation:toss 1.8s ease-out infinite}
@keyframes wavy{0%{transform:none}100%{transform:translateX(40px)}}.wavy{animation:wavy .9s linear infinite}`;
