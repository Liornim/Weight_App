"""Copy step counts from the hc-steps Worker (Samsung Health -> Health Connect -> HC Webhook)
into v2/data/coach.json. A day's steps change only when the Worker's number is higher than
what is already written (screenshots stay the floor). Only days that already have an entry,
plus today (Asia/Jerusalem), are touched. Prints what changed; exits 0 either way."""
import json, sys, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

URL = 'https://hc-steps.noamharelnim.workers.dev/steps'
PATH = 'v2/data/coach.json'

try:
    req = urllib.request.Request(URL, headers={'User-Agent': 'weight-app-steps/1.0 (github actions)'})
    with urllib.request.urlopen(req, timeout=20) as r:
        days = json.load(r).get('days') or {}
except Exception as e:
    print('worker unreachable:', e)
    sys.exit(0)

d = json.load(open(PATH, encoding='utf-8'))
entries = d.get('entries', [])
by_date = {e.get('date'): e for e in entries}
today = datetime.now(ZoneInfo('Asia/Jerusalem')).strftime('%Y-%m-%d')
changed = []
for day, n in sorted(days.items()):
    if not isinstance(n, (int, float)) or n <= 0:
        continue
    n = int(round(n))
    e = by_date.get(day)
    if e is None:
        if day != today:
            continue
        e = {'date': day, 'steps': 0, 'meals': []}
        entries.append(e)
        by_date[day] = e
    old = e.get('steps')
    if not isinstance(old, (int, float)) or n > old:
        e['steps'] = n
        changed.append(f'{day}: {old} -> {n}')

if changed:
    entries.sort(key=lambda x: x.get('date', ''))
    with open(PATH, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
    print('\n'.join(changed))
else:
    print('no change')
