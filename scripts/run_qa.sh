#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_PATH="$ROOT_DIR/data/database/astercloud_driver_forecast.sqlite"

node "$ROOT_DIR/scripts/generate_synthetic_data.mjs"
"$ROOT_DIR/scripts/build_database.sh"
"$ROOT_DIR/scripts/export_tableau.sh"

qa_output="$(sqlite3 -header -csv "$DB_PATH" < "$ROOT_DIR/sql/03_quality_checks.sql")"
echo "$qa_output"

if echo "$qa_output" | grep -q "FAIL"; then
  echo "QA failed" >&2
  exit 1
fi

echo "QA passed"
