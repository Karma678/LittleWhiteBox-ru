// The only source of the compact, user-visible stage names.
export const REPLY_PROGRESS_COPY = Object.freeze({
    message: 'Обработка события сообщения',
    context: 'Ожидание обработки',
    waiting: 'Ожидание ответа',
    interceptor: 'Обработка плагинов 小白X',
    recall: 'Обработка памяти 小白X',
});

export const REPLY_PROGRESS_ERRORS = Object.freeze({
    observe: '[Отслеживание генерации] наблюдение не удалось, это напоминание остановлено',
    cleanup: '[Отслеживание генерации] не удалось убрать напоминание',
});

const HANDLERS = Object.freeze({
    draw: 'Проверка рисования 小白X',
    xiaobai_os_shop_effects: 'Обработка магазина 小白X',
    xiaobai_os_map_context: 'Обработка карты 小白X',
    xiaobai_os_tasks_context: 'Обработка задач 小白X',
    xiaobai_os_world_context: 'Обработка мира 小白X',
    xiaobai_os_dice_encounter: 'Обработка кубиков 小白X',
    xiaobai_os_dice: 'Обработка кубиков 小白X',
});

const RECALL_STAGES = Object.freeze({
    prepare: 'Подготовка выборки 小白X',
    tokenizer: 'Подготовка разбиения на слова 小白X',
    'source-boundary': 'Чтение границ текста 小白X',
    'query-build': 'Построение запроса 小白X',
    'round1-embed': 'Вектор запроса 小白X',
    'round2-embed': 'Вектор подсказок 小白X',
    'runtime-load': 'Подготовка поиска 小白X',
    'worker-start': 'Запуск потока 小白X',
    'worker-load': 'Загрузка в фоне 小白X',
    'main-load': 'Загрузка в основном потоке 小白X',
    'worker-retrieval': 'Поиск в фоне 小白X',
    'main-retrieval': 'Поиск в основном потоке 小白X',
    'index-build': 'Построение индекса 小白X',
    'index-update': 'Обновление индекса 小白X',
    'index-wait': 'Ожидание индекса 小白X',
    'round1-retrieval': 'Векторный поиск 小白X',
    'round2-retrieval': 'Векторный поиск 小白X',
    'lexical-search': 'Лексический поиск 小白X',
    'floor-evidence': 'Отбор свидетельств 小白X',
    'direct-evidence': 'Извлечение свидетельств 小白X',
    diffusion: 'Расширение памяти 小白X',
    'event-rerank': 'Точная переранжировка памяти 小白X',
    'prompt-assembly': 'Сборка памяти 小白X',
    'prompt-ready': 'Отправка памяти 小白X',
    reuse: 'Повторное использование памяти 小白X',
    'canonical-summary': 'Сборка сводки 小白X',
});

export function interceptorLabel(id) {
    return HANDLERS[id] || REPLY_PROGRESS_COPY.interceptor;
}

export function recallLabel(stage) {
    return RECALL_STAGES[stage] || REPLY_PROGRESS_COPY.recall;
}

export function replyProgressLabel({ phase, detail }) {
    if (phase === 'interceptor') return interceptorLabel(detail);
    if (phase === 'recall') return recallLabel(detail);
    return REPLY_PROGRESS_COPY[phase];
}

export function formatReplyProgress(label, elapsedMs) {
    const seconds = Math.floor(Math.max(0, elapsedMs) / 1000);
    const duration = seconds < 1000 ? `${seconds} с`
        : seconds < 360000 ? `${Math.floor(seconds / 60)} мин`
            : `${Math.min(999, Math.floor(seconds / 3600))} ч`;
    return `${label}·${duration}`;
}
