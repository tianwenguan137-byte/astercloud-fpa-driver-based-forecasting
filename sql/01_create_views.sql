CREATE VIEW v_assumption_pivot AS
SELECT
  scenario_id,
  MAX(CASE WHEN assumption_key = 'new_arr_multiplier' THEN value_numeric END) AS new_arr_multiplier,
  MAX(CASE WHEN assumption_key = 'expansion_multiplier' THEN value_numeric END) AS expansion_multiplier,
  MAX(CASE WHEN assumption_key = 'churn_multiplier' THEN value_numeric END) AS churn_multiplier,
  MAX(CASE WHEN assumption_key = 'contraction_multiplier' THEN value_numeric END) AS contraction_multiplier,
  MAX(CASE WHEN assumption_key = 'pricing_multiplier' THEN value_numeric END) AS pricing_multiplier,
  MAX(CASE WHEN assumption_key = 'activation_timing_pct' THEN value_numeric END) AS activation_timing_pct,
  MAX(CASE WHEN assumption_key = 'services_bookings_multiplier' THEN value_numeric END) AS services_bookings_multiplier,
  MAX(CASE WHEN assumption_key = 'utilization_delta_pct' THEN value_numeric END) AS utilization_delta_pct,
  MAX(CASE WHEN assumption_key = 'hiring_delay_months' THEN value_numeric END) AS hiring_delay_months,
  MAX(CASE WHEN assumption_key = 'hiring_plan_multiplier' THEN value_numeric END) AS hiring_plan_multiplier,
  MAX(CASE WHEN assumption_key = 'monthly_attrition_pct' THEN value_numeric END) AS monthly_attrition_pct,
  MAX(CASE WHEN assumption_key = 'salary_merit_pct' THEN value_numeric END) AS salary_merit_pct,
  MAX(CASE WHEN assumption_key = 'benefits_load_pct' THEN value_numeric END) AS benefits_load_pct,
  MAX(CASE WHEN assumption_key = 'contractor_mix_pct' THEN value_numeric END) AS contractor_mix_pct,
  MAX(CASE WHEN assumption_key = 'cloud_cost_pct_of_subscription_revenue' THEN value_numeric END) AS cloud_cost_pct_of_subscription_revenue,
  MAX(CASE WHEN assumption_key = 'subscription_tools_pct' THEN value_numeric END) AS subscription_tools_pct,
  MAX(CASE WHEN assumption_key = 'service_travel_pct' THEN value_numeric END) AS service_travel_pct,
  MAX(CASE WHEN assumption_key = 'commission_rate_new_arr' THEN value_numeric END) AS commission_rate_new_arr,
  MAX(CASE WHEN assumption_key = 'service_commission_rate' THEN value_numeric END) AS service_commission_rate,
  MAX(CASE WHEN assumption_key = 'marketing_program_pct_of_revenue' THEN value_numeric END) AS marketing_program_pct_of_revenue,
  MAX(CASE WHEN assumption_key = 'eng_tools_per_rd_fte_month' THEN value_numeric END) AS eng_tools_per_rd_fte_month,
  MAX(CASE WHEN assumption_key = 'facilities_per_fte_month' THEN value_numeric END) AS facilities_per_fte_month,
  MAX(CASE WHEN assumption_key = 'it_software_per_fte_month' THEN value_numeric END) AS it_software_per_fte_month,
  MAX(CASE WHEN assumption_key = 'professional_fees_monthly' THEN value_numeric END) AS professional_fees_monthly,
  MAX(CASE WHEN assumption_key = 'recruiting_cost_per_hire' THEN value_numeric END) AS recruiting_cost_per_hire,
  MAX(CASE WHEN assumption_key = 'corporate_travel_pct_of_revenue' THEN value_numeric END) AS corporate_travel_pct_of_revenue,
  MAX(CASE WHEN assumption_key = 'bad_debt_pct_of_revenue' THEN value_numeric END) AS bad_debt_pct_of_revenue,
  MAX(CASE WHEN assumption_key = 'depreciation_monthly' THEN value_numeric END) AS depreciation_monthly,
  MAX(CASE WHEN assumption_key = 'collection_current_pct' THEN value_numeric END) AS collection_current_pct,
  MAX(CASE WHEN assumption_key = 'collection_lag1_pct' THEN value_numeric END) AS collection_lag1_pct,
  MAX(CASE WHEN assumption_key = 'collection_lag2_pct' THEN value_numeric END) AS collection_lag2_pct
FROM scenario_assumptions
GROUP BY scenario_id;

CREATE VIEW v_actual_monthly_pnl AS
SELECT
  p.month_start,
  p.version,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Subscription Revenue' THEN p.amount_usd ELSE 0 END), 2) AS subscription_revenue_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Professional Services Revenue' THEN p.amount_usd ELSE 0 END), 2) AS services_revenue_usd,
  ROUND(SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END), 2) AS total_revenue_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Cost of Subscription' THEN p.amount_usd ELSE 0 END), 2) AS cost_of_subscription_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Cost of Services' THEN p.amount_usd ELSE 0 END), 2) AS cost_of_services_usd,
  ROUND(
    SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
    SUM(CASE WHEN a.statement_section = 'Cost of Revenue' THEN p.amount_usd ELSE 0 END),
    2
  ) AS gross_profit_usd,
  ROUND(
    (
      SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
      SUM(CASE WHEN a.statement_section = 'Cost of Revenue' THEN p.amount_usd ELSE 0 END)
    ) / NULLIF(SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END), 0),
    4
  ) AS gross_margin_pct,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Sales & Marketing' THEN p.amount_usd ELSE 0 END), 2) AS sales_marketing_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Research & Development' THEN p.amount_usd ELSE 0 END), 2) AS research_development_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'General & Administrative' THEN p.amount_usd ELSE 0 END), 2) AS general_administrative_usd,
  ROUND(
    SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
    SUM(CASE WHEN a.statement_section IN ('Cost of Revenue', 'Operating Expense') THEN p.amount_usd ELSE 0 END),
    2
  ) AS adjusted_ebitda_usd,
  ROUND(
    (
      SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
      SUM(CASE WHEN a.statement_section IN ('Cost of Revenue', 'Operating Expense') THEN p.amount_usd ELSE 0 END)
    ) / NULLIF(SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END), 0),
    4
  ) AS adjusted_ebitda_margin_pct,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Depreciation & Amortization' THEN p.amount_usd ELSE 0 END), 2) AS depreciation_amortization_usd,
  ROUND(
    SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
    SUM(CASE WHEN a.statement_section IN ('Cost of Revenue', 'Operating Expense', 'D&A') THEN p.amount_usd ELSE 0 END),
    2
  ) AS operating_income_usd
FROM fact_actual_pnl_monthly p
JOIN dim_account a ON a.account_id = p.account_id
GROUP BY p.month_start, p.version;

