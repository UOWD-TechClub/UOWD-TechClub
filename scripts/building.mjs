// The university's building in Dubai Knowledge Park, in metres.
//
// The plan starts from the building's footprint, (c) OpenStreetMap contributors,
// openstreetmap.org/copyright. Heights, slabs, columns, fins
// and windows were measured from photos whose camera positions were solved
// first, so every number below is a real size. x runs east, y runs north, z is
// height above the entrance floor.

import { random } from "./lib.mjs";

export const PAINT = {
  stone: "#f3efe4", stoneTop: "#fffdf6", stoneMid: "#d6cfbd", stoneShade: "#aca38f", stoneDark: "#857d6c",
  brown: "#a8745a", brownTop: "#c08d70", brownMid: "#87583f", brownShade: "#6b4634", brownDark: "#432b20",
  sky: "#56719c", skyDark: "#1a2236", slate: "#4a5c78", slateDark: "#2d3a52", night: "#121a2b", nightLift: "#1d2940",
  silver: "#a9b8c8", teal: "#5f8794", white: "#ffffff", glow: "#ffe9ad",
};

/** The line between two panels, for each material. */
const JOINT = { stone: "#cdc5b3", stoneMid: "#b3aa95", stoneShade: "#8d8471", stoneDark: "#6d6656", brown: "#8b5a43", brownMid: "#6d432f", brownShade: "#523322", brownDark: "#301e15" };
for (const [paint, colour] of Object.entries(JOINT)) PAINT[`${paint}Joint`] = colour;

/** A wall from p to q, seen from outside with p on the left. `out` moves towards the viewer. */
function wall([x0, y0], [x1, y1]) {
  const len = Math.hypot(x1 - x0, y1 - y0), ex = (x1 - x0) / len, ey = (y1 - y0) / len;
  const at = (u, z, out = 0) => [x0 + ex * u + ey * out, y0 + ey * u - ex * out, z];
  return {
    len, at,
    rect: (u0, u1, z0, z1, out = 0) => [at(u0, z0, out), at(u1, z0, out), at(u1, z1, out), at(u0, z1, out)],
    ledge: (u0, u1, z, o0, o1) => [at(u0, z, o0), at(u1, z, o0), at(u1, z, o1), at(u0, z, o1)],
    side: (u, z0, z1, o0, o1) => [at(u, z0, o0), at(u, z0, o1), at(u, z1, o1), at(u, z1, o0)],
  };
}

/** Floor slabs, as [underside, top]. Then the brown boxes on top. */
const S1 = [4.65, 5.4], S2 = [8.85, 9.4], S3 = [12.75, 13.35], S4 = [16.6, 17.2], BOX = [20.4, 30.4], BAND = 0.65;
const FASCIA = 3.95, SILL = BOX[0] + BAND, HEAD = BOX[1] - BAND;

// The four fronts you see from the street: the south wing's east end and courtyard side, the glass
// link at the back of the courtyard, then the north wing's end and long side.
const a1 = [27.2, -35.7], a2 = [42.4, -10.6], a3 = [28.8, -2.5];
const AE = wall(a1, a2), AN = wall(a2, a3);
const LINK = wall([28.2, -3.6], [32.4, 3.9]);
const BE = wall([42.9, -4.3], [42.6, 6.9]), BN = wall([42.4, 6.6], [2.3, 42.9]);

// The boxes on top are turned a little against the floors below them.
const xy = (p) => p.slice(0, 2);
const q0 = xy(AE.at(2.6, 0, 1.3)), q1 = xy(AE.at(12.9, 0, 0.35)), q2 = [43.74, -11.13], q3 = xy(AN.at(11.9, 0, 0.25));
const AX1 = wall(q0, q1), AX2 = wall(q1, q2), AXN = wall(q2, q3);
const LINKTOP = wall(q3, [36.3, 0.4]);
const r1 = [42.88, -3.55], r2 = [41.52, 7.45], BX = wall(r1, r2), BGLASS = wall([40.4, -1.9], [41, 7.05]);

