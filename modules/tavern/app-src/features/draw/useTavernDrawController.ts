import { computed, ref, type ComputedRef, type Ref } from 'vue';
import {
    ScenePlacementError,
    insertScenePlacements,
    type ScenePlacement,
} from '../../../../draw/shared/scene-placement.js';
import type { TavernMessageContentUpdateResult, TavernMessageRecord } from '../../../shared/session-db';
import { observeBackgroundTask } from '../../../../../shared/common/async-errors.js';


type TavernToastTone = 'info' | 'warning' | 'danger';
type TavernDrawJobStatus = 'queued' | 'running' | 'awaiting-placement' | 'success' | 'failed' | 'cancelled';

export interface TavernDrawQuickOption {
    value: string;
    label: string;
}

export interface TavernDrawQuickSettings {
    provider: string;
    providerLabel: string;
    available: boolean;
    auto: boolean;
    presets: TavernDrawQuickOption[];
    selectedPresetId: string;
    sizeOptions: TavernDrawQuickOption[];
    selectedSize: string;
}

interface TavernDrawStatus {
    provider: string;
    enabled: boolean;
    ready: boolean;
}

interface TavernDrawJob {
    key: string;
    sessionId: string;
    order: number;
    role: string;
    status: TavernDrawJobStatus;
    statusKind: 'running' | 'success' | 'error';
    progressText: string;
    requestId: string;
    sourceTextHash: string;
    queuedAt: number;
    startedAt: number;
    finishedAt: number;
    finishId: number;
    controller?: AbortController;
}

export interface TavernDrawControllerOptions {
    selectedSessionId: Ref<string>;
    loadedSessionMessages: Ref<TavernMessageRecord[]>;
    selectedSession: ComputedRef<{ characterName?: string } | null>;
    effectiveCharacterName: ComputedRef<string>;
    isEditingMessage: (message: TavernMessageRecord) => boolean;
    messageKey: (message: TavernMessageRecord) => string;
    roleLabel: (role?: string) => string;
    createHostRequestId: (prefix?: string) => string;
    requestHost: (type: string, payload?: Record<string, unknown>, options?: { signal?: AbortSignal; requestId?: string }) => Promise<Record<string, unknown>>;
    getTavernMessage: (sessionId?: string, order?: number) => Promise<TavernMessageRecord | null | undefined>;
    updateTavernMessageContentIfMatches: (
        sessionId: string,
        order: number,
        expectedContent: string,
        nextContent: string,
    ) => Promise<TavernMessageContentUpdateResult>;
    confirmPlacementFallback: () => Promise<boolean>;
    loadSelectedSessionMessageWindow: (options?: { reset?: boolean; sessionId?: string }) => Promise<void>;
    flashMessageAction: (message: TavernMessageRecord, action: string, ok: boolean) => void;
    showToast: (message: string, options?: { tone?: TavernToastTone; durationMs?: number }) => void;
    describeError: (error: unknown) => string;
    markdownSignature: (text?: string) => string;
    stripTavernImageMarkers: (text?: string) => string;
    enhanceChatMarkdown: () => void;
    nextTick: (callback?: () => void) => Promise<void>;
}

export interface TavernDrawContext {
    canDrawMessage: (message: TavernMessageRecord) => boolean;
    cancelJob: (jobKey?: string) => void;
    cancelJobsForMessageRange: (sessionId?: string, fromOrder?: number) => void;
    cancelJobsForSession: (sessionId?: string) => void;
    abortAllJobs: () => void;
    clearCooldownTimer: () => void;
    drawLatestAssistantMessage: () => Promise<void>;
    drawMessage: (message: TavernMessageRecord) => Promise<void>;
    drawMessageStatusClass: (message: TavernMessageRecord) => string;
    drawMessageStatusText: (message: TavernMessageRecord) => string;
    drawMessageTitle: (message: TavernMessageRecord) => string;
    handleHostMessage: (data: Record<string, unknown>) => boolean;
    isDrawingMessage: (message: TavernMessageRecord) => boolean;
    openTavernDrawSettings: () => Promise<void>;
    refreshTavernDrawQuickSettings: () => Promise<TavernDrawQuickSettings>;
    refreshTavernDrawStatus: () => Promise<TavernDrawStatus>;
    tavernDrawCapsuleIcon: ComputedRef<string>;
    tavernDrawCapsuleMainDisabled: ComputedRef<boolean>;
    tavernDrawCapsuleStatusClass: ComputedRef<string>;
    tavernDrawCapsuleStatusText: ComputedRef<string>;
    tavernDrawCapsuleTitle: ComputedRef<string>;
    tavernDrawCapsuleVisible: ComputedRef<boolean>;
    tavernDrawQuickSettings: Ref<TavernDrawQuickSettings>;
    tavernDrawQuickSettingsLoading: Ref<boolean>;
    updateTavernDrawQuickSettings: (patch?: Record<string, unknown>) => Promise<void>;
}

