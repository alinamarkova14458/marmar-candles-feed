"""Turn the decrypted orders-open.js output into ArtifactData batch writes for «MarMar ražošana»
(https://claude.ai/artifact/3MdAPzXfgrnwZFtBMhYdD1).
Usage: python3 production_sync.py <decrypted-result.txt> <current-db.json> > writes.json
current-db.json: {"stock": {id: {data, version}}, "orders": {id: {data, version}}, "meta": {"sync": {data, version}}}
Rules: deadline = paid (or order) date + 7 days, vacation 26.11–3.12 counts from 4.12; personalised/wedding —
client's wished date minus 3 days (else +14); orders that left processing/on-hold are marked sent (stock moved)."""
import json, re, sys, datetime as dt
OVERRIDE = {'28398': '2026-12-09'}  # pickup in Riga office 9–10.12 (client's comment)
BALL = {24572: 'bumba-bordo', 28352: 'bumba-zals', 28353: 'bumba-sarkans', 28354: 'bumba-pienbalts'}
VAC = (dt.date(2026, 11, 26), dt.date(2026, 12, 3))
raw = open(sys.argv[1], encoding='utf-8').read()
orders = json.loads(re.search(r'PRODUCTION_JSON (\[.*\])', raw).group(1))
db = json.load(open(sys.argv[2]))
stock, old = db['stock'], db['orders']
writes, new_stock = [], {}
def day(s): return dt.date.fromisoformat(s[:10])
PERSONAL = (25078, 28329, 28330, 28359)
def key_for(it, oid):
    if it['vid'] in BALL: return BALL[it['vid']]
    if it['pid'] in PERSONAL: return 'o%s-%s' % (oid, it['pid'])  # personalised: own row per order
    return 'v%s' % (it['vid'] or it['pid'])
def label_for(it):
    name = re.sub(r'Ziemassvētku bumbas formas svece.*', 'Ziemassvētku bumba', it['name'])
    attrs = [v for k, v in it['meta'] if k.upper().startswith('IZVĒLIETIES') or k in ('CIPARS', 'Lentes krāsa', 'Svece', 'Teksts', 'Personalizācija')]
    attrs = [a for a in attrs if a and a not in name]
    lab = name + (' · ' + ' · '.join(attrs) if attrs else '')
    return lab[:140]
open_ids = set()
for o in orders:
    oid = str(o['id']); open_ids.add(oid)
    base = day(o['paid'] or o['created'])
    if VAC[0] <= base <= VAC[1]: base = VAC[1] + dt.timedelta(days=1)
    m = {k: v for it in o['items'] for k, v in it['meta']}
    wish = m.get('Vēlamais saņemšanas datums', '')
    personal = any(it['pid'] in PERSONAL for it in o['items'])
    if wish and re.match(r'\d\d\.\d\d\.\d{4}', wish):
        d, mo, y = map(int, wish.split('.')); deadline = dt.date(y, mo, d) - dt.timedelta(days=3)
    else:
        deadline = base + dt.timedelta(days=14 if personal else (2 if any('Steidzam' in f for f in o['fees']) else 7))
    if oid in OVERRIDE: deadline = dt.date.fromisoformat(OVERRIDE[oid])
    notes = []
    if o['status'] == 'on-hold': notes.append('Ждёт оплату по счёту')
    if any('Steidzam' in f for f in o['fees']): notes.append('Срочный (+5 €)')
    if 'Iļģuciem' in o['ship']: notes.append('Самовывоз (Jaunsaules 7a)')
    if wish: notes.append('Клиент хочет получить до ' + wish)
    for k in ('Vēlmes', 'Kāzu datums', 'Datums uz birkas/uzlīmes'):
        if m.get(k): notes.append(f'{k}: {m[k]}')
    if o['note']: notes.append('Комментарий: ' + o['note'])
    items = []
    for it in o['items']:
        k = key_for(it, oid); items.append({'key': k, 'qty': it['qty']})
        if k not in stock and k not in new_stock:
            new_stock[k] = {'group': 'citas', 'label': label_for(it), 'made': 0, 'ready': 0, 'sent': 0, 'sort': 50}
    data = {'num': '#' + oid, 'name': f"{o['first'].strip()} {o['last'].strip()[:1] + '.' if o['last'].strip() else ''}".strip(),
            'deadline': deadline.isoformat(), 'items': items, 'note': ' · '.join(notes), 'sent': False}
    if oid in old:
        if old[oid]['data'].get('sent'): continue
        # deadline is not overwritten: it may have been adjusted by hand
        upd = {k: data[k] for k in ('items', 'name') if old[oid]['data'].get(k) != data[k]}  # note is set only once: Alina may edit it on the page
        if upd:
            writes.append({'op': 'update', 'collection': 'orders', 'doc_id': oid, 'data': upd, 'if_version': old[oid]['version']})
    else:
        writes.append({'op': 'set', 'collection': 'orders', 'doc_id': oid, 'data': data})
for k, v in new_stock.items():
    writes.append({'op': 'set', 'collection': 'stock', 'doc_id': k, 'data': v})
# orders no longer open (completed/cancelled on the site) -> sent; move stock ready -> sent
moved = {}
for oid, d in old.items():
    # manual orders (not on the site, e.g. paid in cash) are marked sent by Alina herself
    if oid in open_ids or d['data'].get('sent') or d['data'].get('manual'): continue
    for it in d['data'].get('items', []):
        moved[it['key']] = moved.get(it['key'], 0) + it['qty']
    writes.append({'op': 'update', 'collection': 'orders', 'doc_id': oid, 'data': {'sent': True, 'sentAt': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}, 'if_version': d['version']})
for k, q in moved.items():
    if k in stock:
        s = stock[k]['data']
        writes.append({'op': 'update', 'collection': 'stock', 'doc_id': k, 'data': {'ready': max(0, s.get('ready', 0) - q), 'sent': s.get('sent', 0) + q}, 'if_version': stock[k]['version']})
today = dt.date.today().strftime('%d.%m.%Y')
writes.append({'op': 'update', 'collection': 'meta', 'doc_id': 'sync', 'data': {'at': today}, 'if_version': db['meta']['sync']['version']})
json.dump(writes, sys.stdout, ensure_ascii=False, indent=1)
