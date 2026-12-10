import type { MovingFault, challengeProgress } from './domain.js';
import type { ItemKind, MovingError, RoomTheme } from './types.js';
import { MOVING_POLICY as p, type ChallengeTier } from './policy.js';

export const CHALLENGE_NAMES: Record<ChallengeTier, string> = { hard: 'Высокая сложность', expert: 'Экспертная сложность', extreme: 'Предельная сложность' };

export const MOVING_COPY = {
    name: 'Переезд 小白', category: 'Уборка', tagline: 'Оставляйте место — и постепенно освобождайте домик.',
    description: 'Три одинаковые вещи — в коробку, место остаётся для следующего шага.', entry: 'Две главы · 3D-головоломка', mark: '搬',
    chapters: 'Два домика', close: 'Свернуть', cancel: 'Отмена', confirm: 'ОК',
    restart: 'Начать заново', undo: 'Отменить шаг', rules: 'Как играть', soundOn: 'Звук вкл.', soundOff: 'Звук выкл.',
    soundUnavailable: 'Этот браузер не поддерживает звук в игре.', soundFailed: 'Звук не включился — можно попробовать снова.',
    soundSaveFailed: 'Настройка звука не сохранена — повторите позже.',
    rotateLeft: 'Повернуть влево', rotateRight: 'Повернуть вправо', resetView: 'Сбросить вид', zoomIn: 'Ближе', zoomOut: 'Дальше',
    rotateHint: 'Разбирайте сверху вниз · тяните, чтобы повернуть вид', tray: 'Полка для упаковки', emptySlot: 'Свободное место',
    pickList: 'Посмотреть вещи', pickListTitle: 'Разбираем сверху вниз', noItems: 'Поверните вид и посмотрите на верхнюю вещь.',
    progress: (packed: number, total: number) => `Коробок: ${packed} / ${total}`,
    progressLabel: 'Прогресс упаковки', stage: (index: number) => `Уровень ${index + 1}`,
    tierProgress: (progress: ReturnType<typeof challengeProgress>) => progress.nextTier
        ? `Побед: ${progress.wins} · до уровня «${CHALLENGE_NAMES[progress.nextTier]}» осталось: ${progress.winsToNext}`
        : `Побед: ${progress.wins} · высшая сложность, дальше случайно`,
    tierRule: `Каждые ${p.challengeWinsPerTier} побед повышают уровень; на высшем он остаётся. Неудача или отказ уровень не понижают.`,
    nextTier: (tier: ChallengeTier) => `Следующая партия · ${CHALLENGE_NAMES[tier]}`,
    item: (name: string, ordinal: number) => `Убрать: ${name} ${ordinal}`,
    slot: (name: string, index: number) => `Ячейка ${index + 1}: ${name}`,
    slots: (count: number, capacity: number) => `На полке: ${count} / ${capacity}`,
    packed: (name: string) => `${name} — в коробке, место освободилось.`,
    selected: (name: string) => `${name} пока на полке.`,
    won: 'Эта комната собрана!', lost: 'Полка заполнена', abandoned: 'Переезд отменён',
    lostBody: 'Отмените шаг и попробуйте другой порядок.', next: 'Следующий уровень', chapterComplete: 'На кухню ведьмы',
    restartTitle: 'Начать заново?', discard: 'Уровень начнётся заново; награда за первое прохождение второй раз не начислится.',
    sessionNote: 'Прогресс сохраняется сам. Можно закрыть окно, обновить страницу или сменить чат — и вернуться.',
    instructions: [
        'Вещи лежат слоями: сначала возьмите верхнюю, тогда откроется следующий слой.',
        'Полка на семь мест — только для временного хранения; три одинаковые вещи упаковываются сами, освобождая место.',
        'Прежде чем взять третью вещь, посмотрите, что убрать и хватит ли свободного места.',
        'Если полка заполнится, а трёх одинаковых не набралось, партия закончится. Вид можно вращать, но доставать вещи снизу нельзя.',
    ],
    loading: 'Загружаю запись переезда…', generating: 'Ищу достаточно сложный домик…',
    graphicsFailed: 'Объёмный домик не открылся. Проверьте аппаратное ускорение браузера и повторите.',
    contextLost: 'Связь с 3D-картинкой прервалась. Партия на месте — откройте картинку заново и продолжайте.',
    retryGraphics: 'Открыть картинку заново', sceneLabel: 'Объёмный домик: тяните, чтобы вращать, и нажимайте на вещи сверху; стрелки влево-вправо тоже вращают',
    lobby: 'В лобби', backChapters: 'К двум домикам', resume: 'Продолжить уборку', abandon: 'Бросить партию',
    abandonTitle: 'Точно отказаться от испытания?', abandonBody: `Взнос ${p.challengeFee} не возвращается. Это лишь пауза: можно закрыть окно и продолжить в следующий раз.`,
    paidLost: `Партия окончена, взнос ${p.challengeFee} не возвращается.`,
    admissionTitle: (tier: ChallengeTier) => `Запись на испытание: ${CHALLENGE_NAMES[tier]}`, admission: `Вход: ${p.challengeFee}`,
    admissionBody: `За вход спишут ${p.challengeFee} 小白-монет; за прохождение начислят ${p.challengePrize}, чистая прибыль — ${p.challengePrize - p.challengeFee}. При неудаче или отказе взнос не возвращается; отменить нельзя, бесплатно заново не начать.`,
    paidRule: 'Без отмены · можно закрыть и продолжить', challengeLocked: 'Откроется после первой главы', chapterOne: 'Первая глава', chapterTwo: 'Вторая глава',
    firstReward: `За первое прохождение уровня: +${p.chapterReward}`, earned: 'Награда за первое прохождение получена',
    reward: (amount: number) => `+${amount} 小白-монет`, balance: (amount: number) => `Баланс: ¤ ${amount}`,
    challengeTerms: `Вход ${p.challengeFee} · прохождение ${p.challengePrize}`,
    paidActive: 'Сначала завершите или бросьте текущее испытание.', saved: 'Сохранено', saving: 'Сохранение…',
    recover: 'Проверить и восстановить действие', refresh: 'Прочитать заново',
    saveProblem: 'Шаг не подтверждён — сначала проверьте результат. Повторного списания или смены задачи не будет.',
    conflict: 'Конфликт сохранения — продолжить нельзя. Откройте 小白 OS заново и проверьте.',
    genericError: 'Действие не завершилось — проверьте результат и повторите.',
    noFunds: `Для участия нужно минимум ${p.challengeFee} 小白-монет.`,
    storyBusy: 'История ещё отвечает; когда закончит, можно продолжить уборку.',
    shelf: (index: number) => `Штабель ${index + 1}`, underneath: 'Сверху ещё есть вещи', available: 'Можно забрать',
} as const;

