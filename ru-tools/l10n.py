"""Russian localisation tooling for the LittleWhiteBox fork.

A *unit* is one translatable piece of text: a JS string literal, an attribute
value or a text node of HTML/Vue markup that contains Chinese characters. Long
template literals that embed HTML or CSS are treated as markup, so only their
visible parts (text nodes, attribute values and literals inside ${...}) become
units. Units have stable integer ids stored in units.json; translations live in
ru/*.json as {"id": "русский текст"} and are written back as a whole, so text
that is not in the catalog (prompts, data) is never touched.

    python ru-tools/l10n.py extract            # (re)build units.json
    python ru-tools/l10n.py status             # coverage per area
    python ru-tools/l10n.py report FILTER...    # untranslated units of files whose path contains FILTER
    python ru-tools/l10n.py apply [FILTER...]  # apply translations (all files without FILTER)
    python ru-tools/l10n.py check              # catalog sanity: unknown ids, ids equal to source
"""
import argparse
import collections
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CATALOG_DIR = os.path.join(HERE, 'ru')
UNITS_FILE = os.path.join(HERE, 'units.json')
SKIP_FILE = os.path.join(HERE, 'skip.json')
OVERRIDE_FILE = os.path.join(HERE, 'overrides.json')
MANUAL_SKIP_FILE = os.path.join(HERE, 'skip-manual.json')

EXCLUDE_DIRS = {'.git', 'dist', 'libs', 'node_modules', 'output', 'ru-tools'}
SOURCE_EXT = {'.js', '.mjs', '.cjs', '.ts', '.mts', '.cts', '.html', '.vue'}
CJK = re.compile(r'[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]')
CYRILLIC = re.compile(r'[\u0400-\u04ff]')
WS = re.compile(r'\s+')
PAD = re.compile(r'\s*')
EXPRESSION = re.compile(r'\$\{[^{}]*\}')
STRUCTURED = re.compile(r'<[a-zA-Z!]')
STRUCTURED_LENGTH = 160
# verify() counts every unit, translated or not; the other commands only look at Chinese text.
EMIT_ALL = False
# Developer-only text: console output and internal type-validation errors.
AUTO_SKIP = re.compile(r'((?:console|logger|xbLog|log)\.\w+(?:\.\w+)*\(|throw new TypeError\()\s*[\'"`]?$')

# Chinese text that is data or model-facing prompt text rather than interface.
SKIP_FILES = {
    'modules/story-summary/vector/utils/stopwords-base.js',
    # Scene-planner protocol: instructions and tool descriptions sent to the text model.
    'modules/draw/shared/scene-plan-contract.js',
    'modules/draw/shared/scene-plan-tool.js',
    # Parts of a regular expression that recognises generic character names.
    'modules/draw/shared/generic-char-name.js',
}
# Folders and files whose Chinese text is sent to the text model or is example data.
SKIP_PREFIXES = (
    'modules/card-workspace/skill/frontend/examples/',
    'modules/variables/state3/skill/references/examples/',
    'modules/assistant/app-src/prompts/',
    'modules/story-summary/vector/llm/',
    'modules/story-summary/data/character-aliases.js',
    'modules/story-summary/data/generation-rules.js',
    'modules/story-summary/generate/prompt.js',
    'modules/story-outline/story-outline-prompt.js',
    'modules/ebook/app-src/prompts.js',
    'modules/agent-core/adapters/text-tool-protocol.js',
    'modules/variables/state3/definition/example.ts',
    # Default writing templates of the e-book app: they are content for the writing model.
    'modules/ebook/shared/book-templates.js',
    # 小白OS prompt builders and prototype documents (content for the model, not UI chrome).
    'modules/xiaobai-os/apps/messages/prompt/',
    'modules/xiaobai-os/apps/tasks/generation/board-prompt.ts',
    'modules/xiaobai-os/apps/learning/agent/prompt.ts',
    'modules/xiaobai-os/apps/fourth-wall/domain/prompt.ts',
    'modules/xiaobai-os/docs/prototypes/',
)
KEYWORDS = {'return', 'case', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'do', 'else', 'yield', 'await', 'throw'}
TAG_RE = re.compile(r'<(/?)([A-Za-z][\w:.-]*)')
ATTR_NAME_RE = re.compile(r'([\w@:.\[\]-]+)\s*=?\s*$')


def is_test(rel):
    return '.test.' in rel or '/tests/' in rel or rel.startswith('tests/') or '/test/' in rel


