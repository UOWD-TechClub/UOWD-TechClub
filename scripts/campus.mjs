// The university: the real building, with the path running in at the back and
// out through the front doors, and students all around it.

import { CROSSING, ROUND } from "../game/scene.mjs";
import { OPENINGS, PAINT, PLACES, SIGNS, building } from "./building.mjs";
import { C, CELL, FLIP_CSS, FLIP_MOTION, W, image, n, poses, random, sprite, svg, text } from "./lib.mjs";
import { FOLK, JOINS, PATH_CSS, PATH_MOTION, journey, pace, road, stroll, traveller, walkerSprites } from "./path.mjs";

const H = 26 * CELL, INK = "#10183a", NAVY = "#0a1660", STREET = -1.05;

/** Where the picture is taken from, in the building's metres. The lens is kept level, so walls stay upright. */
export const VIEW = { x: 90, y: -15.5, z: 6.8, yaw: 172.6, f: 700, x0: 390, y0: 404 };
const turn = (VIEW.yaw * Math.PI) / 180, ahead = [Math.cos(turn), Math.sin(turn)];
export function look([x, y, z]) {
  const dx = x - VIEW.x, dy = y - VIEW.y, away = dx * ahead[0] + dy * ahead[1];
  return [VIEW.x0 + (VIEW.f * (dx * ahead[1] - dy * ahead[0])) / away, VIEW.y0 - (VIEW.f * (z - VIEW.z)) / away, away];
}
const r1 = (v) => n(Math.round(v * 10) / 10), dot = (p) => { const [x, y] = look(p); return `${r1(x)} ${r1(y)}`; };
const shape = (pts) => `M${pts.map(dot).join("L")}Z`;
/** How many pixels a metre takes up at a place. */
const metre = (p) => VIEW.f / look(p)[2];

/** Neighbouring surfaces of the same colour share one path. */
function draw(faces) {
  const out = []; let last = null;
  for (const f of faces) {
    const key = `${f.paint}|${f.line ?? "rule"}`, d = f.rules ? f.rules.map(([a, b]) => `M${dot(a)}L${dot(b)}`).join("") : shape(f.pts);
    if (last?.key === key) last.d += d; else out.push((last = { key, d, f }));
  }
  return out.map(({ d, f }) => (f.rules ? `<path d="${d}" fill="none" stroke="${PAINT[f.paint]}" stroke-width=".6"/>` : `<path d="${d}" fill="${PAINT[f.paint]}"${f.line ? ` stroke="${INK}" stroke-width="${n(f.line * 1.25)}"` : ""}/>`)).join("");
}

/** Puts a flat drawing on a wall. The drawing is in metres, with y going down from \`z\`. */
function onWall({ on, u, z, out }, d, x = 0, y = 0, k = 1) {
  const at = (px, py) => dot(on.at(u + x + px * k, z - y - py * k, out));
  let px = 0, py = 0;
  return d.replace(/([MLHVQCZ])([^MLHVQCZ]*)/g, (_, cmd, args) => {
    const v = args.trim() ? args.trim().split(/[\s,]+/).map(Number) : [];
    if (cmd === "Z") return "Z";
    if (cmd === "H") px = v[0]; else if (cmd === "V") py = v[0]; else [px, py] = v.slice(-2);
    if (cmd === "H" || cmd === "V") return `L${at(px, py)}`;
    return cmd + Array.from({ length: v.length / 2 }, (_, i) => at(v[i * 2], v[i * 2 + 1])).join(" ");
  });
}

/** The university's crest and name, as they hang on the building. */
function sign(place, font) {
  const put = (d, fill, x, y, k) => `<path d="${onWall(place, d, x, y, k)}" fill="${fill}"/>`;
  const shield = "M0 0L1 .06L2 0V1.5C2 1.95 1.5 2.25 1 2.5C.5 2.25 0 1.95 0 1.5Z", flower = (x) => `M${x} .22L${x + 0.2} .4L${x + 0.12} .62H${x - 0.12}L${x - 0.2} .4Z`;
  let name = "";
  ["UNIVERSITY", "OF WOLLONGONG", "IN DUBAI"].forEach((line, i) => { let x = 2.35; for (const ch of line) { const [wide, d] = font.glyphs[ch]; if (d) name += onWall(place, d, x, 0.62 + i * 0.72, 0.00079); x += wide * 0.00079; } });
  return `${put(shield, INK, -0.09, -0.09, 1.09)}${put(shield, "#fff")}${put("M.14 .78H1.86V1.46C1.86 1.84 1.42 2.1 1 2.31C.58 2.1 .14 1.84 .14 1.46Z", "#1d2a4d")}${put(flower(0.45) + flower(1) + flower(1.55), "#1d2a4d")}${put("M.42 1.02L.95 1.12V1.72L.42 1.6ZM1.58 1.02L1.05 1.12V1.72L1.58 1.6Z", "#fff")}<path d="${name}" fill="#fff"/>`;
}

