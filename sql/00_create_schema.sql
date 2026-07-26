PRAGMA foreign_keys = OFF;

DROP VIEW IF EXISTS v_tableau_quality_checks;
DROP VIEW IF EXISTS v_management_kpi_scorecard;
DROP VIEW IF EXISTS v_sensitivity_new_arr_churn;
DROP VIEW IF EXISTS v_scenario_bridge_fy2027;
DROP VIEW IF EXISTS v_scenario_summary;
DROP VIEW IF EXISTS v_forecast_monthly_kpi;
DROP VIEW IF EXISTS v_forecast_monthly_pnl;
DROP VIEW IF EXISTS v_plan_versions_pnl_monthly;
DROP VIEW IF EXISTS v_pnl_forecast_detail;
DROP VIEW IF EXISTS v_cash_forecast;
DROP VIEW IF EXISTS v_services_forecast;
DROP VIEW IF EXISTS v_services_capacity_by_type;
DROP VIEW IF EXISTS v_workforce_forecast;
DROP VIEW IF EXISTS v_effective_hires;
DROP VIEW IF EXISTS v_arr_forecast;
DROP VIEW IF EXISTS v_assumption_pivot;
DROP VIEW IF EXISTS v_actual_monthly_pnl;
DROP VIEW IF EXISTS v_current_forecast_monthly_pnl;

DROP TABLE IF EXISTS model_sources;
DROP TABLE IF EXISTS business_events;
DROP TABLE IF EXISTS sensitivity_driver_grid;
DROP TABLE IF EXISTS monthly_operating_drivers;
DROP TABLE IF EXISTS hiring_plan_monthly;
DROP TABLE IF EXISTS services_pipeline_monthly;
DROP TABLE IF EXISTS services_opening_backlog;
DROP TABLE IF EXISTS forecast_subscription_pipeline;
DROP TABLE IF EXISTS subscription_segment_assumptions;
DROP TABLE IF EXISTS scenario_assumptions;
DROP TABLE IF EXISTS fact_current_forecast_pnl_monthly;
DROP TABLE IF EXISTS fact_actual_cash_monthly;
DROP TABLE IF EXISTS fact_actual_services_monthly;
DROP TABLE IF EXISTS fact_actual_workforce_monthly;
DROP TABLE IF EXISTS fact_actual_pnl_monthly;
DROP TABLE IF EXISTS fact_actual_arr_monthly;
DROP TABLE IF EXISTS dim_scenario;
DROP TABLE IF EXISTS dim_account;
DROP TABLE IF EXISTS dim_department;
DROP TABLE IF EXISTS dim_segment;
DROP TABLE IF EXISTS dim_region;
DROP TABLE IF EXISTS dim_date_month;

CREATE TABLE dim_date_month (
  month_start TEXT PRIMARY KEY,
  calendar_year INTEGER NOT NULL,
  calendar_quarter TEXT NOT NULL,
  month_number INTEGER NOT NULL,
  month_name TEXT NOT NULL,
  fiscal_year TEXT NOT NULL,
  fiscal_quarter TEXT NOT NULL,
  period_index INTEGER NOT NULL,
  forecast_month_index INTEGER NOT NULL,
  period_status TEXT NOT NULL
);

CREATE TABLE dim_region (
  region_id TEXT PRIMARY KEY,
  region_name TEXT NOT NULL,
  primary_hub TEXT NOT NULL,
  country TEXT NOT NULL,
  currency TEXT NOT NULL,
  salary_index REAL NOT NULL,
  revenue_weight REAL NOT NULL
);

CREATE TABLE dim_segment (
  segment TEXT PRIMARY KEY,
  segment_sort INTEGER NOT NULL,
  average_acv_band TEXT NOT NULL,
  planning_motion TEXT NOT NULL
);

CREATE TABLE dim_department (
  department_id TEXT PRIMARY KEY,
  department_name TEXT NOT NULL,
  function_group TEXT NOT NULL,
  cost_center TEXT NOT NULL,
  budget_owner TEXT NOT NULL
);

