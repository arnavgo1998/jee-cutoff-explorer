import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { formatRank } from '../../utils/indianFormat';
import { useQueryStore } from '../../store/queryStore';

interface Props {
  data: { year: number; cr: number; or: number }[];
  studentRank?: number;
}

export function TrendChart({ data, studentRank }: Props) {
  const { query } = useQueryStore();
  const rank = studentRank || query.rank;

  if (!data || data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-muted text-sm">
        No historical data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <XAxis
          dataKey="year"
          tick={{ fill: '#8888a0', fontSize: 11 }}
          axisLine={{ stroke: '#2e2e3e' }}
          tickLine={false}
        />
        <YAxis
          reversed
          tick={{ fill: '#8888a0', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
        />
        <Tooltip
          contentStyle={{ background: '#1a1a22', border: '1px solid #2e2e3e', borderRadius: 8 }}
          labelStyle={{ color: '#e8e8f0', fontWeight: 600 }}
          formatter={(value) => [formatRank(Number(value)), 'Closing Rank']}
        />
        {rank > 0 && (
          <ReferenceLine
            y={rank}
            stroke="#6366f1"
            strokeDasharray="4 4"
            label={{ value: 'Your rank', fill: '#6366f1', fontSize: 10, position: 'right' }}
          />
        )}
        <Line
          type="monotone"
          dataKey="cr"
          stroke="#6366f1"
          strokeWidth={2}
          dot={{ fill: '#6366f1', r: 4, strokeWidth: 0 }}
          activeDot={{ r: 6, fill: '#818cf8' }}
        />
        <Line
          type="monotone"
          dataKey="or"
          stroke="#2e2e3e"
          strokeWidth={1.5}
          strokeDasharray="3 3"
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
