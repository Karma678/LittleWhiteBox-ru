import { ADMINISTRATOR_APP_DESCRIPTOR } from '../descriptor.js';
import { agentErrorGuidance } from '../../../../agent-core/runtime/error-guidance.js';
import { ADMINISTRATOR_POLICY as POLICY } from '../domain/policy.js';
export const ADMINISTRATOR_COPY = Object.freeze({
    webSearch: 'Поиск в интернете', webFetch: 'Чтение страниц',
    sourcePackage: 'Исходный код OS (только чтение)', sourceList: 'Просмотр папок исходников', sourceGlob: 'Поиск файлов исходников', sourceGrep: 'Поиск по тексту исходников', sourceRead: 'Чтение исходников',
    title: ADMINISTRATOR_APP_DESCRIPTOR.name, context: 'Использование контекста', clear: 'Очистить чат', clearTitle: 'Очистить чат администратора?',
    clearWarning: 'Чат и вложения будут удалены; уже выполненные изменения не отменяются.', cancel: 'Отмена', delete: 'Удалить', regenerate: 'Сгенерировать заново',
    send: 'Отправить', stop: 'Остановить', attach: 'Выбрать картинку', removeImage: 'Убрать картинку', placeholder: 'Опишите, что нужно сделать…',
    latest: 'К последним', earlier: 'Более ранние записи', later: 'Более поздние записи', confirm: 'Отправить заново', check: 'Проверить сохранение', close: 'Закрыть',
    empty: 'Что нужно сделать?', details: 'Показать ход работы', moreText: 'Показать больше',
    process: (rounds: number) => `Ход работы · раундов: ${rounds}`, processLoading: 'Загрузка хода работы', queued: 'Ожидание выполнения', notExecuted: 'Не выполнено',
    evidence: 'Посмотреть материалы', inspect: 'Проверить состояние OS', loadTools: 'Загрузить инструменты', toolsLoaded: 'Инструменты готовы',
    itemReport: (applied: number, skipped: number) => `Успешно: ${applied}, не завершено: ${skipped}`,
    messageActions: 'Действия с сообщением', messagePages: 'Развернуть сообщение', noReply: 'Ответа нет', longReply: 'Полный текст можно развернуть после завершения ответа.',
    copy: 'Создать копию', copied: 'Скопировано', edit: 'Изменить', save: 'Сохранить', saving: 'Сохранение…', editMessage: 'Редактирование сообщения', loadingText: 'Чтение полного сообщения…', retry: 'Повторить',
    adopt: 'Отказаться от несохранённого',
    budget: 'Применить бюджет ввода', estimated: 'Оценка расхода', budgetNote: 'Применяется бюджет работы; это не фактическое окно модели.',
    contextParts: { history: 'Чат и сводка', rules: 'Правила и материалы', tools: 'Описание инструментов', images: 'Резерв под картинки', runtime: 'Результаты инструментов за раунд' },
    phases: { preparing: 'Подготовка', waiting: 'Ожидание ответа', thinking: 'Размышляет', replying: 'Пишет ответ', tools: 'Вызывает инструменты', summarizing: 'Готовит контекст', saving: 'Сохранение', stopping: 'Останавливаем' },
    elapsed: (seconds: number) => `Прошло ${seconds} сек`,
    operations: { preparing: 'Подготовка параметров', reading: 'Загрузка', saving: 'Сохранение', read: 'Прочитано', saved: 'Сохранено', unchanged: 'Правки не нужны', partial: 'Частично выполнено', failed: 'Не завершено', unconfirmed: 'Сохранение ждёт подтверждения' },
    invalidImage: 'Выберите открывающуюся картинку не больше 4 МБ: PNG, JPG, WEBP или GIF.',
    imageModel: 'Картинка уйдёт текущей модели; модель должна поддерживать просмотр изображений.',
    imageRequest: 'Посмотрите эту картинку.', stopped: 'Остановлено; сохранённые изменения остаются в силе.',
    deleteWarning: 'Удаляется только это сообщение; уже выполненные изменения не отменяются.',
    noEvidence: 'Временный доступ к этим материалам истёк. Уже возвращённое администратору содержимое остаётся в истории диалога; если нужен ещё исходный текст, запросите его заново.',
    corrupted: 'Записи администратора повреждены. Чат администратора можно очистить; данные других APP не пострадают.',
    unsaved: 'Сохранение не подтверждено. Можно проверить результат, отправить заново или отказаться от несохранённого; сохранённые изменения не отменяются.',
});

const ERRORS: Readonly<Record<string, string>> = Object.freeze({
    administrator_stopped: ADMINISTRATOR_COPY.stopped,
    administrator_busy: 'Текущая операция ещё не завершена; дождитесь её окончания или остановите.',
    administrator_context_changed: 'Чат сменился, прежняя операция остановлена.',
    administrator_environment_unavailable: 'Не удалось прочитать состояние OS; текущее состояние не подтверждено.',
    administrator_chat_unavailable: 'Сначала откройте чат в SillyTavern.',
    administrator_message_missing: 'Сообщение больше не существует, обновите записи.',
    administrator_history_conflict: 'Записи администратора обновлены другой операцией. Откройте заново и сверьтесь; текущие записи не будут перезаписаны.',
    administrator_input_invalid: `Введите текст или выберите картинку; не более ${POLICY.maxInputChars} символов.`,
    administrator_copy_failed: 'Не удалось скопировать. Проверьте разрешение на доступ к буферу обмена и повторите.',
    administrator_invalid_image: ADMINISTRATOR_COPY.invalidImage,
    administrator_image_missing: 'Не удалось прочитать вложение. Сообщение и ссылка на вложение сохранены; повторите.',
    administrator_image_delete_failed: 'Запись сохранена, но вложение удалить не удалось. Проверьте очистку ещё раз.',
    administrator_image_list_failed: 'Не удалось прочитать папку вложений. Проверьте очистку ещё раз.',
    administrator_save_pending: ADMINISTRATOR_COPY.unsaved,
    administrator_save_failed: 'Не удалось сохранить. Можно проверить результат, отправить заново или отказаться от несохранённого.',
    administrator_save_unconfirmed: ADMINISTRATOR_COPY.unsaved,
    administrator_save_conflict: 'Записи на сервере обновлены и не перезаписаны. Можно отбросить локальное несохранённое и оставить серверные записи.',
    administrator_context_full: 'Материалы этого раунда превысили бюджет ввода. Сократите объём изучения и продолжите.',
    administrator_summary_failed: 'Не удалось упорядочить контекст; прежние записи не удалены, можно повторить.',
    administrator_model_refused: 'Модель не приняла запрос; сообщение и вложения сохранены.',
    administrator_empty_response: 'Модель не вернула ответ, можно повторить.',
    administrator_tool_round_limit: 'Достигнут предел вызовов инструментов в этом раунде; сократите задачу.',
    administrator_tool_batch_too_large: 'Модель запросила слишком много инструментов за раз; эти операции не выполнены.',
    administrator_evidence_expired: ADMINISTRATOR_COPY.noEvidence,
    management_request_superseded: 'Записи заменены последующими изменениями. Уточните, что сделать сейчас; старое состояние не восстанавливается.',
    management_source_changed: 'Исходный текст, на который опирались, изменился; нужно проверить заново.',
});
export function administratorError(error: unknown): string {
    const guidance = agentErrorGuidance(error);
    if (guidance) { return guidance; }
    const code = error instanceof Error ? error.message : String(error);
    return ERRORS[code] ?? code.slice(0, 700);
}
