"use client";

interface ThresholdsTableProps {
  thresholds: { percentile: number; value: number }[];
  userPercentile: number;
  userNetWorth: number;
}

export default function ThresholdsTable({
  thresholds,
  userPercentile,
  userNetWorth,
}: ThresholdsTableProps) {
  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    return `$${value.toLocaleString("en-CA")}`;
  };

  // Filter to show key percentiles
  const keyPercentiles = [10, 25, 50, 75, 90, 95, 99];
  const displayThresholds = thresholds.filter((t) =>
    keyPercentiles.includes(t.percentile)
  );

  return (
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
            const isAtOrAbove = userPercentile >= threshold.percentile;
            const isClosest =
              Math.abs(threshold.percentile - userPercentile) <= 5;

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
  );
}
