// Puts every movement in a picture on one shared clock.
//
// A browser redraws the whole picture whenever anything in it changes. If fifty
// things move smoothly, that is sixty times a second. Here they all change on
// the same ticks, so the frames in between cost nothing. Weak devices need that.

const TICKS = 20;
/** Ticks fall between two screen refreshes, never on one, or rounding would spread them over two frames. */
const SHIFT = 0.008;

const time = (s) => (s.endsWith("ms") ? parseFloat(s) / 1000 : parseFloat(s));
const trim = (v) => String(Math.round(v * 1e4) / 1e4).replace(/^(-?)0\./, "$1.");
const onTick = (seconds) => trim(Math.round(seconds * TICKS) / TICKS - SHIFT);
const ticksIn = (seconds) => Math.max(2, Math.round(seconds * TICKS));

/** Where a movement starts when its keyframes only say where it ends. */
const START = { "stroke-dashoffset": "0", opacity: "1" };

/** The browser's own easing curves, worked out at a point between 0 and 1. */
const CURVES = { ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1] };
function eased([x1, y1, x2, y2], x) {
  const at = (a, b, t) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3;
  let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (at(x1, x2, mid) < x) lo = mid; else hi = mid; } return at(y1, y2, lo);
}

/** An easing that holds still between ticks. */
function stairs(easing, count) {
  if (easing === "step-end" || count <= 1) return "step-end";
  const coarse = Number(easing.match(/^steps\((\d+)\)$/)?.[1]);
  if (coarse && coarse < count) return `linear(${Array.from({ length: coarse }, (_, i) => `${trim(i / coarse)} ${trim((Math.round((i * count) / coarse) / count) * 100)}% ${trim((Math.round(((i + 1) * count) / coarse) / count) * 100)}%`).join(",")})`;
  if (!CURVES[easing]) return `steps(${count})`;
  return `linear(${Array.from({ length: count }, (_, i) => `${trim(eased(CURVES[easing], i / count))} ${trim((i / count) * 100)}% ${trim(((i + 1) / count) * 100)}%`).join(",")})`;
}

/** Rewrites the motion CSS, and the timings written on the elements themselves. */
export function steady(motion, body) {
  const frames = new Map(), made = new Map(), uses = new Map();
  let css = motion.replace(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g, (_, name, inner) => {
    const stops = []; for (const [, at, look] of inner.matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const p of at.split(",")) stops.push([p.trim() === "from" ? 0 : p.trim() === "to" ? 100 : parseFloat(p), look.trim().replace(/;$/, "")]);
    // A property that skips a step runs at its own pace, off the shared clock.
    const what = (look) => look.split(";").map((rule) => rule.split(":")[0].trim()).sort().join(); if (new Set(stops.map(([, look]) => what(look))).size > 1) throw new Error(`@keyframes ${name}: every step needs the same properties`);
    frames.set(name, stops.sort((a, b) => a[0] - b[0])); return "";
  });

  const make = (name, seconds, easing) => {
    const total = ticksIn(seconds), id = `${name}_${total}${easing === "linear" ? "" : easing.replace(/[^a-z\d]/g, "").slice(0, 8)}`;
    if (made.has(id) || !frames.has(name)) return frames.has(name) ? id : name;
    const stops = frames.get(name).map(([p, look]) => [Math.round((p / 100) * total), look]);
    // Without a written start, the browser works the value out again on every frame.
    if (stops[0][0] > 0) stops.unshift([0, stops[0][1].split(";").map((rule) => { const what = rule.split(":")[0]; return `${what}:${START[what] ?? "none"}`; }).join(";")]); if (stops.at(-1)[0] < total) stops.push([total, ""]);
    made.set(id, stops.map(([t, look], i) => {
      const next = stops[i + 1], sudden = next && next[0] === t, hold = next && next[1] === look;
      const pace = next && !sudden ? `animation-timing-function:${hold ? "step-end" : stairs(easing, next[0] - t)}` : "";
      return `${trim((t / total) * 100 - (sudden && t > 0 ? 0.01 : 0))}%{${[look, pace].filter(Boolean).join(";")}}`;
    }).join("")); return id;
  };

  css = css.replace(/([^{}]*)\{([^{}]*)\}/g, (all, selector, rules) => all.replace(/animation:([^;}]+)/, (_, list) => {
    const parts = list.trim().split(/\s+(?![^(]*\))/), times = parts.filter((p) => /^-?[\d.]+m?s$/.test(p)), easing = parts.find((p) => CURVES[p] || /^(linear|step)/.test(p)) ?? "ease", rest = parts.slice(1).filter((p) => !times.includes(p) && p !== easing);
    const seconds = ticksIn(time(times[0])) / TICKS, id = make(parts[0], time(times[0]), easing), late = ` ${onTick(times[1] ? time(times[1]) : 0)}s`;
    const only = selector.trim().match(/^\.([\w-]+)$/)?.[1]; if (only) uses.set(only, { name: parts[0], easing });
    return `animation:${id} ${trim(seconds)}s${late} ${rest.join(" ")}`.trimEnd();
  }));

  const steadyBody = body.replace(/class="([^"]*)" style="([^"]*animation-(?:duration|delay)[^"]*)"/g, (_, classes, style) => {
    style = style.replace(/animation-delay:(-?[\d.]+)s/g, (_, s) => `animation-delay:${onTick(s)}s`);
    style = style.replace(/animation-duration:([\d.]+)s/g, (_, s) => { const use = classes.split(" ").map((c) => uses.get(c)).find(Boolean); return use ? `animation-name:${make(use.name, Number(s), use.easing)};animation-duration:${trim(ticksIn(Number(s)) / TICKS)}s` : `animation-duration:${s}s`; });
    return `class="${classes}" style="${style}"`;
  });
  return { motion: `${[...made].map(([id, stops]) => `@keyframes ${id}{${stops}}`).join("")}${css.replace(/\s*\n\s*/g, "")}`, body: steadyBody };
}
