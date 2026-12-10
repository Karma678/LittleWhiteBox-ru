import { resolveConversationTokens } from '../../agent-core/runtime/context-tokens.js';
import { resetMessageWindow } from '../../agent-core/ui/message-windowing.js';

export const EBOOK_MAX_CONTEXT_TOKENS = 188000;
export const EBOOK_SUMMARY_TRIGGER_TOKENS = 158000;
export const EBOOK_DEFAULT_PRESERVED_TURNS = 2;
export const EBOOK_MIN_PRESERVED_TURNS = 1;

function throwIfAborted(signal) {
    if (signal?.aborted) {
        const error = new Error('Context compaction aborted.');
        error.name = 'AbortError';
        throw error;
    }
}

export function splitEbookMessagesIntoTurns(messages = []) {
    const turns = [];
    let currentTurn = [];

    (messages || []).forEach((message) => {
        if (!message || !['user', 'assistant', 'tool'].includes(message.role)) return;
        if (message.role === 'user' && currentTurn.length) {
            turns.push(currentTurn);
            currentTurn = [message];
            return;
        }
        currentTurn.push(message);
    });

    if (currentTurn.length) {
        turns.push(currentTurn);
    }
    return turns.filter((turn) => turn.length);
}

export function createEbookHistoryCompactionController(deps = {}) {
    const {
        state,
        render = () => {},
        persistConversation = () => {},
        showToast = () => {},
        getActiveProviderConfig = () => ({}),
        buildProviderMessages = () => [],
        getToolDefinitions = () => [],
        countTokens = resolveConversationTokens,
        onCompactionStart = () => {},
        onCompactionProgress = () => {},
        onCompactionComplete = () => {},
        onCompactionUnable = () => {},
        summaryTriggerTokens = EBOOK_SUMMARY_TRIGGER_TOKENS,
        defaultPreservedTurns = EBOOK_DEFAULT_PRESERVED_TURNS,
        minPreservedTurns = EBOOK_MIN_PRESERVED_TURNS,
    } = deps;

    async function countContext(signal, buildMessages = buildProviderMessages) {
        throwIfAborted(signal);
        const providerConfig = getActiveProviderConfig();
        const toolDefinitions = getToolDefinitions();
        const messages = await buildMessages();
        const measurement = await countTokens({
            messages,
            tools: Array.isArray(toolDefinitions) ? toolDefinitions : [],
            providerConfig,
            signal,
        });
        throwIfAborted(signal);
        return { messages, ...measurement };
    }

    function getActiveContextMessages() {
        const turns = splitEbookMessagesIntoTurns(state.messages);
        const archivedCount = Math.min(state.archivedTurnCount, turns.length);
        return turns.slice(archivedCount).flat();
    }

    function pruneArchivedTurnsFromState() {
        const turns = splitEbookMessagesIntoTurns(state.messages);
        const archivedCount = Math.min(state.archivedTurnCount, turns.length);
        if (archivedCount <= 0) return false;
        state.messages = turns.slice(archivedCount).flat();
        state.archivedTurnCount = 0;
        state.historySummary = '';
        resetMessageWindow(state);
        return true;
    }

    function resetCompactionState() {
        state.archivedTurnCount = 0;
        state.historySummary = '';
    }

    async function ensureContextBudget(_adapter, signal, buildMessages = buildProviderMessages) {
        let context = await countContext(signal, buildMessages);
        const initialTokens = context.tokens;
        if (initialTokens <= summaryTriggerTokens) {
            return context;
        }
        throwIfAborted(signal);
        onCompactionStart({
            currentTokens: initialTokens,
            triggerTokens: summaryTriggerTokens,
            status: 'Освобождаем ранние сообщения, оставляем только свежий контекст создания...',
        });

        for (const preservedTurns of [defaultPreservedTurns, minPreservedTurns]) {
            const turns = splitEbookMessagesIntoTurns(state.messages);
            const desiredArchivedTurnCount = Math.max(
                state.archivedTurnCount,
                turns.length - Math.min(preservedTurns, turns.length),
            );
            if (desiredArchivedTurnCount > state.archivedTurnCount) {
                throwIfAborted(signal);
                const previousStatus = state.status;
                state.status = 'Освобождаем ранние сообщения...';
                onCompactionProgress({
                    currentTokens: initialTokens,
                    triggerTokens: summaryTriggerTokens,
                    status: `Оставляем только контекст последних раундов (${preservedTurns})...`,
                });
                render();
                try {
                    throwIfAborted(signal);
                    state.archivedTurnCount = desiredArchivedTurnCount;
                    pruneArchivedTurnsFromState();
                    await persistConversation();
                } catch (error) {
                    state.status = previousStatus || 'Готово';
                    render();
                    throw error;
                }
                state.status = previousStatus || 'Готово';
                render();
                throwIfAborted(signal);
                context = await countContext(signal, buildMessages);
            }

            const currentTokens = context.tokens;
            throwIfAborted(signal);
            onCompactionProgress({
                currentTokens: initialTokens,
                yieldTokens: currentTokens,
                triggerTokens: summaryTriggerTokens,
                status: currentTokens <= summaryTriggerTokens
                    ? `Оставлен только контекст последних раундов (${preservedTurns}).`
                    : 'Свежий контекст создания всё ещё слишком велик, продолжаем сжимать...',
            });
            if (currentTokens <= summaryTriggerTokens) {
                showToast(`Освобождены ранние сообщения, оставлен только контекст последних раундов (${preservedTurns}).`);
                onCompactionComplete({
                    currentTokens: initialTokens,
                    yieldTokens: currentTokens,
                    triggerTokens: summaryTriggerTokens,
                    status: `Оставлен только контекст последних раундов (${preservedTurns}).`,
                });
                render();
                return context;
            }
        }

        showToast('Контекст этого раунда уже слишком велик. Завершите или разделите задачу либо начните заново.');
        onCompactionUnable({
            currentTokens: initialTokens,
            triggerTokens: summaryTriggerTokens,
            status: 'Текущий раунд слишком длинный, автоматическое сжатие невозможно.',
        });
        render();
        return context;
    }

    return {
        ensureContextBudget,
        countContext,
        getActiveContextMessages,
        pruneArchivedTurnsFromState,
        resetCompactionState,
    };
}
