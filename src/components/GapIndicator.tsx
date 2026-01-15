"use client";

interface GapIndicatorProps {
  currentPercentile: number;
  nextMilestone: {
    percentile: number;
    value: number;
    gap: number;
  } | null;
  prevMilestone: {
    percentile: number;
    value: number;
  } | null;
}

export default function GapIndicator({
  currentPercentile,
  nextMilestone,
  prevMilestone,
}: GapIndicatorProps) {
  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    return `$${value.toLocaleString("en-CA")}`;
  };

  if (currentPercentile >= 99) {
    return (
      <div className="bg-gradient-to-r from-blue-900/50 to-purple-900/50 rounded-lg p-6 border border-blue-500/30">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🏆</span>
          <div>
            <h3 className="text-lg font-semibold text-white">
              Top 1% Achieved!
            </h3>
            <p className="text-gray-400">
              You&apos;re among the wealthiest Canadians in your age group.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!nextMilestone) {
    return null;
  }

  // Calculate progress between milestones
  const prevValue = prevMilestone?.value || 0;
  const progress =
    prevMilestone && nextMilestone
      ? Math.min(
          100,
          ((nextMilestone.value - nextMilestone.gap - prevValue) /
            (nextMilestone.value - prevValue)) *
            100
        )
      : 0;

  return (
    <div className="bg-gray-800/50 rounded-lg p-6 border border-gray-700">
      <h3 className="text-lg font-semibold text-white mb-4">
        Path to {nextMilestone.percentile}th Percentile
      </h3>

      {/* Progress bar */}
      <div className="relative mb-4">
        <div className="flex justify-between text-sm text-gray-400 mb-2">
          <span>{prevMilestone ? `${prevMilestone.percentile}th` : "0th"}</span>
          <span>{nextMilestone.percentile}th</span>
        </div>
        <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>{prevMilestone ? formatCurrency(prevMilestone.value) : "$0"}</span>
          <span>{formatCurrency(nextMilestone.value)}</span>
        </div>
      </div>

      {/* Gap display */}
      <div className="bg-gray-900/50 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-400">Amount needed</p>
            <p className="text-2xl font-bold text-white">
              {formatCurrency(nextMilestone.gap)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-400">To reach</p>
            <p className="text-xl font-semibold text-blue-400">
              {nextMilestone.percentile}th percentile
            </p>
          </div>
        </div>
      </div>

      {/* Motivational note */}
      {nextMilestone.gap < 50000 && (
        <p className="mt-4 text-sm text-green-400">
          💪 You&apos;re close! Less than $50K to the next milestone.
        </p>
      )}
    </div>
  );
}
