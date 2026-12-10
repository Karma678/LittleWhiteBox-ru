<script setup lang="ts">
import { computed } from 'vue';
import { resolveTavernTaskPublishAvailability } from '../../../../features/phone-os/apps/tasks/tavern-task-publish-state';
import type { TavernTaskPublishDraft } from '../../../../features/phone-os/apps/tasks/useTavernTasksController';

const props = defineProps<{
    balance: number;
    balanceError: string;
    balanceLoading: boolean;
    balanceReady: boolean;
    blockedReason: string;
    busy: boolean;
    error: string;
}>();

const draft = defineModel<TavernTaskPublishDraft>('draft', { required: true });
const emit = defineEmits<{
    (event: 'back'): void;
    (event: 'submit'): void;
}>();

const availability = computed(() => resolveTavernTaskPublishAvailability({
    balance: props.balance,
    balanceError: props.balanceError,
    balanceLoading: props.balanceLoading,
    balanceReady: props.balanceReady,
    blockedReason: props.blockedReason,
    busy: props.busy,
    reward: draft.value.reward,
}));
const escrowAmount = computed(() => availability.value.escrowAmount);
const insufficientFunds = computed(() => availability.value.insufficientFunds);
const balanceAfterPayment = computed(() => props.balance - escrowAmount.value);
const canSubmit = computed(() => availability.value.canSubmit);
const missingBalance = computed(() => Math.max(0, escrowAmount.value - props.balance));

function formatCoins(value: number): string {
    return Number(value || 0).toLocaleString('zh-CN');
}

function submit(): void {
    if (canSubmit.value) {emit('submit');}
}
</script>

<template>
  <section class="tavern-phone-app tavern-task-publish-page">
    <header class="tavern-task-detail-head">
      <button
        type="button"
        class="tavern-phone-back-button"
        aria-label="К моим заказам"
        @click="emit('back')"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        ><path d="m15 4-8 8 8 8" /></svg>
      </button>
      <div>
        <strong>Опубликовать заказ</strong>
      </div>
      <span />
    </header>
    <form
      class="tavern-task-publish-form"
      @submit.prevent="submit"
    >
      <label>
        <span>Название задачи *</span>
        <input
          v-model="draft.title"
          type="text"
          maxlength="180"
          autocomplete="off"
          placeholder="Опишите задачу одной фразой"
          required
        >
      </label>
      <label>
        <span>Цель *</span>
        <textarea
          v-model="draft.objective"
          rows="4"
          maxlength="8000"
          placeholder="Опишите условия и результат"
          required
        />
      </label>
      <label>
        <span>Требования</span>
        <textarea
          v-model="draft.requirements"
          rows="3"
          maxlength="8000"
          placeholder="Навыки, статус, время или конфиденциальность"
        />
      </label>
      <label>
        <span>Место *</span>
        <input
          v-model="draft.location"
          type="text"
          maxlength="600"
          autocomplete="off"
          placeholder="Место действия"
          required
        >
      </label>
      <div
        class="tavern-task-publish-balance"
        :class="{ 'is-insufficient': insufficientFunds }"
      >
        <label>
          <span>Награда</span>
          <span class="tavern-task-reward-input">
            <input
              v-model="draft.reward"
              type="number"
              min="1"
              step="1"
              inputmode="numeric"
              placeholder="100"
              required
            >
            <i>小白-монет</i>
          </span>
        </label>
        <div class="tavern-task-balance-result">
          <span>Баланс: {{ balanceReady ? formatCoins(balance) : '—' }}</span>
          <strong v-if="balanceReady && escrowAmount && !insufficientFunds">
            После публикации: {{ formatCoins(balanceAfterPayment) }}
          </strong>
        </div>
        <p v-if="balanceLoading">
          Читаем кошелёк…
        </p>
        <p v-else-if="balanceError">
          {{ balanceError }}
        </p>
        <p v-else-if="insufficientFunds">
          Не хватает 小白-монет: {{ formatCoins(missingBalance) }}
        </p>
      </div>
      <label>
        <span>Описание рисков</span>
        <textarea
          v-model="draft.risk"
          rows="3"
          maxlength="2000"
          placeholder="Известные риски, запреты и возможная цена"
        />
      </label>
      <label>
        <span>Теги</span>
        <input
          v-model="draft.tags"
          type="text"
          maxlength="320"
          autocomplete="off"
          placeholder="Разведка, сопровождение, закупки (через запятую)"
        >
      </label>
      <div
        v-if="error || blockedReason"
        class="tavern-task-inline-alert"
        role="status"
      >
        <strong>{{ blockedReason ? 'Терминал заблокирован' : 'Не удаётся опубликовать' }}</strong>
        <p>{{ blockedReason || error }}</p>
      </div>
      <button
        type="submit"
        class="tavern-task-publish-submit"
        :disabled="!canSubmit"
      >
        {{ busy ? 'Публикация…' : insufficientFunds ? 'Недостаточно средств' : !balanceReady ? 'Ждём кошелёк' : !escrowAmount ? 'Укажите награду' : 'Опубликовать заказ' }}
      </button>
    </form>
  </section>
</template>