def source_files():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDE_DIRS)
        for name in sorted(filenames):
            if os.path.splitext(name)[1].lower() not in SOURCE_EXT:
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, ROOT).replace('\\', '/')
            if is_test(rel) or rel in SKIP_FILES or rel.startswith(SKIP_PREFIXES):
                continue
            yield rel, path


def regex_can_start(text, i):
    j = i - 1
    while j >= 0 and text[j] in ' \t\r\n':
        j -= 1
    if j < 0:
        return True
    c = text[j]
    if c in ')]}':
        return False
    if c.isalnum() or c in '_$':
        k = j
        while k >= 0 and (text[k].isalnum() or text[k] in '_$'):
            k -= 1
        return text[k + 1:j + 1] in KEYWORDS
    return True


def template_expressions(raw):
    """(start, end) spans of ${...} expressions inside a template literal body, end exclusive."""
    spans, i, n = [], 0, len(raw)
    while i < n:
        d = raw[i]
        if d == '\\':
            i += 2
            continue
        if d == '$' and raw[i + 1:i + 2] == '{':
            depth, j = 1, i + 2
            while j < n and depth:
                e = raw[j]
                if e == '\\':
                    j += 2
                    continue
                if e in '"\'`':
                    j = min(n, scan_js_string(raw, j) + 1)
                    continue
                if e == '{':
                    depth += 1
                elif e == '}':
                    depth -= 1
                j += 1
            spans.append((i, min(j, n)))
            i = min(j, n)
            continue
        i += 1
    return spans


def scan_js_string(text, i):
    """Index of the closing quote of the literal starting at i (len(text) if unterminated)."""
    quote, n = text[i], len(text)
    j = i + 1
    while j < n:
        d = text[j]
        if d == '\\':
            j += 2
            continue
        if d == quote:
            return j
        if quote == '`' and d == '$' and text[j + 1:j + 2] == '{':
            depth, j = 1, j + 2
            while j < n and depth:
                e = text[j]
                if e == '\\':
                    j += 2
                    continue
                if e in '"\'`':
                    inner = scan_js_string(text, j)
                    j = (inner + 1) if inner < n else n
                    continue
                if e == '{':
                    depth += 1
                elif e == '}':
                    depth -= 1
                j += 1
            continue
        j += 1
    return n


def structured_units(full, start, end):
    """Visible parts of a template literal (full[start:end], absolute offsets) that embeds markup or CSS."""
    raw = full[start:end]
    spans = template_expressions(raw)
    masked = list(raw)
    for a, b in spans:
        for k in range(a, b):
            masked[k] = '\x01'
    # Comments inside the template are not shown to the user.
    for m in re.finditer(r'/\*.*?\*/|<!--.*?-->', ''.join(masked), flags=re.S):
        for k in range(m.start(), m.end()):
            masked[k] = '\x02'
    masked = ''.join(masked)
    result = []
    for kind, s, e, _masked_raw, extra in markup_occurrences(masked, start):
        if kind != 'text':
            result.append((kind, s, e, full[s:e], extra))
            continue
        original = full[s:e]
        for m in re.finditer(r'[^\x02]+', original):
            if EMIT_ALL or CJK.search(m.group(0)):
                result.append(('text', s + m.start(), s + m.end(), m.group(0), ''))
    for a, b in spans:
        result.extend(js_occurrences(full[start + a + 2:start + b - 1], start + a + 2, full))
    return result


def js_occurrences(text, base=0, full=None):
    """(kind, start, end, raw, quote) for every string literal in JS-like text.

    `full` is the complete text the slice `text` was taken from, needed to inspect
    long template literals that embed markup.
    """
    if full is None:
        full = text
    occ, i, n = [], 0, len(text)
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
        if c == '/' and regex_can_start(text, i):
            j, in_class = i + 1, False
            while j < n:
                d = text[j]
                if d == '\\':
                    j += 2
                    continue
                if d == '[':
                    in_class = True
                elif d == ']':
                    in_class = False
                elif d == '\n':
                    break
                elif d == '/' and not in_class:
                    break
                j += 1
            i = j + 1
            continue
        if c in '"\'`':
            end = scan_js_string(text, i)
            raw = text[i + 1:end]
            if c == '`' and (len(raw) > STRUCTURED_LENGTH or STRUCTURED.search(raw)):
                occ.extend(structured_units(full, base + i + 1, base + end))
            else:
                occ.append(('js', base + i + 1, base + end, raw, c))
            i = end + 1
            continue
        i += 1
    return occ


