import type { GameDiceBidView, GameDiceBidFace, GameDieFace } from '../../../types.js';
const NUMBERS = ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять'];
export function diceCall(bid: Pick<GameDiceBidView, 'count' | 'face'>): string {
    return `${NUMBERS[bid.count] || bid.count} × ${NUMBERS[bid.face]}`;
}
export function availableFaces(bids: GameDiceBidView[], count: number): GameDiceBidFace[] {
    return bids.filter(bid => bid.count === count).map(bid => bid.face);
}
export function diceMatch(die: GameDieFace, face: GameDiceBidFace): boolean {return die === 1 || die === face;}
