import { BUILDING_POLICY as P, PARTS, TIER_RULES, PROJECT_WISH_TARGET, type Part, type Tier } from './policy.js';
import { SUPPLY_ROUNDS, SUPPLY_CHOICES, STARTER_ROOMS } from './supply.js';
import { MEMORY_IDS, MEMORY_MATERIALS, type MemoryId, type MemoryNeed } from './memories.js';
import type { SpaceActivity, SpaceIssue } from './spaces.js';
export const PART_NAMES = { hall: 'Коридор', entry: 'Прихожая', room: 'Спальня', wide: 'Гостиная', study: 'Уголок чтения', terrace: 'Терраса', garden: 'Сад', path: 'Дорожка', roof: 'Крыша' } as const;
export const TIER_NAMES = { courtyard: 'Домик с двориком', duplex: 'Двухэтажный домик', terrace: 'Домик с террасой', sunroom: 'Солнечный дом' } as const;
export const SPACE_ISSUES: Record<SpaceIssue, string> = { disconnected: 'Здесь пока нет связи', uncovered: 'Здесь пока нет крыши', noisy: 'У входа и прямо над головой шумно — отступите на клетку, будет тише', window: 'С обеих сторон зажато комнатами — оставьте одну сторону с окном наружу', shaded: 'Солнце загорожено — с солнечной стороны оставьте пустое место' };
export const ACTIVITIES: Record<SpaceActivity, string> = { read: 'почитать книгу', sunbathe: 'погреться на солнце', rest: 'вздремнуть', relax: 'выпить чаю', garden: 'полюбоваться двориком' };
export const ACTIVITY_STATUS: Record<SpaceActivity, string> = { read: '小白 листает книгу', sunbathe: '小白 греется на солнце', rest: '小白 уснул', relax: '小白 пьёт чай', garden: '小白 любуется цветами' };
export const MEMORY_COPY: Record<MemoryId, { title: string; wish: string; gift: string; thanks: string }> = {
    gardenWalk: { title: 'По тропинке к цветам', wish: 'Хочется по дорожке дойти до сада.', gift: 'Купальня для птиц', thanks: 'Дорожка теперь ведёт в сад, и для птиц есть вода.' },
    gardenReading: { title: 'Сад за окном', wish: 'Хочется из тихого уголка чтения смотреть на цветы через боковое окно.', gift: 'Цветочный горшок у окна', thanks: 'Перелистываешь книгу — поднимаешь глаза и видишь цветы.' },
    gardenTea: { title: 'Чаепитие в саду', wish: 'Хочется гостиную, из которой сразу выходишь в сад.', gift: 'Мятный чайный набор', thanks: 'Чай готов — посиди со мной немного.' },
    quietBedroom: { title: 'Тихий дневной сон', wish: 'Хочется, чтобы спальня была тихой и никто не ходил мимо кровати.', gift: 'Тёплый плед', thanks: 'Теперь можно спокойно вздремнуть.' },
    courtyard: { title: 'Дворик, окружённый домом', wish: 'Хочется, чтобы сад с трёх сторон примыкал к дому, а над головой было небо.', gift: 'Гирлянда для дворика', thanks: 'В окне — дом, за окном — цветы. Вот наш дворик.' },
};
export const MEMORY_NEEDS: Record<MemoryNeed, string> = {
    bedroom: 'Сначала оставьте спальню, где можно жить.', garden: 'Добавьте сад под открытым небом.', path: 'Дорожка должна вплотную подходить к саду; касание углом не считается.',
    study: 'Уголок чтения — подальше от входа и с боковым окном наружу.', gardenWindow: 'Сад должен примыкать к уголку чтения слева или справа.',
    livingRoom: 'Добавьте гостиную шириной в две клетки.', gardenDoor: 'Гостиная и сад должны делить общую сторону, без дорожки между ними.',
    privacy: 'Спальня — минимум в двух клетках от входа; в другие места не нужно проходить через неё.', enclosure: 'Сад должен примыкать к комнатам на земле минимум с трёх сторон.',
};
export const COPY = {
    name: 'Дом для 小白', category: '3D · Строим домики', tagline: 'Постройте для 小白 необычный дом.', entry: 'Случайные материалы · свободная стройка', mark: '⌂',
    description: 'Выбирайте комнаты и соберите дом, в котором 小白 правда сможет жить.',
    ledger: { fee: 'Дом для 小白 · Начало стройки', ready: 'Дом для 小白 · Основной дом', finished: 'Дом для 小白 · Сдача желания' },
    start: `Начало стройки · ${P.fee} монет`,
    admission: (tier: Tier) => `Начало стройки спишет ${P.fee} монет; сначала вы получите материалы на ${STARTER_ROOMS.length} спальни. За спальню сразу вернут ${P.habitableAward}; когда будут гостиная и уголок под открытым небом, дом можно сдавать. Исполните любые ${PROJECT_WISH_TARGET} из желаний — тихий уголок чтения, солнечная терраса, дворик с трёх сторон; при сдаче получите ещё ${TIER_RULES[tier].award - P.habitableAward}. Старый домик сохранится.`,
    construction: 'Построить дом для 小白', workbench: 'Стройка и дом', newProject: 'Начать новый домик', another: 'Построить ещё', resume: 'Продолжить стройку',
    newBrief: `Сначала выберите ${SUPPLY_ROUNDS} партии случайных материалов, а затем беритесь за дом.`,
    supplies: 'Выдача материалов', batch: (round: number) => `Партия материалов ${round + 1} / ${SUPPLY_ROUNDS}`,
    pickTerms: `Каждая партия случайна: из ${SUPPLY_CHOICES} вариантов берётся один; не все типы комнат гарантированы.`, takePack: 'Взять этот',
    stock: (n: number) => `Остаток: ${n}`, cost: (n: number) => `Бюджет: ${n}`, freePath: 'Бесплатно',
    commission: 'Детали заказа', minimumTitle: 'Можно заселяться', minimumGoals: { bedroom: 'Спальня', lounge: 'Гостиная', outdoor: 'Сад / солнечная терраса' } as const,
    bonusTitle: `Дополнительные желания · любые ${PROJECT_WISH_TARGET} из них`, bonusTerms: (tier: Tier) => `При сдаче за любые ${PROJECT_WISH_TARGET} исполненных желания — ещё ${TIER_RULES[tier].award - P.habitableAward} монет.`,
    bonusProgress: (n: number) => `Желания ${Math.min(n, PROJECT_WISH_TARGET)}/${PROJECT_WISH_TARGET} · подробнее`,
    planningHelp: 'Цифра на комнате — расход бюджета, мелкий текст — остаток материалов. При сносе материалы и бюджет возвращаются. Уголок чтения должен быть подальше от входа, с боковым окном наружу; терраса — наверху, на солнечной стороне без преград. Материалы не обязательно тратить все: после достижения цели можно продолжать строить.',
    deliver: 'Сдать дом', delivered: 'Новый дом для 小白 сдан!',
    deliveryTerms: (award: number, bonus: boolean) => `Всего за этот раз получено ${award} монет (включая уже выплаченные ${P.habitableAward}). ${bonus ? 'Дополнительные желания тоже исполнены.' : 'Дополнительные желания ещё не все — после сдачи этот бонус не начислят.'}После сдачи дом можно свободно перестраивать.`,
    deliveryIncomplete: 'Спальня, гостиная и подходящий сад или терраса — когда всё готово, дом можно сдавать.',
    goal: {
        courtyard: 'Сад под открытым небом с трёх сторон примыкает к комнатам на земле',
        quietReading: 'Уголок чтения вдали от входа, с боковым окном наружу', sunTerrace: 'Солнечная терраса без преград',
    },
    homes: 'Мой дом', homeMode: 'Свободная перестройка',
    prepare: 'Проверяю участок…', loading: 'Возвращаю ваш домик…', saving: 'Сохранение…',
    parts: 'Комнаты', remove: 'Снести', undo: 'Отменить', menu: 'Ещё', budget: (left: number) => `Остаток бюджета: ${left}`,
    selected: (p: Part) => PART_NAMES[p.kind],
    cell: (x: number, y: number, z: number) => `Этаж ${y + 1}, ряд ${z + 1}, ячейка ${x + 1}`,
    place: (p: Part) => `Построить: ${PART_NAMES[p.kind]} · этаж ${p.y + 1}, ряд ${p.z + 1}, ячейка ${p.x + 1}`,
    choice: (kind: Part['kind'], remaining: number | null = null) => `${PART_NAMES[kind]}, бюджет ${PARTS[kind].cost}${remaining === null ? '' : ` · материалов осталось: ${remaining}`}`,
    refit: (kind: 'room' | 'study') => `Заменить на ${PART_NAMES[kind]}`,
    remodel: 'Перестроить дом', done: 'Закончить перестройку', reside: 'Жить здесь', floors: 'Смотреть этажи', whole: 'Общий вид', floor: (y: number) => y === 0 ? '1-й этаж · двор' : `${y + 1}-й этаж`,
    invited: (activity: SpaceActivity) => `Хорошо, идём ${ACTIVITIES[activity]}.`, focus: 'Посмотреть на 小白',
    noPlace: 'Здесь пока не помещается — выберите другую комнату или перестройте.',
    sun: (side: number) => `Солнце приходит с ${side === -1 ? 'левой' : 'правой'} стороны`,
    walking: (activity: SpaceActivity) => `小白 собирается ${ACTIVITIES[activity]}`,
    useSpace: (activity: SpaceActivity) => `Позвать 小白 ${ACTIVITIES[activity]}`,
    archiveTitle: (tier: Tier, i: number) => `${TIER_NAMES[tier]} · ${i + 1}`,
    complete: 'Дом 小白', abandoned: 'Стройка остановлена',
    earned: (n: number) => `Зачислено ${n} монет`, net: (n: number) => `Чистая прибыль ${n - P.fee >= 0 ? '+' : ''}${n - P.fee}`,
    memories: 'Воспоминания о доме', memoryProgress: (n: number) => `Моментов жизни: ${n} / ${MEMORY_IDS.length}`,
    memoryReward: (id: MemoryId) => `${MEMORY_COPY[id].gift} · бюджет перестройки +${MEMORY_MATERIALS}`,
    remember: 'Позвать 小白 посмотреть', memoryReady: 'Готово — позовите 小白 попробовать.',
    memoryComplete: 'В каждом уголке — воспоминание о жизни вместе.', memoryFinished: 'Перестраивайте дальше как хочется — памятные вещи останутся.',
    memoryStored: 'Убрано; верните нужную комнату — и оно снова появится.', memoryPlaced: (kind: Part['kind']) => `Стоит в комнате: ${PART_NAMES[kind]}`,
    memoryLocked: 'Жизнь, которая ещё не случилась', memoryCollection: 'Памятные вещи появляются сами вместе с комнатой нужного назначения; при перестройке не пропадают и повторно не начисляются.',
    collection: 'Коллекция', collect: 'Добавить в коллекцию', uncollect: 'Убрать из коллекции',
    emptyCollection: 'Когда начнёте новый домик, сданный старый сам останется здесь.', collectionCount: (n: number) => `Домов: ${n} / ${P.collectionSize}`,
    uncollectTitle: 'Убрать из коллекции?', uncollectBody: 'История доходов сохранится. Если дом не из текущей стройки, после удаления он не сохранится — сначала можно сохранить снимок.',
    export: 'Сохранить снимок', exportName: (tier: Tier) => `小白筑家-${TIER_NAMES[tier]}.png`, exportError: 'Снимок не сохранился — попробуйте ещё раз.',
    abandon: 'Бросить стройку', abandonTitle: 'Остановить стройку?', abandonBody: 'Зачисленные награды останутся, плата за начало стройки не возвращается. Стройка, не сохранённая в коллекции, будет заменена при следующем старте.',
    confirm: 'ОК', cancel: 'Отмена', close: 'Закрыть', back: 'Вернуться к стройке',
    rules: 'Как играть', ruleItems: ['Выбирайте этаж и комнату, затем нажимайте на свободную клетку. Можно расширяться вперёд-назад и влево-вправо; дорожки соединяют сад и комнаты; двери, лестницы и крыша ставятся сами.',
        'У каждого участка свои очертания и бюджет. Дворик остаётся на земле, терраса — наверху; уголок чтения должен быть подальше от входа и хотя бы одной стороной выходить наружу, во дворик или на террасу. Нажмите на готовую комнату, чтобы снести, заменить или предложить 小白 пожить.',
        `После начала стройки вы получите ${SUPPLY_ROUNDS} партии материалов подряд; в каждой — случайный выбор из ${SUPPLY_CHOICES}: он не подстраивается под прошлый выбор, и терраса есть не всегда. Уже показанные варианты сохраняются и не пересдаются при обновлении. Снос возвращает материалы, дорожки бесплатны.`,
        `За спальню сразу начисляют ${P.habitableAward} монет. Когда есть спальня, гостиная и уголок под открытым небом, дом можно сдавать самому — или продолжать исполнять дополнительные желания.`,
        'После сдачи дом можно бесплатно перестраивать и обживать; монеты за этот раз повторно не начисляются. Перед началом новой стройки подтвердите плату — старый дом сохранится.'],
    zoomIn: 'Увеличить', zoomOut: 'Уменьшить', resetView: 'Весь дом', scene: 'Стройплощадка 小白',
    storyBusy: 'Идёт генерация истории — стройка на паузе', soundOn: 'Звук вкл.', soundOff: 'Звук выкл.', soundError: 'Настройка звука не сохранена — попробуйте ещё раз.',
    audioDispose: '[Building] Audio context disposal failed', noFunds: `Для начала стройки нужно ${P.fee} монет — на балансе не хватает.`,
    graphics: 'Картинка приостановлена, стройка на месте. Загрузите её заново.', reload: 'Загрузить картинку заново',
    saveProblem: 'Действие не подтверждено — проверьте его результат.', conflict: 'У стройки новая версия — прочитайте заново.',
    recoveryProblem: 'Запись восстановления недоступна — разрешите хранение данных сайта и проверьте действие.', recover: 'Проверить действие', refresh: 'Прочитать заново',
    retiredIntent: 'Незавершённое действие со старой версии отменено; стройка и зачисления сохранены — продолжайте по новой раскладке.',
    balance: (n: number) => `Кошелёк: ${n}`,
} as const;
export const ISSUES = { stock: 'Таких материалов нет; можно снести уже готовую похожую комнату и вернуть материалы.', bounds: 'Здесь за границей участка или выше допустимого этажа', occupied: 'Здесь уже есть комната', materials: 'Бюджета на стройку не хватает',
    support: 'Каждую клетку сверху должна поддерживать комната', entrance: 'Нужно оставить место для входа', path: 'Дорожку можно класть только на земле; наверху её должна поддерживать комната', garden: 'Дворик ставится на землю, сверху должно быть пусто',
    terrace: 'Террасу нужно строить наверху', connected: 'Комнаты должны соединяться через прихожую' } as const;
const ERRORS: Record<string, string> = {
    ...Object.fromEntries(Object.entries(ISSUES).map(([key, text]) => [`building_${key}`, text])),
    building_invalid: 'Действие недопустимо — прочитайте стройку заново.', building_identity: 'Действие не совпало с текущим пользователем — прочитайте заново.',
    building_stale: COPY.conflict, building_funds: COPY.noFunds, building_active: 'Сначала завершите или бросьте текущую стройку.',
    building_memory_incomplete: 'Этот момент жизни ещё не обустроен или уже отмечен.',
    building_supply: 'Материалы этого раунда получить нельзя — прочитайте стройку заново.', building_finished: 'Для этой стройки действие недоступно.', building_incomplete: COPY.deliveryIncomplete,
    building_collection_full: 'Коллекция полна — сначала уберите дом или сохраните снимок.', building_generation: 'Проверка участка не завершена, списания не было — попробуйте ещё раз.',
    building_unavailable: 'Сейчас строить нельзя — попробуйте позже.', building_recovery: COPY.recoveryProblem,
};
export function buildingErrorText(error: unknown) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : error instanceof Error ? error.message : '';
    return ERRORS[code] ?? COPY.saveProblem;
}
