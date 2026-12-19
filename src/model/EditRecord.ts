// One validated edit event
export interface EditRecord {
  wiki: string; // e.g. "enwiki"
  type: string; // "edit" | "new" | "log" | "categorize" ...
  bot: boolean;
  title: string;
  user: string;
  timestamp: number; // unix seconds
}
