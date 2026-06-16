import type { SearchQuery, TechEvent } from "../types.js";

const KNOWN_CITIES = ["lima", "arequipa", "cusco", "remote", "online"];
const TAG_ALIASES: Record<string, string> = {
  ia: "ai",
  ai: "ai",
  agents: "agents",
  agentic: "agents",
  founders: "founders",
  startup: "startup",
  python: "python",
  js: "javascript",
  javascript: "javascript",
  react: "react",
  frontend: "frontend",
  web: "web",
  backend: "backend",
  android: "android",
  firebase: "firebase",
  cloud: "cloud",
  devops: "devops",
  sre: "sre",
  data: "data",
  ml: "ml"
};

export function parseSearchQuery(message: string): SearchQuery {
  const normalized = message.trim().toLowerCase();
  const tokens = normalized.split(/\s+/).filter(Boolean);

  const cityToken = tokens.find((token) => KNOWN_CITIES.includes(token));
  const tags = tokens
    .map((token) => TAG_ALIASES[token])
    .filter((token): token is string => Boolean(token));

  const format =
    tokens.includes("remoto") || tokens.includes("remote") || tokens.includes("online")
      ? "remote"
      : undefined;

  const dateMode =
    normalized.includes("esta semana") || normalized.includes("this week")
      ? "this_week"
      : "upcoming";

  return {
    city: cityToken ? capitalize(cityToken) : undefined,
    tags: [...new Set(tags)],
    format,
    dateMode,
    freeText: normalized
  };
}

export function searchEvents(events: TechEvent[], query: SearchQuery, now = new Date()): TechEvent[] {
  const endOfWeek = new Date(now);
  endOfWeek.setDate(now.getDate() + 7);

  return events
    .filter((event) => new Date(event.date) >= now)
    .filter((event) => !query.city || event.city.toLowerCase() === query.city.toLowerCase())
    .filter((event) => !query.format || event.format === query.format)
    .filter((event) => {
      if (query.dateMode !== "this_week") {
        return true;
      }

      const eventDate = new Date(event.date);
      return eventDate <= endOfWeek;
    })
    .map((event) => ({
      event,
      score: scoreEvent(event, query)
    }))
    .filter(({ score }) => score > 0 || !query.tags.length)
    .sort((left, right) => right.score - left.score || left.event.date.localeCompare(right.event.date))
    .map(({ event }) => event);
}

export function formatSearchReply(events: TechEvent[], query: SearchQuery): string {
  if (!events.length) {
    return [
      "No encontre eventos con ese filtro.",
      "Prueba algo como:",
      "- eventos ai lima",
      "- python esta semana",
      "- remoto devops",
      "- frontend lima"
    ].join("\n");
  }

  const header = buildHeader(query);
  const lines = events.slice(0, 5).map((event, index) => {
    const date = new Date(event.date).toLocaleString("es-PE", {
      dateStyle: "short",
      timeStyle: "short"
    });

    return [
      `${index + 1}. ${event.title}`,
      `${date} · ${event.city} · ${event.venue}`,
      `${event.sourceName}: ${event.sourceUrl}`
    ].join("\n");
  });

  return [header, ...lines].join("\n\n");
}

function scoreEvent(event: TechEvent, query: SearchQuery): number {
  let score = 0;

  for (const tag of query.tags) {
    if (event.tags.includes(tag)) {
      score += 3;
    }
  }

  const haystack = `${event.title} ${event.description} ${event.tags.join(" ")}`.toLowerCase();

  if (query.freeText) {
    for (const token of query.freeText.split(/\s+/)) {
      if (token.length < 3) {
        continue;
      }

      if (haystack.includes(token)) {
        score += 1;
      }
    }
  }

  if (!query.tags.length && !query.city && !query.format) {
    score += 1;
  }

  return score;
}

function buildHeader(query: SearchQuery): string {
  const parts = ["Eventos tech encontrados"];

  if (query.city) {
    parts.push(`en ${query.city}`);
  }

  if (query.format === "remote") {
    parts.push("remotos");
  }

  if (query.dateMode === "this_week") {
    parts.push("esta semana");
  }

  return `${parts.join(" ")}:`;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
