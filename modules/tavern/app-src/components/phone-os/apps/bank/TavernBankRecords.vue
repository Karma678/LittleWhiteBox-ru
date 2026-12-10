<script setup lang="ts">
import { computed, watch } from 'vue';
import { useTavernPhoneContext, useTavernSessionContext } from '../../../tavern-app-context';
import { useTavernEphemeralDisclosureScope } from '../../../useTavernEphemeralDisclosureScope';
import { projectTavernBankRecordsSummary } from '../../../../features/phone-os/apps/bank/tavern-bank-presentation';

const phone = useTavernPhoneContext();
const session = useTavernSessionContext();
const recordDisclosure = useTavernEphemeralDisclosureScope();

const rows = computed(() => phone.bank.activities.value);
const summary = computed(() => projectTavernBankRecordsSummary(rows.value));

watch(session.selectedSessionId, recordDisclosure.reset);
</script>

<template>
  <div class="tavern-bank-scroll">
    <div
      v-if="phone.bank.loadError.value"
      class="tavern-bank-notice"
    >
      <strong>Не удалось прочитать журнал</strong>
      <p>{{ phone.bank.loadError.value }}</p>
      <button
        type="button"
        @click="phone.bank.refreshBank"
      >
        Повторить
      </button>
    </div>

    <template v-else>
      <section class="tavern-bank-records-summary">
        <div
          class="tavern-bank-records-net"
          :class="{ 'is-positive': summary.netTotal > 0, 'is-negative': summary.netTotal < 0 }"
        >
          <small>Последних операций: {{ rows.length }}</small>
          <strong>{{ summary.netTotalLabel }}</strong>
          <span>монет</span>
        </div>
        <div class="tavern-bank-records-win">
          <small>Побед в играх</small>
          <strong>{{ summary.winCount }} / {{ summary.gameCount }}</strong>
          <span>Доля побед: {{ summary.winRatioLabel }}</span>
        </div>
      </section>

      <p
        v-if="!rows.length"
        class="tavern-bank-empty-copy"
      >
        В журнале пока нет операций банка. Погашение вкладов, расчёты фондов и итоги игр будут записываться здесь.
      </p>

      <ol
        v-else
        class="tavern-bank-records-list"
      >
        <li
          v-for="row in rows"
          :key="row.record.id"
          class="tavern-bank-record"
        >
          <div class="tavern-bank-record-body">
            <strong>{{ row.title }}</strong>
            <span>{{ row.outcomeLabel }}</span>
          </div>
          <b
            class="tavern-bank-record-net"
            :class="{ 'is-positive': row.positive, 'is-negative': row.negative }"
          >
            {{ row.netLabel }}
          </b>
          <details
            class="tavern-bank-record-detail"
            :open="recordDisclosure.isOpen(row.record.id)"
            @toggle="recordDisclosure.setOpenFromEvent(row.record.id, $event)"
          >
            <summary>Посмотреть квитанцию</summary>
            <dl v-if="recordDisclosure.isOpen(row.record.id)">
              <div
                v-for="detail in row.detailRows"
                :key="detail.label"
              >
                <dt>{{ detail.label }}</dt>
                <dd>{{ detail.value }}</dd>
              </div>
            </dl>
          </details>
        </li>
      </ol>
    </template>
  </div>
</template>
