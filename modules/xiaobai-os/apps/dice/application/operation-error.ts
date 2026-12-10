const messages = {
    dice_target_changed: 'Исходный ответ изменился; операция не выполнена.',
    dice_busy: 'Дождитесь завершения текущей операции.',
    dice_disabled: 'Сначала включите проверку действий.',
    dice_insufficient_funds: 'Недостаточно 小白-монет.',
    dice_continue_failed: 'Результат броска сохранён; продолжение сейчас недоступно.',
    dice_check_failed: 'Проверка действия не выполнена.',
    dice_results_unavailable: 'Результат броска сейчас недоступен.',
    dice_result_save_failed: 'Сохранение результата броска не подтверждено; не обновляйте страницу сразу.',
} as const;

export type DiceOperationCode = keyof typeof messages;
export class DiceOperationError extends Error {
    constructor(readonly code: DiceOperationCode, options?: ErrorOptions) { super(messages[code], options); }
}
