// Writes the README's pictures into assets/. Run: node scripts/build.mjs

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { FRESH, renderScene } from "../game/scene.mjs";
import { renderAbout } from "./about.mjs";
import { renderCampus } from "./campus.mjs";
import { art, fonts, isles, root } from "./kit.mjs";
import { CROSS, WORLDS, renderWorld } from "./worlds.mjs";

const kit = { art, fonts, isles };
mkdirSync(`${root}assets`, { recursive: true });

// GitHub keeps a picture for five minutes. A new version in its address shows it at once.
let readme = readFileSync(`${root}README.md`, "utf8");

const save = (name, picture) => {
  writeFileSync(`${root}assets/${name}.svg`, picture);
  const version = createHash("sha256").update(picture).digest("hex").slice(0, 8);
  readme = readme.replace(new RegExp(`assets/${name}\\.svg(\\?v=\\w+)?`, "g"), `assets/${name}.svg?v=${version}`);
  console.log(`${name}.svg`, `${Math.round(picture.length / 1024)} KB`);
};

save("hq", renderScene(FRESH, kit));
save("about", renderAbout(kit));
const campus = renderCampus(kit);
save("campus", campus.picture);
WORLDS.forEach(({ id }, i) => save(`team-${id}`, renderWorld(i, campus.leaves + i * CROSS, kit)));

writeFileSync(`${root}README.md`, readme);
