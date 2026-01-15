import * as fs from "fs";
import * as path from "path";
import Papa from "papaparse";

const STATCAN_API_BASE =
  "https://www150.statcan.gc.ca/t1/wds/rest/getFullTableDownloadCSV";

// Table 36-10-0660-01: Distributions of household economic accounts, wealth
// This table has AVERAGE (mean) net worth values - not medians
const WEALTH_TABLE_PID = "36100660";

// Age groups we care about
const AGE_GROUPS = [
  { key: "under35", label: "Under 35", statcanLabel: "Less than 35 years" },
  { key: "35to44", label: "35-44", statcanLabel: "35 to 44 years" },
  { key: "45to54", label: "45-54", statcanLabel: "45 to 54 years" },
  { key: "55to64", label: "55-64", statcanLabel: "55 to 64 years" },
  { key: "65plus", label: "65+", statcanLabel: "65 years and over" },
];

// Known median values from Survey of Financial Security 2023
// Source: https://www150.statcan.gc.ca/n1/daily-quotidien/241029/t001a-eng.htm
const SFS_2023_MEDIANS: Record<string, number> = {
  under35: 159100,
  "35to44": 409300,
  "45to54": 675800,
  "55to64": 873400,
  "65plus": 738900,
  overall: 519700,
};

interface WealthDataRow {
  REF_DATE: string;
  GEO: string;
  Characteristics: string;
  Statistics: string;
  VALUE: string;
}

interface AgeGroupData {
  key: string;
  label: string;
  median: number;
  mean: number;
}

interface WealthData {
  lastUpdated: string;
  dataDate: string;
  source: string;
  ageGroups: AgeGroupData[];
  overallMedian: number;
  overallMean: number;
  // Estimated percentile thresholds for each age group
  percentilesByAge: Record<string, { percentile: number; value: number }[]>;
}

async function fetchTableDownloadUrl(pid: string): Promise<string> {
  const url = `${STATCAN_API_BASE}/${pid}/en`;
  console.log(`Fetching download URL from: ${url}`);

  const response = await fetch(url);
  const data = await response.json();

  if (data.status !== "SUCCESS") {
    throw new Error(`Failed to get download URL: ${JSON.stringify(data)}`);
  }

  return data.object;
}

async function downloadAndExtractCSV(zipUrl: string): Promise<string> {
  console.log(`Downloading ZIP from: ${zipUrl}`);

  const response = await fetch(zipUrl);
  const arrayBuffer = await response.arrayBuffer();

  const AdmZip = (await import("adm-zip")).default;
  const zip = new AdmZip(Buffer.from(arrayBuffer));
  const entries = zip.getEntries();

  const dataEntry = entries.find(
    (e) => e.entryName.endsWith(".csv") && !e.entryName.includes("MetaData")
  );

  if (!dataEntry) {
    throw new Error("Could not find data CSV in ZIP");
  }

  console.log(`Extracting: ${dataEntry.entryName}`);
  return dataEntry.getData().toString("utf8");
}

