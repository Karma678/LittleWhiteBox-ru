<script setup lang="ts">
import type {
    TavernTaskCandidate,
    TavernTaskVersionRecord,
} from '../../../../../shared/tasks/task-types';
import {
    tavernTaskDirectionLabel,
    tavernTaskGradeLabel,
    tavernTaskRewardLabel,
    tavernTaskStatusLabel,
    tavernTaskStatusTone,
} from '../../../../features/phone-os/apps/tasks/tavern-task-presentation';
import TavernTaskCandidateList from './TavernTaskCandidateList.vue';
import TavernTaskTimeline from './TavernTaskTimeline.vue';

defineProps<{
    task: TavernTaskVersionRecord | null;
    detailLoading: boolean;
    detailError: string;
    detailResolved: boolean;
    timeline: TavernTaskVersionRecord[];
    timelineLoading: boolean;
    timelineLoadingMore: boolean;
    timelineHasMore: boolean;
    timelineError: string;
    candidateBusy: boolean;
    candidateError: string;
    actionBusy: boolean;
    actionError: string;
}>();

const emit = defineEmits<{
    (event: 'back'): void;
    (event: 'recruit', task: TavernTaskVersionRecord): void;
    (event: 'select', task: TavernTaskVersionRecord, candidate: TavernTaskCandidate): void;
    (event: 'withdraw', task: TavernTaskVersionRecord): void;
    (event: 'load-more'): void;
}>();
</script>

<template>
  <section class="tavern-phone-app tavern-task-detail-page">
    <header class="tavern-task-detail-head">
      <button
        type="button"
        class="tavern-phone-back-button"
        aria-label="К списку задач"
        @click="emit('back')"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        ><path d="m15 4-8 8 8 8" /></svg>
      </button>
      <div>
        <strong>Детали задачи</strong>
      </div>
      <b v-if="task">{{ tavernTaskGradeLabel(task.grade) }}</b>
      <span v-else />
    </header>
    <div
      v-if="task"
      class="tavern-task-detail-scroll"
    >
      <article class="tavern-task-formal-record">
        <header>
          <span>{{ tavernTaskDirectionLabel(task) }}</span>
          <i :class="`is-${tavernTaskStatusTone(task.status)}`">{{ tavernTaskStatusLabel(task.status) }}</i>
          <h2>{{ task.title }}</h2>
        </header>
        <div class="tavern-task-formal-summary">
          <div>
            <span>Награда</span>
            <strong>{{ tavernTaskRewardLabel(task.reward) }} <i>◈</i></strong>
          </div>
          <div v-if="task.issuer.kind === 'player'">
            <span>Исполнитель</span>
            <strong>{{ task.assignee?.name || 'Исполнитель не выбран' }}</strong>
          </div>
          <div v-else>
            <span>Место</span>
            <strong>{{ task.location }}</strong>
          </div>
        </div>
        <dl class="tavern-task-formal-fields">
          <div><dt>Цель</dt><dd>{{ task.objective }}</dd></div>
          <div v-if="task.requirements">
            <dt>Требования</dt><dd>{{ task.requirements }}</dd>
          </div>
          <div><dt>Место</dt><dd>{{ task.location }}</dd></div>
          <div v-if="task.posture">
            <dt>Вмешательство</dt><dd>{{ task.posture }}</dd>
          </div>
          <div v-if="task.timing">
            <dt>Время</dt><dd>{{ task.timing }}</dd>
          </div>
          <div v-if="task.risk">
            <dt>Риск</dt><dd>{{ task.risk }}</dd>
          </div>
          <div><dt>Текущий прогресс</dt><dd>{{ task.progressSummary || 'Ещё не начато' }}</dd></div>
          <div v-if="task.resultSummary">
            <dt>Итог</dt><dd>{{ task.resultSummary }}</dd>
          </div>
        </dl>
        <div
          v-if="task.tags.length"
          class="tavern-task-dossier-tags"
        >
          <i
            v-for="tag in task.tags"
            :key="tag"
          >{{ tag }}</i>
        </div>
      </article>

      <section
        v-if="task.issuer.kind === 'player' && task.status === 'recruiting'"
        class="tavern-task-recruitment"
      >
        <header>
          <strong>Кандидаты</strong>
          <button
            type="button"
            :disabled="candidateBusy || actionBusy"
            @click="emit('recruit', task)"
          >
            {{ candidateBusy ? 'Набор…' : task.candidates.length ? 'Набрать снова' : 'Набрать кандидатов' }}
          </button>
        </header>
        <div
          v-if="candidateError"
          class="tavern-task-inline-alert"
          role="status"
        >
          <p>{{ candidateError }}</p>
        </div>
        <TavernTaskCandidateList
          :candidates="task.candidates"
          :busy="candidateBusy || actionBusy"
          @select="emit('select', task, $event)"
        />
        <button
          type="button"
          class="tavern-task-withdraw-button"
          :disabled="candidateBusy || actionBusy"
          @click="emit('withdraw', task)"
        >
          Отозвать заказ и вернуть награду
        </button>
      </section>

      <div
        v-if="actionError"
        class="tavern-task-inline-alert"
        role="status"
      >
        <p>{{ actionError }}</p>
      </div>

      <TavernTaskTimeline
        :versions="timeline"
        :loading="timelineLoading"
        :loading-more="timelineLoadingMore"
        :has-more="timelineHasMore"
        :error="timelineError"
        @load-more="emit('load-more')"
      />
    </div>
    <div
      v-else-if="detailLoading"
      class="tavern-task-skeleton-list is-detail"
      aria-label="Читаем задачу"
    >
      <span /><span /><span />
    </div>
    <div
      v-else-if="detailError"
      class="tavern-task-empty"
      role="status"
    >
      <strong>Задачу пока не удаётся прочитать</strong>
      <p>{{ detailError }}</p>
    </div>
    <div
      v-else-if="detailResolved"
      class="tavern-task-empty"
    >
      <strong>Этот заказ не найден</strong>
      <p>Возможно, его заменила другая линия времени; вернитесь к списку и прочитайте заново.</p>
    </div>
  </section>
</template>
