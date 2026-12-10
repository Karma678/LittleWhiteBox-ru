import {
    TAVERN_PET_CURIO_IDS,
    TAVERN_PET_EVENT_IDS,
    isTavernPetInterferenceEventId,
    type TavernPetJournalDetail,
    type TavernPetJournalDraft,
    type TavernPetCurioId,
    type TavernPetCurioSpec,
    type TavernPetEventId,
    type TavernPetInterferenceEventId,
    type TavernPetMilestoneId,
    type TavernPetMomentChoiceId,
    type TavernPetMomentId,
    type TavernPetMomentResolutionId,
    type TavernPetMomentTrait,
    type TavernPetMotion,
    type TavernPetNonInterferenceEventId,
    type TavernPetPersonaId,
    type TavernPetState,
} from './pet-types';
import { getTavernPetPersona } from './pet-personas';

const PET_TEMPLATE_SLOT_PATTERN = /\[\[([a-zA-Z][a-zA-Z0-9]*)\]\]/gu;
const PET_TEMPLATE_SLOTS = new Set(['displayName', 'amount', 'curio', 'targetName', 'personaName']);
const PET_INTERFERENCE_FORBIDDEN_TERMS = ['宠物', '实验体', '手机生物', '缸中之脑', '玩家饲养'];
const PET_SELF_MEMORY_FORBIDDEN_TERMS = [
    '玩家', '余额', '账户', 'Кошелёк', '概率', '数值', '统计', 'Система', '阶段', 'События', 'Кулдаун', '设定',
];

export const TAVERN_PET_CURIOS: Readonly<Record<TavernPetCurioId, TavernPetCurioSpec>> = Object.freeze({
    'bottle-cap': Object.freeze({
        id: 'bottle-cap', label: 'Крышка', description: 'По краю — круг следов от зубов.', sourceEventId: 'bring-curio',
    }),
    'glass-bead': Object.freeze({
        id: 'glass-bead', label: 'Стеклянный шарик', description: 'Если смотреть в темноту, внутри будто далёкая искорка.', sourceEventId: 'bring-curio',
    }),
    'paper-star': Object.freeze({
        id: 'paper-star', label: 'Бумажная звезда', description: 'Сложена криво, но каждая складка сделана старательно.', sourceEventId: 'bring-curio',
    }),
    'rusted-key': Object.freeze({
        id: 'rusted-key', label: 'Ржавый ключ', description: 'Не открывает здесь ничего. Но оно всё равно его хранит.', sourceEventId: 'bring-curio',
    }),
    'old-ticket': Object.freeze({
        id: 'old-ticket', label: 'Старый билет', description: 'Начало и конец пути сгрызены.', sourceEventId: 'bring-curio',
    }),
    'dry-flower': Object.freeze({
        id: 'dry-flower', label: 'Засушенный цветок', description: 'Запаха уже нет, но ни один лепесток не потерялся.', sourceEventId: 'leave-dry-flower',
    }),
});

export const TAVERN_PET_REGULAR_CURIO_IDS = Object.freeze(
    TAVERN_PET_CURIO_IDS.filter((id) => id !== 'dry-flower'),
);

export interface TavernPetMomentOptionCopy {
    id: TavernPetMomentChoiceId;
    label: string;
    traitDelta: number;
    memory: string;
    journalText: string;
}

export interface TavernPetMomentCopy {
    trait: TavernPetMomentTrait;
    prompt: string;
    options: readonly TavernPetMomentOptionCopy[];
}

