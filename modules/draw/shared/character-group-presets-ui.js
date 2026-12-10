// 分组预设面板（共享 UI 组件，NovelAI / SD WebUI / ComfyUI 设置页共用）。
// 受控组件：数据全部来自宿主提供的 getter，用户操作时用 character-group-presets.js 的纯函数算出新预设数组，
// 交给 onPresetsChange(newPresets, { reason, presetId })，由宿主持久化后重新调用 render()。组件自己不碰存储和宿主全局。
// 只用 DOM API + textContent / 属性赋值，不拼 HTML 字符串；ID 一律放 data- 属性并用遍历比较，不拼选择器。
// 样式见 ./character-group-presets-ui.css（class 前缀 lwb-gp-，按钮 / 输入框沿用页面的 .btn .btn-sm .input）。

import {
    BINDING_TYPE_CHARACTER,
    MAX_PRESET_BINDINGS,
    MAX_PRESET_NAME_LENGTH,
    addBinding,
    captureGroupStatesFromLibrary,
    createPreset,
    deletePreset,
    duplicatePreset,
    findMatchingPreset,
    findPresetsBoundToAvatar,
    getPresetGroupRows,
    movePreset,
    removeBinding,
    renamePreset,
    setGroupState,
    setGroupStates,
} from './character-group-presets.js';
import { observeBackgroundTask } from '../../../shared/common/async-errors.js';


export const BADGE_MATCHED = 'Совпадает';
export const BADGE_APPLIED = 'Применён';

let instanceCounter = 0;

/**
 * 预设行上的徽标：matched=当前聊天命中该预设（多个预设命中时只有靠前的那个）；
 * applied=最近一次应用记录指向它；appliedStale=应用之后预设又被编辑过（revision 不一致）。
 */
export function describePresetBadges(preset, { activeAvatars = [], applied = null, presets = [] } = {}) {
    const id = preset?.id;
    const matched = Boolean(id) && findMatchingPreset(presets, activeAvatars)?.id === id;
    const isApplied = Boolean(id) && typeof applied?.presetId === 'string' && applied.presetId === id;
    const appliedStale = isApplied && applied.revision !== preset.revision;
    const labels = [];
    if (matched) labels.push(BADGE_MATCHED);
    if (isApplied) labels.push(BADGE_APPLIED);
    return { matched, applied: isApplied, appliedStale, labels };
}

function create(document, tag, { className, text, attrs } = {}, children = []) {
    const node = document.createElement(tag);
    if (className) node.setAttribute('class', className);
    if (text !== undefined) node.textContent = String(text);
    for (const [key, value] of Object.entries(attrs || {})) {
        if (value === undefined || value === null || value === false) continue;
        node.setAttribute(key, value === true ? '' : String(value));
    }
    for (const child of children) if (child) node.appendChild(child);
    return node;
}

function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
}

function lowerKey(value) {
    return String(value ?? '').trim().toLocaleLowerCase();
}

function errorMessage(error) {
    return error instanceof Error && error.message ? error.message : String(error || 'Действие не выполнено');
}

