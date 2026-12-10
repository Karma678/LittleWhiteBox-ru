<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { GameDiceRecordDetailView, GameRecordView } from '../../../types.js';
import Die from './Die.vue';
import DiceCall from './DiceCall.vue';
import GameResult from '../../GameResult.vue';
import { diceCall, diceMatch } from './bid-presentation.js';
import { gameDiceRevealTimeline } from '../../game-motion.js';
const props = defineProps<{
    record: GameRecordView;
    detail: GameDiceRecordDetailView;
    balanceAfter: number;
    disabled: boolean;
}>();
defineEmits<{ again: []; lobby: []; revealed: [] }>();
const counted = ref(false);
const revealed = ref(false);
const timers: ReturnType<typeof setTimeout>[] = [];
const enough = computed(() => props.detail.matchingDiceCount >= props.detail.finalBid.count);
const wildcard = computed(
    () => [...props.detail.dealerDice, ...props.detail.playerDice].filter((die) => die === 1).length,
);
function finish(): void {
    counted.value = true;
    revealed.value = true;
    timers.forEach(clearTimeout);
}
onMounted(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finish();
        return;
    }
    const timeline = gameDiceRevealTimeline(5);
    timers.push(
        setTimeout(() => {
            counted.value = true;
        }, timeline.countAt),
        setTimeout(() => {
            revealed.value = true;
        }, timeline.verdictAt),
    );
});
onBeforeUnmount(() => timers.forEach(clearTimeout));
</script>
<template>
    <section class="dice-showdown" aria-label="Результат вскрытия">
        <DiceCall :bid="detail.finalBid" :speaker="detail.finalBid.by === 'player' ? 'Вы' : 'Другая сторона'" />
        <div class="dice-reveal-hand">
            <span>Кости соперника</span>
            <div class="game-dice-row">
                <Die
                    v-for="(die, index) in detail.dealerDice"
                    :key="index"
                    :value="die"
                    :delay="index * 45"
                    :highlight="counted && diceMatch(die, detail.finalBid.face)"
                />
            </div>
        </div>
        <div class="dice-reveal-hand">
            <span>Твои кости</span>
            <div class="game-dice-row">
                <Die
                    v-for="(die, index) in detail.playerDice"
                    :key="index"
                    :value="die"
                    :delay="index * 45"
                    :highlight="counted && diceMatch(die, detail.finalBid.face)"
                />
            </div>
        </div>
        <p v-if="counted" class="dice-verdict">
            В сумме {{ enough ? 'набралось' : 'набралось только' }}<strong>{{ diceCall({ count: detail.matchingDiceCount, face: detail.finalBid.face }) }}</strong> — {{ enough ? 'этого хватает' : 'этого мало' }}.<small>Джокеров-единиц: {{ wildcard }} · {{ detail.challenger === 'player' ? 'вскрытие ваше' : 'вскрытие соперника' }}</small>
        </p>
        <GameResult
            v-if="revealed"
            :record="record"
            :balance-after="balanceAfter"
            :disabled="disabled"
            @revealed="$emit('revealed')"
            @again="$emit('again')"
            @lobby="$emit('lobby')"
        />
        <button v-else type="button" class="game-skip-reveal" @click="finish">Показать результат сразу</button>
    </section>
</template>