def markup_occurrences(text, base=0):
    """Units of HTML/Vue markup: attribute values, text nodes and literals of inline scripts."""
    occ, i, n = [], 0, len(text)
    while i < n:
        lt = text.find('<', i)
        if lt < 0:
            lt = n
        if lt > i and (EMIT_ALL or CJK.search(text[i:lt])):
            occ.append(('text', base + i, base + lt, text[i:lt], ''))
        if lt >= n:
            break
        if text.startswith('<!--', lt):
            end = text.find('-->', lt + 4)
            i = n if end < 0 else end + 3
            continue
        m = TAG_RE.match(text, lt)
        if not m:
            i = lt + 1
            continue
        closing, name = m.group(1) == '/', m.group(2).lower()
        j = m.end()
        while j < n:
            d = text[j]
            if d in '"\'':
                k = text.find(d, j + 1)
                if k < 0:
                    k = n
                if not closing:
                    raw = text[j + 1:k]
                    if EMIT_ALL or CJK.search(raw):
                        am = ATTR_NAME_RE.search(text[m.end():j].rstrip())
                        occ.append(('attr', base + j + 1, base + k, raw, d + (am.group(1) if am else '')))
                j = k + 1
                continue
            if d == '>':
                break
            j += 1
        after = j + 1
        if not closing and name in ('script', 'style'):
            close = re.search(r'</' + name + r'\b', text[j:], re.I)
            body_end = n if not close else j + close.start()
            if name == 'script':
                occ.extend(js_occurrences(text[after:body_end], base + after, text))
            i = n if not close else j + close.end()
            continue
        i = max(after, lt + 1)
    # Literals inside attribute expressions such as :placeholder="'中文'" or @click="fn('中文')".
    for kind, start, end, raw, extra in list(occ):
        if kind == 'attr' and ('"' in raw or "'" in raw or '`' in raw):
            occ.extend(js_occurrences(raw, start, text))
    return occ


def occurrences_for(rel, text):
    if rel.lower().endswith(('.html', '.vue')):
        return markup_occurrences(text)
    return js_occurrences(text)


def key_of(kind, raw):
    return raw if kind == 'js' else WS.sub(' ', raw.strip())


def load_json(path, default):
    if not os.path.exists(path):
        return default
    with open(path, encoding='utf-8') as handle:
        return json.load(handle)


def save_json(path, value):
    with open(path, 'w', encoding='utf-8', newline='\n') as handle:
        json.dump(value, handle, ensure_ascii=False, indent=1)
        handle.write('\n')


def read_text(path):
    with open(path, encoding='utf-8', newline='') as handle:
        return handle.read()


def write_text(path, text):
    with open(path, 'w', encoding='utf-8', newline='') as handle:
        handle.write(text)


def extract():
    """Refresh units.json. The registry is cumulative: units that were translated out of the
    sources keep their id, so the catalog stays valid and the dist bundles can be patched."""
    units = load_json(UNITS_FILE, [])
    known = {unit['key']: unit for unit in units}
    found = {}
    for rel, path in source_files():
        text = read_text(path)
        if not CJK.search(text):
            continue
        for kind, _start, _end, raw, _extra in occurrences_for(rel, text):
            if not CJK.search(raw):
                continue
            key = key_of(kind, raw)
            entry = found.setdefault(key, {'kinds': set(), 'files': set(), 'n': 0})
            entry['kinds'].add(kind)
            entry['files'].add(rel)
            entry['n'] += 1
    next_id = max((unit['id'] for unit in units), default=0) + 1
    for key in sorted(found):
        entry = found[key]
        unit = known.get(key)
        if unit is None:
            unit = {'id': next_id, 'key': key}
            next_id += 1
            units.append(unit)
        unit.update({'kinds': sorted(entry['kinds']), 'files': sorted(entry['files']), 'n': entry['n']})
    units.sort(key=lambda unit: unit['id'])
    save_json(UNITS_FILE, units)
    print(f'{len(units)} units in registry, {len(found)} still present in sources')


def load_catalog():
    catalog = {}
    if not os.path.isdir(CATALOG_DIR):
        return catalog
    for name in sorted(os.listdir(CATALOG_DIR)):
        if not name.endswith('.json'):
            continue
        for name, value in load_json(os.path.join(CATALOG_DIR, name), {}).items():
            uid = int(name) if str(name).isdigit() else name
            if uid in catalog and catalog[uid] != value:
                sys.exit(f'Conflicting translations for id {uid}')
            catalog[uid] = value
    return catalog


