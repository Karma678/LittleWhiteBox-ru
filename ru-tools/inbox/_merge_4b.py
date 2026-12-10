import json, glob, os, sys

root = r'C:\Users\nikit\Preset making\LittleWhiteBox-ru'
inbox = os.path.join(root, 'ru-tools', 'inbox')
skeleton_path = os.path.join(inbox, 'b-tavern-4b.json')
skel = json.load(open(skeleton_path, encoding='utf-8'))

# first: reuse existing catalog values for ids that are already translated globally
cat = {}
for p in glob.glob(os.path.join(root, 'ru-tools', 'ru', '*.json')):
    for k, v in json.load(open(p, encoding='utf-8')).items():
        cat[int(k)] = v
filled = 0
for uid in list(skel):
    if int(uid) in cat:
        skel[uid] = cat[int(uid)]
        filled += 1

sys.path.insert(0, inbox)
import _map1_4b
map1 = _map1_4b.MAP
try:
    import _map2_4b
    map2 = _map2_4b.MAP
except ImportError:
    map2 = {}
applied = 0
for uid, value in list(map1.items()) + list(map2.items()):
    if str(uid) not in skel:
        print('WARN id not in skeleton:', uid)
        continue
    skel[str(uid)] = value
    applied += 1

with open(skeleton_path, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(skel, f, ensure_ascii=False, indent=1)
    f.write('\n')
nonempty = sum(1 for v in skel.values() if v)
print('catalog filled:', filled, 'map applied:', applied, 'non-empty now:', nonempty, '/', len(skel))
