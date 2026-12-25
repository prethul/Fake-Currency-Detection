import {
  BarChart,
  Bar,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { Scan } from "../../types";
import { useText } from "../../locales";
export default function Chart({ rows }: { rows: Scan[] }) {
  const t = useText(),
    data = Object.values(
      rows.reduce<
        Record<string, { day: string; genuine: number; counterfeit: number }>
      >((groups, r) => {
        const day = new Date(r.date).toLocaleDateString(t("en-GB", "bn-BD"));
        groups[day] ??= { day, genuine: 0, counterfeit: 0 };
        groups[day][r.result]++;
        return groups;
      }, {}),
    ).reverse();
  return (
    <div className="chart">
      <ResponsiveContainer
        width="100%"
        height={205}
        minWidth={0}
        initialDimension={{ width: 320, height: 205 }}
      >
        <BarChart data={data}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="day" tick={{ fill: "var(--muted)", fontSize: 12 }} />
          <YAxis
            allowDecimals={false}
            width={30}
            tick={{ fill: "var(--muted)" }}
          />
          <Tooltip
            cursor={{ fill: "var(--soft)" }}
            contentStyle={{ background: "var(--panel)", borderRadius: 10 }}
          />
          <Bar
            dataKey="genuine"
            name={t("Real Currency", "আসল টাকা")}
            fill="#10b981"
            isAnimationActive={false}
            maxBarSize={55}
          />
          <Bar
            dataKey="counterfeit"
            name={t("Fake Currency", "জাল টাকা")}
            fill="#ef4444"
            isAnimationActive={false}
            maxBarSize={55}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