def load_skip():
    return set(load_json(SKIP_FILE, [])) | set(load_json(MANUAL_SKIP_FILE, []))


def area_of(rel):
    parts = rel.split('/')
    if parts[0] in ('modules', 'docs', 'server-plugin') and len(parts) > 2:
        return '/'.join(parts[:2])
    return parts[0] if len(parts) > 1 else '(root)'


def status():
    units = load_json(UNITS_FILE, [])
    catalog, skip = load_catalog(), load_skip()
    rows = collections.defaultdict(lambda: [0, 0, 0, 0])
    total = [0, 0, 0, 0]
    for unit in units:
        areas = {area_of(f) for f in unit['files']} or {'(root)'}
        for area in areas:
            row = rows[area]
            row[0] += 1
            if unit['id'] in catalog:
                row[1] += 1
            elif unit['id'] in skip:
                row[2] += 1
            else:
                row[3] += 1
    print(f'{"area":36} {"units":>6} {"done":>6} {"skip":>6} {"todo":>6}')
    for area, row in sorted(rows.items(), key=lambda kv: -kv[1][3]):
        print(f'{area:36} {row[0]:6} {row[1]:6} {row[2]:6} {row[3]:6}')
    for unit in units:
        total[0] += 1
        if unit['id'] in catalog:
            total[1] += 1
        elif unit['id'] in skip:
            total[2] += 1
        else:
            total[3] += 1
    print(f'{"TOTAL (unique units)":36} {total[0]:6} {total[1]:6} {total[2]:6} {total[3]:6}')


def text_hint(text, start):
    lt = text.rfind('<', 0, start)
    if lt < 0:
        return ''
    m = TAG_RE.match(text, lt)
    if not m:
        return ''
    end = text.find('>', lt)
    attrs = text[m.end():end if end > 0 else lt + 300]
    hint = m.group(2)
    idm = re.search(r'\sid="([^"]*)"', attrs)
    cm = re.search(r'\sclass="([^"]*)"', attrs)
    if idm:
        hint += '#' + idm.group(1)
    if cm:
        hint += '.' + cm.group(1).split()[0]
    return hint


def report(filters, everything):
    by_key = {unit['key']: unit for unit in load_json(UNITS_FILE, [])}
    catalog, skip = load_catalog(), load_skip()
    auto_skip = set()
    done_total = 0
    printed_ids = []
    for rel, path in source_files():
        if filters and not any(f in rel for f in filters):
            continue
        text = read_text(path)
        if not CJK.search(text):
            continue
        pending, printed = [], set()
        for kind, start, end, raw, extra in sorted(occurrences_for(rel, text), key=lambda o: o[1]):
            key = key_of(kind, raw)
            unit = by_key.get(key)
            if unit is None or unit['id'] in printed or unit['id'] in catalog or unit['id'] in skip:
                continue
            if kind == 'js':
                line_start = text.rfind('\n', 0, start) + 1
                ctx = text[line_start:start].strip()[-46:]
            elif kind == 'attr':
                ctx = extra
            else:
                ctx = 'text in <' + text_hint(text, start) + '>'
            if not everything and kind == 'js' and AUTO_SKIP.search(ctx):
                auto_skip.add(unit['id'])
                continue
            if CYRILLIC.search(key):
                continue
            printed.add(unit['id'])
            pending.append((unit['id'], kind, key, ctx))
        if not pending:
            continue
        done_total += len(pending)
        print(f'## {rel}  ({len(pending)})')
        for uid, kind, key, ctx in pending:
            print(f'{uid}\t{kind}\t{json.dumps(key, ensure_ascii=False)}\t{ctx}')
            printed_ids.append(uid)
    if auto_skip:
        merged = skip | auto_skip
        if merged != skip:
            save_json(SKIP_FILE, sorted(merged))
    print(f'# pending units printed: {done_total}; developer-only units skipped: {len(auto_skip)}')
    return printed_ids


def expressions_of(value):
    """${...} expressions of a text with nested string literals removed."""
    result = []
    for a, b in template_expressions(value):
        expression, pieces, last = value[a:b], [], 0
        for _kind, s, e, _raw, _quote in js_occurrences(expression):
            pieces.append(expression[last:s])
            last = e
        pieces.append(expression[last:])
        result.append(''.join(pieces))
    return result