/** Stone columns on the long side, and which slabs cross each bay between them. */
const COLUMNS = [[1.9, 2.85], [12.2, 13.05], [22.3, 23.1], [32.3, 33.1], [42.5, 43.3], [52.8, 53.6]];
const BAYS = [[S3], [S2], [S3], [S3, S2], [S2]];

/**
 * Every surface you can see, in drawing order. `eye` is the viewer's height.
 * Floors below the eye show their top and are drawn from the ground up. Floors
 * above it show their underside and are drawn from the roof down.
 */
export function building(eye) {
  const faces = [];
  /** `line` is the outline's strength: 0 for none, 1 for an edge, 0.5 for a joint. */
  const rnd = random(19), rule = (paint, ...segments) => segments.length && faces.push({ paint, rules: segments });
  const tint = (paint, alpha, shapes) => faces.push(...shapes.map((pts) => ({ paint, pts, line: 0, alpha })));
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), spot = ([a, b, c, d], u, v) => mix(mix(a, b, u), mix(d, c, u), v), cut = (q, u0, u1, v0, v1) => [spot(q, u0, v0), spot(q, u1, v0), spot(q, u1, v1), spot(q, u0, v1)];
  /** Cladding is made of panels: joints between them, and small differences in tone. */
  const clad = (paint, q) => {
    const wide = Math.hypot(...mix(q[1], q[0], 0).map((v, i) => v - q[0][i])), high = Math.hypot(...q[3].map((v, i) => v - q[0][i])), stone = paint.startsWith("stone");
    if (!JOINT[paint] || Math.min(wide, high) < 0.42 || wide * high < 1.6) return;
    const cols = Math.max(1, Math.round(wide / (stone ? 1.5 : 1.6))), rows = Math.max(1, Math.round(high / (stone ? 0.8 : 1.65))), light = [], dark = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const r = rnd(); if (r < 0.26) light.push(cut(q, i / cols, (i + 1) / cols, j / rows, (j + 1) / rows)); else if (r > 0.76) dark.push(cut(q, i / cols, (i + 1) / cols, j / rows, (j + 1) / rows)); }
    tint("white", stone ? 0.3 : 0.09, light); tint("night", stone ? 0.05 : 0.1, dark);
    rule(`${paint}Joint`, ...Array.from({ length: cols - 1 }, (_, i) => [spot(q, (i + 1) / cols, 0), spot(q, (i + 1) / cols, 1)]), ...Array.from({ length: rows - 1 }, (_, j) => [spot(q, 0, (j + 1) / rows), spot(q, 1, (j + 1) / rows)]));
  };
  const put = (paint, pts, line = 0.6) => { faces.push({ paint, pts, line }); if (pts.length === 4) clad(paint, pts); };
  const up = ([lo, hi]) => (lo > eye ? lo : hi), under = (slab) => slab[0] > eye;

  /** A glass wall with its glazing bars. */
  const glass = (paint, w, u0, u1, z0, z1, out, { bars = 1.5, cross = [], lit = [], litPaint = "teal", ink = "nightLift", shade = 0.8, inside = true } = {}) => {
    put(paint, w.rect(u0, u1, z0, z1, out), 0.7);
    for (const [a, b, c, d] of lit) put(litPaint, w.rect(a, b, c, d, out), 0);
    if (shade) put("night", w.rect(u0, u1, z1 - shade, z1, out), 0);
    const n = Math.max(1, Math.round((u1 - u0) / bars)), lines = [];
    // Behind the glass: blinds at different heights, and ceiling lights in some rooms.
    if (inside) {
      const blinds = [], lamps = [], rooms = [], floors = Math.max(1, Math.round((z1 - z0) / 3.9));
      for (let j = 0; j < floors; j++) for (let i = 0; i < n; i++) {
        const a = u0 + ((u1 - u0) * i) / n + 0.08, b = u0 + ((u1 - u0) * (i + 1)) / n - 0.08, lo = z0 + ((z1 - z0) * j) / floors, hi = z0 + ((z1 - z0) * (j + 1)) / floors - (j === floors - 1 ? shade : 0.25), r = rnd();
        if (r < 0.3) blinds.push(w.rect(a, b, hi - (hi - lo) * (0.2 + rnd() * 0.45), hi, out)); else if (r < 0.44) rooms.push(w.rect(a, b, lo + 0.1, hi, out));
        if (r > 0.3 && r < 0.62) lamps.push(w.rect(a + 0.15, a + 0.15 + (b - a) * 0.55, hi - 0.75, hi - 0.58, out));
      }
      tint("white", 0.13, blinds); tint("glow", 0.16, rooms); tint("glow", 0.85, lamps);
    }
    for (let i = 1; i < n; i++) { const u = u0 + ((u1 - u0) * i) / n; lines.push([w.at(u, z0, out), w.at(u, z1, out)]); }
    for (const z of cross) lines.push([w.at(u0, z, out), w.at(u1, z, out)]);
    rule(ink, ...lines);
  };
  /** Upright fins in front of the glass. `left` says which side of them faces the viewer. */
  const fins = (w, list, z0, z1, back, front, left, face = "brown", side = "brownShade") => {
    for (const u of left ? list.toReversed() : list) { put(side, w.side(left ? u : u + 0.24, z0, z1, front, back), 0.4); put(face, w.rect(u, u + 0.24, z0, z1, front), 0.4); }
  };
  const column = (w, u0, u1, z0, z1, front, back, left, face = "stone", side = "stoneShade") => { put(side, w.side(left ? u0 : u1, z0, z1, front, back)); put(face, w.rect(u0, u1, z0, z1, front)); };
  const row = (from, step, count) => Array.from({ length: count }, (_, i) => from + step * i);
  const door = (w, u, z, wide, high, out) => { put("white", w.rect(u, u + wide, z, z + high, out), 0.6); put("nightLift", w.rect(u + 0.16, u + wide - 0.16, z, z + high - 0.16, out), 0); rule("silver", [w.at(u + wide * 0.72, z + high * 0.36, out), w.at(u + wide * 0.72, z + high * 0.56, out)]); };
  /** Planks and downlights on the underside of a box. */
  const soffit = (w, u0, u1, z, o0, o1) => { rule("brownDarkJoint", ...row(u0 + 1, 1, Math.floor(u1 - u0 - 1)).map((u) => [w.at(u, z, o0), w.at(u, z, o1)]), [w.at(u0, z, (o0 + o1) / 2), w.at(u1, z, (o0 + o1) / 2)]); tint("glow", 0.9, row(u0 + 1.5, 2.6, Math.floor((u1 - u0) / 2.6)).map((u) => [w.at(u, z, o0 - 0.5), w.at(u + 0.5, z, o0 - 0.5), w.at(u + 0.5, z, o0 - 0.95), w.at(u, z, o0 - 0.95)])); };

  // ---- The glass link at the back of the courtyard.
  const L = LINK.len, T = LINKTOP.len, linkSlab = (s) => { put(under(s) ? "stoneShade" : "stoneTop", LINK.ledge(0, L, up(s), 0.6, 0)); put("stone", LINK.rect(0, L, ...s, 0.6)); };
  glass("silver", LINKTOP, 0, T, SILL, HEAD, 0, { bars: 1.5, cross: [24, 27], ink: "slate", shade: 0, inside: false }); put("stone", LINKTOP.rect(0, T, HEAD, BOX[1]));
  put("brownDark", [LINKTOP.at(0, BOX[0]), LINKTOP.at(T, BOX[0]), LINK.at(L, BOX[0]), LINK.at(0, BOX[0])]); put("brown", LINKTOP.rect(0, T, BOX[0], SILL));
  glass("night", LINK, 0, L, S4[1], BOX[0], 0); linkSlab(S4); glass("nightLift", LINK, 0, L, S3[1], S4[0], 0, { ink: "slateDark" }); linkSlab(S3); glass("nightLift", LINK, 0, L, S2[1], S3[0], 0, { ink: "slateDark" }); linkSlab(S2);
  glass("night", LINK, 0, L, 0, FASCIA, 0, { bars: 1.2, cross: [2.75], shade: 0 }); for (const u of [1.3, 2.7, 4.4, 5.8]) door(LINK, u, 0, 1.25, 2.6, 0.02);
  put("stoneMid", LINK.rect(0, L, FASCIA, S1[0], 0.3)); linkSlab(S1); glass("nightLift", LINK, 0, L, S1[1], S2[0], 0, { ink: "slateDark" });

  // ---- South wing: the ground floor and the first slab.
  const E = AE.len, N = AN.len;
  const slabE = (u0, s) => { put(under(s) ? "stoneShade" : "stoneTop", [AE.at(u0, up(s)), AE.at(E, up(s)), AE.at(E, up(s), -3.6), AE.at(u0, up(s), -3.6)]); };
  const slabN = (s) => { put(under(s) ? "stoneDark" : "stoneMid", [AN.at(0, up(s)), AN.at(N, up(s)), AN.at(N, up(s), -3.6), AN.at(3.6, up(s), -3.6)]); };
  const edges = (u0, s) => { put("stone", AE.rect(u0, E, ...s)); put("stoneShade", AN.rect(0, N, ...s)); };
  glass("night", AE, 2.9, E - 0.9, 0, FASCIA, -0.9, { cross: [2.9], lit: [[23.6, 25, 2, 2.9], [25.1, 26.6, 2, 2.9], [26.7, 28.1, 2, 2.9]], shade: 0 });
  glass("night", AN, 0.9, N, 0, FASCIA, -0.9, { cross: [2.9], shade: 0 });
  put("stoneMid", AE.rect(2.5, E - 0.35, FASCIA, S1[0], -0.35)); put("stoneShade", AN.rect(0.35, N, FASCIA, S1[0], -0.35));
  slabE(2.3, S1); slabN(S1); edges(2.3, S1);

  // Its brown box: a deep frame around glass that is set two metres back.
  const x1 = AX1.len, x2 = AX2.len, xn = AXN.len, back = -2, fold = AX2.at(0, 0, back), foldAt = (z) => [fold[0], fold[1], z], low = BOX[0] > eye, lip = low ? HEAD : SILL;
  const pane1 = wall(xy(AX1.at(0.5, 0, back)), xy(fold)), pane2 = wall(xy(fold), xy(AX2.at(x2 - 0.55, 0, back)));
  for (const p of [pane1, pane2]) {
    put("sky", p.rect(0, p.len, SILL, HEAD), 0);
    // Towers across the road and a few clouds, mirrored in the glass.
    const inside = (list) => list.filter(([u0]) => u0 < p.len).map(([u0, u1, z0, z1]) => p.rect(u0, Math.min(u1, p.len), z0, z1));
    tint("night", 0.13, inside(p === pane1 ? [[4.6, 5.8, SILL, 24.6], [6.2, 7.8, SILL, 23.6], [8.6, 9.6, SILL, 25.4]] : [[1.2, 2.8, SILL, 24.2], [3.2, 4.2, SILL, 26.2], [6.6, 8.6, SILL, 23.8], [9.2, 10.2, SILL, 25.6], [12.2, 14, SILL, 24.4]]));
    tint("white", 0.16, inside(p === pane1 ? [[5.4, 8.4, 26, 26.5], [6.2, 7.6, 26.5, 27]] : [[4.8, 9, 26.3, 26.8], [5.8, 7.8, 26.8, 27.3], [11, 14.4, 25.6, 26.1], [12, 13.4, 26.1, 26.6]])); put("skyDark", p.rect(0, p.len, HEAD - 2.1, HEAD), 0);
    const k = Math.round(p.len / 1.3), at = row(1, 1, k - 1).map((i) => (p.len * i) / k);
    rule("slateDark", ...at.map((u) => [p.at(u, SILL), p.at(u, HEAD)])); rule("silver", ...at.map((u) => [p.at(u, HEAD - 2.1), p.at(u, HEAD - 0.9)]));
  }
  put("skyDark", pane1.rect(0, 2.4, SILL, HEAD), 0);
  for (const u of [2.2, 3.6, 5, 6.3, 7.6, 9, 10.4, 11.7]) put("silver", pane2.rect(u, u + 0.95, SILL + 0.1, SILL + 0.85), 0);
  put("brownShade", AX1.side(0.5, SILL, HEAD, 0, back));
  put(low ? "brownDark" : "brownTop", [AX1.at(0.5, lip), AX1.at(x1, lip), foldAt(lip), AX1.at(0.5, lip, back)]); put(low ? "brownDark" : "brownTop", [AX2.at(0, lip), AX2.at(x2 - 0.55, lip), AX2.at(x2 - 0.55, lip, back), foldAt(lip)]);
  if (low) { soffit(AX1, 0.5, x1, HEAD, 0, back); soffit(AX2, 0, x2 - 0.55, HEAD, 0, back); }
  if (low) { put("brownDark", [q0, q1, q2, xy(AE.at(E - 2.4, 0, -2.4)), xy(AE.at(3, 0, -2.4))].map((p) => [...p, BOX[0]])); put("brownDark", [q2, q3, xy(LINK.at(0, 0)), xy(AN.at(N, 0, -2.4)), xy(AN.at(2.4, 0, -2.4))].map((p) => [...p, BOX[0]])); soffit(AX1, 1, x1, BOX[0], 0, -2.6); soffit(AX2, 0.5, x2 - 1.5, BOX[0], 0, -3); soffit(AXN, 2, xn - 1, BOX[0], 0, -2.2); }
  put("brown", AX1.rect(0, x1, BOX[0], SILL)); put("brown", AX2.rect(0, x2, BOX[0], SILL)); put("brown", AX1.rect(0, 0.5, SILL, HEAD)); put("brown", AX2.rect(x2 - 0.55, x2, SILL, HEAD)); put("brown", AX1.rect(0, x1, HEAD, BOX[1])); put("brown", AX2.rect(0, x2, HEAD, BOX[1]));
  put("brownMid", AXN.rect(0, xn, ...BOX), 1);
  glass("slateDark", AXN, 6.3, xn - 0.12, 21.9, 29.8, 0, { cross: [25.8], bars: 1.8, shade: 0, inside: false }); put("skyDark", [AXN.at(6.3, 21.9), AXN.at(xn - 0.12, 21.9), AXN.at(xn - 0.12, 27.2), AXN.at(6.3, 24)], 0);

  // The open floor under the box, then the slab it stands on.
  glass("night", AN, 2.4, N, S4[1], BOX[0], -2.4, { shade: 0 }); glass("night", AE, 3, E - 2.4, S4[1], BOX[0], -2.4, { shade: 0 }); door(AE, 8.1, S4[1], 1.3, 2.3, -2.38);
  for (const [u0, u1] of [[4, 5.6], [12, 14], [23, 24.6]]) column(AE, u0, u1, S4[1], BOX[0], -0.35, -1.2, false);
  column(AN, 11.4, 13.4, S4[1], BOX[0], -0.35, -1.4, true, "stoneShade", "stoneMid"); put("stoneShade", AN.rect(0.35, 2.3, S4[1], BOX[0], -0.35)); put("stone", AE.rect(E - 1.1, E - 0.35, S4[1], BOX[0], -0.35));
  put(under(S4) ? "stoneShade" : "stoneTop", AE.ledge(15, 21.8, up(S4), -2.2, -4)); put("stone", AE.rect(15, 21.8, ...S4, -2.2)); put(under(S4) ? "stoneShade" : "stoneTop", AE.ledge(2.2, 15, up(S4), 0, -4)); put("stoneShade", AE.side(15, ...S4, 0, -2.2)); put("stone", AE.rect(2.2, 15, ...S4));
  slabE(20.9, S4); slabN(S4); edges(20.9, S4);

  // The middle of the east end is set back, so its two sides read as stacked blocks.
  glass("nightLift", AE, 15, 21.8, S3[1], S4[0], -2.9, { lit: [[17, 18.6, 13.7, 16], [19, 21, 13.7, 16.2]], ink: "slate" });
  put(under(S3) ? "stoneShade" : "stoneTop", AE.ledge(15, 21.8, up(S3), -2.2, -2.9)); put("stone", AE.rect(15, 21.8, ...S3, -2.2));
  glass("night", AN, 1, N, S3[1], S4[0], -1); glass("nightLift", AE, 21.8, E - 1, S3[1], S4[0], -1, { lit: [[26.9, 28.2, 13.6, 16.3]], litPaint: "sky" });
  fins(AN, row(1.5, 1.52, 9), S3[1], S4[0], -1, -0.1, true, "brownMid", "brown"); fins(AE, row(21.3, 1.34, 6), S3[1], S4[0], -1, -0.1, false);
  slabE(20.9, S3); slabN(S3); edges(20.9, S3);
  put("night", AE.side(15, S2[1], S4[0], -0.35, -2.9));
  glass("slate", AE, 2.5, 15, S2[1], S4[0], -0.35, { cross: [S3[1]], lit: [[6, 7, 9.6, 11.2], [7.4, 8.5, 9.6, 11.6], [6.2, 7.2, 13.7, 15.4], [7.6, 8.6, 13.7, 15.4], [9, 10, 13.7, 15.4]], ink: "slateDark", shade: 0.35 });
  put("stoneShade", AE.side(14.6, ...S2, 0, -2.9)); put(under(S2) ? "stoneShade" : "stoneTop", AE.ledge(1.5, 14.6, up(S2), 0, -1.4)); put("stone", AE.rect(1.5, 14.6, ...S2));

  glass("nightLift", AE, 15, 21.8, S1[1], S3[0], -2.9, { cross: [S2[1]], lit: [[16.6, 18, 9.6, 12], [18.6, 21, 9.6, 12], [16.8, 21, 5.9, 8]], ink: "slate" });
  glass("nightLift", AE, 2.5, 15, S1[1], S2[0], -1, { lit: [[13, 14.6, 5.6, 8.6]] });
  put("night", AE.side(15, S1[1], S2[0], -1, -2.9)); fins(AE, row(3.33, 1.53, 7), S1[1], S2[0], -1, -0.1, false);
  glass("night", AN, 0.35, N, S1[1], S3[0], -0.35, { cross: [S2[1]], shade: 0 });
  glass("slate", AE, 21.8, E - 0.35, S1[1], S3[0], -0.35, { cross: [S2[1]], lit: [[23.2, 24.3, 5.6, 7.6], [24.5, 25.7, 5.6, 7.9], [25.9, 27.2, 5.6, 8.1], [27.4, 28.6, 5.6, 8.3], [27.7, 28.8, 9.9, 12.2]], ink: "slateDark", shade: 0.35 });

  // ---- North wing: open ground floor behind stone piers.
  const len = BN.len, tip = -0.25, end = 10.73, DEEP = -0.75, bays = BAYS.map((slabs, i) => ({ u0: COLUMNS[i][1], u1: COLUMNS[i + 1][0], slabs, i })).reverse();
  const corner = (z0, z1, u = 10.7) => put("stone", BE.rect(u, 12.2, z0, z1, -1.5));
  /** The end wall's slabs follow the courtyard wall, so their back edge is skewed. */
  const deck = (s) => { const z = up(s), p = BE.at(0.4, z); put(under(s) ? "stoneShade" : "stoneTop", [p, BE.at(end, z), BE.at(end, z, -3), [p[0] - 2.55, p[1] + 1.58, z]]); };
  glass("night", BN, 2.5, len, 0, S1[0], -3.4, { shade: 0 }); for (const [u0, u1] of COLUMNS.slice(1).reverse()) column(BN, u0, u1 + 0.1, 0, S1[0], -0.05, -2.3, true, "stoneMid", "stone");
  glass("night", BE, 1.7, 11, 0, FASCIA, -2.6, { cross: [2.9], shade: 0 }); column(BE, 1.7, 3.3, 0, FASCIA, -0.7, -2.6, true, "stone", "stoneShade");
  put("stoneMid", BN.rect(1.9, 2.95, 0, S1[0])); corner(0, S1[0], 10.1); put("stoneMid", BE.rect(0.9, 10, FASCIA, S1[0], -0.4)); deck(S1); put("stone", BE.rect(0.4, end, ...S1));

  // Its brown box: glass set back behind a frame, then fins all along the side.
  const xb = BX.len, rail = [1.22, len], frame = (z) => [BX.at(0.5, z), BX.at(xb, z), BGLASS.at(BGLASS.len, z), BGLASS.at(0, z)];
  put("silver", BGLASS.rect(0, BGLASS.len, SILL, HEAD), 0); put("skyDark", [BGLASS.at(0, HEAD - 3.2), BGLASS.at(BGLASS.len, HEAD - 0.7), BGLASS.at(BGLASS.len, HEAD), BGLASS.at(0, HEAD)], 0);
  // Its glass catches the sky, and no two panes are quite alike.
  const us = [0, 1.9, 3.7, 5.4, 7.2, BGLASS.len], zs = [SILL, 22.9, 24.6, 26.4], panes = (test) => us.slice(1).flatMap((u, i) => zs.slice(1).filter((_, j) => test((i * 5 + j * 3) % 7)).map((z) => BGLASS.rect(us[i], u, zs[zs.indexOf(z) - 1], z)));
  tint("white", 0.2, panes((k) => k === 1 || k === 4)); tint("slateDark", 0.16, panes((k) => k === 2 || k === 6));
  rule("slate", ...[1.9, 3.7, 5.4, 7.2].map((u) => [BGLASS.at(u, SILL), BGLASS.at(u, HEAD)]), ...[22.9, 24.6, 26.8].map((z) => [BGLASS.at(0, z), BGLASS.at(BGLASS.len, z)]));
  put("brownShade", [BX.at(0.5, SILL), BGLASS.at(0, SILL), BGLASS.at(0, HEAD), BX.at(0.5, HEAD)]); put(low ? "brownDark" : "brownTop", frame(lip)); if (low) rule("brownDarkJoint", ...row(1.5, 1, 9).map((u) => [BX.at(u, lip), BGLASS.at(u * 0.8, lip)]));
  glass("nightLift", BN, 2.85, len, SILL, HEAD, -1.2, { bars: 1.6, ink: "slateDark", cross: [24, 27] }); put(low ? "brownDark" : "brownTop", BN.ledge(...rail, lip, 0.05, -1.2));
  for (const [i, [u0, u1]] of [...COLUMNS.entries()].reverse()) {
    if (i < 5) fins(BN, row([3.75, 13.9, 24, 34.25, 44.5][i], 1.61, 5), SILL, HEAD, -1.05, -0.1, true, "brownMid", "brown");
    if (i) column(BN, u0, u1, SILL, HEAD, -0.15, -1.2, true, "stoneMid", "stone"); else { put("stoneMid", BN.rect(u0, u1, SILL, HEAD)); corner(SILL, HEAD); }
  }
  if (low) { put("brownDark", [BX.at(0, BOX[0]), BX.at(xb, BOX[0]), BE.at(11, BOX[0], -2.2), BE.at(2, BOX[0], -2.2)]); put("brownDark", BN.ledge(...rail, BOX[0], 0.05, -1.5)); soffit(BX, 0.6, xb - 0.6, BOX[0], 0, -1.7); }
  put("brown", BX.rect(0, xb, BOX[0], SILL)); put("brown", BX.rect(0, 0.5, SILL, HEAD)); put("brown", BX.rect(0, xb, HEAD, BOX[1]));
  for (const z of [[BOX[0], SILL], [HEAD, BOX[1]]]) put("brownMid", BN.rect(...rail, ...z, 0.05)); put("brownMid", BN.rect(COLUMNS[5][1], len, SILL, HEAD, 0.05));

  glass("night", BE, 2, 11, S4[1], BOX[0], -2.2, { bars: 1.8, shade: 0 }); put("slate", BE.rect(2.1, 9.6, S4[1], 18.7, -2.18), 0); door(BE, 7.2, S4[1], 1.25, 2.4, -2.15);
  glass("slate", BN, 2.85, len, S4[1], BOX[0], -1.5, { shade: 1.3 }); for (const [u0, u1] of COLUMNS.slice(1).reverse()) column(BN, u0, u1, S4[1], BOX[0], 0, -1.5, true, "stoneMid", "stone");
  put("stoneMid", BN.rect(...COLUMNS[0], S4[1], BOX[0])); corner(S4[1], BOX[0], 10.2);
  if (!under(S4)) put("stoneTop", BN.ledge(tip, len, S4[1], 0, -2)); deck(S4); put("stone", BE.rect(0.4, end, ...S4));

  // The long side: a stone grid of five bays, each with its own window pattern.
  for (const { u0, u1, slabs, i } of bays) {
    const lines = [S4, ...slabs, S1];
    lines.slice(1).forEach((lo, k) => {
      const hi = lines[k], z0 = lo[1], z1 = hi[0], tall = z1 - z0 > 5;
      glass(i % 2 ? "slateDark" : "slate", BN, u0, u1, z0, z1, DEEP, { bars: 1.5, cross: tall ? [z0 + 2.3, z0 + 4.6] : [z0 + 2.3], ink: i % 2 ? "slate" : "slateDark", shade: 0.55 });
      if (!under(lo)) put("stoneTop", BN.ledge(u0, u1, z0, 0, DEEP), 0.4); if (under(hi)) put("stoneDark", BN.ledge(u0, u1, z1, 0, DEEP), 0.4);
    });
    put("stone", BN.side(u1, S1[1], S4[0], 0, DEEP), 0.4);
    for (const s of slabs) put("stoneMid", BN.rect(u0, u1, ...s));
  }
  corner(S1[1], S4[0]);
  for (const [u0, u1] of COLUMNS) put("stoneMid", BN.rect(u0, u1, S1[1], S4[0]));
  put("stoneMid", BN.rect(tip, len, ...S4)); put("stoneMid", BN.rect(tip, len, ...S1)); put("stoneMid", BN.rect(tip, 1.9, ...S2)); for (const s of [S2, S4]) put("stoneMid", BN.rect(len, len + 1.2, ...s));

  // The end wall under the slab.
  glass("slate", BE, 1.25, 9.95, S2[1], S4[0], -0.35, { bars: 1.75, cross: [S3[0], S3[1] + 2.4], lit: [[3.1, 4.7, 9.6, 11.3], [4.9, 6.4, 9.6, 11.8], [5, 6.4, 13.5, 15.6], [6.7, 8.1, 14.6, 15.6], [8.3, 9.8, 14.6, 15.6]], ink: "slateDark", shade: 0.3 });
  deck(S2); put("stone", BE.rect(0.4, end, ...S2));
  glass("slateDark", BE, 1.25, 10.9, S1[1], S2[0], -0.9, { bars: 1.75, lit: [[1.4, 3, 5.5, 8.4], [3.4, 4.7, 5.5, 8.5], [5.1, 6.4, 5.5, 8.6], [6.9, 8.2, 5.5, 8.5], [8.6, 9.9, 5.5, 8.6]], litPaint: "slate" });
  fins(BE, [3.1, 4.8, 6.6, 8.3, 10.05], S1[1], S2[0], -0.9, -0.1, true, "brown", "brownShade");
  return faces;
}

/** What the frames of the two brown boxes leave open. Reflections stay inside. */
export const OPENINGS = [
  [AX1.at(0.5, SILL), AX1.at(AX1.len, SILL), AX2.at(AX2.len - 0.55, SILL), AX2.at(AX2.len - 0.55, HEAD), AX1.at(AX1.len, HEAD), AX1.at(0.5, HEAD)],
  [BX.at(0.5, SILL), BX.at(BX.len, SILL), BX.at(BX.len, HEAD), BX.at(0.5, HEAD)],
];

/** The two signs, and what stands in front of the building. */
export const SIGNS = [{ on: AX1, u: 2.6, z: 28.95, out: -0.1 }, { on: BN, u: 12.5, z: 28.75, out: 0.3 }];
export const PLACES = { doors: [31, 0.6], poles: [[52, -4.4], [48.4, -0.9]], planters: [[50.3, -2.5], [44.8, 6.8], [36, 16.4]], trees: [[42.3, -23.9], [43, -20.8], [44.3, -16.9], [40, -28]], totem: [45.4, -19] };
