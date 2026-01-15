import wealthData from "./data/wealth-data.json";

export type AgeGroup = "under35" | "35to44" | "45to54" | "55to64" | "65plus" | "overall";

export interface PercentileResult {
  percentile: number;
  ageGroup: AgeGroup;
  ageGroupLabel: string;
  netWorth: number;
  median: number;
  mean: number;
  thresholds: { percentile: number; value: number }[];
  nextMilestone: { percentile: number; value: number; gap: number } | null;
  prevMilestone: { percentile: number; value: number } | null;
}

const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  under35: "Under 35",
  "35to44": "35-44",
  "45to54": "45-54",
  "55to64": "55-64",
  "65plus": "65+",
  overall: "All Canadians",
};

// Get age group from numeric age
export function getAgeGroup(age: number): AgeGroup {
  if (age < 35) return "under35";
  if (age < 45) return "35to44";
  if (age < 55) return "45to54";
  if (age < 65) return "55to64";
  return "65plus";
}

// Inverse normal CDF (probit function) for log-normal calculations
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

// Normal CDF approximation
function normalCDF(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.sqrt(2);

  const t = 1.0 / (1.0 + p * x);
  const y =
    1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

  return 0.5 * (1.0 + sign * y);
}

// Calculate percentile from net worth using log-normal distribution
export function calculatePercentile(
  netWorth: number,
  age: number
): PercentileResult {
  const ageGroup = getAgeGroup(age);
  const ageGroupData = wealthData.ageGroups.find((ag) => ag.key === ageGroup);

  if (!ageGroupData) {
    throw new Error(`Unknown age group: ${ageGroup}`);
  }

  const { median, mean } = ageGroupData;
  const thresholds = wealthData.percentilesByAge[ageGroup] || [];

  // Calculate log-normal parameters
  // mu = ln(median)
  // sigma = sqrt(2 * ln(mean/median)) if mean > median
  const mu = Math.log(median);
  let sigma = 1.1; // default

  if (mean > median) {
    const sigmaSquared = 2 * Math.log(mean / median);
    sigma = Math.sqrt(sigmaSquared);
    sigma = Math.max(0.5, Math.min(2.0, sigma));
  }

  // Calculate percentile using log-normal CDF
  // For log-normal: CDF(x) = normalCDF((ln(x) - mu) / sigma)
  let percentile: number;

  if (netWorth <= 0) {
    percentile = 0;
  } else {
    const z = (Math.log(netWorth) - mu) / sigma;
    percentile = Math.round(normalCDF(z) * 100);
    percentile = Math.max(0, Math.min(100, percentile));
  }

  // Find next milestone (next higher percentile threshold)
  const milestonePercentiles = [25, 50, 75, 90, 95, 99];
  let nextMilestone: PercentileResult["nextMilestone"] = null;
  let prevMilestone: PercentileResult["prevMilestone"] = null;

  for (const mp of milestonePercentiles) {
    const threshold = thresholds.find((t) => t.percentile === mp);
    if (threshold) {
      if (mp > percentile && !nextMilestone) {
        nextMilestone = {
          percentile: mp,
          value: threshold.value,
          gap: threshold.value - netWorth,
        };
      }
      if (mp <= percentile) {
        prevMilestone = {
          percentile: mp,
          value: threshold.value,
        };
      }
    }
  }

  return {
    percentile,
    ageGroup,
    ageGroupLabel: AGE_GROUP_LABELS[ageGroup],
    netWorth,
    median,
    mean,
    thresholds,
    nextMilestone,
    prevMilestone,
  };
}

