import { normalizeWebSettings } from './web/settings.js';
import { PROVIDER_OPTIONS } from './provider-resolution.js';
import { migrateAssistantPermission, upgradeAgentSettings } from './settings-migration.js';
import {
    AGENT_SETTINGS_CONFIG_VERSION,
    normalizeAgentSettings,
    normalizePresetName,
} from './config.js';

export const SHARED_AGENT_SETTINGS_KEY = 'settings';

let assistantStoragePromise = null;
// Private to the host repository: credentials never travel in a window-wide event.
const receipts = new EventTarget();
/** @param {(config: ReturnType<typeof normalizeAgentSettings>, source: unknown) => void} listener */
export function onSharedAgentSettingsSaved(listener) {
    const notify = event => listener(event.detail.config, event.detail.source);
    receipts.addEventListener('saved', notify);
    return () => receipts.removeEventListener('saved', notify);
}

function describeError(error) {
    return error instanceof Error ? error.message : String(error || 'unknown_error');
}

async function resolveStorage(storage) {
    if (storage) return storage;
    assistantStoragePromise ||= import('../../core/server-storage.js')
        .then((storageModule) => storageModule.AssistantStorage)
        .catch((error) => {
            assistantStoragePromise = null;
            throw error;
        });
    return await assistantStoragePromise;
}

export async function readSharedAgentSettings(options = {}) {
    const storage = await resolveStorage(options.storage);
    const saved = typeof storage?.getStrict === 'function'
        ? await storage.getStrict(SHARED_AGENT_SETTINGS_KEY, null)
        : await storage.get(SHARED_AGENT_SETTINGS_KEY, null);
    return upgradeAgentSettings(saved || {});
}

export function mergeSharedAgentSettings(current = {}, patch = {}, options = {}) {
    const normalizeOptions = options.normalizeOptions || {};
    const normalizedCurrent = normalizeAgentSettings(current || {}, normalizeOptions);
    const requestedUpdatedAt = Number(options.now?.() ?? Date.now());
    const updatedAt = Math.max(
        Number.isFinite(requestedUpdatedAt) ? requestedUpdatedAt : 0,
        Number(normalizedCurrent.updatedAt || 0) + 1,
    );
    if (patch.presetSelection) {
        const { presetName, field, value } = patch.presetSelection;
        if (presetName !== normalizedCurrent.currentPresetName) throw new Error('Текущий пресет изменился, выберите заново.');
        const preset = normalizedCurrent.presets[presetName];
        const valid = field === 'model' ? preset.savedModels.includes(value)
            : field === 'provider' && PROVIDER_OPTIONS.some(option => option.value === value);
        if (!valid) throw new Error('Этот вариант больше не входит в текущий пресет, выберите заново.');
        return { ...normalizedCurrent, presets: { ...normalizedCurrent.presets, [presetName]: { ...preset, [field]: value } }, updatedAt };
    }
    const presets = patch.presets && typeof patch.presets === 'object' ? patch.presets : normalizedCurrent.presets;
    return normalizeAgentSettings({
        ...normalizedCurrent,
        logisticsConfig: patch.logisticsConfig ?? normalizedCurrent.logisticsConfig,
        compactionApi: patch.compactionApi ?? normalizedCurrent.compactionApi,
        workspaceFileName: patch.workspaceFileName ?? normalizedCurrent.workspaceFileName,
        ...normalizeWebSettings(patch, normalizedCurrent),
        currentPresetName: normalizePresetName(patch.currentPresetName || normalizedCurrent.currentPresetName),
        delegatePresetName: normalizePresetName(
            patch.delegatePresetName
            || normalizedCurrent.delegatePresetName
            || patch.currentPresetName
            || normalizedCurrent.currentPresetName,
        ),
        delegateConfig: patch.delegateConfig && typeof patch.delegateConfig === 'object'
            ? patch.delegateConfig
            : normalizedCurrent.delegateConfig,
        delegateConfigured: typeof patch.delegateConfigured === 'boolean'
            ? patch.delegateConfigured
            : normalizedCurrent.delegateConfigured,
        presets,
        updatedAt,
        configVersion: AGENT_SETTINGS_CONFIG_VERSION,
    }, normalizeOptions);
}

export async function loadSharedAgentSettings(options = {}) {
    const saved = await readSharedAgentSettings(options);
    return normalizeAgentSettings(saved || {}, options.normalizeOptions || {});
}

export async function loadSharedAgentSettingsResult(options = {}) {
    try {
        return {
            ok: true,
            config: await loadSharedAgentSettings(options),
            error: '',
        };
    } catch (error) {
        return {
            ok: false,
            config: null,
            error: `Не удалось прочитать общие настройки API агента: ${describeError(error)}`,
        };
    }
}

export async function saveSharedAgentSettings(patch = {}, options = {}) {
    const storage = await resolveStorage(options.storage);
    const normalizeOptions = options.normalizeOptions || {};
    /** @type {{ current: ReturnType<typeof normalizeAgentSettings> | null, next: ReturnType<typeof normalizeAgentSettings> | null }} */
    const config = { current: null, next: null };
    try {
        const saved = await storage.updateAndSave(async record => {
            const previous = record[SHARED_AGENT_SETTINGS_KEY] || {};
            config.current = normalizeAgentSettings(upgradeAgentSettings(previous), normalizeOptions);
            config.next = mergeSharedAgentSettings(config.current, patch, options);
            await migrateAssistantPermission(previous, async () =>
                options.permissionStorage ?? (await import('../../core/server-storage.js')).AssistantPermissionStorage);
            record[SHARED_AGENT_SETTINGS_KEY] = config.next;
        }, { silent: options.silent !== false });
        if (saved !== true) throw new Error('Не удалось сохранить общие настройки API агента');
        receipts.dispatchEvent(new CustomEvent('saved', { detail: { config: config.next, source: options.source } }));
        return { ok: true, config: config.next };
    } catch (error) {
        return {
            ok: false,
            config: config.current,
            error: describeError(error),
        };
    }
}

export function resetSharedAgentSettingsRepositoryForTests() {
    assistantStoragePromise = null;
}