CREATE VIEW v_current_forecast_monthly_pnl AS
SELECT
  p.month_start,
  p.version,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Subscription Revenue' THEN p.amount_usd ELSE 0 END), 2) AS subscription_revenue_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Professional Services Revenue' THEN p.amount_usd ELSE 0 END), 2) AS services_revenue_usd,
  ROUND(SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END), 2) AS total_revenue_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Cost of Subscription' THEN p.amount_usd ELSE 0 END), 2) AS cost_of_subscription_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Cost of Services' THEN p.amount_usd ELSE 0 END), 2) AS cost_of_services_usd,
  ROUND(
    SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
    SUM(CASE WHEN a.statement_section = 'Cost of Revenue' THEN p.amount_usd ELSE 0 END),
    2
  ) AS gross_profit_usd,
  ROUND(
    (
      SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
      SUM(CASE WHEN a.statement_section = 'Cost of Revenue' THEN p.amount_usd ELSE 0 END)
    ) / NULLIF(SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END), 0),
    4
  ) AS gross_margin_pct,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Sales & Marketing' THEN p.amount_usd ELSE 0 END), 2) AS sales_marketing_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Research & Development' THEN p.amount_usd ELSE 0 END), 2) AS research_development_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'General & Administrative' THEN p.amount_usd ELSE 0 END), 2) AS general_administrative_usd,
  ROUND(
    SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
    SUM(CASE WHEN a.statement_section IN ('Cost of Revenue', 'Operating Expense') THEN p.amount_usd ELSE 0 END),
    2
  ) AS adjusted_ebitda_usd,
  ROUND(
    (
      SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
      SUM(CASE WHEN a.statement_section IN ('Cost of Revenue', 'Operating Expense') THEN p.amount_usd ELSE 0 END)
    ) / NULLIF(SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END), 0),
    4
  ) AS adjusted_ebitda_margin_pct,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Depreciation & Amortization' THEN p.amount_usd ELSE 0 END), 2) AS depreciation_amortization_usd,
  ROUND(
    SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
    SUM(CASE WHEN a.statement_section IN ('Cost of Revenue', 'Operating Expense', 'D&A') THEN p.amount_usd ELSE 0 END),
    2
  ) AS operating_income_usd
FROM fact_current_forecast_pnl_monthly p
JOIN dim_account a ON a.account_id = p.account_id
GROUP BY p.month_start, p.version;

CREATE VIEW v_arr_forecast AS
WITH RECURSIVE arr AS (
  SELECT
    s.scenario_id,
    m.month_start,
    m.forecast_month_index,
    a.region_id,
    a.segment,
    a.ending_arr_usd AS opening_arr_usd,
    p.base_new_arr_bookings_usd * ap.new_arr_multiplier * ap.activation_timing_pct AS new_arr_usd,
    (a.ending_arr_usd * seg.organic_expansion_annual_pct / 12.0 * ap.expansion_multiplier) +
      (p.base_expansion_arr_bookings_usd * ap.expansion_multiplier) AS expansion_arr_usd,
    a.ending_arr_usd * seg.pricing_uplift_annual_pct / 12.0 * ap.pricing_multiplier AS pricing_arr_usd,
    a.ending_arr_usd * seg.contraction_annual_pct / 12.0 * ap.contraction_multiplier AS contraction_arr_usd,
    a.ending_arr_usd * seg.gross_churn_annual_pct / 12.0 * ap.churn_multiplier AS churn_arr_usd,
    a.ending_arr_usd +
      (p.base_new_arr_bookings_usd * ap.new_arr_multiplier * ap.activation_timing_pct) +
      ((a.ending_arr_usd * seg.organic_expansion_annual_pct / 12.0 * ap.expansion_multiplier) +
        (p.base_expansion_arr_bookings_usd * ap.expansion_multiplier)) +
      (a.ending_arr_usd * seg.pricing_uplift_annual_pct / 12.0 * ap.pricing_multiplier) -
      (a.ending_arr_usd * seg.contraction_annual_pct / 12.0 * ap.contraction_multiplier) -
      (a.ending_arr_usd * seg.gross_churn_annual_pct / 12.0 * ap.churn_multiplier) AS ending_arr_usd
  FROM dim_scenario s
  JOIN v_assumption_pivot ap ON ap.scenario_id = s.scenario_id
  JOIN dim_date_month m ON m.forecast_month_index = 1
  JOIN fact_actual_arr_monthly a ON a.month_start = '2026-06-01'
  JOIN subscription_segment_assumptions seg ON seg.segment = a.segment
  JOIN forecast_subscription_pipeline p
    ON p.month_start = m.month_start
    AND p.region_id = a.region_id
    AND p.segment = a.segment

  UNION ALL

  SELECT
    arr.scenario_id,
    m.month_start,
    m.forecast_month_index,
    arr.region_id,
    arr.segment,
    arr.ending_arr_usd AS opening_arr_usd,
    p.base_new_arr_bookings_usd * ap.new_arr_multiplier * ap.activation_timing_pct AS new_arr_usd,
    (arr.ending_arr_usd * seg.organic_expansion_annual_pct / 12.0 * ap.expansion_multiplier) +
      (p.base_expansion_arr_bookings_usd * ap.expansion_multiplier) AS expansion_arr_usd,
    arr.ending_arr_usd * seg.pricing_uplift_annual_pct / 12.0 * ap.pricing_multiplier AS pricing_arr_usd,
    arr.ending_arr_usd * seg.contraction_annual_pct / 12.0 * ap.contraction_multiplier AS contraction_arr_usd,
    arr.ending_arr_usd * seg.gross_churn_annual_pct / 12.0 * ap.churn_multiplier AS churn_arr_usd,
    arr.ending_arr_usd +
      (p.base_new_arr_bookings_usd * ap.new_arr_multiplier * ap.activation_timing_pct) +
      ((arr.ending_arr_usd * seg.organic_expansion_annual_pct / 12.0 * ap.expansion_multiplier) +
        (p.base_expansion_arr_bookings_usd * ap.expansion_multiplier)) +
      (arr.ending_arr_usd * seg.pricing_uplift_annual_pct / 12.0 * ap.pricing_multiplier) -
      (arr.ending_arr_usd * seg.contraction_annual_pct / 12.0 * ap.contraction_multiplier) -
      (arr.ending_arr_usd * seg.gross_churn_annual_pct / 12.0 * ap.churn_multiplier) AS ending_arr_usd
  FROM arr
  JOIN dim_date_month m ON m.forecast_month_index = arr.forecast_month_index + 1
  JOIN v_assumption_pivot ap ON ap.scenario_id = arr.scenario_id
  JOIN subscription_segment_assumptions seg ON seg.segment = arr.segment
  JOIN forecast_subscription_pipeline p
    ON p.month_start = m.month_start
    AND p.region_id = arr.region_id
    AND p.segment = arr.segment
  WHERE m.forecast_month_index BETWEEN 2 AND 18
)
SELECT
  arr.scenario_id,
  arr.month_start,
  arr.forecast_month_index,
  arr.region_id,
  r.region_name,
  arr.segment,
  ROUND(arr.opening_arr_usd, 2) AS opening_arr_usd,
  ROUND(arr.new_arr_usd, 2) AS new_arr_usd,
  ROUND(arr.expansion_arr_usd, 2) AS expansion_arr_usd,
  ROUND(arr.pricing_arr_usd, 2) AS pricing_arr_usd,
  ROUND(arr.contraction_arr_usd, 2) AS contraction_arr_usd,
  ROUND(arr.churn_arr_usd, 2) AS churn_arr_usd,
  ROUND(arr.ending_arr_usd, 2) AS ending_arr_usd,
  ROUND((arr.opening_arr_usd + arr.ending_arr_usd) / 24.0, 2) AS subscription_revenue_usd,
  CAST(ROUND(arr.ending_arr_usd / NULLIF(june.ending_arr_usd / june.active_customers, 0), 0) AS INTEGER) AS active_customers
