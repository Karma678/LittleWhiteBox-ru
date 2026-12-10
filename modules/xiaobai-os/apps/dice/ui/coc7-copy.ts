import { COC7_POINTS, COC7_POINT_GROUPS } from '../domain/coc7-sheet.js';
import { COC7_RESET_COST } from '../domain/coc7-reset.js';
import { COC7_SHEET_COPY } from '../application/sheet-copy.js';

export const COC7_UI = {
    ...COC7_SHEET_COPY,
    title: 'Характеристики персонажа', rule: 'Проверка характеристик D100', generate: 'Случайно', close: 'Закрыть характеристики',
    saved: 'Сохранено', repair: 'Нужно распределить заново', repairNotice: 'Характеристики персонажа нужно распределить заново; новые проверки приостановлены.',
    save: 'Сохранить', saving: 'Сохранение…', cancel: 'Отменить изменения', reset: 'Сбросить', confirmReset: 'Подтвердить сброс',
    resetQuestion: 'Сбросить данные?', cancelReset: 'Отмена', resetting: 'Сброс…',
    resetNotice: `Стоит ${COC7_RESET_COST} 小白-монет и очищает сохранённые характеристики персонажа. Чат и прошлые броски сохраняются.`,
    damaged: 'Характеристики не соответствуют текущим правилам распределения; распределите заново или сбросьте. До успешной операции прежние данные сохраняются, прошлые броски не меняются.',
    scope: 'Глобальное сохранение',
    attributes: 'Характеристики', skills: 'Навыки', remaining: 'Осталось', allocated: 'Распределено',
    unassigned: 'Не распределено', unsaved: 'Не сохранено', decrease: 'Уменьшить', increase: 'Увеличить',
    limits: `Характеристики ${COC7_POINT_GROUPS.attributes.min}–${COC7_POINTS.max} · Навыки ${COC7_POINT_GROUPS.skills.min}–${COC7_POINTS.max} · по ${COC7_POINTS.step} за раз; тратить все очки не обязательно.`,
    invalidAllocation: 'Распределение не соответствует лимиту очков или диапазону; исправьте и сохраните.',
    saveFailed: 'Характеристики не сохранены, черновик сохранён; повторите.',
    resetFailed: 'Сброс не удался, прежние характеристики сохранены; повторите.',
    description: 'Проверяет только вашего персонажа: используются глобальные способности персонажа; процентный бросок по характеристике или навыку.',
} as const;
