"""Inventory of Chinese text in the LittleWhiteBox sources.

Extracts string literals, markup text and JSON strings that contain CJK
characters, splits them by length (short = UI labels, long = prompt-like
texts) and writes the full list to inventory.json next to this script.

Run from the repository root:  python ru-tools/inventory.py
"""
import collections
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXCLUDE_DIRS = {'.git', 'dist', 'libs', 'node_modules', 'output'}
CJK = re.compile(r'[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]')
JS_EXT = {'.js', '.mjs', '.cjs', '.ts', '.mts', '.cts'}
CODE_EXT = JS_EXT | {'.html', '.vue', '.css'}


def js_strings(text):
    """Yield string literals from JS-like code, skipping comments and regexes."""
    i, n = 0, len(text)
    while i < n:
        c = text[i]
        if c == '/' and i + 1 < n and text[i + 1] == '/':
            j = text.find('\n', i)
            i = n if j < 0 else j
            continue
        if c == '/' and i + 1 < n and text[i + 1] == '*':
            j = text.find('*/', i + 2)
            i = n if j < 0 else j + 2
            continue
        if c in ('"', "'"):
            q, j, buf = c, i + 1, []
            while j < n:
                d = text[j]
                if d == '\\':
                    buf.append(text[j:j + 2])
                    j += 2
                    continue
                if d == q:
                    break
                buf.append(d)
                j += 1
            yield ''.join(buf)
            i = j + 1
            continue
        if c == '`':
            j, buf = i + 1, []
            while j < n:
                d = text[j]
                if d == '\\':
                    buf.append(text[j:j + 2])
                    j += 2
                    continue
                if d == '`':
                    break
                if d == '$' and j + 1 < n and text[j + 1] == '{':
                    depth, j = 1, j + 2
                    while j < n and depth:
                        e = text[j]
                        if e == '{':
                            depth += 1
                        elif e == '}':
                            depth -= 1
                        elif e in '"\'`':
                            q = e
                            j += 1
                            while j < n and text[j] != q:
                                if text[j] == '\\':
                                    j += 1
                                j += 1
                        j += 1
                    buf.append('${...}')
                    continue
                buf.append(d)
                j += 1
            yield ''.join(buf)
            i = j + 1
            continue
        i += 1


def markup_strings(text):
    res = []
    for m in re.finditer(r'=\s*(?:"([^"]*)"|\'([^\']*)\')', text):
        res.append(m.group(1) if m.group(1) is not None else m.group(2))
    for m in re.finditer(r'>([^<]*)<', text):
        res.append(m.group(1))
    return res


def markup_parts(text):
    text = re.sub(r'<!--.*?-->', '', text, flags=re.S)
    res, pos = [], 0
    for m in re.finditer(r'(<script\b[^>]*>)(.*?)(</script\s*>)', text, flags=re.S | re.I):
        res.extend(markup_strings(text[pos:m.start()]))
        res.extend(js_strings(m.group(2)))
        pos = m.end()
    res.extend(markup_strings(text[pos:]))
    return res


def json_strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, dict):
        for value in obj.values():
            yield from json_strings(value)
    elif isinstance(obj, list):
        for value in obj:
            yield from json_strings(value)


def file_strings(path, ext):
    try:
        with open(path, encoding='utf-8') as handle:
            text = handle.read()
    except (UnicodeDecodeError, OSError):
        return []
    if ext == '.json':
        try:
            return list(json_strings(json.loads(text)))
        except ValueError:
            return []
    if ext in JS_EXT:
        return list(js_strings(text))
    if ext in ('.html', '.vue'):
        return markup_parts(text)
    if ext == '.css':
        return [a or b for a, b in re.findall(r'"([^"\n]*)"|\'([^\'\n]*)\'', text)]
    return []


def bucket(size):
    if size <= 30:
        return 'short'
    if size <= 150:
        return 'medium'
    return 'long'


def area_of(rel):
    parts = rel.replace('\\', '/').split('/')
    if parts[0] in ('modules', 'docs', 'server-plugin') and len(parts) > 2:
        return '/'.join(parts[:2])
    return parts[0] if len(parts) > 1 else '(root)'


def is_test(rel):
    rel = rel.replace('\\', '/')
    return '.test.' in rel or '/tests/' in rel or '/test/' in rel or rel.startswith('tests/')


def main():
    records = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
        for name in filenames:
            ext = os.path.splitext(name)[1].lower()
            if ext not in CODE_EXT | {'.json'}:
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, ROOT).replace('\\', '/')
            for value in file_strings(path, ext):
                size = len(CJK.findall(value))
                if size:
                    records.append({'path': rel, 'text': value, 'cjk': size,
                                    'bucket': bucket(size), 'test': is_test(rel)})

    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'inventory.json'), 'w', encoding='utf-8') as handle:
        json.dump(records, handle, ensure_ascii=False, indent=0)

    ui = [r for r in records if not r['test']]
    print(f'files with CJK strings: {len({r["path"] for r in records})}')
    print(f'all strings: {len(records)} (in tests: {len(records) - len(ui)})')
    print(f'unique non-test strings: {len({r["text"] for r in ui})}')
    for name in ('short', 'medium', 'long'):
        rows = [r for r in ui if r['bucket'] == name]
        print(f'  {name:6}: {len(rows):6} strings, {sum(r["cjk"] for r in rows):7} CJK chars, unique {len({r["text"] for r in rows})}')

    print('\narea: files | short | medium | long | chars(short+medium)')
    by_area = collections.defaultdict(list)
    for r in ui:
        by_area[area_of(r['path'])].append(r)
    rows = sorted(by_area.items(), key=lambda kv: -len(kv[1]))
    for area, items in rows:
        short = sum(1 for r in items if r['bucket'] == 'short')
        medium = sum(1 for r in items if r['bucket'] == 'medium')
        long_ = sum(1 for r in items if r['bucket'] == 'long')
        chars = sum(r['cjk'] for r in items if r['bucket'] != 'long')
        print(f'{area:36} {len({r["path"] for r in items}):4} | {short:5} | {medium:5} | {long_:5} | {chars:7}')

    print('\ntop files by short+medium strings:')
    by_file = collections.Counter(r['path'] for r in ui if r['bucket'] != 'long')
    for path, count in by_file.most_common(30):
        print(f'{count:5}  {path}')


if __name__ == '__main__':
    main()
