<script setup lang="ts">
import { computed, ref } from 'vue';
import { useTavernPhoneContext } from '../../../tavern-app-context';
import { TAVERN_PHONE_BANK_APP_ID } from '../../../../features/phone-os/phone-os-types';
import {
    TAVERN_BANK_DICE_BET_META,
    TAVERN_BANK_LADDER_BET_META,
    TAVERN_BANK_PUSH_BET_META,
    TAVERN_BANK_DICE_PAYOUT_LABEL,
} from '../../../../features/phone-os/apps/bank/tavern-bank-presentation';
import {
    TAVERN_BANK_DICE_PATH,
    TAVERN_BANK_LADDER_PATH,
    TAVERN_BANK_PUSH_PATH,
    tavernBankGamePath,
} from './bank-routes';

const phone = useTavernPhoneContext();

const diceBet = ref<number>(TAVERN_BANK_DICE_BET_META.min);
const ladderBet = ref<number>(TAVERN_BANK_LADDER_BET_META.min);

const activeGame = computed(() => phone.bank.activeGame.value);
const activeGameLabel = computed(() => {
    const game = activeGame.value;
    if (!game) {return '';}
    if (game.kind === 'dice') {return 'Блеф на костях';}
    if (game.kind === 'push') {return 'Удвой или забери';}
    return 'Лестница риска';
});
const blockedReason = computed(() => phone.bank.interactionBlockedReason.value);
const busy = computed(() => !!phone.bank.busyAction.value);
const walletReady = computed(() => phone.wallet.balanceReady.value);
const walletBalance = computed(() => phone.wallet.balance.value);
const canAffordDice = computed(() => walletReady.value && walletBalance.value >= diceBet.value);
const canAffordPush = computed(() => walletReady.value && walletBalance.value >= TAVERN_BANK_PUSH_BET_META.bet);
const canAffordLadder = computed(() => walletReady.value && walletBalance.value >= ladderBet.value);

function wagerButtonLabel(readyLabel: string, affordable: boolean): string {
    if (!walletReady.value) {return 'Читаем баланс…';}
    return affordable ? readyLabel : 'Недостаточно средств';
}

function clampBet(value: number, meta: { min: number; max: number; step: number }): number {
    if (!Number.isFinite(value)) {return meta.min;}
    const stepped = Math.round((value - meta.min) / meta.step) * meta.step + meta.min;
    return Math.max(meta.min, Math.min(meta.max, stepped));
}

function nudgeDice(delta: number) {
    diceBet.value = clampBet(diceBet.value + delta, TAVERN_BANK_DICE_BET_META);
}

function nudgeLadder(delta: number) {
    ladderBet.value = clampBet(ladderBet.value + delta, TAVERN_BANK_LADDER_BET_META);
}

function continueActiveGame() {
    const game = activeGame.value;
    if (!game) {return;}
    phone.os.replaceAppRoute(TAVERN_PHONE_BANK_APP_ID, tavernBankGamePath(game.kind));
}

async function startDice() {
    if (!canAffordDice.value) {return;}
    if (await phone.bank.startDice(diceBet.value)) {
        phone.os.replaceAppRoute(TAVERN_PHONE_BANK_APP_ID, TAVERN_BANK_DICE_PATH);
    }
}

async function startPush() {
    if (!canAffordPush.value) {return;}
    if (await phone.bank.startPush()) {
        phone.os.replaceAppRoute(TAVERN_PHONE_BANK_APP_ID, TAVERN_BANK_PUSH_PATH);
    }
}

async function startLadder() {
    if (!canAffordLadder.value) {return;}
    if (await phone.bank.startLadder(ladderBet.value)) {
        phone.os.replaceAppRoute(TAVERN_PHONE_BANK_APP_ID, TAVERN_BANK_LADDER_PATH);
    }
}
</script>

