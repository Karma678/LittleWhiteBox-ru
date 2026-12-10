import { MEMORY_DATA_COPY } from '../data/memory-copy.js';
import { SUMMARY_FEEDBACK_COPY } from '../feedback-copy.js';

export const MEMORY_RESULT_COPY = Object.freeze({
    superseded: 'Результаты этого раза устарели; можно продолжить с текущим содержимым.',
    partially_superseded: 'Часть результатов устарела; остальные правки и действительный прогресс сохранены.',
});

export const MEMORY_SAVE_ERRORS = Object.freeze({
    memory_refresh_failed: 'Правки сохранены, но интерфейс не обновился вовремя.',
    metadata_save_unconfirmed: 'Результат сохранения не подтверждён; можно попросить ассистента проверить.',
    metadata_unconfirmed: 'Одна правка ждёт проверки — запись пока приостановлена.',
    metadata_not_saved: 'Правки этого раза не сохранены; ассистент может продолжить выяснение причины.',
    metadata_source_changed: MEMORY_DATA_COPY.sourceChanged,
    metadata_save_conflict: 'При сохранении обнаружены посторонние изменения — сначала проверьте текущее содержимое.',
    metadata_saving: 'Сохранение, подождите.',
    metadata_target_unavailable: 'Файл текущего чата ещё не готов, сохранить пока нельзя.',
});

const RESUME_NEXT_SUMMARY = 'Оставшийся диапазон будет обработан после следующей сводки.';

