export type EventFormat = "in_person" | "remote";

export interface TechEvent {
  id: string;
  title: string;
  description: string;
  city: string;
  country: string;
  venue: string;
  format: EventFormat;
  date: string;
  tags: string[];
  sourceName: string;
  sourceUrl: string;
}

export interface SearchQuery {
  city?: string;
  tags: string[];
  format?: EventFormat;
  dateMode?: "upcoming" | "this_week";
  freeText?: string;
}

export interface InboundMessage {
  id: string;
  from: string;
  body: string;
  phoneNumberId: string;
}
