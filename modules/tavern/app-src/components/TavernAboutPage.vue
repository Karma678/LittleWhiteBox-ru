<script setup lang="ts">
import TavernCornerActions from './TavernCornerActions.vue';

defineProps<{
    dark: boolean;
}>();

defineEmits<{
    (event: 'toggle-theme'): void;
    (event: 'back'): void;
}>();
</script>

<template>
  <section class="xb-page tavern-about-page">
    <TavernCornerActions
      compact
      :dark="dark"
      @toggle-theme="$emit('toggle-theme')"
    />
    <button
      type="button"
      class="about-return-inline"
      @click="$emit('back')"
    >
      RETURN TO INDEX
    </button>
    <section class="about-title-block">
      <h1 class="about-title">
        小白酒馆
      </h1>
      <div class="about-sub">
        A CLEANER WAY TO ROLEPLAY
      </div>
    </section>
    <section class="manifesto-body">
      <p class="intro-dropcap">
        Когда вы общаетесь с персонажем на сотни тысяч знаков, история не должна упираться в интерфейс. Таверна 小白X переписала слой отрисовки — длинные диалоги остаются плавными.
      </p>
      <p>Но плавность — лишь основа. Мы хотим дать ролевой игре ещё одного помощника за кулисами. Он не заменяет память, а берёт на себя заботу о деталях, которые легко теряются.</p>
      <div class="feature-block">
        <h3>I. Закулисный агент и две панели</h3>
        <p>Перед сценой вы погружены во взаимодействие с персонажем; за сценой Агент тихо наблюдает за диалогом. Когда нужно, переверните панель и войдите в чат с ассистентом, чтобы разобрать детали или обсудить задумки — не выходя из роли и не мешая персонажам.</p>
      </div>
      <div class="feature-block">
        <h3>II. Живой мир, который развивается сам</h3>
        <p>Агент в фоне упорядочивает сюжетные линии, состояния персонажей и пространственные связи. На основе этих структурированных данных посещённые места, изменения персонажей и связи мира постепенно растут за кулисами. Эта часть ещё развивается.</p>
      </div>
      <div class="feature-block">
        <h3>III. Это по-прежнему ваша таверна</h3>
        <p>Эта основа стоит на привычной вам почве. Карточки персонажей, лорбуки, пресеты чата, регулярные выражения — всё подключено напрямую к самой таверне. Здесь можно вызывать и менять прежние настройки, а в журнале запросов — видеть каждую реальную запись, отправленную агентом.</p>
      </div>
      <div class="feature-block quiet">
        <p>Отложите перегруженные окна параметров, выберите карточку и верните внимание самой истории.</p>
      </div>
    </section>
  </section>
</template>
