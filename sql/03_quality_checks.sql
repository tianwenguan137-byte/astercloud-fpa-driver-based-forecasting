WITH
arr AS MATERIALIZED (
  SELECT * FROM v_arr_forecast
),
services AS MATERIALIZED (
  SELECT * FROM v_services_forecast
),
workforce AS MATERIALIZED (
  SELECT * FROM v_workforce_forecast
),
pnl_detail AS MATERIALIZED (
  SELECT * FROM v_pnl_forecast_detail
),
forecast_pnl AS MATERIALIZED (
  SELECT * FROM v_forecast_monthly_pnl
),
cash AS MATERIALIZED (
  SELECT * FROM v_cash_forecast
),
kpi AS MATERIALIZED (
  SELECT * FROM v_forecast_monthly_kpi
),
summary AS MATERIALIZED (
  SELECT * FROM v_scenario_summary
),
current_forecast AS MATERIALIZED (
  SELECT * FROM v_current_forecast_monthly_pnl
),
sensitivity AS MATERIALIZED (
  SELECT * FROM v_sensitivity_new_arr_churn
),
checks AS (
  SELECT
    1 AS check_order,
    'Forecast horizon has 18 months for each scenario' AS check_name,
    CAST((SELECT COUNT(*) FROM (SELECT DISTINCT scenario_id, month_start FROM kpi)) AS REAL) - 54 AS difference,
    0.0 AS tolerance,
    'v_forecast_monthly_kpi' AS fix_location

  UNION ALL

  SELECT
    2,
    'Forecast horizon starts July 2026 and ends December 2027',
    CASE
      WHEN (SELECT MIN(month_start) FROM kpi) = '2026-07-01'
        AND (SELECT MAX(month_start) FROM kpi) = '2027-12-01'
      THEN 0.0 ELSE 1.0
    END,
    0.0,
    'dim_date_month / forecast views'

  UNION ALL

  SELECT
    3,
    'ARR roll-forward reconciles',
    COALESCE(MAX(ABS(ROUND(opening_arr_usd + new_arr_usd + expansion_arr_usd + pricing_arr_usd - contraction_arr_usd - churn_arr_usd - ending_arr_usd, 2))), 0.0),
    0.10,
    'v_arr_forecast'
  FROM arr

  UNION ALL

  SELECT
    4,
    'Forecast ARR starts from June 2026 close',
    COALESCE(MAX(ABS(a.opening_arr_usd - june.ending_arr_usd)), 0.0),
    0.05,
    'fact_actual_arr_monthly / v_arr_forecast'
  FROM arr a
  JOIN fact_actual_arr_monthly june
    ON june.month_start = '2026-06-01'
    AND june.region_id = a.region_id
    AND june.segment = a.segment
  WHERE a.month_start = '2026-07-01'

  UNION ALL

  SELECT
    5,
    'Services backlog roll-forward reconciles',
    COALESCE(MAX(ABS(next.opening_backlog_usd - current.ending_backlog_usd)), 0.0),
    0.10,
    'v_services_forecast'
  FROM services current
  JOIN services next
    ON next.scenario_id = current.scenario_id
    AND next.region_id = current.region_id
    AND next.project_type = current.project_type
    AND next.forecast_month_index = current.forecast_month_index + 1

  UNION ALL

  SELECT
    6,
    'Forecast P&L revenue ties to ARR and services drivers',
    COALESCE(MAX(ABS(p.total_revenue_usd - d.driver_revenue_usd)), 0.0),
    0.10,
    'v_forecast_monthly_pnl / v_arr_forecast / v_services_forecast'
  FROM forecast_pnl p
  JOIN (
    SELECT scenario_id, month_start, ROUND(SUM(revenue_usd), 2) AS driver_revenue_usd
    FROM (
      SELECT scenario_id, month_start, subscription_revenue_usd AS revenue_usd FROM arr
      UNION ALL
      SELECT scenario_id, month_start, recognized_revenue_usd AS revenue_usd FROM services
    )
    GROUP BY scenario_id, month_start
  ) d ON d.scenario_id = p.scenario_id AND d.month_start = p.month_start

  UNION ALL

  SELECT
    7,
    'Workforce payroll ties to compensation accounts',
    ABS(
      ROUND((SELECT SUM(personnel_cost_usd) FROM workforce), 2) -
      ROUND((
        SELECT SUM(amount_usd)
        FROM pnl_detail
        WHERE account_id IN ('A5010', 'A5020', 'A6100', 'A6120', 'A6200', 'A6300')
      ), 2)
    ),
    0.10,
    'v_workforce_forecast / v_pnl_forecast_detail'

  UNION ALL

  SELECT
    8,
    'Cash and AR roll-forward reconciles',
    COALESCE(MAX(ABS(ROUND(opening_ar_usd + billings_usd - collections_usd - ending_ar_usd, 2))), 0.0),
    0.10,
    'v_cash_forecast'
  FROM cash

  UNION ALL

  SELECT
    9,
    'FY2027 revenue scenario monotonicity',
    CASE
      WHEN (SELECT total_revenue_usd FROM summary WHERE scenario_id = 'Upside' AND fiscal_year = 'FY2027') >
           (SELECT total_revenue_usd FROM summary WHERE scenario_id = 'Base' AND fiscal_year = 'FY2027')
       AND (SELECT total_revenue_usd FROM summary WHERE scenario_id = 'Base' AND fiscal_year = 'FY2027') >
           (SELECT total_revenue_usd FROM summary WHERE scenario_id = 'Downside' AND fiscal_year = 'FY2027')
      THEN 0.0 ELSE 1.0
    END,
    0.0,
    'scenario assumptions'

  UNION ALL

  SELECT
    10,
    'FY2027 adjusted EBITDA scenario monotonicity',
    CASE
      WHEN (SELECT adjusted_ebitda_usd FROM summary WHERE scenario_id = 'Upside' AND fiscal_year = 'FY2027') >
           (SELECT adjusted_ebitda_usd FROM summary WHERE scenario_id = 'Base' AND fiscal_year = 'FY2027')
       AND (SELECT adjusted_ebitda_usd FROM summary WHERE scenario_id = 'Base' AND fiscal_year = 'FY2027') >
           (SELECT adjusted_ebitda_usd FROM summary WHERE scenario_id = 'Downside' AND fiscal_year = 'FY2027')
      THEN 0.0 ELSE 1.0
    END,
    0.0,
    'scenario assumptions'

  UNION ALL

  SELECT
    11,
    'Services utilization remains in planning range',
    CAST((SELECT COUNT(*) FROM services WHERE utilization_pct < 0.62 OR utilization_pct > 0.88) AS REAL),
    0.0,
    'monthly_operating_drivers / scenario assumptions'

  UNION ALL

  SELECT
    12,
    'Current Q2 forecast has six future months',
    CAST((SELECT COUNT(DISTINCT month_start) FROM current_forecast) AS REAL) - 6,
    0.0,
    'fact_current_forecast_pnl_monthly'

  UNION ALL

  SELECT
    13,
    'Sensitivity base case ties to Base FY2027 outputs',
    ABS(
      (SELECT estimated_fy2027_adjusted_ebitda_usd FROM sensitivity WHERE new_arr_bookings_multiplier = 1 AND churn_multiplier = 1) -
      (SELECT adjusted_ebitda_usd FROM summary WHERE scenario_id = 'Base' AND fiscal_year = 'FY2027')
    ),
    0.10,
    'v_sensitivity_new_arr_churn'

  UNION ALL

  SELECT
    14,
    'Foreign key integrity',
    CAST((SELECT COUNT(*) FROM pragma_foreign_key_check) AS REAL),
    0.0,
    'database schema'
)
SELECT
  check_order,
  check_name,
  ROUND(difference, 4) AS difference,
  tolerance,
  CASE WHEN ABS(difference) <= tolerance THEN 'PASS' ELSE 'FAIL' END AS status,
  fix_location
FROM checks
ORDER BY check_order;
