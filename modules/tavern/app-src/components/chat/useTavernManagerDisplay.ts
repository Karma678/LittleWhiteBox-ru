import { computed, ref, type Ref } from 'vue';
import type { TavernManagerRunRecord } from '../../../shared/session-db';
import { isTavernManagerRunActive as isPersistedManagerRunActive } from '../../../shared/manager-run-liveness';

interface TavernManagerDisplayOptions {
    managerRuns: Ref<TavernManagerRunRecord[]>;
    visibleRunLimit: number;
}

export interface TavernManagerToolTraceDisplayItem {
    displayKey: string;
    id: string;
    round: number;
    name: string;
    status: string;
    ok: boolean;
    args: string;
    path: string;
    summary: string;
    error: string;
    preface: string;
    thoughts: Array<{ label?: string; text?: string }>;
    elapsedLabel: string;
}

function normalizeTraceThoughts(value: unknown): Array<{ label?: string; text?: string }> {
    const source = Array.isArray(value) ? value : [];
    return source
        .map((thought, index) => {
            const record = thought && typeof thought === 'object' ? thought as Record<string, unknown> : {};
            return {
                label: String(record.label || `Мысль ${index + 1}`).trim() || `Мысль ${index + 1}`,
                text: String(record.text || '').trim(),
            };
        })
        .filter((thought) => thought.text);
}

