// The commit graph on a giant handheld. Every tower is one real day of commits,
// in 3D. The snake finds a way through all of them, eats each one, and the
// towers grow back behind it. The direction pad and the score follow the snake.

import { readFileSync } from "node:fs";
import { ROUND } from "../game/scene.mjs";
import { HIDDEN, MOTION, bulbs, fit, glow, hanging, late, leds, pick, ping, plate, underside } from "./effects.mjs";
import { BAND_MOTION, band } from "./ground.mjs";
import { root } from "./kit.mjs";
import { C, CELL, FLIP_CSS, FLIP_MOTION, W, chamfer, image, n, poses, svg, text, textWidth } from "./lib.mjs";
import { CROWD, JOINS, PATH_CSS, PATH_MOTION, journey, march, road, walkTime, walkerSprites } from "./path.mjs";
import { SCREEN_CSS, SCREEN_MOTION } from "./screens.mjs";

const STATS = JSON.parse(readFileSync(`${root}src/stats.json`, "utf8"));
const ROWS = 26, H = ROWS * CELL, NAVY = "#0a1660", STEP = 0.72, SIZE = 0.4, TICK = 0.05;
/** The console is drawn at twice the size it is shown. */
const K = 0.5, LEFT = 5, TOP = 60, at = (x, y) => [LEFT + x * K, TOP + y * K];
const DOWN = [[JOINS.right, 0], [JOINS.right, H], [JOINS.right, H + 42]];

// ---- The field on the screen, in perspective. u runs from left to right and v from the back to the front, both 0 to 1.
const WEEKS = 12, LANES = 8, BACK = 740, FRONT = 921, SKY = 213, DEEP = 273;
/** How big things are at a depth, next to the front edge. */
const near = (v) => 1 / ((1 - v) / BACK + v / FRONT) / FRONT;
const floor = (u, v) => { const wide = near(v) * FRONT; return [732 + (u - 0.5) * wide, SKY + ((wide - BACK) / (FRONT - BACK)) * DEEP]; };
/** Twelve weeks and a spare lane on the right, seven days and a lane in front. The snake turns around in the lanes. */
const DU = 0.95 / (WEEKS + 1), DV = 0.95 / LANES, col = (c) => 0.025 + (c + 0.5) * DU, row = (r) => 0.02 + (r + 0.5) * DV;

/** Days as cells, with Sunday at the back, like on GitHub. The last column is the current week. */
function field() {
  const DAY = 864e5, today = Date.parse(STATS.updated), start = today - new Date(today).getUTCDay() * DAY - (WEEKS - 1) * 7 * DAY;
  const cells = Object.entries(STATS.days).map(([date, count]) => ({ i: Math.round((Date.parse(date) - start) / DAY), count })).filter(({ i }) => i >= 0).map(({ i, count }) => ({ c: Math.floor(i / 7), r: i % 7, count }));
  const months = Array.from({ length: WEEKS }, (_, c) => new Date(start + (c * 7 + 6) * DAY)).map((d, c) => [c, d.getUTCDate() <= 7 || !c ? d.toLocaleString("en", { month: "short", timeZone: "UTC" }).toUpperCase() : ""]).filter(([, name]) => name);
  return { cells, months };
}

/** The snake's round: up one week, down the next, and home along the front lane. */
function trail(cells) {
  const weeks = [...new Set(cells.map(({ c }) => c))].sort((a, b) => a - b), first = weeks[0] ?? WEEKS, free = first >= 3 ? [Math.round(first * 0.2), Math.round(first * 0.65)] : [];
  const sweeps = [...free, ...weeks], days = (c) => { const r = cells.filter((q) => q.c === c).map((q) => q.r); return r.length ? [Math.min(...r), Math.max(...r)] : [1, 5]; };
  const stops = [[sweeps[0], 7]]; let r = 7, up = true;
  sweeps.forEach((c, i) => {
    const next = sweeps[i + 1], end = up ? Math.min(r, days(c)[0], next === undefined ? 7 : days(next)[0]) : next === undefined ? 7 : Math.max(r, days(c)[1], days(next)[1]);
    stops.push([c, end]); if (next !== undefined) stops.push([next, end]); else if (up) stops.push([WEEKS, end], [WEEKS, 7]);
    r = end; up = !up;
  });
  stops.push([sweeps[0], 7]);
  // Cell by cell, with the time it takes: `PACE` is how far it gets in one tick.
  const PACE = 0.0145, path = [{ c: stops[0][0], r: 7, t: 0 }];
  for (const [c, to] of stops.slice(1)) for (let last = path.at(-1); last.c !== c || last.r !== to; last = path.at(-1)) { const dc = Math.sign(c - last.c), dr = Math.sign(to - last.r); path.push({ c: last.c + dc, r: last.r + dr, t: last.t + (dc ? DU : DV * 0.522) / PACE }); }
  return path.map((p) => ({ ...p, t: Math.round(p.t) }));
}

