// Reads the club's public repositories on GitHub and writes src/stats.json,
// which the commit graph is drawn from. The daily workflow runs this.

import { writeFileSync } from "node:fs";
import { root } from "./kit.mjs";

const OWNER = "UOWD-TechClub", token = process.env.GITHUB_TOKEN;

/** Every page of a list. */
async function all(path) {
  const found = [];
  for (let url = `https://api.github.com/${path}${path.includes("?") ? "&" : "?"}per_page=100`; url;) {
    const reply = await fetch(url, { headers: { accept: "application/vnd.github+json", "user-agent": "readme-stats", ...(token && { authorization: `Bearer ${token}` }) } });
    if (reply.status === 409) return []; // An empty repository has no commits to list.
    if (!reply.ok) throw new Error(`GitHub answered ${reply.status} for ${path}`);
    const page = await reply.json();
    if (!Array.isArray(page)) return page;
    found.push(...page);
    url = reply.headers.get("link")?.match(/<([^>]+)>; rel="next"/)?.[1];
  }
  return found;
}

/** The club's own calendar day, not the server's. */
const day = (time) => new Date(time).toLocaleDateString("en-CA", { timeZone: "Asia/Dubai" });

const repos = (await all(`users/${OWNER}/repos?type=owner`)).filter((repo) => !repo.fork), days = {}, people = new Set(), bytes = {};
let commits = 0;
await Promise.all(repos.map(async ({ name }) => {
  const [list, languages] = await Promise.all([all(`repos/${OWNER}/${name}/commits`), all(`repos/${OWNER}/${name}/languages`)]);
  for (const { author, commit } of list) {
    const who = author?.login ?? commit.author.name;
    if (who.endsWith("[bot]")) continue; // The daily refresh of this README is not club work.
    commits++; days[day(commit.author.date)] = (days[day(commit.author.date)] ?? 0) + 1;
    if (who !== OWNER) people.add(who);
  }
  for (const [language, size] of Object.entries(languages)) bytes[language] = (bytes[language] ?? 0) + size;
}));

const total = Object.values(bytes).reduce((sum, size) => sum + size, 0);
const languages = Object.entries(bytes).sort((a, b) => b[1] - a[1]).map(([language, size]) => [language, Math.round((size / total) * 100)]).filter(([, share]) => share > 0);
writeFileSync(`${root}src/stats.json`, `${JSON.stringify({ updated: day(Date.now()), commits, repos: repos.length, contributors: people.size, languages, days: Object.fromEntries(Object.entries(days).sort()) }, null, 1)}\n`);
console.log(`${commits} commits, ${repos.length} repos, ${people.size} contributors, ${languages.map((l) => l.join(" ")).join(", ")}`);