export const ITEM_NAMES: Record<ItemKind, string> = {
    cat: 'Фигурка котика', toast: 'Толстый тост', ufo: 'Летающая тарелка', cup: 'Пухлая кружка',
    duck: 'Жёлтый утёнок', plant: 'Растение в горшке', potion: 'Флакон зелья', star: 'Звёздочка',
};
export const ROOM_NAMES: Record<RoomTheme, string> = { weekend: 'Кошачий домик', witch: 'Кухня ведьмы' };
export const MOVING_ERRORS: Record<MovingError, string> = {
    finished: 'Эта партия уже закончилась.', missing: 'Эту вещь уже убрали.', blocked: 'Сверху ещё лежат вещи — начинайте с верхней.',
};
const FAULTS: Record<MovingFault, string> = {
    ...MOVING_ERRORS, locked: MOVING_COPY.challengeLocked, active: MOVING_COPY.paidActive,
    noUndo: 'Отменять пока нечего.', paidRule: MOVING_COPY.paidRule,
    stale: 'В партии появились изменения — прочитайте заново.', identity: 'Страница сменилась — откройте игру заново.',
    invalid: 'Запись переезда не прошла проверку — проверьте сохранение.', generation: 'Подходящее испытание не сгенерировалось, списания не было — повторите.',
    funds: MOVING_COPY.noFunds, unavailable: 'Выполняется другая операция — повторите позже.',
};
export function movingErrorText(error: unknown): string {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : error instanceof Error ? error.message : '';
    if (code.startsWith('moving_save_') || code === 'host_request_timeout') { return MOVING_COPY.saveProblem; }
    if (code === 'moving_generation_exhausted') { return FAULTS.generation; }
    return FAULTS[code.replace(/^moving_/, '') as MovingFault] ?? MOVING_COPY.genericError;
}
