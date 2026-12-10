import { TavernPhoneBoundaryError } from '../../../../../shared/phone-boundary';
import { TavernShopError } from '../../../../../shared/shop/shop-types';

export type TavernShopUiErrorKind = 'conflict' | 'timeline' | 'wallet' | 'ordinary';

export interface TavernShopUiError {
    kind: TavernShopUiErrorKind;
    message: string;
}

export function tavernShopUiError(error: unknown): TavernShopUiError {
    const message = error instanceof Error ? error.message : String(error || 'shop_action_failed');
    const code = error instanceof TavernShopError ? error.code : message.split(':', 1)[0];
    if (error instanceof TavernPhoneBoundaryError || code === 'phone_timeline_conflict') {
        return { kind: 'timeline', message: 'Линия времени сюжета изменилась, операция не отправлена. Рюкзак обновлён — закройте и повторите действие.' };
    }
    if (code === 'shop_revision_conflict' || code === 'shop_version_conflict') {
        return { kind: 'conflict', message: 'Рюкзак обновился на другой странице и уже перезагружен; закройте и повторите действие.' };
    }
    const staleStateMessages: Partial<Record<string, string>> = {
        shop_purchase_limit_reached: 'Этот постоянный предмет уже есть, рюкзак обновлён; закройте и повторите действие.',
        shop_quantity_insufficient: 'Количество этого предмета изменилось, рюкзак обновлён; закройте и повторите действие.',
        shop_activation_duplicate: 'Такой же эффект на этой цели ещё действует, рюкзак обновлён; закройте и повторите действие.',
        shop_activation_missing: 'Эта запись об эффекте уже не существует, рюкзак обновлён; закройте и повторите действие.',
        shop_activation_not_active: 'Этот эффект уже завершён, рюкзак обновлён; закройте и повторите действие.',
    };
    if (staleStateMessages[code]) {
        return { kind: 'conflict', message: staleStateMessages[code]! };
    }
    if (code === 'economy_balance_insufficient') {
        return { kind: 'wallet', message: 'Недостаточно 小白-монет, списание не выполнено; баланс обновлён.' };
    }
    const messages: Partial<Record<string, string>> = {
        shop_activation_not_manual: 'Этот эффект нельзя отключить вручную.',
        shop_parameters_invalid: 'Заполните все данные, нужные предмету.',
        shop_item_missing: 'Этот предмет не найден в каталоге товаров.',
        shop_session_missing: 'Этого сюжетного фрагмента больше не существует.',
        shop_action_conflict: 'Операция не совпадает с уже отправленной записью, откройте окно подтверждения заново.',
        shop_anchor_order_regression: 'Положение в сюжете изменилось, операция не отправлена.',
    };
    return {
        kind: 'ordinary',
        message: messages[code] || 'Магазин пока не может выполнить операцию, повторите позже.',
    };
}
