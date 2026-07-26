import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(SCRIPT_DIR, "..");
const CSV_DIR = path.join(PROJECT_DIR, "data", "csv");
const SEED = 20260726;
const AS_OF_MONTH = "2026-06-01";
const AS_OF_DATE = "2026-06-30";
const FORECAST_START_MONTH = "2026-07-01";
const FORECAST_END_MONTH = "2027-12-01";

function mulberry32(seed) {
  return function random() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(SEED);

function normal(mean = 0, stdDev = 1) {
  const u = Math.max(random(), 1e-12);
  const v = Math.max(random(), 1e-12);
  return mean + stdDev * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function round(value, decimals = 2) {
  const scale = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * scale) / scale;
}

function monthSerial(month) {
  const [year, monthNumber] = month.slice(0, 7).split("-").map(Number);
  return year * 12 + monthNumber - 1;
}

function monthFromSerial(serial) {
  const year = Math.floor(serial / 12);
  const monthNumber = (serial % 12) + 1;
  return `${year}-${String(monthNumber).padStart(2, "0")}-01`;
}

function addMonths(month, count) {
  return monthFromSerial(monthSerial(month) + count);
}

function monthsBetween(start, end) {
  const result = [];
  for (let serial = monthSerial(start); serial <= monthSerial(end); serial += 1) {
    result.push(monthFromSerial(serial));
  }
  return result;
}

function yearOf(month) {
  return Number(month.slice(0, 4));
}

function monthNumber(month) {
  return Number(month.slice(5, 7));
}

function quarterOf(month) {
  return `Q${Math.ceil(monthNumber(month) / 3)}`;
}

function csvEscape(value) {
  if (value === null || value === undefined) return "";
  const stringValue = String(value);
  if (/[",\n]/.test(stringValue)) return `"${stringValue.replaceAll('"', '""')}"`;
  return stringValue;
}

async function writeCsv(fileName, rows, columns) {
  const lines = [columns.join(",")];
  for (const row of rows) {
    lines.push(columns.map((column) => csvEscape(row[column])).join(","));
  }
  await fs.writeFile(path.join(CSV_DIR, fileName), `${lines.join("\n")}\n`, "utf8");
}

function distribute(total, items, weightKey) {
  const denominator = items.reduce((sum, item) => sum + item[weightKey], 0);
  let allocated = 0;
  return items.map((item, index) => {
    const amount = index === items.length - 1 ? total - allocated : round((total * item[weightKey]) / denominator, 2);
    allocated += amount;
    return { ...item, amount: round(amount, 2) };
  });
}

function seasonalFactor(month) {
  const factors = {
    1: 0.94,
    2: 0.96,
    3: 1.00,
    4: 0.98,
    5: 1.02,
    6: 1.00,
    7: 0.99,
    8: 1.01,
    9: 1.04,
    10: 1.06,
    11: 1.08,
    12: 0.92,
  };
  return factors[monthNumber(month)];
}

const regions = [
  {
    region_id: "R01",
    region_name: "US West",
    primary_hub: "San Francisco CA",
    country: "United States",
    currency: "USD",
    salary_index: 1.16,
    revenue_weight: 0.3,
  },
  {
    region_id: "R02",
    region_name: "US Central",
    primary_hub: "Austin TX",
    country: "United States",
    currency: "USD",
    salary_index: 0.96,
    revenue_weight: 0.24,
  },
  {
    region_id: "R03",
    region_name: "US East",
    primary_hub: "New York NY",
    country: "United States",
    currency: "USD",
    salary_index: 1.1,
    revenue_weight: 0.34,
  },
  {
    region_id: "R04",
    region_name: "Canada",
    primary_hub: "Toronto ON",
    country: "Canada",
    currency: "CAD",
    salary_index: 0.82,
    revenue_weight: 0.12,
  },
];

const segments = [
  {
    segment: "Enterprise",
    segment_sort: 1,
    average_acv_band: "$250k+",
    planning_motion: "Named-account GTM and multi-year expansions",
  },
  {
    segment: "Mid-Market",
    segment_sort: 2,
    average_acv_band: "$50k-$250k",
    planning_motion: "Regional account executives and partner-sourced opportunities",
  },
  {
    segment: "SMB",
    segment_sort: 3,
    average_acv_band: "<$50k",
    planning_motion: "Inside-sales and product-led conversion",
  },
];

const departments = [
  ["D00", "Revenue Operations", "Revenue", "CC-000", "Chief Revenue Officer"],
  ["D01", "Cloud Operations", "Cost of Revenue", "CC-100", "VP Cloud Operations"],
  ["D02", "Customer Support", "Cost of Revenue", "CC-110", "VP Customer Success"],
  ["D03", "Professional Services", "Cost of Revenue", "CC-120", "VP Professional Services"],
  ["D04", "Sales", "Sales & Marketing", "CC-200", "Chief Revenue Officer"],
  ["D05", "Marketing", "Sales & Marketing", "CC-210", "Chief Marketing Officer"],
  ["D06", "Product & Engineering", "Research & Development", "CC-300", "Chief Product Officer"],
  ["D07", "Finance", "General & Administrative", "CC-400", "Chief Financial Officer"],
  ["D08", "People", "General & Administrative", "CC-410", "Chief People Officer"],
  ["D09", "Legal & Compliance", "General & Administrative", "CC-420", "General Counsel"],
  ["D10", "Information Technology", "General & Administrative", "CC-430", "Chief Information Officer"],
  ["D11", "Executive", "General & Administrative", "CC-440", "Chief Executive Officer"],
].map(([department_id, department_name, function_group, cost_center, budget_owner]) => ({
  department_id,
  department_name,
  function_group,
  cost_center,
  budget_owner,
}));

const accounts = [
  ["A4000", "4000", "Subscription Revenue", "Revenue", "Subscription Revenue", "Subscription", "Higher is favorable", 10],
  ["A4010", "4010", "Implementation and Consulting Revenue", "Revenue", "Professional Services Revenue", "Services", "Higher is favorable", 20],
  ["A4020", "4020", "Training Revenue", "Revenue", "Professional Services Revenue", "Services", "Higher is favorable", 30],
  ["A5000", "5000", "Cloud Hosting", "Cost of Revenue", "Cost of Subscription", "Subscription", "Lower is favorable", 40],
  ["A5010", "5010", "Customer Support Compensation", "Cost of Revenue", "Cost of Subscription", "Subscription", "Lower is favorable", 50],
  ["A5020", "5020", "Services Delivery Compensation", "Cost of Revenue", "Cost of Services", "Services", "Lower is favorable", 60],
  ["A5030", "5030", "Services Subcontractors", "Cost of Revenue", "Cost of Services", "Services", "Lower is favorable", 70],
  ["A5040", "5040", "Project Travel and Other", "Cost of Revenue", "Cost of Services", "Services", "Lower is favorable", 80],
  ["A5050", "5050", "Third-Party Subscription Tools", "Cost of Revenue", "Cost of Subscription", "Subscription", "Lower is favorable", 90],
  ["A6100", "6100", "Sales Compensation", "Operating Expense", "Sales & Marketing", "Corporate", "Lower is favorable", 100],
  ["A6110", "6110", "Sales Commissions", "Operating Expense", "Sales & Marketing", "Corporate", "Lower is favorable", 110],
  ["A6120", "6120", "Marketing Compensation", "Operating Expense", "Sales & Marketing", "Corporate", "Lower is favorable", 120],
  ["A6130", "6130", "Marketing Programs", "Operating Expense", "Sales & Marketing", "Corporate", "Lower is favorable", 130],
  ["A6200", "6200", "Product and Engineering Compensation", "Operating Expense", "Research & Development", "Corporate", "Lower is favorable", 140],
  ["A6210", "6210", "Engineering Tools and Test Infrastructure", "Operating Expense", "Research & Development", "Corporate", "Lower is favorable", 150],
  ["A6300", "6300", "G&A Compensation", "Operating Expense", "General & Administrative", "Corporate", "Lower is favorable", 160],
  ["A6310", "6310", "Facilities and Workplace", "Operating Expense", "General & Administrative", "Corporate", "Lower is favorable", 170],
  ["A6320", "6320", "Corporate IT and Software", "Operating Expense", "General & Administrative", "Corporate", "Lower is favorable", 180],
  ["A6330", "6330", "Professional Fees", "Operating Expense", "General & Administrative", "Corporate", "Lower is favorable", 190],
  ["A6340", "6340", "Recruiting", "Operating Expense", "General & Administrative", "Corporate", "Lower is favorable", 200],
  ["A6350", "6350", "Corporate Travel and Entertainment", "Operating Expense", "General & Administrative", "Corporate", "Lower is favorable", 210],
  ["A6360", "6360", "Bad Debt Expense", "Operating Expense", "General & Administrative", "Corporate", "Lower is favorable", 220],
  ["A6370", "6370", "Depreciation and Amortization", "D&A", "Depreciation & Amortization", "Corporate", "Lower is favorable", 230],
].map(
  ([account_id, account_code, account_name, statement_section, pnl_line, business_line, favorable_direction, sort_order]) => ({
    account_id,
    account_code,
    account_name,
    statement_section,
    pnl_line,
    business_line,
    natural_balance: statement_section === "Revenue" ? "Credit" : "Debit",
    favorable_direction,
    sort_order,
  }),
);

const scenarios = [
  {
    scenario_id: "Base",
    scenario_sort: 1,
    scenario_description:
      "Management case: recovers from H1 renewal losses, rebuilds services utilization, and enters FY2027 with measured sales and delivery hiring.",
  },
  {
    scenario_id: "Upside",
    scenario_sort: 2,
    scenario_description:
      "Commercial execution case: stronger enterprise bookings, better renewal save rate, faster implementation starts, and lower cloud unit cost.",
  },
  {
    scenario_id: "Downside",
    scenario_sort: 3,
    scenario_description:
      "Risk case: weaker pipeline conversion, elevated churn, services start-date delays, and heavier contractor mix to protect customer delivery.",
  },
];

const actualMonths = monthsBetween("2025-01-01", AS_OF_MONTH);
const forecastMonths = monthsBetween(FORECAST_START_MONTH, FORECAST_END_MONTH);
const allMonths = monthsBetween("2025-01-01", FORECAST_END_MONTH);

const dateMonths = allMonths.map((month, index) => ({
  month_start: month,
  calendar_year: yearOf(month),
  calendar_quarter: quarterOf(month),
  month_number: monthNumber(month),
  month_name: new Date(`${month}T00:00:00Z`).toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
  fiscal_year: `FY${yearOf(month)}`,
  fiscal_quarter: `${yearOf(month)} ${quarterOf(month)}`,
  period_index: index + 1,
  forecast_month_index: monthSerial(month) >= monthSerial(FORECAST_START_MONTH) ? monthSerial(month) - monthSerial(FORECAST_START_MONTH) + 1 : 0,
  period_status: monthSerial(month) <= monthSerial(AS_OF_MONTH) ? "Actual" : "Forecast",
}));

const juneArrByRegionSegment = [
  ["R01", "Enterprise", 26038771.8],
  ["R01", "Mid-Market", 9505596.96],
  ["R01", "SMB", 1282308.48],
  ["R02", "Enterprise", 24853185.6],
  ["R02", "Mid-Market", 5387778.24],
  ["R02", "SMB", 706273.32],
  ["R03", "Enterprise", 24548897.64],
  ["R03", "Mid-Market", 6608855.88],
  ["R03", "SMB", 968421.84],
  ["R04", "Enterprise", 12968695.92],
  ["R04", "Mid-Market", 4530004.92],
  ["R04", "SMB", 363119.88],
].map(([region_id, segment, ending_arr_usd]) => ({ region_id, segment, ending_arr_usd }));

const finalCustomersBySegment = { Enterprise: 79, "Mid-Market": 124, SMB: 69 };
const segmentRates = {
  Enterprise: {
    opening_factor: 0.88,
    new_rate: 0.014,
    expansion_rate: 0.0031,
    pricing_rate: 0.0015,
    contraction_rate: 0.0009,
    churn_rate: 0.0018,
  },
  "Mid-Market": {
    opening_factor: 0.82,
    new_rate: 0.019,
    expansion_rate: 0.0023,
    pricing_rate: 0.0013,
    contraction_rate: 0.0014,
    churn_rate: 0.0027,
  },
  SMB: {
    opening_factor: 0.72,
    new_rate: 0.023,
    expansion_rate: 0.0017,
    pricing_rate: 0.001,
    contraction_rate: 0.0019,
    churn_rate: 0.0042,
  },
};

const actualArrRows = [];
for (const target of juneArrByRegionSegment) {
  const segmentTotalArr = juneArrByRegionSegment
    .filter((row) => row.segment === target.segment)
    .reduce((sum, row) => sum + row.ending_arr_usd, 0);
  const targetCustomers = Math.max(1, Math.round((finalCustomersBySegment[target.segment] * target.ending_arr_usd) / segmentTotalArr));
  let opening = round(target.ending_arr_usd * segmentRates[target.segment].opening_factor * (0.99 + random() * 0.03), 2);
  for (const [index, month] of actualMonths.entries()) {
    const rates = segmentRates[target.segment];
    const eventChurn =
      target.segment === "Enterprise" && month === "2026-04-01" && target.region_id === "R03"
        ? 1280000
        : target.segment === "Enterprise" && month === "2026-06-01" && target.region_id === "R01"
          ? 1180000
          : 0;
    let newArr = round(opening * rates.new_rate * seasonalFactor(month) * (0.9 + random() * 0.2), 2);
    let expansionArr = round(opening * rates.expansion_rate * (0.95 + random() * 0.12), 2);
    let pricingArr = monthNumber(month) === 4 || monthNumber(month) === 10 ? round(opening * rates.pricing_rate, 2) : 0;
    let contractionArr = round(opening * rates.contraction_rate * (0.8 + random() * 0.35), 2);
    let churnArr = round(opening * rates.churn_rate * (0.7 + random() * 0.6) + eventChurn, 2);
    if (index === actualMonths.length - 1) {
      const endingBeforeAdjustment = opening + newArr + expansionArr + pricingArr - contractionArr - churnArr;
      const adjustment = round(target.ending_arr_usd - endingBeforeAdjustment, 2);
      if (adjustment >= 0) {
        expansionArr = round(expansionArr + adjustment, 2);
      } else {
        churnArr = round(churnArr + Math.abs(adjustment), 2);
      }
    }
    const ending = round(opening + newArr + expansionArr + pricingArr - contractionArr - churnArr, 2);
    actualArrRows.push({
      month_start: month,
      region_id: target.region_id,
      segment: target.segment,
      opening_arr_usd: opening,
      new_arr_usd: newArr,
      expansion_arr_usd: expansionArr,
      pricing_arr_usd: pricingArr,
      contraction_arr_usd: contractionArr,
      churn_arr_usd: churnArr,
      ending_arr_usd: ending,
      active_customers: month === AS_OF_MONTH ? targetCustomers : Math.max(1, Math.round((targetCustomers * ending) / target.ending_arr_usd)),
    });
    opening = ending;
  }
}

const h12026SubRevenue = {
  "2026-01-01": 9723598.24,
  "2026-02-01": 9872349.5,
  "2026-03-01": 9961728.13,
  "2026-04-01": 9869587.73,
  "2026-05-01": 9862711.13,
  "2026-06-01": 9876052.54,
};
const h12026ServicesRevenue = {
  "2026-01-01": 1668592.53,
  "2026-02-01": 1821056.82,
  "2026-03-01": 1637203.81,
  "2026-04-01": 1650055.73,
  "2026-05-01": 1974030.18,
  "2026-06-01": 1649060.86,
};

function makeMonthlyTargets(months, annualTotal) {
  const totalFactor = months.reduce((sum, month) => sum + seasonalFactor(month), 0);
  let allocated = 0;
  return Object.fromEntries(
    months.map((month, index) => {
      const amount = index === months.length - 1 ? annualTotal - allocated : round((annualTotal * seasonalFactor(month)) / totalFactor, 2);
      allocated += amount;
      return [month, round(amount, 2)];
    }),
  );
}

const subRevenueTargets2025 = makeMonthlyTargets(monthsBetween("2025-01-01", "2025-12-01"), 130500000 * 0.835);
const servicesRevenueTargets2025 = makeMonthlyTargets(monthsBetween("2025-01-01", "2025-12-01"), 130500000 * 0.165);

const actualPnlRows = [];
const actualServicesRows = [];
let pnlRowCounter = 1;

function addPnlRow(rows, version, month, account_id, department_id, region_id, business_line, amount, driver) {
  rows.push({
    pnl_row_id: `${version === "Actual" ? "ACT" : "Q2F"}-${String(pnlRowCounter++).padStart(6, "0")}`,
    version,
    month_start: month,
    account_id,
    department_id,
    region_id,
    business_line,
    amount_usd: round(amount, 2),
    driver,
  });
}

function arrShareItems(month, segmentFilter = null) {
  const rows = actualArrRows.filter((row) => row.month_start === month && (!segmentFilter || row.segment === segmentFilter));
  return rows.map((row) => ({ ...row, weight: row.ending_arr_usd }));
}

const servicesProjectMix = [
  { project_type: "Implementation", account_id: "A4010", weight: 0.56, bill_rate: 205, gm: 0.4 },
  { project_type: "Managed Services", account_id: "A4010", weight: 0.24, bill_rate: 185, gm: 0.55 },
  { project_type: "Optimization", account_id: "A4010", weight: 0.18, bill_rate: 215, gm: 0.48 },
  { project_type: "Training", account_id: "A4020", weight: 0.02, bill_rate: 240, gm: 0.6 },
];

function addActualMonthPnl(month, subscriptionRevenue, servicesRevenue) {
  for (const allocation of distribute(subscriptionRevenue, arrShareItems(month), "weight")) {
    addPnlRow(actualPnlRows, "Actual", month, "A4000", "D00", allocation.region_id, "Subscription", allocation.amount, "Recognized subscription revenue from actual ARR");
  }

  const regionWeights = regions.map((region) => ({
    region_id: region.region_id,
    weight:
      region.revenue_weight *
      (1 + (region.region_id === "R03" ? 0.13 : region.region_id === "R04" ? -0.15 : 0)) *
      (0.96 + random() * 0.09),
  }));
  for (const regionAllocation of distribute(servicesRevenue, regionWeights, "weight")) {
    for (const typeAllocation of distribute(regionAllocation.amount, servicesProjectMix, "weight")) {
      const hours = round(typeAllocation.amount / typeAllocation.bill_rate, 1);
      const grossProfit = round(typeAllocation.amount * typeAllocation.gm, 2);
      actualServicesRows.push({
        month_start: month,
        region_id: regionAllocation.region_id,
        project_type: typeAllocation.project_type,
        recognized_revenue_usd: typeAllocation.amount,
        billable_hours: hours,
        realized_bill_rate_usd: typeAllocation.bill_rate,
        gross_margin_pct: typeAllocation.gm,
      });
      addPnlRow(actualPnlRows, "Actual", month, typeAllocation.account_id, "D00", regionAllocation.region_id, "Services", typeAllocation.amount, "Recognized services revenue from project delivery");
    }
  }

  const totalRevenue = subscriptionRevenue + servicesRevenue;
  const cloudPct = month < "2026-05-01" ? 0.108 : 0.0965;
  const supportPct = 0.087;
  const toolsPct = 0.034;
  for (const allocation of distribute(subscriptionRevenue * cloudPct, arrShareItems(month), "weight")) {
    addPnlRow(actualPnlRows, "Actual", month, "A5000", "D01", allocation.region_id, "Subscription", allocation.amount, "Cloud hosting unit cost");
  }
  for (const allocation of distribute(subscriptionRevenue * supportPct, arrShareItems(month), "weight")) {
    addPnlRow(actualPnlRows, "Actual", month, "A5010", allocation.segment === "Enterprise" ? "D02" : "D01", allocation.region_id, "Subscription", allocation.amount, "Support and cloud operations compensation");
  }
  for (const allocation of distribute(subscriptionRevenue * toolsPct, arrShareItems(month), "weight")) {
    addPnlRow(actualPnlRows, "Actual", month, "A5050", "D01", allocation.region_id, "Subscription", allocation.amount, "Third-party subscription tooling");
  }

  for (const allocation of distribute(servicesRevenue * 0.619, regionWeights, "weight")) {
    addPnlRow(actualPnlRows, "Actual", month, "A5020", "D03", allocation.region_id, "Services", allocation.amount, "Services delivery labor");
  }
  for (const allocation of distribute(servicesRevenue * 0.067, regionWeights, "weight")) {
    addPnlRow(actualPnlRows, "Actual", month, "A5030", "D03", allocation.region_id, "Services", allocation.amount, "Services subcontractors");
  }
  for (const allocation of distribute(servicesRevenue * 0.017, regionWeights, "weight")) {
    addPnlRow(actualPnlRows, "Actual", month, "A5040", "D03", allocation.region_id, "Services", allocation.amount, "Project travel and other");
  }

  const opexRegionWeights = regions.map((region) => ({ region_id: region.region_id, weight: region.salary_index * region.revenue_weight }));
  const sm = totalRevenue * 0.222;
  const rd = totalRevenue * 0.225;
  const ga = totalRevenue * 0.149;
  const da = totalRevenue * 0.018;
  for (const allocation of distribute(sm * 0.58, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6100", "D04", allocation.region_id, "Corporate", allocation.amount, "Sales compensation");
  for (const allocation of distribute(sm * 0.2, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6110", "D04", allocation.region_id, "Corporate", allocation.amount, "Sales commissions");
  for (const allocation of distribute(sm * 0.08, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6120", "D05", allocation.region_id, "Corporate", allocation.amount, "Marketing compensation");
  for (const allocation of distribute(sm * 0.14, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6130", "D05", allocation.region_id, "Corporate", allocation.amount, "Marketing programs");
  for (const allocation of distribute(rd * 0.89, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6200", "D06", allocation.region_id, "Corporate", allocation.amount, "Product and engineering compensation");
  for (const allocation of distribute(rd * 0.11, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6210", "D06", allocation.region_id, "Corporate", allocation.amount, "Engineering tools");
  for (const allocation of distribute(ga * 0.58, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6300", "D07", allocation.region_id, "Corporate", allocation.amount, "G&A compensation");
  for (const allocation of distribute(ga * 0.14, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6310", "D10", allocation.region_id, "Corporate", allocation.amount, "Facilities and workplace");
  for (const allocation of distribute(ga * 0.1, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6320", "D10", allocation.region_id, "Corporate", allocation.amount, "Corporate IT and software");
  for (const allocation of distribute(ga * 0.08, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6330", "D07", allocation.region_id, "Corporate", allocation.amount, "Professional fees");
  for (const allocation of distribute(ga * 0.03, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6340", "D08", allocation.region_id, "Corporate", allocation.amount, "Recruiting");
  for (const allocation of distribute(ga * 0.04, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6350", "D07", allocation.region_id, "Corporate", allocation.amount, "Corporate travel and entertainment");
  for (const allocation of distribute(ga * 0.03, opexRegionWeights, "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6360", "D07", allocation.region_id, "Corporate", allocation.amount, "Bad debt expense");
  for (const allocation of distribute(da, [{ region_id: "R02", weight: 1 }], "weight")) addPnlRow(actualPnlRows, "Actual", month, "A6370", "D10", allocation.region_id, "Corporate", allocation.amount, "Depreciation and amortization");
}

for (const month of actualMonths) {
  const subscriptionRevenue = month.startsWith("2025") ? subRevenueTargets2025[month] : h12026SubRevenue[month];
  const servicesRevenue = month.startsWith("2025") ? servicesRevenueTargets2025[month] : h12026ServicesRevenue[month];
  addActualMonthPnl(month, subscriptionRevenue, servicesRevenue);
}

const juneDeptFte = {
  D06: 115.4,
  D04: 82.6,
  D03: 71.0,
  D02: 45.0,
  D01: 30.0,
  D05: 21.0,
  D07: 16.0,
  D08: 14.6,
  D10: 13.0,
  D09: 9.0,
  D11: 5.0,
};
const juneDeptCost = {
  D06: 2356103.05,
  D04: 1431638.76,
  D03: 1081335.14,
  D02: 527321.53,
  D01: 575690.89,
  D05: 253602.18,
  D07: 236765.66,
  D08: 195698.36,
  D10: 177088.87,
  D09: 228321.39,
  D11: 160872.09,
};
const departmentFteWeights = {
  D06: [0.42, 0.22, 0.24, 0.12],
  D04: [0.32, 0.22, 0.34, 0.12],
  D03: [0.27, 0.28, 0.31, 0.14],
  D02: [0.3, 0.24, 0.34, 0.12],
  D01: [0.36, 0.24, 0.28, 0.12],
  D05: [0.31, 0.25, 0.32, 0.12],
  D07: [0.25, 0.35, 0.28, 0.12],
  D08: [0.28, 0.3, 0.3, 0.12],
  D09: [0.18, 0.28, 0.42, 0.12],
  D10: [0.25, 0.32, 0.31, 0.12],
  D11: [0.4, 0.2, 0.3, 0.1],
};

const actualWorkforceRows = [];
for (const department of departments.filter((dept) => dept.department_id !== "D00")) {
  const juneFte = juneDeptFte[department.department_id] ?? 0;
  const juneCost = juneDeptCost[department.department_id] ?? 0;
  const weights = departmentFteWeights[department.department_id] ?? [0.3, 0.25, 0.33, 0.12];
  for (const [monthIndex, month] of actualMonths.entries()) {
    const monthRamp = 0.91 + (0.09 * monthIndex) / (actualMonths.length - 1);
    const monthlyFte = juneFte * monthRamp;
    const monthlyCost = juneCost * monthRamp * (month.startsWith("2025") ? 0.965 : 1.0);
    for (const [regionIndex, region] of regions.entries()) {
      const fte = round(monthlyFte * weights[regionIndex], 1);
      const personnelCost = round(monthlyCost * weights[regionIndex] * region.salary_index / regions.reduce((sum, r, i) => sum + weights[i] * r.salary_index, 0), 2);
      actualWorkforceRows.push({
        month_start: month,
        department_id: department.department_id,
        region_id: region.region_id,
        fte,
        personnel_cost_usd: personnelCost,
      });
    }
  }
}

const actualCashRows = [];
let arBalance = 7800000;
for (const month of actualMonths) {
  const revenue = actualPnlRows
    .filter((row) => row.month_start === month && ["A4000", "A4010", "A4020"].includes(row.account_id))
    .reduce((sum, row) => sum + row.amount_usd, 0);
  const billings = round(revenue * (1.02 + normal(0, 0.015)), 2);
  const collections = round(billings * 0.92 + arBalance * 0.2, 2);
  arBalance = round(Math.max(0, arBalance + billings - collections), 2);
  actualCashRows.push({
    month_start: month,
    billings_usd: billings,
    collections_usd: collections,
    ending_ar_usd: arBalance,
    dso: round((arBalance / Math.max(revenue, 1)) * 30, 1),
  });
}
actualCashRows.at(-1).ending_ar_usd = 8643770.28;
actualCashRows.at(-1).dso = round((8643770.28 / (h12026SubRevenue[AS_OF_MONTH] + h12026ServicesRevenue[AS_OF_MONTH])) * 30, 1);

const currentForecastPnlRows = [];
const q2ForecastMonthlyRevenue = {
  "2026-07-01": { subscription: 10420348.38, services: 1435413.79 },
  "2026-08-01": { subscription: 10520266.6, services: 1780047.06 },
  "2026-09-01": { subscription: 10651899.52, services: 1823099.21 },
  "2026-10-01": { subscription: 10735046.83, services: 2322566.72 },
  "2026-11-01": { subscription: 10756728.7, services: 2528136.83 },
  "2026-12-01": { subscription: 10825243.26, services: 1654099.88 },
};
for (const [month, values] of Object.entries(q2ForecastMonthlyRevenue)) {
  addActualMonthPnl(month, values.subscription, values.services);
  const newRows = actualPnlRows.splice(actualPnlRows.findIndex((row) => row.month_start === month));
  for (const row of newRows) {
    currentForecastPnlRows.push({ ...row, version: "2026_Q2_Forecast", pnl_row_id: row.pnl_row_id.replace("ACT", "Q2F") });
  }
}

const scenarioAssumptions = [];
function addAssumption(scenario_id, assumption_key, value_numeric, value_text, unit, source_type, source_id, rationale) {
  scenarioAssumptions.push({
    assumption_id: `${scenario_id}_${assumption_key}`.replaceAll(/[^A-Za-z0-9_]/g, "_"),
    scenario_id,
    assumption_key,
    value_numeric,
    value_text,
    unit,
    source_type,
    source_id,
    rationale,
  });
}

const scenarioDefaults = {
  Base: {
    new_arr_multiplier: 1.0,
    expansion_multiplier: 1.0,
    churn_multiplier: 1.0,
    contraction_multiplier: 1.0,
    pricing_multiplier: 1.0,
    activation_timing_pct: 0.84,
    services_bookings_multiplier: 1.0,
    utilization_delta_pct: 0.0,
    hiring_delay_months: 1,
    hiring_plan_multiplier: 1.0,
    monthly_attrition_pct: 0.0045,
    salary_merit_pct: 0.045,
    benefits_load_pct: 0.245,
    contractor_mix_pct: 0.12,
    cloud_cost_pct_of_subscription_revenue: 0.093,
    subscription_tools_pct: 0.032,
    service_travel_pct: 0.018,
    commission_rate_new_arr: 0.07,
    service_commission_rate: 0.018,
    marketing_program_pct_of_revenue: 0.068,
    eng_tools_per_rd_fte_month: 4200,
    facilities_per_fte_month: 1050,
    it_software_per_fte_month: 850,
    professional_fees_monthly: 450000,
    recruiting_cost_per_hire: 9500,
    corporate_travel_pct_of_revenue: 0.009,
    bad_debt_pct_of_revenue: 0.006,
    depreciation_monthly: 220000,
    collection_current_pct: 0.72,
    collection_lag1_pct: 0.2,
    collection_lag2_pct: 0.07,
  },
  Upside: {
    new_arr_multiplier: 1.14,
    expansion_multiplier: 1.12,
    churn_multiplier: 0.82,
    contraction_multiplier: 0.86,
    pricing_multiplier: 1.15,
    activation_timing_pct: 0.91,
    services_bookings_multiplier: 1.12,
    utilization_delta_pct: 0.035,
    hiring_delay_months: 0,
    hiring_plan_multiplier: 1.08,
    monthly_attrition_pct: 0.004,
    salary_merit_pct: 0.0475,
    benefits_load_pct: 0.245,
    contractor_mix_pct: 0.1,
    cloud_cost_pct_of_subscription_revenue: 0.087,
    subscription_tools_pct: 0.031,
    service_travel_pct: 0.017,
    commission_rate_new_arr: 0.073,
    service_commission_rate: 0.019,
    marketing_program_pct_of_revenue: 0.072,
    eng_tools_per_rd_fte_month: 4500,
    facilities_per_fte_month: 1050,
    it_software_per_fte_month: 870,
    professional_fees_monthly: 470000,
    recruiting_cost_per_hire: 9800,
    corporate_travel_pct_of_revenue: 0.01,
    bad_debt_pct_of_revenue: 0.0052,
    depreciation_monthly: 225000,
    collection_current_pct: 0.75,
    collection_lag1_pct: 0.19,
    collection_lag2_pct: 0.05,
  },
  Downside: {
    new_arr_multiplier: 0.78,
    expansion_multiplier: 0.78,
    churn_multiplier: 1.38,
    contraction_multiplier: 1.25,
    pricing_multiplier: 0.72,
    activation_timing_pct: 0.69,
    services_bookings_multiplier: 0.76,
    utilization_delta_pct: -0.055,
    hiring_delay_months: 3,
    hiring_plan_multiplier: 0.7,
    monthly_attrition_pct: 0.0055,
    salary_merit_pct: 0.04,
    benefits_load_pct: 0.245,
    contractor_mix_pct: 0.18,
    cloud_cost_pct_of_subscription_revenue: 0.104,
    subscription_tools_pct: 0.034,
    service_travel_pct: 0.019,
    commission_rate_new_arr: 0.066,
    service_commission_rate: 0.017,
    marketing_program_pct_of_revenue: 0.058,
    eng_tools_per_rd_fte_month: 3600,
    facilities_per_fte_month: 980,
    it_software_per_fte_month: 830,
    professional_fees_monthly: 420000,
    recruiting_cost_per_hire: 8600,
    corporate_travel_pct_of_revenue: 0.006,
    bad_debt_pct_of_revenue: 0.008,
    depreciation_monthly: 215000,
    collection_current_pct: 0.66,
    collection_lag1_pct: 0.22,
    collection_lag2_pct: 0.09,
  },
};

for (const scenario of scenarios) {
  for (const [key, value] of Object.entries(scenarioDefaults[scenario.scenario_id])) {
    let unit = key.includes("pct") || key.includes("rate") || key.includes("multiplier") ? "ratio" : "value";
    if (key.includes("month")) unit = "months";
    if (key.includes("cost") || key.includes("fees") || key.includes("depreciation") || key.includes("fte")) unit = "USD";
    addAssumption(
      scenario.scenario_id,
      key,
      value,
      "",
      unit,
      "Modeling assumption",
      key.includes("benefits") || key.includes("salary") ? "SRC_BLS_COMP" : key.includes("cloud") ? "SRC_WORKDAY_10K" : "SRC_MODEL_RULES",
      `${scenario.scenario_id} scenario driver used by SQL views; not a final-output hardcode.`,
    );
  }
}

const subscriptionSegmentAssumptions = [
  {
    segment: "Enterprise",
    gross_churn_annual_pct: 0.033,
    contraction_annual_pct: 0.011,
    organic_expansion_annual_pct: 0.035,
    pricing_uplift_annual_pct: 0.024,
    renewal_month_weight: 0.46,
  },
  {
    segment: "Mid-Market",
    gross_churn_annual_pct: 0.052,
    contraction_annual_pct: 0.017,
    organic_expansion_annual_pct: 0.026,
    pricing_uplift_annual_pct: 0.022,
    renewal_month_weight: 0.36,
  },
  {
    segment: "SMB",
    gross_churn_annual_pct: 0.083,
    contraction_annual_pct: 0.024,
    organic_expansion_annual_pct: 0.017,
    pricing_uplift_annual_pct: 0.016,
    renewal_month_weight: 0.18,
  },
];

const subscriptionPipelineRows = [];
const segmentBookingMix = { Enterprise: 0.68, "Mid-Market": 0.27, SMB: 0.05 };
for (const month of forecastMonths) {
  const fy = yearOf(month);
  const monthInYear = monthNumber(month);
  const annualNewArr = fy === 2026 ? 25000000 : 31500000;
  const annualExpansionArr = fy === 2026 ? 9500000 : 12000000;
  const monthWeight = seasonalFactor(month) * (monthInYear === 12 ? 1.25 : monthInYear === 9 ? 1.08 : 1);
  const yearMonths = forecastMonths.filter((m) => yearOf(m) === fy);
  const denominator = yearMonths.reduce(
    (sum, m) => sum + seasonalFactor(m) * (monthNumber(m) === 12 ? 1.25 : monthNumber(m) === 9 ? 1.08 : 1),
    0,
  );
  const monthlyNewArr = (annualNewArr * monthWeight) / denominator;
  const monthlyExpansion = (annualExpansionArr * monthWeight) / denominator;
  for (const region of regions) {
    for (const segment of segments) {
      const baseWeight = region.revenue_weight * segmentBookingMix[segment.segment];
      const noise = clamp(1 + normal(0, 0.045), 0.9, 1.12);
      subscriptionPipelineRows.push({
        month_start: month,
        region_id: region.region_id,
        segment: segment.segment,
        base_new_arr_bookings_usd: round(monthlyNewArr * baseWeight * noise, 2),
        base_expansion_arr_bookings_usd: round(monthlyExpansion * baseWeight * (0.96 + random() * 0.1), 2),
        pipeline_stage: monthSerial(month) <= monthSerial("2026-12-01") ? "Q2 forecast committed + weighted pipeline" : "FY2027 AOP weighted pipeline",
      });
    }
  }
}

const servicesOpeningBacklogRows = [];
const servicesPipelineRows = [];
const servicesTypeConfig = [
  { project_type: "Implementation", weight: 0.57, bill_rate: 210, recognition_rate: 0.44, opening_backlog: 3900000 },
  { project_type: "Optimization", weight: 0.19, bill_rate: 220, recognition_rate: 0.5, opening_backlog: 1250000 },
  { project_type: "Training", weight: 0.03, bill_rate: 240, recognition_rate: 0.7, opening_backlog: 180000 },
  { project_type: "Managed Services", weight: 0.21, bill_rate: 190, recognition_rate: 0.34, opening_backlog: 1700000 },
];
for (const region of regions) {
  for (const config of servicesTypeConfig) {
    servicesOpeningBacklogRows.push({
      as_of_month: AS_OF_MONTH,
      region_id: region.region_id,
      project_type: config.project_type,
      opening_backlog_usd: round(config.opening_backlog * region.revenue_weight * (0.95 + random() * 0.1), 2),
    });
  }
}

for (const month of forecastMonths) {
  const fy = yearOf(month);
  const annualBookings = fy === 2026 ? 25000000 : 34000000;
  const yearMonths = forecastMonths.filter((m) => yearOf(m) === fy);
  const denominator = yearMonths.reduce((sum, m) => sum + seasonalFactor(m), 0);
  const monthlyBookings = (annualBookings * seasonalFactor(month)) / denominator;
  for (const region of regions) {
    for (const config of servicesTypeConfig) {
      servicesPipelineRows.push({
        month_start: month,
        region_id: region.region_id,
        project_type: config.project_type,
        base_services_bookings_usd: round(monthlyBookings * region.revenue_weight * config.weight * (0.95 + random() * 0.1), 2),
        blended_bill_rate_usd: config.bill_rate,
        revenue_recognition_rate: config.recognition_rate,
      });
    }
  }
}

const operatingDriverRows = [];
for (const month of forecastMonths) {
  const idx = monthSerial(month) - monthSerial(FORECAST_START_MONTH) + 1;
  const yearStep = yearOf(month) === 2027 ? 0.012 : 0;
  operatingDriverRows.push({
    month_start: month,
    base_services_utilization_pct: round(clamp(0.755 + idx * 0.0028 + (monthNumber(month) === 12 ? -0.025 : 0), 0.74, 0.81), 4),
    available_hours_per_fte: 160,
    cloud_efficiency_factor: round(1 - idx * 0.0025 - yearStep, 4),
    collection_risk_factor: round(monthNumber(month) === 12 ? 1.04 : monthNumber(month) === 1 ? 0.98 : 1, 4),
    operating_inflation_pct: round(0.0032 * idx, 4),
  });
}

const hiringPlanRows = [];
const hiringPlan = [
  ["2026-07-01", "D04", 6, 128000, "Backfill sales capacity after H1 hiring delay"],
  ["2026-08-01", "D03", 4, 116000, "Implementation backlog coverage"],
  ["2026-09-01", "D06", 8, 146000, "Platform reliability roadmap"],
  ["2026-10-01", "D02", 3, 104000, "Customer support renewal coverage"],
  ["2026-11-01", "D05", 2, 112000, "Demand-generation coverage"],
  ["2027-01-01", "D04", 10, 132000, "FY2027 AOP sales hiring wave"],
  ["2027-02-01", "D03", 8, 119000, "Services delivery capacity"],
  ["2027-03-01", "D06", 10, 151000, "Product investment"],
  ["2027-04-01", "D02", 4, 107000, "Renewal support"],
  ["2027-05-01", "D07", 2, 118000, "Finance scale"],
  ["2027-06-01", "D10", 2, 121000, "Internal systems scale"],
  ["2027-07-01", "D04", 6, 134000, "Second-half enterprise coverage"],
  ["2027-08-01", "D03", 6, 120000, "Second-half implementation wave"],
  ["2027-09-01", "D06", 6, 153000, "Roadmap support"],
  ["2027-10-01", "D05", 3, 114000, "Pipeline acceleration"],
  ["2027-11-01", "D08", 2, 112000, "People operations coverage"],
];
for (const [planned_start_month, department_id, totalHires, salary, reason] of hiringPlan) {
  for (const region of regions) {
    const weights = departmentFteWeights[department_id] ?? [0.3, 0.25, 0.33, 0.12];
    const regionIndex = regions.findIndex((candidate) => candidate.region_id === region.region_id);
    hiringPlanRows.push({
      planned_start_month,
      department_id,
      region_id: region.region_id,
      planned_hires: round(totalHires * weights[regionIndex], 2),
      avg_annual_salary_usd: round(salary * region.salary_index, 2),
      hiring_reason: reason,
    });
  }
}

const sensitivityRows = [];
for (const bookingsMultiplier of [0.9, 0.95, 1, 1.05, 1.1]) {
  for (const churnMultiplier of [0.85, 1, 1.15]) {
    sensitivityRows.push({
      sensitivity_id: `B${Math.round(bookingsMultiplier * 100)}_C${Math.round(churnMultiplier * 100)}`,
      new_arr_bookings_multiplier: bookingsMultiplier,
      churn_multiplier: churnMultiplier,
      sensitivity_label: `${Math.round((bookingsMultiplier - 1) * 100)}% bookings / ${Math.round((churnMultiplier - 1) * 100)}% churn`,
    });
  }
}

const businessEvents = [
  {
    event_id: "EVT-01",
    event_month: "2026-04-01",
    event_name: "Enterprise renewal loss",
    affected_area: "Subscription ARR",
    description: "First inherited reporting-project churn event; lowers the June close ARR base used by the rolling forecast.",
  },
  {
    event_id: "EVT-02",
    event_month: "2026-06-01",
    event_name: "Second enterprise renewal loss",
    affected_area: "Subscription ARR",
    description: "Second inherited churn event; management case requires stronger retention execution in FY2027.",
  },
  {
    event_id: "EVT-03",
    event_month: "2026-07-01",
    event_name: "Implementation start-date slippage",
    affected_area: "Services backlog and revenue timing",
    description: "Downside scenario delays delivery starts and forces more contractor mix to protect customer commitments.",
  },
  {
    event_id: "EVT-04",
    event_month: "2026-09-01",
    event_name: "Cloud unit-cost renegotiation flows through plan",
    affected_area: "Subscription gross margin",
    description: "Base and Upside scenarios carry forward the May 2026 cloud commitment savings from the first project.",
  },
  {
    event_id: "EVT-05",
    event_month: "2027-01-01",
    event_name: "FY2027 AOP growth investment",
    affected_area: "Sales, services, and product headcount",
    description: "AOP case funds sales capacity, implementation capacity, and product investment, with explicit EBITDA trade-offs.",
  },
];

const modelSources = [
  {
    source_id: "SRC_WORKDAY_10K",
    source_title: "Workday FY2025 Form 10-K",
    organization: "Workday, Inc.",
    source_period: "FY2025",
    url: "https://www.sec.gov/Archives/edgar/data/1327811/000132781125000056/wday-20250131.htm",
    accessed_date: "2026-07-26",
    use_in_model: "Subscription/services mix, retention vocabulary, revenue recognition, and cost taxonomy calibration",
    notes: "AsterCloud is fictional and not a scaled copy of Workday.",
  },
  {
    source_id: "SRC_GLOBANT_20F",
    source_title: "Globant 2024 Form 20-F",
    organization: "Globant S.A.",
    source_period: "FY2024",
    url: "https://www.sec.gov/Archives/edgar/data/1557860/000162828025009110/glob-20241231.htm",
    accessed_date: "2026-07-26",
    use_in_model: "Services delivery economics, utilization, bill-rate, contractor-mix, and margin calibration",
    notes: "Used only as a public services-economics benchmark.",
  },
  {
    source_id: "SRC_SAAS_CAPITAL",
    source_title: "Private SaaS Company Growth Rate Benchmarks",
    organization: "SaaS Capital",
    source_period: "2025",
    url: "https://www.saas-capital.com/research/private-saas-company-growth-rate-benchmarks/",
    accessed_date: "2026-07-26",
    use_in_model: "Private B2B SaaS growth and NRR reasonableness checks",
    notes: "Used directionally for mature private SaaS growth ranges.",
  },
  {
    source_id: "SRC_BLS_COMP",
    source_title: "Employer Costs for Employee Compensation and Occupational Employment Statistics",
    organization: "U.S. Bureau of Labor Statistics",
    source_period: "2024-2025",
    url: "https://www.bls.gov/news.release/archives/ecec_09122025.htm",
    accessed_date: "2026-07-26",
    use_in_model: "Salary, benefits load, employer tax, and geographic compensation calibration",
    notes: "Used as directional compensation anchor; no employee record is real.",
  },
  {
    source_id: "SRC_MODEL_RULES",
    source_title: "AsterCloud synthetic planning rules",
    organization: "Portfolio model",
    source_period: "2026-2027",
    url: "docs/DATA_METHODOLOGY.md",
    accessed_date: "2026-07-26",
    use_in_model: "Scenario multipliers, pipeline timing, collections, and management action assumptions",
    notes: "Synthetic assumptions are disclosed and never presented as real company data.",
  },
];

await fs.mkdir(CSV_DIR, { recursive: true });

await writeCsv("dim_date_month.csv", dateMonths, [
  "month_start",
  "calendar_year",
  "calendar_quarter",
  "month_number",
  "month_name",
  "fiscal_year",
  "fiscal_quarter",
  "period_index",
  "forecast_month_index",
  "period_status",
]);
await writeCsv("dim_region.csv", regions, ["region_id", "region_name", "primary_hub", "country", "currency", "salary_index", "revenue_weight"]);
await writeCsv("dim_segment.csv", segments, ["segment", "segment_sort", "average_acv_band", "planning_motion"]);
await writeCsv("dim_department.csv", departments, ["department_id", "department_name", "function_group", "cost_center", "budget_owner"]);
await writeCsv("dim_account.csv", accounts, [
  "account_id",
  "account_code",
  "account_name",
  "statement_section",
  "pnl_line",
  "business_line",
  "natural_balance",
  "favorable_direction",
  "sort_order",
]);
await writeCsv("dim_scenario.csv", scenarios, ["scenario_id", "scenario_sort", "scenario_description"]);
await writeCsv("fact_actual_arr_monthly.csv", actualArrRows, [
  "month_start",
  "region_id",
  "segment",
  "opening_arr_usd",
  "new_arr_usd",
  "expansion_arr_usd",
  "pricing_arr_usd",
  "contraction_arr_usd",
  "churn_arr_usd",
  "ending_arr_usd",
  "active_customers",
]);
await writeCsv("fact_actual_pnl_monthly.csv", actualPnlRows, [
  "pnl_row_id",
  "version",
  "month_start",
  "account_id",
  "department_id",
  "region_id",
  "business_line",
  "amount_usd",
  "driver",
]);
await writeCsv("fact_actual_workforce_monthly.csv", actualWorkforceRows, ["month_start", "department_id", "region_id", "fte", "personnel_cost_usd"]);
await writeCsv("fact_actual_services_monthly.csv", actualServicesRows, [
  "month_start",
  "region_id",
  "project_type",
  "recognized_revenue_usd",
  "billable_hours",
  "realized_bill_rate_usd",
  "gross_margin_pct",
]);
await writeCsv("fact_actual_cash_monthly.csv", actualCashRows, ["month_start", "billings_usd", "collections_usd", "ending_ar_usd", "dso"]);
await writeCsv("fact_current_forecast_pnl_monthly.csv", currentForecastPnlRows, [
  "pnl_row_id",
  "version",
  "month_start",
  "account_id",
  "department_id",
  "region_id",
  "business_line",
  "amount_usd",
  "driver",
]);
await writeCsv("scenario_assumptions.csv", scenarioAssumptions, [
  "assumption_id",
  "scenario_id",
  "assumption_key",
  "value_numeric",
  "value_text",
  "unit",
  "source_type",
  "source_id",
  "rationale",
]);
await writeCsv("subscription_segment_assumptions.csv", subscriptionSegmentAssumptions, [
  "segment",
  "gross_churn_annual_pct",
  "contraction_annual_pct",
  "organic_expansion_annual_pct",
  "pricing_uplift_annual_pct",
  "renewal_month_weight",
]);
await writeCsv("forecast_subscription_pipeline.csv", subscriptionPipelineRows, [
  "month_start",
  "region_id",
  "segment",
  "base_new_arr_bookings_usd",
  "base_expansion_arr_bookings_usd",
  "pipeline_stage",
]);
await writeCsv("services_opening_backlog.csv", servicesOpeningBacklogRows, ["as_of_month", "region_id", "project_type", "opening_backlog_usd"]);
await writeCsv("services_pipeline_monthly.csv", servicesPipelineRows, [
  "month_start",
  "region_id",
  "project_type",
  "base_services_bookings_usd",
  "blended_bill_rate_usd",
  "revenue_recognition_rate",
]);
await writeCsv("hiring_plan_monthly.csv", hiringPlanRows, [
  "planned_start_month",
  "department_id",
  "region_id",
  "planned_hires",
  "avg_annual_salary_usd",
  "hiring_reason",
]);
await writeCsv("monthly_operating_drivers.csv", operatingDriverRows, [
  "month_start",
  "base_services_utilization_pct",
  "available_hours_per_fte",
  "cloud_efficiency_factor",
  "collection_risk_factor",
  "operating_inflation_pct",
]);
await writeCsv("sensitivity_driver_grid.csv", sensitivityRows, ["sensitivity_id", "new_arr_bookings_multiplier", "churn_multiplier", "sensitivity_label"]);
await writeCsv("business_events.csv", businessEvents, ["event_id", "event_month", "event_name", "affected_area", "description"]);
await writeCsv("model_sources.csv", modelSources, [
  "source_id",
  "source_title",
  "organization",
  "source_period",
  "url",
  "accessed_date",
  "use_in_model",
  "notes",
]);

const generatedFiles = [
  "dim_date_month.csv",
  "dim_region.csv",
  "dim_segment.csv",
  "dim_department.csv",
  "dim_account.csv",
  "dim_scenario.csv",
  "fact_actual_arr_monthly.csv",
  "fact_actual_pnl_monthly.csv",
  "fact_actual_workforce_monthly.csv",
  "fact_actual_services_monthly.csv",
  "fact_actual_cash_monthly.csv",
  "fact_current_forecast_pnl_monthly.csv",
  "scenario_assumptions.csv",
  "subscription_segment_assumptions.csv",
  "forecast_subscription_pipeline.csv",
  "services_opening_backlog.csv",
  "services_pipeline_monthly.csv",
  "hiring_plan_monthly.csv",
  "monthly_operating_drivers.csv",
  "sensitivity_driver_grid.csv",
  "business_events.csv",
  "model_sources.csv",
];

const checksum = crypto.createHash("sha1");
const rowCounts = {};
for (const file of generatedFiles) {
  const content = await fs.readFile(path.join(CSV_DIR, file));
  checksum.update(content);
  rowCounts[file.replace(".csv", "")] = content.toString("utf8").trim().split("\n").length - 1;
}

await fs.writeFile(
  path.join(PROJECT_DIR, "data", "manifest.json"),
  `${JSON.stringify(
    {
      project: "AsterCloud Driver-Based Forecasting & Scenario Planning",
      company: "AsterCloud Solutions Inc. (fictional)",
      generated_at: new Date().toISOString(),
      as_of_date: AS_OF_DATE,
      forecast_horizon: `${FORECAST_START_MONTH} through ${FORECAST_END_MONTH}`,
      random_seed: SEED,
      csv_sha1: checksum.digest("hex"),
      row_counts: rowCounts,
    },
    null,
    2,
  )}\n`,
  "utf8",
);

console.log(`Generated ${generatedFiles.length} CSV files in ${CSV_DIR}`);
