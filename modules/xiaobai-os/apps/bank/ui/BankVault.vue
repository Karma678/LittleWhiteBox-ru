<script setup lang="ts">
import type { BankPage } from '../types.js';
import BankProductIcon from './BankProductIcon.vue';
defineProps<{ lockedAmount: number; currentTurn: number; depositCount: number; fundCount: number; claimableCount: number; writeDisabledReason: string }>();
defineEmits<{ navigate: [page: BankPage]; settle: [] }>();
</script>
<template>
    <section class="bank-vault bank-page" aria-labelledby="bank-vault-title">
        <header class="bank-assets"><h2 id="bank-vault-title">Основная сумма вложений</h2><strong><small>¤</small> {{ lockedAmount.toLocaleString('zh-CN') }}</strong><p>Без невыплаченного дохода</p></header>
        <button type="button" class="bank-holding-link" @click="$emit('navigate', 'positions')"><span>Вкладов: {{ depositCount }} · Инвестиций: {{ fundCount }}</span><strong>Посмотреть позиции</strong><BankProductIcon kind="next" /></button>
        <button v-if="claimableCount" type="button" class="bank-claim-button" :disabled="Boolean(writeDisabledReason)" @click="$emit('settle')">
            <BankProductIcon kind="check" /><span>Срок истёк: {{ claimableCount }}</span><strong>Получить всё</strong><BankProductIcon kind="next" />
        </button>
        <div class="bank-vault-portals">
            <button type="button" class="bank-portal" @click="$emit('navigate', 'deposits')"><span class="bank-portal-mark"><BankProductIcon kind="deposit" /></span><span><strong>Срочный вклад</strong><small>Фиксированный доход</small></span><BankProductIcon kind="next" /></button>
            <button type="button" class="bank-portal is-fund" @click="$emit('navigate', 'funds')"><span class="bank-portal-mark"><BankProductIcon kind="fund" /></span><span><strong>Плавающие инвестиции</strong><small>Доход плавающий, возможна потеря основной суммы</small></span><BankProductIcon kind="next" /></button>
        </div>
        <details class="bank-timing"><summary>Начисление и выплаты</summary><p>Сейчас ход {{ currentTurn }}. Каждый ответ сюжета завершает один ход. Активы с истёкшим сроком можно получить вручную, а также они будут зачислены в кошелёк при следующей операции банка.</p></details>
    </section>
</template>
