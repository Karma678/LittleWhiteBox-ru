import { getTavernPetPersona, TAVERN_PET_JUVENILE_PROFILE } from '../../../../../shared/pet/pet-personas';
import type {
    TavernPetJournalRecord,
    TavernPetMotion,
    TavernPetView,
} from '../../../../../shared/pet/pet-types';

export const TAVERN_PET_REBUFF_FACE = '(￣ヘ￣)';

const MILESTONE_LABELS = Object.freeze({
    arrival: 'Оно появилось',
    hatch: 'Вылупление',
    adulthood: 'Выросло',
    repattern: 'Сменило облик',
});

export interface TavernPetJournalRow {
    id: string;
    kind: 'event' | 'milestone' | 'chat' | 'moment';
    label: string;
    text: string;
    coinDelta: number;
    createdAt: number;
    timeLabel: string;
}

export interface TavernPetUtterancePresentation {
    key: string;
    face: string;
    text: string;
    motion: TavernPetMotion;
    murmur?: string;
}

function journalText(entry: TavernPetJournalRecord): string {
    return entry.detail.kind === 'chat' ? entry.detail.petText : entry.detail.renderedText;
}

function journalLabel(entry: TavernPetJournalRecord): string {
    const { detail } = entry;
    if (detail.kind === 'chat') {return 'Оно ответило';}
    if (detail.kind === 'moment') {return detail.choiceId === 'skip' ? 'Оно оставило это при себе' : 'Момент вместе';}
    if (detail.kind === 'milestone') {return MILESTONE_LABELS[detail.milestoneId];}
    if (entry.coinDelta > 0) {return `Принесло ${entry.coinDelta} 小白-монет`;}
    if (entry.coinDelta < 0) {return `Забрало ${Math.abs(entry.coinDelta)} 小白-монет`;}
    return 'Оставило след';
}

function timeLabel(createdAt: number): string {
    const date = new Date(createdAt);
    if (!Number.isFinite(date.getTime())) {return '';}
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function projectTavernPetJournalRows(journal: readonly TavernPetJournalRecord[]): TavernPetJournalRow[] {
    return journal.map((entry) => ({
        id: entry.id,
        kind: entry.detail.kind,
        label: journalLabel(entry),
        text: journalText(entry),
        coinDelta: entry.coinDelta,
        createdAt: entry.createdAt,
        timeLabel: timeLabel(entry.createdAt),
    }));
}

export function tavernPetStageText(view: TavernPetView): string {
    if (view.existence === 'undiscovered') {return 'Здесь ничего нет.\n…в углу будто что-то шевельнулось.';}
    if (view.latestUtterance?.text) {return view.latestUtterance.text;}
    if (view.phase === 'egg') {return 'Внутри скорлупы тихо что-то стукнуло.';}
    return view.phaseProgressLabel || 'Оно живёт своей жизнью.';
}

export function tavernPetReadableState(view: TavernPetView): string {
    if (view.existence === 'undiscovered') {return 'В тёмной комнате пока нет обитателя.';}
    const phase = view.phase === 'egg' ? 'Яйцо'
        : view.phase === 'juvenile' ? 'Детёныш'
            : view.persona?.displayName || 'Взрослая форма';
    return [view.displayName, phase, view.appetiteLabel || '', view.emotionLabel || ''].filter(Boolean).join('，');
}

export function tavernPetThinkingFace(view: TavernPetView): string {
    if (view.phase === 'juvenile') {return TAVERN_PET_JUVENILE_PROFILE.faces.thinking;}
    if (view.phase === 'adult' && view.persona) {return getTavernPetPersona(view.persona.id).faces.thinking;}
    return view.currentFace || '·';
}

export function tavernPetCurrentUtterance(
    view: TavernPetView,
    latestJournalId = '',
): TavernPetUtterancePresentation {
    const latest = view.latestUtterance;
    return {
        key: latestJournalId || view.versionId || view.phase || view.existence,
        face: latest?.face || view.currentFace || (view.existence === 'undiscovered' ? '◌' : '·'),
        text: tavernPetStageText(view),
        motion: latest?.motion || 'none',
        ...(latest?.murmur ? { murmur: latest.murmur } : {}),
    };
}
