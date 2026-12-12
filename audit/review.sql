-- An active meter should have exactly one monthly bill.
-- Scenario policy: each site has a fixed energy rate in cents per kWh and
-- monthly fee in cents. Neither tax nor demand charges apply in this exercise.
CREATE VIEW ranked AS
SELECT b.*, ROW_NUMBER() OVER (
    PARTITION BY meter, period ORDER BY received, invoice
) AS seq
FROM bills b;

-- Build expected periods first: starting from invoices would hide missing bills.
CREATE VIEW ledger AS
SELECT s.*, p.period, b.invoice, b.received, b.seq, b.kwh, b.cents,
       b.kwh * s.rate + s.fee AS expected,
       prior.kwh AS prior_kwh
FROM sites s CROSS JOIN periods p
LEFT JOIN ranked b ON b.meter=s.meter AND b.period=p.period
LEFT JOIN ranked prior ON prior.meter=s.meter AND prior.seq=1
 AND prior.period=strftime('%Y-%m',p.period||'-01','-1 year');

-- Amounts under review are mutually exclusive. Never treat usage flags
-- as confirmed billing errors. The first bill per meter-period is provisional.
CREATE VIEW review AS
WITH tagged AS (
 SELECT *,
 CASE WHEN invoice IS NULL THEN 'Missing'
      WHEN seq > 1 THEN 'Duplicate'
      WHEN ABS(cents - expected)>100 THEN 'Mismatch'
      WHEN prior_kwh>0 AND kwh>=1.25*prior_kwh THEN 'Usage'
      ELSE 'Clear' END AS flag
 FROM ledger
)
SELECT period, meter, site, region, invoice, received, kwh, prior_kwh,
       rate, fee, cents, expected, flag,
       CASE WHEN flag='Duplicate' THEN cents
            WHEN flag='Mismatch' THEN MAX(0,cents-expected)
            ELSE 0 END AS exposure,
       ROUND(100.0*(kwh-prior_kwh)/NULLIF(prior_kwh,0),1) AS change_pct
FROM tagged;

CREATE VIEW monthly AS
SELECT period, region,
 COUNT(invoice) AS received_bills,
 COUNT(DISTINCT meter) AS meters,
 SUM(flag='Missing') AS missing,
 SUM(flag='Duplicate') AS duplicates,
 SUM(flag='Mismatch') AS mismatches,
 SUM(flag='Usage') AS usage_flags,
 SUM(COALESCE(cents,0)) AS submitted_cents,
 SUM(exposure) AS review_cents
FROM review GROUP BY period,region;