const DRAW_COMPLETION_NOTICE_TEXT = 'Иллюстрация создана';
const DRAW_COOLDOWN_TICK_MS = 100;
const DEFAULT_TAVERN_DRAW_QUICK_SETTINGS: TavernDrawQuickSettings = {
    provider: 'disabled',
    providerLabel: '',
    available: false,
    auto: false,
    presets: [],
    selectedPresetId: '',
    sizeOptions: [],
    selectedSize: '',
};

function insertTavernImageMarkers(content = '', images: unknown[] = []) {
    const text = String(content || '');
    const insertions = (Array.isArray(images) ? images : [])
        .map((rawImage) => (rawImage && typeof rawImage === 'object' ? rawImage as Record<string, unknown> : {}))
        .filter((image) => image.slotId)
        .map((image) => ({
            placement: image.placement as ScenePlacement | undefined,
            content: `[tavern-image:${String(image.slotId).trim()}]`,
        }))
        .filter((insertion) => !text.includes(insertion.content));
    if (!insertions.length) {return { content: text, inserted: 0 };}
    return {
        content: insertScenePlacements(text, insertions, { block: true }),
        inserted: insertions.length,
    };
}

function insertTavernImageMarkersAtTail(content = '', images: unknown[] = []) {
    return insertTavernImageMarkers(content, (Array.isArray(images) ? images : []).map((rawImage) => {
        const image = rawImage && typeof rawImage === 'object' ? rawImage as Record<string, unknown> : {};
        return { ...image, placement: { mode: 'tail' } };
    }));
}

function formatDrawProgress(stateName = '', data: Record<string, unknown> = {}) {
    const current = Number(data.current) || 0;
    const total = Number(data.total) || 0;
    const countText = total ? ` ${current}/${total}` : '';
    switch (stateName) {
        case 'llm':
            return 'Анализируем изображение';
        case 'gen':
            return total ? `Готовим генерацию картинок: ${total}` : 'Готовим генерацию картинок';
        case 'queued':
            return Number(data.ahead) > 0 ? `Очередь на рисование; впереди задач: ${Number(data.ahead)}` : `Очередь на рисование${countText}`;
        case 'progress':
            return `Генерируем картинки${countText}`;
        case 'cooldown': {
            const remainingMs = Number.isFinite(Number(data.remainingMs))
                ? Number(data.remainingMs)
                : Number(data.duration);
            if (!Number.isFinite(remainingMs) || remainingMs <= 0) {return 'Ждём кулдаун рисования';}
            return `Ждём следующую картинку${total ? ` ${data.nextIndex || current}/${total}` : ''}, осталось ${(remainingMs / 1000).toFixed(1)}s`;
        }
        case 'success': {
            const success = Number(data.success) || 0;
            const finalTotal = total || success;
            if (finalTotal > 0 && success === 0) {
                return `Рисование завершено, не удалось картинок: ${finalTotal}`;
            }
            return `Рисование завершено ${success}/${finalTotal}`;
        }
        default:
            return 'Обрабатываем рисование';
    }
}

function normalizeDrawQuickOption(value: unknown): TavernDrawQuickOption | null {
    if (!value || typeof value !== 'object') {return null;}
    const source = value as Record<string, unknown>;
    const optionValue = String(source.value || '').trim();
    if (!optionValue) {return null;}
    return {
        value: optionValue,
        label: String(source.label || optionValue).trim() || optionValue,
    };
}

