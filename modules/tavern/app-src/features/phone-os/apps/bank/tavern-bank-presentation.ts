import {
    getTavernBankDepositContract,
    getTavernBankFundContract,
    listTavernBankDepositProducts,
    listTavernBankFundProducts,
} from '../../../../../shared/bank/bank-products';
import {
    TAVERN_BANK_DICE_MIN_BET,
    TAVERN_BANK_DICE_MAX_BET,
    TAVERN_BANK_DICE_BET_STEP,
    TAVERN_BANK_DICE_PAYOUT_NUMERATOR,
    TAVERN_BANK_DICE_PAYOUT_DENOMINATOR,
    countTavernBankDiceMatches,
} from '../../../../../shared/bank/games/dice-bluff';
import {
    TAVERN_BANK_PUSH_BET,
} from '../../../../../shared/bank/games/push-your-luck';
import {
    TAVERN_BANK_LADDER_MIN_BET,
    TAVERN_BANK_LADDER_MAX_BET,
    TAVERN_BANK_LADDER_BET_STEP,
    TAVERN_BANK_LADDER_MAX_FLOORS,
} from '../../../../../shared/bank/games/risk-ladder';
import type {
    TavernBankActivityDetail,
    TavernBankActivityRecord,
    TavernBankBidFace,
    TavernBankDepositView,
    TavernBankDepositProduct,
    TavernBankFundView,
    TavernBankFundProduct,
    TavernBankLadderChoice,
    TavernBankLadderGameView,
} from '../../../../../shared/bank/bank-types';

export interface TavernBankDepositProductRow {
    product: TavernBankDepositProduct;
    lockLabel: string;
    interestLabel: string;
    penaltyLabel: string;
    amountLabel: string;
}

export interface TavernBankFundProductRow {
    product: TavernBankFundProduct;
    lockLabel: string;
    riskLabel: string;
    returnLabel: string;
    amountLabel: string;
}

const RISK_LABELS: Record<TavernBankFundProduct['riskLevel'], string> = {
    low: 'Низкая волатильность',
    medium: 'Средняя волатильность',
    high: 'Высокая волатильность',
};

const LADDER_CHOICE_LABELS: Record<TavernBankLadderChoice, string> = {
    safe: 'Осмотрительный',
    medium: 'Дерзкий',
    risky: 'Отчаянный',
};

export const TAVERN_BANK_DICE_BET_META = Object.freeze({
    min: TAVERN_BANK_DICE_MIN_BET,
    max: TAVERN_BANK_DICE_MAX_BET,
    step: TAVERN_BANK_DICE_BET_STEP,
});

export const TAVERN_BANK_LADDER_BET_META = Object.freeze({
    min: TAVERN_BANK_LADDER_MIN_BET,
    max: TAVERN_BANK_LADDER_MAX_BET,
    step: TAVERN_BANK_LADDER_BET_STEP,
    maxFloors: TAVERN_BANK_LADDER_MAX_FLOORS,
});

export const TAVERN_BANK_PUSH_BET_META = Object.freeze({
    bet: TAVERN_BANK_PUSH_BET,
});

export function tavernBankBpsPercentLabel(bps: number): string {
    const sign = bps > 0 ? '+' : bps < 0 ? '-' : '';
    const magnitude = Math.abs(bps) / 100;
    const text = Number.isInteger(magnitude)
        ? String(magnitude)
        : magnitude.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    return `${sign}${text}%`;
}

export function tavernBankProbabilityLabel(bps: number): string {
    const magnitude = Math.max(0, Math.min(10_000, Math.floor(Number(bps) || 0))) / 100;
    const text = Number.isInteger(magnitude) ? String(magnitude) : magnitude.toFixed(1).replace(/\.0$/, '');
    return `${text}%`;
}

export function tavernBankLadderChoiceLabel(choice: TavernBankLadderChoice): string {
    return LADDER_CHOICE_LABELS[choice];
}

export interface TavernBankDepositWithdrawalQuote {
    matured: boolean;
    amount: number;
    amountLabel: string;
    actionLabel: string;
}

export function projectTavernBankDepositWithdrawalQuote(
    deposit: Pick<TavernBankDepositView, 'remainingRounds' | 'maturityAmount' | 'earlyWithdrawalAmount'>,
): TavernBankDepositWithdrawalQuote {
    const matured = deposit.remainingRounds <= 0;
    const amount = matured ? deposit.maturityAmount : deposit.earlyWithdrawalAmount;
    return {
        matured,
        amount,
        amountLabel: `${amount} монет`,
        actionLabel: matured ? 'Получить с процентами' : 'Досрочно',
    };
}

export type TavernBankPositionRow =
    | {
        kind: 'deposit';
        id: string;
        maturityTurn: number;
        remainingRounds: number;
        deposit: TavernBankDepositView;
        quote: TavernBankDepositWithdrawalQuote;
    }
    | {
        kind: 'fund';
        id: string;
        maturityTurn: number;
        remainingRounds: number;
        fund: TavernBankFundView;
    };

