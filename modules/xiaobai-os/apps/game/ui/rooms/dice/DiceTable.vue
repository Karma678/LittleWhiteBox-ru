<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { GameDiceGameView, GameDiceBidFace, GameDiceBidView } from '../../../types.js';
import Die from './Die.vue';
import DiceCall from './DiceCall.vue';
import { availableFaces, diceCall } from './bid-presentation.js';
const props = defineProps<{ game: GameDiceGameView; disabledReason: string; busy: boolean }>();
const emit = defineEmits<{ bid: [bid: GameDiceBidView]; challenge: [] }>();
const count = ref(props.game.legalBids[0]?.count || 1);
const face = ref<GameDiceBidFace>(props.game.legalBids[0]?.face || 2);
const current = computed(() => props.game.bids.at(-1));
const counts = computed(() => [...new Set(props.game.legalBids.map((bid) => bid.count))]);
const faces = computed(() => availableFaces(props.game.legalBids, count.value));
watch(
    () => props.game.legalBids,
    () => {
        if (!counts.value.includes(count.value)) {
            count.value = counts.value[0] || 1;
        }
        if (!faces.value.includes(face.value)) {
            face.value = faces.value[0] || 2;
        }
    },
    { immediate: true },
);
function changeCount(delta: number): void {
    const next = counts.value[counts.value.indexOf(count.value) + delta];
    if (next === undefined) {
        return;
    }
    count.value = next;
    if (!faces.value.includes(face.value)) {
        face.value = faces.value[0];
    }
}
function bid(): void {
    if (!props.disabledReason && faces.value.includes(face.value)) {
        emit('bid', { count: count.value, face: face.value });
    }
}
</script>
<template>
    <section class="dice-table" aria-label="Стол для блефа на костях">
        <p class="dice-stake">Ставка: ¤ {{ game.bet }}</p>
        <div class="dice-opponent">
            <span class="dice-cup" aria-hidden="true" />
            <div>
                <strong>Соперник</strong><small>{{ busy ? 'Думает, как ответить на вашу ставку…' : current ? 'Ваш ход: поддержать ставку или вскрыть?' : 'Кости брошены — называйте первым.' }}</small>
            </div>
            <span class="dice-hidden-count">5 закрытых костей</span>
        </div>
        <DiceCall v-if="current" :bid="current" :speaker="current.by === 'dealer' ? 'Другая сторона' : 'Вы'" />
        <div v-else class="dice-first-call">
            <span>Ваш ход</span>
            <p>Угадайте, сколько у вас двоих<br>костей хотя бы с одинаковой гранью?</p>
        </div>
        <div class="dice-own-hand">
            <small>Твои кости</small>
            <div class="game-dice-row">
                <Die v-for="(die, index) in game.playerDice" :key="index" :value="die" :delay="index * 45" />
            </div>
            <p><span class="dice-wild-dot" />Единица — джокер: при вскрытии считается названной гранью.</p>
        </div>
        <div v-if="game.legalActions.includes('bid')" class="dice-builder">
            <div class="dice-builder-label">
                <strong>Этот ход — ваш</strong><span>Минимум костей: {{ count }}</span>
            </div>
            <div class="dice-number-picker">
                <button
                    type="button"
                    aria-label="Меньше на одну"
                    :disabled="Boolean(disabledReason) || count === counts[0]"
                    @click="changeCount(-1)"
                >
                    −
                </button><strong>{{ count }}<small> шт.</small></strong><button
                    type="button"
                    aria-label="Больше на одну"
                    :disabled="Boolean(disabledReason) || count === counts.at(-1)"
                    @click="changeCount(1)"
                >
                    +
                </button>
            </div>
            <div class="dice-face-picker" role="group" aria-label="Какую грань назвать">
                <button
                    v-for="option in [2, 3, 4, 5, 6] as const"
                    :key="option"
                    type="button"
                    :aria-label="option + ' очков'"
                    :aria-pressed="face === option"
                    :disabled="Boolean(disabledReason) || !faces.includes(option)"
                    @click="face = option"
                >
                    <Die :value="option" :animate="false" />
                </button>
            </div>
            <div class="dice-turn-actions">
                <button
                    type="button"
                    class="game-primary-action"
                    :disabled="Boolean(disabledReason) || !faces.includes(face)"
                    @click="bid"
                >
                    Назвать: {{ diceCall({ count, face }) }}
                </button><button
                    v-if="game.legalActions.includes('challenge')"
                    type="button"
                    class="dice-open-cup"
                    :disabled="Boolean(disabledReason)"
                    @click="$emit('challenge')"
                >
                    Вскрыть<small>Не верю, что столько есть</small>
                </button>
            </div>
        </div>
        <div v-else class="dice-last-call">
            <p>Дальше называть некуда — вскрываем.</p>
            <button
                type="button"
                class="game-primary-action"
                :disabled="Boolean(disabledReason)"
                @click="$emit('challenge')"
            >
                Вскрыть
            </button>
        </div>
        <details class="game-small-rules">
            <summary>Правила и история ставок</summary>
            <p>Ставка больше, если костей названо больше или столько же, но грань старше. Единица — только джокер, отдельно её не называют.</p>
            <ol class="dice-call-history">
                <li v-for="(call, index) in game.bids" :key="index">
                    <span>{{ call.by === 'player' ? 'Вы' : 'Соперник' }}</span><strong>{{ diceCall(call) }}</strong>
                </li>
            </ol>
        </details>
    </section>
</template>
