import type { DiceContinuationProgress, DiceContinuationStage, DiceHostBlocker, DiceHostWait } from '../application/host-wait.js';
import { DICE_REROLL_COST } from '../domain/reroll.js';

const blockerLabels: Record<DiceHostBlocker, string> = {
    generation: 'Завершение прошлой генерации',
    finalization: 'Завершение прошлого ответа',
    save: 'Сохранение чата',
};

const continuationLabels: Record<DiceContinuationStage, string> = {
    preparing: 'SillyTavern готовит продолжение',
    requesting: 'Промпт подготовлен',
    responding: 'Ответ получен',
};

const withElapsed = (label: string, seconds: number) => `${label} · прошло ${seconds} сек`;

export const DICE_SESSION_COPY = {
    waitingGroup: 'Ждём передачи хода в групповом чате…',
    waitingHost: 'Подготовка проверки действия…',
    unrolled: 'Запрос проверки сохранён, бросок ещё не выполнен.',
    retained: 'Ожидание приостановлено, результат броска сохранён.',
    retryCheck: 'Повторить проверку',
    retryContinue: 'Продолжить',
    cancelContinue: 'Отменить продолжение',
    reroll: 'Переброс',
    price: `${DICE_REROLL_COST} монет`,
    rerollAccessible: `Переброс за ${DICE_REROLL_COST} 小白-монет`,
    insufficientFunds: 'Недостаточно средств',
    unavailable: 'Эта запись проверки сейчас недоступна.',
    rolling: 'Бросок…',
    context: 'Контекст проверки',
    consequences: { success: 'Успешно', failure: 'Сбой' },
    continuing: continuationLabels.preparing,
    retryFailed: 'Повторить пока нельзя. Дождитесь окончания генерации; если ответ уже изменён, используйте «Продолжить» в SillyTavern.',
} as const;

export function diceHostWaitLabel(wait: DiceHostWait): string {
    return withElapsed(`Ожидание: ${wait.blockers.map(blocker => blockerLabels[blocker]).join('、')}`, wait.elapsedSeconds);
}

export function diceContinuationLabel(progress: DiceContinuationProgress): string {
    return withElapsed(continuationLabels[progress.stage], progress.elapsedSeconds);
}
