"use client";

import { useState } from "react";
import WealthForm from "@/components/WealthForm";
import PercentileGauge from "@/components/PercentileGauge";
import ThresholdsTable from "@/components/ThresholdsTable";
import DistributionChart from "@/components/DistributionChart";
import {
  calculatePercentile,
  calculateOverallPercentile,
  getDataInfo,
  PercentileResult,
} from "@/lib/calculatePercentile";

export default function Home() {
  const [result, setResult] = useState<PercentileResult | null>(null);
  const [overallResult, setOverallResult] = useState<PercentileResult | null>(null);
  const dataInfo = getDataInfo();

  const handleSubmit = (netWorth: number, age: number) => {
    const percentileResult = calculatePercentile(netWorth, age);
    const overallPercentileResult = calculateOverallPercentile(netWorth);
    setResult(percentileResult);
    setOverallResult(overallPercentileResult);
  };

  const handleReset = () => {
    setResult(null);
    setOverallResult(null);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">
            Canadian Wealth Percentile Calculator
          </h1>
          <p className="text-gray-400 text-lg">
            See how your net worth compares to other Canadians in your age group
          </p>
        </header>

        {!result ? (
          /* Input Form */
          <div className="max-w-md mx-auto">
            <div className="bg-gray-800 rounded-xl p-8 shadow-xl">
              <WealthForm onSubmit={handleSubmit} />
            </div>

            {/* Data source info */}
            <p className="mt-6 text-center text-sm text-gray-500">
              Data from Statistics Canada Survey of Financial Security 2023
            </p>
          </div>
        ) : (
          /* Results */
          <div className="space-y-8">
            {/* Reset button */}
            <div className="text-center">
              <button
                onClick={handleReset}
                className="text-blue-400 hover:text-blue-300 text-sm underline"
              >
                ← Calculate again
              </button>
            </div>

            {/* Main percentile displays */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-800 rounded-xl p-8 shadow-xl">
                <PercentileGauge
                  percentile={result.percentile}
                  ageGroupLabel={result.ageGroupLabel}
                />
              </div>
              {overallResult && (
                <div className="bg-gray-800 rounded-xl p-8 shadow-xl">
                  <PercentileGauge
                    percentile={overallResult.percentile}
                    ageGroupLabel={overallResult.ageGroupLabel}
                  />
                </div>
              )}
            </div>

            {/* Distribution chart */}
            <DistributionChart
              ageGroup={result.ageGroup}
              ageGroupLabel={result.ageGroupLabel}
              userNetWorth={result.netWorth}
              median={result.median}
              overallMedian={overallResult?.median ?? result.median}
            />

            {/* Thresholds table */}
            <div className="bg-gray-800 rounded-xl p-6 shadow-xl">
              <h3 className="text-lg font-semibold mb-4">
                Percentile Thresholds
              </h3>
              <ThresholdsTable
                thresholds={result.thresholds}
                overallThresholds={overallResult?.thresholds ?? []}
                userPercentile={result.percentile}
                overallPercentile={overallResult?.percentile ?? 0}
                userNetWorth={result.netWorth}
                ageGroupLabel={result.ageGroupLabel}
              />
            </div>

            {/* Comparison to median */}
            <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
              <h3 className="text-lg font-semibold mb-4">Quick Stats</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-gray-400">Your Net Worth</p>
                  <p className="text-2xl font-bold text-white">
                    ${result.netWorth.toLocaleString("en-CA")}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Median ({result.ageGroupLabel})</p>
                  <p className="text-2xl font-bold text-green-400">
                    ${result.median.toLocaleString("en-CA")}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Median (All Canadians)</p>
                  <p className="text-2xl font-bold text-purple-400">
                    ${overallResult?.median.toLocaleString("en-CA")}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Mean ({result.ageGroupLabel})</p>
                  <p className="text-2xl font-bold text-yellow-400">
                    ${result.mean.toLocaleString("en-CA")}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Mean (All Canadians)</p>
                  <p className="text-2xl font-bold text-yellow-400">
                    ${overallResult?.mean.toLocaleString("en-CA")}
                  </p>
                </div>
              </div>
            </div>

            {/* Methodology note */}
            <div className="bg-gray-800/30 rounded-lg p-4 text-sm text-gray-500">
              <h4 className="font-medium text-gray-400 mb-2">
                About This Calculator
              </h4>
              <ul className="list-disc list-inside space-y-1">
                <li>
                  Percentiles are estimated using a log-normal distribution model
                </li>
                <li>Median values from Survey of Financial Security 2023</li>
                <li>Mean values from StatCan Table 36-10-0660-01 ({dataInfo.dataDate})</li>
                <li>
                  "All Canadians" spans all age groups (under 35 through 65+)
                </li>
                <li>
                  Estimates may be less accurate at extreme values (top 1%)
                </li>
              </ul>
              <p className="mt-2 text-xs">
                Last updated: {new Date(dataInfo.lastUpdated).toLocaleDateString()}
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 text-center text-sm text-gray-600">
          <p>
            Data source:{" "}
            <a
              href="https://www150.statcan.gc.ca/n1/daily-quotidien/241029/dq241029a-eng.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-500 hover:underline"
            >
              Statistics Canada
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
