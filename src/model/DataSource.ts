import type { EditRecord } from "./EditRecord";

export type ConnectionStatus = "connecting" | "live" | "error";

// Live and demo sources implement this
export interface DataSource {
  start(onRecord: (r: EditRecord) => void, onStatus: (s: ConnectionStatus) => void): void;
  stop(): void;
}
