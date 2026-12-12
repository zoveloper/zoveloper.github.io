"""Generate browser data and tidy CSVs from two public sources; Python 3.9+."""
import csv
import json
from pathlib import Path
import sqlite3

BASE = Path(__file__).resolve().parent

def require(ok, message):
    if not ok:
        raise ValueError(message)

def build():
    db=sqlite3.connect(':memory:')
    db.row_factory=sqlite3.Row
    db.executescript("""
    CREATE TABLE retail(fy INTEGER,quarter TEXT,sales INTEGER CHECK(sales>0),
        cost_of_sales INTEGER,sga INTEGER,da INTEGER,operating_income INTEGER,
        adjustment INTEGER, PRIMARY KEY(fy,quarter));
    CREATE TABLE customers(dimension TEXT,segment TEXT,
        retained INTEGER CHECK(retained>=0),lost INTEGER CHECK(lost>=0),
        PRIMARY KEY(dimension,segment));
    """)
    for name in ('retail','customers'):
        with (BASE/f'{name}.csv').open(newline='',encoding='utf-8') as file:
            reader=csv.reader(file)
            columns=next(reader)
            require(columns==[r['name'] for r in db.execute(f'PRAGMA table_info({name})')], 'Header mismatch')
            for row in reader:
                require(len(row)==len(columns) and all(x.strip() for x in row), 'Incomplete row')
                db.execute(f"INSERT INTO {name} VALUES ({','.join(['?']*len(row))})",row)
    db.executescript((BASE/'metrics.sql').read_text())
    for row in db.execute("SELECT * FROM retail"):
        require(row['sales']-row['cost_of_sales']-row['sga']-row['da']==row['operating_income'], 'Income does not tie')
    report=[dict(r) for r in db.execute("SELECT * FROM performance ORDER BY quarter,basis")]
    require(len(report)==10,'Expected FY plus four periods per basis')
    for r in report:
        require(r['gross_effect']+r['expense_effect']+r['da_effect']==r['profit']-r['prior_profit'],'Profit variance mismatch')
        if r['quarter']=='FY':
            require((r['sales'],r['prior_sales'],r['prior_profit'])==(104780,106566,5566),'Prior or current year mismatch')
            require(r['profit']=={'Reported':5117,'Adjusted':4775}[r['basis']],'Check against Target year-end reconciliation')
    segments=[dict(r) for r in db.execute('SELECT * FROM retention ORDER BY dimension, lost DESC')]
    for dim in ('Contract','Billing'):
        subset=[r for r in segments if r['dimension']==dim]
        require(sum(r['customers'] for r in subset)==7043 and sum(r['lost'] for r in subset)==1869,'Population mismatch')
    for name,rows in [('performance',report),('retention',segments)]:
        with (BASE/f'{name}.csv').open('w',newline='',encoding='utf-8') as file:
            writer=csv.DictWriter(file,fieldnames=rows[0].keys())
            writer.writeheader()
            writer.writerows(rows)
    (BASE/'data.js').write_text('const business = '+json.dumps({'retail':report,'customers':segments},indent=2)+';\n')
    db.close()
    print('Reconciled all eight quarters, two annual profit measures, ten profit bridges and two customer views.')

if __name__=='__main__':
    build()