export function createGroupPresetPanel(options = {}) {
    const {
        document,
        container,
        getLibrary,
        getPresets,
        getApplied,
        getActiveAvatars,
        listHostCharacters,
        onPresetsChange,
        onApply,
        onCapture,
        toast,
    } = options;
    if (!document || !container) throw new TypeError('createGroupPresetPanel 需要 document 和 container');

    const uid = ++instanceCounter;
    const root = create(document, 'div', { className: 'lwb-gp', attrs: { role: 'region', 'aria-label': 'Пресеты групп' } });
    clearNode(container);
    container.appendChild(root);

    // ── 界面状态（不含业务数据；业务数据每次渲染都从 getter 取）──
    const expanded = new Set();
    const drafts = new Map(); // data-draft-key -> 用户输入（与 data-baseline 不同才保留）
    const errors = new Map(); // 'save' | 'p:<id>' -> message
    let saveFormOpen = false;
    let pending = null; // { kind: 'delete' | 'overwrite' | 'bind-active', presetId, avatars? }
    let focusKey = '';
    let destroyed = false;

    // ── 数据读取（getter 抛错或返回异常值时降级为空，不崩）──
    function readPresets() {
        try {
            const list = getPresets?.();
            return Array.isArray(list) ? list : [];
        } catch {
            return [];
        }
    }
    function readLibrary() {
        try {
            const library = getLibrary?.();
            return {
                characters: Array.isArray(library?.characters) ? library.characters : [],
                groups: Array.isArray(library?.groups) ? library.groups : [],
            };
        } catch {
            return { characters: [], groups: [] };
        }
    }
    function readApplied() {
        try {
            return getApplied?.() ?? null;
        } catch {
            return null;
        }
    }
    function readActiveAvatars() {
        try {
            const list = getActiveAvatars?.();
            return Array.isArray(list) ? list.filter(item => typeof item === 'string' && item) : [];
        } catch {
            return [];
        }
    }
    /** 宿主角色列表；读取失败返回 null（此时不把已绑定的 avatar 标成“角色卡不存在”）。 */
    function readHostCharacters() {
        try {
            const list = listHostCharacters?.();
            if (!Array.isArray(list)) return [];
            const seen = new Set();
            const result = [];
            for (const item of list) {
                if (typeof item?.avatar !== 'string' || !item.avatar || seen.has(item.avatar)) continue;
                seen.add(item.avatar);
                result.push({ avatar: item.avatar, name: typeof item.name === 'string' ? item.name : '' });
            }
            return result;
        } catch {
            return null;
        }
    }

    function notify(message, level = 'info') {
        try {
            toast?.(message, level);
        } catch (caughtError) { console.warn({ source: import.meta.url, operation: "notify" }, caughtError); }
    }

    // ── 重渲染时保留输入与焦点 ──
    function captureView() {
        for (const node of root.querySelectorAll('[data-draft-key]')) {
            const key = node.getAttribute('data-draft-key');
            const baseline = node.getAttribute('data-baseline') ?? '';
            const value = String(node.value ?? '');
            if (value !== baseline) drafts.set(key, value);
            else drafts.delete(key);
        }
        if (!focusKey) {
            const active = document.activeElement;
            if (active && root.contains(active)) focusKey = active.getAttribute?.('data-focus-key') || '';
        }
    }

    function restoreFocus() {
        if (!focusKey) return;
        const key = focusKey;
        focusKey = '';
        for (const node of root.querySelectorAll('[data-focus-key]')) {
            if (node.getAttribute('data-focus-key') !== key) continue;
            if (node.hasAttribute('disabled')) return;
            try {
                node.focus();
                if (node.getAttribute('type') === 'text' && typeof node.setSelectionRange === 'function') {
                    const end = String(node.value ?? '').length;
                    node.setSelectionRange(end, end);
                }
            } catch (caughtError) { console.warn({ source: import.meta.url, operation: "restoreFocus" }, caughtError); }
            return;
        }
    }

    function draftValue(key, fallback) {
        return drafts.has(key) ? drafts.get(key) : fallback;
    }

    // ── 通用控件 ──
    function button(text, action, { focus, className = '', title, label, disabled = false, expandedState, attrs: extra } = {}) {
        return create(document, 'button', {
            className: `btn btn-sm lwb-gp-btn ${className}`.trim(),
            text,
            attrs: {
                type: 'button',
                'data-action': action,
                'data-focus-key': focus,
                title,
                'aria-label': label,
                'aria-expanded': expandedState === undefined ? undefined : String(expandedState),
                disabled,
                ...extra,
            },
        });
    }

    function textInput(role, draftKey, baseline, { placeholder, label, type = 'text', maxLength } = {}) {
        const input = create(document, 'input', {
            className: 'input lwb-gp-input',
            attrs: {
                type,
                'data-role': role,
                'data-draft-key': draftKey,
                'data-focus-key': draftKey,
                'data-baseline': baseline,
                placeholder,
                'aria-label': label,
                maxlength: maxLength,
                autocomplete: 'off',
            },
        });
        input.value = draftValue(draftKey, baseline);
        return input;
    }

    function errorNode(scope) {
        const message = errors.get(scope);
        return message ? create(document, 'div', { className: 'lwb-gp-error', text: message, attrs: { role: 'alert' } }) : null;
    }

    function confirmBar(text, confirmAction, confirmLabel, { danger = false } = {}) {
        const cancel = button('Отмена', 'pending-cancel', { focus: 'pending-cancel' });
        return create(document, 'div', { className: 'lwb-gp-confirm', attrs: { role: 'alert' } }, [
            create(document, 'span', { className: 'lwb-gp-confirm-text', text }),
            create(document, 'span', { className: 'lwb-gp-confirm-actions' }, [
                button(confirmLabel, confirmAction, { focus: 'pending-confirm', className: danger ? 'btn-danger' : 'btn-primary' }),
                cancel,
            ]),
        ]);
    }

    // ── 变更：纯函数算新数组 → onPresetsChange ──
    /**
     * compute(presets) 返回新数组或 { presets, presetId }；抛错时在 scope 下显示 message。
     * 返回 true=已回调宿主；false=失败或没有变化。
     */
    function commit(compute, reason, presetId, scope) {
        const current = readPresets();
        let result;
        try {
            result = compute(current);
        } catch (error) {
            errors.set(scope, errorMessage(error));
            render();
            return false;
        }
        const next = Array.isArray(result) ? result : result?.presets;
        if (!Array.isArray(next) || next === current) {
            render();
            return false;
        }
        const targetId = (Array.isArray(result) ? undefined : result?.presetId) ?? presetId;
        if (reason === 'create' && targetId) expanded.add(targetId);
        onPresetsChange?.(next, { reason, presetId: targetId });
        render();
        return true;
    }

    function groupIdsOf(library) {
        return library.groups.map(group => group.id);
    }

    // ── 各个操作 ──
    function defaultPresetName(presets) {
        const used = new Set(presets.map(preset => lowerKey(preset.name)));
        for (let n = presets.length + 1; n < presets.length + 200; n += 1) {
            if (!used.has(lowerKey(`Пресет ${n}`))) return `Пресет ${n}`;
        }
        return `Пресет ${presets.length + 1}`;
    }

    function openSaveForm() {
        if (saveFormOpen) {
            focusKey = 'save-name';
            render();
            return;
        }
        errors.clear();
        pending = null;
        saveFormOpen = true;
        drafts.set('save-name', defaultPresetName(readPresets()));
        focusKey = 'save-name';
        render();
    }

    function closeSaveForm() {
        saveFormOpen = false;
        drafts.delete('save-name');
        errors.delete('save');
        focusKey = 'save-open';
        render();
    }

    function captureStates(library) {
        if (typeof onCapture === 'function') {
            try {
                const custom = onCapture();
                const states = custom?.groupStates ?? custom;
                if (states && typeof states === 'object') return states;
            } catch (caughtError) { console.warn({ source: import.meta.url, operation: "captureStates" }, caughtError); }
        }
        return captureGroupStatesFromLibrary(library).groupStates;
    }

    function confirmSave() {
        const input = root.querySelector('[data-role="save-name"]');
        const name = input ? String(input.value) : draftValue('save-name', '');
        errors.clear();
        const library = readLibrary();
        const groupStates = captureStates(library);
        const created = commit(
            presets => createPreset(presets, name, { groupStates, groupIds: groupIdsOf(library) }),
            'create',
            '',
            'save',
        );
        if (created) {
            saveFormOpen = false;
            drafts.delete('save-name');
            errors.delete('save');
            focusKey = 'save-open';
            render();
        } else {
            focusKey = 'save-name';
            render();
        }
    }

    async function applyPreset(presetId) {
        const preset = readPresets().find(item => item.id === presetId);
        if (!preset || typeof onApply !== 'function') return;
        let result;
        try {
            result = await onApply(presetId);
        } catch (error) {
            notify(`Не удалось применить: ${errorMessage(error)}`, 'error');
            return;
        }
        const status = result?.status;
        if (status === 'applied') {
            notify(result.changed
                ? `Пресет «${preset.name}» применён: переключателей групп изменено — ${result.changedCount}`
                : `Переключатели групп уже соответствуют пресету «${preset.name}»`, 'success');
        } else if (status === 'save-failed' || status === 'error') {
            notify(`Не удалось применить пресет «${preset.name}»${result.message ? `: ${result.message}` : ''}`, 'error');
        }
    }

    function commitRename(input) {
        const presetId = presetIdOf(input);
        if (!presetId) return;
        const scope = `r:${presetId}`;
        errors.delete(scope);
        commit(presets => renamePreset(presets, presetId, input.value), 'rename', presetId, scope);
    }

    function setState(presetId, groupId, value) {
        const library = readLibrary();
        const scope = `p:${presetId}`;
        errors.delete(scope);
        commit(
            presets => setGroupState(presets, presetId, groupId, value, { groupIds: groupIdsOf(library) }),
            'group-state',
            presetId,
            scope,
        );
    }

    function addBindingFor(presetId, avatars) {
        const hostList = readHostCharacters() || [];
        const names = new Map(hostList.map(item => [item.avatar, item.name]));
        const scope = `b:${presetId}`;
        errors.delete(scope);
        const ok = commit(presets => avatars.reduce(
            (list, avatar) => addBinding(list, presetId, { type: BINDING_TYPE_CHARACTER, avatar, name: names.get(avatar) || '' }),
            presets,
        ), 'binding-add', presetId, scope);
        if (ok) {
            drafts.delete(`select:${presetId}`);
            drafts.delete(`filter:${presetId}`);
        }
    }

    function handleBindActive(presetId) {
        const preset = readPresets().find(item => item.id === presetId);
        if (!preset) return;
        const bound = new Set(preset.bindings.map(binding => binding.avatar));
        const candidates = readActiveAvatars().filter(avatar => !bound.has(avatar));
        errors.delete(`b:${presetId}`);
        if (!candidates.length) {
            render();
        } else if (candidates.length === 1) {
            pending = null;
            addBindingFor(presetId, candidates);
        } else {
            // 群聊里有多个未绑定的成员：先内联确认，避免一次点击悄悄绑上一批。
            pending = { kind: 'bind-active', presetId, avatars: candidates };
            focusKey = 'pending-cancel';
            render();
        }
    }

    // ── 事件委托 ──
    function presetIdOf(node) {
        return node?.closest?.('[data-preset-id]')?.getAttribute('data-preset-id') || '';
    }

    function setPending(kind, presetId, extra = {}) {
        errors.clear();
        pending = { kind, presetId, ...extra };
        focusKey = 'pending-cancel';
        render();
    }

    function onClick(event) {
        const target = event.target?.closest?.('[data-action]');
        if (!target || !root.contains(target) || target.hasAttribute('disabled')) return;
        const action = target.getAttribute('data-action');
        const presetId = presetIdOf(target);
        switch (action) {
            case 'save-open': openSaveForm(); break;
            case 'save-cancel': closeSaveForm(); break;
            case 'save-confirm': confirmSave(); break;
            case 'apply': observeBackgroundTask(applyPreset(presetId), { source: "modules/draw/shared/character-group-presets-ui.js", operation: "onClick" }); break;
            case 'toggle':
                errors.clear();
                if (expanded.has(presetId)) expanded.delete(presetId);
                else expanded.add(presetId);
                focusKey = `toggle:${presetId}`;
                render();
                break;
            case 'delete': setPending('delete', presetId); break;
            case 'overwrite': setPending('overwrite', presetId); break;
            case 'pending-cancel': {
                const back = { delete: 'delete', overwrite: 'overwrite', 'bind-active': 'bindactive' }[pending?.kind];
                focusKey = back ? `${back}:${pending.presetId}` : '';
                pending = null;
                errors.clear();
                render();
                break;
            }
            case 'delete-confirm': {
                pending = null;
                errors.clear();
                if (commit(presets => deletePreset(presets, presetId), 'delete', presetId, `p:${presetId}`)) {
                    expanded.delete(presetId);
                    for (const key of [...drafts.keys()]) if (key.endsWith(`:${presetId}`)) drafts.delete(key);
                }
                break;
            }
            case 'overwrite-confirm': {
                pending = null;
                errors.clear();
                const library = readLibrary();
                const groupStates = captureStates(library);
                commit(
                    presets => setGroupStates(presets, presetId, groupStates, { groupIds: groupIdsOf(library), replace: true }),
                    'overwrite-states',
                    presetId,
                    `p:${presetId}`,
                );
                break;
            }
            case 'move-up':
            case 'move-down':
                errors.clear();
                focusKey = `${action}:${presetId}`;
                commit(presets => movePreset(presets, presetId, action === 'move-up' ? -1 : 1), action, presetId, `p:${presetId}`);
                break;
            case 'duplicate':
                errors.clear();
                commit(presets => duplicatePreset(presets, presetId), 'duplicate', presetId, `p:${presetId}`);
                break;
            case 'binding-add': {
                const select = target.closest('[data-preset-id]')?.querySelector('[data-role="add-select"]');
                const avatar = select ? String(select.value || '') : '';
                if (avatar) addBindingFor(presetId, [avatar]);
                break;
            }
            case 'bind-active': handleBindActive(presetId); break;
            case 'bind-active-confirm': {
                const avatars = pending?.kind === 'bind-active' && pending.presetId === presetId ? pending.avatars : [];
                pending = null;
                if (avatars.length) addBindingFor(presetId, avatars);
                else render();
                break;
            }
            case 'binding-remove': {
                const avatar = target.getAttribute('data-avatar') || '';
                errors.delete(`b:${presetId}`);
                commit(presets => removeBinding(presets, presetId, { avatar }), 'binding-remove', presetId, `b:${presetId}`);
                break;
            }
            default: break;
        }
    }

    function onChange(event) {
        const target = event.target;
        const role = target?.getAttribute?.('data-role');
        if (role === 'group-state') {
            const raw = target.getAttribute('data-state');
            const value = raw === 'true' ? true : raw === 'false' ? false : null;
            setState(presetIdOf(target), target.getAttribute('data-group-id') || '', value);
        } else if (role === 'rename') {
            commitRename(target);
        }
    }

    function onInput(event) {
        const target = event.target;
        if (target?.getAttribute?.('data-role') !== 'filter') return;
        const detail = target.closest?.('[data-preset-id]');
        const select = detail?.querySelector('[data-role="add-select"]');
        const presetId = presetIdOf(target);
        const preset = readPresets().find(item => item.id === presetId);
        if (!select || !preset) return;
        const count = fillAddOptions(select, preset, String(target.value || ''), readHostCharacters() || []);
        const addButton = detail.querySelector('[data-action="binding-add"]');
        if (addButton) {
            if (count) addButton.removeAttribute('disabled');
            else addButton.setAttribute('disabled', '');
        }
    }

    function onKeydown(event) {
        const target = event.target;
        const role = target?.getAttribute?.('data-role');
        if (event.key === 'Enter' && !event.isComposing) {
            if (role === 'save-name') {
                event.preventDefault();
                confirmSave();
            } else if (role === 'rename') {
                event.preventDefault();
                commitRename(target);
            } else if (role === 'filter') {
                event.preventDefault();
            }
            return;
        }
        if (event.key !== 'Escape') return;
        if (role === 'rename') {
            target.value = target.getAttribute('data-baseline') ?? '';
            errors.delete(`r:${presetIdOf(target)}`);
            drafts.delete(target.getAttribute('data-draft-key'));
            event.preventDefault();
            event.stopPropagation();
            render();
        } else if (saveFormOpen && (role === 'save-name' || root.querySelector('.lwb-gp-saveform')?.contains(target))) {
            event.preventDefault();
            event.stopPropagation();
            closeSaveForm();
        } else if (pending) {
            event.preventDefault();
            event.stopPropagation();
            pending = null;
            render();
        }
    }

    // ── 构建界面 ──
    function fillAddOptions(select, preset, filterText, hostList) {
        const previous = String(select.value || '') || '';
        const wanted = previous || drafts.get(`select:${preset.id}`) || '';
        const bound = new Set(preset.bindings.map(binding => binding.avatar));
        const needle = lowerKey(filterText);
        const nameCount = new Map();
        for (const item of hostList) nameCount.set(item.name, (nameCount.get(item.name) || 0) + 1);
        clearNode(select);
        const optionNodes = new Map();
        let count = 0;
        for (const item of hostList) {
            if (bound.has(item.avatar)) continue;
            if (needle && !lowerKey(item.name).includes(needle) && !lowerKey(item.avatar).includes(needle)) continue;
            const duplicated = !item.name || nameCount.get(item.name) > 1;
            const label = item.name ? (duplicated ? `${item.name}（${item.avatar}）` : item.name) : item.avatar;
            const option = create(document, 'option', { text: label, attrs: { value: item.avatar, title: item.avatar } });
            select.appendChild(option);
            optionNodes.set(item.avatar, option);
            count += 1;
        }
        if (!count) {
            const empty = create(document, 'option', {
                text: hostList.length && !needle ? 'Все карточки персонажей уже привязаны' : (needle ? 'Нет подходящих карточек персонажей' : 'Нет карточек персонажей, которые можно добавить'),
                attrs: { value: '' },
            });
            select.appendChild(empty);
        }
        // 用 selected 属性而不是赋值 value：两者在浏览器里等价，属性写法在没有 value setter 的 DOM 实现里也能用。
        (optionNodes.get(wanted) || select.firstChild).setAttribute('selected', '');
        if (count) select.removeAttribute('disabled');
        else select.setAttribute('disabled', '');
        return count;
    }

    function buildGroupSection(preset, library, presetIndex) {
        const rows = getPresetGroupRows(library, preset);
        const section = create(document, 'div', { className: 'lwb-gp-section' }, [
            create(document, 'div', { className: 'lwb-gp-section-title', text: 'Переключатели групп' }),
            create(document, 'div', { className: 'form-hint lwb-gp-hint', text: 'При применении переключатели групп приводятся в выбранное состояние; группы с вариантом «Не менять» остаются как есть. Пресет не изменяет ни одну карточку персонажа.' }),
        ]);
        if (!rows.length) {
            section.appendChild(create(document, 'div', { className: 'lwb-gp-empty', text: 'В библиотеке персонажей пока нет групп. Сначала создайте группу в библиотеке персонажей, а затем вернитесь, чтобы настроить переключатели.' }));
            return section;
        }
        const list = create(document, 'div', { className: 'lwb-gp-grows' });
        rows.forEach((row, rowIndex) => {
            const group = create(document, 'div', {
                className: 'lwb-gp-seg-group',
                attrs: { role: 'radiogroup', 'aria-label': `Целевое состояние переключателя: ${row.name}` },
            });
            const options = [['true', 'Вкл.', 'lwb-gp-seg-on', true], ['false', 'Выкл.', 'lwb-gp-seg-off', false], ['null', 'Не менять', 'lwb-gp-seg-skip', null]];
            for (const [stateText, text, cls, value] of options) {
                const input = create(document, 'input', {
                    attrs: {
                        type: 'radio',
                        name: `lwb-gp-${uid}-${presetIndex}-${rowIndex}`,
                        value: stateText,
                        'data-role': 'group-state',
                        'data-state': stateText,
                        'data-group-id': row.key,
                        'data-focus-key': `gs:${preset.id}:${rowIndex}:${stateText}`,
                    },
                });
                if (row.state === value) {
                    input.setAttribute('checked', '');
                    try { input.checked = true; } catch (caughtError) { console.warn({ source: import.meta.url, operation: "buildGroupSection" }, caughtError); }
                }
                group.appendChild(create(document, 'label', {
                    className: 'lwb-gp-seg',
                    attrs: { title: value === null ? 'При применении эта группа остаётся как есть' : undefined },
                }, [input, create(document, 'span', { className: `lwb-gp-seg-text ${cls}`, text })]));
            }
            list.appendChild(create(document, 'div', { className: 'lwb-gp-grow' }, [
                create(document, 'span', { className: 'lwb-gp-gname', text: row.name, attrs: { title: row.name } }),
                create(document, 'span', {
                    className: 'lwb-gp-gcount',
                    text: `Включено персонажей: ${row.enabledCount}/${row.total}`,
                    attrs: { title: 'Сколько персонажей в этой группе сейчас включено по отдельности / всего (только для справки)' },
                }),
                group,
            ]));
        });
        section.appendChild(list);
        return section;
    }

    function buildBindingSection(preset, presets, hostList) {
        const hostByAvatar = new Map((hostList || []).map(item => [item.avatar, item]));
        const section = create(document, 'div', { className: 'lwb-gp-section' }, [
            create(document, 'div', { className: 'lwb-gp-section-title', text: 'Привязка карточек персонажей' }),
            create(document, 'div', {
                className: 'form-hint lwb-gp-hint',
                text: 'Пресет применяется, если в чате есть любая из привязанных карточек персонажей (в групповом чате — любой из участников).',
            }),
        ]);
        if (!preset.bindings.length) {
            section.appendChild(create(document, 'div', { className: 'lwb-gp-empty', text: 'Карточки персонажей ещё не привязаны: пресет не будет применяться автоматически, только вручную кнопкой «Применить».' }));
        } else {
            const list = create(document, 'ul', { className: 'lwb-gp-bindings' });
            for (const binding of preset.bindings) {
                const host = hostByAvatar.get(binding.avatar);
                const missing = hostList !== null && !host;
                const label = host?.name || binding.name || binding.avatar;
                const others = findPresetsBoundToAvatar(presets, binding.avatar).filter(item => item.id !== preset.id);
                const item = create(document, 'li', { className: 'lwb-gp-binding', attrs: { 'data-avatar': binding.avatar } }, [
                    create(document, 'span', { className: 'lwb-gp-bname', text: label, attrs: { title: binding.avatar } }),
                ]);
                if (missing) {
                    item.appendChild(create(document, 'span', { className: 'lwb-gp-missing', text: '(карточка персонажа не найдена)' }));
                    item.appendChild(create(document, 'span', { className: 'lwb-gp-bavatar', text: binding.avatar, attrs: { title: binding.avatar } }));
                }
                if (others.length) {
                    item.appendChild(create(document, 'span', {
                        className: 'lwb-gp-warn',
                        text: 'Эта карточка привязана и к другому пресету; приоритет у того, что стоит раньше',
                        attrs: { title: `Другие пресеты с этой привязкой: ${others.map(other => other.name).join(', ')}` },
                    }));
                }
                item.appendChild(button('Убрать', 'binding-remove', {
                    className: 'lwb-gp-remove',
                    label: `Убрать привязку: ${label}`,
                    focus: `rm:${preset.id}:${binding.avatar}`,
                    attrs: { 'data-avatar': binding.avatar },
                }));
                list.appendChild(item);
            }
            section.appendChild(list);
        }

        const select = create(document, 'select', {
            className: 'input lwb-gp-select',
            attrs: {
                'data-role': 'add-select',
                'data-draft-key': `select:${preset.id}`,
                'data-focus-key': `select:${preset.id}`,
                'data-baseline': '',
                'aria-label': 'Выберите карточку персонажа для привязки',
            },
        });
        const filter = textInput('filter', `filter:${preset.id}`, '', { placeholder: 'Фильтр карточек персонажей', label: 'Фильтровать карточки персонажей по имени или имени файла', type: 'search' });
        const optionCount = fillAddOptions(select, preset, filter.value, hostList || []);
        const addRow = create(document, 'div', { className: 'lwb-gp-add' }, [
            filter,
            select,
            button('Добавить', 'binding-add', { focus: `add:${preset.id}`, className: 'btn-primary', disabled: !optionCount }),
        ]);
        section.appendChild(addRow);
        const active = readActiveAvatars();
        const bound = new Set(preset.bindings.map(binding => binding.avatar));
        const unbound = active.filter(avatar => !bound.has(avatar));
        section.appendChild(create(document, 'div', { className: 'lwb-gp-add-active' }, [
            button('Привязать карточки персонажей текущего чата', 'bind-active', {
                focus: `bindactive:${preset.id}`,
                disabled: !unbound.length,
                title: unbound.length ? 'Привязать карточки персонажей текущего чата, которые ещё не привязаны' : (active.length ? 'Карточки персонажей текущего чата уже привязаны' : 'Сейчас не открыт чат с персонажем'),
            }),
        ]));
        if (pending?.kind === 'bind-active' && pending.presetId === preset.id) {
            const names = pending.avatars.map(avatar => hostByAvatar.get(avatar)?.name || avatar);
            section.appendChild(confirmBar(`В текущем чате есть непривязанные карточки персонажей (${names.length} шт.): ${names.join(', ')}. Привязать их все к этому пресету?`, 'bind-active-confirm', 'Привязать все', {}));
        }
        const bindingError = errorNode(`b:${preset.id}`);
        if (bindingError) section.appendChild(bindingError);
        if (preset.bindings.length >= MAX_PRESET_BINDINGS) {
            section.appendChild(create(document, 'div', { className: 'form-hint lwb-gp-hint', text: `К одному пресету можно привязать не более ${MAX_PRESET_BINDINGS} карточек персонажей.` }));
        }
        return section;
    }

    function buildDetail(preset, index, presets, library, hostList) {
        const detail = create(document, 'div', {
            className: 'lwb-gp-detail',
            attrs: { id: `lwb-gp-${uid}-detail-${index}` },
        });
        const rename = textInput('rename', `rename:${preset.id}`, preset.name, {
            label: 'Название пресета',
            maxLength: MAX_PRESET_NAME_LENGTH * 2,
        });
        detail.appendChild(create(document, 'div', { className: 'lwb-gp-section' }, [
            create(document, 'div', { className: 'lwb-gp-section-title', text: 'Название' }),
            rename,
            errorNode(`r:${preset.id}`),
        ]));
        detail.appendChild(buildGroupSection(preset, library, index));
        detail.appendChild(buildBindingSection(preset, presets, hostList));

        const footer = create(document, 'div', { className: 'lwb-gp-footer' }, [
            button('Повысить приоритет', 'move-up', { focus: `move-up:${preset.id}`, disabled: index === 0, title: index === 0 ? 'Этот пресет уже первый в списке' : 'Переместить на одну позицию выше' }),
            button('Понизить приоритет', 'move-down', { focus: `move-down:${preset.id}`, disabled: index === presets.length - 1, title: index === presets.length - 1 ? 'Этот пресет уже последний в списке' : 'Переместить на одну позицию ниже' }),
            button('Создать копию', 'duplicate', { focus: `dup:${preset.id}` }),
            button('Перезаписать пресет текущими переключателями групп', 'overwrite', { focus: `overwrite:${preset.id}` }),
        ]);
        detail.appendChild(footer);
        if (pending?.kind === 'overwrite' && pending.presetId === preset.id) {
            detail.appendChild(confirmBar(
                `Заменить все переключатели групп этого пресета текущим состоянием библиотеки персонажей (всего групп: ${library.groups.length})?`,
                'overwrite-confirm',
                'Перезаписать',
            ));
        }
        return detail;
    }

    function buildItem(preset, index, presets, library, hostList, context) {
        const isOpen = expanded.has(preset.id);
        const badges = describePresetBadges(preset, context);
        const item = create(document, 'div', {
            className: `lwb-gp-item${isOpen ? ' expanded' : ''}`,
            attrs: { role: 'listitem', 'data-preset-id': preset.id },
        });
        const meta = create(document, 'span', { className: 'lwb-gp-meta' });
        if (badges.matched) {
            meta.appendChild(create(document, 'span', { className: 'lwb-gp-badge lwb-gp-badge-matched', text: BADGE_MATCHED, attrs: { title: 'Карточки персонажей текущего чата соответствуют этому пресету' } }));
        }
        if (badges.applied) {
            meta.appendChild(create(document, 'span', {
                className: 'lwb-gp-badge lwb-gp-badge-applied',
                text: BADGE_APPLIED,
                attrs: { title: badges.appliedStale ? 'После применения пресет был изменён; чтобы изменения вступили в силу, примените его снова' : 'Последним был применён этот пресет' },
            }));
        }
        meta.appendChild(create(document, 'span', { className: 'lwb-gp-bound', text: `Привязано карточек персонажей: ${preset.bindings.length}` }));

        const row = create(document, 'div', { className: 'lwb-gp-row' }, [
            create(document, 'span', { className: 'lwb-gp-prio', text: String(index + 1), attrs: { title: `Приоритет ${index + 1} (чем выше в списке, тем приоритетнее)` } }),
            create(document, 'span', { className: 'lwb-gp-name', text: preset.name, attrs: { title: preset.name } }),
            meta,
            create(document, 'span', { className: 'lwb-gp-actions' }, [
                button('Применить', 'apply', { focus: `apply:${preset.id}`, title: 'Сразу применить переключатели групп этого пресета к библиотеке персонажей', label: `Применить пресет ${preset.name}` }),
                button(isOpen ? 'Свернуть' : 'Изменить', 'toggle', {
                    focus: `toggle:${preset.id}`,
                    expandedState: isOpen,
                    label: `${isOpen ? 'Свернуть' : 'Изменить'} пресет ${preset.name}`,
                }),
                button('Удалить', 'delete', { focus: `delete:${preset.id}`, className: 'btn-danger', label: `Удалить пресет ${preset.name}` }),
            ]),
        ]);
        const toggle = row.querySelector('[data-action="toggle"]');
        if (toggle && isOpen) toggle.setAttribute('aria-controls', `lwb-gp-${uid}-detail-${index}`);
        item.appendChild(row);
        if (pending?.kind === 'delete' && pending.presetId === preset.id) {
            item.appendChild(confirmBar(`Удалить пресет «${preset.name}»?`, 'delete-confirm', 'Удалить', { danger: true }));
        }
        const rowError = errorNode(`p:${preset.id}`);
        if (rowError) item.appendChild(rowError);
        if (isOpen) item.appendChild(buildDetail(preset, index, presets, library, hostList));
        return item;
    }

    function render() {
        if (destroyed) return;
        captureView();
        const presets = readPresets();
        const library = readLibrary();
        const applied = readApplied();
        const activeAvatars = readActiveAvatars();
        const hostList = readHostCharacters();
        const ids = new Set(presets.map(preset => preset.id));
        for (const id of [...expanded]) if (!ids.has(id)) expanded.delete(id);
        if (pending && !ids.has(pending.presetId)) pending = null;
        for (const key of [...drafts.keys()]) {
            const at = key.indexOf(':');
            if (at > 0 && !ids.has(key.slice(at + 1))) drafts.delete(key);
        }

        clearNode(root);
        const context = { activeAvatars, applied, presets };
        const matched = findMatchingPreset(presets, activeAvatars);

        root.appendChild(create(document, 'div', { className: 'lwb-gp-head' }, [
            create(document, 'div', { className: 'lwb-gp-headline' }, [
                create(document, 'div', { className: 'lwb-gp-title', text: 'Пресеты групп' }),
                button('Сохранить как пресет', 'save-open', { focus: 'save-open', className: 'btn-primary', title: 'Сохранить текущие переключатели всех групп библиотеки персонажей как новый пресет' }),
            ]),
            create(document, 'div', { className: 'form-hint lwb-gp-hint', text: 'Переключатели групп меняются автоматически по карточкам персонажей; если ни один пресет не подошёл, всё остаётся как есть.' }),
            create(document, 'div', {
                className: `lwb-gp-status${matched ? ' matched' : ''}`,
                text: !presets.length ? 'Пресетов пока нет' : (matched ? `Для текущего чата подходит пресет «${matched.name}»` : 'Для текущего чата не подходит ни один пресет'),
                attrs: { role: 'status', 'aria-live': 'polite' },
            }),
        ]));

        if (saveFormOpen) {
            const form = create(document, 'div', { className: 'lwb-gp-saveform' }, [
                textInput('save-name', 'save-name', '', { label: 'Название нового пресета', placeholder: 'Название пресета', maxLength: MAX_PRESET_NAME_LENGTH * 2 }),
                create(document, 'span', { className: 'lwb-gp-saveform-actions' }, [
                    button('Сохранить', 'save-confirm', { focus: 'save-confirm', className: 'btn-primary' }),
                    button('Отмена', 'save-cancel', { focus: 'save-cancel' }),
                ]),
            ]);
            root.appendChild(form);
            const saveError = errorNode('save');
            if (saveError) root.appendChild(saveError);
            root.appendChild(create(document, 'div', { className: 'form-hint lwb-gp-hint', text: 'Будут записаны текущие состояния (вкл./выкл.) каждой группы библиотеки персонажей.' }));
        }

        if (!presets.length) {
            root.appendChild(create(document, 'div', {
                className: 'lwb-gp-empty lwb-gp-empty-block',
                text: 'Пресетов групп пока нет. Настройте переключатели групп нужным образом и нажмите «Сохранить как пресет», затем привяжите к нему карточки персонажей — после этого при открытии чата с этими персонажами пресет будет применяться автоматически.',
            }));
        } else {
            root.appendChild(create(document, 'div', { className: 'lwb-gp-list-head' }, [
                create(document, 'span', { className: 'lwb-gp-list-title', text: `Пресеты (${presets.length})` }),
                create(document, 'span', { className: 'form-hint lwb-gp-hint', text: 'Порядок в списке — это приоритет: чем выше, тем важнее. Если подходят несколько пресетов, применяется самый первый.' }),
            ]));
            const list = create(document, 'div', { className: 'lwb-gp-list', attrs: { role: 'list' } });
            presets.forEach((preset, index) => list.appendChild(buildItem(preset, index, presets, library, hostList, context)));
            root.appendChild(list);
        }

        restoreFocus();
    }

    // ── 监听 ──
    const listeners = [];
    function listen(type, handler) {
        root.addEventListener(type, handler);
        listeners.push(() => root.removeEventListener(type, handler));
    }
    listen('click', onClick);
    listen('change', onChange);
    listen('input', onInput);
    listen('keydown', onKeydown);

    render();

    return {
        render,
        /** 展开指定预设的编辑区（例如“存为预设”之后或外部跳转）。 */
        expand(presetId) {
            if (destroyed || typeof presetId !== 'string' || !presetId) return;
            expanded.add(presetId);
            render();
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            listeners.splice(0).forEach(off => off());
            expanded.clear();
            drafts.clear();
            errors.clear();
            clearNode(root);
            if (root.parentNode) root.parentNode.removeChild(root);
            clearNode(container);
        },
    };
}