def validate(kind, raw, new, extra):
    if not isinstance(new, str) or not new.strip():
        return 'translation must be a non-empty string'
    if '${' in raw and sorted(expressions_of(raw)) != sorted(expressions_of(new)):
        return 'template expressions ${...} were changed'
    if kind == 'js':
        quote = extra
        probe = quote + new + quote
        if scan_js_string(probe, 0) != 1 + len(new):
            return f'not a valid {quote}-quoted literal'
    elif kind == 'attr':
        if extra[0] in new:
            return f'translation contains the delimiter {extra[0]}'
    elif '<' in new and '<' not in raw:
        return "translation contains '<'"
    return None


def load_overrides():
    """Context-specific translations: {"id@part/of/path": "текст"} beats the shared catalog.

    The value "=" keeps the Chinese source text in that file (for strings that are
    interface text elsewhere but data or a model-facing prompt in this file).
    """
    result = []
    for key, value in load_json(OVERRIDE_FILE, {}).items():
        uid, _, path = str(key).partition('@')
        result.append((int(uid) if uid.isdigit() else uid, path, value))
    return result


def override_for(overrides, uid, rel):
    for uid_o, path_part, value in overrides:
        if uid_o == uid and path_part in rel:
            return value
    return None


def skeleton(rel, text):
    """The file with the content of every outermost text unit removed; only literal contents
    may differ between the original and a translated file, so these must be equal."""
    pieces, last = [], 0
    for kind, start, end, _raw, _extra in sorted(occurrences_for(rel, text), key=lambda o: (o[1], -(o[2] - o[1]))):
        if start < last:
            continue
        pieces.append(text[last:start])
        pieces.append('\x01')
        last = end
    pieces.append(text[last:])
    return ''.join(pieces)


def verify(base_ref):
    """Every translated file must keep the surrounding code of the original exactly."""
    global EMIT_ALL
    EMIT_ALL = True
    problems = 0
    for rel, path in source_files():
        current = read_text(path)
        original = subprocess.run(['git', 'show', f'{base_ref}:{rel}'], cwd=ROOT, capture_output=True).stdout.decode('utf-8')
        before = skeleton(rel, original)
        after = skeleton(rel, current)
        if before != after:
            index = next((i for i, (a, b) in enumerate(zip(before, after)) if a != b), min(len(before), len(after)))
            line = before.count('\n', 0, index) + 1
            print(f'{rel}: code outside text units changed near original line {line}')
            problems += 1
    print(f'files with changed code structure: {problems}')
    if problems:
        sys.exit(1)


def apply(filters, node_check):
    ids = {unit['key']: unit['id'] for unit in load_json(UNITS_FILE, [])}
    catalog = load_catalog()
    overrides = load_overrides()
    if not catalog:
        sys.exit('Catalog is empty')
    errors, changed = [], []
    replaced_total = 0
    for rel, path in source_files():
        if filters and not any(f in rel for f in filters):
            continue
        text = read_text(path)
        if not CJK.search(text):
            continue
        occ = sorted(occurrences_for(rel, text), key=lambda o: (o[1], -(o[2] - o[1])))
        edits, taken = [], []
        for kind, start, end, raw, extra in occ:
            if any(start < b and end > a for a, b in taken):
                continue
            key = key_of(kind, raw)
            uid = ids.get(key)
            new = catalog.get(uid)
            override = override_for(overrides, uid, rel)
            if override == '=':
                continue
            if override is not None:
                new = override
            if new is None or new == key:
                continue
            problem = validate(kind, raw, new, extra)
            if problem:
                errors.append(f'{rel}:{start}: {problem}: {json.dumps(new, ensure_ascii=False)}')
                continue
            if kind == 'js':
                edits.append((start, end, new))
            else:
                pad = PAD.match(raw).group(0)
                tail = PAD.search(raw[::-1]).group(0)[::-1]
                edits.append((start, end, pad + new + tail))
            taken.append((start, end))
        if not edits:
            continue
        for start, end, new in sorted(edits, key=lambda e: e[0], reverse=True):
            text = text[:start] + new + text[end:]
        write_text(path, text)
        changed.append(rel)
        replaced_total += len(edits)
    if node_check:
        for rel in changed:
            if rel.endswith(('.js', '.mjs', '.cjs')):
                result = subprocess.run(['node', '--check', os.path.join(ROOT, rel)], capture_output=True, text=True)
                if result.returncode:
                    errors.append(f'{rel}: node --check failed: {result.stderr.strip().splitlines()[-1] if result.stderr else ""}')
    print(f'files changed: {len(changed)}; units replaced: {replaced_total}; errors: {len(errors)}')
    for error in errors[:40]:
        print('ERROR', error)
    if errors:
        sys.exit(1)


