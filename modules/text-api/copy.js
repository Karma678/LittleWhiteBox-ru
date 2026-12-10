export const TEXT_API_COPY = Object.freeze({
    title: 'API-пресет', host: 'Как в SillyTavern', unset: 'Пресет не выбран',
    features: { summary: 'Сводка сюжета', planner: 'Планирование сюжета', outline: 'Доска 小白X' },
    load: 'Загрузка…', retry: 'Повторить', save: 'Сохранить пресет', saved: 'Сохранено', saving: 'Сохранение…',
    add: 'Создать пресет', rename: 'Переименовать пресет', remove: 'Удалить пресет',
    name: 'Название пресета', duplicate: 'Пресет с таким названием уже существует', emptyName: 'Введите название пресета',
    last: 'Нужно оставить хотя бы один пресет', missing: 'Пресет не существует, выберите заново',
    provider: 'Провайдер', url: 'Base URL', key: 'API Key', model: 'Model',
    show: 'Показать', hide: 'Скрыть', pull: 'Получить список моделей', test: 'Проверить соединение', testing: 'Проверка…',
    testOk: 'Проверочная генерация успешна', pulling: 'Получение списка…', manual: 'Ввести вручную',
    requestTimeout: 'Таймаут запроса (с)',
    stream: 'Потоковый вывод', temperature: 'Temperature', maxTokens: 'Максимум выходных токенов',
    sampling: 'Параметры генерации', prefix: 'Префикс пути', autoPrefix: 'Автоматически', customPrefix: 'Свой вариант',
    reasoning: 'Режим Reasoning', effort: 'Интенсивность размышлений', budget: 'Бюджет токенов на размышления',
    inherit: 'Не отправлять', plannerKey: 'Для планирования сюжета укажите API Key выбранного пресета',
    modelRequired: 'Укажите название модели', urlRequired: 'Укажите адрес API',
    unavailable: 'Конфигурация ещё не загружена, повторите попытку', invalid: 'Неверный формат конфигурации API-пресета',
    requestFailed: 'Запрос не удался',
    saveFailed: 'Не удалось сохранить API-пресет', timeout: 'Время запроса истекло', cancelled: 'Запрос остановлен',
    emptyResponse: 'Интерфейс не вернул текст', hostUnavailable: 'Модуль генерации SillyTavern ещё не загружен',
    modelListAuth: 'Авторизация списка моделей', modelCount: count => `Моделей: ${count}`,
});

export function deletionMessage(name, replacement, features) {
    const affected = features.map(feature => TEXT_API_COPY.features[feature]).join('、');
    return `Удалить пресет «${name}»?${affected ? `\n${affected} переключатся на «${replacement}».` : ''}`;
}