export const MEMORY_COPY = Object.freeze({
    tab: 'Ассистент', toggle: 'Автообслуживание памяти', scope: 'Все чаты',
    behavior: 'После сохранения память будет автоматически проверяться и исправляться начиная со следующей сводки.',
    apiHeading: 'Agent API',
    api: 'Используется общий Agent API; его можно настроить в любом месте модуля Agent, например в «Agent API» в 小白 OS. Если уже настроено, повторять не нужно.',
    heading: 'Журнал обслуживания', cancel: 'Остановить (завершённая часть сохранится)', repair: 'Повторить дополнение поиска', more: 'Более ранние записи',
    repairHint: 'Проверить и дополнить все недостающие поисковые данные текущего чата; успешная часть сохраняется, обслуживание ИИ заново не запускается. Может вызывать Embedding API и стоить денег; повтор запроса с неподтверждённым результатом может списать средства ещё раз.',
    empty: 'Записей обслуживания пока нет', emptyEnabled: 'После следующей сводки результаты обслуживания появятся здесь.',
    emptyDisabled: 'Автообслуживание не включено.', loading: 'Чтение…',
    settingsSave: 'Сохранить настройки', settingsClose: 'Закрыть',
    settingsSaved: 'Настройки сохранены', settingsFailed: 'Настройки не сохранены',
    before: 'До правки', after: 'После правки', evidence: 'Показать оригинал', absent: 'Удалены', notSet: 'Не записано',
    retired: { source_changed: 'Оригинал позже был изменён; результат обслуживания этого якоря больше не используется.',
        anchors_cleared: 'Якорь позже был очищен; эта запись только для просмотра.' },
    summary: 'Основная сводка', anchors: 'Якоря', merges: 'Объединение событий', missing: 'Якоря не готовы', noChanges: 'В этот раз правок нет', coverage: 'Охват проверки', related: 'Связанная память',
    saved: count => `Сохранено правок: ${count}`, staged: count => `В этом раунде подготовлено правок: ${count}; ждут сохранения`,
    progress: ({ action, saved, staged }) => [MEMORY_COPY.actions[action], saved ? MEMORY_COPY.saved(saved) : '',
        staged ? MEMORY_COPY.staged(staged) : ''].filter(Boolean).join(' · '),
    actions: { thinking: 'Упорядочиваю память', reading: 'Изучаю материалы', editing: 'Готовлю правки', saving: 'Сохраняю', checking_save: 'Проверяю результат сохранения', compacting: 'Уплотняю контекст' },
    completedRanges: 'Выполнено', pendingRanges: 'Ждёт обслуживания', noRanges: 'Нет', resume: RESUME_NEXT_SUMMARY,
    rangeCount: (label, count) => `${label}: ${count} сообщ.`, rangeDetails: 'Диапазон сообщений',
    ranges: ranges => ranges.map(range => MEMORY_COPY.sourceRange(range.from, range.to)).join('、') || MEMORY_COPY.noRanges,
    boundary: floor => `До сообщения №${floor} включительно`, floor: floor => `Сообщение №${floor}`,
    count: (label, count) => `${label} ${count}`,
    moreChanges: count => `Ещё правок: ${count}`,
    operation: { edit: 'Исправить', delete: 'Убрать', merge: 'Объединить' },
    operationTitle: (action, category, title) => `${action}${category} · ${title}`,
    changesHeading: 'Детали исправлений', allChanges: 'Все',
    previousPage: 'Назад', nextPage: 'Далее', latestPage: 'Последние',
    pagePosition: (page, pages) => `${page} / ${pages}`,
    floorLookup: 'Сообщение якоря', locateFloor: 'Перейти', floorNotFound: 'В этом раунде у этого сообщения нет правок якорей.',
    report: 'Отчёт ИИ', expandReport: 'Развернуть текст', collapseReport: 'Свернуть текст',
    fields: { title: 'События', timeLabel: 'Время', summary: 'Ход', participants: 'Персонажи', causedBy: 'Причины', memoryRole: 'Тип',
        s: 'Персонажи', p: 'Свойство', o: 'Содержимое', since: 'Начальное сообщение', retracted: 'Статус записи', trend: 'Связи', _isState: 'Ключевой факт',
        name: 'Название', trajectory: 'Изменение', progress: 'Прогресс', moments: 'Ключевые моменты', text: 'Содержимое', weight: 'Важность',
        from: 'Обращение', to: 'Персонаж', evidence: 'Основание', semantic: 'Что тогда произошло', where: 'Место', edges: 'Персонажи и действия' },
    yes: 'Да', no: 'Нет', retained: 'Оставлено', retracted: 'Отозвано',
    sourceRange: (start, end) => start === end ? `Сообщение №${start}` : `Сообщения №${start}–${end}`,
    relation: edge => `${edge.s} · ${edge.r} · ${edge.t}`,
    source: { heading: 'Оригинал', close: 'К результатам', previous: 'Предыдущее сообщение', next: 'Следующее сообщение', more: 'Продолжить чтение', retry: 'Повторить',
        note: 'Показан оригинал текущего чата; если его позже редактировали, содержимое может отличаться от времени обслуживания.',
        loading: 'Чтение оригинала…', unavailable: 'Этот фрагмент оригинала больше недоступен: возможно, он удалён или запись обслуживания отменена.',
        roles: { user: 'Пользователь', assistant: 'Персонаж', system: 'Система' } },
    collections: { events: 'События', facts: 'Постоянные факты', characters: 'Персонажи', arcs: 'Арки', keywords: 'Ключевые слова', characterAliases: 'Псевдонимы', anchors: 'Якоря по сообщениям' },
    anchorStates: { missing: 'Не создано', fail: 'Извлечение не удалось' },
    states: { idle: '', queued: 'Ожидание завершения предыдущего раунда', running: 'Проверка памяти…', saving: 'Сохранение правок…', indexing: 'Правки сохранены, идёт обновление поиска по памяти…',
        ...MEMORY_RESULT_COPY,
        completed: 'Обслуживание завершено', partial: `Выполнено частично. ${RESUME_NEXT_SUMMARY}`, interrupted: `Обслуживание прервано на середине. ${RESUME_NEXT_SUMMARY}`,
        turn_limit: `Достигнут лимит вызовов обслуживания. ${RESUME_NEXT_SUMMARY}`, input_limit: `Достигнут лимит контекста обслуживания. ${RESUME_NEXT_SUMMARY}`,
        cancelled: `Обслуживание остановлено. ${RESUME_NEXT_SUMMARY}`, failed: `Обслуживание не удалось. ${RESUME_NEXT_SUMMARY}`, unconfirmed: MEMORY_SAVE_ERRORS.metadata_save_unconfirmed,
        source_invalid: MEMORY_DATA_COPY.sourceInvalid, history_invalid: MEMORY_DATA_COPY.historyInvalid },
    indexPending: ({ count, failure } = {}) => {
        const missing = Number.isInteger(count) && count > 0
            ? `Подтверждено: у ${count} записей памяти после обслуживания нет поисковых данных; часть содержимого может не находиться.`
            : 'Поисковые данные ещё не дополнены или не обновлены; часть содержимого может не находиться.';
        return `Сохранённое содержимое сохраняется. ${missing}${failure ? `Причина: ${SUMMARY_FEEDBACK_COPY.vectorIntegrity.failureReason(failure)}.` : ''}`;
    },
    errors: { not_configured: 'Сначала настройте модель и адрес сервиса в Agent API.', no_boundary: 'У текущего чата пока нет сводки для обслуживания.',
        agent_auth: 'Учётные данные общего Agent API недоступны — обновите их в настройках Agent API.',
        agent_balance: 'Недостаточно средств на общем Agent API.', agent_rate: 'Общий Agent API временно ограничивает запросы.',
        agent_model: 'Общий Agent API сейчас не предоставляет выбранную модель.',
        conflict: 'Чат переключён, или сводка заменена либо откатана; обслуживание остановлено.',
        compaction_failed: 'Не удалось уплотнить рабочий контекст.',
        input_limit: 'Недавний диалог и материалы раунда превышают объём контекста, сжать дальше нельзя. Сократите запрос или диапазон просмотра и повторите.',
        agent_failed: 'Вызов Agent API не удался — проверьте настройки Agent API и сеть.',
        empty_response: 'Модель не вернула содержимое.',
        ...MEMORY_SAVE_ERRORS,
        index_failed: 'Поиск по памяти не обновился.', index_read_failed: 'Пока не удаётся проверить, доступен ли поиск по памяти.', load_failed: 'Журнал обслуживания пока не читается.' },
});
