<script setup lang="ts">
import type { TavernTaskCandidate } from '../../../../../shared/tasks/task-types';

defineProps<{
    candidates: TavernTaskCandidate[];
    busy: boolean;
}>();

const emit = defineEmits<{
    (event: 'select', candidate: TavernTaskCandidate): void;
}>();
</script>

<template>
  <div
    v-if="candidates.length"
    class="tavern-task-candidate-list"
  >
    <article
      v-for="candidate in candidates"
      :key="candidate.id"
      class="tavern-task-candidate-card"
    >
      <header>
        <span>{{ candidate.name.slice(0, 1) }}</span>
        <div>
          <strong>{{ candidate.name }}</strong>
          <small>{{ candidate.capability }}</small>
        </div>
      </header>
      <p>{{ candidate.pitch }}</p>
      <dl>
        <div><dt>Профиль</dt><dd>{{ candidate.description }}</dd></div>
        <div><dt>Риск</dt><dd>{{ candidate.risk }}</dd></div>
      </dl>
      <button
        type="button"
        :disabled="busy"
        @click="emit('select', candidate)"
      >
        Выбрать исполнителя
      </button>
    </article>
  </div>
  <div
    v-else
    class="tavern-task-candidates-empty"
  >
    <strong>Сейчас нет подходящих кандидатов</strong>
    <p>Позже можно набрать снова.</p>
  </div>
</template>
