import json, os, sys

root = r'C:\Users\nikit\Preset making\LittleWhiteBox-ru'
sys.path.insert(0, os.path.join(root, 'ru-tools'))
import l10n

inbox = os.path.join(root, 'ru-tools', 'inbox')
skel = json.load(open(os.path.join(inbox, 'b-tavern-4b.json'), encoding='utf-8'))
units = {u['key']: u for u in l10n.load_json(l10n.UNITS_FILE, [])}

report = open(os.path.join(root, 'output', 'report-b-tavern-4b.txt'), encoding='utf-8').read().splitlines()
files = []
for line in report:
    if line.startswith('## '):
        files.append(line[3:].split('  (')[0].strip())

problems = []
checked = 0
for rel in files:
    path = os.path.join(root, rel)
    text = l10n.read_text(path)
    for kind, start, end, raw, extra in l10n.occurrences_for(rel, text):
        key = l10n.key_of(kind, raw)
        unit = units.get(key)
        if unit is None:
            continue
        uid = str(unit['id'])
        if uid not in skel:
            continue
        value = skel[uid]
        if not value:
            continue
        if value == key:
            problems.append('%s:%d translation equals source' % (rel, start))
            continue
        problem = l10n.validate(kind, raw, value, extra)
        if problem:
            problems.append('%s:%d id=%s %s :: %s' % (rel, start, uid, problem, json.dumps(value, ensure_ascii=False)))
        checked += 1

print('checked occurrences:', checked)
print('problems:', len(problems))
for p in problems:
    print('PROBLEM', p)

# ids in skeleton whose source is still Chinese somewhere but translation empty
empty = []
for rel in files:
    path = os.path.join(root, rel)
    text = l10n.read_text(path)
    for kind, start, end, raw, extra in l10n.occurrences_for(rel, text):
        key = l10n.key_of(kind, raw)
        unit = units.get(key)
        if unit is None:
            continue
        uid = str(unit['id'])
        if uid in skel and not skel[uid]:
            empty.append(uid)
print('empty ids occurring in current sources:', len(set(empty)), sorted(set(empty), key=int))