def check():
    units = {unit['id']: unit for unit in load_json(UNITS_FILE, [])}
    problems = 0
    catalog = load_catalog()
    inbox = os.path.join(HERE, 'inbox')
    if os.path.isdir(inbox):
        for name in sorted(os.listdir(inbox)):
            if name.endswith('.json'):
                for uid, value in load_json(os.path.join(inbox, name), {}).items():
                    if value:
                        catalog[int(uid) if str(uid).isdigit() else uid] = value
    for uid, value in catalog.items():
        if uid not in units:
            print(f'unknown id {uid}')
            problems += 1
        elif value == units[uid]['key']:
            print(f'id {uid}: translation equals source')
            problems += 1
    for uid in sorted(load_skip() - set(units)):
        print(f'skip lists unknown id {uid}')
        problems += 1
    print(f'catalog problems: {problems}')
    if problems:
        sys.exit(1)


def merge(filters=()):
    """Move filled inbox skeletons into ru/: only new, non-empty translations are kept.

    Optional filters (name substrings) merge only the matching skeletons, so batches that
    are still being filled by another agent are left alone.
    """
    existing, skip = load_catalog(), load_skip()
    inbox = os.path.join(HERE, 'inbox')
    if not os.path.isdir(inbox):
        print('inbox is empty')
        return
    os.makedirs(CATALOG_DIR, exist_ok=True)
    for name in sorted(os.listdir(inbox)):
        if not name.endswith('.json'):
            continue
        if filters and not any(f in name for f in filters):
            continue
        keep = {}
        for uid, value in load_json(os.path.join(inbox, name), {}).items():
            uid = int(uid) if str(uid).isdigit() else uid
            if not value or uid in skip:
                continue
            if uid in existing:
                if existing[uid] != value:
                    print(f'{name}: id {uid} already translated differently, keeping the catalog value')
                continue
            keep[uid] = value
            existing[uid] = value
        if not keep:
            print(f'{name}: nothing new yet, skeleton kept')
            continue
        target = os.path.join(CATALOG_DIR, name)
        merged = load_json(target, {})
        merged.update({str(uid): value for uid, value in keep.items()})
        save_json(target, merged)
        os.remove(os.path.join(inbox, name))
        print(f'{name}: {len(keep)} new translations (catalog file now has {len(merged)})')


DIST_DIR = os.path.join(ROOT, 'dist')
JS_SIMPLE_ESCAPES = {'n': '\n', 'r': '\r', 't': '\t', 'b': '\b', 'f': '\f', 'v': '\v', '0': '\0'}
PAD_ESCAPED = re.compile(r'(?:\\[nrt]|\s)*')


def js_unescape(text):
    """Decode the escape sequences of a JS string literal body."""
    out, i, n = [], 0, len(text)
    while i < n:
        c = text[i]
        if c != '\\' or i + 1 >= n:
            out.append(c)
            i += 1
            continue
        d = text[i + 1]
        try:
            if d == 'x' and i + 3 < n:
                out.append(chr(int(text[i + 2:i + 4], 16)))
                i += 4
                continue
            if d == 'u' and i + 5 < n:
                if text[i + 2:i + 3] == '{':
                    end = text.find('}', i)
                    out.append(chr(int(text[i + 3:end], 16)))
                    i = end + 1
                else:
                    out.append(chr(int(text[i + 2:i + 6], 16)))
                    i += 6
                continue
        except ValueError:
            pass
        if d in JS_SIMPLE_ESCAPES:
            out.append(JS_SIMPLE_ESCAPES[d])
            i += 2
            continue
        if d == '\n':
            i += 2
            continue
        out.append(d)
        i += 2
    return ''.join(out)


def js_escape(value, quote):
    out = []
    for ch in value:
        if ch == '\\':
            out.append('\\\\')
        elif ch == quote:
            out.append('\\' + ch)
        elif ch == '\n':
            out.append('\\n')
        elif ch == '\r':
            out.append('\\r')
        elif ch == '\t':
            out.append('\\t')
        elif ch in '\u2028\u2029':
            out.append('\\u%04x' % ord(ch))
        else:
            out.append(ch)
    return ''.join(out)


