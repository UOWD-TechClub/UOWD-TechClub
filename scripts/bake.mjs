// Paints the parts of the campus that never move into one picture, at twice the
// size it is shown. The building has well over a thousand surfaces, and a weak
// device shouldn't have to draw them all on every tick.
//
// Run after changing building.mjs or the ground in campus.mjs, then build:
//   node scripts/bake.mjs && node scripts/build.mjs

import { writeFileSync } from "node:fs";
import { campusStill } from "./campus.mjs";
import { withChrome } from "./chrome.mjs";
import { root } from "./kit.mjs";

await withChrome(async (photo) => writeFileSync(process.argv[2] ?? `${root}src/art/campus-still.webp`, await photo(campusStill(), { scale: 2, quality: 100 })));
