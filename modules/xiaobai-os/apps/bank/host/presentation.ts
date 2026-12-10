import type { BankServiceView } from '../application/service.js';
import type {
    BankActivityPageView,
    BankActivityView,
    BankClientState,
    BankClientStatus,
    BankFundPositionView,
    BankRiskView,
} from '../types.js';

const RISK_LABELS: Readonly<Record<BankRiskView, string>> = Object.freeze({
    low: 'Низкий риск',
    medium: 'Средний риск',
    high: 'Высокий риск',
});

const STATUS_LABELS: Readonly<Record<BankClientStatus, string>> = Object.freeze({
    ready: 'Нормально',
    saving: 'Сохраняю',
    unconfirmed: 'Нужно проверить сохранение',
    conflict: 'Данные сохранения изменились',
    loading: 'Загрузка',
    blocked: 'Временно недоступно',
});

function bpsLabel(value: number): string {
    const percent = value / 100;
    return `${value >= 0 ? '+' : ''}${Number.isInteger(percent) ? percent : percent.toFixed(2)}%`;
}

function amountRangeLabel(minimum: number, maximum: number): string {
    return `${minimum.toLocaleString('zh-CN')} - ${maximum.toLocaleString('zh-CN')} 小白-монет`;
}

function status(
    view: BankServiceView,
): { status: BankClientStatus; statusLabel: string; message: string } {
    let next: BankClientStatus = 'ready';
    let message = '';
    if (view.turnConfirmationAbandoned) {
        next = 'conflict';
        message = 'Результат прошлого расчёта всё ещё не подтверждён. Чтобы не задвоить записи, повторить нельзя. Зайдите в SillyTavern заново и сверьте записи банка.';
    } else if (view.writeState === 'loading') {
        next = 'loading';
    } else if (view.writeState === 'failed') {
        next = 'blocked';
        message = 'Данные банка сейчас недоступны, повторите позже.';
    } else if (view.writeState === 'conflict') {
        next = 'conflict';
        message = 'Записи банка на сервере отличаются от текущих. Обновите SillyTavern и продолжите.';
    } else if (view.writeState === 'unconfirmed') {
        next = 'unconfirmed';
        message = 'Пока неизвестно, сохранилось ли прошлое изменение; операции временно недоступны. Сначала проверьте сохранение.';
    } else if (view.writeState === 'saving') {
        next = 'saving';
        message = 'Сохраняем записи банка и счета…';
    } else if (view.unsavedTurns > 0) {
        next = 'blocked';
        message = `Не сохранено в банке ходов: ${view.unsavedTurns}. Повторите расчёт и только потом совершайте операции.`;
    }
    return { status: next, statusLabel: STATUS_LABELS[next], message };
}

function activityView(
    activity: BankServiceView['activities'][number],
    view: BankServiceView,
): BankActivityView {
    const detail = activity.detail;
    const products = detail.kind === 'deposit' ? view.products.deposits : view.products.funds;
    const productName = products.find((product) => product.id === detail.productId)?.name || detail.productId;
    const resultLabel = detail.kind === 'deposit'
        ? detail.outcome === 'matured' ? 'Выплата в срок' : 'Досрочно'
        : `Доход к сроку ${bpsLabel(detail.resolvedReturnBps)}`;
    return {
        id: activity.id,
        ...(activity.sourceStoryId ? { sourceStoryId: activity.sourceStoryId } : {}),
        kind: detail.kind,
        kindLabel: detail.kind === 'deposit' ? 'Срочный вклад' : 'Плавающие инвестиции',
        productName,
        resultLabel,
        amountIn: activity.amountIn,
        payout: activity.payout,
        net: activity.net,
        netLabel: activity.net === 0 ? 'Без изменений' : `${activity.net > 0 ? 'Доход' : 'Убыток'} ${Math.abs(activity.net)} 小白-монет`,
        assistantTurn: activity.assistantTurn,
        turnLabel: `Ход ${activity.assistantTurn}`,
        createdAt: activity.createdAt,
    };
}

