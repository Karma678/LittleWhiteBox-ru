import { listTavernShopCatalog } from '../../../../../shared/shop/shop-catalog';
import {
    isTavernShopActivationActive,
    tavernShopRemainingRounds,
    type TavernShopActivation,
    type TavernShopCategory,
    type TavernShopInventoryState,
    type TavernShopItem,
} from '../../../../../shared/shop/shop-types';

export interface TavernShopShelfRow {
    item: TavernShopItem;
    categoryLabel: string;
    durationLabel: string;
    purchaseLimitReached: boolean;
}

export interface TavernShopActivationRow {
    item: TavernShopItem;
    activation: TavernShopActivation;
    parameterSummary: string;
    durationLabel: string;
    remainingRounds: number | null;
    finalRound: boolean;
    canDeactivate: boolean;
}

export interface TavernShopInventoryRow {
    item: TavernShopItem;
    quantity: number;
    activationCount: number;
}

const CATEGORY_LABELS: Record<TavernShopCategory, string> = {
    emotion: 'Предмет настроения',
    memory: 'Предмет памяти',
    information: 'Предмет сведений',
    behavior: 'Предмет характера',
    scene: 'Предмет сцены',
    ultimate: 'Сокровище лавки',
    'world-cognition': 'Предмет познания мира',
    physics: 'Предмет мироздания',
};

export function tavernShopCategoryLabel(category: TavernShopCategory): string {
    return CATEGORY_LABELS[category];
}

export function tavernShopDurationLabel(item: TavernShopItem): string {
    if (item.duration.kind === 'turns') {
        return item.duration.rounds === 1 ? 'Одноразовый · следующий основной ход' : `Основных ходов: ${item.duration.rounds}`;
    }
    if (item.duration.kind === 'manual') {return 'Действует постоянно · можно отключить';}
    return 'Действует навсегда · отключить нельзя';
}

function parameterSummary(item: TavernShopItem, activation: TavernShopActivation): string {
    return item.inputs
        .map((input) => `${input.label}：${activation.parameters[input.key] || '—'}`)
        .join(' · ');
}

export function projectTavernShopShelf(state: TavernShopInventoryState): TavernShopShelfRow[] {
    return listTavernShopCatalog().map((item) => {
        const entry = state.items[item.id];
        const acquiredCount = (entry?.quantity || 0) + (entry?.activations.length || 0);
        return {
            item,
            categoryLabel: tavernShopCategoryLabel(item.category),
            durationLabel: tavernShopDurationLabel(item),
            purchaseLimitReached: item.purchaseLimit !== undefined && acquiredCount >= item.purchaseLimit,
        };
    });
}

export function projectTavernShopInventory(
    state: TavernShopInventoryState,
    currentTurn: number,
): {
    active: TavernShopActivationRow[];
    held: TavernShopInventoryRow[];
    exhausted: TavernShopInventoryRow[];
} {
    const active: TavernShopActivationRow[] = [];
    const held: TavernShopInventoryRow[] = [];
    const exhausted: TavernShopInventoryRow[] = [];
    for (const item of listTavernShopCatalog()) {
        const entry = state.items[item.id];
        if (!entry) {continue;}
        const activeActivations = entry.activations.filter((activation) => (
            isTavernShopActivationActive(activation, item, currentTurn)
        ));
        for (const activation of activeActivations) {
            const remainingRounds = tavernShopRemainingRounds(activation, item, currentTurn);
            active.push({
                item,
                activation,
                parameterSummary: parameterSummary(item, activation),
                durationLabel: item.duration.kind === 'turns'
                    ? `Осталось основных ходов: ${Math.max(0, Number(remainingRounds) || 0)}`
                    : tavernShopDurationLabel(item),
                remainingRounds,
                finalRound: remainingRounds === 1,
                canDeactivate: item.duration.kind === 'manual',
            });
        }
        if (entry.quantity > 0) {
            held.push({ item, quantity: entry.quantity, activationCount: entry.activations.length });
        }
        if (entry.quantity === 0 && activeActivations.length === 0 && entry.activations.length > 0) {
            exhausted.push({ item, quantity: 0, activationCount: entry.activations.length });
        }
    }
    active.sort((left, right) => (
        left.activation.activatedAt - right.activation.activatedAt
        || left.activation.id.localeCompare(right.activation.id)
    ));
    return { active, held, exhausted };
}
