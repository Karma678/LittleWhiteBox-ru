<script setup lang="ts">
import { computed, ref } from 'vue';
import type { GameActiveGameView } from '../types.js';
import { GAME_ENTRIES, gameRoom, type GameEntryId } from './room-catalog.js';
defineProps<{ activeGame: GameActiveGameView | null }>();
defineEmits<{ open: [kind: GameEntryId] }>();
const search = ref('');
const category = ref('Все');
const categories = ['Все', ...new Set(GAME_ENTRIES.map((room) => room.category))];
const visible = computed(() =>
    GAME_ENTRIES.filter(
        (room) =>
            (category.value === 'Все' || room.category === category.value) &&
            (room.name + room.tagline + room.category).includes(search.value.trim()),
    ),
);
</script>
<template>
    <section class="game-lobby">
        <button v-if="activeGame" type="button" class="game-continue" @click="$emit('open', activeGame.kind)">
            <img :src="gameRoom(activeGame.kind).artwork" alt=""><span><small>Выполняется</small><strong>{{ gameRoom(activeGame.kind).name }}</strong></span><b>Продолжить →</b>
        </button>
        <label class="game-search"><svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m16 16 4 4" /></svg><input v-model="search" type="search" placeholder="Найти игру" aria-label="Поиск игры"></label>
        <nav class="game-categories" aria-label="Категории игр">
            <button
                v-for="item in categories"
                :key="item"
                type="button"
                :aria-pressed="category === item"
                @click="category = item"
            >
                {{ item }}
            </button>
        </nav>
        <div class="game-shelf">
            <button
                v-for="room in visible"
                :key="room.id"
                type="button"
                class="game-tile"
                :data-game-room="room.id"
                :class="'tone-' + room.tone"
                @click="$emit('open', room.id)"
            >
                <div class="game-tile-art">
                    <img :src="room.artwork" alt="" loading="lazy">
                    <img v-if="'mascotPortrait' in room" class="game-tile-mascot" :src="room.mascotPortrait" alt="" loading="lazy">
                </div>
                <div class="game-tile-copy">
                    <h3>{{ room.name }}</h3>
                    <span>{{ room.entry }} <i aria-hidden="true">↗</i></span>
                </div>
            </button>
        </div>
        <div v-if="!visible.length" class="game-empty">
            <h3>Игра не найдена</h3>
            <p>Попробуйте другое название или другую категорию.</p>
            <button
                type="button"
                @click="
                    search = '';
                    category = 'Все';
                "
            >
                Показать все
            </button>
        </div>
    </section>
</template>