<template>
  <div class="tavern-bank-scroll">
    <div
      v-if="phone.bank.loadError.value"
      class="tavern-bank-notice"
    >
      <strong>Стол пока не открывается</strong>
      <p>{{ phone.bank.loadError.value }}</p>
      <button
        type="button"
        @click="phone.bank.refreshBank"
      >
        Повторить
      </button>
    </div>

    <template v-else>
      <section
        v-if="activeGame"
        class="tavern-bank-floor-resume"
      >
        <div>
          <small>Игра идёт</small>
          <strong>{{ activeGameLabel }}</strong>
          <p>За одним столом можно играть только в одну игру. Сначала вернитесь к столу и завершите текущую, потом начинайте новую.</p>
        </div>
        <button
          type="button"
          @click="continueActiveGame"
        >
          Вернуться к столу
        </button>
      </section>

      <p
        v-else-if="blockedReason"
        class="tavern-bank-floor-hint"
      >
        {{ blockedReason }}
      </p>

      <section class="tavern-bank-floor-games">
        <article class="tavern-bank-floor-game">
          <div
            class="tavern-bank-floor-art is-dice"
            aria-hidden="true"
          >
            <span class="tavern-bank-art-die is-left"><i /><i /><i /></span>
            <span class="tavern-bank-art-die is-right"><i /><i /><i /><i /></span>
          </div>
          <header>
            <h3>Блеф на костях</h3>
            <span>Скрытые кости дилера · выплата {{ TAVERN_BANK_DICE_PAYOUT_LABEL }}</span>
          </header>
          <p>У каждого пять скрытых костей; по очереди называйте ставки, а если считаете, что соперник блефует, вскрывайте. 1 — джокер.</p>
          <div class="tavern-bank-floor-bet">
            <span>Ставка</span>
            <div class="tavern-bank-amount-field">
              <button
                type="button"
                :disabled="busy || !!activeGame"
                aria-label="Уменьшить ставку"
                @click="nudgeDice(-TAVERN_BANK_DICE_BET_META.step)"
              >
                -
              </button>
              <strong>{{ diceBet }}</strong>
              <button
                type="button"
                :disabled="busy || !!activeGame"
                aria-label="Увеличить ставку"
                @click="nudgeDice(TAVERN_BANK_DICE_BET_META.step)"
              >
                +
              </button>
            </div>
            <small>{{ TAVERN_BANK_DICE_BET_META.min }} ~ {{ TAVERN_BANK_DICE_BET_META.max }} 小白-монет</small>
          </div>
          <button
            type="button"
            class="tavern-bank-floor-start"
            :disabled="busy || !!activeGame || !!blockedReason || !canAffordDice"
            @click="startDice"
          >
            {{ wagerButtonLabel('Открыть стол', canAffordDice) }}
          </button>
        </article>

        <article class="tavern-bank-floor-game">
          <div
            class="tavern-bank-floor-art is-push"
            aria-hidden="true"
          >
            <span class="tavern-bank-art-card is-back" />
            <span class="tavern-bank-art-card is-coin"><i /></span>
            <span class="tavern-bank-art-card is-bomb"><i /></span>
          </div>
          <header>
            <h3>Удвой или забери</h3>
            <span>Вход: {{ TAVERN_BANK_PUSH_BET_META.bet }} монет</span>
          </header>
          <p>В колоде семь золотых карт и три бомбы: каждая золотая повышает банк. Забирайте вовремя — бомба обнулит всё.</p>
          <div class="tavern-bank-floor-bet is-fixed">
            <span>Ставка</span>
            <strong>{{ TAVERN_BANK_PUSH_BET_META.bet }}</strong>
            <small>Вход фиксирован: во время открытия карт ставку не поднять</small>
          </div>
          <button
            type="button"
            class="tavern-bank-floor-start"
            :disabled="busy || !!activeGame || !!blockedReason || !canAffordPush"
            @click="startPush"
          >
            {{ wagerButtonLabel('Войти', canAffordPush) }}
          </button>
        </article>

        <article class="tavern-bank-floor-game">
          <div
            class="tavern-bank-floor-art is-ladder"
            aria-hidden="true"
          >
            <span
              v-for="floor in 5"
              :key="floor"
              :style="{ '--bank-floor': floor }"
            />
            <i />
          </div>
          <header>
            <h3>Лестница риска</h3>
            <span>Уровней: {{ TAVERN_BANK_LADDER_BET_META.maxFloors }} · чем выше, тем опаснее</span>
          </header>
          <p>На каждом уровне три варианта: осмотрительный, дерзкий, отчаянный. Успех копит банк, провал обнуляет его; забрать можно в любой момент.</p>
          <div class="tavern-bank-floor-bet">
            <span>Ставка</span>
            <div class="tavern-bank-amount-field">
              <button
                type="button"
                :disabled="busy || !!activeGame"
                aria-label="Уменьшить ставку"
                @click="nudgeLadder(-TAVERN_BANK_LADDER_BET_META.step)"
              >
                -
              </button>
              <strong>{{ ladderBet }}</strong>
              <button
                type="button"
                :disabled="busy || !!activeGame"
                aria-label="Увеличить ставку"
                @click="nudgeLadder(TAVERN_BANK_LADDER_BET_META.step)"
              >
                +
              </button>
            </div>
            <small>{{ TAVERN_BANK_LADDER_BET_META.min }} ~ {{ TAVERN_BANK_LADDER_BET_META.max }} 小白-монет</small>
          </div>
          <button
            type="button"
            class="tavern-bank-floor-start"
            :disabled="busy || !!activeGame || !!blockedReason || !canAffordLadder"
            @click="startLadder"
          >
            {{ wagerButtonLabel('Начать подъём', canAffordLadder) }}
          </button>
        </article>
      </section>

      <div
        v-if="phone.bank.actionError.value"
        class="tavern-bank-floor-error"
        role="status"
      >
        {{ phone.bank.actionError.value }}
      </div>
    </template>
  </div>
</template>
