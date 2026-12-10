<script setup lang="ts">
import type { TavernEconomyTransactionRecord } from '../../../../../shared/economy/economy-types';
import TavernWalletTransactionRow from './TavernWalletTransactionRow.vue';

defineProps<{
    transactions: TavernEconomyTransactionRecord[];
    initialLoading: boolean;
    loadingMore: boolean;
    loadMoreError: string;
    hasMore: boolean;
}>();

const emit = defineEmits<{
    (event: 'load-more'): void;
}>();
</script>

<template>
  <div class="tavern-wallet-transaction-list">
    <div
      v-if="initialLoading"
      class="tavern-wallet-ledger-loading"
      aria-label="Читаем операции кошелька"
    >
      <span
        v-for="index in 3"
        :key="index"
      />
    </div>
    <template v-else-if="transactions.length">
      <TavernWalletTransactionRow
        v-for="transaction in transactions"
        :key="transaction.id"
        :transaction="transaction"
      />
      <div
        v-if="loadMoreError"
        class="tavern-wallet-load-more-error"
        role="status"
      >
        <p>{{ loadMoreError }}</p>
        <button
          type="button"
          :disabled="loadingMore"
          @click="emit('load-more')"
        >
          {{ loadingMore ? 'Повторная попытка…' : 'Повторить загрузку' }}
        </button>
      </div>
      <button
        v-else-if="hasMore"
        type="button"
        class="tavern-wallet-load-more"
        :disabled="loadingMore"
        @click="emit('load-more')"
      >
        {{ loadingMore ? 'Загрузка…' : 'Ранние операции' }}
      </button>
      <p
        v-else
        class="tavern-wallet-ledger-end"
      >
        Больше операций нет
      </p>
    </template>
    <div
      v-else
      class="tavern-wallet-empty-state"
    >
      <span aria-hidden="true">◈</span>
      <strong>Операций пока нет</strong>
    </div>
  </div>
</template>