export function useTavernDrawController(options: TavernDrawControllerOptions): TavernDrawContext {
    const tavernDrawStatus = ref<TavernDrawStatus>({ provider: 'disabled', enabled: false, ready: false });
    const tavernDrawQuickSettings = ref<TavernDrawQuickSettings>({ ...DEFAULT_TAVERN_DRAW_QUICK_SETTINGS });
    const tavernDrawQuickSettingsLoading = ref(false);
    const drawJobs = ref<Record<string, TavernDrawJob>>({});
    const drawQueue = ref<string[]>([]);
    const drawRequestJobKeys = new Map<string, string>();
    let drawCooldownTimer: number | null = null;
    let drawFinishSerial = 0;

    function drawJobForMessage(message: TavernMessageRecord): TavernDrawJob | null {
        return drawJobs.value[options.messageKey(message)] || null;
    }

    function isActiveDrawJob(job?: TavernDrawJob | null): boolean {
        return job?.status === 'queued' || job?.status === 'running' || job?.status === 'awaiting-placement';
    }

    function runningDrawJobKey(): string {
        return Object.values(drawJobs.value).find((job) => job.status === 'running')?.key || '';
    }

    function setDrawJob(jobKey = '', patch: Partial<TavernDrawJob>): void {
        const key = String(jobKey || '').trim();
        if (!key) {return;}
        const existing = drawJobs.value[key];
        if (!existing) {return;}
        drawJobs.value = {
            ...drawJobs.value,
            [key]: {
                ...existing,
                ...patch,
            },
        };
    }

    function removeDrawJob(jobKey = ''): void {
        const key = String(jobKey || '').trim();
        if (!key || !drawJobs.value[key]) {return;}
        const next = { ...drawJobs.value };
        delete next[key];
        drawJobs.value = next;
    }

    function clearCooldownTimer() {
        if (drawCooldownTimer) {
            window.clearInterval(drawCooldownTimer);
            drawCooldownTimer = null;
        }
    }

    function finishDrawJobStatus(jobKey = '', patch: Partial<TavernDrawJob>, durationMs = 0): void {
        const key = String(jobKey || '').trim();
        if (!key) {return;}
        const finishedAt = Date.now();
        const finishId = drawFinishSerial += 1;
        setDrawJob(key, {
            ...patch,
            finishedAt,
            finishId,
            controller: undefined,
        });
        if (durationMs > 0) {
            window.setTimeout(() => {
                const current = drawJobs.value[key];
                if (!current || ['queued', 'running', 'awaiting-placement'].includes(current.status) || current.finishId !== finishId) {return;}
                removeDrawJob(key);
            }, durationMs);
        }
    }

    function updateQueuedDrawJobStatuses(): void {
        drawQueue.value.forEach((key, index) => {
            const job = drawJobs.value[key];
            if (!job || job.status !== 'queued') {return;}
            setDrawJob(key, {
                progressText: index > 0 ? `В очереди; впереди задач: ${index}` : 'В очереди',
                statusKind: 'running',
            });
        });
    }

    function startDrawCooldownCountdown(jobKey: string, data: Record<string, unknown> = {}) {
        clearCooldownTimer();
        const duration = Math.max(0, Number(data.duration) || 0);
        const endsAt = Date.now() + duration;
        const updateCountdown = () => {
            const job = drawJobs.value[jobKey];
            if (!job || job.status !== 'running') {
                clearCooldownTimer();
                return;
            }
            const remainingMs = Math.max(0, endsAt - Date.now());
            setDrawJob(jobKey, {
                statusKind: 'running',
                progressText: formatDrawProgress('cooldown', {
                    ...data,
                    remainingMs,
                }),
            });
            if (remainingMs <= 0) {
                clearCooldownTimer();
            }
        };
        updateCountdown();
        if (duration > 0) {
            drawCooldownTimer = window.setInterval(updateCountdown, DRAW_COOLDOWN_TICK_MS);
        }
    }

    function applyTavernDrawStatus(payload: Record<string, unknown> = {}) {
        tavernDrawStatus.value = {
            provider: String(payload.provider || 'disabled'),
            enabled: payload.enabled === true,
            ready: payload.ready === true,
        };
        if (!tavernDrawStatus.value.enabled || tavernDrawStatus.value.provider === 'disabled') {
            tavernDrawQuickSettings.value = { ...DEFAULT_TAVERN_DRAW_QUICK_SETTINGS };
        }
    }

    const latestDrawableAssistantMessage = computed(() => findLatestDrawableAssistantMessage());
    const tavernDrawCapsuleVisible = computed(() => (
        tavernDrawStatus.value.enabled === true
        && String(tavernDrawStatus.value.provider || 'disabled') !== 'disabled'
    ));
    const tavernDrawCapsuleStatusText = computed(() => {
        const message = latestDrawableAssistantMessage.value;
        return message ? drawMessageStatusText(message) : '';
    });
    const tavernDrawCapsuleStatusClass = computed(() => {
        const message = latestDrawableAssistantMessage.value;
        return message ? drawMessageStatusClass(message) : '';
    });
    const tavernDrawCapsuleWorking = computed(() => {
        const message = latestDrawableAssistantMessage.value;
        return !!message && isDrawingMessage(message);
    });
    const tavernDrawCapsuleMainDisabled = computed(() => (
        tavernDrawCapsuleVisible.value
        && !tavernDrawStatus.value.ready
        && !tavernDrawCapsuleWorking.value
    ));
    const tavernDrawCapsuleTitle = computed(() => {
        const message = latestDrawableAssistantMessage.value;
        if (message) {
            const statusText = tavernDrawCapsuleStatusText.value;
            if (statusText) {return statusText;}
            if (tavernDrawCapsuleWorking.value) {return drawMessageTitle(message);}
        }
        if (!tavernDrawStatus.value.ready) {return 'Модуль рисования инициализируется';}
        return message ? 'Нарисовать к последнему ответу' : 'Нет ответа, к которому можно создать иллюстрацию';
    });
    const tavernDrawCapsuleIcon = computed(() => {
        if (tavernDrawCapsuleWorking.value) {return '■';}
        const statusClass = tavernDrawCapsuleStatusClass.value;
        if (statusClass.includes('success')) {return '✓';}
        if (statusClass.includes('error')) {return '!';}
        return '🎨';
    });

    async function refreshTavernDrawStatus() {
        try {
            const result = await options.requestHost('xb-tavern:draw-status', {});
            applyTavernDrawStatus(result);
            if (tavernDrawCapsuleVisible.value) {
                observeBackgroundTask(refreshTavernDrawQuickSettings(), { source: import.meta.url, operation: "refreshTavernDrawStatus" });
            }
        } catch {
            applyTavernDrawStatus({ provider: 'disabled', enabled: false, ready: false });
        }
        return tavernDrawStatus.value;
    }

    function normalizeTavernDrawQuickSettings(payload: Record<string, unknown> = {}): TavernDrawQuickSettings {
        const source = payload.result && typeof payload.result === 'object'
            ? payload.result as Record<string, unknown>
            : payload;
        const presets = Array.isArray(source.presets)
            ? source.presets.map(normalizeDrawQuickOption).filter((item): item is TavernDrawQuickOption => !!item)
            : [];
        const sizeOptions = Array.isArray(source.sizeOptions)
            ? source.sizeOptions.map(normalizeDrawQuickOption).filter((item): item is TavernDrawQuickOption => !!item)
            : [];
        const selectedPresetId = String(source.selectedPresetId || presets[0]?.value || '').trim();
        const selectedSize = String(source.selectedSize || sizeOptions[0]?.value || '').trim();
        return {
            provider: String(source.provider || tavernDrawStatus.value.provider || 'disabled'),
            providerLabel: String(source.providerLabel || '').trim(),
            available: source.available === true && presets.length > 0 && sizeOptions.length > 0,
            auto: source.auto === true,
            presets,
            selectedPresetId,
            sizeOptions,
            selectedSize,
        };
    }

    async function refreshTavernDrawQuickSettings(): Promise<TavernDrawQuickSettings> {
        if (!tavernDrawCapsuleVisible.value) {
            tavernDrawQuickSettings.value = { ...DEFAULT_TAVERN_DRAW_QUICK_SETTINGS };
            return tavernDrawQuickSettings.value;
        }
        tavernDrawQuickSettingsLoading.value = true;
        try {
            const result = await options.requestHost('xb-tavern:draw-quick-settings', {});
            tavernDrawQuickSettings.value = normalizeTavernDrawQuickSettings(result);
        } catch {
            tavernDrawQuickSettings.value = {
                ...DEFAULT_TAVERN_DRAW_QUICK_SETTINGS,
                provider: tavernDrawStatus.value.provider,
            };
        } finally {
            tavernDrawQuickSettingsLoading.value = false;
        }
        return tavernDrawQuickSettings.value;
    }

    async function updateTavernDrawQuickSettings(patch: Record<string, unknown> = {}): Promise<void> {
        if (!tavernDrawCapsuleVisible.value || tavernDrawQuickSettingsLoading.value) {return;}
        tavernDrawQuickSettingsLoading.value = true;
        try {
            const result = await options.requestHost('xb-tavern:draw-update-quick-settings', { payload: patch });
            tavernDrawQuickSettings.value = normalizeTavernDrawQuickSettings(result);
        } catch (error) {
            options.showToast(`Не удалось сохранить быстрые настройки рисования: ${options.describeError(error)}`, { tone: 'warning', durationMs: 3600 });
        } finally {
            tavernDrawQuickSettingsLoading.value = false;
        }
    }

    function isDrawingMessage(message: TavernMessageRecord) {
        return isActiveDrawJob(drawJobForMessage(message));
    }

    function drawMessageStatusText(message: TavernMessageRecord) {
        return drawJobForMessage(message)?.progressText || '';
    }

    function drawMessageStatusClass(message: TavernMessageRecord) {
        const job = drawJobForMessage(message);
        return job ? `is-${job.statusKind}` : '';
    }

    function canDrawMessage(message: TavernMessageRecord) {
        if (isDrawingMessage(message)) {return true;}
        if (options.isEditingMessage(message) || message.error) {return false;}
        if (!['user', 'assistant'].includes(message.role)) {return false;}
        return !!options.stripTavernImageMarkers(message.content || '');
    }

    function findLatestDrawableAssistantMessage(): TavernMessageRecord | null {
        const messages = [...options.loadedSessionMessages.value].sort((left, right) => right.order - left.order);
        return messages.find((message) => (
            message.sessionId === options.selectedSessionId.value
            && message.role === 'assistant'
            && canDrawMessage(message)
        )) || null;
    }

    function drawSourceTextHash(content = ''): string {
        return options.markdownSignature(options.stripTavernImageMarkers(content));
    }

    function drawMessageTitle(message: TavernMessageRecord) {
        const job = drawJobForMessage(message);
        if (job?.status === 'queued') {
            return drawMessageStatusText(message) || 'Отменить рисование';
        }
        if (job?.status === 'running') {
            return drawMessageStatusText(message) || 'Остановить рисование';
        }
        if (job?.status === 'awaiting-placement') {
            return drawMessageStatusText(message) || 'Отменить ожидание вставки';
        }
        if (!canDrawMessage(message)) {
            return 'К этому сообщению пока нельзя создать иллюстрацию';
        }
        if (tavernDrawStatus.value.enabled && tavernDrawStatus.value.ready) {
            return 'Нарисовать к этому сообщению';
        }
        return 'Нарисовать к этому сообщению';
    }

    async function drawLatestAssistantMessage(): Promise<void> {
        if (!tavernDrawCapsuleVisible.value) {return;}
        const message = latestDrawableAssistantMessage.value;
        if (!message) {
            options.showToast('Нет ответа, к которому можно создать иллюстрацию', { tone: 'info', durationMs: 2200 });
            return;
        }
        if (isDrawingMessage(message)) {
            await drawMessage(message);
            return;
        }
        if (!tavernDrawStatus.value.ready) {
            const status = await refreshTavernDrawStatus();
            if (!status.ready) {
                options.showToast('Модуль рисования инициализируется', { tone: 'info', durationMs: 2200 });
                return;
            }
        }
        await drawMessage(message);
    }

    async function openTavernDrawSettings(): Promise<void> {
        try {
            await options.requestHost('xb-tavern:draw-open-settings', {});
            observeBackgroundTask(refreshTavernDrawStatus(), { source: import.meta.url, operation: "openTavernDrawSettings" });
        } catch (error) {
            options.showToast(`Не удалось открыть настройки рисования: ${options.describeError(error)}`, { tone: 'warning', durationMs: 4200 });
        }
    }

    function cancelJob(jobKey = ''): void {
        const key = String(jobKey || '').trim();
        const job = drawJobs.value[key];
        if (!job || !isActiveDrawJob(job)) {return;}
        if (job.status === 'queued') {
            drawQueue.value = drawQueue.value.filter((item) => item !== key);
            updateQueuedDrawJobStatuses();
            finishDrawJobStatus(key, {
                status: 'cancelled',
                statusKind: 'error',
                progressText: 'Создание иллюстраций отменено',
            }, 1800);
            return;
        }
        if (job.status === 'awaiting-placement') {
            finishDrawJobStatus(key, {
                status: 'cancelled',
                statusKind: 'error',
                progressText: 'Вставка картинки отменена',
            }, 1800);
            observeBackgroundTask(processNextDrawJob(), { source: import.meta.url, operation: "cancelJob" });
            return;
        }
        job.controller?.abort();
        clearCooldownTimer();
        setDrawJob(key, {
            progressText: 'Останавливаем рисование',
            statusKind: 'running',
        });
    }

    function cancelJobsForMessageRange(sessionId = '', fromOrder = 0): void {
        const id = String(sessionId || '').trim();
        const startOrder = Number(fromOrder);
        if (!id || !Number.isFinite(startOrder)) {return;}
        Object.values(drawJobs.value).forEach((job) => {
            if (job.sessionId === id && Number(job.order) >= startOrder) {
                cancelJob(job.key);
            }
        });
    }

    function cancelJobsForSession(sessionId = ''): void {
        const id = String(sessionId || '').trim();
        if (!id) {return;}
        Object.values(drawJobs.value).forEach((job) => {
            if (job.sessionId === id) {
                cancelJob(job.key);
            }
        });
    }

    function abortAllJobs(): void {
        Object.values(drawJobs.value).forEach((job) => {
            if (job.status === 'awaiting-placement') {
                cancelJob(job.key);
            } else {
                job.controller?.abort();
            }
        });
        drawQueue.value = [];
        drawRequestJobKeys.clear();
    }

    function enqueueDrawMessageJob(message: TavernMessageRecord): void {
        const key = options.messageKey(message);
        const now = Date.now();
        drawJobs.value = {
            ...drawJobs.value,
            [key]: {
                key,
                sessionId: message.sessionId,
                order: message.order,
                role: message.role,
                status: 'queued',
                statusKind: 'running',
                progressText: 'В очереди',
                requestId: '',
                sourceTextHash: '',
                queuedAt: now,
                startedAt: 0,
                finishedAt: 0,
                finishId: 0,
            },
        };
        drawQueue.value = [...drawQueue.value.filter((item) => item !== key), key];
        updateQueuedDrawJobStatuses();
        observeBackgroundTask(processNextDrawJob(), { source: import.meta.url, operation: "enqueueDrawMessageJob" });
    }

    async function processNextDrawJob(): Promise<void> {
        if (runningDrawJobKey()) {return;}
        const nextKey = drawQueue.value.find((key) => drawJobs.value[key]?.status === 'queued') || '';
        if (!nextKey) {return;}
        drawQueue.value = drawQueue.value.filter((key) => key !== nextKey);
        updateQueuedDrawJobStatuses();
        await runDrawJob(nextKey);
    }

    async function awaitPlacementFallback(jobKey: string, controller: AbortController): Promise<boolean | null> {
        const current = drawJobs.value[jobKey];
        if (!current || current.status !== 'running' || current.controller !== controller) {return null;}
        const requestId = current.requestId;
        clearCooldownTimer();
        drawRequestJobKeys.delete(requestId);
        setDrawJob(jobKey, {
            status: 'awaiting-placement',
            statusKind: 'running',
            progressText: 'Картинка создана, ждём подтверждения места вставки',
            controller: undefined,
        });
        observeBackgroundTask(processNextDrawJob(), { source: import.meta.url, operation: "awaitPlacementFallback" });
        const accepted = await options.confirmPlacementFallback();
        const latest = drawJobs.value[jobKey];
        if (!latest || latest.status !== 'awaiting-placement' || latest.requestId !== requestId) {return null;}
        return accepted;
    }

    function validateDrawableMessage(message: TavernMessageRecord | null | undefined, job: TavernDrawJob): string {
        if (!message) {return 'Сообщение больше не существует';}
        if (message.sessionId !== job.sessionId || message.order !== job.order || message.role !== job.role) {return 'Сообщение изменилось';}
        if (message.error) {return 'К сообщению с ошибкой нельзя создать иллюстрацию';}
        if (!['user', 'assistant'].includes(message.role)) {return 'К этому сообщению пока нельзя создать иллюстрацию';}
        if (!options.stripTavernImageMarkers(message.content || '')) {return 'Текст сообщения пуст';}
        return '';
    }

    async function runDrawJob(jobKey = ''): Promise<void> {
        const job = drawJobs.value[jobKey];
        if (!job || job.status !== 'queued') {return;}
        const requestId = options.createHostRequestId('draw');
        const controller = new AbortController();
        setDrawJob(jobKey, {
            status: 'running',
            statusKind: 'running',
            progressText: 'Готовим рисование',
            requestId,
            controller,
            startedAt: Date.now(),
        });
        drawRequestJobKeys.set(requestId, jobKey);
        try {
            const currentMessage = await options.getTavernMessage(job.sessionId, job.order);
            const currentError = validateDrawableMessage(currentMessage, job);
            if (currentError) {
                finishDrawJobStatus(jobKey, {
                    status: 'cancelled',
                    statusKind: 'error',
                    progressText: currentError,
                }, 2600);
                return;
            }
            const status = await refreshTavernDrawStatus();
            if (!status.enabled || !status.ready) {
                finishDrawJobStatus(jobKey, {
                    status: 'failed',
                    statusKind: 'error',
                    progressText: 'Включите модуль рисования 小白X',
                }, 3200);
                options.flashMessageAction(currentMessage!, 'draw', false);
                return;
            }
            const cleanText = options.stripTavernImageMarkers(currentMessage!.content || '');
            const sourceTextHash = options.markdownSignature(cleanText);
            setDrawJob(jobKey, { sourceTextHash });
            const resultPayload = await options.requestHost('xb-tavern:draw-generate', {
                payload: {
                    source: 'tavern',
                    // 发送完整原文：placement 的 offset/hash 以含旧 [tavern-image:] 标记的快照为准，
                    // 写入时直接作用于原文，已有插图标记才能保留。
                    text: currentMessage!.content || '',
                    title: options.roleLabel(currentMessage!.role),
                    sessionId: currentMessage!.sessionId,
                    messageOrder: currentMessage!.order,
                    role: currentMessage!.role,
                    characterName: options.selectedSession.value?.characterName || options.effectiveCharacterName.value || '',
                },
            }, { signal: controller.signal, requestId });
            if (controller.signal.aborted) {
                finishDrawJobStatus(jobKey, {
                    status: 'cancelled',
                    statusKind: 'error',
                    progressText: 'Создание иллюстраций отменено',
                }, 1800);
                options.flashMessageAction(currentMessage!, 'draw', false);
                return;
            }
            const latestMessage = await options.getTavernMessage(job.sessionId, job.order);
            const latestError = validateDrawableMessage(latestMessage, job);
            if (latestError) {
                finishDrawJobStatus(jobKey, {
                    status: 'cancelled',
                    statusKind: 'error',
                    progressText: latestError,
                }, 2600);
                options.flashMessageAction(currentMessage!, 'draw', false);
                return;
            }
            if (controller.signal.aborted) {
                finishDrawJobStatus(jobKey, {
                    status: 'cancelled',
                    statusKind: 'error',
                    progressText: 'Создание иллюстраций отменено',
                }, 1800);
                options.flashMessageAction(latestMessage!, 'draw', false);
                return;
            }
            const result = (resultPayload.result || resultPayload) as Record<string, unknown>;
            const images = Array.isArray(result.images) ? result.images : [];
            const success = Number(result.success) || 0;
            const total = Number(result.total) || images.length;
            if (!insertTavernImageMarkersAtTail('', images).inserted) {
                const text = total > 0 && success === 0
                    ? `Задача рисования завершена: все картинки не удались (${total}), картинка не вставлена.`
                    : success > 0
                        ? `Рисование завершено ${success}/${total || success}, но пригодный плейсхолдер картинки не получен.`
                        : 'Задача рисования завершена, но пригодных картинок нет.';
                finishDrawJobStatus(jobKey, {
                    status: 'failed',
                    statusKind: 'error',
                    progressText: text,
                }, 4200);
                options.flashMessageAction(latestMessage!, 'draw', false);
                return;
            }

            let expectedContent = latestMessage!.content || '';
            let insertion: ReturnType<typeof insertTavernImageMarkers>;
            let tailFallbackAccepted = false;
            let insertionAlreadyPresent = false;
            if (drawSourceTextHash(expectedContent) !== sourceTextHash) {
                const placementDecision = await awaitPlacementFallback(jobKey, controller);
                if (placementDecision === null) {return;}
                tailFallbackAccepted = placementDecision;
                if (!tailFallbackAccepted) {
                    finishDrawJobStatus(jobKey, {
                        status: 'cancelled',
                        statusKind: 'error',
                        progressText: 'Текст изменился: картинка создана, но не вставлена',
                    }, 4200);
                    options.flashMessageAction(latestMessage!, 'draw', false);
                    return;
                }
                insertion = insertTavernImageMarkersAtTail(expectedContent, images);
            } else {
                try {
                    insertion = insertTavernImageMarkers(expectedContent, images);
                } catch (error) {
                    if (!(error instanceof ScenePlacementError)) {throw error;}
                    const placementDecision = await awaitPlacementFallback(jobKey, controller);
                    if (placementDecision === null) {return;}
                    tailFallbackAccepted = placementDecision;
                    if (!tailFallbackAccepted) {
                        finishDrawJobStatus(jobKey, {
                            status: 'cancelled',
                            statusKind: 'error',
                            progressText: 'Картинка создана, но не вставлена в текст',
                        }, 4200);
                        options.flashMessageAction(latestMessage!, 'draw', false);
                        return;
                    }
                    insertion = insertTavernImageMarkersAtTail(expectedContent, images);
                }
            }

            if (!insertion.inserted) {
                finishDrawJobStatus(jobKey, {
                    status: 'success',
                    statusKind: 'success',
                    progressText: 'Эта картинка уже есть в тексте',
                }, 2600);
                options.flashMessageAction(latestMessage!, 'draw', true);
                return;
            }

            let updateResult = await options.updateTavernMessageContentIfMatches(
                latestMessage!.sessionId,
                latestMessage!.order,
                expectedContent,
                insertion.content,
            );
            if (updateResult.status === 'conflict') {
                if (!tailFallbackAccepted) {
                    const placementDecision = await awaitPlacementFallback(jobKey, controller);
                    if (placementDecision === null) {return;}
                    tailFallbackAccepted = placementDecision;
                    if (!tailFallbackAccepted) {
                        finishDrawJobStatus(jobKey, {
                            status: 'cancelled',
                            statusKind: 'error',
                            progressText: 'Текст изменился: картинка создана, но не вставлена',
                        }, 4200);
                        options.flashMessageAction(updateResult.message, 'draw', false);
                        return;
                    }
                }
                expectedContent = updateResult.message.content || '';
                insertion = insertTavernImageMarkersAtTail(expectedContent, images);
                insertionAlreadyPresent = insertion.inserted === 0;
                updateResult = insertion.inserted
                    ? await options.updateTavernMessageContentIfMatches(
                        updateResult.message.sessionId,
                        updateResult.message.order,
                        expectedContent,
                        insertion.content,
                    )
                    : { status: 'updated', message: updateResult.message };
            }
            if (updateResult.status !== 'updated') {
                const progressText = updateResult.status === 'missing'
                    ? 'Исходное сообщение удалено: картинка создана, но не вставлена'
                    : 'Текст всё ещё меняется: картинка создана, но не вставлена';
                finishDrawJobStatus(jobKey, {
                    status: 'cancelled',
                    statusKind: 'error',
                    progressText,
                }, 4200);
                if (updateResult.message) {options.flashMessageAction(updateResult.message, 'draw', false);}
                return;
            }
            const updated = updateResult.message;
            if (updated && options.selectedSessionId.value === latestMessage!.sessionId) {
                await options.loadSelectedSessionMessageWindow({ sessionId: latestMessage!.sessionId });
            }
            const allFailed = total > 0 && success === 0;
            const failureText = total > 0 ? `Иллюстрация не удалась: все картинки провалились (${total})` : 'Не удалось создать иллюстрацию';
            finishDrawJobStatus(jobKey, {
                status: allFailed ? 'failed' : 'success',
                statusKind: allFailed ? 'error' : 'success',
                progressText: allFailed
                    ? failureText
                    : insertionAlreadyPresent
                        ? 'Эта картинка уже есть в тексте'
                        : DRAW_COMPLETION_NOTICE_TEXT,
            }, allFailed ? 4200 : 2600);
            options.flashMessageAction(updated || latestMessage!, 'draw', !allFailed && !!updated);
            observeBackgroundTask(options.nextTick(options.enhanceChatMarkdown), { source: import.meta.url, operation: "runDrawJob" });
        } catch (error) {
            const current = await options.getTavernMessage(job.sessionId, job.order).catch((): null => null);
            const text = options.describeError(error);
            if (/abort|已取消|request_aborted/i.test(text)) {
                finishDrawJobStatus(jobKey, {
                    status: 'cancelled',
                    statusKind: 'error',
                    progressText: 'Создание иллюстраций отменено',
                }, 1800);
            } else {
                finishDrawJobStatus(jobKey, {
                    status: 'failed',
                    statusKind: 'error',
                    progressText: `Не удалось создать иллюстрацию: ${text}`,
                }, 4200);
            }
            if (current) {
                options.flashMessageAction(current, 'draw', false);
            }
        } finally {
            drawRequestJobKeys.delete(requestId);
            const current = drawJobs.value[jobKey];
            if (current?.controller === controller) {
                setDrawJob(jobKey, { controller: undefined });
            }
            observeBackgroundTask(processNextDrawJob(), { source: import.meta.url, operation: "runDrawJob" });
        }
    }

    async function drawMessage(message: TavernMessageRecord) {
        const existing = drawJobForMessage(message);
        if (isActiveDrawJob(existing)) {
            cancelJob(existing!.key);
            return;
        }
        if (!canDrawMessage(message)) {
            options.flashMessageAction(message, 'draw', false);
            return;
        }
        enqueueDrawMessageJob(message);
    }

    function handleHostMessage(data: Record<string, unknown>) {
        if (data.type === 'xb-tavern:draw-status-changed') {
            applyTavernDrawStatus(data.payload as Record<string, unknown> || {});
            if (tavernDrawCapsuleVisible.value) {
                observeBackgroundTask(refreshTavernDrawQuickSettings(), { source: import.meta.url, operation: "handleHostMessage" });
            }
            return true;
        }
        if (data.type === 'xb-tavern:draw-progress') {
            const payload = data.payload && typeof data.payload === 'object' ? data.payload as Record<string, unknown> : {};
            const requestId = String(payload.requestId || '').trim();
            const jobKey = drawRequestJobKeys.get(requestId);
            if (jobKey && drawJobs.value[jobKey]) {
                const state = String(payload.state || '');
                if (payload.state === 'cooldown') {
                    startDrawCooldownCountdown(jobKey, payload.data as Record<string, unknown> || {});
                } else {
                    clearCooldownTimer();
                    setDrawJob(jobKey, {
                        statusKind: state === 'success' ? 'success' : 'running',
                        progressText: formatDrawProgress(state, payload.data as Record<string, unknown> || {}),
                    });
                }
            }
            return true;
        }
        return false;
    }

    return {
        canDrawMessage,
        cancelJob,
        cancelJobsForMessageRange,
        cancelJobsForSession,
        abortAllJobs,
        clearCooldownTimer,
        drawLatestAssistantMessage,
        drawMessage,
        drawMessageStatusClass,
        drawMessageStatusText,
        drawMessageTitle,
        handleHostMessage,
        isDrawingMessage,
        openTavernDrawSettings,
        refreshTavernDrawQuickSettings,
        refreshTavernDrawStatus,
        tavernDrawCapsuleIcon,
        tavernDrawCapsuleMainDisabled,
        tavernDrawCapsuleStatusClass,
        tavernDrawCapsuleStatusText,
        tavernDrawCapsuleTitle,
        tavernDrawCapsuleVisible,
        tavernDrawQuickSettings,
        tavernDrawQuickSettingsLoading,
        updateTavernDrawQuickSettings,
    };
}
