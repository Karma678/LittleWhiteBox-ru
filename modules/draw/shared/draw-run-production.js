import { fetchImageBackendJobsStatus } from './backend-image-jobs.js';
import { SERVER_PLUGIN_COPY } from '../../../shared/server-plugin/copy.js';
import { publishDrawRunActivity } from './draw-run-activity.js';
import { prepareDrawingRuntime, isDrawingRuntimeHostCompatible } from './drawing-runtime-client.js';
import { submitDrawRun } from './draw-run-coordinator.js';
import { listActiveSwipeDrawRunMarkers } from './draw-run-markers.js';
import { isPendingDrawRunSubmission, listPendingImageJobs } from './pending-image-jobs.js';
import { isSceneSlotAlive } from './scene-placement.js';
import { hashSceneSource } from './scene-source.js';

export class DrawRunProductionError extends Error {
    constructor(message, code, { cause } = {}) {
        super(message, cause ? { cause } : undefined);
        this.name = 'DrawRunProductionError';
        this.code = code;
    }
}

const DRAW_RUN_PENDING_CODES = new Set([
    'DRAW_RUN_ALREADY_PENDING',
    'DRAW_RUN_IMAGE_JOB_PENDING',
]);
const DRAW_RUN_MAX_IMAGE_ITEMS = 20;

export function isDrawRunPendingError(error) {
    return DRAW_RUN_PENDING_CODES.has(String(error?.code || ''));
}

export function isDrawRunCancelledError(error) {
    return error?.name === 'AbortError'
        || error?.code === 'DRAW_RUN_CANCELLED'
        || error?.message === 'Отменено';
}

function userAbortError() {
    const error = new Error('Отменено');
    error.name = 'AbortError';
    return error;
}

async function runBeforeMarker(task, signal) {
    try {
        return await task();
    } catch (error) {
        if (signal?.aborted) throw userAbortError();
        throw error;
    }
}

function emit(onStateChange, state, data = {}) {
    try {
        onStateChange?.(state, data);
    } catch (error) {
        console.warn('[Draw Run] 生产入口状态提示失败:', error);
    }
}

/**
 * Shared browser boundary for the three production providers. Provider-owned
 * prompt preparation and generation recipes stay injected here; this layer
 * only enforces capability, duplicate-target and reliable-submission rules.
 */
