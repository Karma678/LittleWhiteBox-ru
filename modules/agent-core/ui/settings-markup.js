import { buildWebSettingsMarkup } from './web-settings.js';
import { buildSamplingSettingsMarkup } from './sampling-settings.js';
import { buildVertexSettingsMarkup } from './vertex-settings.js';
import { connectionFieldPrefix } from './connection-fields.js';
import { getDirectProvider, getProviderLabel, PROVIDER_OPTIONS } from '../provider-resolution.js';
import { AGENT_IMAGE_INPUT_COPY, AGENT_PERMISSION_MODE_LABEL, LOGISTICS_API_LABEL } from '../config.js';
function escapeHtml(text = '') {
    return String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export const MANUAL_MODEL_LABEL = 'Ввести вручную';
export const CONNECTION_METHOD_LABEL = 'Способ подключения';

export function getProviderOptionGroups(directLabel = 'Напрямую из браузера') {
    return [
        { label: directLabel, options: PROVIDER_OPTIONS.filter(item => !item.directProvider) },
        { label: 'Бэкенд SillyTavern', options: PROVIDER_OPTIONS.filter(item => item.directProvider) },
    ];
}

export function syncHostedProviderHint(select) {
    if (!select) return;
    const direct = getDirectProvider(select.value);
    const id = `${select.id}-hint`;
    let hint = select.nextElementSibling?.id === id ? select.nextElementSibling : null;
    if (!direct) {
        hint?.remove();
        select.removeAttribute('aria-describedby');
        return;
    }
    if (!hint) {
        hint = select.ownerDocument.createElement('small');
        hint.id = id;
        select.after(hint);
        select.setAttribute('aria-describedby', id);
    }
    hint.textContent = `Совместимость бэкенда SillyTavern зависит от версии. При ошибке 400 попробуйте прямое подключение «${getProviderLabel(direct)}».`;
}

function buildProviderMarkup(scope, directLabel) {
    const id = `${connectionFieldPrefix(scope)}-provider`;
    const providerOptionsMarkup = getProviderOptionGroups(directLabel).map(({ label, options }) => `<optgroup label="${escapeHtml(label)}">${
        options.map(item => `<option value="${escapeHtml(item.value)}">${escapeHtml(item.label)}</option>`).join('')
    }</optgroup>`).join('');
    return `<label>
        <span>${CONNECTION_METHOD_LABEL}</span>
        <select id="${id}">${providerOptionsMarkup}</select>
    </label>`;
}

function buildModelListAuthMarkup(scope = 'main') {
    const prefix = connectionFieldPrefix(scope);
    return `<label id="${prefix}-model-list-auth-wrap" style="display: none">
        <span>Авторизация списка моделей</span>
        <select id="${prefix}-model-list-auth"></select>
    </label>`;
}

function buildBaseUrlMarkup(scope = 'main') {
    const prefix = connectionFieldPrefix(scope);
    return `<label>
        <span>Base URL</span>
        <input id="${prefix}-base-url" type="text" aria-describedby="${prefix}-base-url-hint" />
        <small id="${prefix}-base-url-hint" hidden>Укажите адрес сервиса, не добавляйте /v1 в конце; по умолчанию используется /v1beta.</small>
    </label>`;
}

export function buildAgentConnectionMarkup(scope, directLabel, isBusy = false) {
    const prefix = connectionFieldPrefix(scope);
    return `${buildBaseUrlMarkup(scope)}
    <label>
        <span>API Key</span>
        <div class="xb-assistant-inline-input">
            <input id="${prefix}-api-key" type="password" />
            <button id="${prefix}-toggle-key" type="button" class="secondary ghost">Показать</button>
        </div>
    </label>
    ${buildProviderMarkup(scope, directLabel)}
    ${buildModelListAuthMarkup(scope)}
    <label>
        <span>Model</span>
        <input id="${prefix}-model" type="text" />
    </label>
    ${buildVertexSettingsMarkup(scope)}
    <div class="xb-assistant-inline-input xb-assistant-model-row">
        <label class="xb-assistant-grow">
            <span>Полученные модели</span>
            <select id="${prefix}-model-pulled">
                <option value="">${MANUAL_MODEL_LABEL}</option>
            </select>
        </label>
        <button id="${prefix}-pull-models" type="button" class="secondary" ${isBusy ? 'disabled' : ''}>Получить список моделей</button>
    </div>
    <div class="xb-assistant-inline-status" id="${prefix}-model-pull-status" aria-live="polite" hidden></div>
    ${scope === 'main' ? `<details class="xb-assistant-model-list-editor">
        <summary>Редактировать список моделей</summary>
        <label><span>По одной модели в строке</span><textarea id="${prefix}-saved-models" rows="5" spellcheck="false"></textarea></label>
    </details>` : ''}
    <label>
        <span>Максимум выходных токенов</span>
        <input id="${prefix}-max-tokens" type="number" min="1" step="1" inputmode="numeric" />
    </label>`;
}

export function buildToolModeMarkup(scope) {
    const prefix = connectionFieldPrefix(scope);
    return `<label id="${prefix}-tool-mode-wrap"><span>Формат вызова инструментов</span><select id="${prefix}-tool-mode"></select></label>`;
}

export function buildPresetActionIcon(name) {
    const paths = {
        add: '<path d="M12 5v14" /><path d="M5 12h14" />',
        rename: '<path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />',
        save: '<path d="M5 21h14a1 1 0 0 0 1-1V7.5L16.5 4H5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1Z" /><path d="M8 21v-7h8v7" /><path d="M8 4v5h7" />',
        saving: '<path class="xb-assistant-save-spinner" d="M12 3a9 9 0 1 1-8.2 5.3" />',
        success: '<path d="M20 6 9 17l-5-5" />',
        error: '<path d="M18 6 6 18" /><path d="M6 6l12 12" />',
        delete: '<path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6" /><path d="M10 11v6" /><path d="M14 11v6" />',
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ''}</svg>`;
}

// 预设列表布局（opt-in：presetLayout: 'list'）：标题行（折叠按钮 + 标题 + 新建 / 保存）+ 一个空的列表容器。
// 列表里的行（拖动手柄 + 名称按钮 + “…”菜单）、拖拽排序、折叠都由宿主注入的共享列表视图画（见 settings-panel.js 的 presetListKit），
// 这里只出容器；折叠按钮的图标用 Font Awesome（只有绘图设置页会用到列表布局）。
function buildPresetListSectionMarkup({ isBusy, saveButton, saveIcon, saveDisabled }) {
    return `<div class="xb-assistant-preset-row is-list">
                <div class="preset-list-header">
                    <div class="preset-list-title">
                        <button id="xb-assistant-preset-collapse" type="button" class="preset-list-toggle" title="Свернуть / развернуть" aria-label="Свернуть список пресетов" aria-expanded="true" aria-controls="xb-assistant-preset-list"><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button>
                        <span class="xb-assistant-preset-title" id="xb-assistant-preset-title">Сохранённые пресеты</span>
                    </div>
                    <input id="xb-assistant-preset-name" type="hidden" />
                    <div class="xb-assistant-preset-tools" aria-label="Действия с API-пресетами">
                        <button id="xb-assistant-new-preset" type="button" class="xb-assistant-text-button" title="Создать пресет" aria-label="Создать пресет" ${isBusy ? 'disabled' : ''}>${buildPresetActionIcon('add')}<span>Создать</span></button>
                        <button id="xb-assistant-save" type="button" class="xb-assistant-icon-button ${saveButton.className}" title="${saveButton.title}" aria-label="${saveButton.title}" ${saveDisabled}>${buildPresetActionIcon(saveIcon)}</button>
                    </div>
                </div>
                <div id="xb-assistant-preset-list" class="preset-list" role="list" aria-labelledby="xb-assistant-preset-title"></div>
            </div>`;
}

function getAgentConfigSaveIconName(configSave = {}) {
    const status = String(configSave?.status || 'idle');
    if (status === 'saving') {return 'saving';}
    if (status === 'success') {return 'success';}
    if (status === 'error') {return 'error';}
    return 'save';
}

export function getAgentConfigSaveButtonState(configSave = {}) {
    const status = String(configSave?.status || 'idle');
    if (status === 'saving') {
        return {
            className: 'xb-assistant-save-button is-saving',
            title: 'Сохранение конфигурации',
        };
    }
    if (status === 'success') {
        return {
            className: 'xb-assistant-save-button is-success',
            title: 'Настройки сохранены',
        };
    }
    if (status === 'error') {
        return {
            className: 'xb-assistant-save-button is-error',
            title: escapeHtml(configSave?.error || 'Не удалось сохранить'),
        };
    }
    return {
        className: 'xb-assistant-save-button',
        title: 'Сохранить настройки',
    };
}

export function syncConfigSaveButton(button, configSave, { className = 'xb-assistant-icon-button', disabled = false } = {}) {
    const saveButton = getAgentConfigSaveButtonState(configSave);
    button.className = `${className} ${saveButton.className}`;
    button.title = saveButton.title;
    button.setAttribute('aria-label', saveButton.title);
    button.setAttribute('aria-busy', String(configSave?.status === 'saving'));
    button.toggleAttribute('disabled', disabled || configSave?.status === 'saving');
    if (button.hasAttribute('data-text-save')) {
        button.textContent = saveButton.title;
    } else {
        // eslint-disable-next-line no-unsanitized/property -- Static first-party SVG generated by this module.
        button.innerHTML = buildPresetActionIcon(getAgentConfigSaveIconName(configSave));
    }
}

export function syncAgentSettingsPanelFeedback(root, options = {}) {
    if (!root?.querySelector) return;
    const {
        configSave = {},
        inlineToastText = '',
        isBusy = false,
        canDeletePreset = true,
        configLoadError = '',
    } = options;
    const normalizedLoadError = String(configLoadError || '').trim();
    const saveDisabled = isBusy || !!normalizedLoadError || String(configSave?.status || '') === 'saving';

    ['#xb-assistant-save', '#xb-assistant-delegate-save', '#xb-assistant-logistics-save'].forEach((selector) => {
        const button = root.querySelector(selector);
        if (!button) return;
        syncConfigSaveButton(button, configSave, { disabled: saveDisabled,
            className: button.hasAttribute('data-text-save') ? 'xb-assistant-text-button' : 'xb-assistant-icon-button' });
    });

    [
        '#xb-assistant-preset-select',
        '#xb-assistant-logistics-preset-select',
        '#xb-assistant-new-preset',
        '#xb-assistant-rename-preset',
        '#xb-assistant-pull-models',
        '#xb-assistant-delegate-pull-models',
        '#xb-assistant-logistics-pull-models',
    ].forEach((selector) => {
        root.querySelector(selector)?.toggleAttribute('disabled', isBusy);
    });
    root.querySelector('#xb-assistant-delete-preset')
        ?.toggleAttribute('disabled', isBusy || !canDeletePreset);
    const toast = root.querySelector('#xb-assistant-toast');
    if (toast) toast.textContent = normalizedLoadError || String(inlineToastText || '');
    const fields = root.querySelector('[data-xb-agent-config-fields]');
    fields?.toggleAttribute('disabled', !!normalizedLoadError);
}

export function buildAgentSettingsPanelMarkup(options = {}) {
    const {
        configSave = {},
        runtimeText = '',
        inlineToastText = '',
        showInlineToast = true,
        showAssistantPermissions = true,
        showImageInput = false,
        showDelegateSettings = true,
        showLogisticsSettings = showDelegateSettings,
        showWebSettings = true,
        activePage = 'main',
        delegatePresetHint = 'DelegateRun использует здесь отдельную конфигурацию API; провайдер, Base URL, модель и формат вызова инструментов могут отличаться от основного помощника.',
        isBusy = false,
        canDeletePreset = true,
        configLoadError = '',
        presetLayout = 'select',
    } = options;
    const normalizedLoadError = String(configLoadError || '').trim();
    const saveButton = getAgentConfigSaveButtonState(configSave);
    const saveIcon = getAgentConfigSaveIconName(configSave);
    const saveDisabled = isBusy || !!normalizedLoadError || String(configSave?.status || '') === 'saving' ? 'disabled' : '';
    const deleteDisabled = isBusy || !canDeletePreset ? 'disabled' : '';
    const normalizedPage = showLogisticsSettings && activePage === 'logistics' ? 'logistics' : showDelegateSettings && activePage === 'delegate' ? 'delegate' : 'main';
    const mainActive = normalizedPage === 'main';
    const delegateActive = normalizedPage === 'delegate';
    const assistantPermissionMarkup = showAssistantPermissions ? `
            <label>
                <span>${escapeHtml(AGENT_PERMISSION_MODE_LABEL)}</span>
                <select id="xb-assistant-permission-mode"></select>
            </label>` : '';
    const imageInputMarkup = (scope) => showImageInput ? `
            <label class="xb-assistant-checkbox-row">
                <span>${escapeHtml(AGENT_IMAGE_INPUT_COPY.label)}</span>
                <span class="xb-assistant-checkbox-control">
                    <input id="${connectionFieldPrefix(scope)}-model-image-input" type="checkbox" />
                </span>
            </label>` : '';
    const apiFields = (scope, extraSettings = '', permissions = '') => `
            ${buildAgentConnectionMarkup(scope, options.directProviderLabel, isBusy)}
            ${buildSamplingSettingsMarkup(scope)}
            ${extraSettings}
            ${buildToolModeMarkup(scope)}
            ${imageInputMarkup(scope)}
            ${permissions}
            <label>
                <span>Режим Reasoning</span>
                <select id="${connectionFieldPrefix(scope)}-reasoning-mode"></select>
                <small id="${connectionFieldPrefix(scope)}-reasoning-capability"></small>
            </label>
            <label id="${connectionFieldPrefix(scope)}-reasoning-effort-wrap">
                <span>Интенсивность размышлений</span>
                <select id="${connectionFieldPrefix(scope)}-reasoning-effort"></select>
            </label>
            <label id="${connectionFieldPrefix(scope)}-reasoning-budget-wrap">
                <span>Бюджет токенов на размышления</span>
                <input id="${connectionFieldPrefix(scope)}-reasoning-budget" type="number" step="1" inputmode="numeric" />
                <small>Значение -1 означает, что модель решает сама</small>
            </label>`;
    const tabsMarkup = showDelegateSettings ? `
            <div class="xb-assistant-config-tabs" role="tablist" aria-label="Разделы конфигурации API">
                <button id="xb-assistant-config-tab-main" type="button" class="xb-assistant-config-tab ${mainActive ? 'is-active' : ''}" data-config-page="main" role="tab" aria-selected="${mainActive ? 'true' : 'false'}">API основного помощника</button>
                <button id="xb-assistant-config-tab-delegate" type="button" class="xb-assistant-config-tab ${delegateActive ? 'is-active' : ''}" data-config-page="delegate" role="tab" aria-selected="${delegateActive ? 'true' : 'false'}">API делегата</button>
                ${showLogisticsSettings ? `<button id="xb-assistant-config-tab-logistics" type="button" class="xb-assistant-config-tab ${normalizedPage === 'logistics' ? 'is-active' : ''}" data-config-page="logistics" role="tab" aria-selected="${normalizedPage === 'logistics'}">${LOGISTICS_API_LABEL}</button>` : ''}
            </div>` : '';
    const delegatePageMarkup = showDelegateSettings ? `
            <div class="xb-assistant-config-page" data-config-page-panel="delegate" ${delegateActive ? '' : 'hidden'}>
                <p class="xb-assistant-config-note">${escapeHtml(delegatePresetHint)}</p>
                <div class="xb-assistant-preset-row">
                    <select id="xb-assistant-delegate-preset-select" class="xb-assistant-preset-field" aria-label="Сохранённые пресеты"></select>
                    <div class="xb-assistant-preset-tools is-single" aria-label="Действия с пресетами API делегата">
                        <button id="xb-assistant-delegate-save" type="button" class="xb-assistant-icon-button ${saveButton.className}" title="${saveButton.title}" aria-label="${saveButton.title}" ${saveDisabled}>${buildPresetActionIcon(saveIcon)}</button>
                    </div>
                </div>
                ${apiFields('delegate')}
            </div>` : '';
    const logisticsPageMarkup = showLogisticsSettings ? `
            <div class="xb-assistant-config-page" data-config-page-panel="logistics" ${normalizedPage === 'logistics' ? '' : 'hidden'}>
                <div class="xb-assistant-preset-row">
                    <select id="xb-assistant-logistics-preset-select" class="xb-assistant-preset-field" aria-label="Сохранённые пресеты"></select>
                    <button id="xb-assistant-logistics-save" type="button" data-text-save class="xb-assistant-text-button ${saveButton.className}" ${saveDisabled}>${saveButton.title}</button>
                </div>
                ${apiFields('logistics')}
            </div>` : '';

    const presetRowMarkup = presetLayout === 'list'
        ? buildPresetListSectionMarkup({
            isBusy,
            saveButton,
            saveIcon,
            saveDisabled,
        })
        : `<div class="xb-assistant-preset-row">
                <select id="xb-assistant-preset-select" class="xb-assistant-preset-field" aria-label="Сохранённые пресеты"></select>
                <input id="xb-assistant-preset-name" type="hidden" />
                <div class="xb-assistant-preset-tools" aria-label="Действия с API-пресетами">
                    <button id="xb-assistant-new-preset" type="button" class="xb-assistant-icon-button" title="Создать пресет" aria-label="Создать пресет" ${isBusy ? 'disabled' : ''}>${buildPresetActionIcon('add')}</button>
                    <button id="xb-assistant-rename-preset" type="button" class="xb-assistant-icon-button" title="Переименовать пресет" aria-label="Переименовать пресет" ${isBusy ? 'disabled' : ''}>${buildPresetActionIcon('rename')}</button>
                    <button id="xb-assistant-save" type="button" class="xb-assistant-icon-button ${saveButton.className}" title="${saveButton.title}" aria-label="${saveButton.title}" ${saveDisabled}>${buildPresetActionIcon(saveIcon)}</button>
                    <button id="xb-assistant-delete-preset" type="button" class="xb-assistant-icon-button" title="Удалить пресет" aria-label="Удалить пресет" ${deleteDisabled}>${buildPresetActionIcon('delete')}</button>
                </div>
            </div>`;

    return `
        <section class="xb-assistant-config">
            <fieldset class="xb-assistant-config-fields" data-xb-agent-config-fields ${normalizedLoadError ? 'disabled' : ''}>
            ${tabsMarkup}
            <div class="xb-assistant-config-page" data-config-page-panel="main" ${mainActive ? '' : 'hidden'}>
            ${presetRowMarkup}
            ${apiFields('main', showWebSettings ? buildWebSettingsMarkup() : '', assistantPermissionMarkup)}
            </div>
            ${delegatePageMarkup}
            ${logisticsPageMarkup}
            <div class="xb-assistant-runtime" id="xb-assistant-runtime">${escapeHtml(runtimeText)}</div>
            </fieldset>
            ${showInlineToast ? `<div class="xb-assistant-toast xb-assistant-toast-inline" id="xb-assistant-toast" aria-live="polite">${escapeHtml(normalizedLoadError || inlineToastText)}</div>` : ''}
        </section>
    `;
}
