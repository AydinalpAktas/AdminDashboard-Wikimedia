import { useState, type FormEvent } from "react";
import { observer } from "mobx-react-lite";
import { useViewModel } from "../ViewModelContext";

// ViewModel validates the input
export const ThresholdForm = observer(function ThresholdForm() {
  const vm = useViewModel();
  const [text, setText] = useState(vm.threshold?.toString() ?? "");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    vm.setThreshold(text);
  };

  return (
    <form className="threshold" onSubmit={submit} noValidate>
      <label>
        Alert when edits/min exceed{" "}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={vm.thresholdError !== null}
          aria-describedby="threshold-error"
          inputMode="numeric"
        />
      </label>
      <button type="submit">Set</button>
      {vm.thresholdError && (
        <p id="threshold-error" className="error" role="alert">
          {vm.thresholdError}
        </p>
      )}
      {vm.alertActive && (
        <p className="alert" role="alert">
          Edit rate is above {vm.threshold} per minute.
        </p>
      )}
    </form>
  );
});
