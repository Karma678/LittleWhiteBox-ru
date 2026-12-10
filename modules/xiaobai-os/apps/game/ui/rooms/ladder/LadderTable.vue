<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { GameLadderGameView, GameLadderChoice } from '../../../types.js';
import type { GameSettlement } from '../../room-contract.js';
import GameResult from '../../GameResult.vue';
const props = defineProps<{
    game: GameLadderGameView;
    disabledReason: string;
    stepping: boolean;
    settlement: GameSettlement | null;
}>();
defineEmits<{ step: [choice: GameLadderChoice]; cashOut: []; again: []; lobby: []; revealed: [] }>();
const shown = ref({ ...props.game });
const judging = ref(false);
const fell = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
const choices = {
    safe: { name: 'Осторожно', mark: '—' },
    medium: { name: 'Шаг вперёд', mark: '↗' },
    risky: { name: 'Смелый прыжок', mark: '↟' },
};
function judge(land: () => void): void {
    clearTimeout(timer);
    judging.value = true;
    const delay =
        typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 720;
    timer = setTimeout(() => {
        land();
        judging.value = false;
    }, delay);
}
watch(
    () => props.game.completedFloors,
    (next, previous) => {
        if (next > previous) {
            judge(() => {
                shown.value = { ...props.game };
            });
        }
    },
);
watch(
    () => props.settlement,
    (value) => {
        if (!value || value.record.detail.kind !== 'ladder' || value.record.outcome === 'cashed-out') {
            return;
        }
        const last = value.record.detail.steps.at(-1);
        if (last) {
            judge(() => {
                fell.value = !last.success;
                if (last.success) {
                    shown.value = {
                        ...props.game,
                        completedFloors: last.floor,
                        cashoutAmount: last.amountAfterStep,
                        canCashOut: true,
                    };
                }
            });
        }
    },
    { immediate: true },
);
const disabled = computed(
    () => Boolean(props.disabledReason) || props.stepping || judging.value || Boolean(props.settlement),
);
onBeforeUnmount(() => clearTimeout(timer));
</script>
<template>
    <section class="ladder-table">
        <header class="room-heading">
            <small>Ставка: ¤ {{ game.bet }}</small>
        </header>
        <div class="ladder-landscape" :class="{ 'is-climbing': stepping || judging, 'is-fallen': fell }">
            <div class="ladder-prize">
                <span>{{ settlement && !judging ? 'Итог партии:' : shown.canCashOut ? 'Забрать сейчас:' : 'Забрать можно после первого этажа' }}</span>
                <strong>{{ settlement && !judging ? '¤ ' + settlement.record.payout : shown.canCashOut ? '¤ ' + shown.cashoutAmount : 'Старт отсюда' }}</strong>
            </div>
            <div class="ladder-stairs" aria-label="Лестница из пяти этажей">
                <div
                    v-for="floor in 5"
                    :key="floor"
                    class="ladder-stair"
                    :style="{ '--floor': floor }"
                    :class="{
                        'is-done': floor <= shown.completedFloors,
                        'is-next': floor === shown.completedFloors + 1,
                    }"
                >
                    <span>{{ floor }}</span><i v-if="floor === 5" aria-hidden="true">✦</i>
                </div>
                <span
                    class="ladder-traveler"
                    :style="{ '--position': shown.completedFloors }"
                    aria-hidden="true"
                ><i /></span>
            </div>
            <p role="status">
                {{ stepping || judging ? 'Шагаю — посмотрим, устою ли…' : fell ? 'Увы, не вышло. В следующий раз.' : shown.completedFloors === 5 ? 'Все пять этажей пройдены!' : 'Пройдено этажей: ' + shown.completedFloors + ' / 5' }}
            </p>
        </div>
        <GameResult
            v-if="settlement && !judging"
            :record="settlement.record"
            :balance-after="settlement.balanceAfter"
            :disabled="Boolean(disabledReason)"
            @revealed="$emit('revealed')"
            @again="$emit('again')"
            @lobby="$emit('lobby')"
        />
        <template v-else-if="!settlement">
            <div class="ladder-next">
                <h3>Этаж {{ shown.completedFloors + 1 }}: как пойдёте?</h3>
                <p>Успех — идёте выше; неудача — партия обнуляется.</p>
            </div>
            <div class="ladder-paths">
                <button
                    v-for="option in shown.nextChoices"
                    :key="option.choice"
                    type="button"
                    :class="'is-' + option.choice"
                    :disabled="disabled"
                    @click="$emit('step', option.choice)"
                >
                    <i aria-hidden="true">{{ choices[option.choice].mark }}</i><strong>{{ choices[option.choice].name }}</strong><span>{{ option.successProbabilityBps / 100 }}% — пройти</span><small>Выплата при успехе</small><b>¤ {{ option.successAmount }}</b>
                </button>
            </div>
            <button
                type="button"
                class="game-secondary-action ladder-cashout"
                :disabled="disabled || !shown.canCashOut"
                @click="$emit('cashOut')"
            >
                {{ shown.canCashOut ? 'Остановиться и забрать ¤ ' + shown.cashoutAmount : 'Забрать можно после первого этажа' }}
            </button>
        </template>
    </section>
</template>
