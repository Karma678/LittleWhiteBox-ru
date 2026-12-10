<script setup lang="ts">
import type { BankActivityView } from '../types.js';
import BankProductIcon from './BankProductIcon.vue';
import { bankActivityKey } from './activity-identity.js';
defineProps<{ activities: BankActivityView[]; total: number; hasMore: boolean; loadingMore: boolean; error: string }>();
defineEmits<{ loadMore: [] }>();
const dateFormatter = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
</script>
<template>
    <section class="bank-page" aria-labelledby="bank-records-title">
        <header class="bank-page-heading"><h2 id="bank-records-title">История выплат <small>Записей: {{ total }}</small></h2></header>
        <div v-if="!activities.length" class="bank-empty-state"><BankProductIcon kind="records" /><h3>Выплат пока нет</h3></div>
        <div v-else class="bank-record-list">
            <details v-for="activity in activities" :key="bankActivityKey(activity)" class="bank-record-row">
                <summary><span class="bank-product-mark"><BankProductIcon :kind="activity.kind" /></span><span class="bank-record-main"><strong>{{ activity.productName }}</strong><small>{{ activity.resultLabel }}</small></span><span class="bank-record-net" :class="{ 'is-negative': activity.net < 0, 'is-flat': activity.net === 0 }"><strong>{{ activity.net > 0 ? '+' : '' }}{{ activity.net.toLocaleString('zh-CN') }}</strong><small>{{ activity.net < 0 ? 'Чистый убыток' : activity.net > 0 ? 'Чистый доход' : 'Без изменений' }}</small></span><BankProductIcon kind="next" /></summary>
                <dl class="bank-record-detail"><div><dt>Вложено</dt><dd>¤ {{ activity.amountIn.toLocaleString('zh-CN') }}</dd></div><div><dt>Фактически зачислено</dt><dd>¤ {{ activity.payout.toLocaleString('zh-CN') }}</dd></div><div><dt>Ход расчёта</dt><dd>{{ activity.turnLabel }}</dd></div><div><dt>Время</dt><dd>{{ dateFormatter.format(activity.createdAt) }}</dd></div><div v-if="activity.sourceStoryId"><dt>Исходный чат</dt><dd>{{ activity.sourceStoryId }}</dd></div></dl>
            </details>
        </div>
        <p v-if="error" class="bank-inline-error" role="alert">{{ error }}</p>
        <button v-if="hasMore" type="button" class="bank-secondary-button bank-full-button bank-load-more" :disabled="loadingMore" @click="$emit('loadMore')">{{ loadingMore ? 'Чтение…' : 'Более ранние записи' }}</button>
    </section>
</template>
