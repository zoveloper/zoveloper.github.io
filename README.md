# Martin Cho | Data Analyst & BI Developer Portfolio

[LinkedIn](https://www.linkedin.com/in/martin-cho-212983a6/) · [GitHub](https://github.com/zoveloper/) · [One-page portfolio](Martin-Cho-Portfolio.pdf)

I’m a Toronto-based software engineering technology student with a background in electrical design. These three projects show how I check a result before recommending an action.

**Open index.html** directly in a browser. No install, login or customer data required. The dashboards use HTML, CSS and JavaScript. Python and SQLite produce the datasets. All monetary values, simulated scenarios and limitations are described below.

## Retail | Did profit really grow?

Open Retail profitability, choose Q1 and change Reported to Adjusted. On $23,846M of sales, Target’s reported operating income was $1,472M compared with $1,296M in the prior year. The $593M gain from an interchange fee settlement put the reported change at +13.6%. Excluding that gain leaves $879M, down 32.2%. The adjustment changes the interpretation of expense performance.

**Inputs:** [Eight quarterly records](business/retail.csv), manually transcribed from Target’s FY2025 earnings releases and comparative FY2024 columns: [Q1](https://corporate.target.com/getmedia/06df3254-1476-4b4d-a968-d4ad5a19939e/Target-Corporation-Reports-First-Quarter-Earnings.pdf) · [Q2](https://corporate.target.com/getmedia/437636a0-a422-40ef-9375-1a60aefe042d/Target-Corporation-Reports-Second-Quarter-Earnings.pdf) · [Q3](https://corporate.target.com/getmedia/b48cc190-0960-42d5-9fdf-2a38f465e91f/Target-Corporation-Reports-Third-Quarter-Earnings.pdf) · [Q4 / full year](https://corporate.target.com/getmedia/f08a045c-17f0-4a85-a504-b127a7a111ed/Target-Corporation-Reports-Fourth-Quarter-and-Full-Year-2025-Earnings.pdf). Use the statements of operations and Target's non-GAAP reconciliations. Fiscal 2025 ended January 31, 2026.

- Amounts are USD millions. Sales minus cost of sales is gross profit. SG&A is selling, general and administrative expenses. D&A excludes the depreciation already included in cost of sales.
- Add the adjustment to operating income or subtract it from reported SG&A. Adjustments in FY2025: Q1 −593, Q2 0, Q3 +161, Q4 +90. The latter two add back transformation charges. The adjusted measure is company-defined and non-GAAP.
- [SQL](business/metrics.sql) compares like periods using LAG. Changes in gross profit, SG&A and D&A sum to the year-over-year operating income change. A drop in an expense is a positive contribution. Annual margins use total income divided by total sales.
- [Results](business/performance.csv) include two bases and a full-year row per basis. Select one basis and either quarters or the FY total. Never sum all rows. A basis point is 0.01 percentage point. For FY2024, quarter sums for cost of sales and SG&A differ by $1M from printed full-year amounts because source values are rounded. The two differences offset; annual sales and operating income reconcile exactly. The dashboard uses the quarter sums for its annual breakdown.

## Customers | Which segment should receive a test offer?

[Input counts](business/customers.csv) come from [this published analysis, page 9](https://anson3310.github.io/My-Project-Viewer/document/Analysis%20of%20Customer%20Churn%20in%20Telco%20Services.pdf#page=9) of the [fictional telecom customer sample](https://community.ibm.com/community/user/blogs/steven-macko/2019/07/11/telco-customer-churn-1113?hlmlt=VT). This project uses five aggregated rows, not individual records. Each view covers the same 7,043 customers and 1,869 departures. Contract and paperless billing are independent summaries, so they cannot support joint segmentation.

[Segment metrics](business/retention.csv): churn = lost / customers; share of departures = lost / sum of lost within that dimension. Month-to-month customers account for 1,655 departures out of 3,875 subscribers. Contract choice may reflect tenure or prior loyalty. No causal claim is supported.

For an illustrative 90-day test, randomly assign eligible customers to outreach or usual service. Define incremental saves as the difference in cancellation rates multiplied by the treatment group size. Net contribution = additional saves × contribution per save − contacts × contact cost. At CAD 4 per contact and CAD 100 per saved customer, 1,000 contacts require 40 incremental saves to break even. These amounts are user inputs, not measured returns.

## Operations | Why checking the bill count is insufficient

The [billing brief](audit/Billing-brief.pdf) uses **simulated** data. Two repeat invoices hid two missing bills. In November, 46 of 48 meters were covered; $4,197.75 needed verification. No savings are claimed. Select North, Mismatch and North 06 to see how a $145 undercharge is handled. Export the filtered list to assign follow-up.

[Review rules](audit/review.sql) start with an expected meter-month grid and match 1,105 bills over 23 months. The first bill per meter-month is provisional. Every repeat is flagged before checking contract differences over $1, then usage increases of at least 25% vs. last year. A missing bill has no estimated dollar value. In production, account for credit notes, active service dates, tax, tariff changes, weather and billing cycle length. Review exceptions before making any payment decision.

## Reproduce

From this directory with Python 3.9+ and SQLite 3.25+, run:

~~~sh
python3 business/build.py
python3 audit/run.py
python3 -B audit/test_review.py
~~~

Reload the local page. The business script validates the quarterly income identities, annual totals, ten income reconciliations and both customer populations. The audit script checks submission counts and values. Its tests cover missing and repeated bills, undercharges, replacements and the usage threshold. The simulated files are included. Running **audit/sample.py** resets those input files, so it is optional. Written summaries and PDF reflect the original inputs.

**Power BI extension:** [Model guide and DAX measures](audit/power-bi.md). No native Power BI report is included. 

Set in [Inter](OFL.txt). Website design inspired by [Brittany Chiang](https://brittanychiang.com/).
