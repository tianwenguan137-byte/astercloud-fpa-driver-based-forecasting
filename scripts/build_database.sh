#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_PATH="$ROOT_DIR/data/database/astercloud_driver_forecast.sqlite"
CSV_DIR="$ROOT_DIR/data/csv"

mkdir -p "$ROOT_DIR/data/database"
rm -f "$DB_PATH"

sqlite3 "$DB_PATH" < "$ROOT_DIR/sql/00_create_schema.sql"

import_csv() {
  local table_name="$1"
  local file_path="$CSV_DIR/${table_name}.csv"
  if [[ ! -f "$file_path" ]]; then
    echo "Missing CSV: $file_path" >&2
    exit 1
  fi
  sqlite3 "$DB_PATH" <<SQL
.mode csv
.import --skip 1 "$file_path" "$table_name"
SQL
}

tables=(
  dim_date_month
  dim_region
  dim_segment
  dim_department
  dim_account
  dim_scenario
  fact_actual_arr_monthly
  fact_actual_pnl_monthly
  fact_actual_workforce_monthly
  fact_actual_services_monthly
  fact_actual_cash_monthly
  fact_current_forecast_pnl_monthly
  scenario_assumptions
  subscription_segment_assumptions
  forecast_subscription_pipeline
  services_opening_backlog
  services_pipeline_monthly
  hiring_plan_monthly
  monthly_operating_drivers
  sensitivity_driver_grid
  business_events
  model_sources
)

for table in "${tables[@]}"; do
  import_csv "$table"
done

sqlite3 "$DB_PATH" < "$ROOT_DIR/sql/01_create_views.sql"
sqlite3 "$DB_PATH" "PRAGMA foreign_keys = ON; PRAGMA foreign_key_check;"

echo "Built $DB_PATH"
