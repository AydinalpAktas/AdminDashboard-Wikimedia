// Settings that survive a page reload: filter and alert threshold (not the edit history)
import { z } from "zod";
import type { EditFilter } from "./DashboardViewModel";

export const STORAGE_KEY = "wikimedia-dashboard:settings:v1";

export interface Settings {
  filter: EditFilter;
  threshold: number | null;
}

// The part of localStorage we use, so tests can pass a plain in-memory object
export interface SettingsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const schema = z.object({
  filter: z.object({ wiki: z.string().nullable(), type: z.string().nullable() }),
  threshold: z.number().int().nonnegative().nullable(),
});

export const defaultSettings = (): Settings => ({ filter: { wiki: null, type: null }, threshold: null });

// Missing, corrupt or wrong-shaped data gives the defaults, never an exception
export function loadSettings(storage: SettingsStorage | null): Settings {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings();
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : defaultSettings();
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(storage: SettingsStorage | null, settings: Settings): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage full or blocked: the dashboard still works, it just will not remember
  }
}

// localStorage can throw just by being touched (blocked cookies), so look it up safely
export function browserStorage(): SettingsStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
