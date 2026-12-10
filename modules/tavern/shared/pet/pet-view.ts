import {
    getTavernPetMomentCopy,
    TAVERN_PET_CURIOS,
    tavernPetDisplayName,
    tavernPetSpecimenLabel,
} from './pet-copy';
import { getTavernPetPersona, tavernPetFaceForEmotion } from './pet-personas';
import { TAVERN_PET_INTERACTION_COSTS, tavernPetInteractionUnavailableReason } from './pet-rules';
import {
    TAVERN_PET_INTERACTION_IDS,
    type TavernPetCompanionRecord,
    type TavernPetJournalRecord,
    type TavernPetView,
} from './pet-types';

const EMOTION_LABELS = Object.freeze({
    calm: 'Спокойствие',
    happy: 'радость',
    aggrieved: 'Обида',
    resentful: 'Затаённая злоба',
    excited: 'Азарт',
    bored: 'Скука',
});

function appetiteLabel(appetite: number): string {
    if (appetite >= 85) {return 'Объелся';}
    if (appetite >= 55) {return 'Не голоден';}
    if (appetite >= 25) {return 'Слегка голоден';}
    return 'Очень голоден';
}

function emptyView(playerBalance: number): TavernPetView {
    const cost = TAVERN_PET_INTERACTION_COSTS.lure;
    return {
        revision: 0,
        versionId: '',
        existence: 'undiscovered',
        displayName: 'Тёмная комната пуста',
        guidance: {
            kind: 'arrival',
            text: 'В углу пустое блюдце. Положите что-нибудь — может, кто-то придёт на запах.',
        },
        pendingEvolution: false,
        interferenceEnabled: true,
        nest: { coins: 0, curios: [] },
        availableActions: [{
            id: 'lure',
            cost,
            enabled: playerBalance >= cost,
            reason: playerBalance >= cost ? '' : 'Недостаточно 小白-монет',
        }],
    };
}

function phaseProgressLabel(companion: TavernPetCompanionRecord): string {
    const { state } = companion;
    if (state.phase === 'egg') {return 'Внутри скорлупы тихо шевелится.';}
    if (state.phase === 'juvenile') {return 'Оно растёт по-своему.';}
    return state.pendingEvolution
        ? 'Его силуэт постепенно затихает.'
        : 'Оно живёт своей жизнью.';
}

function currentFace(companion: TavernPetCompanionRecord): string {
    const { state } = companion;
    return state.phase === 'egg'
        ? '(🥚)'
        : tavernPetFaceForEmotion(state.phase, state.personaId, state.emotion);
}

function currentGuidance(companion: TavernPetCompanionRecord): TavernPetView['guidance'] {
    const { state } = companion;
    if (state.phase === 'egg') {
        return {
            kind: 'egg',
            text: 'Скорлупа иногда тихо потрескивает. История снаружи идёт дальше, а когда вы вернётесь, оно, может быть, уже проснётся.',
        };
    }
    if (state.pendingMoment) {
        return { kind: 'moment', text: 'Сегодня оно будто не договорило что-то.' };
    }
    if (state.lifetimeStats.chatCount === 0) {
        return { kind: 'first-chat', text: 'Оно только учится узнавать ваш голос и ждёт, когда вы заговорите первым.' };
    }
    if (state.appetite <= 24) {
        return { kind: 'hunger', text: 'Оно смотрит на пустое блюдце и тут же делает вид, что не смотрело.' };
    }
    return undefined;
}

function latestJournal(journal: readonly TavernPetJournalRecord[]): TavernPetJournalRecord | null {
    return [...journal].sort((left, right) => (
        right.petTurn - left.petTurn
        || right.createdAt - left.createdAt
        || right.id.localeCompare(left.id)
    ))[0] || null;
}

function latestUtterance(
    journal: TavernPetJournalRecord | null,
    face: string,
): TavernPetView['latestUtterance'] {
    if (!journal) {return undefined;}
    const { detail } = journal;
    if (detail.kind === 'event') {
        return { face: detail.face, text: detail.renderedText, motion: detail.motion };
    }
    if (detail.kind === 'chat') {
        return {
            face: detail.face,
            text: detail.petText,
            motion: detail.motion,
            ...(detail.murmur ? { murmur: detail.murmur } : {}),
        };
    }
    return { face, text: detail.renderedText, motion: detail.motion };
}

export function createTavernPetView(input: {
    companion: TavernPetCompanionRecord | null;
    journal?: readonly TavernPetJournalRecord[];
    playerBalance: number;
}): TavernPetView {
    if (!input.companion) {return emptyView(input.playerBalance);}
    const companion = input.companion;
    const { state } = companion;
    const face = currentFace(companion);
    const availableActions = TAVERN_PET_INTERACTION_IDS.flatMap((id) => {
        if (id === 'lure') {return [];}
        if (state.phase === 'egg' && id !== 'feed') {return [];}
        const reason = tavernPetInteractionUnavailableReason(state, id, input.playerBalance);
        return [{ id, cost: TAVERN_PET_INTERACTION_COSTS[id], enabled: !reason, reason }];
    });
    const latest = latestJournal(input.journal || []);
    const guidance = currentGuidance(companion);
    const persona = state.personaId
        ? { id: state.personaId, displayName: getTavernPetPersona(state.personaId).displayName }
        : null;
    const pendingMoment = state.pendingMoment
        ? (() => {
            const moment = getTavernPetMomentCopy(state.pendingMoment.id);
            return {
                id: state.pendingMoment.id,
                prompt: moment.prompt,
                choices: moment.options.map((option) => ({ id: option.id, label: option.label })),
            };
        })()
        : undefined;
    return {
        revision: companion.revision,
        versionId: companion.versionId,
        existence: 'present',
        phase: state.phase,
        displayName: state.phase === 'egg' ? 'Обитатель' : tavernPetDisplayName(state),
        specimenLabel: tavernPetSpecimenLabel(state.origin.specimenNumber),
        currentFace: face,
        ...(persona ? { persona } : {}),
        appetiteLabel: appetiteLabel(state.appetite),
        emotionLabel: EMOTION_LABELS[state.emotion],
        phaseProgressLabel: phaseProgressLabel(companion),
        ...(guidance ? { guidance } : {}),
        ...(pendingMoment ? { pendingMoment } : {}),
        pendingEvolution: Boolean(state.pendingEvolution),
        interferenceEnabled: state.interferenceEnabled,
        nest: {
            coins: state.nestCoins,
            curios: state.curios.map((id) => ({
                id,
                label: TAVERN_PET_CURIOS[id].label,
                description: TAVERN_PET_CURIOS[id].description,
            })),
        },
        ...(latestUtterance(latest, face) ? { latestUtterance: latestUtterance(latest, face) } : {}),
        availableActions,
    };
}
