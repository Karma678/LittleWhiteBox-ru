<script setup lang="ts">
import { computed } from 'vue';
import type { GameRoomProps, GameAction } from '../../room-contract.js';
import { gameInfo } from '../../../catalog.js';
import GameEntry from '../../GameEntry.vue';
import DiceTable from './DiceTable.vue';
import DiceShowdown from './DiceShowdown.vue';
const props = defineProps<GameRoomProps>();
defineEmits<{ action: [action: GameAction]; again: []; lobby: []; revealed: []; resume: [] }>();
const game = computed(() => (props.state.activeGame?.kind === 'dice' ? props.state.activeGame : null));
const result = computed(() => (props.settlement?.record.detail.kind === 'dice' ? props.settlement : null));
const opening = computed(() => props.inFlight?.endpoint === 'game/dice/challenge');
</script>
<template>
    <DiceShowdown
        v-if="result && result.record.detail.kind === 'dice'"
        :record="result.record"
        :detail="result.record.detail"
        :balance-after="result.balanceAfter"
        :disabled="Boolean(disabledReason)"
        @revealed="$emit('revealed')"
        @again="$emit('again')"
        @lobby="$emit('lobby')"
    />
    <section v-else-if="opening" class="dice-opening" role="status">
        <span class="dice-cup is-shaking" aria-hidden="true" />
        <h2>Вскрываем — и всё ясно</h2>
        <p>После подтверждения обе стороны открывают кости.</p>
    </section>
    <DiceTable
        v-else-if="game"
        :game="game"
        :disabled-reason="disabledReason"
        :busy="Boolean(inFlight)"
        @bid="(bid) => $emit('action', { endpoint: 'game/dice/bid', payload: { gameId: game!.id, bid } })"
        @challenge="$emit('action', { endpoint: 'game/dice/challenge', payload: { gameId: game!.id } })"
    />
    <GameEntry
        v-else
        kind="dice"
        :minimum="50"
        :maximum="500"
        :step="10"
        :initial="50"
        :chips="[50, 100, 200, 500]"
        :balance="state.balance"
        :disabled-reason="disabledReason"
        :other-game="state.activeGame ? gameInfo(state.activeGame.kind).name : ''"
        :rules="[ 'У каждого пять костей, и видеть можно только свои. По очереди называйте, сколько костей какой грани есть у вас двоих вместе.', 'Единица — джокер; ставки могут только расти. Не верите сопернику — вскрывайте: если костей меньше, проиграл назвавший; если хватает — проиграл вскрывший.', 'При победе возвращается 1,8 ставки (включая саму ставку); при проигрыше ставка уходит сопернику.' ]"
        @start="(bet) => $emit('action', { endpoint: 'game/dice/start', payload: { bet } })"
        @resume="$emit('resume')"
    />
</template>
