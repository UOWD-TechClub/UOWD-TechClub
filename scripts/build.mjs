// Writes the README's pictures into assets/. Run: node scripts/build.mjs

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { FRESH, renderScene } from "../game/scene.mjs";
import { renderAbout } from "./about.mjs";
import { renderArcade } from "./arcade.mjs";
import { renderCampus } from "./campus.mjs";
import { renderEvents } from "./events.mjs";
import { renderGithub } from "./github.mjs";
import { art, fonts, isles, root, scenes } from "./kit.mjs";
import { renderStory } from "./story.mjs";
import { CROSS, WORLDS, renderWorld } from "./worlds.mjs";

const kit = { art, fonts, isles, scenes };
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
const arcade = renderArcade(campus.leaves + WORLDS.length * CROSS, kit);
save("numbers", arcade.picture);
const story = renderStory(arcade.leaves, kit);
save("story", story.picture);
const events = renderEvents(story.leaves, kit);
save("events", events.picture);
const github = renderGithub(events.leaves, kit);
save("github", github.picture);
console.log(`one round of the snake takes ${github.loop.toFixed(1)} s`);

writeFileSync(`${root}README.md`, readme);