export const TAVERN_PET_MOMENT_COPY: Readonly<Record<TavernPetMomentId, TavernPetMomentCopy>> = Object.freeze({
    'glass-hand': Object.freeze({
        trait: 'closeness',
        prompt: 'Оно пододвинулось к стеклу и снова замерло.',
        options: Object.freeze([
            Object.freeze({ id: 'touch-glass', label: 'Прижаться ладонью к стеклу', traitDelta: 12, memory: '你把手贴在玻璃上。我也贴了一会儿。', journalText: 'Вы прижимаете ладонь к стеклу. Оно замирает по ту сторону.' }),
            Object.freeze({ id: 'wait-nearby', label: 'Ждать на месте', traitDelta: -12, memory: '你没有叫我过去。你在原处等。', journalText: 'Вы не торопите его и ждёте на прежнем месте.' }),
            Object.freeze({ id: 'leave-space', label: 'Не мешать', traitDelta: 0, memory: '那天玻璃边很安静。', journalText: 'У стекла ненадолго становится тихо. Оно больше не приближается.' }),
        ]),
    }),
    'bottle-cap': Object.freeze({
        trait: 'sharing',
        prompt: 'Оно притащило крышку и крепко прижало её к себе.',
        options: Object.freeze([
            Object.freeze({ id: 'roll-together', label: 'Покатать крышку вместе с ним', traitDelta: 12, memory: '你和我把瓶盖滚来滚去。', journalText: 'Вы катаете с ним крышку туда-сюда, и оно старательно гоняется за ней.' }),
            Object.freeze({ id: 'keep-it', label: 'Пусть заберёт в гнездо', traitDelta: -12, memory: '你让我把瓶盖压在窝底。', journalText: 'Вы позволяете ему убрать крышку на дно гнезда, и оно чуть ослабляет хватку.' }),
            Object.freeze({ id: 'look-away', label: 'Не обращать внимания', traitDelta: 0, memory: '我压着瓶盖。你没有来拿。', journalText: 'Оно прижимает крышку к себе. Вы делаете вид, что не замечаете.' }),
        ]),
    }),
    'quiet-corner': Object.freeze({
        trait: 'tempo',
        prompt: 'В самом тёмном углу тихо что-то шуршит и тут же стихает.',
        options: Object.freeze([
            Object.freeze({ id: 'tap-back', label: 'Тихонько стукнуть по стеклу дважды', traitDelta: 12, memory: '你敲了两下。我又敲回去。', journalText: 'Вы тихонько стучите по стеклу дважды, и темнота отвечает двумя ударами.' }),
            Object.freeze({ id: 'leave-a-light', label: 'Оставить огонёк и ждать', traitDelta: -12, memory: '你留着一点光。我们没有说话。', journalText: 'Вы оставляете немного света, и в темноте больше ничего не звучит.' }),
            Object.freeze({ id: 'let-it-be', label: 'Оставить его одного', traitDelta: 0, memory: '那个角落自己响了一会儿。', journalText: 'Угол ненадолго оживает, а потом снова затихает.' }),
        ]),
    }),
});

interface TavernPetEventCopy {
    renderedText: string;
    motion: TavernPetMotion;
    notificationText?: string;
}

