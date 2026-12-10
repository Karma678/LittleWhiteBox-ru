<script setup lang="ts">
import type { BankDepositProductView } from '../types.js';
defineProps<{ products: BankDepositProductView[]; balance: number; writeDisabledReason: string }>();
defineEmits<{ open: [product: BankDepositProductView] }>();
</script>
<template>
    <section class="bank-page" aria-labelledby="bank-deposits-title">
        <header class="bank-page-heading"><h2 id="bank-deposits-title">Срочный вклад</h2></header>
        <div class="bank-product-grid">
            <article v-for="product in products" :key="product.id" class="bank-product-card bank-deposit-card">
                <header><h3>{{ product.name }}</h3><span class="bank-term-pill">Ходов: {{ product.lockRounds }}</span></header>
                <div class="bank-product-offer"><div class="bank-deposit-rate"><strong>{{ product.interestLabel }}</strong><span>Доходность за срок · не годовая</span></div><button type="button" class="bank-primary-button" :aria-label="`Купить ${product.name}`" :disabled="Boolean(writeDisabledReason) || balance < product.minAmount" @click="$emit('open', product)">Вложить</button></div>
                <dl class="bank-product-terms"><div><dt>Диапазон вклада</dt><dd>{{ product.amountLabel }}</dd></div><div><dt>Досрочно</dt><dd>Основная сумма {{ product.earlyPenaltyLabel }}, без процентов</dd></div></dl>
                <p v-if="balance < product.minAmount" class="bank-product-hint">В кошельке меньше минимальной суммы вклада</p>
            </article>
        </div>
        <p class="bank-footnote">Каждый ответ сюжета завершает один ход.</p>
    </section>
</template>