// Calculate percentile against all Canadians (regardless of age)
export function calculateOverallPercentile(netWorth: number): PercentileResult {
  const median = wealthData.overallMedian;
  const mean = wealthData.overallMean;
  const thresholds = wealthData.percentilesByAge.overall || [];

  const mu = Math.log(median);
  let sigma = 1.1;

  if (mean > median) {
    const sigmaSquared = 2 * Math.log(mean / median);
    sigma = Math.sqrt(sigmaSquared);
    sigma = Math.max(0.5, Math.min(2.0, sigma));
  }

  let percentile: number;
  if (netWorth <= 0) {
    percentile = 0;
  } else {
    const z = (Math.log(netWorth) - mu) / sigma;
    percentile = Math.round(normalCDF(z) * 100);
    percentile = Math.max(0, Math.min(100, percentile));
  }

  const milestonePercentiles = [25, 50, 75, 90, 95, 99];
  let nextMilestone: PercentileResult["nextMilestone"] = null;
  let prevMilestone: PercentileResult["prevMilestone"] = null;

  for (const mp of milestonePercentiles) {
    const threshold = thresholds.find((t) => t.percentile === mp);
    if (threshold) {
      if (mp > percentile && !nextMilestone) {
        nextMilestone = {
          percentile: mp,
          value: threshold.value,
          gap: threshold.value - netWorth,
        };
      }
      if (mp <= percentile) {
        prevMilestone = {
          percentile: mp,
          value: threshold.value,
        };
      }
    }
  }

  return {
    percentile,
    ageGroup: "overall",
    ageGroupLabel: AGE_GROUP_LABELS.overall,
    netWorth,
    median,
    mean,
    thresholds,
    nextMilestone,
    prevMilestone,
  };
}

// Get distribution curve data for charting
export function getDistributionData(
  ageGroup: AgeGroup,
  userNetWorth?: number
): { x: number; y: number; isUser?: boolean }[] {
  let median: number;
  let mean: number;

  if (ageGroup === "overall") {
    median = wealthData.overallMedian;
    mean = wealthData.overallMean;
  } else {
    const ageGroupData = wealthData.ageGroups.find((ag) => ag.key === ageGroup);
    if (!ageGroupData) return [];
    median = ageGroupData.median;
    mean = ageGroupData.mean;
  }
  const mu = Math.log(median);
  let sigma = 1.1;

  if (mean > median) {
    const sigmaSquared = 2 * Math.log(mean / median);
    sigma = Math.sqrt(sigmaSquared);
    sigma = Math.max(0.5, Math.min(2.0, sigma));
  }

  // Generate points for the distribution curve
  // Range from very low to 99th percentile
  const points: { x: number; y: number; isUser?: boolean }[] = [];
  const minX = Math.exp(mu - 3 * sigma);
  const maxX = Math.exp(mu + 2.5 * sigma);

  const numPoints = 100;
  for (let i = 0; i <= numPoints; i++) {
    // Use log scale for x-axis
    const t = i / numPoints;
    const x = minX * Math.pow(maxX / minX, t);

    // Log-normal PDF
    const logX = Math.log(x);
    const exponent = -Math.pow(logX - mu, 2) / (2 * sigma * sigma);
    const y = (1 / (x * sigma * Math.sqrt(2 * Math.PI))) * Math.exp(exponent);

    points.push({ x: Math.round(x), y });
  }

  // Add user's position if provided
  if (userNetWorth && userNetWorth > 0) {
    const logX = Math.log(userNetWorth);
    const exponent = -Math.pow(logX - mu, 2) / (2 * sigma * sigma);
    const y =
      (1 / (userNetWorth * sigma * Math.sqrt(2 * Math.PI))) * Math.exp(exponent);
    points.push({ x: userNetWorth, y, isUser: true });
  }

  return points.sort((a, b) => a.x - b.x);
}

// Export data metadata
export function getDataInfo(): {
  lastUpdated: string;
  dataDate: string;
  source: string;
} {
  return {
    lastUpdated: wealthData.lastUpdated,
    dataDate: wealthData.dataDate,
    source: wealthData.source,
  };
}

// Get all age groups with their median values
export function getAllAgeGroups(): {
  key: AgeGroup;
  label: string;
  median: number;
  mean: number;
}[] {
  return wealthData.ageGroups.map((ag) => ({
    key: ag.key as AgeGroup,
    label: AGE_GROUP_LABELS[ag.key as AgeGroup],
    median: ag.median,
    mean: ag.mean,
  }));
}
