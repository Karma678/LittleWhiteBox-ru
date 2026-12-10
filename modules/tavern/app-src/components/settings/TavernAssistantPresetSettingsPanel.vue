<script setup lang="ts">
import { computed, ref } from 'vue';
import { useTavernSettingsContext, useTavernShellContext } from '../tavern-app-context';
import { DEFAULT_TAVERN_ASSISTANT_PRESET_ID } from '../../../shared/assistant-presets';
import type { TavernAssistantPresetRecord } from '../../../shared/session-db';
import TavernSaveStatusIconButton from './TavernSaveStatusIconButton.vue';

const settings = useTavernSettingsContext();
const shell = useTavernShellContext();
const {
    activeAssistantPresetId,
    activeSettingsWorkspace,
    assistantPreset,
    assistantPresetDirty,
    assistantPresetItems,
    assistantPresets,
    assistantPresetSaveFeedback,
    assistantPresetStatus,
    createAssistantPreset,
    deleteCurrentAssistantPreset,
    importAssistantPreset,
    saveCurrentAssistantPreset,
    selectAssistantPreset,
    selectAssistantPresetItem,
    selectedAssistantPresetItem,
    shortText,
    updateAssistantPresetPatch,
    updateSelectedAssistantPresetItem,
} = settings;

const selectedAssistantPresetId = computed(() => String(activeAssistantPresetId.value || assistantPreset.value.id || '').trim());
const currentAssistantPresetRecord = computed(() => assistantPresets.value.find((item: TavernAssistantPresetRecord) => item.id === selectedAssistantPresetId.value) || null);
const importInputRef = ref<HTMLInputElement | null>(null);
const statusPanelHelpOpen = ref(false);
const showStatusPanelHelpButton = computed(() => selectedAssistantPresetItem.value?.id === 'statusPrompt');
const assistantPresetSaveButtonDisabled = computed(() => (
    !assistantPresetDirty.value
    || assistantPresetSaveFeedback.value.status === 'saving'
));

async function renameCurrentPreset() {
    const currentName = String(assistantPreset.value.name || '').trim() || 'Пресет ассистента';
    const nextName = await shell.promptTavernDialog({
        title: 'Переименовать пресет ассистента',
        message: 'Введите название пресета:',
        defaultValue: currentName,
        confirmText: 'Сохранить',
    });
    if (nextName === null) {return;}
    const normalized = String(nextName || '').trim();
    if (!normalized || normalized === currentName) {return;}
    updateAssistantPresetPatch({ name: normalized });
}

function triggerImportPreset() {
    importInputRef.value?.click();
}

function openStatusPanelHelp() {
    statusPanelHelpOpen.value = true;
}

function closeStatusPanelHelp() {
    statusPanelHelpOpen.value = false;
}

async function handleImportPreset(event: Event) {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {return;}
    try {
        const text = await file.text();
        await importAssistantPreset(JSON.parse(text));
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error || 'Не удалось импортировать');
        await shell.alertTavernDialog({
            title: 'Не удалось импортировать',
            message: message || 'Не удалось импортировать',
        });
    } finally {
        if (input) {
            input.value = '';
        }
    }
}

function exportCurrentPreset() {
    const name = String(assistantPreset.value.name || 'assistant-preset').trim() || 'assistant-preset';
    const payload = {
        kind: 'littlewhitebox-assistant-preset',
        version: 1,
        exportedAt: new Date().toISOString(),
        preset: assistantPreset.value,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() || 'assistant-preset'}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
}
</script>

