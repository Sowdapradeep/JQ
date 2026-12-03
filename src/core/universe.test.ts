import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./testing/test-db";
import type { Db } from "./db";
import { ensureUser, type User } from "./users";
import { createProblem } from "./problems";
import { contribute } from "./contributions";
import { createClan } from "./clans";
import { openRoom } from "./rooms";
import { getLandingStats, getProblemAreaCounts, getUniverseGraph } from "./universe";

let db: Db;
let close: () => Promise<void>;
let priya: User;
let arun: User;

beforeEach(async () => {
  ({ db, close } = await createTestDb());
  priya = await ensureUser(db, { authId: "test|priya", name: "Priya" });
  arun = await ensureUser(db, { authId: "test|arun", name: "Arun" });
});
afterEach(async () => {
  await close();
});

async function post(title: string, tags: string[]): Promise<string> {
  const created = await createProblem(db, priya.id, {
    title,
    description: "The college bus app shows old timings, so students miss the bus every week.",
    whoExperiences: "College students",
    frequency: "weekly",
    impact: "high",
    tags,
  });
  if (!created.ok) throw new Error("setup failed");
  return created.problem.id;
}

const linkSet = (g: Awaited<ReturnType<typeof getUniverseGraph>>) =>
  new Set(g.links.map((l) => `${l.source} ${l.kind} ${l.target}`));

describe("the Problem Universe", () => {
  it("is empty when nothing has been posted", async () => {
    expect(await getUniverseGraph(db)).toEqual({ nodes: [], links: [] });
  });

  it("connects Problems through shared tags, their author, people who face them and Clans working on them", async () => {
    const bus = await post("Bus timings are wrong", ["transport", "college"]);
    const road = await post("Potholes on the main road", ["transport"]);
    await contribute(db, arun.id, bus, { experience: "" });
    const clan = await createClan(db, priya.id, { name: "Bus Fixers" });
    if (!clan.ok) throw new Error("setup failed");
    await openRoom(db, priya.id, clan.clan.id, bus);

    const graph = await getUniverseGraph(db);

    expect(linkSet(graph)).toEqual(
      new Set([
        `person:${priya.id} posted problem:${bus}`,
        `person:${priya.id} posted problem:${road}`,
        `tag:transport tagged problem:${bus}`,
        `tag:transport tagged problem:${road}`,
        `tag:college tagged problem:${bus}`,
        `person:${arun.id} faces problem:${bus}`,
        `clan:${clan.clan.id} working problem:${bus}`,
      ]),
    );

    const node = (id: string) => graph.nodes.find((n) => n.id === id);
    expect(node(`problem:${bus}`)).toMatchObject({ kind: "problem", label: "Bus timings are wrong", href: `/problems/${bus}`, facingCount: 1, degree: 5 });
    expect(node("tag:transport")).toMatchObject({ kind: "tag", label: "#transport", href: null, degree: 2 });
    expect(node(`clan:${clan.clan.id}`)).toMatchObject({ kind: "clan", label: "Bus Fixers", href: "/clans/bus-fixers" });
    expect(node(`person:${arun.id}`)).toMatchObject({ kind: "person", label: "Arun", degree: 1 });
    expect(graph.nodes).toHaveLength(7); // 2 problems, 2 tags, 2 people, 1 clan — each once
  });

  it("only includes the newest Problems up to the limit", async () => {
    await post("Older problem", ["water"]);
    const newer = await post("Newer problem", ["power"]);

    const graph = await getUniverseGraph(db, { limit: 1 });

    expect(graph.nodes.filter((n) => n.kind === "problem").map((n) => n.id)).toEqual([`problem:${newer}`]);
    expect(graph.nodes.some((n) => n.id === "tag:water")).toBe(false);
  });

  it("computes landing stats and problem area counts directly in SQL", async () => {
    const bus = await post("Chennai bus crowding", ["transport"]);
    await contribute(db, arun.id, bus, { experience: "" });
    const clan = await createClan(db, priya.id, { name: "Transit Team" });
    if (!clan.ok) throw new Error("setup failed");
    await createProblem(db, priya.id, {
      title: "Water pipe leak",
      description: "Leaking street main near bus stand.",
      whoExperiences: "Residents",
      frequency: "daily",
      impact: "high",
      tags: ["water"],
      reach: "place",
      country: "IN",
      place: "chennai",
    });

    const stats = await getLandingStats(db);
    expect(stats).toEqual({ problems: 2, facing: 1, clans: 1 });

    const areas = await getProblemAreaCounts(db);
    expect(areas.countries).toEqual([{ value: "IN", label: "India", count: 1 }]);
    expect(areas.places).toEqual([{ value: "chennai", label: "Chennai, India", count: 1 }]);
  });
});
