import { observer } from "mobx-react-lite";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useViewModel } from "../../ViewModelContext";
import { ChartCard } from "./ChartCard";

const COLORS = ["var(--accent)", "var(--muted)"];

export const BotVsHumanChart = observer(function BotVsHumanChart() {
  const { botVsHuman } = useViewModel();
  const data = [
    { name: "Human", value: botVsHuman.human },
    { name: "Bot", value: botVsHuman.bot },
  ];
  return (
    <ChartCard title="Bot vs. human">
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={d.name} fill={COLORS[i]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  );
});
