import { buildFourthWallAgentRequest, counterMessages } from '../domain/agent-request.js';
import { buildMemoryRequest, formatMemoryMessage } from '../domain/memory-prompt.js';
import { CONTEXT_LIMIT, SUMMARY_TRIGGER, getArchiveEnd } from '../domain/context-policy.js';
import type { resolveConversationTokens } from '../../../../agent-core/runtime/context-tokens.js';
import { normalizeAgentSettings } from '../../../../agent-core/config.js';
import { resolveActiveProviderConfig } from '../../../../agent-core/provider-resolution.js';
import type { XiaobaiOsAgentGateway } from '../../../capabilities/agent/gateway.js';
import type { FourthWallBuiltPrompt, FourthWallGenerationResult, FourthWallSession, FourthWallTaskPhase } from '../types.js';

type Request = ReturnType<typeof buildMemoryRequest>;
export interface FourthWallContextService {
    prepare(options: {
        session: FourthWallSession;
        buildPrompt: (session: FourthWallSession) => FourthWallBuiltPrompt;
        config: unknown;
        signal: AbortSignal;
        manual?: boolean;
        onPhase?: (phase: FourthWallTaskPhase) => void;
        commit: (memory: string, archivedCount: number) => Promise<void>;
    }): Promise<FourthWallBuiltPrompt>;
}

function checkSignal(signal: AbortSignal): void {
    if (signal.aborted) { throw new DOMException('Отменено', 'AbortError'); }
}

function safeEnd(text: string, end: number): number {
    const code = text.charCodeAt(end - 1);
    return code >= 0xD800 && code <= 0xDBFF ? end - 1 : end;
}

/** Fits a chronological prefix, including labeled continuations of oversized messages. */
function collectBatch(session: FourthWallSession, boundary: number, index: number, offset: number, characters: number) {
    const parts: string[] = [];
    let remaining = characters;
    while (index < boundary && remaining > 0) {
        const message = session.history[index];
        const end = safeEnd(message.content, Math.min(message.content.length, offset + remaining));
        if (end <= offset && message.content.length > offset) { break; }
        parts.push(formatMemoryMessage(message, index, message.content.slice(offset, end), offset));
        remaining -= Math.max(1, end - offset);
        offset = end;
        if (offset >= message.content.length) { index++; offset = 0; }
    }
    return { source: parts.join('\n\n'), index, offset };
}

export function createFourthWallContextService(deps: {
    count: (request: Request, config: unknown, signal: AbortSignal) => Promise<number>;
    summarize: (request: Request, config: unknown, signal: AbortSignal) => Promise<FourthWallGenerationResult>;
}): FourthWallContextService {
    return {
        async prepare(options) {
            const { session, config, signal, buildPrompt, onPhase, manual = false } = options;
            const countPrompt = (prompt: FourthWallBuiltPrompt) => deps.count(
                buildFourthWallAgentRequest(prompt), config, signal,
            );
            onPhase?.('counting');
            const initialPrompt = buildPrompt(session);
            const initialTokens = await countPrompt(initialPrompt);
            checkSignal(signal);
            const boundary = getArchiveEnd(session);
            let next = session;
            if ((manual || initialTokens >= SUMMARY_TRIGGER) && boundary > session.archivedCount) {
                onPhase?.('summarizing');
                let memory = session.memory;
                let index = session.archivedCount;
                let offset = 0;
                while (index < boundary) {
                    checkSignal(signal);
                    let characters = SUMMARY_TRIGGER * 2;
                    let batch = collectBatch(session, boundary, index, offset, characters);
                    let request = buildMemoryRequest(memory, batch.source);
                    while (await deps.count(request, config, signal) > SUMMARY_TRIGGER) {
                        checkSignal(signal);
                        characters = Math.floor(characters / 2);
                        if (characters < 2) { throw new Error('Текущая память превышает бюджет сводки; сначала сократите её в панели памяти'); }
                        batch = collectBatch(session, boundary, index, offset, characters);
                        request = buildMemoryRequest(memory, batch.source);
                    }
                    checkSignal(signal);
                    if (batch.index === index && batch.offset === offset) { throw new Error('Не удалось прочитать следующую часть закулисных записей в пределах бюджета'); }
                    const result = await deps.summarize(request, config, signal);
                    checkSignal(signal);
                    const text = String(result.text || '').trim();
                    if (result.refused === true || !text) {
                        throw new Error('Сводка вернулась не полностью; прежняя память и чат не изменены, повторите');
                    }
                    memory = text;
                    index = batch.index;
                    offset = batch.offset;
                }
                next = { ...session, memory, archivedCount: boundary };
                const reduced = await countPrompt(buildPrompt(next));
                checkSignal(signal);
                if (!manual && reduced >= initialTokens) {
                    throw new Error('Сводка не уменьшила занятый контекст; прежняя память и чат не изменены, повторите');
                }
                onPhase?.('saving');
                await options.commit(memory, boundary);
                checkSignal(signal);
            } else if (manual) {
                throw new Error('Нет более раннего чата для сводки; недавний исходный текст нужно сохранить');
            }
            const prompt = buildPrompt(next);
            if (!manual && await countPrompt(prompt) > CONTEXT_LIMIT) {
                throw new Error('Контекст всё ещё превышает 158k: уменьшите глубину основного сюжета, сократите память или слишком длинные недавние сообщения; сохранённые недавние сообщения не удаляются автоматически');
            }
            checkSignal(signal);
            return prompt;
        },
    };
}

export function createGatewayContextService(gateway: XiaobaiOsAgentGateway, countTokens: typeof resolveConversationTokens): FourthWallContextService {
    return createFourthWallContextService({
        async count(request, config, signal) {
            const providerConfig = resolveActiveProviderConfig(normalizeAgentSettings(config || {}));
            return (await countTokens({ messages: counterMessages(request), providerConfig, signal })).tokens;
        },
        async summarize(request, config, signal) {
            const result = await gateway.run({
                ...request, config, signal, temperature: 0.2,
                reasoning: { mode: 'inherit', output: 'hide' },
            });
            return { text: String(result.text || ''), finishReason: String(result.finishReason || ''), refused: result.refused === true };
        },
    });
}