FROM arr
JOIN dim_region r ON r.region_id = arr.region_id
JOIN fact_actual_arr_monthly june
  ON june.month_start = '2026-06-01'
  AND june.region_id = arr.region_id
  AND june.segment = arr.segment;

CREATE VIEW v_effective_hires AS
SELECT
  s.scenario_id,
  m.month_start,
  h.department_id,
  h.region_id,
  ROUND(SUM(h.planned_hires * ap.hiring_plan_multiplier), 2) AS effective_hires
FROM dim_scenario s
JOIN v_assumption_pivot ap ON ap.scenario_id = s.scenario_id
JOIN dim_date_month m ON m.forecast_month_index BETWEEN 1 AND 18
LEFT JOIN hiring_plan_monthly h
  ON date(h.planned_start_month, printf('+%d months', CAST(ap.hiring_delay_months AS INTEGER))) = m.month_start
GROUP BY s.scenario_id, m.month_start, h.department_id, h.region_id
HAVING h.department_id IS NOT NULL;

CREATE VIEW v_workforce_forecast AS
WITH baseline AS (
  SELECT
    month_start,
    department_id,
    region_id,
    fte AS beginning_fte,
    personnel_cost_usd / NULLIF(fte, 0) AS beginning_cost_per_fte
  FROM fact_actual_workforce_monthly
  WHERE month_start = '2026-06-01'
),
grid AS (
  SELECT
    s.scenario_id,
    m.month_start,
    m.forecast_month_index,
    b.department_id,
    b.region_id,
    b.beginning_fte,
    b.beginning_cost_per_fte,
    COALESCE(e.effective_hires, 0) AS effective_hires,
    ap.monthly_attrition_pct,
    ap.salary_merit_pct
  FROM dim_scenario s
  JOIN v_assumption_pivot ap ON ap.scenario_id = s.scenario_id
  JOIN dim_date_month m ON m.forecast_month_index BETWEEN 1 AND 18
  JOIN baseline b
  LEFT JOIN v_effective_hires e
    ON e.scenario_id = s.scenario_id
    AND e.month_start = m.month_start
    AND e.department_id = b.department_id
    AND e.region_id = b.region_id
),
calc AS (
  SELECT
    grid.*,
    SUM(effective_hires) OVER (
      PARTITION BY scenario_id, department_id, region_id
      ORDER BY forecast_month_index
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS cumulative_hires
  FROM grid
)
SELECT
  c.scenario_id,
  c.month_start,
  c.forecast_month_index,
  c.department_id,
  d.department_name,
  d.function_group,
  c.region_id,
  r.region_name,
  ROUND(c.beginning_fte, 2) AS beginning_fte,
  ROUND(c.effective_hires, 2) AS effective_hires,
  ROUND(c.beginning_fte * c.monthly_attrition_pct, 2) AS modeled_attrition_fte,
  ROUND(MAX(0, c.beginning_fte + c.cumulative_hires - (c.beginning_fte * c.monthly_attrition_pct * c.forecast_month_index)), 2) AS ending_fte,
  ROUND(
    MAX(0, c.beginning_fte + c.cumulative_hires - (c.beginning_fte * c.monthly_attrition_pct * c.forecast_month_index)) *
      c.beginning_cost_per_fte *
      (1 + c.salary_merit_pct * (CASE WHEN strftime('%Y', c.month_start) = '2027' THEN 1 ELSE c.forecast_month_index / 18.0 END)),
    2
  ) AS personnel_cost_usd
FROM calc c
JOIN dim_department d ON d.department_id = c.department_id
JOIN dim_region r ON r.region_id = c.region_id;

CREATE VIEW v_services_capacity_by_type AS
WITH service_fte AS (
  SELECT
    scenario_id,
    month_start,
    region_id,
    SUM(ending_fte) AS services_fte
  FROM v_workforce_forecast
  WHERE department_id = 'D03'
  GROUP BY scenario_id, month_start, region_id
),
pipeline_share AS (
  SELECT
    p.*,
    p.base_services_bookings_usd / NULLIF(SUM(p.base_services_bookings_usd) OVER (PARTITION BY p.month_start, p.region_id), 0) AS project_type_capacity_share
  FROM services_pipeline_monthly p
)
SELECT
  f.scenario_id,
  p.month_start,
  d.forecast_month_index,
  p.region_id,
  p.project_type,
  p.blended_bill_rate_usd,
  ROUND(MAX(0.62, MIN(0.88, od.base_services_utilization_pct + ap.utilization_delta_pct)), 4) AS utilization_pct,
  ap.contractor_mix_pct,
  ROUND(
    f.services_fte *
      od.available_hours_per_fte *
      MAX(0.62, MIN(0.88, od.base_services_utilization_pct + ap.utilization_delta_pct)) *
      (1 + ap.contractor_mix_pct) *
      p.blended_bill_rate_usd *
      p.project_type_capacity_share,
    2
  ) AS revenue_capacity_usd
FROM service_fte f
JOIN v_assumption_pivot ap ON ap.scenario_id = f.scenario_id
JOIN dim_date_month d ON d.month_start = f.month_start
JOIN monthly_operating_drivers od ON od.month_start = f.month_start
JOIN pipeline_share p ON p.month_start = f.month_start AND p.region_id = f.region_id;

CREATE VIEW v_services_forecast AS
WITH RECURSIVE svc AS (
  SELECT
    s.scenario_id,
    m.month_start,
    m.forecast_month_index,
    b.region_id,
    b.project_type,
    b.opening_backlog_usd AS opening_backlog_usd,
    p.base_services_bookings_usd * ap.services_bookings_multiplier AS services_bookings_usd,
    cap.revenue_capacity_usd,
    p.revenue_recognition_rate,
    MIN(
      b.opening_backlog_usd + (p.base_services_bookings_usd * ap.services_bookings_multiplier * p.revenue_recognition_rate),
      cap.revenue_capacity_usd
    ) AS recognized_revenue_usd,
    b.opening_backlog_usd + (p.base_services_bookings_usd * ap.services_bookings_multiplier) -
      MIN(
        b.opening_backlog_usd + (p.base_services_bookings_usd * ap.services_bookings_multiplier * p.revenue_recognition_rate),
        cap.revenue_capacity_usd
      ) AS ending_backlog_usd,
    cap.utilization_pct,
    cap.contractor_mix_pct
  FROM dim_scenario s
  JOIN v_assumption_pivot ap ON ap.scenario_id = s.scenario_id
  JOIN dim_date_month m ON m.forecast_month_index = 1
  JOIN services_opening_backlog b ON b.as_of_month = '2026-06-01'
  JOIN services_pipeline_monthly p
    ON p.month_start = m.month_start
    AND p.region_id = b.region_id
    AND p.project_type = b.project_type
  JOIN v_services_capacity_by_type cap
    ON cap.scenario_id = s.scenario_id
    AND cap.month_start = m.month_start
    AND cap.region_id = b.region_id
    AND cap.project_type = b.project_type

  UNION ALL

  SELECT
    svc.scenario_id,
    m.month_start,
    m.forecast_month_index,
    svc.region_id,
    svc.project_type,
    svc.ending_backlog_usd AS opening_backlog_usd,
    p.base_services_bookings_usd * ap.services_bookings_multiplier AS services_bookings_usd,
    cap.revenue_capacity_usd,
    p.revenue_recognition_rate,
    MIN(
      svc.ending_backlog_usd + (p.base_services_bookings_usd * ap.services_bookings_multiplier * p.revenue_recognition_rate),
      cap.revenue_capacity_usd
    ) AS recognized_revenue_usd,
    svc.ending_backlog_usd + (p.base_services_bookings_usd * ap.services_bookings_multiplier) -
      MIN(
        svc.ending_backlog_usd + (p.base_services_bookings_usd * ap.services_bookings_multiplier * p.revenue_recognition_rate),
        cap.revenue_capacity_usd
      ) AS ending_backlog_usd,
    cap.utilization_pct,
    cap.contractor_mix_pct
  FROM svc
  JOIN v_assumption_pivot ap ON ap.scenario_id = svc.scenario_id
  JOIN dim_date_month m ON m.forecast_month_index = svc.forecast_month_index + 1
  JOIN services_pipeline_monthly p
    ON p.month_start = m.month_start
    AND p.region_id = svc.region_id
    AND p.project_type = svc.project_type
  JOIN v_services_capacity_by_type cap
    ON cap.scenario_id = svc.scenario_id
    AND cap.month_start = m.month_start
    AND cap.region_id = svc.region_id
    AND cap.project_type = svc.project_type
  WHERE m.forecast_month_index BETWEEN 2 AND 18
)
SELECT
  scenario_id,
  month_start,
  forecast_month_index,
  region_id,
  project_type,
  ROUND(opening_backlog_usd, 2) AS opening_backlog_usd,
  ROUND(services_bookings_usd, 2) AS services_bookings_usd,
  ROUND(revenue_capacity_usd, 2) AS revenue_capacity_usd,
  ROUND(recognized_revenue_usd, 2) AS recognized_revenue_usd,
  ROUND(ending_backlog_usd, 2) AS ending_backlog_usd,
  ROUND(utilization_pct, 4) AS utilization_pct,
  ROUND(contractor_mix_pct, 4) AS contractor_mix_pct
FROM svc;

CREATE VIEW v_pnl_forecast_detail AS
WITH subrev AS (
  SELECT scenario_id, month_start, region_id, SUM(subscription_revenue_usd) AS subscription_revenue_usd
  FROM v_arr_forecast
  GROUP BY scenario_id, month_start, region_id
),
arr_bookings AS (
  SELECT scenario_id, month_start, region_id, SUM(new_arr_usd) AS new_arr_usd, SUM(expansion_arr_usd) AS expansion_arr_usd
  FROM v_arr_forecast
  GROUP BY scenario_id, month_start, region_id
),
svcrev AS (
  SELECT scenario_id, month_start, region_id, project_type, SUM(recognized_revenue_usd) AS services_revenue_usd, SUM(services_bookings_usd) AS services_bookings_usd
  FROM v_services_forecast
  GROUP BY scenario_id, month_start, region_id, project_type
),
svcrev_region AS (
  SELECT scenario_id, month_start, region_id, SUM(services_revenue_usd) AS services_revenue_usd, SUM(services_bookings_usd) AS services_bookings_usd
  FROM svcrev
  GROUP BY scenario_id, month_start, region_id
),
revenue_region AS (
  SELECT
    subrev.scenario_id,
    subrev.month_start,
    subrev.region_id,
    subrev.subscription_revenue_usd,
    COALESCE(svcrev_region.services_revenue_usd, 0) AS services_revenue_usd,
    subrev.subscription_revenue_usd + COALESCE(svcrev_region.services_revenue_usd, 0) AS total_revenue_usd
  FROM subrev
  LEFT JOIN svcrev_region
    ON svcrev_region.scenario_id = subrev.scenario_id
    AND svcrev_region.month_start = subrev.month_start
    AND svcrev_region.region_id = subrev.region_id
),
workforce AS (
  SELECT * FROM v_workforce_forecast
),
total_fte_region AS (
  SELECT scenario_id, month_start, region_id, SUM(ending_fte) AS total_fte
  FROM workforce
  GROUP BY scenario_id, month_start, region_id
),
effective_hires_region AS (
  SELECT scenario_id, month_start, region_id, SUM(effective_hires) AS effective_hires
  FROM v_effective_hires
  GROUP BY scenario_id, month_start, region_id
)
SELECT scenario_id, month_start, 'A4000' AS account_id, 'D00' AS department_id, region_id, 'Subscription' AS business_line, 'Revenue' AS forecast_layer, 'Subscription revenue = average ARR / 12' AS driver, ROUND(subscription_revenue_usd, 2) AS amount_usd
FROM subrev

UNION ALL

SELECT scenario_id, month_start, CASE WHEN project_type = 'Training' THEN 'A4020' ELSE 'A4010' END, 'D00', region_id, 'Services', 'Revenue', 'Services revenue from backlog, bookings, utilization, and bill rate', ROUND(services_revenue_usd, 2)
FROM svcrev

UNION ALL

SELECT r.scenario_id, r.month_start, 'A5000', 'D01', r.region_id, 'Subscription', 'Cost', 'Cloud hosting = subscription revenue x scenario unit-cost x efficiency factor', ROUND(r.subscription_revenue_usd * ap.cloud_cost_pct_of_subscription_revenue * od.cloud_efficiency_factor, 2)
FROM revenue_region r
JOIN v_assumption_pivot ap ON ap.scenario_id = r.scenario_id
JOIN monthly_operating_drivers od ON od.month_start = r.month_start

UNION ALL

SELECT scenario_id, month_start, 'A5010', department_id, region_id, 'Subscription', 'Cost', 'Cloud operations and customer support workforce', ROUND(personnel_cost_usd, 2)
FROM workforce
WHERE department_id IN ('D01', 'D02')

UNION ALL

SELECT r.scenario_id, r.month_start, 'A5050', 'D01', r.region_id, 'Subscription', 'Cost', 'Third-party subscription tools tied to revenue', ROUND(r.subscription_revenue_usd * ap.subscription_tools_pct, 2)
FROM revenue_region r
JOIN v_assumption_pivot ap ON ap.scenario_id = r.scenario_id

UNION ALL

SELECT scenario_id, month_start, 'A5020', 'D03', region_id, 'Services', 'Cost', 'Services delivery workforce', ROUND(personnel_cost_usd, 2)
FROM workforce
WHERE department_id = 'D03'

UNION ALL

SELECT r.scenario_id, r.month_start, 'A5030', 'D03', r.region_id, 'Services', 'Cost', 'Subcontractor delivery cost from contractor mix', ROUND(r.services_revenue_usd * ap.contractor_mix_pct * 0.55, 2)
FROM svcrev_region r
JOIN v_assumption_pivot ap ON ap.scenario_id = r.scenario_id

UNION ALL

SELECT r.scenario_id, r.month_start, 'A5040', 'D03', r.region_id, 'Services', 'Cost', 'Project travel and delivery other cost', ROUND(r.services_revenue_usd * ap.service_travel_pct, 2)
FROM svcrev_region r
JOIN v_assumption_pivot ap ON ap.scenario_id = r.scenario_id

UNION ALL

SELECT scenario_id, month_start, 'A6100', 'D04', region_id, 'Corporate', 'Opex', 'Sales compensation from hiring plan', ROUND(personnel_cost_usd, 2)
FROM workforce
WHERE department_id = 'D04'

UNION ALL

SELECT b.scenario_id, b.month_start, 'A6110', 'D04', b.region_id, 'Corporate', 'Opex', 'Sales commissions on new ARR and services bookings', ROUND((b.new_arr_usd * ap.commission_rate_new_arr) + (COALESCE(s.services_bookings_usd, 0) * ap.service_commission_rate), 2)
FROM arr_bookings b
JOIN v_assumption_pivot ap ON ap.scenario_id = b.scenario_id
LEFT JOIN svcrev_region s ON s.scenario_id = b.scenario_id AND s.month_start = b.month_start AND s.region_id = b.region_id

UNION ALL

SELECT scenario_id, month_start, 'A6120', 'D05', region_id, 'Corporate', 'Opex', 'Marketing compensation from hiring plan', ROUND(personnel_cost_usd, 2)
FROM workforce
WHERE department_id = 'D05'

UNION ALL

SELECT r.scenario_id, r.month_start, 'A6130', 'D05', r.region_id, 'Corporate', 'Opex', 'Marketing programs as demand-generation driver', ROUND(r.total_revenue_usd * ap.marketing_program_pct_of_revenue * (1 + od.operating_inflation_pct), 2)
FROM revenue_region r
JOIN v_assumption_pivot ap ON ap.scenario_id = r.scenario_id
JOIN monthly_operating_drivers od ON od.month_start = r.month_start

UNION ALL

SELECT scenario_id, month_start, 'A6200', 'D06', region_id, 'Corporate', 'Opex', 'Product and engineering compensation from hiring plan', ROUND(personnel_cost_usd, 2)
FROM workforce
WHERE department_id = 'D06'

UNION ALL

SELECT w.scenario_id, w.month_start, 'A6210', 'D06', w.region_id, 'Corporate', 'Opex', 'Engineering tools per R&D FTE', ROUND(w.ending_fte * ap.eng_tools_per_rd_fte_month * (1 + od.operating_inflation_pct), 2)
FROM workforce w
JOIN v_assumption_pivot ap ON ap.scenario_id = w.scenario_id
JOIN monthly_operating_drivers od ON od.month_start = w.month_start
WHERE w.department_id = 'D06'

UNION ALL

SELECT scenario_id, month_start, 'A6300', department_id, region_id, 'Corporate', 'Opex', 'G&A compensation from hiring plan', ROUND(personnel_cost_usd, 2)
FROM workforce
WHERE department_id IN ('D07', 'D08', 'D09', 'D10', 'D11')

UNION ALL

SELECT f.scenario_id, f.month_start, 'A6310', 'D10', f.region_id, 'Corporate', 'Opex', 'Facilities cost per FTE', ROUND(f.total_fte * ap.facilities_per_fte_month * (1 + od.operating_inflation_pct), 2)
FROM total_fte_region f
JOIN v_assumption_pivot ap ON ap.scenario_id = f.scenario_id
JOIN monthly_operating_drivers od ON od.month_start = f.month_start

UNION ALL

SELECT f.scenario_id, f.month_start, 'A6320', 'D10', f.region_id, 'Corporate', 'Opex', 'Corporate IT and software cost per FTE', ROUND(f.total_fte * ap.it_software_per_fte_month * (1 + od.operating_inflation_pct), 2)
FROM total_fte_region f
JOIN v_assumption_pivot ap ON ap.scenario_id = f.scenario_id
JOIN monthly_operating_drivers od ON od.month_start = f.month_start

UNION ALL

SELECT s.scenario_id, m.month_start, 'A6330', 'D07', 'R02', 'Corporate', 'Opex', 'Professional fees base run-rate', ROUND(ap.professional_fees_monthly * (1 + od.operating_inflation_pct), 2)
FROM dim_scenario s
JOIN v_assumption_pivot ap ON ap.scenario_id = s.scenario_id
JOIN dim_date_month m ON m.forecast_month_index BETWEEN 1 AND 18
JOIN monthly_operating_drivers od ON od.month_start = m.month_start

UNION ALL

SELECT h.scenario_id, h.month_start, 'A6340', 'D08', h.region_id, 'Corporate', 'Opex', 'Recruiting cost per effective hire', ROUND(h.effective_hires * ap.recruiting_cost_per_hire, 2)
FROM effective_hires_region h
JOIN v_assumption_pivot ap ON ap.scenario_id = h.scenario_id

UNION ALL

SELECT r.scenario_id, r.month_start, 'A6350', 'D07', r.region_id, 'Corporate', 'Opex', 'Corporate travel as percentage of revenue', ROUND(r.total_revenue_usd * ap.corporate_travel_pct_of_revenue, 2)
FROM revenue_region r
JOIN v_assumption_pivot ap ON ap.scenario_id = r.scenario_id

UNION ALL

SELECT r.scenario_id, r.month_start, 'A6360', 'D07', r.region_id, 'Corporate', 'Opex', 'Bad debt as percentage of revenue', ROUND(r.total_revenue_usd * ap.bad_debt_pct_of_revenue, 2)
FROM revenue_region r
JOIN v_assumption_pivot ap ON ap.scenario_id = r.scenario_id

UNION ALL

SELECT s.scenario_id, m.month_start, 'A6370', 'D10', 'R02', 'Corporate', 'D&A', 'Depreciation and amortization run-rate', ROUND(ap.depreciation_monthly * (1 + od.operating_inflation_pct), 2)
FROM dim_scenario s
JOIN v_assumption_pivot ap ON ap.scenario_id = s.scenario_id
JOIN dim_date_month m ON m.forecast_month_index BETWEEN 1 AND 18
JOIN monthly_operating_drivers od ON od.month_start = m.month_start;

CREATE VIEW v_forecast_monthly_pnl AS
SELECT
  p.scenario_id,
  p.month_start,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Subscription Revenue' THEN p.amount_usd ELSE 0 END), 2) AS subscription_revenue_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Professional Services Revenue' THEN p.amount_usd ELSE 0 END), 2) AS services_revenue_usd,
  ROUND(SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END), 2) AS total_revenue_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Cost of Subscription' THEN p.amount_usd ELSE 0 END), 2) AS cost_of_subscription_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Cost of Services' THEN p.amount_usd ELSE 0 END), 2) AS cost_of_services_usd,
  ROUND(
    SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
    SUM(CASE WHEN a.statement_section = 'Cost of Revenue' THEN p.amount_usd ELSE 0 END),
    2
  ) AS gross_profit_usd,
  ROUND(
    (
      SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
      SUM(CASE WHEN a.statement_section = 'Cost of Revenue' THEN p.amount_usd ELSE 0 END)
    ) / NULLIF(SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END), 0),
    4
  ) AS gross_margin_pct,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Sales & Marketing' THEN p.amount_usd ELSE 0 END), 2) AS sales_marketing_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Research & Development' THEN p.amount_usd ELSE 0 END), 2) AS research_development_usd,
  ROUND(SUM(CASE WHEN a.pnl_line = 'General & Administrative' THEN p.amount_usd ELSE 0 END), 2) AS general_administrative_usd,
  ROUND(
    SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
    SUM(CASE WHEN a.statement_section IN ('Cost of Revenue', 'Operating Expense') THEN p.amount_usd ELSE 0 END),
    2
  ) AS adjusted_ebitda_usd,
  ROUND(
    (
      SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
      SUM(CASE WHEN a.statement_section IN ('Cost of Revenue', 'Operating Expense') THEN p.amount_usd ELSE 0 END)
    ) / NULLIF(SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END), 0),
    4
  ) AS adjusted_ebitda_margin_pct,
  ROUND(SUM(CASE WHEN a.pnl_line = 'Depreciation & Amortization' THEN p.amount_usd ELSE 0 END), 2) AS depreciation_amortization_usd,
  ROUND(
    SUM(CASE WHEN a.statement_section = 'Revenue' THEN p.amount_usd ELSE 0 END) -
    SUM(CASE WHEN a.statement_section IN ('Cost of Revenue', 'Operating Expense', 'D&A') THEN p.amount_usd ELSE 0 END),
    2
  ) AS operating_income_usd