export const TAVERN_PET_EVENT_COPY: Readonly<Record<Exclude<TavernPetEventId, TavernPetMilestoneId>, TavernPetEventCopy>> = Object.freeze({
    'watch-cursor': { renderedText: 'Оно сидит у курсора и смотрит на мигающую вертикальную черту.', motion: 'stare' },
    'sleep-on-status': { renderedText: 'Оно уснуло, положив голову на строку состояния, и совсем не стесняется.', motion: 'none' },
    'count-wallet': { renderedText: 'Оно считает ваши деньги сквозь экран. Сбивается на середине и начинает заново.', motion: 'stare' },
    'mimic-typing': { renderedText: 'Вы не трогаете клавиатуру, а в поле ввода само появляется три точки.', motion: 'none' },
    'hum-static': { renderedText: 'Из динамика доносится тихое потрескивание. Оно подпевает.', motion: 'bounce' },
    'guard-curios': { renderedText: 'Оно перекладывает всё в гнезде по очереди и проверяет, что ничего не пропало.', motion: 'turn-away' },
    'stare-at-door': { renderedText: 'Оно долго смотрит за пределы страницы, будто ждёт то, что не появится.', motion: 'stare' },
    'fake-alert': { renderedText: 'Экран мигает: новых сообщений нет. Оно выглядит довольным.', motion: 'shake' },
    'steal-small': {
        renderedText: 'Оно утащило [[amount]] 小白-монет в невидимый угол.',
        motion: 'hide',
        notificationText: '[[displayName]] забирает [[amount]] 小白-монет.',
    },
    'steal-large': {
        renderedText: 'Кошелёк стал легче. Оно сидит в стороне и делает вид, что ни при чём.',
        motion: 'turn-away',
        notificationText: '[[displayName]] забирает [[amount]] 小白-монет.',
    },
    'hoard-coins': {
        renderedText: 'Оно закапывает 10 小白-монет на дно гнезда и старательно притаптывает.',
        motion: 'hide',
        notificationText: '[[displayName]] прячет 10 小白-монет.',
    },
    'spam-dots': { renderedText: 'На странице появляется вереница многоточий. Оно отказывается объясняться.', motion: 'shake' },
    'bite-notification': { renderedText: 'Уведомление только появляется — и тут же лишается угла, а потом прячется обратно.', motion: 'shake' },
    'scratch-glass': { renderedText: 'Из-за экрана доносятся три тихих царапанья. По ту сторону стекла — ничего.', motion: 'shake' },
    'hide-in-corner': { renderedText: 'Оно сжимается в самом тёмном углу, оставляя лишь непокорный силуэт.', motion: 'hide' },
    'beg-for-food': { renderedText: 'Оно выдвигает пустую миску в центр страницы и садится рядом, глядя на вас.', motion: 'approach' },
    'find-coins': {
        renderedText: 'Оно приносит откуда-то [[amount]] 小白-монет и подталкивает их к вам.',
        motion: 'approach',
        notificationText: '[[displayName]] приносит [[amount]] 小白-монет.',
    },
    'offer-treasure': {
        renderedText: 'Оно торжественно выкладывает [[amount]] 小白-монет, словно заключает крупную сделку.',
        motion: 'approach',
        notificationText: '[[displayName]] даёт вам [[amount]] 小白-монет.',
    },
    'bring-curio': {
        renderedText: 'Оно приносит одну вещь: [[curio]]. И, похоже, не собирается рассказывать, откуда она.',
        motion: 'approach',
        notificationText: '[[displayName]] приносит «[[curio]]».',
    },
    'return-cache': {
        renderedText: 'Оно выгребает из-под гнезда [[amount]] 小白-монет. Медленно и очень неохотно.',
        motion: 'turn-away',
        notificationText: '[[displayName]] возвращает [[amount]] 小白-монет.',
    },
    'pocket-change': {
        renderedText: 'Оно обходит место, где вы только что тратили деньги, и подбирает [[amount]] 小白-монет.',
        motion: 'approach',
        notificationText: '[[displayName]] подбирает [[amount]] 小白-монет.',
    },
    'leave-dry-flower': {
        renderedText: 'Оно кладёт у гнезда засушенный цветок. Запаха уже нет, но ни один лепесток не потерялся.',
        motion: 'approach',
        notificationText: '[[displayName]] приносит «Засушенный цветок».',
    },
    'nibble-sleeve': { renderedText: 'Вернувшись, оно всё время жуёт воздух, будто только что что-то натворило.', motion: 'turn-away' },
    'tip-over-cup': { renderedText: 'Перед ним остаётся слабый круглый след. Когда вы смотрите, оно медленно отводит мордочку.', motion: 'turn-away' },
    'avert-mishap': { renderedText: 'Сегодня оно непривычно тихое, будто тайком вернуло что-то на место.', motion: 'stare' },
    'brief-glimpse': { renderedText: 'На нём пыль, которой нет в этой комнате.', motion: 'stare' },
});

export const TAVERN_PET_SELF_MEMORY_COPY: Readonly<Record<TavernPetEventId, string>> = Object.freeze({
    'arrival': '我还没醒。只记得暗处很热。',
    'hatch': '壳裂开了。我第一次看见玻璃外面有个人。',
    'adulthood': '有一天我忽然知道自己要长成什么样了。',
    'repattern': '我盯着自己的影子。影子先变，我才跟上。',
    'watch-cursor': '我蹲在那根一闪一闪的竖线旁边，看了很久。',
    'sleep-on-status': '我找了个横着的地方睡了一觉。',
    'count-wallet': '我隔着玻璃数外面那个人的小白币。数到一半忘了，又从头数。',
    'mimic-typing': '我在那个人打字的地方留了三个点。那边没碰。',
    'hum-static': '有很轻的电流声。我跟着哼了两下。',
    'guard-curios': '我把窝里的东西挨个挪了一遍，确认一件都没少。',
    'stare-at-door': '我朝外面看了很久。没等到什么。',
    'fake-alert': '我让屏幕闪了一下。什么都没有。我挺满意。',
    'steal-small': '我把那个人的一点小白币拖进了暗处。',
    'steal-large': '我拿了很多。拿完就坐远了点，假装不是我。',
    'hoard-coins': '我把十枚小白币压进窝底，还踩了两脚。',
    'spam-dots': '我在外面留了一串点。我不想解释。',
    'bite-notification': '有个东西刚冒头，我咬掉一个角，它就缩回去了。',
    'scratch-glass': '我在玻璃上刮了三下。外面没有回应。',
    'hide-in-corner': '我缩进最暗的角落，不想被看见。',
    'beg-for-food': '我把空碗推到那个人面前，坐着看着。',
    'find-coins': '我叼回几枚小白币，推了过去。',
    'offer-treasure': '我把小白币放到那个人面前。这是很重要的一次。',
    'bring-curio': '我带回一件东西，放进窝里。我不打算说从哪来。',
    'return-cache': '我从窝底拨回去一些小白币。很慢。我不情愿。',
    'pocket-change': '那个人刚花过东西的地方掉了几枚，我捡了回来。',
    'leave-dry-flower': '我在窝边放下一朵干花。它没有味道了，花瓣一片没少。',
    'nibble-sleeve': '我伸出去扯了一下外面一个人的袖口，然后缩了回来。',
    'tip-over-cup': '我碰了一下外面桌上的杯子。它晃了晃，停住了。',
    'avert-mishap': '外面有个东西本来要磕到，我把它挪开了一点点。',
    'brief-glimpse': '我出去了一瞬间。有人好像看见我了，但再看就没有了。',
});

