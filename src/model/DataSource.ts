import type { EditRecord } from "./EditRecord";

export type ConnectionStatus = "connecting" | "live" | "error";

// Why an error happened
export type ConnectionError = "unreachable" | "lost" | "simulated";

// Error comes only with "error"
export type StatusCallback = (s: ConnectionStatus, error?: ConnectionError) => void;

// Live and demo sources implement this
export interface DataSource {
  start(onRecord: (r: EditRecord) => void, onStatus: StatusCallback): void;
  stop(): void;
}
