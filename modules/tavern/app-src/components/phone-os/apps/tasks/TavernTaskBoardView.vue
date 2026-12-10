<script setup lang="ts">
import type {
    TavernTaskBoardRecord,
    TavernTaskListing,
} from '../../../../../shared/tasks/task-types';
import TavernTaskOfferCard from './TavernTaskOfferCard.vue';

defineProps<{
    board: TavernTaskBoardRecord | null;
    loading: boolean;
    refreshing: boolean;
    error: string;
    isAccepted: (listing: TavernTaskListing) => boolean;
}>();

const emit = defineEmits<{
    (event: 'refresh'): void;
    (event: 'open', listing: TavernTaskListing): void;
}>();
</script>

<template>
  <section class="tavern-task-root-view tavern-task-board-view">
    <div class="tavern-task-board-status">
      <strong>Заказов: {{ board?.listings.length || 0 }}</strong>
      <button
        type="button"
        class="tavern-task-refresh-button"
        :class="{ 'is-refreshing': refreshing }"
        :disabled="refreshing || loading"
        :aria-label="refreshing ? 'Обновление…' : 'Обновить доску заказов'"
        @click="emit('refresh')"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        ><path d="M19 8a8 8 0 1 0 1 7M19 4v4h-4" /></svg>
        <span class="tavern-task-refresh-label">Обновить</span>
      </button>
    </div>
    <div
      v-if="error"
      class="tavern-task-inline-alert"
      role="status"
    >
      <strong>Пока не удаётся обновить</strong>
      <p>{{ error }}</p>
    </div>
    <div
      v-if="loading && !board"
      class="tavern-task-skeleton-list"
      aria-label="Читаем доску заказов"
    >
      <span
        v-for="index in 4"
        :key="index"
      />
    </div>
    <div
      v-else-if="board?.listings.length"
      class="tavern-task-offer-list"
    >
      <TavernTaskOfferCard
        v-for="listing in board.listings"
        :key="listing.id"
        :listing="listing"
        :accepted="isAccepted(listing)"
        @open="emit('open', listing)"
      />
    </div>
    <div
      v-else
      class="tavern-task-empty"
    >
      <span aria-hidden="true"><i /><i /><i /></span>
      <strong>Заказов пока нет</strong>
      <button
        type="button"
        class="tavern-task-refresh-button"
        :class="{ 'is-refreshing': refreshing }"
        :disabled="refreshing || loading"
        :aria-label="refreshing ? 'Обновление…' : 'Обновить заказы'"
        @click="emit('refresh')"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        ><path d="M19 8a8 8 0 1 0 1 7M19 4v4h-4" /></svg>
        <span class="tavern-task-refresh-label">Обновить заказы</span>
      </button>
    </div>
  </section>
</template>
