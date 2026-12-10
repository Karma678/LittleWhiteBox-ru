<script setup lang="ts">
import AppDialog from '../../../shell/app-src/components/AppDialog.vue';
import { computed, ref } from 'vue';
import { amountAtBps } from '../../../domains/bank/money.js';
import type { BankDepositPositionView, BankDepositProductView, BankFundProductView } from '../types.js';
const props = defineProps<{
    mode: 'deposit-open' | 'fund-open' | 'withdraw';
    product?: BankDepositProductView | BankFundProductView;
    position?: BankDepositPositionView;
    balance: number; busy: boolean; error: string; disabledReason: string; claimableCount: number;
}>();
const emit = defineEmits<{ cancel: []; confirm: [amount?: number] }>();
const amount = ref(props.product ? String(props.product.minAmount) : '');
const title = computed(() => props.mode === 'deposit-open' ? 'Открыть вклад' : props.mode === 'fund-open' ? 'Покупка инвестиции' : 'Досрочно');
const amountValue = computed(() => /^\d+$/.test(amount.value.trim()) ? Number(amount.value) : 0);
const validationMessage = computed(() => {
    if (props.mode === 'withdraw') {return '';}
    if (!props.product || !Number.isSafeInteger(amountValue.value) || amountValue.value <= 0) {return 'Введите целое положительное число';}
    if (amountValue.value < props.product.minAmount || amountValue.value > props.product.maxAmount) {
        return `Сумма должна быть от ${props.product.minAmount.toLocaleString('zh-CN')} до ${props.product.maxAmount.toLocaleString('zh-CN')}`;
    }
    if (amountValue.value > props.balance) {return 'Недостаточно доступных средств';}
    return '';
});
const depositProduct = computed(() => props.mode === 'deposit-open' ? props.product as BankDepositProductView : null);
const fundProduct = computed(() => props.mode === 'fund-open' ? props.product as BankFundProductView : null);
const estimatedMaturity = computed(() => depositProduct.value && !validationMessage.value
    ? amountAtBps(amountValue.value, depositProduct.value.interestBps) : null);
const quickAmounts = computed(() => {
    const product = props.product;
    if (!product) {return [];}
    return [...new Set([product.minAmount, product.minAmount * 2, Math.min(product.maxAmount, props.balance)])]
        .filter(value => value >= product.minAmount && value <= product.maxAmount && value <= props.balance).sort((a, b) => a - b);
});
const canSubmit = computed(() => !props.busy && !props.disabledReason && !validationMessage.value);
function submit(): void {
    if (!canSubmit.value) {return;}
    if (props.mode === 'withdraw') {emit('confirm');}
    else {emit('confirm', amountValue.value);}
}
</script>
<template>
    <AppDialog class="bank-dialog" :aria-label="title" :busy="busy" @close="emit('cancel')">
        <form @submit.prevent="submit">
            <h2>{{ title }}</h2>
            <div class="bank-dialog-subject"><strong>{{ position?.name || product?.name }}</strong><span v-if="product">Ходов: {{ product.lockRounds }}</span></div>
            <template v-if="mode !== 'withdraw'">
                <label class="bank-dialog-field"><span>{{ mode === 'deposit-open' ? 'Сумма вклада' : 'Сумма покупки' }}</span><span class="bank-amount-input"><i>¤</i><input v-model="amount" :disabled="busy" type="text" inputmode="numeric" autocomplete="off" aria-describedby="bank-amount-help"></span></label>
                <small id="bank-amount-help" class="bank-amount-help">В кошельке ¤ {{ balance.toLocaleString('zh-CN') }} · {{ product?.amountLabel }}</small>
                <div class="bank-quick-amounts"><button v-for="value in quickAmounts" :key="value" type="button" :disabled="busy" :aria-pressed="amountValue === value" @click="amount = String(value)">¤ {{ value.toLocaleString('zh-CN') }}</button></div>
            </template>
            <p v-if="validationMessage" class="bank-inline-error" role="status">{{ validationMessage }}</p>
            <dl v-if="depositProduct" class="bank-dialog-summary"><div><dt>Доходность за срок</dt><dd>{{ depositProduct.interestLabel }}</dd></div><div v-if="estimatedMaturity !== null"><dt>Выплата в срок (с основной суммой)</dt><dd>¤ {{ estimatedMaturity.toLocaleString('zh-CN') }}</dd></div><div><dt>Досрочно</dt><dd>Основная сумма {{ depositProduct.earlyPenaltyLabel }}, без процентов</dd></div></dl>
            <template v-if="fundProduct"><dl class="bank-dialog-summary"><div><dt>Диапазон дохода за срок</dt><dd>{{ fundProduct.returnLabel }}</dd></div><div><dt>Уровень риска</dt><dd>{{ fundProduct.riskLabel }}</dd></div></dl><p class="bank-dialog-warning">Возможна потеря основной суммы. После покупки нельзя выйти досрочно; фактический доход станет известен по истечении срока.</p></template>
            <template v-if="mode === 'withdraw' && position"><div class="bank-withdraw-amount"><span>Фактически к получению сейчас</span><strong>¤ {{ position.earlyWithdrawalAmount.toLocaleString('zh-CN') }}</strong></div><dl class="bank-dialog-summary"><div><dt>Изначальная сумма вклада</dt><dd>¤ {{ position.principal.toLocaleString('zh-CN') }}</dd></div><div><dt>Потери при досрочном снятии</dt><dd class="is-loss">¤ {{ (position.principal - position.earlyWithdrawalAmount).toLocaleString('zh-CN') }}</dd></div></dl><p class="bank-dialog-warning">Проценты к сроку больше не начисляются; после подтверждения отменить нельзя.</p></template>
            <p v-if="claimableCount" class="bank-amount-help">Ещё к получению активов: {{ claimableCount }}; они будут зачислены в кошелёк вместе с этой операцией.</p>
            <p v-if="disabledReason && !busy" class="bank-inline-error" role="status">{{ disabledReason }}</p>
            <p v-if="error" class="bank-inline-error" role="alert">{{ error }}</p>
            <footer class="bank-dialog-actions"><button type="button" class="bank-secondary-button" :disabled="busy" autofocus @click="emit('cancel')">Назад</button><button type="submit" class="bank-primary-button" :disabled="!canSubmit">{{ busy ? 'Сохранение…' : mode === 'withdraw' ? 'Подтвердить снятие' : mode === 'fund-open' ? 'Подтвердить покупку' : 'Подтвердить вклад' }}</button></footer>
        </form>
    </AppDialog>
</template>
