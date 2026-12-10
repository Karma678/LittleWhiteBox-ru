<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import {
    projectTavernBankDepositWithdrawalQuote,
    type TavernBankDepositProductRow,
    type TavernBankFundProductRow,
} from '../../../../features/phone-os/apps/bank/tavern-bank-presentation';
import type { TavernBankDepositView } from '../../../../../shared/bank/bank-types';

export type TavernBankDialogState =
    | { kind: 'deposit'; product: TavernBankDepositProductRow; amount: number }
    | { kind: 'fund'; product: TavernBankFundProductRow; amount: number }
    | { kind: 'withdraw'; deposit: TavernBankDepositView };

const props = defineProps<{
    dialog: TavernBankDialogState;
    balance: number;
    busy: boolean;
    blockedReason: string;
    error: string;
}>();

const emit = defineEmits<{
    (event: 'update:amount', amount: number): void;
    (event: 'confirm'): void;
    (event: 'cancel'): void;
}>();

const cancelRef = ref<HTMLButtonElement | null>(null);
let returnFocus: HTMLElement | null = null;

const amountBounds = computed(() => {
    if (props.dialog.kind === 'withdraw') {return null;}
    return {
        min: props.dialog.product.product.minAmount,
        max: props.dialog.product.product.maxAmount,
    };
});

const withdrawalQuote = computed(() => (
    props.dialog.kind === 'withdraw'
        ? projectTavernBankDepositWithdrawalQuote(props.dialog.deposit)
        : null
));

const title = computed(() => {
    if (props.dialog.kind === 'deposit') {return `Вклад «${props.dialog.product.product.name}»`;}
    if (props.dialog.kind === 'fund') {return `Купить «${props.dialog.product.product.name}»`;}
    return withdrawalQuote.value?.matured
        ? `Получить «${props.dialog.deposit.name}» с процентами`
        : `Досрочно снять «${props.dialog.deposit.name}»?`;
});

const eyebrow = computed(() => {
    if (props.dialog.kind === 'deposit') {return 'Срочный вклад';}
    if (props.dialog.kind === 'fund') {return 'Инвестиции';}
    return withdrawalQuote.value?.matured ? 'По сроку' : 'Досрочно';
});

const message = computed(() => {
    if (props.dialog.kind === 'deposit') {
        return 'После вклада основная сумма заблокирована до погашения; смена основных ходов считается течением времени. Досрочное снятие облагается штрафом.';
    }
    if (props.dialog.kind === 'fund') {
        return 'После покупки доля заблокирована до погашения; доходность в срок рассчитывается случайно в заданном диапазоне, досрочно выкупить нельзя.';
    }
    return withdrawalQuote.value?.matured
        ? 'Срок вклада истёк: сумма с процентами будет зачислена сразу.'
        : 'Досрочное снятие рассчитывается сразу с текущим удержанием и без дальнейших процентов.';
});

const confirmText = computed(() => {
    if (props.busy) {return 'Зачисляем…';}
    if (props.blockedReason) {return 'Пока нельзя подтвердить';}
    if (props.dialog.kind === 'withdraw') {
        return `${withdrawalQuote.value?.matured ? 'Получить' : 'Снять'} ${withdrawalQuote.value?.amount ?? 0} монет`;
    }
    return `Оплатить: ${props.dialog.amount} монет`;
});

const overBalance = computed(() => (
    props.dialog.kind !== 'withdraw' && props.dialog.amount > props.balance
));

function clampAmount(next: number): number {
    const bounds = amountBounds.value;
    if (!bounds) {return next;}
    if (!Number.isFinite(next)) {return bounds.min;}
    return Math.max(bounds.min, Math.min(bounds.max, Math.floor(next)));
}

function updateAmount(raw: string) {
    emit('update:amount', clampAmount(Number(raw)));
}

function nudgeAmount(delta: number) {
    if (props.dialog.kind === 'withdraw') {return;}
    emit('update:amount', clampAmount(props.dialog.amount + delta));
}

function confirm(): void {
    if (props.busy || props.blockedReason || overBalance.value) {return;}
    emit('confirm');
}

function handleEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || props.busy) {return;}
    event.preventDefault();
    event.stopImmediatePropagation();
    emit('cancel');
}

