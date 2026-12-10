<script setup lang="ts">
import type { GameDiceBidView } from '../../../types.js';
import { diceCall } from './bid-presentation.js';
import Die from './Die.vue';
defineProps<{ bid: GameDiceBidView; speaker: string }>();
</script>
<template>
    <div class="dice-call" role="group" :aria-label="speaker + ' — ставка ' + diceCall(bid)">
        <h3>{{ speaker }} — ставка {{ diceCall(bid) }}</h3>
        <div class="dice-call-dice" aria-hidden="true">
            <Die v-for="n in bid.count" :key="n" :value="bid.face" :animate="false" />
        </div>
        <p>Количество считается на двоих вместе.</p>
    </div>
</template>
