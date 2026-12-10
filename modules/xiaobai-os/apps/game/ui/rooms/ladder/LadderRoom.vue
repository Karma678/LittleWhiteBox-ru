<script setup lang="ts">
import { computed } from 'vue';
import type { GameRoomProps, GameAction } from '../../room-contract.js';
import { gameInfo } from '../../../catalog.js';
import GameEntry from '../../GameEntry.vue';
import LadderTable from './LadderTable.vue';
const props = defineProps<GameRoomProps>();
defineEmits<{ action: [action: GameAction]; again: []; lobby: []; revealed: []; resume: [] }>();
const game = computed(() =>
    props.settlement?.before.kind === 'ladder'
        ? props.settlement.before
        : props.state.activeGame?.kind === 'ladder'
          ? props.state.activeGame
          : null,
);
</script>
<template>
    <LadderTable
        v-if="game"
        :key="game.id"
        :game="game"
        :disabled-reason="disabledReason"
        :settlement="settlement"
        :stepping="inFlight?.endpoint === 'game/ladder/step'"
        @step="
            (choice) =>
                $emit('action', { endpoint: 'game/ladder/step', payload: { gameId: game!.id, choice } })
        "
        @cash-out="$emit('action', { endpoint: 'game/ladder/cash-out', payload: { gameId: game!.id } })"
        @revealed="$emit('revealed')"
        @again="$emit('again')"
        @lobby="$emit('lobby')"
    />
    <GameEntry
        v-else
        kind="ladder"
        :minimum="30"
        :maximum="300"
        :step="10"
        :initial="30"
        :chips="[30, 50, 100, 300]"
        :balance="state.balance"
        :disabled-reason="disabledReason"
        :other-game="state.activeGame ? gameInfo(state.activeGame.kind).name : ''"
        :rules="[ 'Пять этажей, и на каждом можно выбрать путь. Чем ниже шанс, тем больше награда за успех.', 'Пройдя первый этаж, можно остановиться и забрать награду; пойдёте дальше — при неудаче партия обнуляется.', 'На вершине всё считается автоматически; за партию можно вернуть не больше 50 000 小白-монет. Даже осторожный путь может не получиться.' ]"
        @start="(bet) => $emit('action', { endpoint: 'game/ladder/start', payload: { bet } })"
        @resume="$emit('resume')"
    />
</template>
