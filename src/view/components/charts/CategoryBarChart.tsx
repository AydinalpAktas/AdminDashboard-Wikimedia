import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CategoryCount } from "../../viewModelInterface";
import { ChartCard } from "./ChartCard";

// Shared horizontal bar chart
export function CategoryBarChart({ title, data }: { title: string; data: readonly CategoryCount[] }) {
  const chartHeight = Math.max(240, data.length * 28 + 40);
  const longestLabel = data.reduce((max, item) => Math.max(max, item.name.length), 0);
  const labelWidth = Math.min(200, Math.max(110, longestLabel * 8 + 16));

  return (
    <ChartCard title={title}>
      <ResponsiveContainer width="100%" height={chartHeight}>
        <BarChart data={[...data]} layout="vertical" margin={{ left: 24 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="name"
            width={labelWidth}
            interval={0}
            tick={{ fontSize: 12 }}
          />
          <Tooltip />
          <Bar dataKey="count" fill="var(--accent)" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
