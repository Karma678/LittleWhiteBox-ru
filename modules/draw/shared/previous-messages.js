// 前文消息：按设置把目标消息之前的 N 条聊天消息作为「只读上下文」交给场景规划器。
// 只做上下文，不参与插图点：插图点永远只来自当前正文（sceneSource）。
import { createSceneSource, normalizeMessageSceneSourceText } from './scene-source.js';
import { DEFAULT_MESSAGE_FILTER_RULES } from './message-filter-rules.js';

export const CONTEXT_MESSAGES_DEFAULT = 1;
export const CONTEXT_MESSAGES_MAX = 20;
export const PREVIOUS_MESSAGES_MAX_CHARS = 100000;

/** 「最多把多少条消息交给规划器」：含当前消息；1 = 只有当前消息（旧行为）。 */
export function normalizeContextMessages(value) {
    const number = Math.floor(Number(value));
    if (!Number.isFinite(number) || number < 1) return CONTEXT_MESSAGES_DEFAULT;
    return Math.min(CONTEXT_MESSAGES_MAX, number);
}

function messageSpeaker(message) {
    if (message?.is_user) return 'Игрок';
    const name = String(message?.name || '').trim();
    return name ? `ИИ (${name})` : 'ИИ';
}

/**
 * 取目标消息之前的若干条消息，按同样的过滤规则裁剪后拼成一段上下文。
 * 从最近的消息往前取，超过总额度就丢弃更早的消息；单条过长时截断保留开头。
 * @param {Array<object>} chat 聊天消息数组
 * @param {number} targetIndex 目标消息在 chat 中的下标（不包含在结果里）
 */
export function collectPreviousMessagesText(chat, targetIndex, {
    count = CONTEXT_MESSAGES_DEFAULT,
    filterRules = DEFAULT_MESSAGE_FILTER_RULES,
    maxChars = PREVIOUS_MESSAGES_MAX_CHARS,
} = {}) {
    const budget = Math.max(200, Math.floor(Number(maxChars) || PREVIOUS_MESSAGES_MAX_CHARS));
    const remaining = normalizeContextMessages(count) - 1;
    const list = Array.isArray(chat) ? chat : [];
    const end = Math.min(list.length, Math.max(0, Math.floor(Number(targetIndex) || 0)));
    if (remaining <= 0 || end <= 0) return '';
    const blocks = [];
    let total = 0;
    for (let index = end - 1; index >= 0 && blocks.length < remaining; index -= 1) {
        const message = list[index];
        if (!message || message.is_system) continue;
        const content = createSceneSource(
            normalizeMessageSceneSourceText(String(message.mes ?? '')),
            { filterRules },
        ).content.trim();
        if (!content) continue;
        const left = budget - total;
        if (left <= 0) break;
        let body = content;
        if (content.length > left) {
            // Более старое сообщение целиком не помещается — отбрасываем; самое свежее обрезаем.
            if (blocks.length) break;
            body = `${content.slice(0, Math.max(0, left - 1))}…`;
        }
        total += body.length;
        blocks.unshift(`[${messageSpeaker(message)}]\n${body}`);
    }
    if (!blocks.length) return '';
    return `【前文消息 · 仅作上下文，插图只安排在当前正文里】\n${blocks.join('\n\n')}`;
}
