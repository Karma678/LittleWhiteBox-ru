<script setup lang="ts">
import type { GameRecordDetailView } from '../../../types.js';
defineProps<{ detail: GameRecordDetailView }>();
</script>
<template>
    <p v-if="detail.kind === 'push'">В этой партии найдено: {{ detail.revealedCoins }} золотых.</p>
</template>
