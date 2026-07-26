# Interview Talk Track

## 30-Second Version

I built a SQL-first FP&A planning project for a fictional North American SaaS company. It starts from a June 2026 close, builds an 18-month driver-based forecast through December 2027, and focuses on the FY2027 AOP. The model connects ARR bookings, churn, pricing, services backlog, utilization, hiring delays, cloud cost, opex, and collections into scenario P&L, KPI, bridge, sensitivity, Tableau extracts, and a formula-driven Excel planning model.

## Why This Is Not Another Monthly Report

The first AsterCloud project explains what happened through June 2026. This project answers what management should do next. It is built around planning questions:

- What does the June close imply for FY2027?
- How much growth investment can the company afford?
- What happens if churn stays elevated or implementation starts slip?
- Which drivers should management watch monthly?

## What To Show First

1. Open `README.md` and point to the executive dashboard.
2. Open `sql/01_create_views.sql` and show the recursive ARR and services backlog views.
3. Open `deliverables/AsterCloud_Driver_Based_Forecast_Model.xlsx`.
4. Open `docs/VALIDATION.md` to show QA discipline.
5. Mention Tableau extracts in `data/tableau/`.

## Key Technical Choices

- SQL is the core calculation layer, not just a storage layer.
- Inputs are normalized driver tables, not final output tables.
- ARR, services backlog, workforce, and cash are roll-forwards.
- Excel is a planning presentation and cross-check layer.
- Tableau extracts are flat and BI-ready.
- Node and Shell are support tooling; the portfolio skill demonstrated is SQL, Excel, and BI-ready data design.

## Business Narrative

The Base case says AsterCloud can reach $195.7m FY2027 revenue and $32.4m Adjusted EBITDA, but the path depends on renewal execution and services capacity. Upside is driven by stronger new ARR conversion, better churn save rate, faster services starts, and cloud efficiency. Downside keeps EBITDA positive but forces management to sequence hiring and demand generation more carefully.

## Role-Specific Framing

### Corporate FP&A

Emphasize cross-functional planning: revenue, headcount, opex, EBITDA, cash, and controls.

### Strategic Finance

Emphasize scenario design, investment trade-offs, sensitivity analysis, and management recommendations.

### Revenue Finance / GTM Finance

Emphasize ARR bridge, bookings conversion, churn, pricing, NRR proxy, and GTM capacity.

### Finance Analytics / BI

Emphasize SQL views, reusable extracts, data dictionary, Tableau spec, and QA.

## Strong Interview Lines

- "I separated assumptions, driver calculations, and outputs so the final dashboard is not a hardcoded story."
- "The model starts from the close, not from a blank growth-rate assumption."
- "I used SQL recursive CTEs for ARR, services backlog, and cash because those are roll-forward problems."
- "Excel is formula-driven and cross-checks back to SQL; Tableau extracts are direct outputs of the same database."
- "The downside case is not just lower revenue. It changes churn, activation timing, utilization, contractor mix, hiring delays, cloud cost, and collections."
