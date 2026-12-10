<script setup lang="ts">
import { computed } from 'vue';
import {
    TAVERN_CHAT_FONT_SIZES,
    type TavernChatFontSize,
} from '../../../shared/settings';
import { useTavernSettingsContext, type TavernUserOption } from '../tavern-app-context';
import { observeBackgroundTask } from '../../../../../shared/common/async-errors.js';


const settings = useTavernSettingsContext();
const {
    activeSettingsWorkspace,
    baseSettingsLoading,
    baseSettingsSaving,
    baseSettingsStatus,
    currentTavernUser,
    displaySettings,
    shortText,
    switchingTavernUserId,
    switchTavernUser,
    tavernUsers,
    updateDisplaySettingsPatch,
} = settings;

const currentUserLabel = computed(() => currentTavernUser.value?.name || 'USER не выбран');
const currentUserDescription = computed(() => currentTavernUser.value?.description || 'Контекст чата будет использовать личность и аватар этого USER.');
const currentUserInitial = computed(() => currentTavernUser.value ? userCardInitial(currentTavernUser.value) : 'U');
const selectedUserId = computed(() => currentTavernUser.value?.id || tavernUsers.value.find((user) => user.active)?.id || '');

function userCardInitial(user: TavernUserOption) {
    return (String(user.name || user.id || 'U').trim().slice(0, 1) || 'U').toUpperCase();
}

function handleUserSelect(value: string) {
    const nextUserId = String(value || '').trim();
    if (!nextUserId || nextUserId === selectedUserId.value) {return;}
    observeBackgroundTask(switchTavernUser(nextUserId), { source: import.meta.url, operation: "handleUserSelect" });
}

function handleHiddenOutsideInput(value: string) {
    const next = Number(value);
    if (!Number.isFinite(next)) {return;}
    updateDisplaySettingsPatch({ hiddenOutsideCount: next });
}

function handleLoadBatchInput(value: string) {
    const next = Number(value);
    if (!Number.isFinite(next)) {return;}
    updateDisplaySettingsPatch({ loadBatchSize: next });
}

const chatFontSizeLabels: Record<TavernChatFontSize, string> = {
    small: 'Маленький',
    medium: 'Среднее',
    large: 'Большой',
};

function selectChatFontSize(size: TavernChatFontSize) {
    if (displaySettings.value.chatFontSize === size) {return;}
    updateDisplaySettingsPatch({ chatFontSize: size });
}
</script>

<template>
  <div
    v-show="activeSettingsWorkspace === 'base'"
    class="panel step-panel base-settings-workspace"
  >
    <div class="panel-head preset-page-head">
      <div>
        <h2>Базовые настройки</h2>
      </div>
    </div>
    <div
      v-if="baseSettingsStatus"
      class="preset-status-line"
    >
      <span>{{ baseSettingsStatus }}</span>
    </div>
    <div class="base-settings-scroll">
      <section class="base-settings-section">
        <h3>Переключение USER</h3>
        <select
          class="base-user-select"
          :value="selectedUserId"
          :disabled="baseSettingsLoading || !!switchingTavernUserId || !tavernUsers.length"
          @change="handleUserSelect(($event.target as HTMLSelectElement).value)"
        >
          <option
            v-if="!tavernUsers.length"
            value=""
          >
            {{ baseSettingsLoading ? 'Чтение списка USER' : 'Нет USER для переключения' }}
          </option>
          <option
            v-for="user in tavernUsers"
            :key="user.id"
            :value="user.id"
          >
            {{ user.name }}
          </option>
        </select>
        <div class="base-user-detail">
          <div class="base-user-avatar">
            <img
              v-if="currentTavernUser?.avatarUrl"
              :src="currentTavernUser.avatarUrl"
              :alt="currentUserLabel"
            >
            <span v-else>{{ currentUserInitial }}</span>
          </div>
          <div class="base-user-copy">
            <strong>{{ currentUserLabel }}</strong>
            <p>{{ shortText(currentUserDescription, 120) }}</p>
          </div>
        </div>
      </section>

      <section class="base-settings-section">
        <h3>Скрытие сообщений</h3>
        <div class="base-setting-row">
          <div>
            <strong>Показывать сообщения</strong>
            <span>Сообщения вне диапазона будут скрыты</span>
          </div>
          <input
            :value="displaySettings.hiddenOutsideCount"
            type="number"
            min="1"
            max="20"
            step="1"
            :disabled="baseSettingsSaving"
            @change="handleHiddenOutsideInput(($event.target as HTMLInputElement).value)"
          >
        </div>
        <div class="base-setting-row">
          <div>
            <strong>Подгрузка старых сообщений</strong>
            <span>Сообщений за загрузку</span>
          </div>
          <input
            :value="displaySettings.loadBatchSize"
            type="number"
            min="1"
            max="50"
            step="1"
            :disabled="baseSettingsSaving"
            @change="handleLoadBatchInput(($event.target as HTMLInputElement).value)"
          >
        </div>
      </section>

      <section class="base-settings-section">
        <h3>Шрифт</h3>
        <div class="base-setting-row base-setting-row--controller">
          <div>
            <strong>Шрифт чата</strong>
            <span>Влияет только на текст чата и поле ввода</span>
          </div>
          <div
            class="xb-workspace-controller chat-font-size-controller"
            aria-label="Шрифт чата"
          >
            <button
              v-for="size in TAVERN_CHAT_FONT_SIZES"
              :key="size"
              type="button"
              class="xb-layout-button"
              :class="{ 'is-active': displaySettings.chatFontSize === size }"
              :disabled="baseSettingsSaving"
              @click="selectChatFontSize(size)"
            >
              {{ chatFontSizeLabels[size] }}
            </button>
          </div>
        </div>
      </section>

      <section class="base-settings-section">
        <h3>Управление контекстом</h3>
        <div class="base-context-block">
          <strong>Регулировка пока не поддерживается</strong>
          <p>Когда сообщений больше 20, запускается сжатие и сохраняются последние 10; если после удаления сообщений в окне осталось меньше 5, окно расширяется до 10; память за пределами окна обрабатывает система памяти из контракта.</p>
        </div>
      </section>
    </div>
  </div>
</template>
