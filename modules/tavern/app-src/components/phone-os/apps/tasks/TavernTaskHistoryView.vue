<script setup lang="ts">
import type { TavernTaskVersionRecord } from '../../../../../shared/tasks/task-types';
import TavernTaskList from './TavernTaskList.vue';

defineProps<{
    tasks: TavernTaskVersionRecord[];
    loadingMore: boolean;
    hasMore: boolean;
    error: string;
}>();
const emit = defineEmits<{
    (event: 'open', task: TavernTaskVersionRecord): void;
    (event: 'load-more'): void;
}>();
</script>

<template>
  <section class="tavern-task-root-view">
    <TavernTaskList
      :tasks="tasks"
      empty-title="Записей пока нет"
      empty-copy="После завершения задач записи появятся здесь."
      @open="emit('open', $event)"
    />
    <p
      v-if="error"
      class="tavern-task-inline-alert"
      role="status"
    >
      {{ error }}
    </p>
    <button
      v-if="hasMore"
      type="button"
      class="tavern-task-timeline-more"
      :disabled="loadingMore"
      @click="emit('load-more')"
    >
      {{ loadingMore ? 'Загрузка…' : 'Показать больше записей' }}
    </button>
  </section>
</template>