export function projectTavernBankPositions(
    deposits: readonly TavernBankDepositView[],
    investments: readonly TavernBankFundView[],
): TavernBankPositionRow[] {
    return [
        ...deposits.map((deposit): TavernBankPositionRow => ({
            kind: 'deposit',
            id: deposit.id,
            maturityTurn: deposit.maturityTurn,
            remainingRounds: deposit.remainingRounds,
            deposit,
            quote: projectTavernBankDepositWithdrawalQuote(deposit),
        })),
        ...investments.map((fund): TavernBankPositionRow => ({
            kind: 'fund',
            id: fund.id,
            maturityTurn: fund.maturityTurn,
            remainingRounds: fund.remainingRounds,
            fund,
        })),
    ].sort((left, right) => (
        left.maturityTurn - right.maturityTurn
        || left.kind.localeCompare(right.kind)
        || left.id.localeCompare(right.id)
    ));
}

export function projectTavernBankDiceBidEvidence(input: {
    playerDice: readonly (1 | 2 | 3 | 4 | 5 | 6)[];
    count: number;
    face: TavernBankBidFace;
}): { knownMatches: number; dealerMinimum: number } {
    const knownMatches = countTavernBankDiceMatches(input.playerDice, input.face);
    return {
        knownMatches,
        dealerMinimum: Math.max(0, Math.floor(Number(input.count) || 0) - knownMatches),
    };
}

export interface TavernBankLadderTrackRow {
    floor: number;
    status: 'completed' | 'current' | 'upcoming';
    choiceLabel: string;
    amount: number | null;
}

export function projectTavernBankActiveLadderTrack(
    game: Pick<TavernBankLadderGameView, 'completedFloors' | 'history'>,
): TavernBankLadderTrackRow[] {
    return Array.from({ length: TAVERN_BANK_LADDER_MAX_FLOORS }, (_unused, index) => {
        const floor = index + 1;
        const step = game.history.find((entry) => entry.floor === floor) || null;
        return {
            floor,
            status: step ? 'completed' : floor === game.completedFloors + 1 ? 'current' : 'upcoming',
            choiceLabel: step ? tavernBankLadderChoiceLabel(step.choice) : '',
            amount: step?.amountAfterSuccess ?? null,
        };
    });
}

export const TAVERN_BANK_DICE_PAYOUT_LABEL = `x${(
    TAVERN_BANK_DICE_PAYOUT_NUMERATOR / TAVERN_BANK_DICE_PAYOUT_DENOMINATOR
).toFixed(1)}`;

function lockLabel(rounds: number): string {
    return `Блокировка · ${rounds} осн. ходов`;
}

function amountLabel(min: number, max: number): string {
    return `${min} ~ ${max} 小白-монет`;
}

export function projectTavernBankDepositProducts(): TavernBankDepositProductRow[] {
    return listTavernBankDepositProducts().map((product) => ({
        product,
        lockLabel: lockLabel(product.lockRounds),
        interestLabel: `Проценты к сроку ${tavernBankBpsPercentLabel(product.interestBps)}`,
        penaltyLabel: `Штраф за досрочное снятие ${tavernBankBpsPercentLabel(-product.earlyPenaltyBps)}`,
        amountLabel: amountLabel(product.minAmount, product.maxAmount),
    }));
}

export function projectTavernBankFundProducts(): TavernBankFundProductRow[] {
    return listTavernBankFundProducts().map((product) => ({
        product,
        lockLabel: lockLabel(product.lockRounds),
        riskLabel: RISK_LABELS[product.riskLevel],
        returnLabel: `Доход к сроку: ${tavernBankBpsPercentLabel(product.returnRangeBps.min)} ~ ${tavernBankBpsPercentLabel(product.returnRangeBps.max)}`,
        amountLabel: amountLabel(product.minAmount, product.maxAmount),
    }));
}

export interface TavernBankActivityRow {
    record: TavernBankActivityRecord;
    title: string;
    outcomeLabel: string;
    netLabel: string;
    positive: boolean;
    negative: boolean;
    gameWon: boolean | null;
    detailRows: Array<{ label: string; value: string }>;
}

function activityTitle(detail: TavernBankActivityDetail): string {
    switch (detail.kind) {
        case 'deposit':
            return 'Расчёт по вкладу';
        case 'fund':
            return 'Инвестиции: срок истёк';
        case 'dice':
            return 'Блеф на костях';
        case 'push':
            return 'Удвой или забери';
        case 'ladder':
            return 'Лестница риска';
        default:
            return 'Операция банка';
    }
}

