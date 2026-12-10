import { TavernPhoneBoundaryError } from '../../../../../shared/phone-boundary';
import { TavernBankError } from '../../../../../shared/bank/bank-types';

export type TavernBankUiErrorKind = 'conflict' | 'timeline' | 'wallet' | 'ordinary';

export interface TavernBankUiError {
    kind: TavernBankUiErrorKind;
    message: string;
}

export function tavernBankUiError(error: unknown): TavernBankUiError {
    const message = error instanceof Error ? error.message : String(error || 'bank_action_failed');
    const code = error instanceof TavernBankError ? error.code : message.split(':', 1)[0];
    if (error instanceof TavernPhoneBoundaryError
        || code === 'phone_timeline_conflict'
        || code === 'bank_anchor_order_regression') {
        return { kind: 'timeline', message: 'Линия времени сюжета изменилась, операция не отправлена. Хранилище обновлено — повторите действие.' };
    }
    if (
        code === 'bank_revision_conflict'
        || code === 'bank_version_conflict'
        || code === 'bank_action_conflict'
        || code === 'bank_turn_regression'
    ) {
        return { kind: 'conflict', message: 'Хранилище обновилось на другой странице и уже перезагружено; повторите действие.' };
    }
    const staleStateMessages: Partial<Record<string, string>> = {
        bank_game_active: 'За столом ещё идёт партия, хранилище обновлено; вернитесь к столу и продолжите.',
        bank_game_missing: 'Эта партия больше не существует, хранилище обновлено; начните заново.',
        bank_game_invalid: 'Состояние партии изменилось, хранилище обновлено; повторите действие.',
        bank_game_kind_conflict: 'Сейчас идёт другая игра, хранилище обновлено; повторите действие.',
        bank_dice_bid_not_higher: 'Ставка должна быть выше предыдущей; расклад обновлён — сделайте ставку снова.',
        bank_push_cashout_invalid: 'Забрать сейчас уже нельзя, хранилище обновлено; повторите действие.',
        bank_ladder_cashout_invalid: 'Забрать выигрыш сейчас ещё нельзя, хранилище обновлено; повторите действие.',
    };
    if (staleStateMessages[code]) {
        return { kind: 'conflict', message: staleStateMessages[code]! };
    }
    if (code === 'economy_balance_insufficient') {
        return { kind: 'wallet', message: 'Недостаточно 小白-монет, списание не выполнено; баланс обновлён.' };
    }
    const messages: Partial<Record<string, string>> = {
        bank_amount_out_of_range: 'Сумма не входит в допустимый диапазон этого продукта.',
        bank_amount_invalid: 'Укажите корректную целую сумму.',
        bank_amount_overflow: 'Слишком большая сумма — хранилище не может её принять.',
        bank_product_missing: 'Этот банковский продукт не найден.',
        bank_product_invalid: 'Этот банковский продукт сейчас недоступен.',
        bank_dice_bid_invalid: 'Эта ставка нарушает правила.',
        bank_dice_challenge_invalid: 'Сейчас нельзя вскрыть.',
        bank_ladder_choice_invalid: 'Выберите допустимый уровень.',
        bank_session_missing: 'Этого сюжетного фрагмента больше не существует.',
    };
    return {
        kind: 'ordinary',
        message: messages[code] || 'Банк 小白X пока не может выполнить операцию, повторите позже.',
    };
}