def reencode(raw, quote):
    """Decode a literal body written in the source convention and encode it for another quote."""
    spans = template_expressions(raw) if '${' in raw else []
    out, last = [], 0
    for a, b in spans:
        out.append(js_escape(js_unescape(raw[last:a]), quote))
        out.append(raw[a:b])
        last = b
    out.append(js_escape(js_unescape(raw[last:]), quote))
    return ''.join(out)


def norm_js(raw):
    """Literal body with escapes decoded and expressions replaced by a placeholder."""
    spans = template_expressions(raw) if '${' in raw else []
    out, last = [], 0
    for a, b in spans:
        out.append(js_unescape(raw[last:a]))
        out.append('\x01')
        last = b
    out.append(js_unescape(raw[last:]))
    return ''.join(out)


def norm_markup(raw):
    plain = raw.replace('\\n', ' ').replace('\\r', ' ').replace('\\t', ' ')
    return WS.sub(' ', plain.strip())


def expr_skeleton(expression):
    """Expression text with nested string literals removed."""
    pieces, last = [], 0
    for _kind, s, e, _raw, _quote in js_occurrences(expression):
        pieces.append(expression[last:s])
        last = e
    pieces.append(expression[last:])
    return ''.join(pieces)


def compose_dist(unit_key, new, raw):
    """Translation for a dist literal whose ${...} expressions were renamed by the minifier."""
    source = [unit_key[a:b] for a, b in template_expressions(unit_key)] if '${' in unit_key else []
    if not source:
        return new
    target = [raw[a:b] for a, b in template_expressions(raw)]
    spans = template_expressions(new)
    if len(target) != len(source) or len(spans) != len(source):
        return None
    if target == source:
        return new
    out, last, used = [], 0, set()
    for a, b in spans:
        out.append(new[last:a])
        skeleton = expr_skeleton(new[a:b])
        found = None
        for index, expression in enumerate(source):
            if index not in used and expr_skeleton(expression) == skeleton:
                found = index
                break
        if found is None:
            return None
        used.add(found)
        out.append(target[found])
        last = b
    out.append(new[last:])
    return ''.join(out)


def dist_apply():
    """Write the translations into the prebuilt dist/ bundles (the build itself cannot run here)."""
    units = load_json(UNITS_FILE, [])
    by_id = {unit['id']: unit for unit in units}
    ids = {unit['key']: unit['id'] for unit in units}
    norm_ids = {}
    for unit in units:
        if 'js' in unit['kinds']:
            norm_ids.setdefault(norm_js(unit['key']), set()).add(unit['id'])
        if 'text' in unit['kinds'] or 'attr' in unit['kinds']:
            norm_ids.setdefault(norm_markup(unit['key']), set()).add(unit['id'])

    def resolve(kind, raw):
        uid = ids.get(key_of(kind, raw))
        if uid is not None:
            return [uid]
        # The minifier renames variables inside ${...}: match on the static text around them.
        return sorted(norm_ids.get(norm_js(raw) if kind == 'js' else norm_markup(raw), set()))

    catalog, skip = load_catalog(), load_skip()
    overrides = load_overrides()
    stats, unknown, errors, changed = collections.Counter(), collections.Counter(), [], []
    for dirpath, _dirs, filenames in os.walk(DIST_DIR):
        for name in sorted(filenames):
            if not name.endswith('.js'):
                continue
            path = os.path.join(dirpath, name)
            text = read_text(path)
            if not CJK.search(text):
                continue
            rel = os.path.relpath(path, ROOT).replace('\\', '/')
            occ = sorted(js_occurrences(text), key=lambda o: (o[1], -(o[2] - o[1])))
            edits, taken = [], []
            for kind, start, end, raw, extra in occ:
                if any(start < b and end > a for a, b in taken):
                    continue
                if not CJK.search(raw):
                    continue
                candidates = resolve(kind, raw)
                if not candidates:
                    stats['unknown'] += 1
                    unknown[raw] += 1
                    continue
                finals = []
                for uid in candidates:
                    override = override_for(overrides, uid, rel)
                    if override == '=':
                        continue
                    new = override if override is not None else catalog.get(uid)
                    if not new:
                        continue
                    if kind == 'js':
                        final = compose_dist(by_id[uid]['key'], new, raw)
                        if final is not None:
                            final = reencode(final, extra)
                        if final is None or scan_js_string(extra + final + extra, 0) != 1 + len(final):
                            errors.append(f'{rel}:{start}: cannot compose {json.dumps(new, ensure_ascii=False)}')
                            continue
                    else:
                        pad = PAD_ESCAPED.match(raw).group(0)
                        tail = PAD_ESCAPED.search(raw[::-1]).group(0)[::-1]
                        final = pad + new + tail
                    finals.append(final)
                if not finals:
                    stats['pending' if all(uid in skip for uid in candidates) else 'pending'] += 1
                    continue
                if len(set(finals)) > 1:
                    stats['ambiguous'] += 1
                edits.append((start, end, finals[0]))
                taken.append((start, end))
                stats['replaced'] += 1
            if not edits:
                continue
            for start, end, new in sorted(edits, key=lambda e: e[0], reverse=True):
                text = text[:start] + new + text[end:]
            write_text(path, text)
            changed.append(rel)
    for rel in changed:
        result = subprocess.run(['node', '--check', os.path.join(ROOT, rel)], capture_output=True, text=True)
        if result.returncode:
            errors.append(f'{rel}: node --check failed: {result.stderr.strip().splitlines()[-1] if result.stderr else ""}')
    print(f'dist files changed: {len(changed)}; {dict(stats)}; errors: {len(errors)}')
    for error in errors[:30]:
        print('ERROR', error)
    if unknown:
        with open(os.path.join(ROOT, 'output', 'dist-unknown.txt'), 'w', encoding='utf-8', newline='\n') as handle:
            for key, count in unknown.most_common():
                handle.write(f'{count}\t{json.dumps(key, ensure_ascii=False)[:300]}\n')
    if errors:
        sys.exit(1)


