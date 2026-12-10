<script setup lang="ts">
import type { TavernTaskVersionRecord } from '../../../../../shared/tasks/task-types';
import TavernTaskList from './TavernTaskList.vue';

defineProps<{ tasks: TavernTaskVersionRecord[] }>();
const emit = defineEmits<{ (event: 'open', task: TavernTaskVersionRecord): void }>();
</script>

<template>
  <section class="tavern-task-root-view">
    <TavernTaskList
      :tasks="tasks"
      empty-title="Сейчас нет активных задач"
      empty-copy="Принятые и опубликованные задачи появятся здесь."
      @open="emit('open', $event)"
    />
  </section>
</template>
