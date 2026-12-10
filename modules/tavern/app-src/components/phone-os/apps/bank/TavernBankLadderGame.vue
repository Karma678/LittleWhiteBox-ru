<script setup lang="ts">
import { computed } from 'vue';
import { useTavernPhoneContext } from '../../../tavern-app-context';
import { TAVERN_PHONE_BANK_APP_ID } from '../../../../features/phone-os/phone-os-types';
import type { TavernBankLadderChoice, TavernBankLadderGameView } from '../../../../../shared/bank/bank-types';
import {
    projectTavernBankActivityRow,
    projectTavernBankActiveLadderTrack,
    tavernBankLadderChoiceLabel,
    tavernBankProbabilityLabel,
    TAVERN_BANK_LADDER_BET_META,
} from '../../../../features/phone-os/apps/bank/tavern-bank-presentation';
import { TAVERN_BANK_FLOOR_PATH } from './bank-routes';

const phone = useTavernPhoneContext();

const game = computed<TavernBankLadderGameView | null>(() => {
    const active = phone.bank.activeGame.value;
    return active && active.kind === 'ladder' ? active : null;
});
const busy = computed(() => !!phone.bank.busyAction.value);
const blockedReason = computed(() => phone.bank.interactionBlockedReason.value);
const currentFloor = computed(() => (game.value ? game.value.completedFloors + 1 : 0));
const maxFloors = TAVERN_BANK_LADDER_BET_META.maxFloors;
const ladderTrack = computed(() => game.value ? projectTavernBankActiveLadderTrack(game.value) : []);
const outcome = computed(() => {
    const record = phone.bank.lastGameOutcome.value;
    if (!record || record.detail.kind !== 'ladder') {return null;}
    const detail = record.detail;
    const row = projectTavernBankActivityRow(record);
    const floors = Array.from({ length: maxFloors }, (unused, index) => {
        const step = detail.steps.find((entry) => entry.floor === index + 1) || null;
        return {
            floor: index + 1,
            played: !!step,
            success: step ? step.success : null,
            choiceLabel: step ? tavernBankLadderChoiceLabel(step.choice) : '',
            amount: step ? step.amountAfterStep : null,
        };
    });
    return {
        won: detail.outcome !== 'failed',
        headline: detail.outcome === 'failed'
            ? 'Падение · ноль'
            : detail.outcome === 'capped'
                ? 'Вершина · забрал'
                : detail.outcome === 'cleared'
                    ? 'Вершина · всё забрано' : 'Забрать и уйти',
        netLabel: row.netLabel,
        positive: row.positive,
        negative: row.negative,
        floors,
    };
});

async function step(choice: TavernBankLadderChoice) {
    const current = game.value;
    if (!current) {return;}
    await phone.bank.stepLadder(current.id, choice);
}

async function cashOut() {
    const current = game.value;
    if (!current || !current.canCashOut) {return;}
    await phone.bank.cashOutLadder(current.id);
}

function backToFloor() {
    phone.bank.clearGameOutcome();
    phone.os.replaceAppRoute(TAVERN_PHONE_BANK_APP_ID, TAVERN_BANK_FLOOR_PATH);
}
</script>

<template>
  <div class="tavern-bank-scroll tavern-bank-game">
    <header class="tavern-bank-game-head">
      <button
        type="button"
        class="tavern-bank-game-back"
        @click="backToFloor"
      >
        К столу
      </button>
      <h2>Лестница риска</h2>
    </header>

    <template v-if="game">
      <section class="tavern-bank-ladder-stage">
        <div class="tavern-bank-ladder-pot">
          <small>Накопленный банк</small>
          <strong>{{ game.cashoutAmount }}</strong>
          <span>монет · ставка {{ game.bet }} монет</span>
        </div>
        <p class="tavern-bank-ladder-progress">
          Уровень <b>{{ currentFloor }}</b> / {{ maxFloors }}
        </p>
      </section>

      <section class="tavern-bank-ladder-history">
        <header>Пять уровней</header>
        <ol>
          <li
            v-for="stepRow in ladderTrack"
            :key="stepRow.floor"
            :class="`is-${stepRow.status}`"
          >
            <span>Уровень {{ stepRow.floor }}</span>
            <em v-if="stepRow.status === 'completed'">{{ stepRow.choiceLabel }}</em>
            <em v-else-if="stepRow.status === 'current'">Текущий</em>
            <em v-else>Не пройден</em>
            <strong v-if="stepRow.status === 'completed'">{{ stepRow.amount }} монет</strong>
            <strong v-else-if="stepRow.status === 'current'">Выбор</strong>
            <strong v-else>-</strong>
          </li>
        </ol>
      </section>

      <section class="tavern-bank-ladder-choices">
        <header>Как пройти этот уровень</header>
        <button
          v-for="choice in game.nextChoices"
          :key="choice.choice"
          type="button"
          class="tavern-bank-ladder-choice"
          :class="`is-${choice.choice}`"
          :disabled="busy || !!blockedReason"
          @click="step(choice.choice)"
        >
          <strong>{{ tavernBankLadderChoiceLabel(choice.choice) }}</strong>
          <span>Шанс успеха: {{ tavernBankProbabilityLabel(choice.successProbabilityBps) }}</span>
          <em>При успехе: до {{ choice.successAmount }} монет</em>
        </button>
      </section>

      <button
        type="button"
        class="tavern-bank-ladder-cash"
        :disabled="busy || !game.canCashOut || !!blockedReason"
        @click="cashOut"
      >
        Забрать и уйти · {{ game.cashoutAmount }} монет
      </button>

      <div
        v-if="phone.bank.actionError.value"
        class="tavern-bank-floor-error"
        role="status"
      >
        {{ phone.bank.actionError.value }}
      </div>
    </template>

    <section
      v-else
      class="tavern-bank-game-settled"
    >
      <template v-if="outcome">
        <strong :class="outcome.won ? 'is-win' : 'is-loss'">
          {{ outcome.headline }}
        </strong>
        <p
          class="tavern-bank-outcome-net"
          :class="{ 'is-positive': outcome.positive, 'is-negative': outcome.negative }"
        >
          Итог: {{ outcome.netLabel }} монет
        </p>
        <ol class="tavern-bank-outcome-ladder">
          <li
            v-for="floor in outcome.floors"
            :key="floor.floor"
            :class="{
              'is-success': floor.played && floor.success,
              'is-fail': floor.played && floor.success === false,
              'is-idle': !floor.played,
            }"
          >
            <span>Уровень {{ floor.floor }}</span>
            <em v-if="floor.played">{{ floor.choiceLabel }}</em>
            <em v-else>Не пройден</em>
            <strong v-if="floor.played && floor.success">Накоплено: {{ floor.amount }} монет</strong>
            <strong v-else-if="floor.played">Провал</strong>
            <strong v-else>-</strong>
          </li>
        </ol>
      </template>
      <template v-else>
        <strong>Раунд завершён</strong>
        <p>Результат записан в раздел «Журнал». Начните новую лестницу или вернитесь к столу за другой игрой.</p>
      </template>
      <button
        type="button"
        @click="backToFloor"
      >
        К столу
      </button>
    </section>
  </div>
</template>