export function presentBankActivityPage(view: BankServiceView): BankActivityPageView {
    return {
        activities: view.activities.map((activity) => activityView(activity, view)),
        activityPage: {
            offset: view.activityPage.offset,
            limit: view.activityPage.limit,
            total: view.activityPage.total,
            hasMore: view.activityPage.hasMore,
        },
    };
}

export function presentBankState({
    chatIdentity,
    serviceView,
    generationActive,
}: {
    chatIdentity: string;
    serviceView: BankServiceView;
    generationActive: boolean;
}): BankClientState {
    const deposits = serviceView.deposits.map((position) => ({
        id: position.id,
        productId: position.productId,
        name: position.name,
        principal: position.principal,
        remainingTurns: position.remainingTurns,
        maturityAmount: position.maturityAmount,
        earlyWithdrawalAmount: position.earlyWithdrawalAmount,
        claimable: position.claimable,
        status: position.claimable ? 'claimable' as const : 'locked' as const,
        statusLabel: position.claimable ? 'К получению' : `Осталось ходов: ${position.remainingTurns}`,
    }));
    const investments = serviceView.investments.map((position): BankFundPositionView => {
        const base = {
            id: position.id,
            productId: position.productId,
            name: position.name,
            description: position.description,
            riskLevel: position.riskLevel,
            riskLabel: RISK_LABELS[position.riskLevel],
            principal: position.principal,
            remainingTurns: position.remainingTurns,
        };
        if (!position.claimable) {
            return { ...base, claimable: false, status: 'locked', statusLabel: `Осталось ходов: ${position.remainingTurns}` };
        }
        return {
            ...base,
            claimable: true,
            status: 'claimable',
            statusLabel: 'К получению',
            resolvedReturnBps: position.resolvedReturnBps,
            returnLabel: bpsLabel(position.resolvedReturnBps),
            settlementAmount: position.settlementAmount,
        };
    });
    return {
        chatIdentity,
        currency: '小白-монет',
        balance: serviceView.balance,
        lockedAmount: serviceView.lockedAmount,
        currentTurn: serviceView.currentTurn,
        unsavedTurns: serviceView.unsavedTurns,
        turnConfirmationAbandoned: serviceView.turnConfirmationAbandoned,
        revision: serviceView.revision,
        eventId: serviceView.eventId,
        ...status(serviceView),
        generationActive,
        claimableCount: deposits.filter((position) => position.claimable).length
            + investments.filter((position) => position.claimable).length,
        products: {
            deposits: serviceView.products.deposits.map((product) => ({
                id: product.id,
                name: product.name,
                lockRounds: product.lockRounds,
                lockLabel: `Ответов сюжета: ${product.lockRounds}`,
                interestBps: product.interestBps,
                interestLabel: bpsLabel(product.interestBps),
                earlyPenaltyBps: product.earlyPenaltyBps,
                earlyPenaltyLabel: bpsLabel(-product.earlyPenaltyBps),
                minAmount: product.minAmount,
                maxAmount: product.maxAmount,
                amountLabel: amountRangeLabel(product.minAmount, product.maxAmount),
            })),
            funds: serviceView.products.funds.map((product) => ({
                id: product.id,
                name: product.name,
                description: product.description,
                lockRounds: product.lockRounds,
                lockLabel: `Ответов сюжета: ${product.lockRounds}`,
                returnMinBps: product.returnRangeBps.min,
                returnMaxBps: product.returnRangeBps.max,
                returnLabel: `${bpsLabel(product.returnRangeBps.min)} ~ ${bpsLabel(product.returnRangeBps.max)}`,
                riskLevel: product.riskLevel,
                riskLabel: RISK_LABELS[product.riskLevel],
                minAmount: product.minAmount,
                maxAmount: product.maxAmount,
                amountLabel: amountRangeLabel(product.minAmount, product.maxAmount),
            })),
        },
        deposits,
        investments,
        ...presentBankActivityPage(serviceView),
    };
}
