import json, os

root = r'C:\Users\nikit\Preset making\LittleWhiteBox-ru'
units = {u['id']: u for u in json.load(open(os.path.join(root, 'ru-tools', 'units.json'), encoding='utf-8'))}
skel = json.load(open(os.path.join(root, 'ru-tools', 'inbox', 'b-tavern-4b.json'), encoding='utf-8'))
cat = set()
for name in os.listdir(os.path.join(root, 'ru-tools', 'ru')):
    if name.endswith('.json'):
        d = json.load(open(os.path.join(root, 'ru-tools', 'ru', name), encoding='utf-8'))
        cat.update(int(k) for k in d)

PROMPTS = ('tavern-messages-prompt.ts', 'tavern-task-prompts.ts')
report = open(os.path.join(root, 'output', 'report-b-tavern-4b.txt'), encoding='utf-8').read().splitlines()
cur = None
rows = []
for line in report:
    if line.startswith('## '):
        cur = line[3:]
        rows.append(('FILE', cur, '', ''))
        continue
    if not line or line.startswith('#') or cur is None:
        continue
    parts = line.split('\t')
    if len(parts) < 4:
        continue
    uid = int(parts[0])
    if uid in cat:
        continue
    if cur.split('/')[-1] in PROMPTS:
        continue
    rows.append(('U', uid, parts[1], units[uid]['key'] + '\t|| ' + parts[3]))

out = []
for r in rows:
    if r[0] == 'FILE':
        out.append('')
        out.append('==== ' + r[1])
    else:
        out.append('%d\t%s\t%s' % (r[1], r[2], r[3]))
with open(os.path.join(root, 'output', '_work-4b.txt'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(out) + '\n')
print('rows', len(rows))