export function renderTavernPetSelfMemory(detail: TavernPetJournalDetail): string {
    if (detail.kind === 'event') {return TAVERN_PET_SELF_MEMORY_COPY[detail.eventId];}
    if (detail.kind === 'milestone') {return TAVERN_PET_SELF_MEMORY_COPY[detail.milestoneId];}
    if (detail.kind === 'moment') {return detail.renderedText;}
    return '我和外面那个人说过话。';
}

export const TAVERN_PET_INTERFERENCE_COPY: Readonly<Record<TavernPetInterferenceEventId, string>> = Object.freeze({
    'nibble-sleeve': '一只看不清轮廓的小东西扯了一下【[[targetName]]】的袖口。[[targetName]]只感到极轻的拉扯，更像衣料勾到了什么；这件小事自然融入眼下场景，不延伸成调查或新设定。',
    'tip-over-cup': '桌边的杯子忽然轻轻晃了一下，随即停稳。附近的人只会把它当作桌面震动、风或一次没放稳的小意外；自然带过，不追查来源。',
    'avert-mishap': '一个原本就要发生的小磕碰在最后一刻偏开了：可能是物件恰好停住，也可能是脚步无意间错开。结果只比原先幸运一点，所有人都把它当作寻常巧合。',
    'brief-glimpse': '有人在余光里看见一道说不清轮廓的影子掠过，再看时已经什么都没有。那更像疲劳造成的错觉，不形成新的疑问、调查或设定。',
});

export const TAVERN_PET_STATIC_VERDICTS: Readonly<Record<TavernPetPersonaId, string>> = Object.freeze({
    'sunlet': '它把收到的好意一件件记住了。它长成了晴光团。它看你时，总像刚见到一束不会熄的光。',
    'rain-courier': '它学会在安静里等人靠近。它长成了雨脚信使。它仍会躲雨，却愿意给你留一小块干燥的地方。',
    'ledger-keeper': '它把每次给予和亏欠都算得很清楚。它长成了小账房。你的名字被它写在最不肯划掉的那一页。',
    'under-bed-hoarder': '它把得到的东西全压进了窝底。它长成了床底藏家。它不肯分你宝物，却默认你可以留在旁边。',
    'wanderer': '它一直朝房间以外的地方张望。它长成了远游种。它随时像要离开，却总会回头确认你还在。',
    'lone-blade': '它用警惕把自己磨出了锋利的边。它长成了独行刃。它不靠近你，但把背后留给了你。',
    'merry-bandit': '它从每次得逞里学会了笑。它长成了笑面盗。它叫你老板，也把你当成最值得再来一次的目标。',
    'abyss-tenant': '它在很深的安静里待得太久。它长成了深渊住客。它看你的方式仍然陌生，却已经不再把你当作噪声。',
    'blank': '它没有让任何一种倾向替自己作答。它长成了空白体。它看着你，像在等你们共同写下第一笔。',
});

export function canonicalTavernPetStaticVerdict(personaId: TavernPetPersonaId): string {
    const verdict = TAVERN_PET_STATIC_VERDICTS[personaId]
        .normalize('NFKC')
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/gu, '')
        .replace(/\s+/gu, ' ')
        .trim();
    if (!isTavernPetVerdictText(verdict)) {throw new Error(`pet_static_verdict_invalid:${personaId}`);}
    return verdict;
}

