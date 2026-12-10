<script setup lang="ts">
import type { GameRecordDetailView } from '../../../types.js';
defineProps<{ detail: GameRecordDetailView }>();
const names = { safe: 'Осторожно', medium: 'Шаг вперёд', risky: 'Смелый прыжок' };
</script>
<template>
    <ol v-if="detail.kind === 'ladder'" class="game-record-steps">
        <li v-for="step in detail.steps" :key="step.floor">
            Этаж {{ step.floor }} · {{ names[step.choice] }} · {{ step.success ? 'пройдено, накоплено ¤ ' + step.amountAfterStep : 'неудача' }}
        </li>
    </ol>
</template>
