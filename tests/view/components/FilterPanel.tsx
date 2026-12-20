import { observer } from "mobx-react-lite";
import { useViewModel } from "../ViewModelContext";

const ALL = "";

export const FilterPanel = observer(function FilterPanel() {
  const vm = useViewModel();
  const { filter } = vm;
  return (
    <fieldset className="filters">
      <legend>Filter</legend>
      <label>
        Wiki{" "}
        <select
          value={filter.wiki ?? ALL}
          onChange={(e) => vm.setFilter({ ...filter, wiki: e.target.value || null })}
        >
          <option value={ALL}>All wikis</option>
          {vm.topWikis.map((w) => (
            <option key={w.name} value={w.name}>
              {w.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Edit type{" "}
        <select
          value={filter.type ?? ALL}
          onChange={(e) => vm.setFilter({ ...filter, type: e.target.value || null })}
        >
          <option value={ALL}>All types</option>
          {vm.editTypes.map((t) => (
            <option key={t.name} value={t.name}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
    </fieldset>
  );
});
