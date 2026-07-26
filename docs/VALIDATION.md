# Validation Record

Validation date: 2026-07-26  
Forecast start: 2026-07-01  
Forecast end: 2027-12-01  
Random seed: `20260726`  
CSV checksum: `0baebc6c23d47837f13ebb0bebf48ea65c8c1eaf`

## Dataset Inventory

| Table | Rows |
| --- | ---: |
| `dim_date_month` | 36 |
| `dim_region` | 4 |
| `dim_segment` | 3 |
| `dim_department` | 12 |
| `dim_account` | 23 |
| `dim_scenario` | 3 |
| `fact_actual_arr_monthly` | 216 |
| `fact_actual_pnl_monthly` | 2,322 |
| `fact_actual_workforce_monthly` | 792 |
| `fact_actual_services_monthly` | 384 |
| `fact_actual_cash_monthly` | 18 |
| `fact_current_forecast_pnl_monthly` | 486 |
| `scenario_assumptions` | 93 |
| `subscription_segment_assumptions` | 3 |
| `forecast_subscription_pipeline` | 216 |
| `services_opening_backlog` | 16 |
| `services_pipeline_monthly` | 288 |
| `hiring_plan_monthly` | 64 |
| `monthly_operating_drivers` | 18 |
| `sensitivity_driver_grid` | 15 |
| `business_events` | 5 |
| `model_sources` | 5 |

## SQL Quality Checks

All checks passed against `data/database/astercloud_driver_forecast.sqlite`.

| Check | Difference | Tolerance | Result |
| --- | ---: | ---: | --- |
| Forecast horizon has 18 months for each scenario | 0.00 | 0.00 | PASS |
| Forecast horizon starts July 2026 and ends December 2027 | 0.00 | 0.00 | PASS |
| ARR roll-forward reconciles | 0.02 | 0.10 | PASS |
| Forecast ARR starts from June 2026 close | 0.00 | 0.05 | PASS |
| Services backlog roll-forward reconciles | 0.00 | 0.10 | PASS |
| Forecast P&L revenue ties to ARR and services drivers | 0.00 | 0.10 | PASS |
| Workforce payroll ties to compensation accounts | 0.00 | 0.10 | PASS |
| Cash and AR roll-forward reconciles | 0.01 | 0.10 | PASS |
| FY2027 revenue scenario monotonicity | 0.00 | 0.00 | PASS |
| FY2027 adjusted EBITDA scenario monotonicity | 0.00 | 0.00 | PASS |
| Services utilization remains in planning range | 0.00 | 0.00 | PASS |
| Current Q2 forecast has six future months | 0.00 | 0.00 | PASS |
| Sensitivity base case ties to Base FY2027 outputs | 0.00 | 0.10 | PASS |
| Foreign key integrity | 0.00 | 0.00 | PASS |

## Key SQL Outputs

| FY2027 Scenario | Revenue | Gross Margin | Adjusted EBITDA | EBITDA Margin | Ending ARR | Ending FTE |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Base | $195.7m | 73.6% | $32.4m | 16.6% | $187.8m | 470.6 |
| Upside | $209.6m | 74.9% | $39.3m | 18.7% | $205.5m | 481.0 |
| Downside | $173.1m | 71.1% | $24.4m | 14.1% | $159.3m | 434.8 |

## Excel Workbook QA

Workbook: `deliverables/AsterCloud_Driver_Based_Forecast_Model.xlsx`

- Formula error scan matched zero cells containing `#REF!`, `#DIV/0!`, `#VALUE!`, `#NAME?`, or `#N/A`.
- `Checks` worksheet displays `MODEL STATUS: PASS`.
- Excel dashboard KPI values reconcile to `tableau_scenario_summary.csv` and SQL summary views.
- Rendered and visually inspected:
  - README Control
  - Assumptions
  - Revenue Plan
  - Workforce Plan
  - Opex Plan
  - Scenario Summary
  - Management Dashboard
  - Checks
- Dashboard screenshot saved to `assets/executive_dashboard.png`.

## Tableau Extract QA

Generated extracts:

- `tableau_plan_versions_pnl_monthly.csv`
- `tableau_forecast_pnl_detail.csv`
- `tableau_forecast_monthly_kpi.csv`
- `tableau_arr_bridge.csv`
- `tableau_services_backlog.csv`
- `tableau_workforce_plan.csv`
- `tableau_cash_forecast.csv`
- `tableau_scenario_summary.csv`
- `tableau_scenario_bridge_fy2027.csv`
- `tableau_sensitivity_new_arr_churn.csv`
- `tableau_quality_checks.csv`

## Reproduce Validation

```bash
./scripts/run_qa.sh
```

Or step-by-step:

```bash
node scripts/generate_synthetic_data.mjs
./scripts/build_database.sh
./scripts/export_tableau.sh
sqlite3 -header -column data/database/astercloud_driver_forecast.sqlite < sql/03_quality_checks.sql
```
