import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";
import sharp from "sharp";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(SCRIPT_DIR, "..");
const TABLEAU_DIR = path.join(PROJECT_DIR, "data", "tableau");
const CSV_DIR = path.join(PROJECT_DIR, "data", "csv");
const OUTPUT_XLSX = path.join(PROJECT_DIR, "deliverables", "AsterCloud_Driver_Based_Forecast_Model.xlsx");
const DASHBOARD_PNG = path.join(PROJECT_DIR, "assets", "executive_dashboard.png");
const RENDER_DIR = path.join(PROJECT_DIR, "work", "excel_renders");

const BLUE = "#1F4E78";
const TEAL = "#2A9D8F";
const GREEN = "#2F855A";
const AMBER = "#C05621";
const RED = "#C53030";
const LIGHT_BLUE = "#EAF3F8";
const LIGHT_TEAL = "#E7F6F2";
const LIGHT_AMBER = "#FFF4E5";
const LIGHT_GRAY = "#F3F5F7";
const BORDER = "#D7DEE8";
const TEXT = "#1F2933";
const INPUT_BLUE = "#0000FF";
const LINK_GREEN = "#008000";

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (char === '"' && inQuotes && next === '"') {
      field += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(field);
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const [headers, ...dataRows] = rows;
  return dataRows.map((dataRow) =>
    Object.fromEntries(headers.map((header, index) => [header, coerceValue(dataRow[index] ?? "")])),
  );
}