FROM v_pnl_forecast_detail p
JOIN dim_account a ON a.account_id = p.account_id
GROUP BY p.scenario_id, p.month_start;

CREATE VIEW v_plan_versions_pnl_monthly AS
SELECT
  version AS plan_version,
  month_start,
  subscription_revenue_usd,
  services_revenue_usd,
  total_revenue_usd,
  cost_of_subscription_usd,
  cost_of_services_usd,
  gross_profit_usd,
  gross_margin_pct,
  sales_marketing_usd,
  research_development_usd,
  general_administrative_usd,
  adjusted_ebitda_usd,
  adjusted_ebitda_margin_pct,
  depreciation_amortization_usd,
  operating_income_usd
FROM v_actual_monthly_pnl

UNION ALL

SELECT
  version,
  month_start,
  subscription_revenue_usd,
  services_revenue_usd,
  total_revenue_usd,
  cost_of_subscription_usd,
  cost_of_services_usd,
  gross_profit_usd,
  gross_margin_pct,
  sales_marketing_usd,
  research_development_usd,
  general_administrative_usd,
  adjusted_ebitda_usd,
  adjusted_ebitda_margin_pct,
  depreciation_amortization_usd,
  operating_income_usd
FROM v_current_forecast_monthly_pnl

UNION ALL

