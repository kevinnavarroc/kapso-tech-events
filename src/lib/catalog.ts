import { readFileSync } from "node:fs";
import type { TechEvent } from "../types.js";

export function loadSeedCatalog(): TechEvent[] {
  const fileUrl = new URL("../../data/events.seed.json", import.meta.url);
  const contents = readFileSync(fileUrl, "utf8");
  const seedEvents = JSON.parse(contents) as TechEvent[];
  return [...seedEvents].sort((a, b) => a.date.localeCompare(b.date));
}
