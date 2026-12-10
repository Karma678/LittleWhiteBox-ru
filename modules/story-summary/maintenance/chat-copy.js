import { MEMORY_COPY, MEMORY_SAVE_ERRORS, MEMORY_RESULT_COPY } from './copy.js';
import { agentErrorGuidance } from '../../agent-core/runtime/error-guidance.js';

export const MEMORY_CHAT_COPY = Object.freeze({
    entry: 'Чат с ассистентом', title: 'Ассистент сводки', close: 'Закрыть ассистента', back: 'Назад к журналу обслуживания',
    user: 'Вы', assistant: 'Ассистент', previousAnswer: 'Предыдущий ответ', input: 'Напишите ассистенту сводки…', send: 'Отправить', stop: 'Остановить текущий ответ',
    regenerate: 'Повторить последний запрос', regenerateHint: 'Обработать заново из текущего состояния, не откатывая сохранённые правки.',
    clear: 'Очистить диалог', clearTitle: 'Очистить диалог с ассистентом?', clearRunningTitle: 'Остановить и очистить диалог?',
    clearDetail: 'Очищаются только ручной диалог и ввод; сохранённые правки памяти и журнал обслуживания не затрагиваются.',
    clearRunningDetail: 'Текущая ручная задача остановится; уже сохранённые правки останутся.', clearRunning: 'Остановить и очистить', cancel: 'Отмена',
    empty: 'Можно просто спросить меня или поручить мне работу с памятью.',
    emptyHint: 'Например: почему обслуживание остановилось? Продолжи необработанную часть.',
    lifetime: 'Закрытие окна не теряет диалог; при переключении или перезагрузке чата он очищается. Сохранённые правки памяти не затрагиваются.',
    loading: 'Чтение текущего состояния…', unavailable: 'Текущий чат ещё не готов.', latest: 'К последним ↓',
    older: 'Более ранний диалог', newer: 'Более новый диалог', historyPage: (from, to, total) => `${from}–${to} / ${total} обм.`,
    busy: 'Ассистент ещё обрабатывает предыдущее сообщение — дождитесь завершения или остановите.',
    queue: 'Ожидание завершения текущего автообслуживания', waiting: 'Ожидание остановки предыдущего раунда', takeover: 'Остановить автообслуживание и обработать это сообщение сейчас',
    automatic: 'Автообслуживание выполняется', automaticQueued: 'Автообслуживание в очереди',
    phases: MEMORY_COPY.actions,
    statuses: { queued: 'Ожидание обработки', running: 'Обрабатывается', completed: 'Отвечено', failed: 'Раунд не завершён', cancelled: 'Остановлено', unconfirmed: 'Результат сохранения не подтверждён', ...MEMORY_RESULT_COPY },
    saved: MEMORY_COPY.saved, staged: MEMORY_COPY.staged,
    tools: count => `Ход работы · вызовов инструментов: ${count}`, toolsShown: count => `Показать последние: ${count}`,
    toolNames: { ReadMemory: 'Чтение памяти', ReadSource: 'Чтение оригинала', SearchSource: 'Поиск по оригиналу', EditMemory: 'Правка памяти', SetRelationGraphVisibility: 'Настройка персонажей графа связей', CompleteMaintenance: 'Запись прогресса обслуживания', ReadMaintenance: 'Просмотр журнала обслуживания', RecoverMaintenanceSave: 'Проверка сохранения' },
    toolStatuses: { running: 'Выполняется', pending: 'В очереди', staged: 'Подготовлено в этом раунде', completed: 'Готово', success: 'Готово', saved: 'Сохранено', confirmed: 'Сохранение подтверждено', not_saved: 'Не сохранено', unknown: 'Ждёт проверки', unchanged: 'Правки не нужны', failed: 'Сбой', error: 'Сбой', needs_fix: 'Нужна правка', not_executed: 'Не выполнено', cancelled: 'Остановлено', unconfirmed: 'Сохранение ждёт подтверждения' },
    errorHeading: 'Причина незавершения', errorCode: 'Код ошибки', errorStage: 'Этап', errorMessage: 'Подробная причина',
    context: 'Использование контекста', contextEmpty: 'Расход ввода этого раунда будет посчитан перед отправкой.', contextEstimated: 'ок.',
    contextLoading: 'Оценка контекста…', contextUnavailable: 'Пока оценить нельзя; при отправке будет проверено заново.',
    contextSections: { rules: 'Правила и инструменты', history: 'История ручного диалога', material: 'Материалы раунда и результаты инструментов' },
    contextTrigger: tokens => `Контекст автоматически уплотняется при достижении ${tokens}.`,
    contextTotal: (used, limit, estimated) => `${estimated ? 'ок. ' : ''}${used} / ${limit}`,
    summaryBoundary: floor => `Суммировано до сообщения №${floor}`, noBoundary: 'Для обслуживания пока нет сводки',
});

export function memoryChatErrorText(error) {
    if (!error) return '';
    const guidance = agentErrorGuidance(error);
    if (guidance) return guidance;
    if (typeof error === 'string') return MEMORY_SAVE_ERRORS[error] || error;
    if (MEMORY_SAVE_ERRORS[error.code]) return MEMORY_SAVE_ERRORS[error.code];
    const explanation = error.code === 'memory_chat_busy' ? MEMORY_CHAT_COPY.busy
        : error.code === 'invalid_history' ? MEMORY_COPY.states.history_invalid : MEMORY_COPY.errors[error.code];
    return [explanation, error.message !== explanation && error.message, error.stage && `${MEMORY_CHAT_COPY.errorStage}：${error.stage}`,
        error.code && `${MEMORY_CHAT_COPY.errorCode}：${error.code}`].filter(Boolean).join('\n');
}
