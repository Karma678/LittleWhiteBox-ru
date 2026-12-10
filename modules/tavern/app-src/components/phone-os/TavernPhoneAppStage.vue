<script setup lang="ts">
import type { TavernPhoneAppDefinition } from '../../features/phone-os/phone-os-types';

defineProps<{
    app: TavernPhoneAppDefinition | null;
}>();
</script>

<template>
  <section class="tavern-phone-app-stage">
    <component
      :is="app.component"
      v-if="app"
    />
    <section
      v-else
      class="tavern-phone-app tavern-phone-route-missing"
    >
      <strong>Это приложение пока недоступно</strong>
      <p>Вернитесь на рабочий стол телефона и попробуйте снова.</p>
    </section>
  </section>
</template>
