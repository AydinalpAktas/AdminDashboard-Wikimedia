import { observer } from "mobx-react-lite";
import { useViewModel } from "../ViewModelContext";

export const ControlsBar = observer(function ControlsBar() {
  const vm = useViewModel();
  return (
    <div className="controls">
      <button type="button" onClick={() => (vm.isPaused ? vm.resume() : vm.pause())}>
        {vm.isPaused ? "Resume" : "Pause"}
      </button>
      <label>
        <input type="checkbox" checked={vm.isDemo} onChange={(e) => vm.useDemo(e.target.checked)} />
        Demo data
      </label>
    </div>
  );
});
