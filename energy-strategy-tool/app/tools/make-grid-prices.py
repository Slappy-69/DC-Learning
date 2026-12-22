#!/usr/bin/env python3
"""Makes src/data/grid-prices.js: past day-ahead wholesale electricity prices by country, for the Grid page's graphs.

Source: Ember, "European wholesale electricity price data" (from ENTSO-E, EMR for the UK, SEMOpx for Ireland), CC BY 4.0.
Download the hourly zip, then:  python3 -I make-grid-prices.py <hourly.zip> <accessed YYYY-MM-DD>
  https://storage.googleapis.com/emb-prod-bkt-publicdata/public-downloads/price/outputs/european_wholesale_electricity_price_data_hourly.zip
Display only: no run reads these figures.
"""
import csv, io, json, os, sys, zipfile

CODES = dict(AUT='AT', BEL='BE', BGR='BG', HRV='HR', CYP='CY', CZE='CZ', DNK='DK', EST='EE', FIN='FI', FRA='FR', DEU='DE',
             GRC='GR', HUN='HU', IRL='IE', ITA='IT', LVA='LV', LTU='LT', LUX='LU', MLT='MT', NLD='NL', POL='PL', PRT='PT',
             ROU='RO', SVK='SK', SVN='SI', ESP='ES', SWE='SE', GBR='GB', NOR='NO', CHE='CH')
FIRST = 2019

def r(x, n=1):
    return None if x is None else round(x, n)

def mean(a):
    return sum(a) / len(a) if a else None

def main(zpath, accessed):
    out, last = {}, ''
    with zipfile.ZipFile(zpath) as z, z.open('all_countries.csv') as f:
        rows = {}
        for row in csv.DictReader(io.TextIOWrapper(f, 'utf-8')):
            code = CODES.get(row['ISO3 Code'])
            when = row['Datetime (Local)']
            if not code or int(when[:4]) < FIRST or not row['Price (EUR/MWhe)']:
                continue
            rows.setdefault(code, []).append((when, float(row['Price (EUR/MWhe)'])))
    for code, data in sorted(rows.items()):
        data.sort()
        last = max(last, data[-1][0][:10])
        years, months, by_year = {}, {}, {}
        for when, p in data:
            by_year.setdefault(int(when[:4]), []).append((int(when[5:7]), int(when[11:13]), p))
            months.setdefault(when[:7], []).append(p)
        for y, list_ in by_year.items():
            ps = sorted(p for _, _, p in list_)
            years[y] = dict(avg=r(mean(ps)), neg=sum(p < 0 for p in ps), p5=r(ps[int(0.05 * (len(ps) - 1))]),
                            p95=r(ps[int(0.95 * (len(ps) - 1))]), hours=len(ps))
        # The last complete year: its hour-of-day shapes, month-by-hour map and price-duration curve.
        full = max(y for y, v in years.items() if v['hours'] >= 8700) if any(v['hours'] >= 8700 for v in years.values()) else None
        if full is None:
            continue
        ly = by_year[full]
        hod = lambda pick: [r(mean([p for m, h, p in ly if h == k and m in pick])) for k in range(24)]
        ps = sorted((p for _, _, p in ly), reverse=True)
        out[code] = dict(
            years=years, full=full,
            months=[[k, r(mean(v))] for k, v in sorted(months.items())],
            day=dict(year=hod(range(1, 13)), winter=hod((1, 2, 12)), summer=hod((6, 7, 8))),
            map=[[r(mean([p for mm, h, p in ly if mm == m and h == k]), 0) for k in range(24)] for m in range(1, 13)],
            duration=[r(ps[round(i / 100 * (len(ps) - 1))]) for i in range(101)],
        )
    head = ('// Made by tools/make-grid-prices.py. Do not edit by hand.\n'
            '// Source: Ember, European wholesale electricity price data (ENTSO-E; EMR for the UK; SEMOpx for Ireland), CC BY 4.0,\n'
            '// https://ember-energy.org/data/european-wholesale-electricity-price-data/\n'
            f'// Accessed {accessed}. Day-ahead wholesale prices, EUR/MWh, hours in local time. Display only: no run reads them.\n')
    body = f'export const PRICE_META = {json.dumps(dict(accessed=accessed, last=last, url="https://ember-energy.org/data/european-wholesale-electricity-price-data/"))};\n'
    body += f'export const GRID_PRICES = {json.dumps(out, separators=(",", ":"))};\n'
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'data', 'grid-prices.js')
    with open(path, 'w') as g:
        g.write(head + body)
    print(len(out), 'countries to', last, os.path.getsize(path), 'bytes')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
