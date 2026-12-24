// The eight teams as the game sees them. Coordinates are in the 1536 x 1024 scene:
// `from` is where a team shoots, `press` is where the pointer taps its sign.

export const TEAMS = [
  {
    id: "core", name: "CORE", note: "Runs the show", attack: "RALLY", colour: "#1072eb",
    from: [313, 420], press: [374, 340], room: [[232, 277], [500, 318], [400, 543], [95, 500]],
  },
  {
    id: "programming", name: "PROGRAMMING", note: "Leads the code", attack: "REFACTOR", colour: "#2ae29b",
    from: [642, 485], press: [714, 394], room: [[500, 318], [780, 352], [695, 583], [400, 543]],
  },
  {
    id: "ai", name: "AI", note: "Trains the AI", attack: "DEEP LEARN", colour: "#ffd303",
    from: [892, 452], press: [830, 418], room: [[780, 352], [1075, 402], [1005, 625], [695, 583]],
  },
  {
    id: "cyber", name: "CYBER", note: "Keeps us safe", attack: "FIREWALL", colour: "#fd4747",
    from: [1296, 505], press: [1224, 472], room: [[1075, 402], [1412, 440], [1325, 668], [1005, 625]],
  },
  {
    id: "events", name: "EVENTS", note: "Plans the fun", attack: "CROWD RUSH", colour: "#fc7412",
    from: [243, 640], press: [300, 580], room: [[95, 500], [400, 543], [312, 778], [72, 752], [28, 710], [28, 605]],
  },
  {
    id: "media", name: "MEDIA", note: "Frames it all", attack: "FLASH", colour: "#fd2b90",
    from: [490, 722], press: [576, 612], room: [[400, 543], [695, 583], [612, 800], [312, 778]],
  },
  {
    id: "projects", name: "PROJECTS", note: "Ships it all", attack: "SHIP IT", colour: "#8c59f9",
    from: [782, 694], press: [906, 658], room: [[695, 583], [1005, 625], [925, 848], [612, 800]],
  },
  {
    id: "research", name: "RESEARCH", note: "Digs deeper", attack: "DEEP DIVE", colour: "#28b4f0",
    from: [1142, 742], press: [1222, 702], room: [[1005, 625], [1325, 668], [1325, 700], [1255, 850], [1210, 880], [925, 848]],
  },
];

/** The building was drawn at the left edge. This moves it to the middle. */
export const WORLD_X = 38;
for (const team of TEAMS) for (const p of [team.from, team.press, ...team.room]) p[0] += WORLD_X;

export const teamById = Object.fromEntries(TEAMS.map((t) => [t.id, t]));

const centre = (room) => room.reduce(([a, b], [x, y]) => [a + x / room.length, b + y / room.length], [0, 0]);
for (const team of TEAMS) team.centre = centre(team.room);

const inside = (room, x, y) => {
  let hit = false;
  for (let i = 0, j = room.length - 1; i < room.length; j = i++) {
    const [a, b] = room[i], [c, d] = room[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
};

/** The room under a point, or the closest one, so no click is wasted. */
export function teamAt(x, y) {
  return (
    TEAMS.find((t) => inside(t.room, x, y)) ??
    TEAMS.reduce((best, t) => (Math.hypot(t.centre[0] - x, t.centre[1] - y) < Math.hypot(best.centre[0] - x, best.centre[1] - y) ? t : best))
  );
}

/** Bosses come round in this order, a little tougher each time. */
export const BOSSES = ["MERGE CONFLICT", "SEGFAULT", "INFINITE LOOP", "NULL POINTER", "MEMORY LEAK", "RACE CONDITION", "LEGACY CODE", "STACK OVERFLOW"];

export const bossName = (index) => BOSSES[index % BOSSES.length];
export const bossHp = (index) => 5000 + Math.min(index, 10) * 1000;
