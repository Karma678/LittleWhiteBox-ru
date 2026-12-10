<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { GamePushGameView } from '../../../types.js';
import type { GameSettlement } from '../../room-contract.js';
import GameResult from '../../GameResult.vue';
const props = defineProps<{
    game: GamePushGameView;
    disabledReason: string;
    drawing: boolean;
    settlement: GameSettlement | null;
}>();
defineEmits<{ draw: []; cashOut: []; again: []; lobby: []; revealed: [] }>();
const shown = ref({ ...props.game });
const face = ref<'coin' | 'bomb' | null>(null);
const turning = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
function reveal(nextFace: 'coin' | 'bomb', land: () => void): void {
    clearTimeout(timer);
    face.value = nextFace;
    turning.value = true;
    const delay =
        typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 660;
    timer = setTimeout(() => {
        land();
        turning.value = false;
    }, delay);
}
watch(
    () => props.drawing,
    (value) => {
        if (value) {
            face.value = null;
        }
    },
);
watch(
    () => props.game.revealedCoins,
    (next, previous) => {
        if (next > previous) {
            reveal('coin', () => {
                shown.value = { ...props.game };
            });
        }
    },
);
watch(
    () => props.settlement,
    (value) => {
        if (!value || value.record.detail.kind !== 'push') {
            return;
        }
        if (value.record.outcome === 'cashed-out') {
            return;
        }
        reveal(value.record.outcome === 'busted' ? 'bomb' : 'coin', () => {
            if (value.record.detail.kind !== 'push') {
                return;
            }
            shown.value = {
                ...props.game,
                revealedCoins: value.record.detail.revealedCoins,
                cashoutAmount: value.record.payout,
            };
        });
    },
    { immediate: true },
);
const disabled = computed(
    () => Boolean(props.disabledReason) || props.drawing || turning.value || Boolean(props.settlement),
);
const risk = computed(() =>
    (shown.value.nextBombProbabilityBps / 100).toLocaleString('zh-CN', { maximumFractionDigits: 2 }),
);
onBeforeUnmount(() => clearTimeout(timer));
</script>
<template>
    <section class="push-table">
        <header class="room-heading">
            <small>Ставка: ¤ {{ game.bet }}</small>
        </header>
        <div class="push-felt">
            <div class="push-pot">
                <span>{{ settlement && !turning ? 'Итог партии:' : 'Забрать сейчас:' }}</span><strong>¤ {{ shown.cashoutAmount }}</strong>
            </div>
            <div class="push-card-stage">
                <div class="push-deck" aria-hidden="true"><i /><i /><i /></div>
                <div
                    class="push-card"
                    :class="{ 'is-turning': turning, 'is-revealed': face, 'is-waiting': drawing }"
                >
                    <div class="push-card-inner">
                        <span class="push-card-back" aria-hidden="true"><b>¤</b></span>
                        <span
                            class="push-card-face"
                            :class="{ 'is-bomb': face === 'bomb' }"
                            aria-hidden="true"
                        ><b>{{ face === 'bomb' ? '✹' : '¤' }}</b><small>{{ face === 'bomb' ? 'Бомба' : '+50' }}</small></span>
                    </div>
                </div>
            </div>
            <p class="push-table-talk" role="status">
                {{ drawing ? 'Карта ещё не открыта, подождите…' : turning ? 'Открываем…' : face === 'bomb' ? 'Ох, бомба.' : face === 'coin' ? 'Золотая! Ещё одну?' : 'Карты перетасованы — тяните на удачу.' }}
            </p>
            <div class="push-coins" :aria-label="'Найдено золотых: ' + shown.revealedCoins">
                <span
                    v-for="n in 7"
                    :key="n"
                    :class="{ 'is-found': n <= shown.revealedCoins }"
                    aria-hidden="true"
                >¤</span>
            </div>
        </div>
        <GameResult
            v-if="settlement && !turning"
            :record="settlement.record"
            :balance-after="settlement.balanceAfter"
            :disabled="Boolean(disabledReason)"
            @revealed="$emit('revealed')"
            @again="$emit('again')"
            @lobby="$emit('lobby')"
        />
        <template v-else-if="!settlement">
            <div class="push-odds">
                <span>Осталось <b>{{ shown.remainingCards }}</b> карт, из них
                    <b>{{ shown.remainingBombs }}</b> с бомбами</span><small>Вероятность бомбы на следующей карте: {{ risk }}%</small>
            </div>
            <div class="room-actions">
                <button type="button" class="game-primary-action" :disabled="disabled" @click="$emit('draw')">
                    {{ shown.revealedCoins ? 'Ещё карту' : 'Первая карта' }}
                </button>
                <button
                    type="button"
                    class="game-secondary-action"
                    :disabled="disabled || !game.legalActions.includes('cash-out')"
                    @click="$emit('cashOut')"
                >
                    Забрать ¤ {{ shown.cashoutAmount }}
                </button>
            </div>
            <p class="game-help">Каждая золотая карта: +50; попадётся бомба — партия обнуляется.</p>
        </template>
    </section>
</template>
