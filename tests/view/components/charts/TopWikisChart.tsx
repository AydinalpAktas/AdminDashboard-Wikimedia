import { toJS } from "mobx";
import { observer } from "mobx-react-lite";
import { useViewModel } from "../../ViewModelContext";
import { CategoryBarChart } from "./CategoryBarChart";

export const TopWikisChart = observer(function TopWikisChart() {
  const vm = useViewModel();
  return <CategoryBarChart title="Most active wikis" data={toJS(vm.topWikis)} />;
});
