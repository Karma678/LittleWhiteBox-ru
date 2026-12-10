<script setup lang="ts">
import type { GameRecordDetailView } from '../../../types.js';
import Die from './Die.vue';
import { diceCall, diceMatch } from './bid-presentation.js';
defineProps<{ detail: GameRecordDetailView }>();
</script>
<template>
    <div v-if="detail.kind === 'dice'" class="dice-record">
        <p>
            {{ detail.finalBid.by === 'player' ? 'Ваша' : 'Соперника' }} ставка {{ diceCall(detail.finalBid) }} · {{ detail.challenger === 'player' ? 'вскрываете вы' : 'вскрывает соперник' }}
        </p>
        <p>
            Фактически есть {{ diceCall({ count: detail.matchingDiceCount, face: detail.finalBid.face }) }} (единица — джокер)
        </p>
        <span>Кости соперника</span>
        <div class="game-dice-row">
            <Die
                v-for="(die, i) in detail.dealerDice"
                :key="i"
                :value="die"
                :animate="false"
                :highlight="diceMatch(die, detail.finalBid.face)"
            />
        </div>
        <span>Твои кости</span>
        <div class="game-dice-row">
            <Die
                v-for="(die, i) in detail.playerDice"
                :key="i"
                :value="die"
                :animate="false"
                :highlight="diceMatch(die, detail.finalBid.face)"
            />
        </div>
    </div>
</template>