CREATE TABLE dim_account (
  account_id TEXT PRIMARY KEY,
  account_code TEXT NOT NULL UNIQUE,
  account_name TEXT NOT NULL,
  statement_section TEXT NOT NULL,
  pnl_line TEXT NOT NULL,
  business_line TEXT NOT NULL,
  natural_balance TEXT NOT NULL,
  favorable_direction TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);

CREATE TABLE dim_scenario (
  scenario_id TEXT PRIMARY KEY,
  scenario_sort INTEGER NOT NULL,
  scenario_description TEXT NOT NULL
);

CREATE TABLE fact_actual_arr_monthly (
  month_start TEXT NOT NULL REFERENCES dim_date_month(month_start),
  region_id TEXT NOT NULL REFERENCES dim_region(region_id),
  segment TEXT NOT NULL REFERENCES dim_segment(segment),
  opening_arr_usd REAL NOT NULL,
  new_arr_usd REAL NOT NULL,
  expansion_arr_usd REAL NOT NULL,
  pricing_arr_usd REAL NOT NULL,
  contraction_arr_usd REAL NOT NULL,
  churn_arr_usd REAL NOT NULL,
  ending_arr_usd REAL NOT NULL,
  active_customers INTEGER NOT NULL,
  PRIMARY KEY (month_start, region_id, segment)
);

CREATE TABLE fact_actual_pnl_monthly (
  pnl_row_id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  month_start TEXT NOT NULL REFERENCES dim_date_month(month_start),
  account_id TEXT NOT NULL REFERENCES dim_account(account_id),
  department_id TEXT NOT NULL REFERENCES dim_department(department_id),
  region_id TEXT NOT NULL REFERENCES dim_region(region_id),
  business_line TEXT NOT NULL,
  amount_usd REAL NOT NULL,
  driver TEXT NOT NULL
);

CREATE TABLE fact_actual_workforce_monthly (
  month_start TEXT NOT NULL REFERENCES dim_date_month(month_start),
  department_id TEXT NOT NULL REFERENCES dim_department(department_id),
  region_id TEXT NOT NULL REFERENCES dim_region(region_id),
  fte REAL NOT NULL,
  personnel_cost_usd REAL NOT NULL,
  PRIMARY KEY (month_start, department_id, region_id)
);

CREATE TABLE fact_actual_services_monthly (
  month_start TEXT NOT NULL REFERENCES dim_date_month(month_start),
  region_id TEXT NOT NULL REFERENCES dim_region(region_id),
  project_type TEXT NOT NULL,
  recognized_revenue_usd REAL NOT NULL,
  billable_hours REAL NOT NULL,
  realized_bill_rate_usd REAL NOT NULL,
  gross_margin_pct REAL NOT NULL,
  PRIMARY KEY (month_start, region_id, project_type)
);

CREATE TABLE fact_actual_cash_monthly (
  month_start TEXT PRIMARY KEY REFERENCES dim_date_month(month_start),
  billings_usd REAL NOT NULL,
  collections_usd REAL NOT NULL,
  ending_ar_usd REAL NOT NULL,
  dso REAL NOT NULL
);

CREATE TABLE fact_current_forecast_pnl_monthly (
  pnl_row_id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  month_start TEXT NOT NULL REFERENCES dim_date_month(month_start),
  account_id TEXT NOT NULL REFERENCES dim_account(account_id),
  department_id TEXT NOT NULL REFERENCES dim_department(department_id),
  region_id TEXT NOT NULL REFERENCES dim_region(region_id),
  business_line TEXT NOT NULL,
  amount_usd REAL NOT NULL,
  driver TEXT NOT NULL
);

CREATE TABLE scenario_assumptions (
  assumption_id TEXT PRIMARY KEY,
  scenario_id TEXT NOT NULL REFERENCES dim_scenario(scenario_id),
  assumption_key TEXT NOT NULL,
  value_numeric REAL NOT NULL,
  value_text TEXT NOT NULL,
  unit TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  rationale TEXT NOT NULL,
  UNIQUE (scenario_id, assumption_key)
);

