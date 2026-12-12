# Rebuild the invoice review in Power BI Desktop

This is a model specification and DAX starter. The working dashboard in this portfolio runs in the browser. No PBIX is included.

1. Import sites.csv, periods.csv and review.csv as Sites, Periods and Review. Set meter, invoice, period and flag to text. Use whole numbers for cents, exposure, kwh, prior_kwh, rate, fee and expected. change_pct is a decimal already multiplied by 100. Keep nulls. Use the same period text type in both tables (YYYY-MM).
2. Create one-to-many relationships Sites[meter] to Review[meter] and Periods[period] to Review[period]. Use single-direction filtering into Review. Do not join the region or site fields a second time. Use the dimension fields for slicers. Monthly.csv is a control total, not another table to join to Review.
3. Add the following measures individually. Select a single month. Filter the exception detail visual only to exclude Clear. Do not let exception selection change the coverage cards.

~~~dax
Submitted CAD = DIVIDE(SUM(Review[cents]), 100)

Potential Overpayment CAD = DIVIDE(SUM(Review[exposure]), 100)

Received Bills = COUNTA(Review[invoice])

Expected Meters = IF(HASONEVALUE(Periods[period]), COUNTROWS(Sites))

Covered Meters =
IF(HASONEVALUE(Periods[period]),
    CALCULATE(DISTINCTCOUNT(Review[meter]), Review[flag] <> "Missing"))

Coverage = DIVIDE([Covered Meters], [Expected Meters])

Missing Meters = IF(HASONEVALUE(Periods[period]), [Expected Meters] - [Covered Meters])
~~~

Format the two monetary measures as CAD and Coverage as a percentage. Use dimension filters on all cards. Add a ranked bar chart by Sites[site] with Potential Overpayment CAD and a detail table with period, site, meter, invoice, flag, submitted and at-risk amounts. Filter the chart to positive exposure. Use a single-select month slicer to avoid mixing monthly coverage with multi-month figures.

## Acceptance checks

- 2026-11, all regions: 48 submissions, 46 covered meters, 95.83% coverage, 2 missing, $103,071.93 submitted and $4,197.75 at risk.
- 2026-11, West: 12 submissions, 11 covered, 1 missing, $1,895.40 at risk.
- North 06: undercharge of $145, $0 possible overpayment. The cost delta is not a credit against other locations.
- If you see 50 submissions, check whether the missing invoice cells were imported as empty text instead of nulls. If coverage is 100%, check that you excluded missing rows for the numerator.

## Data dictionary

review.csv contains one row per submitted bill **or** one placeholder where an expected meter-month lacks a bill. Do not take a raw row count as invoice volume. Received is a synthetic submission date. Monetary values are integer cents; rate is cents per kWh, fee is cents per month. Submitted dollars include duplicate candidates. Exposure is the entire amount on later invoices, or just the positive amount above contract on first bills. change_pct uses the same meter's first bill from the same month a year earlier. It is blank without a positive prior reading.