function coerceValue(value) {
  if (value === "") return "";
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

async function loadCsv(filePath) {
  return parseCsv(await fs.readFile(filePath, "utf8"));
}

function colName(index) {
  let dividend = index;
  let name = "";
  while (dividend > 0) {
    const modulo = (dividend - 1) % 26;
    name = String.fromCharCode(65 + modulo) + name;
    dividend = Math.floor((dividend - modulo) / 26);
  }
  return name;
}

function rangeAddress(row1, col1, row2, col2) {
  return `${colName(col1)}${row1}:${colName(col2)}${row2}`;
}

function writeMatrix(sheet, row, col, matrix) {
  sheet.getRange(rangeAddress(row, col, row + matrix.length - 1, col + matrix[0].length - 1)).values = matrix;
}

function writeTable(sheet, rows, columns, startRow = 1, startCol = 1, tableName = null) {
  const matrix = [columns, ...rows.map((row) => columns.map((column) => row[column]))];
  writeMatrix(sheet, startRow, startCol, matrix);
  const address = rangeAddress(startRow, startCol, startRow + matrix.length - 1, startCol + columns.length - 1);
  const tableRange = sheet.getRange(address);
  tableRange.format.font = { name: "Aptos", size: 10, color: TEXT };
  sheet.getRange(rangeAddress(startRow, startCol, startRow, startCol + columns.length - 1)).format.fill = { color: BLUE };
  sheet.getRange(rangeAddress(startRow, startCol, startRow, startCol + columns.length - 1)).format.font = {
    color: "#FFFFFF",
    bold: true,
  };
  tableRange.format.borders = { preset: "all", style: "thin", color: BORDER };
  if (tableName) {
    const table = sheet.tables.add(address, true, tableName);
    table.showFilterButton = true;
  }
  sheet.freezePanes.freezeRows(startRow);
  return { address, rowCount: matrix.length, colCount: columns.length };
}

function styleTitle(sheet, title, subtitle, endCol = 10) {
  sheet.getRange(rangeAddress(1, 1, 1, endCol)).merge();
  sheet.getRange("A1").values = [[title]];
  sheet.getRange("A1").format.fill = { color: BLUE };
  sheet.getRange("A1").format.font = { color: "#FFFFFF", bold: true, size: 18 };
  sheet.getRange("A1").format.rowHeight = 30;
  sheet.getRange(rangeAddress(2, 1, 2, endCol)).merge();
  sheet.getRange("A2").values = [[subtitle]];
  sheet.getRange("A2").format.fill = { color: LIGHT_BLUE };
  sheet.getRange("A2").format.font = { color: TEXT, italic: true, size: 10 };
}

function styleSection(sheet, address, label) {
  const range = sheet.getRange(address);
  range.merge();
  range.values = [[label]];
  range.format.fill = { color: LIGHT_GRAY };
  range.format.font = { bold: true, color: TEXT };
  range.format.borders = { preset: "outside", style: "thin", color: BORDER };
}

function applyMonthHeader(sheet, row, startCol, months) {
  const labels = months.map((month) => month.slice(0, 7));
  writeMatrix(sheet, row, startCol, [labels]);
  const header = sheet.getRange(rangeAddress(row, startCol, row, startCol + months.length - 1));
  header.format.fill = { color: BLUE };
  header.format.font = { color: "#FFFFFF", bold: true };
  header.format.borders = { preset: "all", style: "thin", color: "#FFFFFF" };
}

function formulaRow(sheet, row, startCol, formulas) {
  sheet.getRange(rangeAddress(row, startCol, row, startCol + formulas.length - 1)).formulas = [formulas];
}

function sumifs(sumRange, criteriaPairs) {
  return `=${sumifsExpr(sumRange, criteriaPairs)}`;
}

function sumifsExpr(sumRange, criteriaPairs) {
  const criteria = criteriaPairs.flatMap(([range, value]) => [range, value]);
  return `SUMIFS(${sumRange},${criteria.join(",")})`;
}

function formatBlock(sheet, address, fill = null) {
  const range = sheet.getRange(address);
  range.format.font = { name: "Aptos", size: 10, color: TEXT };
  range.format.borders = { preset: "all", style: "thin", color: BORDER };
  if (fill) range.format.fill = { color: fill };
}

function setWidths(sheet, widths) {
  for (const [col, width] of Object.entries(widths)) {
    sheet.getRange(`${col}1:${col}200`).format.columnWidth = width;
  }
}

const summaryRows = await loadCsv(path.join(TABLEAU_DIR, "tableau_scenario_summary.csv"));
const kpiRows = await loadCsv(path.join(TABLEAU_DIR, "tableau_forecast_monthly_kpi.csv"));
const arrRows = await loadCsv(path.join(TABLEAU_DIR, "tableau_arr_bridge.csv"));
const servicesRows = await loadCsv(path.join(TABLEAU_DIR, "tableau_services_backlog.csv"));
const workforceRows = await loadCsv(path.join(TABLEAU_DIR, "tableau_workforce_plan.csv"));
const detailRows = await loadCsv(path.join(TABLEAU_DIR, "tableau_forecast_pnl_detail.csv"));
const checksRows = await loadCsv(path.join(TABLEAU_DIR, "tableau_quality_checks.csv"));
const assumptionsRows = await loadCsv(path.join(CSV_DIR, "scenario_assumptions.csv"));
const segmentAssumptions = await loadCsv(path.join(CSV_DIR, "subscription_segment_assumptions.csv"));
const sourcesRows = await loadCsv(path.join(CSV_DIR, "model_sources.csv"));

const workbook = Workbook.create();
workbook.comments.setSelf({ displayName: "User" });

const control = workbook.worksheets.add("README Control");
const assumptions = workbook.worksheets.add("Assumptions");
const revenue = workbook.worksheets.add("Revenue Plan");
const workforce = workbook.worksheets.add("Workforce Plan");
const opex = workbook.worksheets.add("Opex Plan");
const scenarioSummary = workbook.worksheets.add("Scenario Summary");
const dashboard = workbook.worksheets.add("Management Dashboard");
const checks = workbook.worksheets.add("Checks");
const sources = workbook.worksheets.add("Sources");
const sqlSummary = workbook.worksheets.add("SQL Summary");
const sqlKpi = workbook.worksheets.add("SQL KPI");
const sqlArr = workbook.worksheets.add("SQL ARR");
const sqlServices = workbook.worksheets.add("SQL Services");
const sqlWorkforce = workbook.worksheets.add("SQL Workforce");
const sqlDetail = workbook.worksheets.add("SQL PnL Detail");
const sqlChecks = workbook.worksheets.add("SQL Checks");

const allSheets = [
  control,
  assumptions,
  revenue,
  workforce,
  opex,
  scenarioSummary,
  dashboard,
  checks,
  sources,
  sqlSummary,
  sqlKpi,
  sqlArr,
  sqlServices,
  sqlWorkforce,
  sqlDetail,
  sqlChecks,
];

for (const sheet of allSheets) {
  sheet.showGridLines = false;
}

const summaryTable = writeTable(sqlSummary, summaryRows, Object.keys(summaryRows[0]), 1, 1, "SqlScenarioSummary");
const kpiTable = writeTable(sqlKpi, kpiRows, Object.keys(kpiRows[0]), 1, 1, "SqlMonthlyKpi");
const arrTable = writeTable(sqlArr, arrRows, Object.keys(arrRows[0]), 1, 1, "SqlArrBridge");
const servicesTable = writeTable(sqlServices, servicesRows, Object.keys(servicesRows[0]), 1, 1, "SqlServicesBacklog");
const workforceTable = writeTable(sqlWorkforce, workforceRows, Object.keys(workforceRows[0]), 1, 1, "SqlWorkforce");
const detailTable = writeTable(sqlDetail, detailRows, Object.keys(detailRows[0]), 1, 1, "SqlPnlDetail");
const checksTable = writeTable(sqlChecks, checksRows, Object.keys(checksRows[0]), 1, 1, "SqlQualityChecks");
writeTable(sources, sourcesRows, Object.keys(sourcesRows[0]), 4, 1, "ModelSources");
styleTitle(sources, "Sources", "Plain-text URLs and source uses for model calibration", 8);
setWidths(sources, { A: 15, B: 34, C: 22, D: 14, E: 58, F: 15, G: 52, H: 44 });
sources.getRange("A4:H20").format.wrapText = true;

styleTitle(control, "AsterCloud Driver-Based Forecasting & Scenario Planning", "README / Control | Forecast starts from 2026-06 close | USD in millions unless noted", 8);
control.getRange("A4:B11").values = [
  ["Selected scenario", "Base"],
  ["As-of date", "2026-06-30"],
  ["Forecast horizon", "2026-07 to 2027-12"],
  ["AOP focus", "FY2027 Annual Operating Plan"],
  ["Currency", "USD"],
  ["Unit convention", "$ millions on planning sheets"],
  ["Core analytics layer", "SQLite SQL views"],
  ["Support tooling", "Node.js and Shell for reproducible CSV/SQLite/Tableau outputs"],
];
control.getRange("A4:A11").format.fill = { color: LIGHT_GRAY };
control.getRange("A4:A11").format.font = { bold: true };
control.getRange("B4:B11").format.borders = { preset: "all", style: "thin", color: BORDER };
control.getRange("B4").format.font = { color: INPUT_BLUE, bold: true };
control.getRange("B4").format.fill = { color: "#E8F1FF" };
control.getRange("B4").dataValidation = { rule: { type: "list", values: ["Base", "Upside", "Downside"] } };
workbook.comments.addThread({ cell: control.getRange("B4") }, "Input cell. Change the scenario selector to update the linked planning pages and dashboard.");
styleSection(control, "A13:H13", "Workbook Map");
control.getRange("A14:H20").values = [
  ["Sheet", "Role", "Primary user", "Update method", "Formula driven?", "SQL cross-check?", "Notes", "Status"],
  ["Assumptions", "Driver inputs", "FP&A / business partners", "Regenerate CSV or edit blue cells for what-if review", "Input layer", "Yes", "Scenario multipliers and source notes", "Ready"],
  ["Revenue Plan", "ARR and services forecast", "Revenue Finance / GTM Finance", "Formulas pull SQL driver views", "Yes", "Yes", "18-month monthly forecast", "Ready"],
  ["Workforce Plan", "Hiring, FTE, payroll", "Corporate FP&A / People Finance", "Formulas pull SQL workforce view", "Yes", "Yes", "Start-date delays by scenario", "Ready"],
  ["Opex Plan", "P&L cost detail", "Corporate FP&A", "Formulas pull SQL P&L detail", "Yes", "Yes", "Costs remain driver-based", "Ready"],
  ["Scenario Summary", "FY2027 AOP summary", "CFO / leadership", "Formulas pull SQL summary", "Yes", "Yes", "Base / Upside / Downside", "Ready"],
  ["Management Dashboard", "Executive view", "Interview / hiring manager", "Scenario selector + linked formulas", "Yes", "Yes", "Use as README screenshot", "Ready"],
];
formatBlock(control, "A14:H20");
control.getRange("A14:H14").format.fill = { color: BLUE };
control.getRange("A14:H14").format.font = { color: "#FFFFFF", bold: true };
setWidths(control, { A: 24, B: 28, C: 24, D: 34, E: 18, F: 18, G: 36, H: 14 });

styleTitle(assumptions, "Assumptions", "Scenario inputs, source tags, and segment retention assumptions", 8);
const drivers = [...new Set(assumptionsRows.map((row) => row.assumption_key))];
const assumptionMatrix = [["Driver", "Base", "Upside", "Downside", "Unit", "Source", "Rationale"]];
for (const driver of drivers) {
  const byScenario = Object.fromEntries(assumptionsRows.filter((row) => row.assumption_key === driver).map((row) => [row.scenario_id, row]));
  assumptionMatrix.push([
    driver,
    byScenario.Base?.value_numeric ?? "",
    byScenario.Upside?.value_numeric ?? "",
    byScenario.Downside?.value_numeric ?? "",
    byScenario.Base?.unit ?? "",
    byScenario.Base?.source_id ?? "",
    byScenario.Base?.rationale ?? "",
  ]);
}
writeMatrix(assumptions, 4, 1, assumptionMatrix);
formatBlock(assumptions, rangeAddress(4, 1, 4 + assumptionMatrix.length - 1, 7));
assumptions.getRange("A4:G4").format.fill = { color: BLUE };
assumptions.getRange("A4:G4").format.font = { color: "#FFFFFF", bold: true };
assumptions.getRange(rangeAddress(5, 2, 4 + assumptionMatrix.length - 1, 4)).format.font = { color: INPUT_BLUE };
assumptions.getRange(rangeAddress(5, 2, 4 + assumptionMatrix.length - 1, 4)).format.fill = { color: "#F7FBFF" };
assumptions.getRange(rangeAddress(5, 2, 4 + assumptionMatrix.length - 1, 4)).setNumberFormat("0.0000");
assumptions.getRange("G5:G80").format.wrapText = true;
styleSection(assumptions, "A42:G42", "Subscription Segment Retention Inputs");
writeMatrix(assumptions, 43, 1, [["Segment", "Gross Churn", "Contraction", "Organic Expansion", "Pricing Uplift", "Renewal Weight"], ...segmentAssumptions.map((row) => [
  row.segment,
  row.gross_churn_annual_pct,
  row.contraction_annual_pct,
  row.organic_expansion_annual_pct,
  row.pricing_uplift_annual_pct,
  row.renewal_month_weight,
])]);
formatBlock(assumptions, "A43:F46");
assumptions.getRange("B44:F46").setNumberFormat("0.0%");
setWidths(assumptions, { A: 34, B: 14, C: 14, D: 18, E: 16, F: 16, G: 70 });
workbook.comments.addThread({ cell: assumptions.getRange("B5") }, "Source: model_sources table and DATA_METHODOLOGY. Scenario inputs are synthetic planning assumptions calibrated to public benchmarks, not real company data.");

const forecastMonths = kpiRows.filter((row) => row.scenario_id === "Base").map((row) => row.month_start);
const monthStartCol = 2;
const monthEndCol = monthStartCol + forecastMonths.length - 1;
const lastMonthCol = colName(monthEndCol);
const controlScenario = "'README Control'!$B$4";
const arrLastRow = arrTable.rowCount;
const servicesLastRow = servicesTable.rowCount;
const kpiLastRow = kpiTable.rowCount;
const workforceLastRow = workforceTable.rowCount;
const detailLastRow = detailTable.rowCount;
const summaryLastRow = summaryTable.rowCount;

styleTitle(revenue, "Revenue Plan", "ARR, subscription revenue, services backlog, and recognized revenue", 20);
revenue.getRange("A4").values = [["Selected Scenario"]];
revenue.getRange("B4").formulas = [[`=${controlScenario}`]];
revenue.getRange("B4").format.font = { color: LINK_GREEN, bold: true };
applyMonthHeader(revenue, 6, monthStartCol, forecastMonths);
revenue.getRange("A6").values = [["Metric"]];
revenue.getRange("A6").format.fill = { color: BLUE };
revenue.getRange("A6").format.font = { color: "#FFFFFF", bold: true };
const revLabels = [
  "Opening ARR",
  "New ARR",
  "Expansion ARR",
  "Pricing ARR",
  "Contraction + Churn ARR",
  "Ending ARR",
  "Subscription Revenue",
  "Services Bookings",
  "Services Revenue",
  "Ending Services Backlog",
  "Total Revenue",
];
writeMatrix(revenue, 7, 1, revLabels.map((label) => [label]));
const arrSheet = "'SQL ARR'";
const svcSheet = "'SQL Services'";
const kpiSheet = "'SQL KPI'";
const revFormulaBuilders = [
  (m) => `${sumifs(`${arrSheet}!$G$2:$G$${arrLastRow}`, [[`${arrSheet}!$A$2:$A$${arrLastRow}`, controlScenario], [`${arrSheet}!$B$2:$B$${arrLastRow}`, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(`${arrSheet}!$H$2:$H$${arrLastRow}`, [[`${arrSheet}!$A$2:$A$${arrLastRow}`, controlScenario], [`${arrSheet}!$B$2:$B$${arrLastRow}`, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(`${arrSheet}!$I$2:$I$${arrLastRow}`, [[`${arrSheet}!$A$2:$A$${arrLastRow}`, controlScenario], [`${arrSheet}!$B$2:$B$${arrLastRow}`, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(`${arrSheet}!$J$2:$J$${arrLastRow}`, [[`${arrSheet}!$A$2:$A$${arrLastRow}`, controlScenario], [`${arrSheet}!$B$2:$B$${arrLastRow}`, `"${m}"`]])}/1000000`,
  (m) => `=(${sumifsExpr(`${arrSheet}!$K$2:$K$${arrLastRow}`, [[`${arrSheet}!$A$2:$A$${arrLastRow}`, controlScenario], [`${arrSheet}!$B$2:$B$${arrLastRow}`, `"${m}"`]])}+${sumifsExpr(`${arrSheet}!$L$2:$L$${arrLastRow}`, [[`${arrSheet}!$A$2:$A$${arrLastRow}`, controlScenario], [`${arrSheet}!$B$2:$B$${arrLastRow}`, `"${m}"`]])})/1000000`,
  (m) => `${sumifs(`${arrSheet}!$M$2:$M$${arrLastRow}`, [[`${arrSheet}!$A$2:$A$${arrLastRow}`, controlScenario], [`${arrSheet}!$B$2:$B$${arrLastRow}`, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(`${arrSheet}!$N$2:$N$${arrLastRow}`, [[`${arrSheet}!$A$2:$A$${arrLastRow}`, controlScenario], [`${arrSheet}!$B$2:$B$${arrLastRow}`, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(`${svcSheet}!$F$2:$F$${servicesLastRow}`, [[`${svcSheet}!$A$2:$A$${servicesLastRow}`, controlScenario], [`${svcSheet}!$B$2:$B$${servicesLastRow}`, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(`${svcSheet}!$H$2:$H$${servicesLastRow}`, [[`${svcSheet}!$A$2:$A$${servicesLastRow}`, controlScenario], [`${svcSheet}!$B$2:$B$${servicesLastRow}`, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(`${svcSheet}!$I$2:$I$${servicesLastRow}`, [[`${svcSheet}!$A$2:$A$${servicesLastRow}`, controlScenario], [`${svcSheet}!$B$2:$B$${servicesLastRow}`, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(`${kpiSheet}!$E$2:$E$${kpiLastRow}`, [[`${kpiSheet}!$A$2:$A$${kpiLastRow}`, controlScenario], [`${kpiSheet}!$B$2:$B$${kpiLastRow}`, `"${m}"`]])}/1000000`,
];
revFormulaBuilders.forEach((builder, index) => formulaRow(revenue, 7 + index, monthStartCol, forecastMonths.map((month) => builder(month))));
formatBlock(revenue, `A6:${lastMonthCol}17`);
revenue.getRange(`B7:${lastMonthCol}17`).setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
revenue.getRange(`A12:${lastMonthCol}12`).format.fill = { color: LIGHT_TEAL };
revenue.getRange(`A17:${lastMonthCol}17`).format.fill = { color: LIGHT_BLUE };
revenue.getRange(`A17:${lastMonthCol}17`).format.font = { bold: true };
setWidths(revenue, { A: 28 });

styleTitle(workforce, "Workforce Plan", "Hiring delay, FTE, and payroll by selected scenario", 20);
workforce.getRange("A4").values = [["Selected Scenario"]];
workforce.getRange("B4").formulas = [[`=${controlScenario}`]];
workforce.getRange("B4").format.font = { color: LINK_GREEN, bold: true };
applyMonthHeader(workforce, 6, monthStartCol, forecastMonths);
workforce.getRange("A6").values = [["Metric"]];
workforce.getRange("A6").format.fill = { color: BLUE };
workforce.getRange("A6").format.font = { color: "#FFFFFF", bold: true };
const workforceLabels = [
  "Total FTE",
  "Effective Hires",
  "Payroll Cost",
  "Sales FTE",
  "Professional Services FTE",
  "Product & Engineering FTE",
  "Cloud + Support FTE",
  "G&A FTE",
];
writeMatrix(workforce, 7, 1, workforceLabels.map((label) => [label]));
const wfSheet = "'SQL Workforce'";
const wfScenario = `${wfSheet}!$A$2:$A$${workforceLastRow}`;
const wfMonth = `${wfSheet}!$B$2:$B$${workforceLastRow}`;
const wfDept = `${wfSheet}!$E$2:$E$${workforceLastRow}`;
const wfFte = `${wfSheet}!$L$2:$L$${workforceLastRow}`;
const wfHires = `${wfSheet}!$J$2:$J$${workforceLastRow}`;
const wfPayroll = `${wfSheet}!$M$2:$M$${workforceLastRow}`;
const wfBuilders = [
  (m) => `${sumifs(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`]])}`,
  (m) => `${sumifs(wfHires, [[wfScenario, controlScenario], [wfMonth, `"${m}"`]])}`,
  (m) => `${sumifs(wfPayroll, [[wfScenario, controlScenario], [wfMonth, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"Sales"']])}`,
  (m) => `${sumifs(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"Professional Services"']])}`,
  (m) => `${sumifs(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"Product & Engineering"']])}`,
  (m) => `=${sumifsExpr(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"Cloud Operations"']])}+${sumifsExpr(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"Customer Support"']])}`,
  (m) => `=${sumifsExpr(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"Finance"']])}+${sumifsExpr(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"People"']])}+${sumifsExpr(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"Legal & Compliance"']])}+${sumifsExpr(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"Information Technology"']])}+${sumifsExpr(wfFte, [[wfScenario, controlScenario], [wfMonth, `"${m}"`], [wfDept, '"Executive"']])}`,
];
wfBuilders.forEach((builder, index) => formulaRow(workforce, 7 + index, monthStartCol, forecastMonths.map((month) => builder(month))));
formatBlock(workforce, `A6:${lastMonthCol}14`);
workforce.getRange(`B7:${lastMonthCol}14`).setNumberFormat("#,##0.0;[Red](#,##0.0);-");
workforce.getRange(`B9:${lastMonthCol}9`).setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
workforce.getRange(`A9:${lastMonthCol}9`).format.fill = { color: LIGHT_TEAL };
setWidths(workforce, { A: 28 });

styleTitle(opex, "Opex Plan", "Driver-based P&L by selected scenario", 20);
opex.getRange("A4").values = [["Selected Scenario"]];
opex.getRange("B4").formulas = [[`=${controlScenario}`]];
opex.getRange("B4").format.font = { color: LINK_GREEN, bold: true };
applyMonthHeader(opex, 6, monthStartCol, forecastMonths);
opex.getRange("A6").values = [["P&L Line"]];
opex.getRange("A6").format.fill = { color: BLUE };
opex.getRange("A6").format.font = { color: "#FFFFFF", bold: true };
const opexLabels = [
  "Total Revenue",
  "Cost of Subscription",
  "Cost of Services",
  "Gross Profit",
  "Sales & Marketing",
  "Research & Development",
  "General & Administrative",
  "Adjusted EBITDA",
  "Depreciation & Amortization",
  "Operating Income",
];
writeMatrix(opex, 7, 1, opexLabels.map((label) => [label]));
const detailSheet = "'SQL PnL Detail'";
const detailScenario = `${detailSheet}!$A$2:$A$${detailLastRow}`;
const detailMonth = `${detailSheet}!$B$2:$B$${detailLastRow}`;
const detailPnlLine = `${detailSheet}!$F$2:$F$${detailLastRow}`;
const detailAmount = `${detailSheet}!$L$2:$L$${detailLastRow}`;
const kpiScenario = `${kpiSheet}!$A$2:$A$${kpiLastRow}`;
const kpiMonth = `${kpiSheet}!$B$2:$B$${kpiLastRow}`;
const opexBuilders = [
  (m) => `${sumifs(`${kpiSheet}!$E$2:$E$${kpiLastRow}`, [[kpiScenario, controlScenario], [kpiMonth, `"${m}"`]])}/1000000`,
  (m) => `${sumifs(detailAmount, [[detailScenario, controlScenario], [detailMonth, `"${m}"`], [detailPnlLine, '"Cost of Subscription"']])}/1000000`,
  (m) => `${sumifs(detailAmount, [[detailScenario, controlScenario], [detailMonth, `"${m}"`], [detailPnlLine, '"Cost of Services"']])}/1000000`,
  (m) => `=B${7 + 0}-B${7 + 1}-B${7 + 2}`.replaceAll("B", colName(monthStartCol + forecastMonths.indexOf(m))),
  (m) => `${sumifs(detailAmount, [[detailScenario, controlScenario], [detailMonth, `"${m}"`], [detailPnlLine, '"Sales & Marketing"']])}/1000000`,
  (m) => `${sumifs(detailAmount, [[detailScenario, controlScenario], [detailMonth, `"${m}"`], [detailPnlLine, '"Research & Development"']])}/1000000`,
  (m) => `${sumifs(detailAmount, [[detailScenario, controlScenario], [detailMonth, `"${m}"`], [detailPnlLine, '"General & Administrative"']])}/1000000`,
  (m) => `=B${7 + 3}-B${7 + 4}-B${7 + 5}-B${7 + 6}`.replaceAll("B", colName(monthStartCol + forecastMonths.indexOf(m))),
  (m) => `${sumifs(detailAmount, [[detailScenario, controlScenario], [detailMonth, `"${m}"`], [detailPnlLine, '"Depreciation & Amortization"']])}/1000000`,
  (m) => `=B${7 + 7}-B${7 + 8}`.replaceAll("B", colName(monthStartCol + forecastMonths.indexOf(m))),
];
opexBuilders.forEach((builder, index) => formulaRow(opex, 7 + index, monthStartCol, forecastMonths.map((month) => builder(month))));
formatBlock(opex, `A6:${lastMonthCol}16`);
opex.getRange(`B7:${lastMonthCol}16`).setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
opex.getRange(`A10:${lastMonthCol}10`).format.fill = { color: LIGHT_TEAL };
opex.getRange(`A14:${lastMonthCol}14`).format.fill = { color: LIGHT_BLUE };
opex.getRange(`A14:${lastMonthCol}14`).format.font = { bold: true };
setWidths(opex, { A: 30 });

styleTitle(scenarioSummary, "Scenario Summary", "FY2027 AOP comparison and Base variance bridge", 12);
scenarioSummary.getRange("A4:L4").values = [[
  "Scenario",
  "FY2027 Revenue",
  "Subscription Revenue",
  "Services Revenue",
  "Gross Margin",
  "Adjusted EBITDA",
  "EBITDA Margin",
  "Ending ARR",
  "Ending FTE",
  "Ending AR",
  "Revenue vs Base",
  "EBITDA vs Base",
]];
scenarioSummary.getRange("A5:A7").values = [["Base"], ["Upside"], ["Downside"]];
const summarySheet = "'SQL Summary'";
const summaryScenario = `${summarySheet}!$A$2:$A$${summaryLastRow}`;
const summaryFY = `${summarySheet}!$B$2:$B$${summaryLastRow}`;
const summaryColumns = {
  subscription: `${summarySheet}!$C$2:$C$${summaryLastRow}`,
  services: `${summarySheet}!$D$2:$D$${summaryLastRow}`,
  revenue: `${summarySheet}!$E$2:$E$${summaryLastRow}`,
  gm: `${summarySheet}!$G$2:$G$${summaryLastRow}`,
  ebitda: `${summarySheet}!$H$2:$H$${summaryLastRow}`,
  ebitdaMargin: `${summarySheet}!$I$2:$I$${summaryLastRow}`,
  arr: `${summarySheet}!$L$2:$L$${summaryLastRow}`,
  fte: `${summarySheet}!$M$2:$M$${summaryLastRow}`,
  ar: `${summarySheet}!$O$2:$O$${summaryLastRow}`,
};
for (let row = 5; row <= 7; row += 1) {
  const scenarioCell = `$A${row}`;
  scenarioSummary.getRange(`B${row}:I${row}`).formulas = [[
    `${sumifs(summaryColumns.revenue, [[summaryScenario, scenarioCell], [summaryFY, '"FY2027"']])}/1000000`,
    `${sumifs(summaryColumns.subscription, [[summaryScenario, scenarioCell], [summaryFY, '"FY2027"']])}/1000000`,
    `${sumifs(summaryColumns.services, [[summaryScenario, scenarioCell], [summaryFY, '"FY2027"']])}/1000000`,
    `${sumifs(summaryColumns.gm, [[summaryScenario, scenarioCell], [summaryFY, '"FY2027"']])}`,
    `${sumifs(summaryColumns.ebitda, [[summaryScenario, scenarioCell], [summaryFY, '"FY2027"']])}/1000000`,
    `${sumifs(summaryColumns.ebitdaMargin, [[summaryScenario, scenarioCell], [summaryFY, '"FY2027"']])}`,
    `${sumifs(summaryColumns.arr, [[summaryScenario, scenarioCell], [summaryFY, '"FY2027"']])}/1000000`,
    `${sumifs(summaryColumns.fte, [[summaryScenario, scenarioCell], [summaryFY, '"FY2027"']])}`,
  ]];
  scenarioSummary.getRange(`J${row}`).formulas = [[`${sumifs(summaryColumns.ar, [[summaryScenario, scenarioCell], [summaryFY, '"FY2027"']])}/1000000`]];
  scenarioSummary.getRange(`K${row}:L${row}`).formulas = [[`=B${row}-$B$5`, `=F${row}-$F$5`]];
}
formatBlock(scenarioSummary, "A4:L7");
scenarioSummary.getRange("A4:L4").format.fill = { color: BLUE };
scenarioSummary.getRange("A4:L4").format.font = { color: "#FFFFFF", bold: true };
scenarioSummary.getRange("B5:D7").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
scenarioSummary.getRange("F5:F7").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
scenarioSummary.getRange("H5:H7").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
scenarioSummary.getRange("J5:L7").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
scenarioSummary.getRange("E5:E7").setNumberFormat("0.0%");
scenarioSummary.getRange("G5:G7").setNumberFormat("0.0%");
scenarioSummary.getRange("I5:I7").setNumberFormat("#,##0.0");
styleSection(scenarioSummary, "A10:L10", "Management Readout");
scenarioSummary.getRange("A11:L14").values = [
  ["Question", "Base read", "Upside read", "Downside read", "", "", "", "", "", "", "", ""],
  ["Revenue", "AOP crosses $190m with ARR recovery and services utilization rebuild.", "Higher ARR conversion and better churn save rate lift FY2027 revenue.", "Revenue remains viable but growth investment must be sequenced.", "", "", "", "", "", "", "", ""],
  ["Profitability", "EBITDA margin returns to mid-teens after deliberate growth investment.", "Scale benefits offset higher hiring and demand-generation spend.", "Cost discipline protects EBITDA but reduces strategic flexibility.", "", "", "", "", "", "", "", ""],
  ["Decision", "Fund measured sales, services, and product hiring with retention guardrails.", "Pull forward customer-success and implementation capacity.", "Gate hiring, prioritize renewals, and watch services backlog burn.", "", "", "", "", "", "", "", ""],
];
scenarioSummary.getRange("A11:D14").format.wrapText = true;
formatBlock(scenarioSummary, "A11:D14");
setWidths(scenarioSummary, { A: 18, B: 34, C: 34, D: 34, E: 14, F: 18, G: 16, H: 16, I: 12, J: 16, K: 16, L: 16 });

styleTitle(dashboard, "Management Dashboard", "Driver-based rolling forecast and FY2027 AOP executive snapshot", 12);
dashboard.getRange("A1:L1").unmerge();
dashboard.getRange("A1:L1").values = [[
  "AsterCloud Driver-Based Forecasting & Scenario Planning",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
]];
dashboard.getRange("A1:L1").format.fill = { color: BLUE };
dashboard.getRange("A1:L1").format.font = { color: "#FFFFFF", bold: true, size: 16 };
dashboard.getRange("A1:L1").format.rowHeight = 28;
dashboard.getRange("A2:L2").unmerge();
dashboard.getRange("A2:L2").values = [[
  "AsterCloud Driver-Based Forecasting & Scenario Planning",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
]];
dashboard.getRange("A2:L2").format.fill = { color: LIGHT_BLUE };
dashboard.getRange("A2:L2").format.font = { color: TEXT, bold: true, size: 16 };
dashboard.getRange("A2:L2").format.rowHeight = 28;
dashboard.getRange("A3:L3").values = [[
  "Driver-based rolling forecast and FY2027 AOP executive snapshot",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "",
]];
dashboard.getRange("A3:L3").format.font = { color: TEXT, italic: true, size: 10 };
dashboard.getRange("A4:B4").values = [["Scenario", "Base"]];
dashboard.getRange("B4").formulas = [[`=${controlScenario}`]];
dashboard.getRange("B4").format.font = { color: LINK_GREEN, bold: true, size: 12 };
dashboard.getRange("A4").format.fill = { color: LIGHT_GRAY };
dashboard.getRange("A4").format.font = { bold: true };
dashboard.getRange("A6:L10").values = [
  ["FY2027 Revenue", "", "Ending ARR", "", "Adj. EBITDA", "", "EBITDA Margin", "", "Gross Margin", "", "Ending FTE", ""],
  ["", "", "", "", "", "", "", "", "", "", "", ""],
  ["Collections", "", "Ending AR", "", "Services Util.", "", "Services Backlog", "", "NRR", "", "Management Posture", ""],
  ["", "", "", "", "", "", "", "", "", "", "", ""],
  ["", "", "", "", "", "", "", "", "", "", "", ""],
];
dashboard.getRange("A6:L10").format.borders = { preset: "all", style: "thin", color: "#FFFFFF" };
for (const startCol of [1, 3, 5, 7, 9, 11]) {
  dashboard.getRange(rangeAddress(6, startCol, 7, startCol + 1)).format.fill = { color: LIGHT_BLUE };
  dashboard.getRange(rangeAddress(8, startCol, 9, startCol + 1)).format.fill = { color: LIGHT_TEAL };
  dashboard.getRange(rangeAddress(6, startCol, 6, startCol + 1)).format.font = { bold: true, color: TEXT };
  dashboard.getRange(rangeAddress(8, startCol, 8, startCol + 1)).format.font = { bold: true, color: TEXT };
}
dashboard.getRange("A7").formulas = [[`${sumifs(summaryColumns.revenue, [[summaryScenario, "$B$4"], [summaryFY, '"FY2027"']])}/1000000`]];
dashboard.getRange("C7").formulas = [[`${sumifs(summaryColumns.arr, [[summaryScenario, "$B$4"], [summaryFY, '"FY2027"']])}/1000000`]];
dashboard.getRange("E7").formulas = [[`${sumifs(summaryColumns.ebitda, [[summaryScenario, "$B$4"], [summaryFY, '"FY2027"']])}/1000000`]];
dashboard.getRange("G7").formulas = [[`${sumifs(summaryColumns.ebitdaMargin, [[summaryScenario, "$B$4"], [summaryFY, '"FY2027"']])}`]];
dashboard.getRange("I7").formulas = [[`${sumifs(summaryColumns.gm, [[summaryScenario, "$B$4"], [summaryFY, '"FY2027"']])}`]];
dashboard.getRange("K7").formulas = [[`${sumifs(summaryColumns.fte, [[summaryScenario, "$B$4"], [summaryFY, '"FY2027"']])}`]];
dashboard.getRange("A9").formulas = [[`${sumifs(`${kpiSheet}!$O$2:$O$${kpiLastRow}`, [[kpiScenario, "$B$4"], [kpiMonth, '">=2027-01-01"'], [kpiMonth, '"<=2027-12-01"']])}/1000000`]];
dashboard.getRange("C9").formulas = [[`${sumifs(summaryColumns.ar, [[summaryScenario, "$B$4"], [summaryFY, '"FY2027"']])}/1000000`]];
dashboard.getRange("E9").formulas = [[`${sumifs(`${kpiSheet}!$L$2:$L$${kpiLastRow}`, [[kpiScenario, "$B$4"], [kpiMonth, '">=2027-01-01"'], [kpiMonth, '"<=2027-12-01"']])}/12`]];
dashboard.getRange("G9").formulas = [[`${sumifs(`${summarySheet}!$N$2:$N$${summaryLastRow}`, [[summaryScenario, "$B$4"], [summaryFY, '"FY2027"']])}/1000000`]];
dashboard.getRange("I9").formulas = [[`=1+(SUMIFS(${arrSheet}!$I$2:$I$${arrLastRow},${arrSheet}!$A$2:$A$${arrLastRow},$B$4,${arrSheet}!$B$2:$B$${arrLastRow},">=2027-01-01",${arrSheet}!$B$2:$B$${arrLastRow},"<=2027-12-01")+SUMIFS(${arrSheet}!$J$2:$J$${arrLastRow},${arrSheet}!$A$2:$A$${arrLastRow},$B$4,${arrSheet}!$B$2:$B$${arrLastRow},">=2027-01-01",${arrSheet}!$B$2:$B$${arrLastRow},"<=2027-12-01")-SUMIFS(${arrSheet}!$K$2:$K$${arrLastRow},${arrSheet}!$A$2:$A$${arrLastRow},$B$4,${arrSheet}!$B$2:$B$${arrLastRow},">=2027-01-01",${arrSheet}!$B$2:$B$${arrLastRow},"<=2027-12-01")-SUMIFS(${arrSheet}!$L$2:$L$${arrLastRow},${arrSheet}!$A$2:$A$${arrLastRow},$B$4,${arrSheet}!$B$2:$B$${arrLastRow},">=2027-01-01",${arrSheet}!$B$2:$B$${arrLastRow},"<=2027-12-01"))/SUMIFS(${arrSheet}!$G$2:$G$${arrLastRow},${arrSheet}!$A$2:$A$${arrLastRow},$B$4,${arrSheet}!$B$2:$B$${arrLastRow},">=2027-01-01",${arrSheet}!$B$2:$B$${arrLastRow},"<=2027-12-01")`]];
dashboard.getRange("K9").formulas = [[`=IF(G7>=0.18,"Invest",IF(G7>=0.14,"Manage trade-offs","Protect margin and cash"))`]];
dashboard.getRange("A7:F9").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
dashboard.getRange("G7:I9").setNumberFormat("0.0%");
dashboard.getRange("K7").setNumberFormat("#,##0.0");
dashboard.getRange("K9").format.font = { bold: true, color: AMBER };
dashboard.getRange("A7").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
dashboard.getRange("C7").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
dashboard.getRange("E7").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
dashboard.getRange("G7").setNumberFormat("0.0%");
dashboard.getRange("I7").setNumberFormat("0.0%");
dashboard.getRange("A9").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
dashboard.getRange("C9").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
dashboard.getRange("E9").setNumberFormat("0.0%");
dashboard.getRange("G9").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
dashboard.getRange("I9").setNumberFormat("0.0%");

styleSection(dashboard, "A12:D12", "Monthly Trend");
writeMatrix(dashboard, 13, 1, [["Month", "Revenue", "Adjusted EBITDA", "Ending ARR"]]);
for (let i = 0; i < forecastMonths.length; i += 1) {
  const row = 14 + i;
  const month = forecastMonths[i];
  dashboard.getRange(`A${row}:D${row}`).formulas = [[
    `="${month.slice(0, 7)}"`,
    `${sumifs(`${kpiSheet}!$E$2:$E$${kpiLastRow}`, [[kpiScenario, "$B$4"], [kpiMonth, `"${month}"`]])}/1000000`,
    `${sumifs(`${kpiSheet}!$G$2:$G$${kpiLastRow}`, [[kpiScenario, "$B$4"], [kpiMonth, `"${month}"`]])}/1000000`,
    `${sumifs(`${kpiSheet}!$I$2:$I$${kpiLastRow}`, [[kpiScenario, "$B$4"], [kpiMonth, `"${month}"`]])}/1000000`,
  ]];
}
formatBlock(dashboard, "A13:D31");
dashboard.getRange("B14:D31").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
styleSection(dashboard, "F12:L12", "FY2027 Scenario Comparison");
dashboard.getRange("F13:I16").formulas = [
  ['="Scenario"', '="Revenue"', '="Adjusted EBITDA"', '="EBITDA Margin"'],
  ['="Base"', "='Scenario Summary'!B5", "='Scenario Summary'!F5", "='Scenario Summary'!G5"],
  ['="Upside"', "='Scenario Summary'!B6", "='Scenario Summary'!F6", "='Scenario Summary'!G6"],
  ['="Downside"', "='Scenario Summary'!B7", "='Scenario Summary'!F7", "='Scenario Summary'!G7"],
];
formatBlock(dashboard, "F13:I16");
dashboard.getRange("G14:H16").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
dashboard.getRange("I14:I16").setNumberFormat("0.0%");
styleSection(dashboard, "F18:L18", "Risk / Action Notes");
dashboard.getRange("F19:L23").values = [
  ["Watch Item", "Trigger", "Management Action", "", "", "", ""],
  ["Enterprise renewals", "NRR under 102%", "Prioritize renewal saves before new-logo acceleration", "", "", "", ""],
  ["Services starts", "Backlog rises while utilization stays below 75%", "Pull implementation staffing forward or adjust bookings timing", "", "", "", ""],
  ["Hiring delays", "Effective hires trail plan by 2+ months", "Gate demand-generation spend to sales and services capacity", "", "", "", ""],
  ["Collections", "DSO > 40", "Tighten invoice cadence and customer credit-risk follow-up", "", "", "", ""],
];
formatBlock(dashboard, "F19:H23");
dashboard.getRange("F19:H23").format.wrapText = true;
const trendChart = dashboard.charts.add("line", dashboard.getRange("A13:D31"));
trendChart.title.text = "Selected Scenario Monthly Trend ($m)";
trendChart.hasLegend = true;
trendChart.legend = { position: "bottom", textStyle: { fontSize: 9 } };
trendChart.setPosition(dashboard.getRange("A33:F50"));
trendChart.width = 520;
trendChart.height = 280;
const scenarioChart = dashboard.charts.add("bar", dashboard.getRange("F13:H16"));
scenarioChart.title.text = "FY2027 Revenue and EBITDA ($m)";
scenarioChart.hasLegend = true;
scenarioChart.legend = { position: "bottom", textStyle: { fontSize: 9 } };
scenarioChart.barOptions.direction = "column";
scenarioChart.barOptions.grouping = "clustered";
scenarioChart.barOptions.gapWidth = 120;
scenarioChart.setPosition(dashboard.getRange("G33:L50"));
scenarioChart.width = 520;
scenarioChart.height = 280;
setWidths(dashboard, { A: 16, B: 15, C: 18, D: 16, E: 18, F: 20, G: 20, H: 26, I: 15, J: 3, K: 20, L: 18 });

styleTitle(checks, "Checks", "SQL quality controls and Excel cross-checks", 8);
checks.getRange("A4:B4").values = [["MODEL STATUS", ""]];
checks.getRange("B4").formulas = [[`=IF(COUNTIF('SQL Checks'!$E$2:$E$${checksTable.rowCount},"FAIL")=0,"PASS","FAIL")`]];
checks.getRange("A4").format.fill = { color: LIGHT_GRAY };
checks.getRange("B4").format.fill = { color: LIGHT_TEAL };
checks.getRange("B4").format.font = { bold: true, color: GREEN };
styleSection(checks, "A6:F6", "SQL QA Results");
checks.getRange("A7:F21").formulas = Array.from({ length: checksTable.rowCount }, (_, index) => [
  `='SQL Checks'!A${index + 1}`,
  `='SQL Checks'!B${index + 1}`,
  `='SQL Checks'!C${index + 1}`,
  `='SQL Checks'!D${index + 1}`,
  `='SQL Checks'!E${index + 1}`,
  `='SQL Checks'!F${index + 1}`,
]);
formatBlock(checks, "A7:F21");
checks.getRange("A7:F7").format.fill = { color: BLUE };
checks.getRange("A7:F7").format.font = { color: "#FFFFFF", bold: true };
styleSection(checks, "A23:F23", "Excel Cross-Checks");
checks.getRange("A24:F28").values = [
  ["Check", "Excel Value", "SQL Value", "Difference", "Tolerance", "Status"],
  ["Base FY2027 revenue", "", "", "", 0.1, ""],
  ["Base FY2027 adjusted EBITDA", "", "", "", 0.1, ""],
  ["Base ending ARR", "", "", "", 0.1, ""],
  ["Selected scenario formula sync", "", "", "", 0, ""],
];
checks.getRange("B25:F28").formulas = [
  ["='Scenario Summary'!B5", "='SQL Summary'!E5/1000000", "=B25-C25", "", '=IF(ABS(D25)<=E25,"PASS","FAIL")'],
  ["='Scenario Summary'!F5", "='SQL Summary'!H5/1000000", "=B26-C26", "", '=IF(ABS(D26)<=E26,"PASS","FAIL")'],
  ["='Scenario Summary'!H5", "='SQL Summary'!L5/1000000", "=B27-C27", "", '=IF(ABS(D27)<=E27,"PASS","FAIL")'],
  ["='Management Dashboard'!B4", "='README Control'!B4", '=IF(B28=C28,0,1)', "", '=IF(ABS(D28)<=E28,"PASS","FAIL")'],
];
formatBlock(checks, "A24:F28");
checks.getRange("A24:F24").format.fill = { color: BLUE };
checks.getRange("A24:F24").format.font = { color: "#FFFFFF", bold: true };
checks.getRange("B25:D27").setNumberFormat("$#,##0.0;[Red]($#,##0.0);-");
setWidths(checks, { A: 34, B: 18, C: 18, D: 14, E: 12, F: 12 });

for (const sheet of [sqlSummary, sqlKpi, sqlArr, sqlServices, sqlWorkforce, sqlDetail, sqlChecks]) {
  sheet.getUsedRange().format.autofitColumns();
}

await fs.mkdir(path.dirname(OUTPUT_XLSX), { recursive: true });
await fs.mkdir(path.dirname(DASHBOARD_PNG), { recursive: true });
await fs.mkdir(RENDER_DIR, { recursive: true });

const errorScan = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 300 },
  summary: "final formula error scan",
});
console.log(errorScan.ndjson);

