<script setup lang="ts">
import type { BankDepositPositionView, BankFundPositionView } from '../types.js';
import BankProductIcon from './BankProductIcon.vue';
defineProps<{ deposits: BankDepositPositionView[]; investments: BankFundPositionView[]; claimableCount: number; writeDisabledReason: string }>();
defineEmits<{ withdraw: [position: BankDepositPositionView]; settle: []; browse: [] }>();
</script>
<template>
    <section class="bank-page" aria-labelledby="bank-positions-title">
        <header class="bank-page-heading"><h2 id="bank-positions-title">Мои позиции</h2></header>
        <button v-if="claimableCount" type="button" class="bank-claim-button" :disabled="Boolean(writeDisabledReason)" @click="$emit('settle')"><BankProductIcon kind="check" /><span>Срок истёк: {{ claimableCount }}</span><strong>Получить всё</strong><BankProductIcon kind="next" /></button>
        <div v-if="!deposits.length && !investments.length" class="bank-empty-state"><BankProductIcon kind="positions" /><h3>Позиций пока нет</h3><button type="button" class="bank-secondary-button" @click="$emit('browse')">Посмотреть вклады</button></div>
        <div v-if="deposits.length" class="bank-position-group">
            <header class="bank-section-heading"><h3>Срочный вклад <small>{{ deposits.length }}</small></h3></header>
            <article v-for="position in deposits" :key="position.id" class="bank-position-card">
                <header><span class="bank-product-mark"><BankProductIcon kind="deposit" /></span><h4>{{ position.name }}</h4><span class="bank-position-status" :class="{ 'is-due': position.claimable }">{{ position.statusLabel }}</span></header>
                <dl class="bank-position-amounts"><div><dt>Сумма вклада</dt><dd>¤ {{ position.principal.toLocaleString('zh-CN') }}</dd></div><div><dt>Выплата в срок</dt><dd>¤ {{ position.maturityAmount.toLocaleString('zh-CN') }}</dd></div></dl>
                <footer v-if="!position.claimable"><span>При досрочном снятии: ¤ {{ position.earlyWithdrawalAmount.toLocaleString('zh-CN') }}</span><button type="button" class="bank-text-button is-loss" :disabled="Boolean(writeDisabledReason)" @click="$emit('withdraw', position)">Досрочно</button></footer>
            </article>
        </div>
        <div v-if="investments.length" class="bank-position-group">
            <header class="bank-section-heading"><h3>Плавающие инвестиции <small>{{ investments.length }}</small></h3></header>
            <article v-for="position in investments" :key="position.id" class="bank-position-card">
                <header><span class="bank-product-mark"><BankProductIcon kind="fund" /></span><h4>{{ position.name }}</h4><span class="bank-position-status" :class="{ 'is-due': position.claimable }">{{ position.statusLabel }}</span></header>
                <div class="bank-fund-principal"><span>{{ position.riskLabel }} · сумма покупки</span><strong>¤ {{ position.principal.toLocaleString('zh-CN') }}</strong></div>
                <div v-if="position.claimable" class="bank-fund-result" :class="{ 'is-negative': position.resolvedReturnBps < 0 }"><span>Результат по сроку раскрыт</span><strong>{{ position.returnLabel }}</strong><small>К получению ¤ {{ position.settlementAmount.toLocaleString('zh-CN') }}</small></div>
                <div v-else class="bank-sealed-copy"><BankProductIcon kind="lock" /><p>Доход раскроется по истечении срока; в период блокировки выйти нельзя.</p></div>
            </article>
        </div>
    </section>
</template>