function parseCSV(csvContent: string): WealthDataRow[] {
  const result = Papa.parse<WealthDataRow>(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  if (result.errors.length > 0) {
    console.warn("CSV parse warnings:", result.errors.slice(0, 3));
  }

  return result.data;
}

function extractWealthData(rows: WealthDataRow[]): WealthData {
  // Filter to Canada only and most recent date
  const canadaRows = rows.filter((r) => r.GEO === "Canada");

  const dates = [...new Set(canadaRows.map((r) => r.REF_DATE))].sort();
  const latestDate = dates[dates.length - 1];
  console.log(`Latest data date: ${latestDate}`);

  const latestRows = canadaRows.filter((r) => r.REF_DATE === latestDate);

  // Helper to get column values
  const getStatistic = (row: WealthDataRow) =>
    (row as Record<string, string>)["Statistics"];
  const getWealth = (row: WealthDataRow) =>
    (row as Record<string, string>)["Wealth"];
  const getScalar = (row: WealthDataRow) =>
    (row as Record<string, string>)["SCALAR_FACTOR"];

  // Extract MEAN (average) net worth by age group from StatCan API
  // We use SFS 2023 medians as our baseline for percentile calculations
  const ageGroups: AgeGroupData[] = [];

  for (const ag of AGE_GROUPS) {
    const meanRow = latestRows.find(
      (r) =>
        r.Characteristics === ag.statcanLabel &&
        getStatistic(r) === "Value per household" &&
        getWealth(r) === "Net worth (wealth)"
    );

    const mean =
      meanRow && meanRow.VALUE ? parseFloat(meanRow.VALUE) : 0;
    const median = SFS_2023_MEDIANS[ag.key] || 0;

    ageGroups.push({
      key: ag.key,
      label: ag.label,
      median,
      mean,
    });

    console.log(`${ag.label}: median=$${median.toLocaleString()}, mean=$${mean.toLocaleString()}`);
  }

  // Overall values
  const overallMeanRow = latestRows.find(
    (r) =>
      r.Characteristics === "All households" &&
      getStatistic(r) === "Value per household" &&
      getWealth(r) === "Net worth (wealth)"
  );

  const overallMean =
    overallMeanRow && overallMeanRow.VALUE
      ? parseFloat(overallMeanRow.VALUE)
      : 0;
  const overallMedian = SFS_2023_MEDIANS.overall;

  // Calculate percentile thresholds for each age group using log-normal distribution
  const percentilesByAge: Record<string, { percentile: number; value: number }[]> = {};

  for (const ag of ageGroups) {
    percentilesByAge[ag.key] = estimatePercentileThresholds(ag.median, ag.mean);
  }

  // Also add overall percentiles
  percentilesByAge.overall = estimatePercentileThresholds(overallMedian, overallMean);

  return {
    lastUpdated: new Date().toISOString(),
    dataDate: latestDate,
    source: "Statistics Canada Survey of Financial Security 2023 (medians) + Table 36-10-0660-01 (means)",
    ageGroups,
    overallMedian,
    overallMean,
    percentilesByAge,
  };
}

function estimatePercentileThresholds(
  median: number,
  mean: number
): { percentile: number; value: number }[] {
  // For log-normal distribution:
  // median = exp(mu)
  // mean = exp(mu + sigma^2/2)
  // Therefore: sigma^2 = 2 * ln(mean/median)

  // If we only have median (mean is 0 or missing), use default sigma
  let sigma = 1.1; // Default shape parameter

  if (mean > 0 && median > 0 && mean > median) {
    const sigmaSquared = 2 * Math.log(mean / median);
    sigma = Math.sqrt(sigmaSquared);
    // Clamp sigma to reasonable range
    sigma = Math.max(0.5, Math.min(2.0, sigma));
  }

  const mu = Math.log(median);

  const percentiles = [1, 5, 10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 95, 99];

  return percentiles.map((p) => {
    const z = inverseNormalCDF(p / 100);
    const value = Math.exp(mu + sigma * z);
    return { percentile: p, value: Math.round(value) };
  });
}

// Approximation of inverse normal CDF (probit function)
function inverseNormalCDF(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;

  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.383577518672690e2, -3.066479806614716e1, 2.506628277459239e0,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838e0,
    -2.549732539343734e0, 4.374664141464968e0, 2.938163982698783e0,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996e0,
    3.754408661907416e0,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  let q: number, r: number;

  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  } else if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) *
        q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return (
      -(
        (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
      )
    );
  }
}

async function main() {
  try {
    console.log("Starting StatCan data update...\n");

    const zipUrl = await fetchTableDownloadUrl(WEALTH_TABLE_PID);
    const csvContent = await downloadAndExtractCSV(zipUrl);
    const rows = parseCSV(csvContent);
    console.log(`Parsed ${rows.length} rows\n`);

    const wealthData = extractWealthData(rows);

    const outputPath = path.join(__dirname, "../src/lib/data/wealth-data.json");
    fs.writeFileSync(outputPath, JSON.stringify(wealthData, null, 2));
    console.log(`\nData written to: ${outputPath}`);

    console.log("\n=== Data Summary ===");
    console.log(`Data date: ${wealthData.dataDate}`);
    console.log(`Overall: median=$${wealthData.overallMedian.toLocaleString()}, mean=$${wealthData.overallMean.toLocaleString()}`);
    console.log("\nBy age group (median / mean):");
    for (const ag of wealthData.ageGroups) {
      console.log(`  ${ag.label}: $${ag.median.toLocaleString()} / $${ag.mean.toLocaleString()}`);
    }

    console.log("\nSample percentile thresholds (Under 35):");
    const under35 = wealthData.percentilesByAge.under35;
    for (const t of under35.filter((t) => [25, 50, 75, 90, 99].includes(t.percentile))) {
      console.log(`  ${t.percentile}th: $${t.value.toLocaleString()}`);
    }
  } catch (error) {
    console.error("Error updating data:", error);
    process.exit(1);
  }
}

main();