CREATE TABLE subscription_segment_assumptions (
  segment TEXT PRIMARY KEY REFERENCES dim_segment(segment),
  gross_churn_annual_pct REAL NOT NULL,
  contraction_annual_pct REAL NOT NULL,
  organic_expansion_annual_pct REAL NOT NULL,
  pricing_uplift_annual_pct REAL NOT NULL,
  renewal_month_weight REAL NOT NULL
);

CREATE TABLE forecast_subscription_pipeline (
  month_start TEXT NOT NULL REFERENCES dim_date_month(month_start),
  region_id TEXT NOT NULL REFERENCES dim_region(region_id),
  segment TEXT NOT NULL REFERENCES dim_segment(segment),
  base_new_arr_bookings_usd REAL NOT NULL,
  base_expansion_arr_bookings_usd REAL NOT NULL,
  pipeline_stage TEXT NOT NULL,
  PRIMARY KEY (month_start, region_id, segment)
);

CREATE TABLE services_opening_backlog (
  as_of_month TEXT NOT NULL REFERENCES dim_date_month(month_start),
  region_id TEXT NOT NULL REFERENCES dim_region(region_id),
  project_type TEXT NOT NULL,
  opening_backlog_usd REAL NOT NULL,
  PRIMARY KEY (as_of_month, region_id, project_type)
);

CREATE TABLE services_pipeline_monthly (
  month_start TEXT NOT NULL REFERENCES dim_date_month(month_start),
  region_id TEXT NOT NULL REFERENCES dim_region(region_id),
  project_type TEXT NOT NULL,
  base_services_bookings_usd REAL NOT NULL,
  blended_bill_rate_usd REAL NOT NULL,
  revenue_recognition_rate REAL NOT NULL,
  PRIMARY KEY (month_start, region_id, project_type)
);

CREATE TABLE hiring_plan_monthly (
  planned_start_month TEXT NOT NULL REFERENCES dim_date_month(month_start),
  department_id TEXT NOT NULL REFERENCES dim_department(department_id),
  region_id TEXT NOT NULL REFERENCES dim_region(region_id),
  planned_hires REAL NOT NULL,
  avg_annual_salary_usd REAL NOT NULL,
  hiring_reason TEXT NOT NULL,
  PRIMARY KEY (planned_start_month, department_id, region_id)
);

CREATE TABLE monthly_operating_drivers (
  month_start TEXT PRIMARY KEY REFERENCES dim_date_month(month_start),
  base_services_utilization_pct REAL NOT NULL,
  available_hours_per_fte REAL NOT NULL,
  cloud_efficiency_factor REAL NOT NULL,
  collection_risk_factor REAL NOT NULL,
  operating_inflation_pct REAL NOT NULL
);

CREATE TABLE sensitivity_driver_grid (
  sensitivity_id TEXT PRIMARY KEY,
  new_arr_bookings_multiplier REAL NOT NULL,
  churn_multiplier REAL NOT NULL,
  sensitivity_label TEXT NOT NULL
);

CREATE TABLE business_events (
  event_id TEXT PRIMARY KEY,
  event_month TEXT NOT NULL REFERENCES dim_date_month(month_start),
  event_name TEXT NOT NULL,
  affected_area TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE model_sources (
  source_id TEXT PRIMARY KEY,
  source_title TEXT NOT NULL,
  organization TEXT NOT NULL,
  source_period TEXT NOT NULL,
  url TEXT NOT NULL,
  accessed_date TEXT NOT NULL,
  use_in_model TEXT NOT NULL,
  notes TEXT NOT NULL
);

CREATE INDEX idx_actual_pnl_month_account ON fact_actual_pnl_monthly(month_start, account_id);
CREATE INDEX idx_current_forecast_month_account ON fact_current_forecast_pnl_monthly(month_start, account_id);
CREATE INDEX idx_pipeline_month_region_segment ON forecast_subscription_pipeline(month_start, region_id, segment);
CREATE INDEX idx_services_pipeline_month_region_type ON services_pipeline_monthly(month_start, region_id, project_type);
CREATE INDEX idx_hiring_plan_start_dept_region ON hiring_plan_monthly(planned_start_month, department_id, region_id);

PRAGMA foreign_keys = ON;
