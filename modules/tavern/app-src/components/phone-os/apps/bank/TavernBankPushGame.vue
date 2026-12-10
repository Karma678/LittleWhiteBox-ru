<script setup lang="ts">
import { computed } from 'vue';
import { useTavernPhoneContext } from '../../../tavern-app-context';
import { TAVERN_PHONE_BANK_APP_ID } from '../../../../features/phone-os/phone-os-types';
import type { TavernBankPushGameView } from '../../../../../shared/bank/bank-types';
import {
    projectTavernBankActivityRow,
    tavernBankProbabilityLabel,
} from '../../../../features/phone-os/apps/bank/tavern-bank-presentation';
import { TAVERN_BANK_FLOOR_PATH } from './bank-routes';

const phone = useTavernPhoneContext();

const game = computed<TavernBankPushGameView | null>(() => {
    const active = phone.bank.activeGame.value;
    return active && active.kind === 'push' ? active : null;
});
const outcome = computed(() => {
    const record = phone.bank.lastGameOutcome.value;
    if (!record || record.detail.kind !== 'push') {return null;}
    const detail = record.detail;
    const row = projectTavernBankActivityRow(record);
    const won = detail.outcome !== 'busted';
    return {
        won,
        headline: detail.outcome === 'busted'
            ? 'Бомба · банк обнулён'
            : detail.outcome === 'cleared'
                ? 'Всё вскрыто' : 'Забрать банк',
        revealedCoins: detail.revealedCoins,
        netLabel: row.netLabel,
        positive: row.positive,
        negative: row.negative,
    };
});
const busy = computed(() => !!phone.bank.busyAction.value);
const blockedReason = computed(() => phone.bank.interactionBlockedReason.value);
const canDraw = computed(() => !!game.value && game.value.remainingCards > 0);
const canCashOut = computed(() => !!game.value && game.value.cashoutAmount > 0);
const bombLabel = computed(() => (
    game.value ? tavernBankProbabilityLabel(game.value.nextBombProbabilityBps) : '0%'
));

async function draw() {
    const current = game.value;
    if (!current || !canDraw.value) {return;}
    await phone.bank.drawPush(current.id);
}

async function cashOut() {
    const current = game.value;
    if (!current || !canCashOut.value) {return;}
    await phone.bank.cashOutPush(current.id);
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
      <h2>Удвой или забери</h2>
    </header>

    <template v-if="game">
      <section class="tavern-bank-push-stage">
        <div class="tavern-bank-push-pot">
          <small>Текущий банк</small>
          <strong>{{ game.cashoutAmount }}</strong>
          <span>монет · открыто золотых карт: {{ game.revealedCoins }}</span>
        </div>
        <dl class="tavern-bank-push-meta">
          <div>
            <dt>В колоде</dt>
            <dd>{{ game.remainingCards }} шт.</dd>
          </div>
          <div>
            <dt>Из них бомб</dt>
            <dd>{{ game.remainingBombs }} шт.</dd>
          </div>
          <div :class="{ 'is-hot': game.nextBombProbabilityBps >= 5000 }">
            <dt>Взрыв на следующей</dt>
            <dd>{{ bombLabel }}</dd>
          </div>
        </dl>
        <p class="tavern-bank-game-note">
          Вход: {{ game.bet }} монет. Каждая золотая карта повышает банк; бомба обнуляет его.
        </p>
      </section>

      <div class="tavern-bank-push-actions">
        <button
          type="button"
          class="tavern-bank-push-draw"
          :disabled="busy || !canDraw || !!blockedReason"
          @click="draw"
        >
          Открыть ещё
        </button>
        <button
          type="button"
          class="tavern-bank-push-cash"
          :disabled="busy || !canCashOut || !!blockedReason"
          @click="cashOut"
        >
          Забрать · {{ game.cashoutAmount }} монет
        </button>
      </div>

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
        <p class="tavern-bank-outcome-detail">
          Открыто золотых карт: {{ outcome.revealedCoins }}.
        </p>
      </template>
      <template v-else>
        <strong>Раунд завершён</strong>
        <p>Результат записан в раздел «Журнал». Начните новый заход или вернитесь к столу за другой игрой.</p>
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
