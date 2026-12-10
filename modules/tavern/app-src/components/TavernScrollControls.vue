<script setup lang="ts">
defineProps<{
    active: boolean;
    showTop: boolean;
    showBottom: boolean;
    extraClass?: string;
}>();

defineEmits<{
    (event: 'top'): void;
    (event: 'bottom'): void;
}>();
</script>

<template>
  <div
    class="chat-scroll-helpers"
    :class="[extraClass, { active }]"
  >
    <button
      type="button"
      :class="{ visible: showTop }"
      title="Наверх"
      aria-label="Наверх"
      @click="$emit('top')"
    >
      ▲
    </button>
    <button
      type="button"
      :class="{ visible: showBottom }"
      title="Вниз"
      aria-label="Вниз"
      @click="$emit('bottom')"
    >
      ▼
    </button>
  </div>
</template>
