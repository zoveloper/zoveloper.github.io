"""Run a local invoice review. Python 3.9+, SQLite 3.25+, no pip install."""
import csv
from datetime import datetime
import json
from pathlib import Path
import sqlite3

ROOT=Path(__file__).resolve().parent
def connect():
    db=sqlite3.connect(':memory:')
    db.row_factory=sqlite3.Row
    db.executescript("""
    PRAGMA foreign_keys=ON;
    CREATE TABLE sites(meter TEXT PRIMARY KEY,site TEXT UNIQUE,region TEXT,
        rate INTEGER CHECK(typeof(rate)='integer' AND rate>0),
        fee INTEGER CHECK(typeof(fee)='integer' AND fee>=0));
    CREATE TABLE periods(period TEXT PRIMARY KEY);
    CREATE TABLE bills(invoice TEXT PRIMARY KEY, meter TEXT REFERENCES sites(meter),
        period TEXT REFERENCES periods(period), received TEXT,
        kwh INTEGER CHECK(typeof(kwh)='integer' AND kwh>=0),
        cents INTEGER CHECK(typeof(cents)='integer' AND cents>=0));
    """)
    for table in ['sites','periods','bills']:
        with (ROOT/(table+'.csv')).open(newline='',encoding='utf-8-sig') as file:
            rows=csv.reader(file)
            header=next(rows)
            if header != [r['name'] for r in db.execute('PRAGMA table_info('+table+')')]:
                raise ValueError('Check columns: '+table)
            for i,row in enumerate(rows,2):
                if len(header)!=len(row) or any(not x.strip() for x in row):
                    raise ValueError(f'Missing fields: {table} row {i}')
                data=dict(zip(header,row))
                for key,fmt in [('period','%Y-%m'),('received','%Y-%m-%d')]:
                    if key in data and datetime.strptime(data[key],fmt).strftime(fmt)!=data[key]:
                        raise ValueError('Invalid date: '+data[key])
                db.execute('INSERT INTO '+table+' VALUES ('+','.join(['?']*len(row))+')',row)
    db.executescript((ROOT/'review.sql').read_text())
    return db

def main():
    db=connect()
    results=[dict(r) for r in db.execute('SELECT * FROM review ORDER BY period DESC,exposure DESC,meter,invoice')]
    monthly=[dict(r) for r in db.execute('SELECT * FROM monthly ORDER BY period DESC,region')]
    if not results or not monthly:
        raise ValueError("No sites or periods")
    count,total=db.execute('SELECT COUNT(*), COALESCE(SUM(cents),0) FROM bills').fetchone()
    if count!=sum(r['received_bills'] for r in monthly) or total!=sum(r['submitted_cents'] for r in monthly):
        raise ValueError("Ledger failed to reconcile to invoice count or dollars")
    if any(r['received_bills']-r['duplicates']+r['missing']!=r['meters'] for r in monthly):
        raise ValueError('Coverage does not reconcile')
    for name,rows in [('review',results),('monthly',monthly)]:
        with (ROOT/(name+'.csv')).open('w',newline='',encoding='utf-8') as f:
            w=csv.DictWriter(f,fieldnames=rows[0].keys())
            w.writeheader()
            w.writerows(rows)
    (ROOT/'results.js').write_text('const invoices = '+json.dumps(results,separators=(',',':'))+';\n',encoding='utf-8')
    print('Reconciled',count,'invoices,',len(monthly),'month-region groups')
    for row in monthly[:4]:
        print(row)
    db.close()
if __name__=='__main__':
    main()
