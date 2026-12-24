// Phones get a photo of each picture instead of the moving one. Twenty moving
// pictures are more than a phone can draw, and in GitHub's app scrolling
// stutters. The README picks the photo on small and touch screens.
//
// Run after build.mjs: node scripts/phone.mjs, or with names for only those.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { withChrome } from "./chrome.mjs";
import { root } from "./kit.mjs";
import { W } from "./lib.mjs";

/** The second of the animation each photo is taken at. */
const MOMENTS = { hq: 0.3, about: 1.2, campus: 6, "team-core": 7, "team-programming": 7, "team-ai": 7, "team-cyber": 7, "team-events": 7, "team-media": 7, "team-projects": 7, "team-research": 7, numbers: 8.6, story: 9, events: 5, github: 6, "link-path": 5, finale: 6.45 };
/** The islands with links stay drawings, so their edges meet exactly. Only the motion goes. */
const DRAWN = ["link-linkedin", "link-instagram", "link-email"];
/** A pair of grid cells, 47 wide, becomes 66 pixels. That is sharp on a 3x screen, and every picture ends on a whole pixel. */
const SCALE = 66 / 47;

const only = process.argv.slice(2), wanted = (name) => !only.length || only.includes(name);
mkdirSync(`${root}assets/phone`, { recursive: true });
let readme = readFileSync(`${root}README.md`, "utf8");
const save = (name, type, data) => {
  writeFileSync(`${root}assets/phone/${name}.${type}`, data);
  const version = createHash("sha256").update(data).digest("hex").slice(0, 8);
  readme = readme.replace(new RegExp(`assets/phone/${name}\\.${type}(\\?v=\\w+)?`, "g"), `assets/phone/${name}.${type}?v=${version}`);
  console.log(`phone/${name}.${type}`, `${Math.round(data.length / 1024)} KB`);
};
const svg = (name) => readFileSync(`${root}assets/${name}.svg`, "utf8"), wide = (name) => Number(svg(name).match(/width="([\d.]+)"/)[1]);

for (const name of DRAWN.filter(wanted)) save(name, "svg", svg(name).replace(/@media \(prefers-reduced-motion[\s\S]*?<\/style>/, "</style>"));
const photos = Object.entries(MOMENTS).filter(([name]) => wanted(name));
if (photos.length) await withChrome(async (photo) => { for (const [name, moment] of photos) save(name, "webp", await photo(svg(name), { scale: (SCALE * Math.min(W, wide(name))) / wide(name), quality: 86, moment })); });
writeFileSync(`${root}README.md`, readme);
