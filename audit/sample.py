"""Create deterministic demonstration records, never real utility or client data."""
from pathlib import Path
import csv
import random

BASE = Path(__file__).resolve().parent
rng = random.Random(20261211)
seasons = [116, 108, 98, 92, 97, 110, 127, 120, 101, 90, 97, 111]
sites, bills, months = [], [], []
for i in range(48):
    region = ['Central', 'East', 'North', 'West'][i % 4]
    sites.append((f'M{i+1:03}', f'{region} {i//4+1:02}', region, 12+i%5, 4200+(i%3)*500))
for t in range(23):
    period = f'{2025+t//12}-{t%12+1:02}'
    months.append((period,))
    for i, (meter, _, _, rate, fee) in enumerate(sites):
        slot = (i-7*t) % 48
        if t>=12 and slot in ([0, 9] if t%2==0 else [0]):
            continue
        kwh = round((5500+(i*827)%20500)*seasons[t%12]/100*rng.uniform(.96,1.04))
        if t>=12 and slot in (2, 3, 14):
            kwh = round(kwh * 1.45)
        cents = kwh*rate+fee
        if t>=12 and slot in (4, 7, 12):
            cents += [38750, 72500, -14500][[4,7,12].index(slot)]
        n = 2 if t>=12 and slot in ([1, 18] if t%3 else [1]) else 1
        for j in range(n):
            bills.append((f'INV{len(bills)+10001}',meter,period,period+f'-{25+j:02}',kwh,cents))

for file,header,rows in [
    ('sites','meter,site,region,rate,fee',sites),
    ('periods','period',months),
    ('bills','invoice,meter,period,received,kwh,cents',bills)
]:
    with (BASE/(file+'.csv')).open('w',newline='',encoding='utf-8') as stream:
        writer=csv.writer(stream)
        writer.writerow(header.split(','))
        writer.writerows(rows)