function activityOutcomeLabel(detail: TavernBankActivityDetail): string {
    switch (detail.kind) {
        case 'deposit':
            return detail.outcome === 'matured' ? 'Выплата в срок' : 'Досрочно';
        case 'fund':
            return `Доходность ${tavernBankBpsPercentLabel(detail.resolvedReturnBps)}`;
        case 'dice':
            return detail.result === 'player-win' ? 'Ты выиграл эту партию' : 'Дилер выиграл эту партию';
        case 'push':
            return detail.outcome === 'cashed-out'
                ? `Забрал · открыто ${detail.revealedCoins} золотых`
                : detail.outcome === 'cleared'
                    ? `Всё вскрыто · открыто ${detail.revealedCoins} золотых`
                    : `Бомба · открыто ${detail.revealedCoins} золотых`;
        case 'ladder':
            return detail.outcome === 'cashed-out'
                ? 'Забрать и уйти'
                : detail.outcome === 'failed'
                    ? 'Падение с лестницы'
                    : detail.outcome === 'capped'
                        ? 'Потолок достигнут'
                        : 'Вершина · всё забрано';
        default:
            return '';
    }
}

function activityGameWon(detail: TavernBankActivityDetail): boolean | null {
    switch (detail.kind) {
        case 'dice':
            return detail.result === 'player-win';
        case 'push':
            return detail.outcome !== 'busted';
        case 'ladder':
            return detail.outcome !== 'failed';
        default:
            return null;
    }
}

function signedAmountLabel(value: number): string {
    return `${value > 0 ? '+' : value < 0 ? '-' : ''}${Math.abs(value)} монет`;
}

function activityEvidenceRows(record: TavernBankActivityRecord): Array<{ label: string; value: string }> {
    const rows = [
        { label: 'Вложено', value: `${record.amountIn} монет` },
        { label: 'Возврат', value: `${record.payout} монет` },
        { label: 'Чистая сумма', value: signedAmountLabel(record.net) },
    ];
    const detail = record.detail;
    switch (detail.kind) {
        case 'deposit':
            rows.push(
                { label: 'Продукт', value: getTavernBankDepositContract(detail.productId).name },
                { label: 'Способ', value: detail.outcome === 'matured' ? 'Выплата в срок' : 'Досрочно' },
            );
            break;
        case 'fund':
            rows.push(
                { label: 'Продукт', value: getTavernBankFundContract(detail.productId).name },
                { label: 'Фактическая доходность', value: tavernBankBpsPercentLabel(detail.resolvedReturnBps) },
            );
            break;
        case 'dice':
            rows.push(
                { label: 'Твои кости', value: detail.playerDice.join(' · ') },
                { label: 'Кости дилера', value: detail.dealerDice.join(' · ') },
                {
                    label: 'Финальная ставка',
                    value: `${detail.finalBid.by === 'player' ? 'Ты' : 'Дилер'}: ${detail.finalBid.count} × ${detail.finalBid.face}`,
                },
                {
                    label: 'Ход торгов',
                    value: detail.bids.map((bid) => (
                        `${bid.by === 'player' ? 'Ты' : 'Дилер'} ${bid.count}×${bid.face}`
                    )).join(' → '),
                },
            );
            break;
        case 'push':
            rows.push({ label: 'Открыто золотых', value: `${detail.revealedCoins} шт.` });
            break;
        case 'ladder':
            rows.push({
                label: 'Весь путь',
                value: detail.steps.map((step) => (
                    `${step.floor} ур. ${tavernBankLadderChoiceLabel(step.choice)}${step.success ? ` ${step.amountAfterStep} монет` : ' · провал'}`
                )).join(' → '),
            });
            break;
        default:
            break;
    }
    return rows;
}

export function projectTavernBankActivityRow(record: TavernBankActivityRecord): TavernBankActivityRow {
    const net = Number(record.net) || 0;
    return {
        record,
        title: activityTitle(record.detail),
        outcomeLabel: activityOutcomeLabel(record.detail),
        netLabel: `${net > 0 ? '+' : net < 0 ? '-' : ''}${Math.abs(net)}`,
        positive: net > 0,
        negative: net < 0,
        gameWon: activityGameWon(record.detail),
        detailRows: activityEvidenceRows(record),
    };
}

export function projectTavernBankActivityRows(records: readonly TavernBankActivityRecord[]): TavernBankActivityRow[] {
    return records.map(projectTavernBankActivityRow);
}

export interface TavernBankRecordsSummary {
    netTotal: number;
    netTotalLabel: string;
    gameCount: number;
    winCount: number;
    winRatioLabel: string;
}

export function projectTavernBankRecordsSummary(
    rows: readonly TavernBankActivityRow[],
): TavernBankRecordsSummary {
    const netTotal = rows.reduce((sum, row) => sum + (Number(row.record.net) || 0), 0);
    const games = rows.filter((row) => row.gameWon !== null);
    const winCount = games.filter((row) => row.gameWon === true).length;
    return {
        netTotal,
        netTotalLabel: `${netTotal > 0 ? '+' : netTotal < 0 ? '-' : ''}${Math.abs(netTotal)}`,
        gameCount: games.length,
        winCount,
        winRatioLabel: games.length ? `${Math.round((winCount / games.length) * 100)}%` : '--',
    };
}
