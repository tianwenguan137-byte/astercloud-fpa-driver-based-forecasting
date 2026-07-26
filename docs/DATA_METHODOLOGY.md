# Data Methodology

## Objective

This project creates a safe, synthetic FP&A planning dataset for `AsterCloud Solutions Inc.`, a fictional North American B2B SaaS company with subscription software revenue and an internal professional-services organization.

The dataset is designed to support:

- driver-based rolling forecasts;
- FY2027 Annual Operating Plan scenario planning;
- ARR and revenue retention analysis;
- services backlog, bill-rate, utilization, and capacity planning;
- headcount, hiring-delay, payroll, and opex planning;
- cash collections and AR roll-forward;
- Tableau-ready executive dashboard extracts.

## Relationship To The First AsterCloud Project

The first AsterCloud project is a June 2026 monthly reporting package. This second project uses the same fictional company profile and June 2026 close context, but it is a standalone repository and does not modify the first project.

Key inherited anchors:

- June 2026 ending ARR: about $117.8m.
- June 2026 headcount: about 422.6 FTE.
- H1 2026 actual revenue: about $69.6m.
- Q2 2026 forecast context: enterprise renewal losses, services timing pressure, hiring delays, and cloud unit-cost savings.

## Public Calibration Sources

| Source | Model Use |
| --- | --- |
| Workday FY2025 Form 10-K: https://www.sec.gov/Archives/edgar/data/1327811/000132781125000056/wday-20250131.htm | Subscription/services mix, retention vocabulary, ratable subscription revenue, services recognition, and cost taxonomy |
| Globant 2024 Form 20-F: https://www.sec.gov/Archives/edgar/data/1557860/000162828025009110/glob-20241231.htm | Services economics, bill-rate, utilization, contractor mix, and margin ranges |
| SaaS Capital private SaaS growth benchmark: https://www.saas-capital.com/research/private-saas-company-growth-rate-benchmarks/ | Private B2B SaaS growth and NRR reasonableness |
| BLS compensation data: https://www.bls.gov/news.release/archives/ecec_09122025.htm and https://www.bls.gov/oes/2024/may/oes_ind.htm | Compensation, benefits load, and geographic salary calibration |

Public data is used only for broad calibration. AsterCloud is not a scaled copy of any public company.

## Data Layers

### Historical Anchor Layer

Historical tables cover January 2025 through June 2026:

- actual ARR by region and segment;
- actual P&L by account, department, region, and business line;
- actual workforce by department and region;
- actual services revenue by region and project type;
- actual billings, collections, AR, and DSO.

The June 2026 close is the starting point for all forecast roll-forwards.

### Driver And Assumption Layer

Forecast input tables include:

- `scenario_assumptions`: scenario multipliers and rates;
- `subscription_segment_assumptions`: segment-level churn, contraction, expansion, and pricing assumptions;
- `forecast_subscription_pipeline`: base new ARR and expansion ARR pipeline by month, region, and segment;
- `services_opening_backlog` and `services_pipeline_monthly`: services backlog, bookings, bill rates, and recognition rates;
- `hiring_plan_monthly`: planned hires by month, department, and region;
- `monthly_operating_drivers`: utilization, cloud efficiency, collections, and inflation factors.

### SQL Calculation Layer

SQL views perform the model calculations:

- ARR roll-forward uses a recursive CTE by scenario, month, region, and segment.
- Services backlog roll-forward uses a recursive CTE by scenario, month, region, and project type.
- Workforce planning converts planned hires into effective hires after scenario-specific start-date delays.
- P&L detail converts revenue, workforce, cloud, contractor, commission, and opex drivers into account-level forecast amounts.
- Cash roll-forward calculates billings, collections, ending AR, and DSO.

### Output Layer

Outputs include:

- scenario P&L detail;
- monthly KPI extract;
- FY2027 summary;
- scenario bridge;
- sensitivity table;
- Tableau extracts;
- formula-driven Excel planning model.

## Designed Business Events

1. Two H1 2026 enterprise renewal losses reduce the June close ARR base.
2. Services start-date pressure affects backlog conversion and utilization.
3. A cloud commitment renegotiation improves subscription unit cost in Base and Upside.
4. Hiring delays affect sales, implementation, support, and product capacity.
5. FY2027 AOP investment must balance ARR growth, services capacity, EBITDA margin, and collections.

## Reproducibility

- Random seed: `20260726`.
- CSV checksum is stored in `data/manifest.json`.
- `scripts/generate_synthetic_data.mjs` regenerates normalized CSV inputs.
- `scripts/build_database.sh` rebuilds SQLite.
- `scripts/export_tableau.sh` regenerates Tableau extracts.
- `scripts/run_qa.sh` runs the full data rebuild and quality-control flow.

## Limitations

- This is a management FP&A model, not a full GAAP ledger.
- It excludes deferred revenue, tax, stock compensation, deferred commissions, balance sheet, and full cash flow statement mechanics.
- It models collections and AR at a management-planning level, not invoice-level subledger detail.
- It is synthetic and safe to publish. It must not be described as real customer, employee, or company data.
