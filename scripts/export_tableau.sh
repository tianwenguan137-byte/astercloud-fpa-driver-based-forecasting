#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_PATH="$ROOT_DIR/data/database/astercloud_driver_forecast.sqlite"
OUT_DIR="$ROOT_DIR/data/tableau"

if [[ ! -f "$DB_PATH" ]]; then
  echo "Database not found. Run ./scripts/build_database.sh first." >&2
  exit 1
fi

mkdir -p "$OUT_DIR"

export_query() {
  local output_name="$1"
  local sql="$2"
  sqlite3 -header -csv "$DB_PATH" "$sql" > "$OUT_DIR/$output_name"
}

export_query "tableau_plan_versions_pnl_monthly.csv" "
SELECT * FROM v_plan_versions_pnl_monthly
ORDER BY plan_version, month_start;
"

export_query "tableau_forecast_pnl_detail.csv" "
SELECT
  p.scenario_id,
  p.month_start,
  a.account_code,
  a.account_name,
  a.statement_section,
  a.pnl_line,
  d.department_name,
  r.region_name,
  p.business_line,
  p.forecast_layer,
  p.driver,
  p.amount_usd
FROM v_pnl_forecast_detail p
JOIN dim_account a ON a.account_id = p.account_id
JOIN dim_department d ON d.department_id = p.department_id
JOIN dim_region r ON r.region_id = p.region_id
ORDER BY p.scenario_id, p.month_start, a.sort_order, d.department_name, r.region_name;
"

export_query "tableau_forecast_monthly_kpi.csv" "
SELECT * FROM v_forecast_monthly_kpi
ORDER BY scenario_id, month_start;
"

export_query "tableau_arr_bridge.csv" "
SELECT * FROM v_arr_forecast
ORDER BY scenario_id, month_start, region_name, segment;
"

export_query "tableau_services_backlog.csv" "
SELECT
  s.scenario_id,
  s.month_start,
  r.region_name,
  s.project_type,
  s.opening_backlog_usd,
  s.services_bookings_usd,
  s.revenue_capacity_usd,
  s.recognized_revenue_usd,
  s.ending_backlog_usd,
  s.utilization_pct,
  s.contractor_mix_pct
FROM v_services_forecast s
JOIN dim_region r ON r.region_id = s.region_id
ORDER BY s.scenario_id, s.month_start, r.region_name, s.project_type;
"

export_query "tableau_workforce_plan.csv" "
SELECT * FROM v_workforce_forecast
ORDER BY scenario_id, month_start, department_name, region_name;
"

export_query "tableau_cash_forecast.csv" "
SELECT * FROM v_cash_forecast
ORDER BY scenario_id, month_start;
"

export_query "tableau_scenario_summary.csv" "
SELECT * FROM v_scenario_summary
ORDER BY fiscal_year, scenario_id;
"

export_query "tableau_scenario_bridge_fy2027.csv" "
SELECT * FROM v_scenario_bridge_fy2027
ORDER BY scenario_id, metric, bridge_order;
"

export_query "tableau_sensitivity_new_arr_churn.csv" "
SELECT * FROM v_sensitivity_new_arr_churn
ORDER BY new_arr_bookings_multiplier, churn_multiplier;
"

sqlite3 -header -csv "$DB_PATH" < "$ROOT_DIR/sql/03_quality_checks.sql" > "$OUT_DIR/tableau_quality_checks.csv"

echo "Exported Tableau-ready CSV files to $OUT_DIR"
