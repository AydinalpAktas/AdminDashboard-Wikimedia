import { z } from "zod";
import type { EditRecord } from "./EditRecord";

// Raw recentchange event shape
const RawEvent = z.object({
  wiki: z.string().min(1),
  type: z.string().min(1),
  bot: z.boolean(),
  title: z.string(),
  user: z.string(),
  timestamp: z.number().int().nonnegative(),
  meta: z.object({ domain: z.string().optional() }).optional(),
});

// Returns null on bad input
export function parseEditRecord(raw: unknown): EditRecord | null {
  const result = RawEvent.safeParse(raw);
  if (!result.success) return null;

  const { wiki, type, bot, title, user, timestamp, meta } = result.data;
  // Skip Wikimedia test events
  if (meta?.domain === "canary") return null;

  return { wiki, type, bot, title, user, timestamp };
}
