import { toJS } from "mobx";
import { observer } from "mobx-react-lite";
import { useViewModel } from "../../ViewModelContext";
import { CategoryBarChart } from "./CategoryBarChart";

export const EditTypesChart = observer(function EditTypesChart() {
  const vm = useViewModel();
  return <CategoryBarChart title="Edit types" data={toJS(vm.editTypes)} />;
});
