import { normalizeAgentConfig } from '../../agent-core/config.js';
import { getProviderLabel } from '../../agent-core/provider-resolution.js';
import {
    loadSharedAgentSettings,
    saveSharedAgentSettings,
    onSharedAgentSettingsSaved,
} from '../../agent-core/settings-repository.js';
import { createAgentSettingsPanel } from '../../agent-core/ui/settings-panel.js';
import {
    buildAgentSettingsPanelMarkup,
    syncAgentSettingsPanelFeedback,
} from '../../agent-core/ui/settings-markup.js';
import { setHostChatCompletionsRequestHeadersProvider } from '../../../shared/host-llm/chat-completions/client.js';

const SAVE_STATE_RESET_MS = 1800;
let hostModulePromise = null;

async function getHostRequestHeaders() {
    hostModulePromise ||= import('../../../../../../../script.js');
    try {
        const hostModule = await hostModulePromise;
        return hostModule.getRequestHeaders();
    } catch (error) {
        hostModulePromise = null;
        throw error;
    }
}

function describeError(error) {
    return error instanceof Error ? error.message : String(error || 'unknown_error');
}

function escapeHtml(text = '') {
    return String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function buildRuntimeSummary({ draft = {}, providerLabel = '' } = {}) {
    const presetName = String(draft.currentPresetName || 'По умолчанию');
    const model = String(draft.model || '').trim() || 'Модель не выбрана';
    return `Пресет «${presetName}» · ${providerLabel || getProviderLabel(draft.provider)} / ${model}`;
}

export function buildDrawAgentSettingsSurfaceMarkup(state = {}) {
    if (state.loading) {
        return '<div class="draw-agent-settings-state"><i class="fa-solid fa-spinner fa-spin"></i><span>Чтение общих настроек API агента…</span></div>';
    }
    if (state.loadError) {
        return `<div class="draw-agent-settings-state is-error"><i class="fa-solid fa-triangle-exclamation"></i><span>${escapeHtml(state.loadError)}</span><button type="button" data-draw-agent-settings-retry>Прочитать заново</button></div>`;
    }
    return buildAgentSettingsPanelMarkup({
            directProviderLabel: 'Прямое API',
            configSave: state.configSave,
            runtimeText: '',
            inlineToastText: state.inlineToastText,
            showInlineToast: true,
            showAssistantPermissions: false,
            showDelegateSettings: false,
            activePage: 'main',
            isBusy: state.configSave?.status === 'saving',
            canDeletePreset: Object.keys(state.config?.presets || {}).length > 1,
            // 与仓库其他 Agent API 面板一致：预设下拉框 + 操作按钮。
        });
}

export function createDrawAgentSettingsSurface(options = {}) {
    const getRoot = options.getRoot;
    setHostChatCompletionsRequestHeadersProvider(
        options.requestHeadersProvider || getHostRequestHeaders,
    );
    const saveStateResetMs = Number.isFinite(Number(options.saveStateResetMs))
        ? Math.max(0, Number(options.saveStateResetMs))
        : SAVE_STATE_RESET_MS;
    const loadSettings = options.loadSettings || (() => loadSharedAgentSettings(options));
    const source = Symbol('draw-agent-settings');
    const persistSettings = options.saveSettings || ((patch) => saveSharedAgentSettings(patch, { ...options, source }));
    const state = {
        config: normalizeAgentConfig({}),
        configDraft: null,
        configDirty: false,
        configFormSyncPending: true,
        configPage: 'main',
        configSave: { status: 'idle', requestId: '', error: '' },
        pullStateByProvider: {},
        modelOptionsByProvider: {},
        inlineToastText: '',
        loading: true,
        loadError: '',
    };
    let resetTimer = null;
    let destroyed = false;
    let boundRoot = null;
    let boundPanel = null;
    let renderedMode = '';
    let refreshSequence = 0;

    const settingsPanel = createAgentSettingsPanel({
        state,
        render,
        showToast: options.showToast,
        saveConfig: async ({ requestId, payload }) => {
            beginSave(requestId);
            state.configDirty = true;
            let result;
            try {
                result = await persistSettings(payload);
            } catch (error) {
                settingsPanel.completePresetSave(requestId, { ok: false });
                completeSave(requestId, { ok: false, error: describeError(error) });
                return { ok: false };
            }
            if (!result?.ok) {
                settingsPanel.completePresetSave(requestId, { ok: false });
                completeSave(requestId, {
                    ok: false,
                    error: String(result?.error || 'Не удалось сохранить общие настройки API агента'),
                });
                return { ok: false };
            }

            const confirmed = normalizeAgentConfig(result.config || payload || {});
            if (!settingsPanel.completePresetSave(requestId, { ok: true, config: confirmed })) {
                state.config = confirmed;
                state.configDraft = null;
                state.configDirty = false;
                state.configFormSyncPending = true;
            }
            completeSave(requestId, { ok: true });
            options.onSaved?.(confirmed);
            return { ok: true, config: confirmed };
        },
        getRuntimeSummaryText: buildRuntimeSummary,
    });

    const unsubscribe = !options.loadSettings && !options.saveSettings && onSharedAgentSettingsSaved((config, sender) => {
        if (sender === source) return;
        refreshSequence += 1;
        state.loading = false;
        state.loadError = '';
        settingsPanel.acceptSavedConfig(config);
    });

    function clearResetTimer() {
        if (!resetTimer) return;
        clearTimeout(resetTimer);
        resetTimer = null;
    }

    function scheduleSaveStateReset() {
        clearResetTimer();
        resetTimer = setTimeout(() => {
            state.configSave = { status: 'idle', requestId: '', error: '' };
            state.inlineToastText = '';
            syncTransientUi();
        }, saveStateResetMs);
    }

    function beginSave(requestId) {
        refreshSequence += 1;
        clearResetTimer();
        state.configSave = { status: 'saving', requestId, error: '' };
        state.inlineToastText = 'Сохранение общих настроек API…';
        syncTransientUi();
    }

    function completeSave(requestId, { ok, error = '' } = {}) {
        if (requestId && state.configSave.requestId && requestId !== state.configSave.requestId) return;
        state.configSave = {
            status: ok ? 'success' : 'error',
            requestId: requestId || state.configSave.requestId || '',
            error: ok ? '' : String(error || 'Не удалось сохранить'),
        };
        state.inlineToastText = ok ? 'Настройки сохранены' : state.configSave.error;
        render();
        scheduleSaveStateReset();
    }

    function markConfigDirty(event) {
        if (!event?.target?.closest?.('.xb-assistant-config')) return;
        state.configDirty = true;
        if (state.configSave.status === 'success') {
            clearResetTimer();
            state.configSave = { status: 'idle', requestId: '', error: '' };
            state.inlineToastText = '';
            syncTransientUi();
        }
    }

    function handleRootClick(event) {
        if (event?.target?.closest?.('[data-draw-agent-settings-retry]')) {
            void refresh({ force: true }).catch((caughtError) => { console.warn({ source: import.meta.url, operation: "handleRootClick" }, caughtError); });
        }
    }

    function bindRoot(root) {
        if (boundRoot === root) return;
        boundRoot?.removeEventListener?.('click', handleRootClick);
        boundRoot?.removeEventListener?.('input', markConfigDirty, true);
        boundRoot?.removeEventListener?.('change', markConfigDirty, true);
        boundRoot = root;
        boundRoot?.addEventListener?.('click', handleRootClick);
        boundRoot?.addEventListener?.('input', markConfigDirty, true);
        boundRoot?.addEventListener?.('change', markConfigDirty, true);
    }

    function syncTransientUi() {
        const root = typeof getRoot === 'function' ? getRoot() : null;
        if (!root || state.loading || state.loadError) return;
        syncAgentSettingsPanelFeedback(root, {
            configSave: state.configSave,
            inlineToastText: state.inlineToastText,
            isBusy: state.configSave.status === 'saving',
            canDeletePreset: Object.keys(state.config?.presets || {}).length > 1,
        });
    }

    function render() {
        if (destroyed) return false;
        const root = typeof getRoot === 'function' ? getRoot() : null;
        if (!root) return false;
        bindRoot(root);
        const mode = state.loading ? 'loading' : state.loadError ? 'error' : 'panel';
        if (mode !== renderedMode) {
            // eslint-disable-next-line no-unsanitized/property -- The markup comes exclusively from our first-party AgentCore renderer.
            root.innerHTML = buildDrawAgentSettingsSurfaceMarkup(state);
            renderedMode = mode;
            boundPanel = null;
        }
        if (mode !== 'panel') return true;

        const panel = root.querySelector?.('.xb-assistant-config');
        if (!panel) return false;
        if (state.configFormSyncPending) {
            settingsPanel.syncConfigToForm(root);
            state.configFormSyncPending = false;
        }
        if (boundPanel !== panel) {
            settingsPanel.bindSettingsPanelEvents(root);
            boundPanel = panel;
        }
        syncTransientUi();
        return true;
    }

    async function refresh(refreshOptions = {}) {
        if (destroyed) return null;
        if (state.configSave.status === 'saving') return state.config;
        refreshSequence += 1;
        const sequence = refreshSequence;
        const force = refreshOptions.force === true;
        if (state.configDirty && !force) return state.config;
        const background = refreshOptions.background === true && !state.loading && !state.loadError;
        if (force) {
            state.configDirty = false;
        }
        if (!background) {
            state.loading = true;
            state.loadError = '';
            renderedMode = '';
            render();
        }
        try {
            const config = normalizeAgentConfig(await loadSettings());
            if (destroyed || sequence !== refreshSequence) return null;
            state.config = config;
            state.configDraft = null;
            state.configDirty = false;
            state.configFormSyncPending = true;
            state.loading = false;
            state.loadError = '';
            render();
            return state.config;
        } catch (error) {
            if (destroyed || sequence !== refreshSequence) return null;
            if (background) {
                state.inlineToastText = `Не удалось обновить общие настройки API агента: ${describeError(error)}`;
                syncTransientUi();
            } else {
                state.loading = false;
                state.loadError = `Не удалось прочитать общие настройки API агента: ${describeError(error)}`;
                renderedMode = '';
                render();
            }
            throw error;
        }
    }

    function destroy() {
        destroyed = true;
        if (unsubscribe) unsubscribe();
        clearResetTimer();
        settingsPanel.destroy();
        boundRoot?.removeEventListener?.('click', handleRootClick);
        boundRoot?.removeEventListener?.('input', markConfigDirty, true);
        boundRoot?.removeEventListener?.('change', markConfigDirty, true);
        boundRoot = null;
        boundPanel = null;
    }

    return {
        destroy,
        getState: () => state,
        refresh,
        render,
    };
}

export function attachDrawAgentSettingsSurface(options = {}) {
    if (options.surface) {
        void options.surface.refresh({ background: true }).catch((error) => {
            console.error(`[${options.logPrefix || 'DrawAgent'}] 共享 Agent API 配置刷新失败:`, error);
        });
        return options.surface;
    }
    if (typeof options.getRoot !== 'function' || !options.getRoot()) return null;
    const surface = createDrawAgentSettingsSurface(options);
    void surface.refresh({ force: true }).catch((error) => {
        console.error(`[${options.logPrefix || 'DrawAgent'}] 共享 Agent API 配置读取失败:`, error);
    });
    return surface;
}
