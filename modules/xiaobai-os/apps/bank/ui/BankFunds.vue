<script setup lang="ts">
import type { BankFundProductView } from '../types.js';
defineProps<{ products: BankFundProductView[]; balance: number; writeDisabledReason: string }>();
defineEmits<{ open: [product: BankFundProductView] }>();
</script>
<template>
    <section class="bank-page" aria-labelledby="bank-funds-title">
        <header class="bank-page-heading"><h2 id="bank-funds-title">Плавающие инвестиции</h2><p>Возможна потеря основной суммы; до истечения срока выйти нельзя.</p></header>
        <div class="bank-product-grid">
            <article v-for="product in products" :key="product.id" class="bank-product-card bank-fund-card" :data-risk="product.riskLevel">
                <header><h3>{{ product.name }}</h3><span class="bank-risk-badge" :class="`is-${product.riskLevel}`">{{ product.riskLabel }}</span></header>
                <p class="bank-fund-description">{{ product.description }}</p>
                <div class="bank-product-offer"><div class="bank-return-range"><strong>{{ product.returnLabel }}</strong><span>Диапазон дохода за срок · не годовой</span></div><button type="button" class="bank-primary-button" :aria-label="`Купить ${product.name}`" :disabled="Boolean(writeDisabledReason) || balance < product.minAmount" @click="$emit('open', product)">Купить</button></div>
                <dl class="bank-product-terms"><div><dt>Диапазон покупки</dt><dd>{{ product.amountLabel }}</dd></div><div><dt>Срок блокировки</dt><dd>Ходов: {{ product.lockRounds }}</dd></div></dl>
                <p v-if="balance < product.minAmount" class="bank-product-hint">В кошельке меньше минимальной суммы покупки</p>
            </article>
        </div>
        <p class="bank-footnote">Это договорный диапазон; фактический доход станет известен по истечении срока.</p>
    </section>
</template>