def verify_dist(base_ref):
    """Patched bundles must keep the code around every string literal of the original."""
    global EMIT_ALL
    EMIT_ALL = True
    problems = checked = 0
    for dirpath, _dirs, filenames in os.walk(DIST_DIR):
        for name in sorted(filenames):
            if not name.endswith('.js'):
                continue
            rel = os.path.relpath(os.path.join(dirpath, name), ROOT).replace('\\', '/')
            original = subprocess.run(['git', 'show', f'{base_ref}:{rel}'], cwd=ROOT, capture_output=True).stdout.decode('utf-8')
            if not original:
                continue
            checked += 1
            if skeleton(rel, original) != skeleton(rel, read_text(os.path.join(ROOT, rel))):
                print(f'{rel}: code outside text units changed')
                problems += 1
    print(f'dist files checked: {checked}; with changed code structure: {problems}')
    if problems:
        sys.exit(1)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('command', choices=['extract', 'status', 'report', 'apply', 'check', 'merge', 'dist', 'verify', 'verify-dist'])
    parser.add_argument('filters', nargs='*')
    parser.add_argument('--all', action='store_true', help='report: do not hide developer-only units')
    parser.add_argument('--node-check', action='store_true')
    parser.add_argument('--out', help='report: write the listing to this UTF-8 file instead of the console')
    parser.add_argument('--skeleton', help='report: also write ru-tools/inbox/NAME.json with every printed id set to ""')
    args = parser.parse_args()
    if getattr(sys.stdout, 'reconfigure', None):
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    if args.out:
        os.makedirs(os.path.dirname(os.path.join(ROOT, args.out)), exist_ok=True)
        stdout = sys.stdout
        with open(os.path.join(ROOT, args.out), 'w', encoding='utf-8', newline='\n') as handle:
            sys.stdout = handle
            try:
                ids = report(args.filters, args.all)
            finally:
                sys.stdout = stdout
        if args.skeleton:
            os.makedirs(os.path.join(HERE, 'inbox'), exist_ok=True)
            save_json(os.path.join(HERE, 'inbox', args.skeleton + '.json'), {uid: '' for uid in ids})
        print('report written to', args.out, f'({len(ids)} units)')
        return
    if args.command == 'extract':
        extract()
    elif args.command == 'status':
        status()
    elif args.command == 'report':
        report(args.filters, args.all)
    elif args.command == 'apply':
        apply(args.filters, args.node_check)
    elif args.command == 'merge':
        merge(args.filters)
    elif args.command == 'dist':
        dist_apply()
    elif args.command == 'verify':
        verify(args.filters[0] if args.filters else '80f483e2')
    elif args.command == 'verify-dist':
        verify_dist(args.filters[0] if args.filters else '80f483e2')
    else:
        check()


if __name__ == '__main__':
    main()