SELECT
  scenario_id || ' Scenario',
  month_start,
  subscription_revenue_usd,
  services_revenue_usd,
  total_revenue_usd,
  cost_of_subscription_usd,
  cost_of_services_usd,
  gross_profit_usd,
  gross_margin_pct,
  sales_marketing_usd,
  research_development_usd,
  general_administrative_usd,
  adjusted_ebitda_usd,
  adjusted_ebitda_margin_pct,
  depreciation_amortization_usd,
  operating_income_usd
FROM v_forecast_monthly_pnl;

CREATE VIEW v_cash_forecast AS
WITH billing_inputs AS (
  SELECT
    p.scenario_id,
    p.month_start,
    d.forecast_month_index,
    p.subscription_revenue_usd,
    p.services_revenue_usd,
    p.total_revenue_usd,
    COALESCE(a.new_arr_usd, 0) AS new_arr_usd,
    ROUND((p.subscription_revenue_usd * 1.03) + (p.services_revenue_usd * 1.04) + (COALESCE(a.new_arr_usd, 0) * 0.22), 2) AS billings_usd
  FROM v_forecast_monthly_pnl p
  JOIN dim_date_month d ON d.month_start = p.month_start
  LEFT JOIN (
    SELECT scenario_id, month_start, SUM(new_arr_usd) AS new_arr_usd
    FROM v_arr_forecast
    GROUP BY scenario_id, month_start
  ) a ON a.scenario_id = p.scenario_id AND a.month_start = p.month_start
),
cash AS (
  SELECT
    b.scenario_id,
    b.month_start,
    b.forecast_month_index,
    (SELECT ending_ar_usd FROM fact_actual_cash_monthly WHERE month_start = '2026-06-01') AS opening_ar_usd,
    b.billings_usd,
    MIN(
      (SELECT ending_ar_usd FROM fact_actual_cash_monthly WHERE month_start = '2026-06-01') + b.billings_usd,
      ((SELECT ending_ar_usd FROM fact_actual_cash_monthly WHERE month_start = '2026-06-01') * (ap.collection_lag1_pct + ap.collection_lag2_pct)) +
        (b.billings_usd * ap.collection_current_pct / od.collection_risk_factor)
    ) AS collections_usd,
    (SELECT ending_ar_usd FROM fact_actual_cash_monthly WHERE month_start = '2026-06-01') + b.billings_usd -
      MIN(
        (SELECT ending_ar_usd FROM fact_actual_cash_monthly WHERE month_start = '2026-06-01') + b.billings_usd,
        ((SELECT ending_ar_usd FROM fact_actual_cash_monthly WHERE month_start = '2026-06-01') * (ap.collection_lag1_pct + ap.collection_lag2_pct)) +
          (b.billings_usd * ap.collection_current_pct / od.collection_risk_factor)
      ) AS ending_ar_usd
  FROM billing_inputs b
  JOIN v_assumption_pivot ap ON ap.scenario_id = b.scenario_id
  JOIN monthly_operating_drivers od ON od.month_start = b.month_start
  WHERE b.forecast_month_index = 1

  UNION ALL

  SELECT
    b.scenario_id,
    b.month_start,
    b.forecast_month_index,
    cash.ending_ar_usd AS opening_ar_usd,
    b.billings_usd,
    MIN(
      cash.ending_ar_usd + b.billings_usd,
      (cash.ending_ar_usd * (ap.collection_lag1_pct + ap.collection_lag2_pct)) +
        (b.billings_usd * ap.collection_current_pct / od.collection_risk_factor)
    ) AS collections_usd,
    cash.ending_ar_usd + b.billings_usd -
      MIN(
        cash.ending_ar_usd + b.billings_usd,
        (cash.ending_ar_usd * (ap.collection_lag1_pct + ap.collection_lag2_pct)) +
          (b.billings_usd * ap.collection_current_pct / od.collection_risk_factor)
      ) AS ending_ar_usd
  FROM cash
  JOIN billing_inputs b
    ON b.scenario_id = cash.scenario_id
    AND b.forecast_month_index = cash.forecast_month_index + 1
  JOIN v_assumption_pivot ap ON ap.scenario_id = b.scenario_id
  JOIN monthly_operating_drivers od ON od.month_start = b.month_start
)
SELECT
  scenario_id,
  month_start,
  forecast_month_index,
  ROUND(opening_ar_usd, 2) AS opening_ar_usd,
  ROUND(billings_usd, 2) AS billings_usd,
  ROUND(collections_usd, 2) AS collections_usd,
  ROUND(ending_ar_usd, 2) AS ending_ar_usd,
  ROUND((ending_ar_usd / NULLIF(billings_usd, 0)) * 30, 1) AS dso
