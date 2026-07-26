-- 1. Executive scenario summary for the FY2027 Annual Operating Plan
SELECT
  scenario_id,
  fiscal_year,
  ROUND(total_revenue_usd / 1000000.0, 1) AS revenue_usd_m,
  ROUND(gross_margin_pct, 4) AS gross_margin_pct,
  ROUND(adjusted_ebitda_usd / 1000000.0, 1) AS adjusted_ebitda_usd_m,
  ROUND(adjusted_ebitda_margin_pct, 4) AS adjusted_ebitda_margin_pct,
  ROUND(ending_arr_usd / 1000000.0, 1) AS ending_arr_usd_m,
  ROUND(ending_fte, 1) AS ending_fte,
  ROUND(ending_ar_usd / 1000000.0, 1) AS ending_ar_usd_m
FROM v_scenario_summary
WHERE fiscal_year = 'FY2027'
ORDER BY
  CASE scenario_id
    WHEN 'Base' THEN 1
    WHEN 'Upside' THEN 2
    WHEN 'Downside' THEN 3
    ELSE 4
  END;

-- 2. Monthly rolling forecast KPI trend
SELECT
  scenario_id,
  month_start,
  ROUND(total_revenue_usd / 1000000.0, 2) AS revenue_usd_m,
  ROUND(ending_arr_usd / 1000000.0, 2) AS ending_arr_usd_m,
  ROUND(adjusted_ebitda_usd / 1000000.0, 2) AS adjusted_ebitda_usd_m,
  ROUND(adjusted_ebitda_margin_pct, 4) AS adjusted_ebitda_margin_pct,
  ROUND(total_fte, 1) AS total_fte,
  ROUND(services_utilization_pct, 4) AS services_utilization_pct,
  ROUND(collections_usd / 1000000.0, 2) AS collections_usd_m
FROM v_forecast_monthly_kpi
ORDER BY scenario_id, month_start;

-- 3. ARR bridge by scenario, segment, and region
SELECT
  scenario_id,
  month_start,
  region_name,
  segment,
  ROUND(opening_arr_usd / 1000000.0, 2) AS opening_arr_usd_m,
  ROUND(new_arr_usd / 1000000.0, 2) AS new_arr_usd_m,
  ROUND(expansion_arr_usd / 1000000.0, 2) AS expansion_arr_usd_m,
  ROUND(pricing_arr_usd / 1000000.0, 2) AS pricing_arr_usd_m,
  ROUND((contraction_arr_usd + churn_arr_usd) / 1000000.0, 2) AS lost_arr_usd_m,
  ROUND(ending_arr_usd / 1000000.0, 2) AS ending_arr_usd_m
FROM v_arr_forecast
WHERE month_start IN ('2026-07-01', '2026-12-01', '2027-12-01')
ORDER BY scenario_id, month_start, region_name, segment;

-- 4. Services backlog and capacity pressure
SELECT
  scenario_id,
  month_start,
  region_id,
  project_type,
  ROUND(opening_backlog_usd / 1000000.0, 2) AS opening_backlog_usd_m,
  ROUND(services_bookings_usd / 1000000.0, 2) AS services_bookings_usd_m,
  ROUND(revenue_capacity_usd / 1000000.0, 2) AS capacity_revenue_usd_m,
  ROUND(recognized_revenue_usd / 1000000.0, 2) AS recognized_revenue_usd_m,
  ROUND(ending_backlog_usd / 1000000.0, 2) AS ending_backlog_usd_m,
  utilization_pct
FROM v_services_forecast
WHERE month_start IN ('2026-07-01', '2026-12-01', '2027-12-01')
ORDER BY scenario_id, month_start, region_id, project_type;

-- 5. FY2027 scenario bridge versus Base
SELECT
  scenario_id,
  metric,
  bridge_order,
  bridge_item,
  ROUND(amount_usd / 1000000.0, 1) AS amount_usd_m
FROM v_scenario_bridge_fy2027
ORDER BY scenario_id, metric, bridge_order;

-- 6. Workforce plan by department for December 2027
SELECT
  scenario_id,
  department_name,
  ROUND(SUM(ending_fte), 1) AS ending_fte,
  ROUND(SUM(personnel_cost_usd) / 1000000.0, 2) AS monthly_personnel_cost_usd_m
FROM v_workforce_forecast
WHERE month_start = '2027-12-01'
GROUP BY scenario_id, department_name
ORDER BY scenario_id, ending_fte DESC;

-- 7. Sensitivity table for FY2027 new ARR bookings and churn risk
SELECT
  sensitivity_label,
  new_arr_bookings_multiplier,
  churn_multiplier,
  ROUND(estimated_dec_2027_arr_usd / 1000000.0, 1) AS estimated_dec_2027_arr_usd_m,
  ROUND(estimated_fy2027_revenue_usd / 1000000.0, 1) AS estimated_fy2027_revenue_usd_m,
  ROUND(estimated_fy2027_adjusted_ebitda_usd / 1000000.0, 1) AS estimated_fy2027_adjusted_ebitda_usd_m
FROM v_sensitivity_new_arr_churn
ORDER BY new_arr_bookings_multiplier, churn_multiplier;

-- 8. Management scorecard and recommended posture
SELECT
  scenario_id,
  ROUND(total_revenue_usd / 1000000.0, 1) AS fy2027_revenue_usd_m,
  ROUND(adjusted_ebitda_margin_pct, 4) AS adjusted_ebitda_margin_pct,
  ROUND(ending_arr_usd / 1000000.0, 1) AS ending_arr_usd_m,
  forecast_nrr_pct,
  avg_services_utilization_pct,
  management_posture
FROM v_management_kpi_scorecard
ORDER BY
  CASE scenario_id
    WHEN 'Base' THEN 1
    WHEN 'Upside' THEN 2
    WHEN 'Downside' THEN 3
    ELSE 4
  END;
