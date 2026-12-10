import type { GameServiceView } from '../application/service.js';
import type { GamePublicActivityRecord, GamePublicGameView } from '../../../domains/game/types.js';
import type {
    GameActiveGameView,
    GameClientState,
    GameClientStatus,
    GameRecordDetailView,
    GameRecordPageView,
    GameRecordView,
} from '../types.js';

import { gameInfo } from '../catalog.js';

const OUTCOME_LABELS: Readonly<Record<string, string>> = Object.freeze({
    'player-win': 'Победа',
    'dealer-win': 'Победа соперника',
    'cashed-out': 'Выигрыш забран',
    busted: 'Бомба',
    cleared: 'Всё собрано',
    failed: 'Шаг не пройден',
    capped: 'Выигрыш по максимуму',
});

function resolveStatus(
    view: GameServiceView,
    economyReady: boolean,
): { status: GameClientStatus; message: string } {
    if (view.writeState === 'loading') {
        return { status: 'loading', message: '' };
    }
    if (view.writeState === 'conflict') {
        return { status: 'conflict', message: 'Запись игры на сервере отличается от текущей. Переоткройте таверну и продолжите.' };
    }
    if (view.writeState === 'unconfirmed') {
        return { status: 'unconfirmed', message: 'Неизвестно, сохранилась ли прошлая партия — проверьте сохранение, чтобы продолжить игру.' };
    }
    if (view.writeState === 'saving') {
        return { status: 'saving', message: 'Сохраняю партию, подождите…' };
    }
    if (view.writeState === 'failed' && view.pendingCommit) {
        return { status: 'save-failed', message: 'Результат партии не сохранён. Повторите сохранение и продолжайте игру.' };
    }
    if (view.writeState === 'failed') {
        return { status: 'blocked', message: 'Данные игры сейчас недоступны — повторите позже.' };
    }
    if (!economyReady) {
        return { status: 'blocked', message: 'Кошелёк ещё не открыт — перезагрузите.' };
    }
    return { status: 'ready', message: '' };
}

function presentActiveGame(game: GamePublicGameView | undefined): GameActiveGameView | null {
    if (!game) {return null;}
    if (game.kind === 'dice') {
        return {
            kind: 'dice',
            id: game.id,
            bet: game.bet,
            playerDice: [...game.playerDice],
            bids: game.bids.map((bid) => ({ count: bid.count, face: bid.face, by: bid.by })),
            legalActions: [...game.legalActions],
            legalBids: game.legalBids.map((bid) => ({ count: bid.count, face: bid.face })),
        };
    }
    if (game.kind === 'push') {
        return {
            kind: 'push',
            id: game.id,
            bet: game.bet,
            revealedCoins: game.revealedCoins,
            cashoutAmount: game.cashoutAmount,
            remainingCards: game.remainingCards,
            remainingBombs: game.remainingBombs,
            nextBombProbabilityBps: game.nextBombProbabilityBps,
            legalActions: [...game.legalActions],
        };
    }
    return {
        kind: 'ladder',
        id: game.id,
        bet: game.bet,
        riskBase: game.riskBase,
        completedFloors: game.completedFloors,
        cashoutAmount: game.cashoutAmount,
        canCashOut: game.canCashOut,
        steps: game.steps.map((step) => ({
            floor: step.floor,
            choice: step.choice,
            amountAfterSuccess: step.amountAfterSuccess,
        })),
        nextChoices: game.nextChoices.map((choice) => ({
            choice: choice.choice,
            successProbabilityBps: choice.successProbabilityBps,
            successAmount: choice.successAmount,
        })),
        legalActions: [...game.legalActions],
    };
}

function presentRecordDetail(record: GamePublicActivityRecord): GameRecordDetailView {
    const detail = record.detail;
    if (detail.kind === 'dice') {
        return {
            kind: 'dice',
            challenger: detail.challenger,
            finalBid: {
                count: detail.finalBid.count,
                face: detail.finalBid.face,
                by: detail.finalBid.by,
            },
            bids: detail.bids.map((bid) => ({ count: bid.count, face: bid.face, by: bid.by })),
            playerDice: [...detail.playerDice],
            dealerDice: [...detail.dealerDice],
            matchingDiceCount: detail.matchingDiceCount,
        };
    }
    if (detail.kind === 'push') {
        return { kind: 'push', revealedCoins: detail.revealedCoins };
    }
    return {
        kind: 'ladder',
        steps: detail.steps.map((step) => ({
            floor: step.floor,
            choice: step.choice,
            success: step.success,
            amountAfterStep: step.amountAfterStep,
        })),
    };
}

function presentRecord(record: GamePublicActivityRecord): GameRecordView {
    const game = record.detail.kind;
    return {
        id: record.id,
        gameId: record.sourceId,
        game,
        gameLabel: gameInfo(game).name,
        outcome: record.detail.outcome,
        outcomeLabel: OUTCOME_LABELS[record.detail.outcome] || record.detail.outcome,
        outcomeTone: record.net > 0 ? 'win' : record.net < 0 ? 'loss' : 'neutral',
        amountIn: record.amountIn,
        payout: record.payout,
        net: record.net,
        createdAt: record.createdAt,
        detail: presentRecordDetail(record),
    };
}

export function presentGameRecords(view: GameServiceView): GameRecordPageView {
    return {
        records: view.activities.map(presentRecord),
        offset: view.activityPage.offset,
        total: view.activityPage.total,
        hasMore: view.activityPage.hasMore,
    };
}

export function presentGameState({
    chatIdentity,
    serviceView,
    economyReady,
    generationActive,
}: {
    chatIdentity: string;
    serviceView: GameServiceView;
    economyReady: boolean;
    generationActive: boolean;
}): GameClientState {
    return {
        chatIdentity,
        currency: '小白-монет',
        balance: serviceView.balance,
        lockedAmount: serviceView.lockedAmount,
        revision: serviceView.revision,
        eventId: serviceView.eventId,
        ...resolveStatus(serviceView, economyReady),
        generationActive,
        activeGame: presentActiveGame(serviceView.activeGame),
        ...presentGameRecords(serviceView),
    };
}
