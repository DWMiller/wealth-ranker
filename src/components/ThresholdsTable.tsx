"use client";

import { useState } from "react";

interface ThresholdsTableProps {
  thresholds: { percentile: number; value: number }[];
  overallThresholds: { percentile: number; value: number }[];
  userPercentile: number;
  overallPercentile: number;
  userNetWorth: number;
  ageGroupLabel: string;
}

export default function ThresholdsTable({
  thresholds,
  overallThresholds,
  userPercentile,
  overallPercentile,
  userNetWorth,
  ageGroupLabel,
}: ThresholdsTableProps) {
  const [showOverall, setShowOverall] = useState(false);

  const activeThresholds = showOverall ? overallThresholds : thresholds;
  const activePercentile = showOverall ? overallPercentile : userPercentile;
  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    return `$${value.toLocaleString("en-CA")}`;
  };

  // Filter to show key percentiles
  const keyPercentiles = [10, 25, 50, 75, 90, 95, 99];
  const displayThresholds = activeThresholds.filter((t) =>
    keyPercentiles.includes(t.percentile)
  );

  // Find the closest threshold to user's percentile
  const closestPercentile = displayThresholds.reduce((closest, t) => {
    const currentDiff = Math.abs(t.percentile - activePercentile);
    const closestDiff = Math.abs(closest - activePercentile);
    return currentDiff < closestDiff ? t.percentile : closest;
  }, displayThresholds[0]?.percentile ?? 0);

  return (
    <div>
      {/* Toggle */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setShowOverall(false)}
          className={`px-3 py-1 rounded text-sm ${
            !showOverall
              ? "bg-blue-600 text-white"
              : "bg-gray-700 text-gray-400 hover:bg-gray-600"
          }`}
        >
          {ageGroupLabel}
        </button>
        <button
          onClick={() => setShowOverall(true)}
          className={`px-3 py-1 rounded text-sm ${
            showOverall
              ? "bg-blue-600 text-white"
              : "bg-gray-700 text-gray-400 hover:bg-gray-600"
          }`}
        >
          All Canadians
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-700">
      <table className="w-full">
        <thead>
          <tr className="bg-gray-800">
            <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">
              Percentile
            </th>
            <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">
              Net Worth Threshold
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-700">
          {displayThresholds.map((threshold) => {
            const isAtOrAbove = activePercentile >= threshold.percentile;
            const isClosest = threshold.percentile === closestPercentile;

            return (
              <tr
                key={threshold.percentile}
                className={`
                  ${isClosest ? "bg-blue-900/30" : ""}
                  ${isAtOrAbove ? "text-white" : "text-gray-500"}
                `}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-medium ${isAtOrAbove ? "text-green-400" : ""}`}
                    >
                      {threshold.percentile}th
                    </span>
                    {isAtOrAbove && (
                      <span className="text-green-500 text-xs">✓</span>
                    )}
                    {isClosest && (
                      <span className="text-blue-400 text-xs ml-1">← You</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  {formatCurrency(threshold.value)}
                </td>
              </tr>
            );
          })}
          {/* User's row */}
          <tr className="bg-blue-600/20 border-t-2 border-blue-500">
            <td className="px-4 py-3">
              <span className="font-bold text-blue-400">Your Position</span>
            </td>
            <td className="px-4 py-3 text-right font-mono font-bold text-blue-400">
              {formatCurrency(userNetWorth)}
            </td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>
  );
}