FROM cash;

CREATE VIEW v_forecast_monthly_kpi AS
WITH arr AS (
  SELECT scenario_id, month_start, SUM(ending_arr_usd) AS ending_arr_usd, SUM(active_customers) AS active_customers
  FROM v_arr_forecast
  GROUP BY scenario_id, month_start
),
workforce AS (
  SELECT scenario_id, month_start, SUM(ending_fte) AS total_fte
  FROM v_workforce_forecast
  GROUP BY scenario_id, month_start
),
services AS (
  SELECT
    scenario_id,
    month_start,
    SUM(recognized_revenue_usd * utilization_pct) / NULLIF(SUM(recognized_revenue_usd), 0) AS services_utilization_pct,
    SUM(ending_backlog_usd) AS ending_services_backlog_usd
  FROM v_services_forecast
  GROUP BY scenario_id, month_start
)
SELECT
  p.scenario_id,
  p.month_start,
  p.subscription_revenue_usd,
  p.services_revenue_usd,
  p.total_revenue_usd,
  p.gross_margin_pct,
  p.adjusted_ebitda_usd,
  p.adjusted_ebitda_margin_pct,
  arr.ending_arr_usd,
  arr.active_customers,
  workforce.total_fte,
  services.services_utilization_pct,
  services.ending_services_backlog_usd,
  cash.billings_usd,
  cash.collections_usd,
  cash.ending_ar_usd,
  cash.dso