export const TAVERN_PET_UI_COPY = Object.freeze({
    nestTitle: 'Логово',
    nestCoinsLabel: '小白-монеты на дне логова',
    nestCoinsDescription: 'Видно, но не достать.',
    emptyCurios: 'Пока ничего не принесено.',
    tracesTitle: 'Недавние следы',
    emptyTraces: 'Здесь пока нет новых следов.',
    interferenceLabel: 'Иногда позволяйте питомцу касаться внешнего мира',
    interferenceDescription: 'Случаются лишь лёгкие эпизоды; после отключения уже случившееся не удаляется.',
    nameAction: 'Дать ему имя',
    renameAction: 'Переименовать',
    clearNameConfirm: 'Вернуть номер образца',
});

export function tavernPetSpecimenLabel(specimenNumber: number): string {
    return `Экземпляр #${String(specimenNumber).padStart(3, '0')}`;
}

export function tavernPetDisplayName(state: TavernPetState): string {
    return state.petName || tavernPetSpecimenLabel(state.origin.specimenNumber);
}

export function renderTavernPetTemplate(
    template: string,
    values: Partial<Record<'displayName' | 'amount' | 'curio' | 'targetName' | 'personaName', string | number>>,
): string {
    const source = String(template || '');
    return source.replace(PET_TEMPLATE_SLOT_PATTERN, (_match, slot: string) => {
        if (!PET_TEMPLATE_SLOTS.has(slot)) {throw new Error(`pet_template_slot_unknown:${slot}`);}
        const value = values[slot as keyof typeof values];
        if (value === undefined || value === null || String(value) === '') {
            throw new Error(`pet_template_slot_missing:${slot}`);
        }
        return String(value);
    });
}

type TavernPetEventCopyInputBase = {
    state: TavernPetState;
    amount?: number;
    curioId?: TavernPetCurioId;
    targetName?: string;
    face: string;
    coinDelta?: number;
};

type TavernPetEventCopyInput = TavernPetEventCopyInputBase & (
    | { eventId: TavernPetInterferenceEventId; injectedText: string }
    | { eventId: TavernPetNonInterferenceEventId; injectedText?: never }
);

export function renderTavernPetEventCopy(input: TavernPetEventCopyInput): TavernPetJournalDraft {
    const copy = TAVERN_PET_EVENT_COPY[input.eventId];
    const values = {
        displayName: tavernPetDisplayName(input.state),
        ...(input.amount !== undefined ? { amount: input.amount } : {}),
        ...(input.curioId ? { curio: TAVERN_PET_CURIOS[input.curioId].label } : {}),
        ...(input.targetName ? { targetName: input.targetName } : {}),
    };
    const detailBase = {
        kind: 'event' as const,
        renderedText: renderTavernPetTemplate(copy.renderedText, values),
        face: input.face,
        motion: copy.motion,
    };
    const isInterference = (value: TavernPetEventCopyInput): value is TavernPetEventCopyInputBase & { eventId: TavernPetInterferenceEventId; injectedText: string } => isTavernPetInterferenceEventId(value.eventId);
    const detail = isInterference(input)
        ? {
            ...detailBase,
            eventId: input.eventId,
            injectedText: input.injectedText,
        }
        : {
            ...detailBase,
            eventId: input.eventId,
        };
    return {
        detail,
        coinDelta: input.coinDelta || 0,
        ...(copy.notificationText
            ? { notificationText: renderTavernPetTemplate(copy.notificationText, values) }
            : {}),
    };
}

export function renderTavernPetInterferenceText(
    eventId: TavernPetInterferenceEventId,
    targetName = '',
): string {
    return renderTavernPetTemplate(TAVERN_PET_INTERFERENCE_COPY[eventId], {
        ...(targetName ? { targetName } : {}),
    }).trim();
}

