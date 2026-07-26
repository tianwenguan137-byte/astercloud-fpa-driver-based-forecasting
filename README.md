# AsterCloud Driver-Based Forecasting & Scenario Planning

**Core analytics:** SQL (SQLite) | **Planning model:** Excel | **BI layer:** Tableau-ready CSV extracts | **Support tooling:** Node.js and Shell

An end-to-end FP&A portfolio project for a fictional North American B2B SaaS company with an internal professional-services organization. The model starts from the June 2026 close and builds an 18-month rolling forecast from July 2026 through December 2027, with specific emphasis on the FY2027 Annual Operating Plan.

> All company, customer, workforce, pipeline, billing, and forecast data is synthetic. Public sources are used only to calibrate plausible SaaS and services economics. This repository does not contain or represent real company data.

## Executive Snapshot

![AsterCloud executive dashboard](assets/executive_dashboard.png)

| FY2027 AOP Metric | Base | Upside | Downside |
| --- | ---: | ---: | ---: |
| Revenue | $195.7m | $209.6m | $173.1m |
| Gross margin | 73.6% | 74.9% | 71.1% |
| Adjusted EBITDA | $32.4m | $39.3m | $24.4m |
| Adjusted EBITDA margin | 16.6% | 18.7% | 14.1% |
| Ending ARR | $187.8m | $205.5m | $159.3m |
| Ending headcount | 470.6 FTE | 481.0 FTE | 434.8 FTE |

The modeled management readout: the Base case supports measured FY2027 investment after two H1 2026 enterprise renewal losses, but it requires renewal discipline, services start-date control, and sequenced hiring to protect EBITDA and cash.

## Management Questions

1. How should management translate the June 2026 close into an 18-month rolling forecast?
2. What FY2027 AOP revenue and EBITDA range is implied by bookings, churn, pricing, services backlog, hiring, cloud cost, and collections drivers?
3. Which assumptions move the plan most: new ARR conversion, churn, implementation starts, utilization, or headcount timing?
4. How much investment can the company fund while preserving a mid-teens Adjusted EBITDA margin?
5. What Tableau extracts would a Finance Analytics / BI team need to build a leadership dashboard?

## Deliverables

- [`deliverables/AsterCloud_Driver_Based_Forecast_Model.xlsx`](deliverables/AsterCloud_Driver_Based_Forecast_Model.xlsx): formula-driven Excel planning model with Control, Assumptions, Revenue Plan, Workforce Plan, Opex Plan, Scenario Summary, Dashboard, Checks, source tabs, and SQL extracts.
- [`data/database/astercloud_driver_forecast.sqlite`](data/database/astercloud_driver_forecast.sqlite): reusable SQLite database.
- [`sql/`](sql/): schema, reusable forecast views, analysis queries, and quality checks.
- [`data/csv/`](data/csv/): normalized source, assumption, driver, and historical-anchor CSVs.
- [`data/tableau/`](data/tableau/): flat Tableau-ready extracts for scenario P&L, KPI, ARR bridge, services backlog, workforce, cash, bridge, sensitivity, and QA.
- [`docs/DATA_METHODOLOGY.md`](docs/DATA_METHODOLOGY.md): data generation logic, public calibration sources, assumptions, and limitations.
- [`docs/DATA_DICTIONARY.md`](docs/DATA_DICTIONARY.md): table, field, and SQL view definitions.
- [`docs/VALIDATION.md`](docs/VALIDATION.md): row counts, SQL QA, Excel QA, and reproducibility checks.
- [`docs/TABLEAU_DASHBOARD_SPEC.md`](docs/TABLEAU_DASHBOARD_SPEC.md): dashboard pages, filters, KPIs, joins, and calculated fields.
- [`docs/INTERVIEW_TALK_TRACK.md`](docs/INTERVIEW_TALK_TRACK.md): concise interview narrative for Corporate FP&A, Strategic Finance, Revenue Finance, GTM Finance, and Finance Analytics roles.

## SQL-First Model Design

The project separates inputs, calculations, and outputs:

1. **Driver and assumption inputs** live in normalized CSV tables such as `scenario_assumptions`, `forecast_subscription_pipeline`, `services_pipeline_monthly`, `hiring_plan_monthly`, and `monthly_operating_drivers`.
2. **Calculation logic** lives in SQL views, including recursive ARR, services backlog, workforce, and cash roll-forwards.
3. **Outputs** are SQL-generated P&L, KPI, bridge, sensitivity, Tableau, and Excel layers.

The model does not hardcode final revenue or EBITDA outputs into the story. Outputs flow from drivers through SQL.

```mermaid
erDiagram
  DIM_SCENARIO ||--o{ SCENARIO_ASSUMPTIONS : controls
  DIM_DATE_MONTH ||--o{ FORECAST_SUBSCRIPTION_PIPELINE : schedules
  DIM_REGION ||--o{ FORECAST_SUBSCRIPTION_PIPELINE : allocates
  DIM_SEGMENT ||--o{ FORECAST_SUBSCRIPTION_PIPELINE : prices
  DIM_REGION ||--o{ SERVICES_PIPELINE_MONTHLY : allocates
  DIM_DEPARTMENT ||--o{ HIRING_PLAN_MONTHLY : hires
  DIM_ACCOUNT ||--o{ FACT_ACTUAL_PNL_MONTHLY : maps
  DIM_ACCOUNT ||--o{ FACT_CURRENT_FORECAST_PNL_MONTHLY : maps
```

Key SQL views:

- `v_arr_forecast`: recursive monthly ARR roll-forward by scenario, region, and segment.
- `v_services_forecast`: recursive services backlog and revenue recognition by scenario, region, and project type.
- `v_workforce_forecast`: FTE and payroll plan with scenario-specific hiring delays.
- `v_pnl_forecast_detail`: account-level forecast P&L detail from revenue, cost, workforce, and opex drivers.
- `v_cash_forecast`: billings, collections, and AR roll-forward.
- `v_scenario_summary`, `v_scenario_bridge_fy2027`, `v_sensitivity_new_arr_churn`: management outputs.

## Reproduce

Requirements for the data and SQL rebuild: Node.js and SQLite.

```bash
node scripts/generate_synthetic_data.mjs
./scripts/build_database.sh
./scripts/export_tableau.sh
sqlite3 -header -column \
  data/database/astercloud_driver_forecast.sqlite \
  < sql/03_quality_checks.sql
```

Run the management analysis queries:

```bash
sqlite3 -header -column \
  data/database/astercloud_driver_forecast.sqlite \
  < sql/02_analysis_queries.sql
```

Run the complete data/SQL/Tableau QA workflow:

```bash
./scripts/run_qa.sh
```

The Excel workbook is committed as a deliverable. The workbook builder is support tooling for the Codex workspace runtime and uses `@oai/artifact-tool` to author and render the `.xlsx` file.

## Important Conventions

- Currency is USD.
- Revenue and expense fact tables store positive presentation amounts.
- Adjusted EBITDA excludes depreciation and amortization.
- Forecast horizon is July 2026 through December 2027.
- FY2027 is the main AOP year.
- Scenario order is Base, Upside, Downside.
- Random seed is `20260726`; current CSV checksum is tracked in `data/manifest.json`.

## Portfolio Positioning

This repository is built for North American Corporate FP&A, Strategic Finance, Revenue Finance, GTM Finance, and Finance Analytics / BI roles. It demonstrates the work behind the executive dashboard: driver design, SQL modeling, scenario management, forecast controls, Excel planning, Tableau extract design, and business communication.