FROM v_forecast_monthly_pnl p
JOIN arr ON arr.scenario_id = p.scenario_id AND arr.month_start = p.month_start
JOIN workforce ON workforce.scenario_id = p.scenario_id AND workforce.month_start = p.month_start
JOIN services ON services.scenario_id = p.scenario_id AND services.month_start = p.month_start
JOIN v_cash_forecast cash ON cash.scenario_id = p.scenario_id AND cash.month_start = p.month_start;

CREATE VIEW v_scenario_summary AS
WITH annual AS (
  SELECT
    p.scenario_id,
    d.fiscal_year,
    SUM(p.subscription_revenue_usd) AS subscription_revenue_usd,
    SUM(p.services_revenue_usd) AS services_revenue_usd,
    SUM(p.total_revenue_usd) AS total_revenue_usd,
    SUM(p.gross_profit_usd) AS gross_profit_usd,
    SUM(p.adjusted_ebitda_usd) AS adjusted_ebitda_usd,
    SUM(p.depreciation_amortization_usd) AS depreciation_amortization_usd,
    SUM(p.operating_income_usd) AS operating_income_usd
  FROM v_forecast_monthly_pnl p
  JOIN dim_date_month d ON d.month_start = p.month_start
  GROUP BY p.scenario_id, d.fiscal_year
),
year_end AS (
  SELECT
    k.scenario_id,
    d.fiscal_year,
    k.month_start,
    k.ending_arr_usd,
    k.total_fte,
    k.ending_services_backlog_usd,
    k.ending_ar_usd,
    ROW_NUMBER() OVER (PARTITION BY k.scenario_id, d.fiscal_year ORDER BY k.month_start DESC) AS rn
  FROM v_forecast_monthly_kpi k
  JOIN dim_date_month d ON d.month_start = k.month_start
)
SELECT
  a.scenario_id,
  a.fiscal_year,
  ROUND(a.subscription_revenue_usd, 2) AS subscription_revenue_usd,
  ROUND(a.services_revenue_usd, 2) AS services_revenue_usd,
  ROUND(a.total_revenue_usd, 2) AS total_revenue_usd,
  ROUND(a.gross_profit_usd, 2) AS gross_profit_usd,
  ROUND(a.gross_profit_usd / NULLIF(a.total_revenue_usd, 0), 4) AS gross_margin_pct,
  ROUND(a.adjusted_ebitda_usd, 2) AS adjusted_ebitda_usd,
  ROUND(a.adjusted_ebitda_usd / NULLIF(a.total_revenue_usd, 0), 4) AS adjusted_ebitda_margin_pct,
  ROUND(a.depreciation_amortization_usd, 2) AS depreciation_amortization_usd,
  ROUND(a.operating_income_usd, 2) AS operating_income_usd,
  ROUND(y.ending_arr_usd, 2) AS ending_arr_usd,
  ROUND(y.total_fte, 1) AS ending_fte,
  ROUND(y.ending_services_backlog_usd, 2) AS ending_services_backlog_usd,
  ROUND(y.ending_ar_usd, 2) AS ending_ar_usd
FROM annual a
JOIN year_end y ON y.scenario_id = a.scenario_id AND y.fiscal_year = a.fiscal_year AND y.rn = 1;

