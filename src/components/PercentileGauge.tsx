"use client";

interface PercentileGaugeProps {
  percentile: number;
  ageGroupLabel: string;
}

export default function PercentileGauge({
  percentile,
  ageGroupLabel,
}: PercentileGaugeProps) {
  // Calculate the rotation for the gauge needle
  // 0% = -90deg, 100% = 90deg
  const rotation = (percentile / 100) * 180 - 90;

  // Color based on percentile
  const getColor = (p: number) => {
    if (p < 25) return "#ef4444"; // red
    if (p < 50) return "#f97316"; // orange
    if (p < 75) return "#eab308"; // yellow
    if (p < 90) return "#22c55e"; // green
    return "#3b82f6"; // blue
  };

  const color = getColor(percentile);

  return (
    <div className="text-center">
      <div className="relative inline-block">
        {/* Gauge background */}
        <svg width="280" height="160" viewBox="0 0 280 160">
          {/* Background arc segments */}
          <path
            d="M 20 140 A 120 120 0 0 1 68 48"
            fill="none"
            stroke="#ef4444"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d="M 68 48 A 120 120 0 0 1 140 20"
            fill="none"
            stroke="#f97316"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d="M 140 20 A 120 120 0 0 1 212 48"
            fill="none"
            stroke="#eab308"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d="M 212 48 A 120 120 0 0 1 260 140"
            fill="none"
            stroke="#22c55e"
            strokeWidth="20"
            strokeLinecap="round"
          />

          {/* Needle */}
          <g transform={`rotate(${rotation}, 140, 140)`}>
            <line
              x1="140"
              y1="140"
              x2="140"
              y2="40"
              stroke={color}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="140" cy="140" r="10" fill={color} />
          </g>

          {/* Labels */}
          <text x="20" y="155" fill="#9ca3af" fontSize="12">
            0%
          </text>
          <text x="250" y="155" fill="#9ca3af" fontSize="12">
            100%
          </text>
        </svg>
      </div>

      {/* Percentile display */}
      <div className="mt-4">
        <div className="text-6xl font-bold" style={{ color }}>
          {percentile}
          <span className="text-3xl">th</span>
        </div>
        <div className="text-xl text-gray-400 mt-2">
          {ageGroupLabel === "All Canadians"
            ? "percentile among all Canadians"
            : `percentile for ages ${ageGroupLabel}`}
        </div>
      </div>

      {/* Description */}
      <p className="mt-4 text-gray-500 text-sm max-w-md mx-auto">
        {percentile >= 50
          ? `You have more wealth than ${percentile}% of ${ageGroupLabel === "All Canadians" ? "Canadians" : "Canadians in your age group"}.`
          : `${100 - percentile}% of ${ageGroupLabel === "All Canadians" ? "Canadians" : "Canadians in your age group"} have more wealth than you.`}
      </p>
    </div>
  );
}
