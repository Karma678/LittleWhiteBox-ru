<script setup lang="ts">
import { computed, ref } from 'vue';
import type { GameKind } from '../types.js';
import { gameRoom } from './room-catalog.js';
const COPY = { balance: (amount: number) => `Доступно 小白-монет: ${amount.toLocaleString('zh-CN')}` };
const props = defineProps<{
    kind: GameKind;
    minimum: number;
    maximum: number;
    step: number;
    initial: number;
    chips: number[];
    rules: string[];
    balance: number;
    disabledReason: string;
    otherGame: string;
}>();
defineEmits<{ start: [bet: number]; resume: [] }>();
const bet = ref(props.initial);
const room = computed(() => gameRoom(props.kind));
const reason = computed(
    () =>
        props.disabledReason ||
        (!Number.isSafeInteger(bet.value) ||
        bet.value < props.minimum ||
        bet.value > props.maximum ||
        bet.value % props.step !== 0
            ? `Выберите от ${props.minimum} до ${props.maximum}, шаг — ${props.step} 小白-монет.`
            : props.balance < bet.value
              ? '小白-монет не хватает — выберите ставку поменьше.'
              : ''),
);
</script>
<template>
    <section class="game-entry" :class="'is-' + room.tone">
        <div class="game-entry-art">
            <img :src="room.artwork" alt="">
        </div>
        <ol class="game-entry-rules">
            <li v-for="rule in rules" :key="rule">{{ rule }}</li>
        </ol>
        <div v-if="otherGame" class="game-entry-blocked">
            <p>Ещё идёт партия «{{ otherGame }}» — можно пока осмотреться и вернуться позже.</p>
            <button type="button" class="game-primary-action" @click="$emit('resume')">Продолжить ту партию</button>
        </div>
        <div v-else class="game-entry-stake">
            <h3>{{ minimum === maximum ? 'Вход в партию' : 'Ставка в партии' }}</h3>
            <div v-if="minimum !== maximum" class="game-stake-chips" aria-label="Выбрать ставку">
                <button
                    v-for="chip in chips"
                    :key="chip"
                    type="button"
                    :aria-pressed="bet === chip"
                    @click="bet = chip"
                >
                    <span>{{ chip }}</span>
                </button>
            </div>
            <label v-if="minimum !== maximum" class="game-stake-input"><span>Своя</span><input
                v-model.number="bet"
                type="number"
                :min="minimum"
                :max="maximum"
                :step="step"
                aria-label="Ставка в партии"
            ><span>小白-монет</span></label>
            <p class="game-entry-balance">{{ COPY.balance(balance) }}</p>
            <button
                type="button"
                class="game-primary-action game-start"
                :disabled="Boolean(reason)"
                @click="$emit('start', bet)"
            >
                Ставка {{ bet || '—' }} · Начать
            </button>
            <p v-if="reason" class="game-inline-note" role="status">{{ reason }}</p>
        </div>
    </section>
</template>