CREATE VIEW v_scenario_bridge_fy2027 AS
WITH fy AS MATERIALIZED (
  SELECT * FROM v_scenario_summary WHERE fiscal_year = 'FY2027'
),
base AS MATERIALIZED (
  SELECT * FROM fy WHERE scenario_id = 'Base'
),
components AS MATERIALIZED (
  SELECT
    s.scenario_id,
    s.total_revenue_usd,
    s.subscription_revenue_usd,
    s.services_revenue_usd,
    s.gross_profit_usd,
    s.adjusted_ebitda_usd,
    b.total_revenue_usd AS base_total_revenue_usd,
    b.subscription_revenue_usd AS base_subscription_revenue_usd,
    b.services_revenue_usd AS base_services_revenue_usd,
    b.gross_profit_usd AS base_gross_profit_usd,
    b.adjusted_ebitda_usd AS base_adjusted_ebitda_usd
  FROM fy s
  CROSS JOIN base b
)
SELECT scenario_id, 'Revenue' AS metric, 1 AS bridge_order, 'Base FY2027 revenue' AS bridge_item, ROUND(base_total_revenue_usd, 2) AS amount_usd
FROM components
WHERE scenario_id <> 'Base'

UNION ALL

SELECT scenario_id, 'Revenue', 2, 'Subscription ARR, pricing, and churn', ROUND(subscription_revenue_usd - base_subscription_revenue_usd, 2)
FROM components
WHERE scenario_id <> 'Base'

UNION ALL

SELECT scenario_id, 'Revenue', 3, 'Services backlog, starts, and utilization', ROUND(services_revenue_usd - base_services_revenue_usd, 2)
FROM components
WHERE scenario_id <> 'Base'

UNION ALL

SELECT scenario_id, 'Revenue', 4, 'Scenario FY2027 revenue', ROUND(total_revenue_usd, 2)
FROM components
WHERE scenario_id <> 'Base'

UNION ALL

SELECT scenario_id, 'Adjusted EBITDA', 1, 'Base FY2027 adjusted EBITDA', ROUND(base_adjusted_ebitda_usd, 2)
FROM components
WHERE scenario_id <> 'Base'

UNION ALL

SELECT scenario_id, 'Adjusted EBITDA', 2, 'Gross profit impact', ROUND(gross_profit_usd - base_gross_profit_usd, 2)
FROM components
WHERE scenario_id <> 'Base'

UNION ALL

SELECT scenario_id, 'Adjusted EBITDA', 3, 'Opex and hiring impact', ROUND((adjusted_ebitda_usd - base_adjusted_ebitda_usd) - (gross_profit_usd - base_gross_profit_usd), 2)
FROM components
WHERE scenario_id <> 'Base'

UNION ALL

SELECT scenario_id, 'Adjusted EBITDA', 4, 'Scenario FY2027 adjusted EBITDA', ROUND(adjusted_ebitda_usd, 2)
FROM components
WHERE scenario_id <> 'Base';

CREATE VIEW v_sensitivity_new_arr_churn AS
WITH base_arr AS (
  SELECT
    SUM(CASE WHEN strftime('%Y', month_start) = '2027' THEN new_arr_usd ELSE 0 END) AS fy2027_new_arr_usd,
    SUM(CASE WHEN strftime('%Y', month_start) = '2027' THEN churn_arr_usd ELSE 0 END) AS fy2027_churn_arr_usd,
    MAX(CASE WHEN month_start = '2027-12-01' THEN ending_arr_usd END) AS ending_arr_usd
  FROM v_arr_forecast
  WHERE scenario_id = 'Base'
),
base_pnl AS (
  SELECT
    total_revenue_usd,
    adjusted_ebitda_usd,
    gross_margin_pct
  FROM v_scenario_summary
  WHERE scenario_id = 'Base' AND fiscal_year = 'FY2027'
)
SELECT
  g.sensitivity_id,
  g.sensitivity_label,
  g.new_arr_bookings_multiplier,
  g.churn_multiplier,
  ROUND(a.ending_arr_usd + (a.fy2027_new_arr_usd * (g.new_arr_bookings_multiplier - 1)) - (a.fy2027_churn_arr_usd * (g.churn_multiplier - 1)), 2) AS estimated_dec_2027_arr_usd,
  ROUND(p.total_revenue_usd + ((a.fy2027_new_arr_usd * (g.new_arr_bookings_multiplier - 1)) - (a.fy2027_churn_arr_usd * (g.churn_multiplier - 1))) * 0.38, 2) AS estimated_fy2027_revenue_usd,
  ROUND(
    p.adjusted_ebitda_usd +
      (((a.fy2027_new_arr_usd * (g.new_arr_bookings_multiplier - 1)) - (a.fy2027_churn_arr_usd * (g.churn_multiplier - 1))) * 0.38 * p.gross_margin_pct) -
      (a.fy2027_new_arr_usd * (g.new_arr_bookings_multiplier - 1) * 0.018),
    2
  ) AS estimated_fy2027_adjusted_ebitda_usd
FROM sensitivity_driver_grid g
CROSS JOIN base_arr a
CROSS JOIN base_pnl p;

CREATE VIEW v_management_kpi_scorecard AS
WITH fy2027 AS (
  SELECT * FROM v_scenario_summary WHERE fiscal_year = 'FY2027'
),
nrr AS (
  SELECT
    scenario_id,
    ROUND(1 + (SUM(expansion_arr_usd + pricing_arr_usd - contraction_arr_usd - churn_arr_usd) / NULLIF(SUM(opening_arr_usd), 0)), 4) AS forecast_nrr_pct
  FROM v_arr_forecast
  WHERE strftime('%Y', month_start) = '2027'
  GROUP BY scenario_id
),
util AS (
  SELECT
    scenario_id,
    ROUND(AVG(services_utilization_pct), 4) AS avg_services_utilization_pct
  FROM v_forecast_monthly_kpi
  WHERE strftime('%Y', month_start) = '2027'
  GROUP BY scenario_id
)
SELECT
  f.scenario_id,
  f.total_revenue_usd,
  f.gross_margin_pct,
  f.adjusted_ebitda_usd,
  f.adjusted_ebitda_margin_pct,
  f.ending_arr_usd,
  n.forecast_nrr_pct,
  u.avg_services_utilization_pct,
  f.ending_fte,
  f.ending_services_backlog_usd,
  f.ending_ar_usd,
  CASE
    WHEN f.adjusted_ebitda_margin_pct >= 0.14 AND n.forecast_nrr_pct >= 1.02 THEN 'Invest'
    WHEN f.adjusted_ebitda_margin_pct >= 0.10 THEN 'Manage trade-offs'
    ELSE 'Protect margin and cash'
  END AS management_posture
FROM fy2027 f
JOIN nrr n ON n.scenario_id = f.scenario_id
JOIN util u ON u.scenario_id = f.scenario_id;