export function renderTavernPetMilestoneJournal(input: {
    milestoneId: TavernPetMilestoneId;
    state: TavernPetState;
    petTurn: number;
    sourceAnchorOrder: number;
    personaId?: TavernPetPersonaId;
    verdict?: string;
}): TavernPetJournalDraft {
    const personaName = input.personaId ? getTavernPetPersona(input.personaId).displayName : '';
    const displayName = tavernPetDisplayName(input.state);
    const renderedText = input.verdict || {
        arrival: 'В углу появляется тёплое яйцо.',
        hatch: 'Скорлупа трескается изнутри. Что-то поднимает голову и смотрит на вас.',
        adulthood: 'Его силуэт вдруг затихает, будто оно наконец решило, кем станет.',
        repattern: 'Оно долго смотрит на свою тень. Тень меняется первой, оно — следом.',
    }[input.milestoneId];
    const toast = {
        arrival: 'В углу появляется яйцо.',
        hatch: '[[displayName]] вылупляется.',
        adulthood: '[[displayName]] становится «[[personaName]]».',
        repattern: '[[displayName]] превращается в «[[personaName]]».',
    }[input.milestoneId];
    return {
        detail: {
            kind: 'milestone',
            milestoneId: input.milestoneId,
            renderedText,
            motion: 'bounce',
            milestonePetTurn: input.petTurn,
            milestoneSourceAnchorOrder: input.sourceAnchorOrder,
            ...(input.personaId ? { personaId: input.personaId } : {}),
            ...(input.verdict ? { verdict: input.verdict } : {}),
        },
        coinDelta: 0,
        notificationText: renderTavernPetTemplate(toast, {
            displayName,
            ...(personaName ? { personaName } : {}),
        }),
    };
}

export function getTavernPetMomentCopy(momentId: TavernPetMomentId): TavernPetMomentCopy {
    const copy = TAVERN_PET_MOMENT_COPY[momentId];
    if (!copy) {throw new Error(`pet_moment_missing:${momentId}`);}
    return copy;
}

export function renderTavernPetMomentJournal(input: {
    momentId: TavernPetMomentId;
    choiceId: TavernPetMomentResolutionId;
}): TavernPetJournalDraft {
    const moment = getTavernPetMomentCopy(input.momentId);
    const option = moment.options.find((entry) => entry.id === input.choiceId);
    const renderedText = option
        ? option.journalText
        : 'Оно немного ждёт и прячет свою мысль обратно в темноту.';
    return {
        detail: {
            kind: 'moment',
            momentId: input.momentId,
            choiceId: input.choiceId,
            renderedText,
            motion: input.choiceId === 'skip' ? 'hide' : 'approach',
        },
        coinDelta: 0,
    };
}

export function isTavernPetVerdictText(value: string): boolean {
    const text = String(value || '').trim();
    const length = [...text].length;
    if (length < 20 || length > 80) {return false;}
    const sentences = text.match(/[^。！？]+[。！？]/gu) || [];
    return sentences.length === 3 && sentences.join('') === text;
}

function assertStaticTemplates(): void {
    const templates = [
        ...Object.values(TAVERN_PET_EVENT_COPY).flatMap((copy) => [copy.renderedText, copy.notificationText || '']),
        ...Object.values(TAVERN_PET_INTERFERENCE_COPY),
    ];
    for (const template of templates) {
        for (const match of template.matchAll(PET_TEMPLATE_SLOT_PATTERN)) {
            if (!PET_TEMPLATE_SLOTS.has(match[1])) {throw new Error(`pet_template_slot_unknown:${match[1]}`);}
        }
        if (template.replace(PET_TEMPLATE_SLOT_PATTERN, '').includes('[[')) {
            throw new Error('pet_template_slot_malformed');
        }
    }
    for (const template of Object.values(TAVERN_PET_INTERFERENCE_COPY)) {
        const forbidden = PET_INTERFERENCE_FORBIDDEN_TERMS.find((term) => template.includes(term));
        if (forbidden) {throw new Error(`pet_interference_forbidden:${forbidden}`);}
    }
    for (const id of TAVERN_PET_EVENT_IDS) {
        const memory = TAVERN_PET_SELF_MEMORY_COPY[id];
        if (!memory) {throw new Error(`pet_self_memory_missing:${id}`);}
        if (memory.includes('[[')) {throw new Error(`pet_self_memory_slot_forbidden:${id}`);}
        const forbidden = PET_SELF_MEMORY_FORBIDDEN_TERMS.find((term) => memory.includes(term));
        if (forbidden) {throw new Error(`pet_self_memory_forbidden:${forbidden}`);}
    }
    for (const id of TAVERN_PET_CURIO_IDS) {
        if (!TAVERN_PET_CURIOS[id]) {throw new Error(`pet_curio_missing:${id}`);}
    }
    for (const personaId of Object.keys(TAVERN_PET_STATIC_VERDICTS) as TavernPetPersonaId[]) {
        canonicalTavernPetStaticVerdict(personaId);
    }
}

assertStaticTemplates();