export function useTavernManagerDisplay(options: TavernManagerDisplayOptions) {
    const managerStatusClock = ref(Date.now());
    const maintenanceRuns = computed(() => options.managerRuns.value.filter((run) => (
        ['accepted_turn', 'after_turn'].includes(String(run.trigger || ''))
    )));
    const latestManagerRun = computed(() => maintenanceRuns.value[0] || null);
    const currentManagerWorkRun = computed(() => {
        const active = maintenanceRuns.value
            .filter((run) => isManagerRunActive(run))
            .sort((left, right) => {
                if (left.status !== right.status) {return left.status === 'running' ? -1 : 1;}
                return Number(left.assistantOrder) - Number(right.assistantOrder)
                    || Number(left.createdAt) - Number(right.createdAt);
            });
        return active[0] || latestManagerRun.value;
    });
    const archivedManagerRuns = computed(() => {
        const currentId = String(currentManagerWorkRun.value?.id || '');
        return maintenanceRuns.value
            .filter((run) => String(run.id || '') !== currentId)
            .slice(0, options.visibleRunLimit);
    });
    const hiddenManagerRunCount = computed(() => {
        const currentCount = currentManagerWorkRun.value ? 1 : 0;
        return Math.max(0, maintenanceRuns.value.length - currentCount - archivedManagerRuns.value.length);
    });
    const managerBusy = computed(() => maintenanceRuns.value.some((run) => isManagerRunActive(run)));
    function formatDurationAgo(timestamp = 0) {
        const elapsed = Math.max(0, managerStatusClock.value - Number(timestamp || 0));
        if (!timestamp || elapsed < 3000) {return 'Только что';}
        return formatElapsedDuration(elapsed);
    }

    function formatElapsedDuration(elapsed = 0) {
        const seconds = Math.floor(elapsed / 1000);
        if (seconds < 60) {return `${seconds} с назад`;}
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) {return `${minutes} мин назад`;}
        return `${Math.floor(minutes / 60)} ч назад`;
    }

    function formatRunningDuration(timestamp = 0) {
        const elapsed = Math.max(0, managerStatusClock.value - Number(timestamp || 0));
        if (!timestamp || elapsed < 3000) {return 'Только началось';}
        return formatElapsedDuration(elapsed).replace(/前$/, '');
    }

    function isManagerRunActive(run: TavernManagerRunRecord) {
        return isPersistedManagerRunActive(run, managerStatusClock.value);
    }

    function managerRunDisplayStatus(run: TavernManagerRunRecord) {
        const status = String(run.status || '');
        return status === 'running' && !isManagerRunActive(run) ? 'interrupted' : status;
    }

    function managerStatusLabel(runOrStatus: TavernManagerRunRecord | string = '') {
        const status = typeof runOrStatus === 'string'
            ? runOrStatus
            : managerRunDisplayStatus(runOrStatus);
        const labels: Record<string, string> = {
            queued: 'В очереди',
            running: 'Выполняется',
            interrupted: 'Обслуживание прервано',
            completed: 'Готово',
            failed: 'Сбой',
            cancelled: 'Отменено',
            superseded: 'Отменено',
        };
        return labels[status] || status || 'Неизвестно';
    }

    function managerRunTone(runOrStatus: TavernManagerRunRecord | string = '') {
        const status = typeof runOrStatus === 'string' ? runOrStatus : managerRunDisplayStatus(runOrStatus);
        if (status === 'interrupted') {return 'danger';}
        if (typeof runOrStatus !== 'string' && status === 'running') {
            const updatedAt = Number(runOrStatus.updatedAt) || Number(runOrStatus.createdAt) || 0;
            const silentMs = Math.max(0, managerStatusClock.value - updatedAt);
            if (silentMs > 30000) {return 'danger';}
            if (silentMs > 9000) {return 'warn';}
        }
        if (status === 'failed') {return 'danger';}
        if (['cancelled', 'superseded'].includes(status)) {return 'muted';}
        if (['queued', 'running'].includes(status)) {return 'active';}
        if (status === 'completed') {return 'done';}
        return 'neutral';
    }

    function formatRunModelLine(run: TavernManagerRunRecord) {
        const status = managerRunDisplayStatus(run);
        if (status === 'queued') {return 'Ожидание фоновой модели';}
        if (status === 'running') {return 'Фоновая модель выполняется';}
        if (status === 'interrupted') {return 'Фоновое обслуживание прервано';}
        const provider = String(run.provider || '').trim();
        const model = String(run.model || '').trim();
        return [provider, model].filter(Boolean).join(' / ') || 'Модель не записана';
    }

    function formatRunActivityLine(run: TavernManagerRunRecord) {
        const status = managerRunDisplayStatus(run);
        const updatedAt = Number(run.updatedAt) || Number(run.createdAt) || 0;
        if (status === 'queued') {
            return `Ждёт запуска · создано ${formatDurationAgo(run.createdAt)}`;
        }
        if (status === 'running') {
            const silentMs = Math.max(0, managerStatusClock.value - updatedAt);
            const runningFor = formatRunningDuration(run.createdAt);
            if (silentMs <= 9000) {return `Активно · работает ${runningFor} · ждём ответа API/инструментов`;}
            if (silentMs <= 30000) {return `В ожидании · работает ${runningFor} · последний сигнал ${formatDurationAgo(updatedAt)}`;}
            return `Возможно, зависло · работает ${runningFor} · нет сигнала ${formatDurationAgo(updatedAt)}`;
        }
        if (status === 'interrupted') {
            return `Обслуживание прервано · работает ${formatRunningDuration(run.createdAt)} · нет сигнала ${formatDurationAgo(updatedAt)}`;
        }
        if (['completed', 'failed', 'cancelled', 'superseded'].includes(status)) {
            return `Завершено · ${formatDurationAgo(updatedAt)}`;
        }
        return updatedAt ? `Последнее обновление ${formatDurationAgo(updatedAt)}` : '';
    }

    function formatRunIssueLine(run: TavernManagerRunRecord) {
        const error = String(run.error || '').trim();
        const labels: Record<string, string> = {
            manager_memory_tool_required: 'В этом ходе не выполнено обязательное обслуживание памяти, поэтому результат не принят.',
            manager_aborted: 'Фоновая работа остановлена, поэтому результат не принят.',
            manager_source_messages_changed: 'Исходное сообщение устарело, поэтому результат не принят.',
            manager_epoch_expired: 'Фоновая работа устарела, поэтому результат не принят.',
            manager_worker_interrupted: 'Фоновая страница прервана: незавершённые записи отозваны, задача поставлена в очередь заново.',
        };
        if (/工具轮次达到上限/.test(error)) {return `Причина: ${error}. Результат не принят.`;}
        if (error.startsWith('manager_accepted_snapshot_failed:')) {
            return 'Причина: результат обслуживания не удалось безопасно записать в снимок сюжета; записи этого хода отозваны.';
        }
        if (error && labels[error]) {return `Причина: ${labels[error]}`;}
        if (error) {return `Причина: ${error}`;}
        return '';
    }

    function formatRunInputLine(run: TavernManagerRunRecord) {
        const assistantOrder = Number(run.assistantOrder);
        const userOrder = Number(run.userOrder);
        const roleTurn = Number.isInteger(assistantOrder) && assistantOrder >= 0
            ? `Сообщение ${assistantOrder}`
            : `Обслуживание № ${Math.max(0, Number(run.turn) || 0)}`;
        const source = Number.isInteger(userOrder) && userOrder >= 0 && Number.isInteger(assistantOrder) && assistantOrder >= 0
            ? `Оригинал: сообщения ${userOrder}-${assistantOrder}`
            : '';
        const trigger = ['accepted_turn', 'after_turn'].includes(run.trigger) ? 'Обслуживание принятого хода' : String(run.trigger || '');
        return [roleTurn, source, trigger].filter(Boolean).join(' · ');
    }

    function formatRunMemoryLine(run: TavernManagerRunRecord) {
        const files = Array.isArray(run.changedFiles) ? run.changedFiles : [];
        const status = managerRunDisplayStatus(run);
        if (status === 'queued') {return 'Память: ждёт запуска';}
        if (status === 'running') {return 'Память: обработка';}
        if (status === 'interrupted') {return 'Память: обслуживание прервано, ждём восстановления или отката';}
        if (status === 'failed') {return files.length ? `Память: записано файлов: ${files.length}, но этот ход завершился ошибкой` : 'Память: не завершено';}
        if (['cancelled', 'superseded'].includes(status)) {return 'Память: остановлено, результат хода не принят';}
        if (!files.length) {return 'Память: файлы не записаны';}
        return `Память: обновлено файлов: ${files.length}`;
    }

    function formatRunMapLine(run: TavernManagerRunRecord) {
        const states = Array.isArray(run.changedStates) ? run.changedStates : [];
        const status = managerRunDisplayStatus(run);
        if (status === 'queued') {return 'Карта: ждёт запуска';}
        if (status === 'running') {return 'Карта: проверка пространственных изменений в этом ходе';}
        if (status === 'interrupted') {return 'Карта: обслуживание прервано, ждём восстановления или отката';}
        if (status === 'failed') {return states.length ? `Карта: записано состояний: ${states.length}, но этот ход завершился ошибкой` : 'Карта: не завершено';}
        if (['cancelled', 'superseded'].includes(status)) {return 'Карта: остановлено, результат хода не принят';}
        if (states.length) {return `Карта: обновлено состояний: ${states.length}`;}
        return 'Карта: явных пространственных изменений нет, не обновлено';
    }

    function toolTraceSummary(value: unknown, run?: TavernManagerRunRecord) {
        if (!value) {return '';}
        const interrupted = !!run && managerRunDisplayStatus(run) === 'interrupted';
        if (Array.isArray(value)) {
            const failed = value.filter((item) => item && typeof item === 'object' && (item as { ok?: unknown }).ok === false).length;
            const running = value.filter((item) => item && typeof item === 'object' && String((item as { status?: unknown }).status || '') === 'running').length;
            if (interrupted && running) {return `Вызовов инструментов: ${value.length} · обслуживание прервано`;}
            if (running) {return `Вызовов инструментов: ${value.length} · выполняется: ${running}`;}
            return failed ? `Вызовов инструментов: ${value.length} · ошибок: ${failed}` : `Вызовов инструментов: ${value.length} · все успешны`;
        }
        if (typeof value === 'object') {
            const record = value as Record<string, unknown>;
            const total = Math.max(0, Math.floor(Number(record.total) || 0));
            if (total) {
                const running = Math.max(0, Math.floor(Number(record.running) || 0));
                const failed = Math.max(0, Math.floor(Number(record.failed) || 0));
                if (interrupted && running) {return `Вызовов инструментов: ${total} · обслуживание прервано`;}
                if (running) {return `Вызовов инструментов: ${total} · выполняется: ${running}`;}
                return failed ? `Вызовов инструментов: ${total} · ошибок: ${failed}` : `Вызовов инструментов: ${total} · все успешны`;
            }
            const counts = ['calls', 'toolCalls', 'steps', 'trace']
                .map((key) => Array.isArray(record[key]) ? (record[key] as unknown[]).length : 0)
                .filter((count) => count > 0);
            if (counts.length) {return `Вызовов инструментов: ${Math.max(...counts)}`;}
            const keys = Object.keys(record).length;
            return keys ? `Записей инструментов: ${keys}${interrupted ? ' · обслуживание прервано' : ''}` : '';
        }
        return 'Есть записи инструментов';
    }

    function managerToolTraceItems(value: unknown): TavernManagerToolTraceDisplayItem[] {
        if (!Array.isArray(value)) {return [];}
        const seenPrefaces = new Set<string>();
        const seenThoughts = new Set<string>();
        return value
            .map((item, index) => {
                const record = item && typeof item === 'object' ? item as Record<string, unknown> : {};
                const name = String(record.name || 'Инструмент').trim() || 'Инструмент';
                const status = String(record.status || '').trim();
                const ok = record.ok !== false;
                const elapsedMs = Math.max(0, Number(record.elapsedMs) || (
                    Number(record.startedAt) && Number(record.finishedAt)
                        ? Number(record.finishedAt) - Number(record.startedAt)
                        : 0
                ));
                const round = Math.max(1, Number(record.round) || 1);
                const rawPreface = String(record.preface || '').trim();
                const prefaceKey = `${round}\n${rawPreface}`;
                const preface = rawPreface && !seenPrefaces.has(prefaceKey) ? rawPreface : '';
                if (rawPreface) {seenPrefaces.add(prefaceKey);}
                const rawThoughts = normalizeTraceThoughts(record.thoughts);
                const thoughtsKey = `${round}\n${JSON.stringify(rawThoughts)}`;
                const thoughts = rawThoughts.length && !seenThoughts.has(thoughtsKey) ? rawThoughts : [];
                if (rawThoughts.length) {seenThoughts.add(thoughtsKey);}
                const id = String(record.id || '');
                return {
                    displayKey: String(record.displayKey || `manager-tool:${round}:${index + 1}:${id || 'missing-id'}`),
                    id,
                    round,
                    name,
                    status,
                    ok,
                    args: String(record.args || '').trim(),
                    path: String(record.path || '').trim(),
                    summary: String(record.summary || record.error || '').trim(),
                    error: String(record.error || '').trim(),
                    preface,
                    thoughts,
                    elapsedLabel: elapsedMs ? `${(elapsedMs / 1000).toFixed(1)}s` : '',
                };
            });
    }

    function managerToolStatusLabel(item: { status?: string; ok?: boolean }, run?: TavernManagerRunRecord) {
        if (run && managerRunDisplayStatus(run) === 'interrupted' && item.status === 'running') {return 'Прервано';}
        if (item.status === 'running') {return 'Выполняется';}
        if (item.ok === false) {return 'Сбой';}
        return 'Получено';
    }

    function managerToolTone(item: { status?: string; ok?: boolean }, run?: TavernManagerRunRecord) {
        if (run && managerRunDisplayStatus(run) === 'interrupted' && item.status === 'running') {return 'is-error';}
        if (item.status === 'running') {return 'is-running';}
        if (item.ok === false) {return 'is-error';}
        return 'is-resolved';
    }

    return {
        archivedManagerRuns,
        currentManagerWorkRun,
        formatRunActivityLine,
        formatRunIssueLine,
        formatRunInputLine,
        formatRunMapLine,
        formatRunMemoryLine,
        formatRunModelLine,
        hiddenManagerRunCount,
        isManagerRunActive,
        managerBusy,
        managerRunDisplayStatus,
        managerRunTone,
        managerStatusClock,
        managerStatusLabel,
        managerToolStatusLabel,
        managerToolTone,
        managerToolTraceItems,
        toolTraceSummary,
    };
}