const HUES = [["#6a96ff", "#2f5fe0", "#2148b8"], ["#86c6ff", "#3f8cf5", "#2b6bd0"], ["#b4ecff", "#57bdf7", "#3a96d6"], ["#f4feff", "#9fe9ff", "#69c5ec"]];
/** One day: a tower of cubes, taller and lighter the more commits it had. */
function tower({ c, r, count }, most) {
  const share = Math.sqrt(count / most), z = 13 + 118 * share, [top, face, side] = HUES[Math.min(3, Math.floor(share * 4))], u = col(c), v = row(r), a = DU * 0.4, b = DV * 0.38;
  const p = (du, dv, up) => { const [x, y] = floor(u + du, v + dv); return [x, y - up * near(v + dv)]; }, shape = (...q) => `M${q.map((s) => s.map(n).join(" ")).join("L")}Z`, right = u < 0.5 ? 1 : -1;
  const cubes = Math.max(1, Math.round(z / 24)), seams = Array.from({ length: cubes - 1 }, (_, i) => { const h = (z * (i + 1)) / cubes, [x, y] = p(-a, b, h), [x2] = p(a, b, h), [x3, y3] = p(right * a, -b, h), [x4, y4] = p(right * a, b, h); return `M${n(x)} ${n(y)}H${n(x2)}M${n(x4)} ${n(y4)}L${n(x3)} ${n(y3)}`; }).join(""), [lx, ly] = p(-a, b, z), [rx] = p(a, b, z);
  return `<path d="${shape(p(right * a, b, 0), p(right * a, -b, 0), p(right * a, -b, z), p(right * a, b, z))}" fill="${side}"/><path d="${shape(p(-a, b, 0), p(a, b, 0), p(a, b, z), p(-a, b, z))}" fill="${face}"/><path d="${shape(p(-a, b, z), p(a, b, z), p(a, -b, z), p(-a, -b, z))}" fill="${top}"/>${seams ? `<path d="${seams}" stroke="${NAVY}" stroke-opacity=".45" stroke-width="2.4"/>` : ""}<path d="${shape(p(-a, b, 0), p(a, b, 0), p(a, b, z), p(-a, b, z))}${shape(p(right * a, b, 0), p(right * a, -b, 0), p(right * a, -b, z), p(right * a, b, z))}${shape(p(-a, b, z), p(a, b, z), p(a, -b, z), p(-a, -b, z))}" fill="none" stroke="#050d36" stroke-width="2.6" stroke-linejoin="round"/><path d="M${n(lx + 4)} ${n(ly + 3.4)}H${n(rx - 4)}" stroke="#fff" stroke-opacity=".7" stroke-width="2.4"/>`;
}

/** Balls that make up the snake, from the head back. Each follows two ticks behind the one before. */
const BODY = ["head", ...Array.from({ length: 9 }, (_, i) => `snake-ball${(i % 2) + 1}`), "snake-tail"], GAP = 2.5, REST = 0.42;
/** How much of a round a tower stays away after it was eaten. */
const GROWN = 0.36;