export async function submitProviderDrawRun({
    ctx,
    message,
    messageId,
    provider,
    signal,
    preparePlanner,
    createGenerationRecipe,
    automatic = false,
    getCurrentContext,
    syncActiveSwipe,
    isMessageBeingEdited,
    getHeaders = () => ctx?.getRequestHeaders?.() || {},
    statusLoader = fetchImageBackendJobsStatus,
    runtimePreparer = prepareDrawingRuntime,
    pendingJobsLoader = listPendingImageJobs,
    submit = submitDrawRun,
    onStateChange,
    owner,
    requestSave,
} = {}) {
    const normalizedProvider = String(provider || '').trim();
    if (!ctx || !message || !Number.isSafeInteger(messageId) || messageId < 0) {
        throw new DrawRunProductionError('Текущее сообщение недоступно, фоновое рисование не отправлено.', 'DRAW_RUN_TARGET_INVALID');
    }
    if (!normalizedProvider || typeof preparePlanner !== 'function'
        || typeof createGenerationRecipe !== 'function') {
        throw new TypeError('Draw Run 生产入口缺少 Provider 实现');
    }
    const targetSwipeIndex = Number.isInteger(message.swipe_id) ? message.swipe_id : 0;
    if (!Number.isSafeInteger(targetSwipeIndex) || targetSwipeIndex < 0) {
        throw new DrawRunProductionError('Текущий swipe недоступен, фоновое рисование не отправлено.', 'DRAW_RUN_TARGET_INVALID');
    }
    const targetHash = hashSceneSource(String(message.mes ?? ''));
    const targetLength = String(message.mes ?? '').length;
    // 同一 swipe 的后台任务串行接入，避免重复提交及相互改变规划的正文快照。
    // 完成后再次配图会追加新槽位，不替换既有图片；切换 Provider 也遵守同一入口约束。
    if (listActiveSwipeDrawRunMarkers(message).length > 0) {
        throw new DrawRunProductionError(
            'Для текущей версии этого сообщения уже есть фоновая задача рисования. Дождитесь её завершения или сначала отмените её.',
            'DRAW_RUN_ALREADY_PENDING',
        );
    }
    if (typeof pendingJobsLoader !== 'function') {
        throw new TypeError('Draw Run 生产入口缺少后台图片日志读取器');
    }
    let pendingJobs;
    try {
        pendingJobs = await pendingJobsLoader();
    } catch (error) {
        throw new DrawRunProductionError(
            'Сейчас не удалось проверить, есть ли у этого сообщения активная фоновая задача рисования. Повторите попытку позже.',
            'DRAW_RUN_IMAGE_JOURNAL_UNAVAILABLE',
            { cause: error },
        );
    }
    const activeText = String(message.mes ?? '');
    const hasLiveImageJob = (Array.isArray(pendingJobs) ? pendingJobs : []).some(record => (
        isPendingDrawRunSubmission(record, { owner, messageId, messageDate: message.send_date ?? null, swipeIndex: targetSwipeIndex })
        || record?.delivery?.mode === 'slots'
        && Array.isArray(record.items)
        && record.items.some(item => isSceneSlotAlive(activeText, item?.slotId))
    ));
    if (hasLiveImageJob) {
        throw new DrawRunProductionError(
            'Для текущей версии этого сообщения всё ещё выполняется фоновая задача рисования. Дождитесь её завершения и создайте иллюстрацию заново.',
            'DRAW_RUN_IMAGE_JOB_PENDING',
        );
    }

    emit(onStateChange, 'submitting', { label: 'Отправка в фон' });
    const status = await runBeforeMarker(() => statusLoader({ getHeaders, signal }), signal);
    if (signal?.aborted) {
        const error = new Error('Отменено');
        error.name = 'AbortError';
        throw error;
    }
    if (status?.ready !== true) {
        throw new DrawRunProductionError(
            `Сервис фонового рисования недоступен. ${SERVER_PLUGIN_COPY.install} Можно также выключить «Фоновые задачи» и работать через браузер.`,
            'DRAW_RUN_BACKEND_UNAVAILABLE',
        );
    }
    if (!isDrawingRuntimeHostCompatible(status)) {
        throw new DrawRunProductionError(
            'Завершите это одно обновление серверного плагина, дальше функции рисования будут обновляться вместе с расширением.' + SERVER_PLUGIN_COPY.update,
            'DRAW_RUN_BACKEND_OUTDATED',
        );
    }
    const runtimeHeaders = await runBeforeMarker(() => runtimePreparer({ getHeaders, signal }), signal);

    const prepared = await runBeforeMarker(
        () => preparePlanner({ maxPlanImages: DRAW_RUN_MAX_IMAGE_ITEMS }),
        signal,
    );
    if (signal?.aborted) {
        const error = new Error('Отменено');
        error.name = 'AbortError';
        throw error;
    }
    const generationRecipe = createGenerationRecipe(prepared);
    let result;
    try {
        result = await submit({
            ctx,
            getCurrentContext,
            message,
            messageId,
            targetSwipeIndex,
            targetHash,
            targetLength,
            owner,
            requestSave,
            prepared,
            imageProvider: normalizedProvider,
            generationRecipe,
            runtimeHeaders,
            automatic,
            syncActiveSwipe,
            isMessageBeingEdited,
            signal,
            onStateChange,
        });
    } catch (error) {
        // 请求结果不确定时由同一任务日志继续查询，不能重新购买。
        if (error?.uncertain === true) {
            publishDrawRunActivity({
                provider: normalizedProvider,
                chatId: String(ctx?.chatId || ''),
                messageId,
                swipeIndex: targetSwipeIndex,
                phase: 'uncertain',
                wakeRecovery: true,
            });
        }
        throw error;
    }
    publishDrawRunActivity({
        provider: normalizedProvider,
        chatId: String(ctx?.chatId || ''),
        messageId,
        swipeIndex: targetSwipeIndex,
        phase: result.status,
        runId: result.runId,
        wakeRecovery: result.status === 'accepted' || result.status === 'uncertain',
    });
    return result;
}
