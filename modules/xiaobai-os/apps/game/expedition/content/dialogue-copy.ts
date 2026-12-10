import { CLOTHING_COPY } from './clothing.js';
import type { ConversationPhase } from '../narrative/conversation.js';

export const DIALOGUE_COPY = Object.freeze({
    affection: 'Симпатия', context: 'Контекст', close: 'Закрыть', loading: 'Чтение данных персонажа',
    retry: 'Прочитать заново', rawReply: 'Показать исходный текст ответа',
    reloadArtwork: 'Перезагрузить изображение персонажа',
    older: 'Посмотреть более ранние сообщения', newer: 'Посмотреть более поздние сообщения', latest: 'К последним',
    regenerate: 'Сгенерировать заново', retrySend: 'Отправить ещё раз', sendFailed: 'Ответ не завершён; исходное сообщение сохранено.', continue: 'Продолжить',
    phases: {
        preparing: 'Подготовка', summarizing: 'Упорядочивание памяти', waiting: 'Ожидание ответа', thinking: 'Размышляет',
        replying: 'Пишет ответ', saving: 'Сохранение ответа', stopping: 'Останавливаем',
    } satisfies Record<ConversationPhase, string>,
    elapsed: (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
    issues: {
        action_rejected: 'Реплика сохранена; приложенное действие недействительно и не выполнено.',
        clothing_rejected: CLOTHING_COPY.rejected,
        reply_invalid: 'Неверный формат ответа. Исходный текст сохранён; действие не выполнено, симпатия не изменилась.',
        reply_incomplete: 'Ответ сгенерирован не полностью. Полученный исходный текст сохранён; действие не выполнено, симпатия не изменилась.',
    },
    shareSecret: '把当前阶段的秘密实际讲给玩家，记录玩家已获得这份情报。',
    follow: '答应与玩家同行时提交；关闭交谈后跟随玩家，跨场景同行，可以进入战区但不参战。', stay: '停止跟随或赶路，留在当前地点等候，玩家离开后仍留在这里。',
    go: (place: string) => `自己步行去${place}，到了在那里等玩家；不移动玩家。`,
    pass: '决定放行，不再进行这场战斗；玩家读完并关闭面板后让路。',
    attack: '决定动手，对话结束；玩家读完并迎战后开始战斗。', fight: 'В бой',
    contextParts: { system: 'Мир и персонажи', situation: 'Текущая ситуация', memory: 'Сводка истории', history: 'Недавний разговор' },
    memoryRetry: 'Повторить',
});
