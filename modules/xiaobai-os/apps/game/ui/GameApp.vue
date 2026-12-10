<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch, type Component } from 'vue';
import { useAppBack } from '../../../shell/app-src/navigation/app-navigation.js';
import type { XiaobaiOsAppProps } from '../../../shell/app-contract.js';
import type { GameClientState } from '../types.js';
import type { GameAction } from './room-contract.js';
import { createGameClient } from './game-client.js';
import { gameEntry, type GameEntryId } from './room-catalog.js';
import GameLobby from './GameLobby.vue';
import GameRecords from './GameRecords.vue';
import './game.css';
import { observeBackgroundTask } from '../../../../../shared/common/async-errors.js';


const props = defineProps<XiaobaiOsAppProps>();
const client = createGameClient(props.bridge, props.initialState as GameClientState);
const {
    state,
    settlement,
    funds,
    inFlight,
    reading,
    loadingMore,
    busy,
    error,
    recordsError,
    failed,
    disabledReason,
    needsSave,
    refreshDisabled,
} = client;
const scroll = ref<HTMLElement | null>(null);
let lobbyScroll = 0;
const page = ref<'lobby' | 'room' | 'records'>(state.value.activeGame ? 'room' : 'lobby');
const selected = ref<GameEntryId | null>(state.value.activeGame?.kind || null);
const roomComponent = shallowRef<Component | null>(null);
const roomError = ref('');
const roomLoading = ref(false);
let loadGeneration = 0;
const room = computed(() => (selected.value ? gameEntry(selected.value) : null));
const standaloneRoom = computed(() => page.value === 'room' && room.value?.mode === 'standalone');
async function loadRoom(): Promise<void> {
    const definition = room.value;
    const generation = ++loadGeneration;
    roomComponent.value = null;
    roomError.value = '';
    if (!definition) {
        return;
    }
    roomLoading.value = true;
    try {
        const module = await definition.load();
        if (generation === loadGeneration) {
            roomComponent.value = module.default;
        }
    } catch {
        if (generation === loadGeneration) {
            roomError.value = 'Игра пока не открылась — попробуйте ещё раз.';
        }
    } finally {
        if (generation === loadGeneration) {
            roomLoading.value = false;
        }
    }
}
watch([page, selected, () => Boolean(state.value.activeGame), () => Boolean(settlement.value)], (_, previous) => {
    if (previous[0] === 'lobby') {
        lobbyScroll = scroll.value?.scrollTop || 0;
    }
    observeBackgroundTask(nextTick(() => {
        scroll.value?.scrollTo({ top: page.value === 'lobby' ? lobbyScroll : 0 });
    }), { source: import.meta.url, operation: "callback" });
});
watch(selected, loadRoom, { immediate: true });
watch(settlement, (value) => {
    if (value) {
        selected.value = value.record.game;
    }
});
watch(
    () => state.value.chatIdentity,
    () => {
        lobbyScroll = 0;
        selected.value = state.value.activeGame?.kind || null;
        page.value = selected.value ? 'room' : 'lobby';
        observeBackgroundTask(nextTick(() => {
            lobbyScroll = 0;
            scroll.value?.scrollTo({ top: 0 });
        }), { source: import.meta.url, operation: "callback" });
    },
);
function open(kind: GameEntryId): void {
    selected.value = kind;
    page.value = 'room';
}
function leave(target: 'lobby' | 'records'): void {
    client.dismissSettlement();
    page.value = target;
}
useAppBack(() => {
    if (page.value === 'lobby') { return false; }
    leave('lobby'); return true;
});
function resume(): void {
    if (state.value.activeGame) {
        open(state.value.activeGame.kind);
    }
}
function again(): void {
    client.dismissSettlement();
}
async function act(action: GameAction): Promise<void> {
    await client.act(action);
}
onBeforeUnmount(() => {
    loadGeneration += 1;
    client.dispose();
});
</script>
<template>
    <main class="game-app" :class="{ 'game-app-standalone': standaloneRoom }">
        <header v-if="!standaloneRoom" class="game-header">
            <h1>{{ page === 'room' ? room?.name : 'Игра' }}</h1>
            <div class="game-funds" aria-label="Доступные 小白-монеты">
                <strong>¤ {{ funds.balance.toLocaleString('zh-CN') }}</strong>
            </div>
        </header>
        <nav v-if="!standaloneRoom" class="game-nav" aria-label="Страница игры">
            <button
                type="button"
                :aria-current="page === 'lobby' ? 'page' : undefined"
                @click="leave('lobby')"
            >
                Лобби
            </button>
            <button
                v-if="state.activeGame"
                type="button"
                :aria-current="page === 'room' && selected === state.activeGame.kind ? 'page' : undefined"
                @click="resume"
            >
                Продолжить <i />
            </button>
            <button
                type="button"
                :aria-current="page === 'records' ? 'page' : undefined"
                @click="leave('records')"
            >
                Журнал
            </button>
        </nav>
        <aside v-if="!standaloneRoom && (state.message || error || state.generationActive)" class="game-notice" role="status">
            <p>{{ error || state.message || 'История ещё отвечает; когда закончит, можно продолжить игру.' }}</p>
            <button v-if="needsSave" type="button" :disabled="busy" @click="client.confirmSave">
                {{ reading ? 'Проверяю…' : state.status === 'save-failed' ? 'Повторить сохранение' : 'Проверить сохранение' }}
            </button>
            <button
                v-else-if="failed"
                type="button"
                :disabled="busy || state.generationActive"
                @click="client.retry"
            >
                Повторить действие
            </button>
            <button
                v-if="!needsSave && state.status !== 'conflict'"
                type="button"
                :disabled="refreshDisabled"
                @click="client.refresh"
            >
                Перезагрузить
            </button>
        </aside>
        <div ref="scroll" class="game-scroll">
            <GameLobby v-show="page === 'lobby'" :key="state.chatIdentity" :active-game="state.activeGame" @open="open" />
            <GameRecords
                v-if="page === 'records'"
                :records="state.records"
                :total="state.total"
                :has-more="state.hasMore"
                :loading-more="loadingMore"
                :error="recordsError"
                @load-more="client.loadMore"
            />
            <template v-else-if="page === 'room'">
                <div v-if="roomLoading" class="game-empty" role="status"><p>Готовлю стол…</p></div>
                <div v-else-if="roomError" class="game-empty" role="status">
                    <p>{{ roomError }}</p>
                    <button type="button" @click="loadRoom">Открыть заново</button>
                </div>
                <component
                    :is="roomComponent"
                    v-else-if="roomComponent && room?.mode === 'wager'"
                    :state="state"
                    :disabled-reason="disabledReason"
                    :in-flight="inFlight"
                    :settlement="settlement?.record.game === selected ? settlement : null"
                    @revealed="client.revealComplete"
                    @action="act"
                    @again="again"
                    @lobby="leave('lobby')"
                    @resume="resume"
                />
            </template>
            <KeepAlive :key="state.chatIdentity" :max="1">
                <component :is="roomComponent" v-if="standaloneRoom && roomComponent && !roomLoading && !roomError" :key="selected!" :bridge="props.bridge" :chat-identity="state.chatIdentity" :generation-active="state.generationActive" />
            </KeepAlive>
        </div>
    </main>
</template>
