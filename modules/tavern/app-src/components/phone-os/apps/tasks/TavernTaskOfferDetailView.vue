<script setup lang="ts">
import type { TavernTaskListing } from '../../../../../shared/tasks/task-types';
import { tavernTaskRewardLabel } from '../../../../features/phone-os/apps/tasks/tavern-task-presentation';

defineProps<{
    listing: TavernTaskListing | null;
    accepted: boolean;
    busy: boolean;
    error: string;
}>();

const emit = defineEmits<{
    (event: 'back'): void;
    (event: 'accept', listing: TavernTaskListing): void;
}>();
</script>

<template>
  <section class="tavern-phone-app tavern-task-detail-page">
    <header class="tavern-task-detail-head">
      <button
        type="button"
        class="tavern-phone-back-button"
        aria-label="К доске заказов"
        @click="emit('back')"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        ><path d="m15 4-8 8 8 8" /></svg>
      </button>
      <div>
        <strong>Детали заказа</strong>
      </div>
      <b v-if="listing">{{ listing.grade }}</b>
      <span v-else />
    </header>
    <div
      v-if="listing"
      class="tavern-task-detail-scroll"
    >
      <article class="tavern-task-dossier">
        <header>
          <span>{{ listing.tags[0] }}</span>
          <h2>{{ listing.title }}</h2>
          <p>{{ listing.hook }}</p>
        </header>
        <div class="tavern-task-dossier-grid">
          <section>
            <span>Цель</span>
            <p>{{ listing.objective }}</p>
          </section>
          <section v-if="listing.requirements">
            <span>Требования</span>
            <p>{{ listing.requirements }}</p>
          </section>
          <section>
            <span>Место</span>
            <p>{{ listing.location }}</p>
          </section>
          <section v-if="listing.posture">
            <span>Вмешательство</span>
            <p>{{ listing.posture }}</p>
          </section>
          <section v-if="listing.timing">
            <span>Время</span>
            <p>{{ listing.timing }}</p>
          </section>
          <section v-if="listing.risk">
            <span>Риск</span>
            <p>{{ listing.risk }}</p>
          </section>
        </div>
        <div
          v-if="listing.tags.length"
          class="tavern-task-dossier-tags"
        >
          <i
            v-for="tag in listing.tags"
            :key="tag"
          >{{ tag }}</i>
        </div>
        <footer>
          <span>Награда в эскроу</span>
          <strong>{{ tavernTaskRewardLabel(listing.reward) }} <small>◈</small></strong>
        </footer>
      </article>
      <div
        v-if="error"
        class="tavern-task-inline-alert"
        role="status"
      >
        <strong>Действие не выполнено</strong>
        <p>{{ error }}</p>
      </div>
    </div>
    <div
      v-else
      class="tavern-task-empty"
    >
      <strong>Этот талон заказа больше не действует</strong>
      <p>Вернитесь к доске заказов и прочитайте актуальное.</p>
    </div>
    <footer
      v-if="listing"
      class="tavern-task-action-dock"
    >
      <button
        type="button"
        :disabled="accepted || busy"
        @click="emit('accept', listing)"
      >
        {{ accepted ? 'Уже принят' : busy ? 'Отправка…' : 'Принять заказ' }}
      </button>
    </footer>
  </section>
</template>
