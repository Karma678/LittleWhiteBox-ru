export function operationMessage(index, path, field, reason, details = {}) {
    const location = index === undefined ? (field ? `${field}：` : '')
        : `Операция ${index + 1}${typeof path === 'string' ? ` (path: ${path})` : ''}${field ? `, поле ${field}` : ''}:`;
    const actual = Object.hasOwn(details, 'actual') ? `Отправленное значение ${JSON.stringify(details.actual)};` : '';
    const choices = details.allowed ? `; допустимые значения: ${details.allowed.join(' / ')}` : '';
    return `${location}${actual}${reason}${choices}`;
}
