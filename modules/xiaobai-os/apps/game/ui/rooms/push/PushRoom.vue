<script setup lang="ts">
import { computed } from 'vue';
import type { GameRoomProps, GameAction } from '../../room-contract.js';
import { gameInfo } from '../../../catalog.js';
import GameEntry from '../../GameEntry.vue';
import PushTable from './PushTable.vue';
const props = defineProps<GameRoomProps>();
defineEmits<{ action: [action: GameAction]; again: []; lobby: []; revealed: []; resume: [] }>();
const game = computed(() =>
    props.settlement?.before.kind === 'push'
        ? props.settlement.before
        : props.state.activeGame?.kind === 'push'
          ? props.state.activeGame
          : null,
);
</script>
<template>
    <PushTable
        v-if="game"
        :key="game.id"
        :game="game"
        :disabled-reason="disabledReason"
        :settlement="settlement"
        :drawing="inFlight?.endpoint === 'game/push/draw'"
        @draw="$emit('action', { endpoint: 'game/push/draw', payload: { gameId: game.id } })"
        @cash-out="$emit('action', { endpoint: 'game/push/cash-out', payload: { gameId: game.id } })"
        @revealed="$emit('revealed')"
        @again="$emit('again')"
        @lobby="$emit('lobby')"
    />
    <GameEntry
        v-else
        kind="push"
        :minimum="50"
        :maximum="50"
        :step="1"
        :initial="50"
        :chips="[50]"
        :balance="state.balance"
        :disabled-reason="disabledReason"
        :other-game="state.activeGame ? gameInfo(state.activeGame.kind).name : ''"
        :rules="[ 'Десять карт: семь золотых и три бомбы. Ставка в партии — 50 小白-монет.', 'Каждая золотая карта приносит 50 小白-монет. Можно остановиться в любой момент и забрать накопленное.', 'Попадётся бомба — из партии не забрать ничего. Если найти все семь золотых, всё считается автоматически.' ]"
        @start="$emit('action', { endpoint: 'game/push/start' })"
        @resume="$emit('resume')"
    />
</template>
