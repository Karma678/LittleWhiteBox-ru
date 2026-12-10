<script setup lang="ts">
import type { TavernTaskVersionRecord } from '../../../../../shared/tasks/task-types';
import TavernTaskList from './TavernTaskList.vue';

defineProps<{ tasks: TavernTaskVersionRecord[] }>();
const emit = defineEmits<{
    (event: 'open', task: TavernTaskVersionRecord): void;
    (event: 'publish'): void;
}>();
</script>

<template>
  <section class="tavern-task-root-view">
    <div class="tavern-task-published-actions">
      <button
        type="button"
        @click="emit('publish')"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        ><path d="M12 5v14M5 12h14" /></svg>
        Опубликовать заказ
      </button>
    </div>
    <TavernTaskList
      :tasks="tasks"
      empty-title="Вы ещё не публиковали заказы"
      empty-copy="После публикации здесь будут кандидаты и прогресс."
      @open="emit('open', $event)"
    />
  </section>
</template>
