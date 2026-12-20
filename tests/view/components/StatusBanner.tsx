import { observer } from "mobx-react-lite";
import { useViewModel } from "../ViewModelContext";

const LABELS = { connecting: "Connecting…", live: "Live", error: "Connection lost" } as const;

export const StatusBanner = observer(function StatusBanner() {
  const vm = useViewModel();
  return (
    <div className={`status status--${vm.status}`} role="status">
      <span>{LABELS[vm.status]}</span>
      {vm.isDemo && <span className="badge badge--demo">Demo mode: generated data, not live</span>}
      {vm.isPaused && <span className="badge">Paused</span>}
      {vm.status === "error" && (
        <button type="button" onClick={() => vm.retry()}>
          Retry
        </button>
      )}
    </div>
  );
});