<template>
  <div
    v-show="activeSettingsWorkspace === 'assistantPreset'"
    class="panel step-panel preset-workspace"
  >
    <div class="panel-head preset-page-head">
      <div>
        <h2>Пресет ассистента</h2>
      </div>
      <div class="panel-pills">
        <span
          v-if="assistantPresetDirty"
          class="pill warning"
        >Не сохранено</span>
      </div>
    </div>
    <div class="preset-command-bar assistant-preset-command-bar">
      <label class="assistant-preset-picker">
        <select
          :value="selectedAssistantPresetId"
          @change="selectAssistantPreset(($event.target as HTMLSelectElement).value)"
        >
          <option
            v-if="!assistantPresets.length"
            value=""
          >
            Нет доступных пресетов ассистента
          </option>
          <option
            v-for="item in assistantPresets"
            :key="item.id"
            :value="item.id"
          >
            {{ item.name }}{{ item.isBuiltIn ? ' · встроенный' : '' }}
          </option>
        </select>
      </label>
      <div class="assistant-preset-toolstrip">
        <button
          type="button"
          class="assistant-preset-tool icon-button"
          title="Переименовать"
          aria-label="Переименовать"
          @click="renameCurrentPreset"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </button>
        <TavernSaveStatusIconButton
          type="button"
          class="assistant-preset-tool icon-button"
          :status="assistantPresetSaveFeedback.status"
          :error="assistantPresetSaveFeedback.error"
          :disabled="assistantPresetSaveButtonDisabled"
          @click="saveCurrentAssistantPreset"
        />
        <button
          type="button"
          class="assistant-preset-tool icon-button"
          title="Удалить"
          aria-label="Удалить"
          :disabled="!currentAssistantPresetRecord || currentAssistantPresetRecord.id === DEFAULT_TAVERN_ASSISTANT_PRESET_ID"
          @click="deleteCurrentAssistantPreset"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
          </svg>
        </button>
        <button
          type="button"
          class="assistant-preset-tool icon-button"
          title="Добавить"
          aria-label="Добавить"
          @click="createAssistantPreset"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
        </button>
        <button
          type="button"
          class="assistant-preset-tool icon-button"
          title="Импортировать"
          aria-label="Импортировать"
          @click="triggerImportPreset"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 4v11" />
            <path d="m7 11 5 5 5-5" />
            <path d="M4 20h16" />
          </svg>
        </button>
        <button
          type="button"
          class="assistant-preset-tool icon-button"
          title="Экспортировать"
          aria-label="Экспортировать"
          :disabled="!selectedAssistantPresetId"
          @click="exportCurrentPreset"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 20V9" />
            <path d="m17 13-5-5-5 5" />
            <path d="M4 20h16" />
          </svg>
        </button>
        <input
          ref="importInputRef"
          class="assistant-preset-import-input"
          type="file"
          accept="application/json,.json"
          @change="handleImportPreset"
        >
      </div>
    </div>
    <div
      v-if="assistantPresetStatus"
      class="preset-status-line"
    >
      <span>{{ assistantPresetStatus }}</span>
    </div>
    <div class="assistant-preset-studio">
      <aside class="assistant-preset-item-list archive-item-list">
        <div class="assistant-preset-nav-head">
          <strong>Правила обслуживания</strong>
        </div>
        <button
          v-for="item in assistantPresetItems"
          :key="item.id"
          type="button"
          class="assistant-preset-nav-row"
          :class="{ selected: selectedAssistantPresetItem?.id === item.id }"
          @click="selectAssistantPresetItem(item.id)"
        >
          <strong>{{ item.label }}</strong>
          <small>{{ shortText(item.content || 'Обязанности не указаны.', 54) }}</small>
        </button>
      </aside>

      <section class="assistant-preset-detail-panel archive-editor-panel">
        <div class="assistant-preset-line-head">
          <div>
            <strong>{{ selectedAssistantPresetItem?.label || 'Правила обслуживания' }}</strong>
          </div>
          <button
            v-if="showStatusPanelHelpButton"
            type="button"
            class="assistant-preset-help-button icon-button"
            title="Как описывать панель состояния"
            aria-label="Как описывать панель состояния"
            @click="openStatusPanelHelp"
          >
            ?
          </button>
        </div>
        <div
          v-if="selectedAssistantPresetItem"
          class="assistant-preset-detail-fields"
        >
          <label>
            <span>Описание обязанностей</span>
            <textarea
              :value="selectedAssistantPresetItem.content"
              rows="12"
              placeholder="Что должно требовать это правило обслуживания, что сохранять и чего избегать."
              @input="updateSelectedAssistantPresetItem(($event.target as HTMLTextAreaElement).value)"
            />
          </label>
        </div>
        <button
          v-else
          type="button"
          class="assistant-preset-empty-add"
          disabled
        >
          Нет правил для редактирования
        </button>
      </section>
    </div>
    <div
      v-if="statusPanelHelpOpen"
      class="assistant-preset-help-backdrop"
      role="presentation"
      @click.self="closeStatusPanelHelp"
    >
      <section
        class="assistant-preset-help-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="assistant-preset-status-help-title"
        tabindex="-1"
        @keydown.esc="closeStatusPanelHelp"
      >
        <header class="assistant-preset-help-head">
          <h3 id="assistant-preset-status-help-title">
            Как описывать панель состояния
          </h3>
          <button
            type="button"
            class="assistant-preset-help-close icon-button"
            title="Закрыть"
            aria-label="Закрыть"
            @click="closeStatusPanelHelp"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M6 6l12 12" />
              <path d="M18 6 6 18" />
            </svg>
          </button>
        </header>
        <div class="assistant-preset-help-body">
          <section>
            <h4>Что такое панель состояния</h4>
            <p>Панель состояния — это изменяемая UI-панель, которую 小白X обновляет автоматически. Готовая панель автоматически добавляется в контекст чата и используется в следующих ответах как переменные SillyTavern; но вам не нужно описывать, как обновлять её каждый ход, и не нужен структурированный шаблон — просто опишите требования здесь обычными словами.</p>
          </section>
          <section>
            <h4>Что писать здесь</h4>
            <p>Здесь описывается только то, «как должна выглядеть панель состояния»: сколько страниц, какие блоки на каждой странице, какой тип у каждого блока и какие пункты можно добавлять динамически.</p>
          </section>
          <section>
            <h4>Описание типов</h4>
            <p>Текст: подходит для коротких сведений вроде имени, роли, текущего места или цели.</p>
            <p>Число: подходит для изменяющихся значений вроде силы, телосложения, отношения, рассудка или выносливости. Можно указать диапазон или способ отображения:</p>
            <ul>
              <li>Шкала: подходит для значений с верхним и нижним пределом вроде выносливости, рассудка или отношения.</li>
              <li>Процент: подходит для значений, которые естественно выражаются в процентах, — шанс успеха, контроль, загрязнение.</li>
              <li>Точки: подходят для небольших ресурсов в клетках, например очков действия, патронов или слоёв щита.</li>
              <li>Обычное число: подходит для значений, которые не стоит изображать шкалой, — золото, дни, количество.</li>
            </ul>
            <p>Теги: подходят для состояний, которые добавляются и удаляются динамически, например ранение, усталость, страх, отравление, скрытность или благословение. Их количество не фиксировано.</p>
            <p>Предметы: подходят для снаряжения, инвентаря, улик, ключей и расходников. Можно требовать количество, слот, назначение и происхождение; можно просить список или сетку.</p>
          </section>
          <section>
            <h4>Изменение структуры</h4>
            <p>Страницы, блоки и типы образуют каркас панели состояния. После изменения этих требований ассистент перестраивает каркас по текущему пресету и по возможности сохраняет старые значения, которые ещё применимы. Новые NPC, состояния или предметы, появляющиеся по ходу игры, следует добавлять как поля в существующие блоки отношений, состояний или предметов; отдельная страница для каждого нового NPC не создаётся.</p>
          </section>
        </div>
      </section>
    </div>
  </div>
</template>
