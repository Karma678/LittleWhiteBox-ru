<script setup lang="ts">
import { ref, toRef } from 'vue';
import { useTavernPhoneModal } from '../../useTavernPhoneModal';

const props = defineProps<{
    open: boolean;
    busy: boolean;
    error: string;
}>();

const emit = defineEmits<{
    (event: 'close'): void;
    (event: 'confirm'): void;
}>();

const backdropRef = ref<HTMLElement | null>(null);
const confirmRef = ref<HTMLButtonElement | null>(null);

function requestClose(): void {
    if (!props.busy) {emit('close');}
}

useTavernPhoneModal({
    open: toRef(props, 'open'),
    modalRef: backdropRef,
    initialFocus: () => confirmRef.value,
    canClose: () => !props.busy,
    close: requestClose,
});

function closeFromBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) {requestClose();}
}
</script>

<template>
  <Transition name="tavern-pet-dialog">
    <div
      v-if="open"
      ref="backdropRef"
      class="tavern-pet-dialog-backdrop"
      :data-tavern-phone-modal="open ? 'pet-leave' : undefined"
      @click="closeFromBackdrop"
    >
      <section
        class="tavern-pet-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="tavern-pet-leave-title"
        aria-describedby="tavern-pet-leave-copy"
      >
        <small>GOODBYE / GLOBAL</small>
        <h3 id="tavern-pet-leave-title">
          Отпустить?
        </h3>
        <p id="tavern-pet-leave-copy">
          Личность, стадия роста, логово, переписка и все следы будут стёрты; ни одна сессия больше не увидит питомца. Потраченные 小白-монеты не вернутся.
        </p>
        <p
          v-if="error"
          class="tavern-pet-dialog-error"
          role="alert"
        >
          {{ error }}
        </p>
        <div class="tavern-pet-dialog-actions">
          <button
            type="button"
            :disabled="busy"
            @click="requestClose"
          >
            Оставить
          </button>
          <button
            ref="confirmRef"
            type="button"
            class="tavern-pet-danger"
            :disabled="busy"
            @click="emit('confirm')"
          >
            {{ busy ? 'Уходит…' : 'Подтвердить уход' }}
          </button>
        </div>
      </section>
    </div>
  </Transition>
</template>