/** A flag on a pole, cut into strips that rise and fall one after another. */
function flag(id, [x, y], cloth) {
  const [px, py] = look([x, y, 0]), k = metre([x, y, 0]), top = py - 11.6 * k, w = 1.75 * k, h = 1 * k, strips = 7, wide = w / strips;
  return `<path d="M${r1(px)} ${r1(py)}V${r1(top)}" stroke="${INK}" stroke-width="4.4"/><path d="M${r1(px)} ${r1(py)}V${r1(top)}" stroke="#eef2fb" stroke-width="2.2"/><circle cx="${r1(px)}" cy="${r1(top - 1)}" r="2.6" fill="${C.yellow}" stroke="${INK}"/>
<g transform="translate(${r1(px + 1.6)} ${r1(top + 4)})">${Array.from({ length: strips }, (_, i) => `<clipPath id="${id}${i}"><rect x="${r1(i * wide - (i ? 0 : 2))}" y="-12" width="${r1(wide + (i === strips - 1 ? 2 : i ? 0.5 : 2.5))}" height="${r1(h + 24)}"/></clipPath><g clip-path="url(#${id}${i})"><g class="wave" style="--a:${n(0.3 + i * 0.45)}px;animation-delay:${n(i * 0.13 - 2)}s"><g transform="scale(${n(w / 40)} ${n(h / 20)})"><path d="M-1 -1H41V21H-1Z" fill="${INK}"/>${cloth}</g></g></g>`).join("")}</g>`;
}
const star = (x, y, r) => `M${Array.from({ length: 14 }, (_, i) => { const a = (i * Math.PI) / 7 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return `${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`; }).join("L")}Z`;
const UAE = `<path d="M0 0H40V20H0Z" fill="#fff"/><path d="M0 0H40V6.7H0Z" fill="#00843d"/><path d="M0 13.3H40V20H0Z" fill="#101010"/><path d="M0 0H10.5V20H0Z" fill="#ef2b2d"/>`;
const AUSTRALIA = `<path d="M0 0H40V20H0Z" fill="#012169"/><path d="M0 0L20 10M20 0L0 10" stroke="#fff" stroke-width="2.4"/><path d="M0 0L20 10M20 0L0 10" stroke="#e4002b" stroke-width="1"/><path d="M10 0V10M0 5H20" stroke="#fff" stroke-width="3.6"/><path d="M10 0V10M0 5H20" stroke="#e4002b" stroke-width="2"/><path d="${star(10, 15, 3)}${star(30, 3.6, 1.7)}${star(30, 16.4, 1.7)}${star(25.6, 9, 1.7)}${star(34.6, 8, 1.7)}${star(32, 11.4, 0.9)}" fill="#fff"/>`;

// ---- The ground in front, in metres. The courtyard opens towards the south-east.
const along = [0.857, -0.515], across = [0.515, 0.857], DOOR = [31.6, 0.3], MOUTH = [42.65, -7.2];
const from = ([x, y], a, c, z = 0) => [x + along[0] * a + across[0] * c, y + along[1] * a + across[1] * c, z];
const KERB = 580;

function ground() {
  const rnd = random(5), steps = 7, top = 2.6, deep = 0.42, half = 3.7, out = [];
  // Paving over the whole width, with joints running towards the horizon.
  const joints = Array.from({ length: 41 }, (_, i) => { const x = i * 47 - 517, f = (440 - VIEW.y0) / (KERB - VIEW.y0); return `M${x} ${KERB}L${r1(VIEW.x0 + (x - VIEW.x0) * f)} 440`; }).join("") + [446, 453, 462, 474, 490, 511, 540].map((y) => `M0 ${y}H${W}`).join("");
  out.push(`<path d="M0 440H${W}V${KERB}H0Z" fill="#dfe8fb"/><path d="${joints}" stroke="#c4d3f5" stroke-width="1" fill="none"/>`);
  // Raised lawns either side of the steps.
  const lawn = (pts) => { const low = pts.map(([x, y]) => [x, y, STREET]), high = pts.map(([x, y]) => [x, y, 0]); return `<path d="${shape(low)}" fill="#8ea3c9" stroke="${INK}" stroke-width="1.2"/><path d="${pts.slice(1).map((_, i) => shape([low[i], low[i + 1], high[i + 1], high[i]])).join("")}" fill="#b9c8e6" stroke="${INK}" stroke-width="1"/><path d="${shape(high)}" fill="#58b368" stroke="${INK}" stroke-width="1.2"/>`; };
  out.push(lawn([[20, -62], [36, -56], [50.5, -31], [51.5, -13.6], [46, -10.4], [41.5, -10.2], [26, -36]]));
  out.push(lawn([[53, -5.6], [55, 0.4], [46.5, 11], [18, 38], [-2, 60], [-2, 46], [42, 7.2], [44.6, -2.4]]));
  // Tufts of grass.
  const tufts = Array.from({ length: 34 }, () => { const u = rnd(), v = rnd(); return rnd() < 0.62 ? [30 + u * 20, -52 + u * 28 + v * 13 - 6, 0] : [16 + u * 30, 34 - u * 28 + v * 6, 0]; }).map((p) => { const [x, y] = look(p); return `M${r1(x)} ${r1(y)}l2 -4l2 4`; }).join("");
  out.push(`<path d="${tufts}" fill="none" stroke="#2f8c4a" stroke-width="1.3"/>`);
  // The courtyard floor, then the steps down to the street.
  out.push(`<path d="${shape([from(DOOR, -0.6, -2.6), from(MOUTH, top, -half), from(MOUTH, top, half), from(DOOR, -0.6, 2.6)])}" fill="#f4f7ff" stroke="${NAVY}" stroke-width="2.4"/>`);
  for (let i = 0; i < steps; i++) { const a = top + i * deep, z = (STREET * i) / steps, z2 = (STREET * (i + 1)) / steps; out.push(`<path d="${shape([from(MOUTH, a, -half, z), from(MOUTH, a, half, z), from(MOUTH, a, half, z2), from(MOUTH, a, -half, z2)])}" fill="#a9bbe3" stroke="${NAVY}" stroke-width="1"/><path d="${shape([from(MOUTH, a, -half, z2), from(MOUTH, a, half, z2), from(MOUTH, a + deep, half, z2), from(MOUTH, a + deep, -half, z2)])}" fill="#fff" stroke="${NAVY}" stroke-width="1"/>`); }
  return out.join("");
}

export function renderCampus({ art, fonts }) {
  const at = JOINS.campus, foot = look(from(MOUTH, 5.6, 0, STREET)), door = look([...DOOR, 0]);
  /** Things that stand on the ground, sorted so nearer ones cover the ones behind. */
  const things = [], add = (p, body) => things.push({ away: look(p)[2], body });
  const stand = (id, x, y, z, high, extra = {}) => { const p = [x, y, z], [sx, sy] = look(p), k = (metre(p) * high) / art[id].h; add(p, `<ellipse cx="${r1(sx)}" cy="${r1(sy - 1)}" rx="${r1(art[id].w * k * 0.42)}" ry="${r1(Math.max(2, art[id].w * k * 0.07))}" fill="${NAVY}" fill-opacity=".3"/>${sprite(id, art[id], sx, sy, k, extra)}`); };
  const sway = (id, x, y, z, high, late) => { const [sx, sy] = look([x, y, z]); stand(id, x, y, z, high, { cls: "sway", style: `transform-origin:${r1(sx)}px ${r1(sy)}px;animation-delay:-${late}s` }); };
  const people = (id, x, y, z, high, every, flip = false) => { const p = [x, y, z], [sx, sy] = look(p), k = (metre(p) * high) / art[`${id}-a`].h; add(p, `<ellipse cx="${r1(sx)}" cy="${r1(sy - 1)}" rx="${r1(art[`${id}-a`].w * k * 0.42)}" ry="2.6" fill="${NAVY}" fill-opacity=".3"/>${poses(id, art, sx, sy, k, { every, flip })}`); };

  PLACES.trees.forEach(([x, y], i) => sway("streettree", x, y, 0, 5.2, i * 0.7));
  sway("streettree", 34, -40, 0, 5.2, 1.9); stand("totem", ...PLACES.totem, 0, 4.2);
  for (const [i, [x, y]] of [[22, 36.5], [12.5, 45.5], [2, 56]].entries()) sway("fanpalm", x, y, 0, 9.5, i * 0.9);
  stand("planter", 52.6, 9, STREET, 4); stand("planter", 43.5, 18.4, STREET, 4); stand("flowers", 39, -37.5, 0, 1.5); stand("flowers", 48.4, -14.4, 0, 1.4); stand("flowers", 51, 0.4, 0, 1.4); stand("flowers", 34, 21, 0, 1.6);
  stand("roo1", 46.6, 7.4, 0, 2.7); stand("roo2", 41.6, 13, 0, 2.3);
  people("friends", 49.2, -23.6, 0, 1.55, 2.6); people("reader", 46.4, -30.4, 0, 1.5, 3.4); people("five", 53.6, -24.5, STREET, 1.95, 1.7); people("selfie", 54.6, -3.2, STREET, 1.9, 2.3); people("coffee", 53.4, 4.6, STREET, 1.95, 1.5);
  add([51, -4.4, 0], flag("uae", PLACES.poles[0], UAE)); add([48.4, -0.9, 0], flag("aus", PLACES.poles[1], AUSTRALIA));

  // Two students wander along the front, and one crosses it on a scooter.
  const lane = (x) => [look([x, -40, STREET]), look([x, 14, STREET])], walks = [[56, "walker4", 0.72, -9], [57.4, "walker5", 0.8, -31]].map(([x, id, step, begin]) => { const [a, b] = lane(x), size = (metre([x, -12, STREET]) * 1.85) / 100, s = stroll({ id, step, begin, size, from: [-24, a[1]], to: [W + 24, b[1]] }); add([x, -12, STREET], s.body); return s; });
  const ride = look([58.6, -12, STREET])[1], rideSize = (metre([58.6, -12, STREET]) * 2.05) / art["scooter-a"].h;
  add([58.6, -12, STREET], `<g class="ride"><ellipse cx="0" cy="-1" rx="15" ry="2.6" fill="${NAVY}" fill-opacity=".3"/>${poses("scooter", art, 0, 0, rideSize, { every: 0.9 })}</g>`);

  // The three on the path go in at the back and come out of the front doors.
  const small = (metre([...DOOR, 0]) * 1.8) / 100, mouth = look(from(MOUTH, 2.6, 0)), way = [[JOINS.about, 0, 0.4], [JOINS.about, 190, 0.4], [door[0], door[1], small], [mouth[0], mouth[1], (metre(from(MOUTH, 2.6, 0)) * 1.8) / 100], [foot[0], foot[1], (metre(from(MOUTH, 5.6, 0, STREET)) * 1.8) / 100], [at, KERB, 0.4], [at, H + 42, 0.4]];
  const cost = way.slice(1).map((b, i) => Math.hypot(b[0] - way[i][0], b[1] - way[i][1]) / ((b[2] + way[i][2]) / 2)), whole = cost.reduce((a, b) => a + b, 0), seconds = whole / pace(0.72), out = (cost[0] + cost[1]) / whole;
  const trio = (name) => FOLK.map((who, i) => traveller(name, who, 1, 0.72, n(CROSSING + i * 14 - ROUND))).join("");

  const names = [...new Set([...walkerSprites(FOLK), "walker4", "walker5", ...["friends", "reader", "scooter", "five", "selfie", "coffee"].flatMap((p) => [`${p}-a`, `${p}-b`]), "planter", "fanpalm", "streettree", "flowers", "totem", "roo1", "roo2"])];
  const rnd = random(77), cells = Array.from({ length: 26 }, () => [Math.floor(rnd() * 36), Math.floor(rnd() * 17), rnd()]);
  const cloud = (x, y, k, late, wide) => `<g class="cloud" style="animation-duration:${wide}s;animation-delay:-${late}s"><path transform="translate(${x} ${y}) scale(${k})" d="M0 24H12V12H24V0H60V8H72V16H92V24H104V36H0Z" fill="#e3edff"/></g>`;
  const faces = building(VIEW.z), panes = (...paints) => faces.filter((f) => f.pts && paints.includes(f.paint)).map((f) => shape(f.pts)).join("");
  const lines = `${Array.from({ length: 36 }, (_, i) => `M${n(i * CELL)} 0V${H}`).join("")}${Array.from({ length: 26 }, (_, i) => `M0 ${n(i * CELL)}H${W}`).join("")}`;

  return {
    leaves: CROSSING + seconds * (1 - cost.at(-1) / whole * (42 / (H + 42 - KERB))),
    picture: svg({
      w: W, h: H,
      title: "The University of Wollongong in Dubai: the campus building in Dubai Knowledge Park, with students walking, reading and riding around it.",
      css: `${FLIP_CSS}${PATH_CSS}${walks.map((w) => w.css).join("")}.ride{transform:translate(250px,${r1(ride)}px)}.glow,.bird{opacity:0}`,
      motion: `${FLIP_MOTION}${PATH_MOTION}${walks.map((w) => w.motion).join("")}${journey("goin", way, ROUND, seconds / ROUND, [0, out])}${journey("comeout", way, ROUND, seconds / ROUND, [out, 1])}
@keyframes ride{0%{transform:translate(-60px,${r1(ride)}px)}38%,100%{transform:translate(${W + 60}px,${r1(ride)}px)}}.ride{animation:ride 21s linear -4s infinite}
@keyframes wave{0%,100%{transform:translateY(calc(var(--a)*-1))}50%{transform:translateY(var(--a))}}.wave{animation:wave 1.3s ease-in-out infinite}
@keyframes sway{0%,100%{transform:rotate(-1.3deg)}50%{transform:rotate(1.5deg)}}.sway{animation:sway 3.4s ease-in-out infinite}
@keyframes cloud{0%{transform:translateX(-160px)}100%{transform:translateX(${W + 60}px)}}.cloud{animation:cloud 70s linear infinite}
@keyframes sheen{0%{transform:translateX(-420px)}100%{transform:translateX(${W}px)}}.sheen{animation:sheen 17s linear infinite}
@keyframes glow{0%,30%{opacity:0}34%,78%{opacity:1}82%,100%{opacity:0}}.glow{animation:glow 11s linear infinite}
@keyframes cell{0%,100%{opacity:.25}50%{opacity:1}}.cell{animation:cell 5s ease-in-out infinite}
@keyframes bird{0%{opacity:1;transform:translate(-40px,30px)}60%,100%{opacity:1;transform:translate(${W + 60}px,-20px)}}.bird{animation:bird 24s linear infinite}
@keyframes flap{0%,100%{transform:scaleY(1)}50%{transform:scaleY(-.5)}}.flap{animation:flap .5s ease-in-out infinite}`,
      defs: `${names.map((id) => image(id, art[id])).join("")}<clipPath id="panes"><path d="${panes("sky", "silver", "slate")}"/></clipPath><clipPath id="open"><path d="${OPENINGS.map(shape).join("")}${panes("slate")}"/></clipPath>`,
      body: `<rect width="${W}" height="${H}" fill="#fff"/><path d="${lines}" stroke="${C.line}" stroke-width="1.1"/>${cells.map(([x, y, k]) => `<rect class="cell" style="animation-delay:-${n(k * 5)}s" x="${n(x * CELL)}" y="${n(y * CELL)}" width="${CELL}" height="${CELL}" fill="${k < 0.4 ? "#d9f1fd" : C.pale}"/>`).join("")}
${cloud(0, 46, 1, 8, 74)}${cloud(0, 150, 0.8, 52, 90)}${cloud(0, 250, 0.7, 30, 82)}${road([[JOINS.about, -CELL], [JOINS.about, 230]])}${trio("goin")}
${[0, 1, 2].map((i) => `<g class="bird" style="animation-delay:${n(i * 0.7 - 9)}s"><path class="flap" style="animation-delay:-${i * 0.17}s" d="M0 0L6 4L12 0" transform="translate(${i * -26} ${40 + i * 13})" fill="none" stroke="${NAVY}" stroke-width="2"/></g>`).join("")}
${ground()}<g stroke-linejoin="round">${draw(faces)}</g>
<g clip-path="url(#open)"><g clip-path="url(#panes)"><g class="sheen"><path d="M0 40L150 40L20 520H-130ZM190 40H226L96 520H60Z" fill="#fff" fill-opacity=".16"/></g></g></g>${SIGNS.map((s) => sign(s, fonts.sign)).join("")}
${road([[at, foot[1] + 3], [at, H + CELL]])}<path d="M0 ${KERB}H${n(at - 39)}V${KERB + 17}H0ZM${n(at + 39)} ${KERB}H${W}V${KERB + 17}H${n(at + 39)}Z" fill="${C.cobalt}" stroke="${NAVY}" stroke-width="2.5"/>${text(fonts.mono, "UNIVERSITY OF WOLLONGONG IN DUBAI", 22, KERB + 13, 12.5, { fill: "#fff" })}
${things.sort((a, b) => b.away - a.away).map((t) => t.body).join("\n")}${trio("comeout")}`,
    }),
  };
}