onMounted(async () => {
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.addEventListener('keydown', handleEscape, true);
    await nextTick();
    const firstInput = document.querySelector<HTMLInputElement>('[data-tavern-phone-modal="bank-action"] input');
    (firstInput || cancelRef.value)?.focus({ preventScroll: true });
});

onBeforeUnmount(() => {
    document.removeEventListener('keydown', handleEscape, true);
    if (returnFocus?.isConnected) {
        try {returnFocus.focus({ preventScroll: true });} catch {returnFocus.focus();}
    }
});
</script>

<template>
  <Teleport to="body">
    <div
      class="tavern-bank-dialog-backdrop"
      data-tavern-phone-modal="bank-action"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="tavern-bank-dialog-title"
      @click.self="!busy && emit('cancel')"
    >
      <form
        class="tavern-bank-dialog"
        :class="{ 'is-withdraw': dialog.kind === 'withdraw' }"
        @submit.prevent="confirm"
      >
        <header>
          <span>{{ eyebrow }}</span>
          <strong id="tavern-bank-dialog-title">{{ title }}</strong>
        </header>
        <p>{{ message }}</p>

        <div
          v-if="dialog.kind !== 'withdraw'"
          class="tavern-bank-dialog-amount"
        >
          <label>
            <span>Сумма вклада</span>
            <div class="tavern-bank-amount-field">
              <button
                type="button"
                :disabled="busy"
                aria-label="Уменьшить сумму"
                @click="nudgeAmount(-dialog.product.product.minAmount)"
              >
                -
              </button>
              <input
                :value="dialog.amount"
                type="number"
                inputmode="numeric"
                :min="dialog.product.product.minAmount"
                :max="dialog.product.product.maxAmount"
                step="1"
                @input="updateAmount(($event.target as HTMLInputElement).value)"
              >
              <button
                type="button"
                :disabled="busy"
                aria-label="Увеличить сумму"
                @click="nudgeAmount(dialog.product.product.minAmount)"
              >
                +
              </button>
            </div>
          </label>
          <small>{{ dialog.product.amountLabel }}</small>
        </div>

        <dl class="tavern-bank-dialog-receipt">
          <div v-if="dialog.kind === 'deposit'">
            <dt>Блокировка</dt>
            <dd>{{ dialog.product.lockLabel }}</dd>
          </div>
          <div v-if="dialog.kind === 'deposit'">
            <dt>Проценты</dt>
            <dd>{{ dialog.product.interestLabel }}</dd>
          </div>
          <div v-if="dialog.kind === 'deposit'">
            <dt>Штраф</dt>
            <dd>{{ dialog.product.penaltyLabel }}</dd>
          </div>
          <div v-if="dialog.kind === 'fund'">
            <dt>Блокировка</dt>
            <dd>{{ dialog.product.lockLabel }}</dd>
          </div>
          <div v-if="dialog.kind === 'fund'">
            <dt>Волатильность</dt>
            <dd>{{ dialog.product.riskLabel }}</dd>
          </div>
          <div v-if="dialog.kind === 'fund'">
            <dt>Доходность</dt>
            <dd>{{ dialog.product.returnLabel }}</dd>
          </div>
          <div v-if="dialog.kind === 'withdraw'">
            <dt>Основная сумма</dt>
            <dd>{{ dialog.deposit.principal }} монет</dd>
          </div>
          <div v-if="dialog.kind === 'withdraw'">
            <dt>Погашение</dt>
            <dd>{{ dialog.deposit.maturityAmount }} монет</dd>
          </div>
          <div v-if="dialog.kind === 'withdraw'">
            <dt>{{ withdrawalQuote?.matured ? 'Выплата в срок' : 'Сейчас' }}</dt>
            <dd>{{ withdrawalQuote?.amountLabel }}</dd>
          </div>
        </dl>

        <div
          v-if="blockedReason || error || overBalance"
          class="tavern-bank-dialog-error"
          role="status"
        >
          {{ blockedReason || error || 'На балансе не хватает на этот вклад.' }}
        </div>

        <footer>
          <button
            ref="cancelRef"
            type="button"
            :disabled="busy"
            @click="emit('cancel')"
          >
            Отмена
          </button>
          <button
            type="submit"
            :disabled="busy || !!blockedReason || overBalance"
          >
            {{ confirmText }}
          </button>
        </footer>
      </form>
    </div>
  </Teleport>
</template>
