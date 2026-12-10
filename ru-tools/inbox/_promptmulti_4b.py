import json, os, re, sys

root = r'C:\Users\nikit\Preset making\LittleWhiteBox-ru'
units = {u['id']: u for u in json.load(open(os.path.join(root, 'ru-tools', 'units.json'), encoding='utf-8'))}
report = open(os.path.join(root, 'output', 'report-b-tavern-4b.txt'), encoding='utf-8').read().splitlines()

cur = None
out = []
for line in report:
    if line.startswith('## '):
        cur = line[3:]
        continue
    if not line or line.startswith('#') or cur is None:
        continue
    parts = line.split('\t')
    if len(parts) < 4:
        continue
    uid = int(parts[0])
    if cur.startswith('modules/tavern/app-src/features/phone-os/apps/messages/tavern-messages-prompt.ts') or \
       cur.startswith('modules/tavern/app-src/features/phone-os/apps/tasks/tavern-task-prompts.ts'):
        files = units[uid]['files']
        kinds = units[uid]['kinds']
        if len(files) > 1:
            out.append('%d\t%s\t%s\t%s' % (uid, kinds, '; '.join(f for f in files if 'prompt' not in f), units[uid]['key'][:40]))
with open(os.path.join(root, 'output', '_prompt-multi-4b.txt'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(out) + '\n')
print('rows', len(out))
