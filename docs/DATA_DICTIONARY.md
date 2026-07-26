# Data Dictionary

## Conventions

- Dates use ISO format.
- Month fields use the first day of the month.
- Currency is USD.
- Amounts are positive presentation amounts unless explicitly described as a variance or delta.
- Forecast periods run from July 2026 through December 2027.
- `Adjusted EBITDA` excludes depreciation and amortization.

## Dimensions

### `dim_date_month`

Monthly date dimension from January 2025 through December 2027.

| Field | Definition |
| --- | --- |
| `month_start` | Primary key, first day of month |
| `calendar_year`, `calendar_quarter`, `month_number`, `month_name` | Calendar labels |
| `fiscal_year`, `fiscal_quarter` | Calendar-year fiscal labels |
| `period_index` | Sequential month index |
| `forecast_month_index` | 1-18 for forecast months, 0 for actual months |
| `period_status` | Actual or Forecast |

### `dim_region`

North American reporting regions and compensation/revenue weights.

### `dim_segment`

Customer segments: Enterprise, Mid-Market, SMB.

### `dim_department`

Planning departments, function group, cost center, and budget owner.

### `dim_account`

Management P&L account mapping. Includes statement section, P&L line, business line, favorable direction, and sort order.

### `dim_scenario`

Scenario list and descriptions: Base, Upside, Downside.

## Historical Fact Tables

### `fact_actual_arr_monthly`

Actual ARR roll-forward by month, region, and customer segment.

Key fields: `opening_arr_usd`, `new_arr_usd`, `expansion_arr_usd`, `pricing_arr_usd`, `contraction_arr_usd`, `churn_arr_usd`, `ending_arr_usd`, `active_customers`.

### `fact_actual_pnl_monthly`

Actual P&L rows by month, account, department, region, and business line.

### `fact_actual_workforce_monthly`

Actual FTE and personnel cost by month, department, and region.

### `fact_actual_services_monthly`

Actual services recognized revenue, billable hours, bill rate, and gross margin by month, region, and project type.

### `fact_actual_cash_monthly`

Actual billings, collections, ending AR, and DSO by month.

### `fact_current_forecast_pnl_monthly`

Current Q2 2026 forecast P&L rows for July through December 2026.

## Driver And Assumption Tables

### `scenario_assumptions`

Scenario-specific driver inputs, including bookings multipliers, churn multipliers, services utilization deltas, hiring delays, cloud cost, contractor mix, opex rates, and collection rates.

### `subscription_segment_assumptions`

Segment-level annual gross churn, contraction, organic expansion, pricing uplift, and renewal weight assumptions.

### `forecast_subscription_pipeline`

Base new ARR bookings and expansion ARR bookings by forecast month, region, and segment.

### `services_opening_backlog`

June 2026 services backlog by region and project type.

### `services_pipeline_monthly`

Forecast services bookings, bill rates, and recognition rates by forecast month, region, and project type.

### `hiring_plan_monthly`

Planned hires, salary, department, region, and hiring reason.

### `monthly_operating_drivers`

Monthly utilization, available hours per FTE, cloud efficiency, collection risk, and operating inflation factors.

### `sensitivity_driver_grid`

Bookings and churn sensitivity grid used by `v_sensitivity_new_arr_churn`.

### `business_events`

Designed business events used to explain forecast movements.

### `model_sources`

Public calibration sources and model-use notes.

## SQL Views

| View | Purpose |
| --- | --- |
| `v_assumption_pivot` | One-row-per-scenario assumption pivot for calculation views |
| `v_actual_monthly_pnl` | Actual monthly P&L summary |
| `v_current_forecast_monthly_pnl` | Q2 2026 forecast monthly P&L summary |
| `v_arr_forecast` | Recursive forecast ARR roll-forward by scenario, month, region, and segment |
| `v_effective_hires` | Scenario-adjusted effective hires after hiring delay |
| `v_workforce_forecast` | FTE and payroll forecast by scenario, month, department, and region |
| `v_services_capacity_by_type` | Services delivery revenue capacity by scenario, month, region, and project type |
| `v_services_forecast` | Recursive services backlog and recognized revenue forecast |
| `v_pnl_forecast_detail` | Account-level forecast P&L detail |
| `v_forecast_monthly_pnl` | Forecast P&L summary by scenario and month |
| `v_plan_versions_pnl_monthly` | Actual, current forecast, and forecast scenario monthly P&L union |
| `v_cash_forecast` | Billings, collections, AR, and DSO roll-forward |
| `v_forecast_monthly_kpi` | Revenue, margin, ARR, FTE, utilization, backlog, billings, collections, and AR |
| `v_scenario_summary` | FY2026 H2 and FY2027 annual summary |
| `v_scenario_bridge_fy2027` | FY2027 Revenue and Adjusted EBITDA bridge versus Base |
| `v_sensitivity_new_arr_churn` | New ARR bookings and churn sensitivity |
| `v_management_kpi_scorecard` | FY2027 decision scorecard and management posture |

## Tableau Extracts

| Extract | Source |
| --- | --- |
| `tableau_plan_versions_pnl_monthly.csv` | `v_plan_versions_pnl_monthly` |
| `tableau_forecast_pnl_detail.csv` | `v_pnl_forecast_detail` plus account, department, and region labels |
| `tableau_forecast_monthly_kpi.csv` | `v_forecast_monthly_kpi` |
| `tableau_arr_bridge.csv` | `v_arr_forecast` |
| `tableau_services_backlog.csv` | `v_services_forecast` |
| `tableau_workforce_plan.csv` | `v_workforce_forecast` |
| `tableau_cash_forecast.csv` | `v_cash_forecast` |
| `tableau_scenario_summary.csv` | `v_scenario_summary` |
| `tableau_scenario_bridge_fy2027.csv` | `v_scenario_bridge_fy2027` |
| `tableau_sensitivity_new_arr_churn.csv` | `v_sensitivity_new_arr_churn` |
| `tableau_quality_checks.csv` | `sql/03_quality_checks.sql` |
