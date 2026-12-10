<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import type { TavernShopItem } from '../../../../../shared/shop/shop-types';
import type { TavernShopActionIntent } from '../../../../features/phone-os/apps/shop/useTavernShopController';

const props = defineProps<{
    intent: TavernShopActionIntent;
    item: TavernShopItem;
    parameters: Record<string, string>;
    knownTargetNames: string[];
    permanentConfirm: boolean;
    busy: boolean;
    blockedReason: string;
    error: string;
}>();

const emit = defineEmits<{
    (event: 'update:parameters', parameters: Record<string, string>): void;
    (event: 'confirm'): void;
    (event: 'cancel'): void;
}>();

const cancelRef = ref<HTMLButtonElement | null>(null);
let returnFocus: HTMLElement | null = null;
const title = computed(() => {
    if (props.intent.kind === 'purchase') {return `Купить «${props.item.name}»?`;}
    if (props.intent.kind === 'deactivate') {
        return props.item.id === 'era-gate' ? 'Вернуться в основную линию времени?' : `Отключить «${props.item.name}»?`;
    }
    if (props.permanentConfirm) {return 'Последнее подтверждение: навсегда';}
    return `Включить «${props.item.name}»?`;
});
const message = computed(() => {
    if (props.intent.kind === 'purchase') {
        return `К оплате: ${props.item.price} 小白-монет. Покупка только положит предмет в рюкзак и не изменит сюжет сразу.`;
    }
    if (props.intent.kind === 'deactivate') {
        if (props.item.id === 'era-gate') {
            return 'После подтверждения следующий основной ответ вернёт вас в основную линию времени; события в целевом периоде останутся уже случившимся прошлым.';
        }
        return 'После отключения правило перестанет добавляться со следующего запроса к модели. Уже созданное не перезаписывается.';
    }
    if (props.permanentConfirm) {
        return 'После активации это правило нельзя отключить кнопкой: останется либо откатить сюжет до точки активации, либо удалить сессию.';
    }
    if (props.item.inputs.some((input) => input.key === 'rule')) {
        return 'Опишите уклад мира — не более 50 символов. После подтверждения это станет постоянным правилом повествования.';
    }
    return props.item.inputs.length
        ? 'Укажите данные, к которым применяется правило. Они будут переданы фиксированному правилу предмета только как данные.'
        : 'После подтверждения это правило начнёт действовать со следующего запроса повествования.';
});
const confirmText = computed(() => {
    if (props.busy) {return 'Отправка…';}
    if (props.blockedReason) {return 'Пока нельзя подтвердить';}
    if (props.intent.kind === 'purchase') {return `Оплатить: ${props.item.price} монет`;}
    if (props.intent.kind === 'deactivate') {return props.item.id === 'era-gate' ? 'Вернуться' : 'Отключить';}
    if (props.item.duration.kind === 'permanent' && !props.permanentConfirm) {return 'Продолжить';}
    if (props.permanentConfirm) {return 'Навсегда';}
    return 'Включить';
});

function confirm(): void {
    if (props.busy || props.blockedReason) {return;}
    emit('confirm');
}

function updateParameter(key: string, value: string) {
    emit('update:parameters', { ...props.parameters, [key]: value });
}

function handleEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || props.busy) {return;}
    event.preventDefault();
    event.stopImmediatePropagation();
    emit('cancel');
}

onMounted(async () => {
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.addEventListener('keydown', handleEscape, true);
    await nextTick();
    const firstInput = document.querySelector<HTMLInputElement>('[data-tavern-phone-modal="shop-action"] input');
    (firstInput || cancelRef.value)?.focus({ preventScroll: true });
});

onBeforeUnmount(() => {
    document.removeEventListener('keydown', handleEscape, true);
    if (returnFocus?.isConnected) {
        try {returnFocus.focus({ preventScroll: true });} catch {returnFocus.focus();}
    }
});
</script>

<template>
  <Teleport to="body">
    <div
      class="tavern-shop-dialog-backdrop"
      data-tavern-phone-modal="shop-action"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="tavern-shop-dialog-title"
      @click.self="!busy && emit('cancel')"
    >
      <form
        class="tavern-shop-dialog"
        :class="{ 'is-permanent': permanentConfirm }"
        @submit.prevent="confirm"
      >
        <header>
          <span>{{ permanentConfirm ? 'После активации не отменить' : 'Использование предмета' }}</span>
          <strong id="tavern-shop-dialog-title">{{ title }}</strong>
        </header>
        <p>{{ message }}</p>
        <div
          v-if="intent.kind === 'activate' && !permanentConfirm && item.inputs.length"
          class="tavern-shop-dialog-fields"
        >
          <label
            v-for="input in item.inputs"
            :key="input.key"
          >
            <span>{{ input.label }}</span>
            <input
              :value="parameters[input.key] || ''"
              type="text"
              :required="input.required"
              :maxlength="input.maxLength"
              :placeholder="input.placeholder"
              :list="input.key === 'targetName' ? `shop-targets-${item.id}` : undefined"
              autocomplete="off"
              @input="updateParameter(input.key, ($event.target as HTMLInputElement).value)"
            >
          </label>
          <datalist
            v-if="item.inputs.some((input) => input.key === 'targetName')"
            :id="`shop-targets-${item.id}`"
          >
            <option
              v-for="name in knownTargetNames"
              :key="name"
              :value="name"
            />
          </datalist>
        </div>
        <dl class="tavern-shop-dialog-receipt">
          <div>
            <dt>Предмет</dt>
            <dd>{{ item.name }}</dd>
          </div>
          <div>
            <dt>{{ intent.kind === 'purchase' ? 'Цена' : 'Срок' }}</dt>
            <dd>
              {{ intent.kind === 'purchase' ? `${item.price} 小白-монет` : item.duration.kind === 'turns' ? `Основных ходов: ${item.duration.rounds}` : item.duration.kind === 'manual' ? 'До ручного отключения' : 'Навсегда' }}
            </dd>
          </div>
          <div
            v-for="input in intent.kind === 'activate' ? item.inputs : []"
            :key="input.key"
          >
            <dt>{{ input.label }}</dt>
            <dd>{{ parameters[input.key] || 'Не заполнено' }}</dd>
          </div>
        </dl>
        <div
          v-if="blockedReason || error"
          class="tavern-shop-dialog-error"
          role="status"
        >
          {{ blockedReason || error }}
        </div>
        <footer>
          <button
            ref="cancelRef"
            type="button"
            :disabled="busy"
            @click="emit('cancel')"
          >
            Отмена
          </button>
          <button
            type="submit"
            :disabled="busy || !!blockedReason"
          >
            {{ confirmText }}
          </button>
        </footer>
      </form>
    </div>
  </Teleport>
</template>
