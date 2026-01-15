"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { getDistributionData, AgeGroup } from "@/lib/calculatePercentile";

interface DistributionChartProps {
  ageGroup: AgeGroup;
  ageGroupLabel: string;
  userNetWorth: number;
  median: number;
  overallMedian: number;
}

export default function DistributionChart({
  ageGroup,
  ageGroupLabel,
  userNetWorth,
  median,
  overallMedian,
}: DistributionChartProps) {
  const data = getDistributionData(ageGroup, userNetWorth);

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  // Find the user point
  const userPoint = data.find((d) => d.isUser);

  return (
    <div className="bg-gray-800/50 rounded-lg p-6 border border-gray-700">
      <h3 className="text-lg font-semibold text-white mb-4">
        Wealth Distribution
      </h3>
      <p className="text-sm text-gray-400 mb-4">
        Distribution of net worth for your age group. The curve shows where most
        people fall.
      </p>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 30, right: 30, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="x"
              tickFormatter={formatCurrency}
              stroke="#6b7280"
              fontSize={12}
              scale="log"
              domain={["auto", "auto"]}
              type="number"
            />
            <YAxis hide />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const value = payload[0].payload.x;
                return (
                  <div className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2">
                    <p className="text-white font-medium">{formatCurrency(value)}</p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="y"
              stroke="#3b82f6"
              fillOpacity={1}
              fill="url(#colorArea)"
            />
            {/* Age group median line */}
            <ReferenceLine
              x={median}
              stroke="#22c55e"
              strokeDasharray="5 5"
            />
            {/* Overall median line */}
            <ReferenceLine
              x={overallMedian}
              stroke="#a855f7"
              strokeDasharray="5 5"
            />
            {/* User position line */}
            {userPoint && (
              <ReferenceLine
                x={userNetWorth}
                stroke="#f97316"
                strokeWidth={2}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-4 mt-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded" />
          <span className="text-gray-400">{ageGroupLabel} Median ({formatCurrency(median)})</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-purple-500 rounded" />
          <span className="text-gray-400">All Canadians ({formatCurrency(overallMedian)})</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-orange-500 rounded" />
          <span className="text-gray-400">You ({formatCurrency(userNetWorth)})</span>
        </div>
      </div>
    </div>
  );
}
