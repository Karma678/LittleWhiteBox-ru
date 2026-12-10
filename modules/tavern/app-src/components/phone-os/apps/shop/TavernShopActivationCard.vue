<script setup lang="ts">
import type { TavernShopActivationRow } from '../../../../features/phone-os/apps/shop/tavern-shop-presentation';

defineProps<{
    row: TavernShopActivationRow;
    blockedReason: string;
    busy: boolean;
}>();

const emit = defineEmits<{
    (event: 'deactivate', row: TavernShopActivationRow): void;
}>();
</script>

<template>
  <article
    class="tavern-shop-active-contract"
    :class="{ 'is-permanent': row.item.duration.kind === 'permanent' }"
  >
    <header>
      <span
        class="material-symbols-rounded"
        aria-hidden="true"
      >{{ row.item.icon }}</span>
      <div>
        <small>{{ row.item.duration.kind === 'permanent' ? 'Действует постоянно' : 'Активно' }}</small>
        <h3>{{ row.item.name }}</h3>
      </div>
    </header>
    <p v-if="row.parameterSummary">
      {{ row.parameterSummary }}
    </p>
    <footer>
      <strong>{{ row.durationLabel }}</strong>
      <button
        v-if="row.canDeactivate"
        type="button"
        :disabled="!!blockedReason || busy"
        :title="blockedReason || (row.item.id === 'era-gate' ? 'Вернуться в основную линию времени' : 'Отключить эффект')"
        @click="emit('deactivate', row)"
      >
        {{ busy ? (row.item.id === 'era-gate' ? 'Возврат…' : 'Отключение…') : row.item.id === 'era-gate' ? 'Вернуться' : 'Отключить' }}
      </button>
      <span v-else>{{ row.finalRound ? 'Истечёт после этого хода' : 'Нельзя отключить вручную' }}</span>
    </footer>
  </article>
</template>
