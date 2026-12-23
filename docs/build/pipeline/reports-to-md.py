#!/usr/bin/env python3
"""Turn the slice reports in a build run's journal into two files:

  <out>/built-so-far.md   what later engineers need (summary, deviations, notes for other slices)
  <out>/lead-ledger.md    what the lead needs (checks, not done, decisions for the owner)

Usage: reports-to-md.py <out dir> <journal.jsonl> [<journal.jsonl> ...]
Both files are rewritten from all journals given, in order.
"""
import json
import sys
from pathlib import Path

out = Path(sys.argv[1])
reports = []
for journal in sys.argv[2:]:
    for line in open(journal):
        try:
            row = json.loads(line)
        except ValueError:
            continue
        result = row.get('result')
        if row.get('type') == 'result' and isinstance(result, dict) and 'slice' in result:
            reports.append(result)

# a slice that was continued reports twice: keep the last report of each slice, in first-seen order
order, last = [], {}
for r in reports:
    if r['slice'] not in last:
        order.append(r['slice'])
    last[r['slice']] = r

built = ['# What is already built in this module (reports of the finished slices)', '',
         'Read all of it: the notes "for other slices" are addressed to you. Where a note and the brief',
         'differ, the note describes what really exists in the tree.', '']
ledger = ['# Lead ledger — checks, gaps and decisions reported by the slices', '']
for sid in order:
    r = last[sid]
    built += [f"## {sid} — {'finished' if r.get('finished') else 'NOT finished'}", '', r.get('summary', '').strip(), '']
    if r.get('for_other_slices'):
        built += ['**For other slices:**', ''] + [f'- {x.strip()}' for x in r['for_other_slices']] + ['']
    if r.get('deviations'):
        built += ['**Deviations from the brief:**', ''] + [f'- {x.strip()}' for x in r['deviations']] + ['']
    ledger += [f"## {sid} — {'finished' if r.get('finished') else 'NOT finished'}", '']
    if r.get('checks'):
        ledger += ['**Checks:**', ''] + [f"- `{c.get('command', '').strip()}` → {c.get('result', '').strip()}" for c in r['checks']] + ['']
    if r.get('not_done'):
        ledger += ['**Not done:**', ''] + [f'- {x.strip()}' for x in r['not_done']] + ['']
    if r.get('deviations'):
        ledger += ['**Deviations:**', ''] + [f'- {x.strip()}' for x in r['deviations']] + ['']
    if r.get('decisions_for_owner'):
        ledger += ['**Decisions for the owner:**', ''] + [f'- {x.strip()}' for x in r['decisions_for_owner']] + ['']

# what the lead changed or wants every later slice to know (kept by hand beside the reports)
extra = out / 'lead-additions.md'
if extra.exists():
    built += [extra.read_text().strip(), '']

out.mkdir(parents=True, exist_ok=True)
(out / 'built-so-far.md').write_text('\n'.join(built) + '\n')
(out / 'lead-ledger.md').write_text('\n'.join(ledger) + '\n')
print(f"{len(order)} slices: {', '.join(order)}")
print(f"built-so-far.md: {len(built)} lines; lead-ledger.md: {len(ledger)} lines")
