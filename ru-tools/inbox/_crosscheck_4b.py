import json, os, sys

root = r'C:\Users\nikit\Preset making\LittleWhiteBox-ru'
sys.path.insert(0, os.path.join(root, 'ru-tools'))
import l10n
inbox = os.path.join(root, 'ru-tools', 'inbox')
skel = json.load(open(os.path.join(inbox, 'b-tavern-4b.json'), encoding='utf-8'))
units = {u['id']: u for u in l10n.load_json(l10n.UNITS_FILE, [])}

# multi-file units among translated ids
multi = []
for uid, value in skel.items():
    if not value:
        continue
    u = units[int(uid)]
    others = [f for f in u['files'] if 'phone-os/apps' not in f]
    if others:
        multi.append((uid, u['key'][:30], u['files'], value[:40]))
print('translated multi-file units:', len(multi))
for m in multi:
    print(m[0], m[1], '=>', m[3], '| files:', len(m[2]))

# risky chars in translations
print('--- risky chars ---')
for uid, value in skel.items():
    if not value:
        continue
    for ch in ('"', "'", '`', '\\'):
        if ch in value:
            print('RISK', uid, repr(ch), value)
