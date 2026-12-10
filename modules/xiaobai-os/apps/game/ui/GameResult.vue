<script setup lang="ts">
import { computed, onMounted } from 'vue';
import type { GameRecordView } from '../types.js';
const props = defineProps<{ record: GameRecordView; balanceAfter: number; disabled: boolean }>();
const emit = defineEmits<{ again: []; lobby: []; revealed: [] }>();
onMounted(() => emit('revealed'));
const net = computed(() => (props.record.net > 0 ? '+' : '') + props.record.net.toLocaleString('zh-CN'));
</script>
<template>
    <section class="game-result" :class="'is-' + record.outcomeTone" aria-label="Итоги партии">
        <h3>{{ record.outcomeLabel }}</h3>
        <strong class="game-result-net">{{ net }}<small>小白-монет</small></strong>
        <p>Ставка {{ record.amountIn }} · выплата {{ record.payout }} (включая возврат ставки)</p>
        <p>На счету: {{ balanceAfter.toLocaleString('zh-CN') }} 小白-монет</p>
        <div>
            <button type="button" class="game-primary-action" :disabled="disabled" @click="$emit('again')">
                Ещё партию
            </button><button type="button" class="game-secondary-action" @click="$emit('lobby')">В лобби</button>
        </div>
    </section>
</template>
