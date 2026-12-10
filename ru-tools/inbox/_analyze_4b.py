import json, os, glob

root = r'C:\Users\nikit\Preset making\LittleWhiteBox-ru'
units = {u['id']: u for u in json.load(open(os.path.join(root, 'ru-tools', 'units.json'), encoding='utf-8'))}
skel = json.load(open(os.path.join(root, 'ru-tools', 'inbox', 'b-tavern-4b.json'), encoding='utf-8'))
cat, files = {}, {}
for p in glob.glob(os.path.join(root, 'ru-tools', 'ru', '*.json')):
    d = json.load(open(p, encoding='utf-8'))
    for k, v in d.items():
        cat[int(k)] = v
        files[int(k)] = os.path.basename(p)
skip = set(json.load(open(os.path.join(root, 'ru-tools', 'skip.json'), encoding='utf-8')))
skipm = set(json.load(open(os.path.join(root, 'ru-tools', 'skip-manual.json'), encoding='utf-8')))

out = []
out.append('skeleton ids: %d' % len(skel))
n = 0
for sid in skel:
    i = int(sid)
    if i in cat:
        n += 1
        out.append('CAT %d\t%s\t=> %s\t[%s]' % (i, units[i]['key'], cat[i], files[i]))
out.append('overlap catalog: %d' % n)
out.append('--- skip ids in skeleton ---')
for sid in skel:
    i = int(sid)
    if i in skip or i in skipm:
        out.append('SKIP %d\t%s' % (i, units[i]['key']))
out.append('--- unknown in units ---')
for sid in skel:
    if int(sid) not in units:
        out.append('missing ' + sid)
with open(os.path.join(root, 'output', '_overlap-4b.txt'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(out) + '\n')
print('written %d lines' % len(out))
