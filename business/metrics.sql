-- USD millions. A positive adjustment adds an excluded expense back.
-- Build full-year totals before calculating rates. Don't average quarterly rates.
CREATE VIEW performance AS
WITH period_totals AS (
    SELECT * FROM retail
    UNION ALL
    SELECT fy, 'FY', SUM(sales), SUM(cost_of_sales), SUM(sga), SUM(da),
           SUM(operating_income), SUM(adjustment)
    FROM retail GROUP BY fy
), both_bases AS (
    SELECT *, 'Reported' AS basis, sga AS expenses, operating_income AS profit FROM period_totals
    UNION ALL
    SELECT *, 'Adjusted', sga-adjustment, operating_income + adjustment FROM period_totals
), paired AS (
    SELECT *,
           LAG(sales) OVER paired_year AS prior_sales,
           LAG(profit) OVER paired_year AS prior_profit,
           LAG(sales-cost_of_sales) OVER paired_year AS prior_gross,
           LAG(expenses) OVER paired_year AS prior_expenses,
           LAG(da) OVER paired_year AS prior_da
    FROM both_bases
    WINDOW paired_year AS (PARTITION BY quarter,basis ORDER BY fy)
)
SELECT fy,quarter,basis,sales,prior_sales,profit,prior_profit,
       ROUND(100.0*(sales-prior_sales)/NULLIF(prior_sales,0),2) AS sales_yoy,
       ROUND(100.0*(profit-prior_profit)/NULLIF(prior_profit,0),2) AS profit_yoy,
       ROUND(100.0*profit/sales,2) AS margin,
       ROUND(10000.0*(1.0*profit/sales-1.0*prior_profit/prior_sales),1) AS margin_bp,
       sales-cost_of_sales-prior_gross AS gross_effect,
       prior_expenses-expenses AS expense_effect,
       prior_da-da AS da_effect
FROM paired WHERE fy=2025;

-- These are independent cuts of the SAME population. Never add the cuts.
CREATE VIEW retention AS
SELECT dimension, segment, retained+lost AS customers, lost,
       ROUND(100.0*lost/(retained+lost),2) AS churn_pct,
       ROUND(100.0*lost/SUM(lost) OVER (PARTITION BY dimension),2) AS exit_share_pct
FROM customers;
