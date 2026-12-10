export const VAREVENT_COPY = Object.freeze({
    rawCondition: 'Исходный код условия',
    conditionError: 'Ошибка в условии',
    conditionAt: (line, column, hint) => `Условие, строка ${line}, столбец ${column}: ${hint}`,
    andOperator: 'Если and здесь означает «и», напишите &&.',
    openQuote: quote => `Здесь не закрыт ${quote}; добавьте ${quote} в конец строки.`,
    scriptError: 'Не удалось выполнить скрипт события',
    invalidRun: 'Текущая генерация завершена; продолжать работу с чатом нельзя.',
    saveError: 'Сначала исправьте отмеченные условия; введённые данные сохранятся.',
    invalidName: 'Имя события не может содержать перевод строки или правую квадратную скобку.',
    eventName: 'События',
});

export function eventErrorText(kind, event, error) {
    return `${kind}（${event?.id || VAREVENT_COPY.eventName}）：${error.message || error}`;
}