const dashboardInspect = await workbook.inspect({
  kind: "table",
  sheetId: "Management Dashboard",
  range: "A1:L23",
  include: "values,formulas",
  tableMaxRows: 24,
  tableMaxCols: 12,
});
console.log(dashboardInspect.ndjson);

const sheetsToRender = [
  ["README Control", "A1:H20"],
  ["Assumptions", "A1:G46"],
  ["Revenue Plan", "A1:S17"],
  ["Workforce Plan", "A1:S14"],
  ["Opex Plan", "A1:S16"],
  ["Scenario Summary", "A1:L14"],
  ["Management Dashboard", "A1:L50"],
  ["Checks", "A1:F28"],
];
for (const [sheetName, range] of sheetsToRender) {
  const blob = await workbook.render({ sheetName, range, scale: 1, format: "png" });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const safeName = sheetName.toLowerCase().replaceAll(/[^a-z0-9]+/g, "_").replaceAll(/^_|_$/g, "");
  await fs.writeFile(path.join(RENDER_DIR, `${safeName}.png`), bytes);
  if (sheetName === "Management Dashboard") {
    const metadata = await sharp(bytes).metadata();
    await sharp(bytes)
      .extract({
        left: 40,
        top: 24,
        width: Math.max(1, (metadata.width ?? 1750) - 40),
        height: Math.max(1, (metadata.height ?? 1088) - 24),
      })
      .toFile(DASHBOARD_PNG);
  }
}

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(OUTPUT_XLSX);
console.log(`Saved workbook: ${OUTPUT_XLSX}`);
console.log(`Saved dashboard screenshot: ${DASHBOARD_PNG}`);
