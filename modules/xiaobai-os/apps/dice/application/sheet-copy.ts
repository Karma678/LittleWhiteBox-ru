import { COC7_RESET_COST } from '../domain/coc7-reset.js';
export const COC7_SHEET_COPY = {
    insufficientFunds: `Недостаточно 小白-монет: для сброса нужно ${COC7_RESET_COST} 小白-монет. Прежние характеристики не изменены.`,
    saveUnconfirmed: 'Неизвестно, сохранились ли характеристики и счета; сначала проверьте сохранение.',
    operationExpired: 'Условия прошлой операции устарели, повторная отправка не выполнена. Используйте сохранённую книгу в кошельке и повторите операцию.',
    resetTransactionTitle: 'Сброс характеристик персонажа',
    checkSave: 'Проверить сохранение',
} as const;
