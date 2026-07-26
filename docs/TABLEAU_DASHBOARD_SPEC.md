# Tableau Dashboard Specification

## Purpose

Design a Tableau workbook for FP&A leadership to review the 18-month rolling forecast and FY2027 AOP scenario range.

No `.twb` file is included. This repository provides directly usable flat extracts and the full dashboard design spec.

## Recommended Data Sources

Load these CSV files from `data/tableau/`:

1. `tableau_forecast_monthly_kpi.csv`
2. `tableau_forecast_pnl_detail.csv`
3. `tableau_arr_bridge.csv`
4. `tableau_services_backlog.csv`
5. `tableau_workforce_plan.csv`
6. `tableau_cash_forecast.csv`
7. `tableau_scenario_summary.csv`
8. `tableau_scenario_bridge_fy2027.csv`
9. `tableau_sensitivity_new_arr_churn.csv`
10. `tableau_quality_checks.csv`

Use relationships rather than physical joins where possible:

- `scenario_id`
- `month_start`
- `region_name`
- `department_name`
- `project_type`
- `segment`

## Global Filters

- Scenario: Base, Upside, Downside.
- Forecast month.
- Fiscal year.
- Region.
- Segment.
- Department.
- Project type.

## Dashboard Pages

### 1. Executive Scenario Overview

Primary source: `tableau_scenario_summary.csv`.

KPI cards:

- FY2027 Revenue.
- FY2027 Adjusted EBITDA.
- Adjusted EBITDA margin.
- Ending ARR.
- Ending FTE.
- Ending AR.

Visuals:

- Scenario comparison bar chart: Revenue and Adjusted EBITDA by scenario.
- Gross margin and EBITDA margin dot plot.
- Decision table with management posture.

### 2. Monthly Rolling Forecast

Primary source: `tableau_forecast_monthly_kpi.csv`.

Visuals:

- Monthly revenue and Adjusted EBITDA trend.
- Ending ARR trend.
- Gross margin and EBITDA margin trend.
- Billings, collections, ending AR, and DSO trend.

Required calculated fields:

```text
Revenue $m = [total_revenue_usd] / 1000000
Adjusted EBITDA $m = [adjusted_ebitda_usd] / 1000000
Ending ARR $m = [ending_arr_usd] / 1000000
Adjusted EBITDA Margin = [adjusted_ebitda_usd] / [total_revenue_usd]
```

### 3. ARR Bridge

Primary source: `tableau_arr_bridge.csv`.

Visuals:

- Monthly ARR bridge by scenario.
- New ARR, expansion, pricing, contraction, and churn by segment.
- Ending ARR by region and segment.

Required calculated fields:

```text
Lost ARR = [contraction_arr_usd] + [churn_arr_usd]
Net ARR Movement = [new_arr_usd] + [expansion_arr_usd] + [pricing_arr_usd] - [contraction_arr_usd] - [churn_arr_usd]
NRR Proxy = 1 + SUM([expansion_arr_usd] + [pricing_arr_usd] - [contraction_arr_usd] - [churn_arr_usd]) / SUM([opening_arr_usd])
```

### 4. Services Capacity And Backlog

Primary source: `tableau_services_backlog.csv`.

Visuals:

- Opening backlog, bookings, recognized revenue, and ending backlog trend.
- Utilization by scenario.
- Revenue capacity versus recognized revenue by project type.
- Contractor mix by scenario.

Calculated fields:

```text
Backlog Burn = [recognized_revenue_usd] / NULLIF([opening_backlog_usd] + [services_bookings_usd], 0)
Capacity Utilization Gap = [revenue_capacity_usd] - [recognized_revenue_usd]
```

### 5. Workforce And Opex

Primary sources: `tableau_workforce_plan.csv` and `tableau_forecast_pnl_detail.csv`.

Visuals:

- Ending FTE by department and month.
- Effective hires by department and scenario.
- Payroll cost trend.
- Opex by P&L line.
- Hiring delay impact by scenario.

Calculated fields:

```text
Payroll $m = [personnel_cost_usd] / 1000000
Opex $m = IF [statement_section] = 'Operating Expense' THEN [amount_usd] / 1000000 END
```

### 6. Scenario Bridge And Sensitivity

Primary sources: `tableau_scenario_bridge_fy2027.csv` and `tableau_sensitivity_new_arr_churn.csv`.

Visuals:

- FY2027 Revenue bridge versus Base.
- FY2027 Adjusted EBITDA bridge versus Base.
- Sensitivity heatmap: new ARR bookings multiplier versus churn multiplier.

Calculated fields:

```text
Bridge Amount $m = [amount_usd] / 1000000
Sensitivity Revenue $m = [estimated_fy2027_revenue_usd] / 1000000
Sensitivity EBITDA $m = [estimated_fy2027_adjusted_ebitda_usd] / 1000000
```

### 7. Data Quality

Primary source: `tableau_quality_checks.csv`.

Visuals:

- PASS/FAIL status table.
- Count of failed checks.
- Difference versus tolerance.

Calculated fields:

```text
Failed Check Flag = IF [status] = 'FAIL' THEN 1 ELSE 0 END
```

## Design Notes

- Use a restrained corporate FP&A visual style.
- Prioritize tables, line charts, bars, and bridge views.
- Avoid decorative backgrounds.
- Put scenario and month filters at the top.
- Use consistent colors: Base neutral blue, Upside green/teal, Downside amber/red.
- Clearly label all values in `$m`, `%`, or `FTE`.
