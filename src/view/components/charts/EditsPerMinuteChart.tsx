import { toJS } from "mobx";
import { observer } from "mobx-react-lite";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useViewModel } from "../../ViewModelContext";
import { ChartCard } from "./ChartCard";

export const EditsPerMinuteChart = observer(function EditsPerMinuteChart() {
  const vm = useViewModel();
  return (
    <ChartCard title="Edits per minute">
      <ResponsiveContainer width="100%" height={240}>
        {/* Recharts freezes data, pass copy */}
        <LineChart data={toJS(vm.editsPerMinute)}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="minute" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          {vm.threshold !== null && <ReferenceLine y={vm.threshold} stroke="var(--alert)" strokeDasharray="4 4" />}
          <Line type="monotone" dataKey="count" stroke="var(--accent)" dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
});
