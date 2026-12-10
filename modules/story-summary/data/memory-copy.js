export const MEMORY_DATA_COPY = Object.freeze({
    unsupportedImport: 'Поддерживаются только файлы, созданные через «Экспорт пакета памяти»; внутренний JSON, «сырые» данные и форматы других версий не поддерживаются.',
    unconfirmed: 'Пока не удаётся подтвердить, сохранено ли изменение; поиск может по-прежнему использовать текущую память. Повторите операцию, чтобы подтвердить сохранение; если конфликт останется, перезагрузите текущий чат и проверьте данные.',
    saving: 'Идёт подтверждение предыдущего изменения — повторите попытку позже.',
    sourceInvalid: 'Исходный текст изменился, откат сводки не завершён; поиск может по-прежнему использовать текущую память. Повторите откат либо импортируйте или очистите сводку заново.',
    historyInvalid: 'Запись откатов этой сводки неполна, изменения приостановлены; поиск может по-прежнему использовать текущую память. Сначала экспортируйте данные, затем импортируйте или очистите сводку заново.',
    failed: 'Не удалось сохранить изменение памяти — повторите операцию; если снова не выйдет, проверьте журнал.',
    notSaved: 'Изменение памяти не сохранено — повторите операцию.',
    sourceChanged: 'Исходный текст изменился, результат этих якорей больше не подходит; дополните якоря для текущего текста.',
    conflict: 'Содержимое памяти изменилось, это изменение не сохранено; откройте панель заново, проверьте данные и повторите правку.',
    graphPersonMissing: 'Список персонажей изменился; откройте «Изменить связь» заново и проверьте персонажей.',
    cacheFailed: 'Старые якоря исходного текста отключены, но локальный кэш поиска очищен не полностью; повторите «Дополнить недостающее».',
    anchorsFailed: 'Дополнение якорей не сохранено; повторите в «Якорях памяти»; подробности см. в журнале.',
});

export function memorySaveError(error, operation = 'memory') {
    if (error?.uncertain || error?.code === 'metadata_unconfirmed') return MEMORY_DATA_COPY.unconfirmed;
    if (error?.code === 'metadata_saving') return MEMORY_DATA_COPY.saving;
    if (error?.code === 'graph_person_missing') return MEMORY_DATA_COPY.graphPersonMissing;
    if (error?.code === 'source_boundary_invalid') return MEMORY_DATA_COPY.sourceInvalid;
    if (['history_discontinuous', 'summary_history_invalid'].includes(error?.code)) return MEMORY_DATA_COPY.historyInvalid;
    if (error?.code === 'metadata_source_changed') return MEMORY_DATA_COPY.sourceChanged;
    if (error?.code === 'memory_cache_invalidation_failed') return MEMORY_DATA_COPY.cacheFailed;
    if (['metadata_draft_conflict', 'summary_chat_changed_before_save'].includes(error?.code)) return MEMORY_DATA_COPY.conflict;
    if (operation === 'anchors') return MEMORY_DATA_COPY.anchorsFailed;
    if (error?.code === 'metadata_not_saved') return MEMORY_DATA_COPY.notSaved;
    return MEMORY_DATA_COPY.failed;
}