export function renderGithub(arrive, { art, fonts, scenes }) {
  const { head, mono } = fonts, { cells, months } = field(), path = trail(cells), LOOP = path.at(-1).t, most = Math.max(1, ...cells.map(({ count }) => count)), pc = (t) => `${n((t / LOOP) * 100 * 1e3) / 1e3}%`, just = (t) => `${n(((t - 0.02) / LOOP) * 100 * 1e3) / 1e3}%`, seconds = n(LOOP * TICK), behind = (t) => `animation-delay:${n((t - LOOP) * TICK)}s`;
  const spot = ({ c, r }) => { const [x, y] = floor(col(c), row(r)); return `transform:translate(${n(x)}px,${n(y)}px) scale(${n(near(row(r)) * 100) / 100})`; };
  const legs = path.slice(1).map((to, i) => { const from = path[i]; return { from, to, way: to.c > from.c ? "right" : to.c < from.c ? "left" : to.r > from.r ? "front" : "back" }; });

  // One set of keyframes per row. A ball is drawn once in every row and shown in the one it is in, so towers in front cover it.
  const rowMotion = Array.from({ length: LANES }, (_, r) => {
    const steps = []; let shown = false, last = spot(path[0]);
    const put = (t, on, where) => { steps.push([t, on, where]); last = where; shown = on; };
    if (path[0].r === r) put(0, true, spot(path[0])); else put(0, false, last);
    for (const { from, to } of legs) {
      const mid = (from.t + to.t) / 2, halfway = { c: (from.c + to.c) / 2, r: (from.r + to.r) / 2 };
      if (from.r === r && to.r === r) put(to.t, true, spot(to));
      else if (from.r === r) { const t = Math.round(mid); put(t, true, spot(halfway)); steps.push([t, false, spot(halfway)]); shown = false; last = spot(halfway); }
      else if (to.r === r) { const t = Math.round(mid); if (!shown) steps.push([t, false, last]); steps.push([t, true, spot(halfway)]); put(to.t, true, spot(to)); }
    }
    if (steps.at(-1)[0] < LOOP) steps.push([LOOP, shown, last]);
    return `@keyframes crawl${r}{${steps.map(([t, on, where], i) => `${steps[i + 1]?.[0] === t ? just(t) : pc(t)}{opacity:${on ? 1 : 0};${where}}`).join("")}}.crawl${r}{animation:crawl${r} ${seconds}s linear infinite}`;
  });
  const gate = (name, spans) => { const stops = [[0, 0]]; for (const [a, b] of spans) { if (stops.at(-1)[0] >= a) stops.pop(); stops.push([a, 1], [b, 0]); } return `@keyframes ${name}{${stops.filter(([t]) => t < LOOP).map(([t, on]) => `${pc(t)}{opacity:${on}}`).join("")}100%{opacity:0}}.${name}{animation:${name} ${seconds}s step-end infinite}`; };
  const spans = (way) => legs.filter((l) => l.way === way).reduce((list, { from, to }) => { if (list.at(-1)?.[1] === from.t) list.at(-1)[1] = to.t; else list.push([from.t, to.t]); return list; }, []);
  const meals = cells.map((cell) => ({ ...cell, t: path.find(({ c, r }) => c === cell.c && r === cell.r).t })).sort((a, b) => a.t - b.t), bites = meals.map(({ t }) => [Math.max(0, t - 6), t + 1]);

  // Where everything rests when nothing may move.
  const pose = (t) => { const leg = legs.find(({ to }) => to.t >= t) ?? legs.at(-1), f = (t - leg.from.t) / Math.max(1, leg.to.t - leg.from.t), p = { c: leg.from.c + (leg.to.c - leg.from.c) * f, r: leg.from.r + (leg.to.r - leg.from.r) * f }; return { ...p, lane: Math.round(p.r), way: leg.way }; };
  const rest = Math.round(LOOP * REST), looks = { right: ["snake-side", "snake-side-bite"], left: ["snake-side", "snake-side-bite"], front: ["snake-front", "snake-front-bite"], back: ["snake-back"] };
  const ball = (id, big) => `<use href="#${id}" transform="translate(${n((-art[id].w * big) / 2)} ${n(-art[id].h * big + 9)}) scale(${big})"/>`;
  const snake = (r) => BODY.map((id, i) => {
    const { lane, way, ...where } = pose(rest - i * GAP), still = `opacity:${lane === r ? 1 : 0};${spot(where)}`, big = i ? (i === BODY.length - 1 ? 0.62 : 0.68) : 0.86;
    const face = i ? ball(id, big) : Object.entries(looks).filter(([w]) => legs.some((l) => l.way === w && (l.from.r === r || l.to.r === r))).map(([w, ids]) => `<g class="${w}" style="opacity:${w === way ? 1 : 0}"><g${w === "left" ? ` transform="scale(-1 1)"` : ""}>${ids[1] ? `<g class="shut">${ball(ids[0], big)}</g><g class="bite">${ball(ids[1], big)}</g>` : ball(ids[0], big)}</g></g>`).join("");
    return `<g class="crawl${r}" style="${still};${behind(i * GAP)}"><ellipse cx="0" cy="5" rx="${i ? 21 : 27}" ry="8" fill="#02071f" fill-opacity=".55"/>${face}</g>`;
  }).reverse().join("");

  const absent = Math.round(LOOP * GROWN), eatMotion = `@keyframes eaten{0%{transform:scale(1,1)}${pc(4)},${pc(absent)}{transform:scale(1.1,0)}${pc(absent + 7)}{transform:scale(1,1.1)}${pc(absent + 10)},100%{transform:scale(1,1)}}.eaten{animation:eaten ${seconds}s linear infinite}
@keyframes crumb{0%{opacity:1;transform:scale(.25)}${pc(9)},100%{opacity:0;transform:scale(1.5)}}.crumb{animation:crumb ${seconds}s linear infinite}
@keyframes gain{0%{opacity:1;transform:translateY(0)}${pc(16)}{opacity:1;transform:translateY(-34px)}${pc(22)},100%{opacity:0;transform:translateY(-40px)}}.gain{animation:gain ${seconds}s linear infinite}`;
  const byRow = Array.from({ length: LANES }, (_, r) => meals.filter((m) => m.r === r).sort((a, b) => Math.abs(col(b.c) - 0.5) - Math.abs(col(a.c) - 0.5)).map((m) => {
    const [x, y] = floor(col(m.c), row(m.r));
    return `<g class="eaten" style="transform-origin:${n(x)}px ${n(y + 6)}px;${behind(Math.max(0, m.t - 5))}">${tower(m, most)}</g><g transform="translate(${n(x)} ${n(y - 16)})"><path class="crumb" style="${behind(Math.max(0, m.t - 4))}" d="M-34 -8h8v8h-8zM-18 -30h7v7h-7zM4 -36h8v8h-8zM22 -22h7v7h-7zM30 0h8v8h-8zM-30 14h6v6h-6zM16 14h6v6h-6z" fill="#d9f7ff"/></g>`;
  }).join("") + snake(r)).join("");
  const gains = meals.map((m) => { const [x, y] = floor(col(m.c), row(m.r)), size = 30; return `<g class="gain" style="${behind(m.t)}">${text(head, `+${m.count}`, x, y - 40, size, { fill: "#fff", anchor: "middle", attrs: `stroke="${NAVY}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"` })}</g>`; }).join("");

  // The score adds up what the snake has eaten in this round.
  const sums = meals.reduce((list, { count }) => [...list, (list.at(-1) ?? 0) + count], []), full = sums.at(-1) ?? 0, digits = String(full).length, DIGIT = 34, digit = (v, k) => Math.floor(v / 10 ** (digits - 1 - k)) % 10;
  const scoreMotion = Array.from({ length: digits }, (_, k) => `@keyframes score${k}{0%{transform:translateY(0px)}${meals.map(({ t }, i) => `${pc(Math.max(1, t))}{transform:translateY(${-digit(sums[i], k) * DIGIT}px)}`).join("")}}.score${k}{animation:score${k} ${seconds}s step-end infinite}`).join("");
  const lcd = (x, body) => `<path d="${chamfer(x, 552, 212, 42, 8)}" fill="#071038" stroke="${NAVY}" stroke-width="5"/><path d="${chamfer(x + 4, 556, 204, 34, 5)}" fill="none" stroke="#2b4db8" stroke-width="2"/>${body}`;
  const label = text(mono, "SCORE", 280, 581.5, 24, { fill: "#8fb4ff" }), wheel = Array.from({ length: 10 }, (_, d) => text(mono, String(d), 0, d * DIGIT, 26, { fill: "#a8ff6a", anchor: "middle" })).join("");
  const score = `${lcd(268, `${label}<clipPath id="lcd"><path d="M360 557H476V589H360Z"/></clipPath><g clip-path="url(#lcd)">${Array.from({ length: digits }, (_, k) => `<g transform="translate(${n(466 - (digits - k) * 17 + 4)} 582)"><g class="score${k}" style="transform:translateY(${-digit(full, k) * DIGIT}px)">${k ? `<use href="#wheel"/>` : `<g id="wheel">${wheel}</g>`}</g></g>`).join("")}</g>`)}${lcd(984, text(mono, `LAST ${WEEKS} WEEKS`, 1090, 581, 23, { fill: "#8fb4ff", anchor: "middle" }))}`;

  const cellShape = (c, r) => { const u = col(c), v = row(r), a = DU * 0.44, b = DV * 0.43; return `M${[floor(u - a, v + b), floor(u + a, v + b), floor(u + a, v - b), floor(u - a, v - b)].map((q) => q.map(n).join(" ")).join("L")}Z`; };
  const tiles = Array.from({ length: WEEKS * 7 }, (_, i) => cellShape(Math.floor(i / 7), i % 7)).join(""), lanes = [...Array.from({ length: LANES }, (_, r) => cellShape(WEEKS, r)), ...Array.from({ length: WEEKS }, (_, c) => cellShape(c, 7))].join("");
  const names = months.filter(([c], i) => (months[i + 1]?.[0] ?? 99) - c > 1).map(([c, name]) => { const [x, y] = floor(col(c), row(7)); return text(mono, name, x - 26, y + 11, 27, { fill: "#4f6fce" }); }).join("");
  const pad = { back: "M189 268L201 291H177Z", front: "M176 383L188 360H164Z", left: "M110 324L137 313V335Z", right: "M257 324L230 313V335Z" };

  // Three signs under the console, and the languages under those.
  const facts = [[String(STATS.commits), "COMMITS"], [String(STATS.repos), STATS.repos === 1 ? "REPO" : "REPOS"], [String(STATS.contributors), "CONTRIBUTORS"]], wide = 232, gap = 12, high = 50, y0 = TOP + 372, x0 = LEFT + 366 - (wide * 3 + gap * 2) / 2, size = Math.min(...facts.map((f) => fit(head, f.join(" "), wide - 40, 27)));
  const signs = facts.map(([value, name], i) => { const x = x0 + i * (wide + gap), all = textWidth(head, `${value} ${name}`, size), from = x + (wide - all) / 2; return hanging({ x, y: y0, wide, high, top: underside(scenes.console, K, LEFT, TOP), frame: "#5dff6e", panel: "#0b1430", turn: i }, `${text(head, value, from, y0 + 35, size, { fill: "#a8ff6a" })}${text(head, name, from + textWidth(head, `${value} `, size), y0 + 35, size, { fill: "#fff" })}`); }).join("");
  const TONES = { TypeScript: ["#3178c6", "#fff"], CSS: ["#7b4fb5", "#fff"], JavaScript: ["#f1e05a", NAVY], HTML: ["#e34c26", "#fff"], Python: ["#3572a5", "#fff"], PLpgSQL: ["#336790", "#fff"] }, barWide = 676, barX = LEFT + 366 - barWide / 2, barY = y0 + high + 15;
  let from = 0; const parts = STATS.languages.reduce((sum, [, share]) => sum + share, 0), bar = STATS.languages.map(([name, share]) => { const w = ((barWide - 12) * share) / parts, x = barX + 6 + from, [fill, ink] = TONES[name] ?? ["#5a6b9c", "#fff"], str = `${name.toUpperCase()} ${share}%`; from += w; return `<path d="M${n(x)} ${barY + 6}h${n(w)}v24h-${n(w)}z" fill="${fill}"/>${textWidth(mono, str, 14) < w - 12 ? text(mono, str, x + w / 2, barY + 23, 14, { fill: ink, anchor: "middle" }) : ""}`; }).join("");
  const languages = hanging({ x: barX, y: barY, wide: barWide, high: 36, top: () => y0 + high - 2, frame: "#fff", panel: "#0b1430", still: true }, bar);

  const crew = [["fan1", 540, 552], ["girl", 470, 556], ["fan2", 922, 552], ["tablet", 1000, 556, true]], people = crew.map(([id, x, y, flip], i) => { const [a, b] = at(x, y); return `<ellipse cx="${n(a)}" cy="${n(b - 1)}" rx="11" ry="2.8" fill="${NAVY}" fill-opacity=".35"/>${poses(id, art, a, b, 42 / art[`${id}-a`].h, { flip: Boolean(flip), every: 1.1 + i * 0.35 })}`; }).join("");
  const sprites = ["console", ...Object.values(looks).flat(), "snake-ball1", "snake-ball2", "snake-tail", ...crew.flatMap(([id]) => [`${id}-a`, `${id}-b`]), ...walkerSprites(CROWD)], dock = TOP + 262, bend = W - 4.5 * CELL;
  const picture = svg({
    w: W, h: H,
    title: `On GitHub: ${facts.map((f) => f.join(" ").toLowerCase()).join(", ")}. ${STATS.languages.map(([name, share]) => `${name} ${share}%`).join(", ")}. A snake eats the commits of the last ${WEEKS} weeks.`,
    css: `${FLIP_CSS}${PATH_CSS}${SCREEN_CSS}${HIDDEN}.bite,.crumb,.gain,.press{opacity:0}`,
    motion: `${FLIP_MOTION}${PATH_MOTION}${BAND_MOTION}${pick(MOTION + SCREEN_MOTION, "hang blink chase ping lit")}
${journey("down", DOWN, ROUND, walkTime(DOWN, STEP, SIZE) / ROUND)}${rowMotion.join("")}${["right", "left", "front", "back"].map((w) => gate(w, spans(w))).join("")}${gate("bite", bites)}${gate("shut", bites).replace(/opacity:(\d)/g, (_, v) => `opacity:${1 - v}`)}${eatMotion}${scoreMotion}
@keyframes sweep{0%{transform:translateY(0)}100%{transform:translateY(300px)}}.sweep{animation:sweep 5s linear infinite}
@keyframes swing{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}.swing{animation:swing 3.4s ease-in-out infinite}`,
    defs: [...new Set(sprites)].map((id) => image(id, art[id])).join(""),
    body: `${band(ROWS, 67, () => JOINS.right)}
${road([{ points: [[LEFT + 690, dock], [bend, dock], [JOINS.right, dock + JOINS.right - bend]], wide: 2 * CELL }, [[JOINS.right, -CELL], [JOINS.right, H + CELL]]])}
${languages}${signs}<g transform="translate(${LEFT} ${TOP}) scale(${K})"><use href="#console"/>
<clipPath id="field"><path d="M362 213H1102L1192 486H271Z"/></clipPath><g clip-path="url(#field)"><path d="M255 200H1210V500H255Z" fill="#050b2e"/><path d="${lanes}" fill="#0a1545" stroke="#152866" stroke-width="2"/><path d="${tiles}" fill="#13235f" stroke="#24398a" stroke-width="2"/>${names}<path class="sweep" d="M255 170H1210V206H255Z" fill="#7fb2ff" fill-opacity=".09"/></g>
${byRow}${gains}${score}
${Object.entries(pad).map(([way, d]) => `<g class="${way}" style="opacity:0"><path d="${d}" fill="#7dfbff" stroke="#7dfbff" stroke-width="7" stroke-linejoin="round"/></g>`).join("")}<g class="bite"><ellipse cx="1336" cy="322" rx="28" ry="21" fill="#fff" fill-opacity=".8"/></g>
${leds([150, 160], [92, 115, 139, 162], 12, 6)}${leds([1294, 1306], [92, 115, 139, 162], 12, 6)}${glow("#fff7c9", [284, 52, 20, 24], [535, 52, 20, 24], [932, 52, 20, 24], [1181, 52, 20, 24])}${glow("#fff", [632, 77, 54, 7], [732, 77, 84, 7], [830, 77, 54, 7])}${ping("#4d86ff", [997, 66, 20])}${glow("#c9fbff", [508, 649, 20, 14], [732, 666, 48, 20], [957, 649, 20, 14])}${bulbs("#fff", 6, [150, 645], [243, 645], [340, 648], [637, 661], [826, 661], [1125, 648], [1221, 645], [1312, 645])}</g>
${people}${plate(head, "ON GITHUB", LEFT + 366, TOP + 6, 216, 31)}
${march("down", DOWN, { arrive, every: ROUND, size: SIZE, step: STEP })}`,
  });
  return { picture, leaves: arrive + walkTime(DOWN.slice(0, 2), STEP, SIZE), loop: LOOP * TICK };
}
