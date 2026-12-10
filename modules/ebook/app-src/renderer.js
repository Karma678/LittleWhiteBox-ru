import { normalizeThoughtBlocks } from '../../agent-core/runtime/protocol.js';
import { renderMarkdownToHtml } from '../../agent-core/ui/message-markdown.js';
import { buildAgentSettingsPanelMarkup } from '../../agent-core/ui/settings-markup.js';
import { escapeHtml, trimInlineText } from './text-utils.js';
import { formatDraftMetrics, formatTextMetrics } from './text-metrics.js';
import { buildTokenCounterPayload, estimateTokenCount } from '../../agent-core/runtime/context-tokens.js';
import { EBOOK_MAX_CONTEXT_TOKENS } from './history-compaction.js';
import { getMessageWindow } from '../../agent-core/ui/message-windowing.js';
import { isWebConfigured } from '../../agent-core/web/tools.js';
import { getEbookToolDefinitions } from '../shared/tool-definitions.js';
import { buildBookContextPrompt, buildBookTurnContextPrompt, EBOOK_SYSTEM_PROMPT } from './prompts.js';

const STUDIO_FILE_SECTIONS = [
    {
        key: 'chapters',
        title: 'Текст',
        description: 'Читалка читает только главы отсюда.',
        badge: 'Читалка',
        empty: 'Текста пока нет.',
        basePath: 'book/chapters/',
        matches: (path) => path.startsWith('book/chapters/'),
    },
    {
        key: 'settings',
        title: 'Черновики сеттинга',
        description: 'Это опора для письма, в читалку не попадает.',
        badge: 'Черновик',
        empty: 'Черновиков сеттинга пока нет.',
        basePath: 'book/',
        matches: (path) => (
            ['book/outline.md', 'book/style.md', 'book/characters.md', 'book/world.md', 'book/state.md', 'book/review-rules.md'].includes(path)
            || path.startsWith('book/reviews/')
            || path.startsWith('book/notes/')
            || path.startsWith('book/volumes/')
        ),
    },
    {
        key: 'sources',
        title: 'Импорт материалов',
        description: 'Импорт из SillyTavern всех сообщений текущего чата, данных персонажа, сводки сюжета 小白X и лорбука.',
        badge: 'Материалы',
        empty: 'Материалов пока нет.',
        basePath: 'book/sources/',
        matches: (path) => path.startsWith('book/sources/'),
    },
];

const FILE_ORDER = [
    'book/chapters/',
    'book/outline.md',
    'book/style.md',
    'book/characters.md',
    'book/world.md',
    'book/state.md',
    'book/review-rules.md',
    'book/reviews/',
    'book/notes/',
    'book/volumes/',
    'book/sources/',
];

const TOOL_PREVIEW_PARSE_LIMIT = 24000;
const renderObjectIds = new WeakMap();
const renderSignatureCache = new WeakMap();
let nextRenderObjectId = 1;

function getRenderObjectId(value) {
    if (!value || typeof value !== 'object') return '0';
    if (!renderObjectIds.has(value)) {
        renderObjectIds.set(value, nextRenderObjectId);
        nextRenderObjectId += 1;
    }
    return renderObjectIds.get(value);
}

function hashString(value = '') {
    const text = String(value || '');
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
}

function getCachedTextSignature(owner, key = '', value = '') {
    const text = String(value || '');
    if (!owner || typeof owner !== 'object') {
        return `${text.length}:${hashString(text)}`;
    }
    const cache = renderSignatureCache.get(owner) || {};
    if (cache[key]?.text === text) return cache[key].signature;
    const signature = `${text.length}:${hashString(text)}`;
    cache[key] = { text, signature };
    renderSignatureCache.set(owner, cache);
    return signature;
}

function getFileOrder(path = '') {
    const index = FILE_ORDER.findIndex((prefix) => path === prefix || path.startsWith(prefix));
    return index >= 0 ? index : FILE_ORDER.length;
}

function sortBookFiles(files = []) {
    return [...files].sort((left, right) => {
        const leftOrder = getFileOrder(left.path);
        const rightOrder = getFileOrder(right.path);
        if (leftOrder !== rightOrder) return leftOrder - rightOrder;
        return left.path.localeCompare(right.path, 'zh-CN');
    });
}

function getChapterFiles(files = []) {
    return sortBookFiles(files).filter((file) => /^book\/chapters\/.+\.md$/.test(file.path));
}

function getActiveChapter(state = {}) {
    const chapters = getChapterFiles(state.files);
    const activePath = chapters.some((file) => file.path === state.readerPath)
        ? state.readerPath
        : chapters[0]?.path || '';
    return {
        chapters,
        activePath,
        active: chapters.find((file) => file.path === activePath) || null,
        index: Math.max(0, chapters.findIndex((file) => file.path === activePath)),
    };
}

function formatChapterLabel(path = '') {
    const match = path.match(/^book\/chapters\/(.+)\.md$/);
    if (!match) return '';
    const raw = match[1];
    if (/^\d+$/.test(raw)) return `Глава ${Number(raw)}`;
    return raw;
}

function formatVolumeLabel(path = '') {
    const match = String(path || '').match(/^book\/volumes\/(.+)\.md$/);
    if (!match) return '';
    const raw = match[1].split('/').pop() || match[1];
    if (/^\d+$/.test(raw)) return `План тома ${Number(raw)}`;
    return `План: ${raw}`;
}

export function formatFileTitle(path = '') {
    const known = {
        'book/outline.md': 'План книги',
        'book/style.md': 'Правила стиля',
        'book/characters.md': 'Персонажи',
        'book/world.md': 'Мир',
        'book/state.md': 'Отслеживание состояния',
        'book/review-rules.md': 'Правила проверки',
        'book/notes/revision-plan.md': 'План правок',
        'book/sources/chat.md': 'Материалы текущего чата',
        'book/sources/character.md': 'Материалы персонажа',
        'book/sources/story-summary.md': 'Материалы сводки сюжета',
        'book/sources/worldbook.md': 'Материалы лорбука',
    };
    if (known[path]) return known[path];
    const chapterLabel = formatChapterLabel(path);
    if (chapterLabel) return chapterLabel;
    const volumeLabel = formatVolumeLabel(path);
    if (volumeLabel) return volumeLabel;
    if (path.startsWith('book/sources/')) return path.replace(/^book\/sources\//, '').replace(/\.md$/, '').split('/').pop() || path;
    if (path.startsWith('book/reviews/')) return `Проверка ${path.replace(/^book\/reviews\//, '').replace(/\.md$/, '').split('/').pop() || ''}`;
    if (path.startsWith('book/notes/')) return path.replace(/^book\/notes\//, '').replace(/\.md$/, '').split('/').pop() || path;
    return path.replace(/^book\//, '');
}

function isChapterPath(path = '') {
    return /^book\/chapters\/.+\.md$/.test(String(path || ''));
}

function stripEbookImageMarkers(content = '') {
    return String(content || '').replace(/\[ebook-image:[a-z0-9\-_]+\]/gi, '').trim();
}

function formatBookDate(timestamp = 0) {
    const date = Number(timestamp) ? new Date(Number(timestamp)) : null;
    if (!date || Number.isNaN(date.getTime())) return 'Время обновления неизвестно';
    return date.toLocaleDateString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function renderProviderReadiness(providerConfig = {}) {
    const provider = String(providerConfig.provider || '');
    const missing = [];
    if (!String(providerConfig.model || '').trim()) missing.push('Модель');
    if (provider === 'openai-compatible' && !String(providerConfig.baseUrl || '').trim()) missing.push('URL');
    if (missing.length) {
        return {
            canRun: false,
            level: 'error',
            text: `Отправка недоступна: сначала заполните ${missing.join(' / ')}.`,
        };
    }
    if ((provider === 'openai-compatible' || provider === 'sillytavern-openai-compatible') && providerConfig.toolMode !== 'tagged-json') {
        return {
            canRun: true,
            level: 'warn',
            text: 'Эта модель иногда нестабильна, письмо может прерываться.',
        };
    }
    return {
        canRun: true,
        level: 'ok',
        text: 'Ассистент по письму работает только с этой книгой.',
    };
}

function formatContextMeterCount(tokens = 0) {
    return `${Math.max(0, Math.round((Number(tokens) || 0) / 1000))}k`;
}

function createContextMeterHasher() {
    let hashA = 2166136261;
    let hashB = 2166136261 ^ 0x9e3779b9;
    let charCount = 0;
    let chunkCount = 0;

    function addText(value = '') {
        const text = String(value ?? '');
        chunkCount += 1;
        charCount += text.length;
        for (let index = 0; index < text.length; index += 1) {
            const code = text.charCodeAt(index);
            hashA ^= code;
            hashA = Math.imul(hashA, 16777619);
            hashB ^= code + 0x9e3779b9 + (hashB << 6) + (hashB >>> 2);
            hashB = Math.imul(hashB, 1597334677);
        }
    }

    function addField(name, value = '') {
        addText('\u001e');
        addText(name);
        addText('\u001f');
        addText(value);
    }

    function digest() {
        return [
            charCount,
            chunkCount,
            (hashA >>> 0).toString(36),
            (hashB >>> 0).toString(36),
        ].join(':');
    }

    return {
        addField,
        digest,
    };
}

function getContextMeterReasoning(state, providerConfig) {
    const tools = getEbookToolDefinitions({ webSearchEnabled: isWebConfigured(providerConfig) });
    return buildTokenCounterPayload(state.messages || [], tools, providerConfig)
        .map(message => message.reasoning_content || '').filter(Boolean).join('\n');
}

export function buildConversationContextMeterStateKey(state = {}, providerConfig = {}) {
    const hasher = createContextMeterHasher();
    hasher.addField('book-id', state.book?.id || '');
    hasher.addField('provider', providerConfig?.provider || '');
    hasher.addField('model', providerConfig?.model || '');
    hasher.addField('tool-mode', providerConfig?.toolMode || '');
    hasher.addField('replayed-reasoning', getContextMeterReasoning(state, providerConfig));
    const files = Array.isArray(state.files) ? state.files : [];
    hasher.addField('file-count', files.length);
    files.forEach((file, index) => {
        hasher.addField(`file:${index}:path`, file?.path || '');
        hasher.addField(`file:${index}:content`, file?.content || '');
    });

    const messages = Array.isArray(state.messages) ? state.messages : [];
    hasher.addField('message-count', messages.length);
    messages.forEach((message, index) => {
        hasher.addField(`message:${index}:role`, message?.role || '');
        hasher.addField(`message:${index}:content`, message?.content || '');
        hasher.addField(`message:${index}:error`, message?.error ? '1' : '0');
        hasher.addField(`message:${index}:tool-call-id`, message?.toolCallId || '');
        hasher.addField(`message:${index}:tool-name`, message?.toolName || '');
        const toolCalls = Array.isArray(message?.toolCalls) ? message.toolCalls : [];
        hasher.addField(`message:${index}:tool-call-count`, toolCalls.length);
        toolCalls.forEach((toolCall, toolCallIndex) => {
            hasher.addField(`message:${index}:tool-call:${toolCallIndex}:id`, toolCall?.id || '');
            hasher.addField(`message:${index}:tool-call:${toolCallIndex}:name`, toolCall?.name || '');
            hasher.addField(`message:${index}:tool-call:${toolCallIndex}:arguments`, toolCall?.arguments || '');
        });
    });

    return hasher.digest();
}

function resolveContextStatsForState(state = {}, providerConfig = {}) {
    const stats = state.contextStats && typeof state.contextStats === 'object' ? state.contextStats : null;
    if (!stats) return null;
    const stateKey = buildConversationContextMeterStateKey(state, providerConfig);
    if (stats.stateKey !== stateKey && !(state.isBusy && stats.source === 'resolved')) return null;
    const usedTokens = Number(stats.usedTokens);
    if (!Number.isFinite(usedTokens)) return null;
    return {
        ...stats,
        usedTokens,
    };
}

export function estimateConversationContextTokens(state = {}, providerConfig = {}) {
    const contextPrompt = buildBookContextPrompt({
        book: state.book,
        files: state.files,
    });
    const turnContextPrompt = buildBookTurnContextPrompt({
        book: state.book,
        files: state.files,
    });
    const lines = [];
    lines.push(`[System]\n${EBOOK_SYSTEM_PROMPT}`);
    lines.push(`[Stable context]\n${contextPrompt}`);
    lines.push(`[Turn context]\n${turnContextPrompt}`);
    lines.push(`[Tools]\n${JSON.stringify(getEbookToolDefinitions({
        webSearchEnabled: isWebConfigured(providerConfig),
    }))}`);
    (state.messages || []).forEach((message) => {
        if (!message || !['user', 'assistant', 'tool'].includes(message.role)) return;
        const roleLabel = message.role === 'user'
            ? 'Пользователь'
            : message.role === 'tool'
                ? `Инструмент: ${message.toolName || message.toolCallId || ''}`
                : 'Электронная книга';
        const toolCalls = message.role === 'assistant' && Array.isArray(message.toolCalls) && message.toolCalls.length
            ? message.toolCalls.map((toolCall) => `${toolCall.name} ${toolCall.arguments || '{}'}`).join('\n')
            : '';
        lines.push(`${roleLabel}: ${[message.content || '', toolCalls].filter(Boolean).join('\n')}`);
    });
    const reasoningContent = getContextMeterReasoning(state, providerConfig);
    if (reasoningContent) lines.push(reasoningContent);
    return estimateTokenCount(lines.join('\n\n'));
}

export function renderConversationContextMeterLabel(state = {}, providerConfig = {}) {
    const stats = resolveContextStatsForState(state, providerConfig);
    const used = stats ? stats.usedTokens : estimateConversationContextTokens(state, providerConfig);
    return `${formatContextMeterCount(used)}/${formatContextMeterCount(EBOOK_MAX_CONTEXT_TOKENS)}`;
}

export function renderConversationContextMeterTitle(state = {}, providerConfig = {}) {
    const stats = resolveContextStatsForState(state, providerConfig);
    const source = String(stats?.source || '').trim();
    const prefix = source === 'resolved'
        ? 'Контекст последней отправки в модель / 188k'
        : 'Оценка контекста для отправки в модель / 188k';
    return prefix;
}

function renderCompactionOverlay(state = {}) {
    const overlay = state.compactionOverlay || {};
    if (!overlay.active) return '';
    const current = formatContextMeterCount(overlay.currentTokens);
    const target = Number(overlay.yieldTokens) > 0 ? formatContextMeterCount(overlay.yieldTokens) : '....';
    const status = String(overlay.status || '').trim() || 'Освобождаем ранние сообщения...';
    return `
        <div class="xb-distillation-layer${overlay.resolved ? ' resolved' : ''}" role="status" aria-live="polite">
            <div class="xb-distillation-backdrop"></div>
            <div class="xb-distillation-aura"></div>
            <section class="xb-distillation-plaque" aria-label="Освобождение контекста">
                <div class="xb-distillation-title">CONTEXT DISTILLATION</div>
                <div class="xb-distillation-status">${escapeHtml(status)}</div>
                <div class="xb-distillation-metrics">
                    <div class="xb-distillation-metric">
                        <strong>${escapeHtml(current)}</strong>
                        <span>Current Load</span>
                    </div>
                    <div class="xb-distillation-divider" aria-hidden="true"></div>
                    <div class="xb-distillation-metric">
                        <strong class="xb-distillation-yield">${escapeHtml(target)}</strong>
                        <span>Yield</span>
                    </div>
                </div>
            </section>
            <div class="xb-distillation-ripple" aria-hidden="true"></div>
        </div>
    `;
}

function renderProtocolNotice(state = {}) {
    const notice = state.protocolNotice || {};
    const message = String(notice.message || '').trim();
    if (!message) return '';
    return `
        <div class="xb-protocol-notice" role="status" aria-live="polite">
            <span>${escapeHtml(message)}</span>
        </div>
    `;
}

function renderThoughtDetails(message = {}, options = {}) {
    const thoughts = normalizeThoughtBlocks(message.thoughts);
    if (!thoughts.length) return '';
    const thoughtKey = String(options.key || '').trim();
    const autoOpen = !!message.streaming;
    const isOpen = autoOpen
        || (thoughtKey && Array.isArray(options.openThoughtKeys) && options.openThoughtKeys.includes(thoughtKey));
    const label = thoughts.length > 1
        ? `${message.streaming ? 'Думает' : 'Показать блок мыслей'} (фрагментов: ${thoughts.length})`
        : (message.streaming ? 'Думает' : 'Показать блок мыслей');
    const thoughtKeyAttr = thoughtKey ? ` data-thought-key="${escapeHtml(thoughtKey)}"` : '';
    const autoOpenAttr = autoOpen ? ' data-auto-open-thought="true"' : '';
    const openAttr = isOpen ? ' open' : '';
    return `
        <details class="xb-thought-details"${thoughtKeyAttr}${autoOpenAttr}${openAttr}>
            <summary>${escapeHtml(label)}</summary>
            ${thoughts.map((item) => `
                <div class="xb-thought-block">
                    <div class="xb-thought-label">${escapeHtml(item.label)}</div>
                    <pre>${escapeHtml(item.text)}</pre>
                </div>
            `).join('')}
        </details>
    `;
}

function buildToolTurnKey(message) {
    // UI identity belongs to this message, not to the provider's call ID or its
    // current history position. Copies keep it; storage and provider projections
    // omit it, so loading another conversation starts a new UI lifetime.
    message.uiProcessId ??= getRenderObjectId(message);
    return `tool-turn:${message.uiProcessId}`;
}

function shouldAutoOpenActiveToolTurn(state = {}, startIndex = -1) {
    // Compaction can remove earlier turns, so derive this boundary from current history.
    const messages = state.messages || [];
    let userIndex = messages.length - 1;
    while (userIndex >= 0 && messages[userIndex]?.role !== 'user') userIndex -= 1;
    return !!state.isBusy && startIndex > userIndex;
}

function parseToolContent(content = '') {
    try {
        const parsed = JSON.parse(String(content || '{}'));
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function extractJsonStringField(jsonText = '', field = '') {
    const text = String(jsonText || '');
    const marker = `"${field}"`;
    const markerIndex = text.indexOf(marker);
    if (markerIndex < 0) return '';
    const colonIndex = text.indexOf(':', markerIndex + marker.length);
    if (colonIndex < 0) return '';
    let quoteIndex = colonIndex + 1;
    while (quoteIndex < text.length && /\s/.test(text[quoteIndex])) quoteIndex += 1;
    if (text[quoteIndex] !== '"') return '';
    let endIndex = quoteIndex + 1;
    let escaped = false;
    while (endIndex < text.length) {
        const char = text[endIndex];
        if (escaped) {
            escaped = false;
        } else if (char === '\\') {
            escaped = true;
        } else if (char === '"') {
            try {
                return JSON.parse(text.slice(quoteIndex, endIndex + 1));
            } catch {
                return '';
            }
        }
        endIndex += 1;
    }
    return '';
}

function parseToolPreviewContent(content = '', options = {}) {
    const text = String(content || '');
    if (options.forceParse || text.length <= TOOL_PREVIEW_PARSE_LIMIT) {
        return parseToolContent(text);
    }
    const message = extractJsonStringField(text, 'summary')
        || extractJsonStringField(text, 'message')
        || extractJsonStringField(text, 'error');
    return {
        __previewOnly: true,
        ok: /"ok"\s*:\s*false/.test(text) ? false : undefined,
        summary: message,
        message,
        error: extractJsonStringField(text, 'error'),
    };
}

function isPlanToolName(name = '') {
    return ['PlanCreate', 'PlanUpdate', 'PlanList', 'PlanGet'].includes(String(name || ''));
}

function formatPlanStatusLabel(status = '') {
    switch (String(status || '').trim()) {
        case 'pending':
            return 'Ожидает';
        case 'in_progress':
            return 'Выполняется';
        case 'blocked':
            return 'Заблокировано';
        case 'completed':
            return 'Выполнено';
        case 'failed':
            return 'Сбой';
        case 'cancelled':
            return 'Отменено';
        default:
            return status || 'Неизвестно';
    }
}

function formatPlanMark(status = '') {
    const normalized = String(status || '').trim();
    if (normalized === 'completed') return '✓';
    if (normalized === 'failed' || normalized === 'cancelled') return '×';
    return '';
}

function formatPlanSummary(parsed = {}, toolName = '') {
    const plan = parsed.plan && typeof parsed.plan === 'object' ? parsed.plan : null;
    const plans = Array.isArray(parsed.plans) ? parsed.plans : [];
    if (parsed.ok === false) {
        return parsed.error ? `Сбой инструмента планирования: ${parsed.error}` : 'Сбой инструмента планирования';
    }
    if (toolName === 'PlanList') {
        return `Планов в списке: ${Number(parsed.count) || plans.length || 0}`;
    }
    if (toolName === 'PlanGet') {
        return plan ? `План: ${plan.title || 'План без названия'}`.trim() : 'План не найден';
    }
    if (toolName === 'PlanCreate') {
        return `План создан: ${plan?.title || 'План без названия'}`.trim();
    }
    if (toolName === 'PlanUpdate') {
        return `План обновлён: ${plan?.title || 'План без названия'}`.trim();
    }
    return parsed.summary || 'План получен';
}

function renderPlanItem(plan = {}) {
    const title = String(plan.title || 'План без названия').trim();
    const status = String(plan.status || '').trim();
    const blockerCount = Array.isArray(plan.blockedBy) ? plan.blockedBy.length : 0;
    const meta = [
        status ? `Статус: ${formatPlanStatusLabel(status)}` : '',
        plan.priority ? `Приоритет: ${plan.priority}` : '',
        blockerCount ? `Зависимостей: ${blockerCount}` : '',
    ].filter(Boolean).join('，');
    const detail = [
        meta,
        plan.result ? `Результат: ${trimInlineText(plan.result, 180)}` : '',
        plan.error ? `Ошибка: ${trimInlineText(plan.error, 180)}` : '',
    ].filter(Boolean).join('\n');
    return `
        <div class="xb-tool-plan-item">
            <span class="xb-tool-plan-box">${escapeHtml(formatPlanMark(status))}</span>
            <p>
                <strong>${escapeHtml(title)}</strong>
                ${detail ? `<small>${escapeHtml(detail)}</small>` : ''}
            </p>
        </div>
    `;
}

function renderPlanToolBody(toolMessage = {}, parsed = parseToolContent(toolMessage.content)) {
    if (!isPlanToolName(toolMessage.toolName)) return '';
    const plan = parsed.plan && typeof parsed.plan === 'object' ? parsed.plan : null;
    const plans = Array.isArray(parsed.plans) ? parsed.plans : [];
    const blockers = Array.isArray(parsed.blockers)
        ? parsed.blockers.filter((item) => item && typeof item === 'object')
        : [];
    const items = plans.length ? plans : (plan ? [plan] : []);
    const hasPlanPayload = plan || plans.length || blockers.length || parsed.ok === false || parsed.summary || parsed.message || parsed.error;
    if (!hasPlanPayload) return '';
    const blockerItems = blockers.map((item) => ({
        id: item.id,
        title: item.title || item.id,
        status: item.status || 'blocked',
    }));
    const summary = formatPlanSummary(parsed, toolMessage.toolName);
    return `
        <div class="xb-tool-plan">
            <small>${escapeHtml(summary || 'План получен')}</small>
            ${items.length ? `<div class="xb-tool-plan-list">${items.map(renderPlanItem).join('')}</div>` : ''}
            ${blockerItems.length ? `
                <div class="xb-tool-plan-blockers">
                    <span>Блокирующие зависимости</span>
                    <div class="xb-tool-plan-list">${blockerItems.map(renderPlanItem).join('')}</div>
                </div>
            ` : ''}
            ${parsed.ok === false && parsed.message ? `<small>${escapeHtml(parsed.message)}</small>` : ''}
        </div>
    `;
}

function formatToolSummary(message = {}, parsedOverride = null) {
    const parsed = parsedOverride && typeof parsedOverride === 'object'
        ? parsedOverride
        : parseToolContent(message.content);
    const fallback = parsed.__previewOnly
        ? `${message.toolName || 'Инструмент'} вернул результат.`
        : String(message.content || '');
    return trimInlineText(
        parsed.summary
        || parsed.message
        || parsed.error
        || fallback,
        220,
    ) || 'Инструмент вернул результат.';
}

function formatElapsedMs(ms = 0) {
    const value = Number(ms) || 0;
    if (!value) return '';
    return `${(value / 1000).toFixed(1)}s`;
}

function renderLiveToolPayload(item = {}) {
    const payload = Array.isArray(item.payload) ? item.payload : [];
    if (!payload.length) return '';
    return `
        <div class="xb-tool-payload">
            ${payload.map((entry) => `
                <div class="xb-tool-payload-row">
                    <span>${escapeHtml(entry.label || '')}</span>
                    <p>${escapeHtml(trimInlineText(entry.text || '', 260))}</p>
                </div>
            `).join('')}
        </div>
    `;
}

function renderLiveToolProgress(item = {}) {
    const progress = Array.isArray(item.progress) ? item.progress : [];
    if (!progress.length) return '';
    return `
        <div class="xb-tool-progress">
            ${progress.map((entry) => `
                <div class="xb-tool-progress-row">
                    <span>${escapeHtml(entry.label || '')}</span>
                    <p>${escapeHtml(trimInlineText(entry.text || '', 260))}</p>
                </div>
            `).join('')}
        </div>
    `;
}

function renderLiveToolTraceItem(item = {}) {
    const hasStatus = item.status === 'running' || item.status === 'resolved';
    const isRunning = item.status === 'running';
    const payloadHtml = renderLiveToolPayload(item);
    const progressHtml = renderLiveToolProgress(item);
    const hasPayload = !!payloadHtml;
    const statusText = !hasStatus
        ? ''
        : isRunning
        ? 'Выполняется'
        : (item.ok === false ? 'Сбой' : 'Получено');
    const elapsed = hasStatus && !isRunning ? formatElapsedMs(item.elapsedMs) : '';
    const statusSuffix = elapsed ? ` · ${elapsed}` : '';
    const summary = trimInlineText(item.summary, 220) || (isRunning ? 'Инструмент запущен, ждём результата.' : 'Инструмент вернул результат.');
    const classes = [
        'xb-tool',
        hasPayload ? 'has-payload' : '',
        hasStatus ? (isRunning ? 'is-running' : 'is-resolved') : '',
        item.ok === false ? 'is-error' : '',
    ].filter(Boolean).join(' ');
    const headHtml = `
        <div class="xb-tool-head">
            <span>${escapeHtml(item.title || item.name || 'Вызов инструмента')}</span>
            ${statusText ? `<em>${escapeHtml(`${statusText}${statusSuffix}`)}</em>` : ''}
        </div>
    `;
    const resultHtml = `
        ${headHtml}
        <small>${escapeHtml(summary)}</small>
    `;
    return `
        <div class="${escapeHtml(classes)}">
            ${hasPayload ? `
                ${payloadHtml}
                ${progressHtml}
                <div class="xb-tool-result">${resultHtml}</div>
            ` : `${progressHtml}${resultHtml}`}
        </div>
    `;
}

function renderStoredToolMessage(toolMessage = {}) {
    const parsed = parseToolPreviewContent(toolMessage.content, {
        forceParse: isPlanToolName(toolMessage.toolName),
    });
    const planBody = renderPlanToolBody(toolMessage, parsed);
    const display = toolMessage.toolDisplay && typeof toolMessage.toolDisplay === 'object'
        ? toolMessage.toolDisplay
        : null;
    if (!display) {
        return `
            <div class="xb-tool ${parsed.ok === false ? 'is-error' : ''}">
                <div class="xb-tool-plain-title">${escapeHtml(toolMessage.toolName || 'Результат инструмента')}</div>
                ${planBody || `<small>${escapeHtml(formatToolSummary(toolMessage, parsed))}</small>`}
            </div>
        `;
    }
    if (planBody) {
        return `
            <div class="xb-tool ${parsed.ok === false ? 'is-error' : 'is-resolved'}">
                <div class="xb-tool-head">
                    <span>${escapeHtml(display.title || toolMessage.toolName || 'Результат инструмента')}</span>
                    <em>${escapeHtml(display.status === 'running' ? 'Выполняется' : 'Получено')}</em>
                </div>
                ${planBody}
            </div>
        `;
    }
    return renderLiveToolTraceItem({
        name: toolMessage.toolName || 'Результат инструмента',
        title: display.title || toolMessage.toolName || 'Результат инструмента',
        ok: parsed.ok !== false,
        status: display.status || 'resolved',
        summary: formatToolSummary(toolMessage, parsed),
        payload: Array.isArray(display.payload) ? display.payload : [],
        elapsedMs: Number(display.elapsedMs) || 0,
    });
}

function renderMessageMarkdownHtml(text = '') {
    return renderMarkdownToHtml(String(text || '').trim());
}

function renderReaderInlineMarkdown(text = '') {
    return escapeHtml(text)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
}

function renderReaderMarkdownFallback(text = '') {
    const raw = String(text || '').trim();
    if (!raw) return '';
    const heading = raw.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
        const level = Math.min(3, heading[1].length);
        return `<h${level}>${renderReaderInlineMarkdown(heading[2])}</h${level}>`;
    }
    if (/^>\s?/.test(raw)) {
        const quoteText = raw.split('\n').map((line) => line.replace(/^>\s?/, '')).join('\n');
        return `<blockquote>${renderReaderInlineMarkdown(quoteText).replace(/\n/g, '<br>')}</blockquote>`;
    }
    return `<p>${renderReaderInlineMarkdown(raw).replace(/\n/g, '<br>')}</p>`;
}

function renderReaderMarkdownBlock(text = '', paragraphIndex = 0) {
    const raw = String(text || '').trim();
    let html = renderMarkdownToHtml(raw);
    if (html === escapeHtml(raw).replace(/\n/g, '<br>')) {
        html = renderReaderMarkdownFallback(raw);
    }
    if (!html) return '';
    return `<div class="xb-reader-md${paragraphIndex === 0 ? ' xb-reader-drop' : ''}" data-reader-block-key="reader-block:${paragraphIndex}">${html}</div>`;
}

function renderBookCards(state = {}) {
    if (state.isShelfLoading) {
        return `<div class="xb-empty xb-library-empty">${escapeHtml(state.status || 'Открываем полку...')}</div>`;
    }
    if (state.shelfLoadError) {
        return `
            <div class="xb-empty xb-library-empty">
                <p>${escapeHtml(state.status || 'Не удалось загрузить полку')}</p>
                <button id="xb-library-retry-shelf" class="xb-shelf-action" type="button">Повторить открытие полки</button>
            </div>
        `;
    }
    if (!state.books.length) {
        return '<div class="xb-empty xb-library-empty">На полке пока нет книг.</div>';
    }
    const deleteMode = !!state.isDeleteBookOpen;
    return state.books.map((book) => {
        const active = book.id === state.book?.id ? ' is-active' : '';
        const modeClass = deleteMode ? ' is-delete-target' : '';
        const dataAttr = deleteMode
            ? `data-delete-book-id="${escapeHtml(book.id)}"`
            : `data-book-id="${escapeHtml(book.id)}"`;
        const chapterCount = getBookChapterCount(book, state);
        return `
            <button class="xb-library-book${active}${modeClass}" ${dataAttr} ${state.isBusy || state.isShelfLoading || state.shelfLoadError ? 'disabled' : ''}>
                <span class="xb-book-spine"></span>
                <span class="xb-library-book-main">
                    <strong>${escapeHtml(book.title || 'Рукопись без названия')}</strong>
                    <small>${deleteMode ? 'Нажмите, чтобы удалить книгу' : `Создано глав: ${chapterCount}`}</small>
                </span>
                <span class="xb-library-book-foot">
                    <em>${deleteMode ? 'DELETE' : `Глав: ${chapterCount}`}</em>
                    <small>${escapeHtml(formatBookDate(book.updatedAt))}</small>
                </span>
            </button>
        `;
    }).join('');
}

function getBookChapterCount(book = {}, state = {}) {
    const count = Number(book.chapterCount);
    if (Number.isFinite(count) && count >= 0) return Math.floor(count);
    if (book.id && book.id === state.book?.id) {
        return getChapterFiles(state.files).filter((file) => {
            const content = String(file.content || '').trim();
            return content && content !== 'Начните писать текст здесь.';
        }).length;
    }
    return 0;
}

function renderLibraryShelfActions(state = {}, bookCount = 0) {
    const deleteMode = !!state.isDeleteBookOpen;
    const shelfBusy = !!state.isShelfLoading || !!state.shelfLoadError;
    const canDelete = bookCount > 0 && !state.isBusy && !shelfBusy;
    return `
        <div class="xb-shelf-actions" aria-label="Действия с полкой">
            <button id="xb-library-new-book" class="xb-shelf-action" type="button" title="Новая рукопись" aria-label="Новая рукопись" ${state.isBusy || shelfBusy ? 'disabled' : ''}>
                <span class="xb-shelf-action-ring" aria-hidden="true">+</span>
                <strong>Новая рукопись</strong>
            </button>
            ${deleteMode ? `
                <button id="xb-delete-book-close" class="xb-shelf-action xb-shelf-action-danger is-active" type="button" title="Выйти из режима удаления" aria-label="Выйти из режима удаления">
                    <span class="xb-shelf-action-ring" aria-hidden="true">-</span>
                    <strong>Выйти из удаления</strong>
                </button>
            ` : `
                <button id="xb-library-delete-book" class="xb-shelf-action xb-shelf-action-danger" type="button" title="Удалить рукопись" aria-label="Удалить рукопись" ${canDelete ? '' : 'disabled'}>
                    <span class="xb-shelf-action-ring" aria-hidden="true">-</span>
                    <strong>Удалить рукопись</strong>
                </button>
            `}
        </div>
    `;
}

function renderExitIcon() {
    return `
        <svg class="xb-exit-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <path d="M16 17l5-5-5-5"></path>
            <path d="M21 12H9"></path>
        </svg>
    `;
}

function renderImportIcon() {
    return `
        <svg class="xb-theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v12"></path>
            <path d="m7 10 5 5 5-5"></path>
            <path d="M5 21h14"></path>
            <path d="M5 17v4"></path>
            <path d="M19 17v4"></path>
        </svg>
    `;
}

function renderExportIcon() {
    return `
        <svg class="xb-theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 21V9"></path>
            <path d="m7 14 5-5 5 5"></path>
            <path d="M5 3h14"></path>
            <path d="M5 3v4"></path>
            <path d="M19 3v4"></path>
        </svg>
    `;
}

function renderTransferTrayIcon() {
    return `
        <svg class="xb-theme-icon xb-transfer-tray-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v10"></path>
            <path d="m8 9 4 4 4-4"></path>
            <path d="M5 14.5v3.2c0 1 .8 1.8 1.8 1.8h10.4c1 0 1.8-.8 1.8-1.8v-3.2"></path>
            <path d="M8 16.5h8"></path>
        </svg>
    `;
}

export function renderThemeToggleIcon(colorTheme = 'dark') {
    const isLight = colorTheme === 'light';
    if (isLight) {
        return '<span class="xb-theme-glyph" aria-hidden="true">☾</span>';
    }
    return `
        <svg class="xb-theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4"></circle>
            <path d="M12 2v2"></path>
            <path d="M12 20v2"></path>
            <path d="m4.93 4.93 1.41 1.41"></path>
            <path d="m17.66 17.66 1.41 1.41"></path>
            <path d="M2 12h2"></path>
            <path d="M20 12h2"></path>
            <path d="m6.34 17.66-1.41 1.41"></path>
            <path d="m19.07 4.93-1.41 1.41"></path>
        </svg>
    `;
}

function renderBookTransferMenuDialog(state = {}) {
    if (!state.isBookTransferMenuOpen) return '';
    const bookCount = Array.isArray(state.books) ? state.books.length : 0;
    const transferActive = !!state.bookTransferProgress;
    const disabled = state.isBusy || transferActive || state.isShelfLoading || state.shelfLoadError;
    return `
        <div class="xb-ebook-delete-overlay xb-ebook-transfer-menu-overlay" id="xb-book-transfer-menu-overlay">
            <div class="xb-ebook-delete-dialog xb-ebook-transfer-menu-dialog" role="dialog" aria-modal="true" aria-labelledby="xb-book-transfer-menu-title">
                <div class="xb-ebook-delete-head">
                    <div>
                        <h2 id="xb-book-transfer-menu-title">Передача книг</h2>
                    </div>
                    <button id="xb-book-transfer-menu-close" class="xb-icon-button" type="button" title="Закрыть" aria-label="Закрыть">×</button>
                </div>
                <div class="xb-book-transfer-menu-list">
                    <button class="xb-book-transfer-menu-choice" type="button" id="xb-book-transfer-download" ${disabled || !bookCount ? 'disabled' : ''}>
                        <span>${renderExportIcon()}</span>
                        <strong>Скачать книгу</strong>
                    </button>
                    <button class="xb-book-transfer-menu-choice" type="button" id="xb-book-transfer-upload" ${disabled ? 'disabled' : ''}>
                        <span>${renderImportIcon()}</span>
                        <strong>Загрузить книгу</strong>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderBookExportDialog(state = {}) {
    if (!state.isBookExportOpen) return '';
    const books = Array.isArray(state.books) ? state.books : [];
    const transferActive = !!state.bookTransferProgress;
    const list = books.length
        ? books.map((book) => `
            <button class="xb-ebook-export-book" type="button" data-export-book-id="${escapeHtml(book.id)}" ${state.isBusy || transferActive ? 'disabled' : ''}>
                <span>
                    <strong>${escapeHtml(book.title || 'Рукопись без названия')}</strong>
                    <small>${escapeHtml(formatBookDate(book.updatedAt))}</small>
                </span>
                <em>Экспортировать</em>
            </button>
        `).join('')
        : '<div class="xb-ebook-delete-note">На полке нет книг для экспорта.</div>';
    return `
        <div class="xb-ebook-delete-overlay xb-ebook-export-overlay" id="xb-book-export-overlay">
            <div class="xb-ebook-delete-dialog xb-ebook-export-dialog" role="dialog" aria-modal="true" aria-labelledby="xb-book-export-title">
                <div class="xb-ebook-delete-head">
                    <div>
                        <h2 id="xb-book-export-title">Экспорт пакета произведения</h2>
                        <p class="xb-ebook-export-note">Выберите книгу — экспортируются файлы рукописи и иллюстрации, вставленные в читалке.</p>
                    </div>
                    <button id="xb-book-export-close" class="xb-icon-button" type="button" title="Закрыть" aria-label="Закрыть">×</button>
                </div>
                <div class="xb-ebook-delete-list xb-ebook-export-list">
                    ${list}
                </div>
            </div>
        </div>
    `;
}

function renderBookTransferOverlay(state = {}) {
    const progress = state.bookTransferProgress;
    if (!progress) return '';
    const mode = progress.mode === 'import' ? 'Импорт пакета произведения' : 'Экспорт пакета произведения';
    const title = String(progress.title || '').trim();
    const detail = String(progress.detail || '').trim() || 'Обрабатываем пакет произведения...';
    return `
        <div class="xb-ebook-transfer-overlay" role="status" aria-live="polite">
            <div class="xb-ebook-transfer-panel">
                <div class="xb-ebook-transfer-orbit" aria-hidden="true">
                    <span></span>
                    <span></span>
                </div>
                <div class="xb-ebook-transfer-copy">
                    <strong>${escapeHtml(mode)}</strong>
                    ${title ? `<small>${escapeHtml(title)}</small>` : ''}
                    <p>${escapeHtml(detail)}</p>
                </div>
                <div class="xb-ebook-transfer-bar" aria-hidden="true"><span></span></div>
            </div>
        </div>
    `;
}

function renderLibraryShell(options = {}) {
    const state = options.state || {};
    const bookCount = Array.isArray(state.books) ? state.books.length : 0;
    const themeClass = state.colorTheme === 'light' ? 'theme-light' : 'theme-dark';
    const themeToggleIcon = renderThemeToggleIcon(state.colorTheme);
    const themeToggleTitle = state.colorTheme === 'light' ? 'Переключить на тёмное оформление' : 'Переключить на светлое оформление';
    const transferActive = !!state.bookTransferProgress;
    const shelfBusy = !!state.isShelfLoading || !!state.shelfLoadError;
    const shelfStatus = String(state.status || '').trim();
    const metaText = state.isShelfLoading || state.shelfLoadError
        ? shelfStatus || 'Открываем полку...'
        : (bookCount ? `Рукописей: ${bookCount} · локальная полка` : 'Локальная полка · ждём первую рукопись');
    return `
        <div class="xb-ebook-screen xb-library-screen ${escapeHtml(themeClass)}${state.isDeleteBookOpen ? ' is-delete-mode' : ''}">
            <div class="xb-ambient-aurora"></div>
            <header class="xb-archive-header">
                <div class="xb-archive-title-block">
                    <h1>Электронная книга 小白X</h1>
                    <p class="xb-archive-subtitle">Платформа иммерсивного создания и чтения с агентом</p>
                    <div class="xb-archive-meta">${escapeHtml(metaText)}</div>
                </div>
                <div class="xb-global-actions">
                    <button id="xb-library-transfer-book" class="xb-glass-button xb-transfer-button" type="button" title="Передача книг" aria-label="Передача книг" ${state.isBusy || transferActive || shelfBusy ? 'disabled' : ''}>${renderTransferTrayIcon()}</button>
                    <button id="xb-theme-toggle" class="xb-glass-button xb-theme-button" type="button" title="${escapeHtml(themeToggleTitle)}" aria-label="${escapeHtml(themeToggleTitle)}">${themeToggleIcon}</button>
                    <button id="xb-close" class="xb-glass-button xb-exit-button" type="button" title="Выйти из электронной книги" aria-label="Выйти из электронной книги">${renderExitIcon()}</button>
                </div>
            </header>
            <main class="xb-shelf-container">
                ${state.isDeleteBookOpen ? '<div class="xb-delete-mode-note">Режим удаления: нажатие на книгу удалит содержимое рукописи и историю письма.</div>' : ''}
                <section class="xb-library-grid${bookCount ? '' : ' is-empty'}" aria-label="Список книг">
                    ${renderBookCards(state)}
                    ${renderLibraryShelfActions(state, bookCount)}
                </section>
            </main>
            ${renderBookTransferMenuDialog(state)}
            ${renderBookExportDialog(state)}
            ${renderBookTransferOverlay(state)}
            ${state.toast ? `<div class="xb-toast">${escapeHtml(state.toast)}</div>` : ''}
        </div>
    `;
}

function renderBookEntryShell(options = {}) {
    const state = options.state || {};
    const themeClass = state.colorTheme === 'light' ? 'theme-light' : 'theme-dark';
    const themeToggleIcon = renderThemeToggleIcon(state.colorTheme);
    const themeToggleTitle = state.colorTheme === 'light' ? 'Переключить на тёмное оформление' : 'Переключить на светлое оформление';
    return `
        <div class="xb-ebook-screen xb-entry-screen ${escapeHtml(themeClass)}">
            <div class="xb-ambient-aurora"></div>
            <button class="xb-portal-close" id="xb-library-link" title="Назад к полке" aria-label="Назад к полке">×</button>
            <button class="xb-portal-theme" id="xb-theme-toggle" type="button" title="${escapeHtml(themeToggleTitle)}" aria-label="${escapeHtml(themeToggleTitle)}">${themeToggleIcon}</button>
            <main class="xb-entry-portal" aria-label="Вход в книгу">
                <section class="xb-entry-actions">
                    <button class="xb-entry-action is-studio" data-entry-action="studio">
                        <strong>Мастерская</strong>
                        <span>Платформа письма с агентом</span>
                    </button>
                    <button class="xb-entry-action is-reader" data-entry-action="reader">
                        <strong>Чтение</strong>
                        <span>Иммерсивная читалка</span>
                    </button>
                </section>
            </main>
            ${state.toast ? `<div class="xb-toast">${escapeHtml(state.toast)}</div>` : ''}
        </div>
    `;
}

function getFileGroup(path = '') {
    return STUDIO_FILE_SECTIONS.find((group) => group.matches(path)) || {
        key: 'other',
        title: 'Прочее',
        description: 'Другие файлы книги',
        badge: 'Файл',
        empty: 'Других файлов нет.',
        matches: () => false,
    };
}

function getStudioFileSignature(file = {}) {
    // Structural identity only — path + title. The active/selected state is intentionally
    // excluded so that changing the selected file doesn't alter the signature (which would
    // force the whole .xb-file-tree to be rebuilt and reset scroll). Selection is synced as a
    // class toggle in syncFileGroupFiles instead.
    const title = formatFileTitle(file.path);
    return [
        file.path,
        title,
    ].join(':');
}

function renderSectionFiles(section = {}, files = [], state = {}) {
    if (!files.length) {
        return `<div class="xb-file-tree" data-file-tree-signature="empty"><div class="xb-section-empty" data-file-group-empty="true">${escapeHtml(section.empty || 'Здесь пока нет файлов.')}</div></div>`;
    }
    const base = section.basePath || '';
    const rows = [];
    let lastDirectory = '';
    files.forEach((file) => {
        const relativePath = base && file.path.startsWith(base) ? file.path.slice(base.length) : file.path.replace(/^book\//, '');
        const directory = relativePath.includes('/') ? relativePath.split('/').slice(0, -1).join('/') : '';
        if (directory && directory !== lastDirectory) {
            rows.push(`<div class="xb-file-directory">${escapeHtml(directory)}</div>`);
            lastDirectory = directory;
        }
        const active = file.path === state.selectedPath ? ' is-active' : '';
        const signature = getStudioFileSignature(file);
        rows.push(`
            <button class="xb-file${active}" data-path="${escapeHtml(file.path)}" data-file-signature="${escapeHtml(signature)}">
                <span class="xb-file-main">${escapeHtml(formatFileTitle(file.path))}</span>
            </button>
        `);
    });
    const treeSignature = files.map((file) => getStudioFileSignature(file)).join('|');
    return `<div class="xb-file-tree" data-file-tree-signature="${escapeHtml(treeSignature)}">${rows.join('')}</div>`;
}

function renderFileGroupBadge(group = {}, state = {}) {
    if (group.key === 'chapters') {
        const descending = !!state.chapterSortDescending;
        const label = descending ? 'По возрастанию' : 'По убыванию';
        const title = descending ? 'Показать главы по возрастанию' : 'Показать главы по убыванию';
        return `<button class="xb-file-sort-toggle${descending ? ' is-descending' : ''}" type="button" data-chapter-sort-toggle title="${escapeHtml(title)}" aria-label="${escapeHtml(title)}">${escapeHtml(label)}</button>`;
    }
    return `<em>${escapeHtml(group.badge)}</em>`;
}

function renderImportActions(disabledAttr = '') {
    return `
        <div class="xb-section-subtitle">Можно импортировать</div>
        <div class="xb-imports">
            <button data-import="chat" title="Импортировать все сообщения текущего чата" ${disabledAttr}>История чата</button>
            <button data-import="character" ${disabledAttr}>Данные персонажа</button>
            <button data-import="summary" title="Импортировать текущую сводку из модуля сводки сюжета 小白X" ${disabledAttr}>Сводка сюжета</button>
            <button data-import="worldbook" title="Импортировать включённые записи лорбука, привязанного к текущему персонажу или чату" ${disabledAttr}>Лорбук</button>
        </div>
    `;
}

export function collectStudioFileSectionModels(state = {}, options = {}) {
    const files = sortBookFiles(state.files);
    if (!files.length) {
        return {
            emptyHtml: '<div class="xb-empty">Файлов рукописи пока нет</div>',
            groups: [],
        };
    }
    const grouped = new Map();
    files.forEach((file) => {
        const group = getFileGroup(file.path);
        if (!grouped.has(group.key)) {
            grouped.set(group.key, {
                key: group.key,
                title: group.title,
                description: group.description,
                badge: group.badge,
                basePath: group.basePath,
                files: [],
            });
        }
        grouped.get(group.key).files.push(file);
    });

    const primarySections = STUDIO_FILE_SECTIONS.map((section) => ({
        ...section,
        files: grouped.get(section.key)?.files || [],
    }));
    const knownKeys = new Set(STUDIO_FILE_SECTIONS.map((section) => section.key));
    const otherSections = [...grouped.values()].filter((group) => !knownKeys.has(group.key));
    const writeActionAttr = options.writeActionAttr || '';

    return {
        emptyHtml: '',
        groups: [...primarySections, ...otherSections].map((group) => {
            const displayFiles = group.key === 'chapters' && state.chapterSortDescending
                ? [...group.files].reverse()
                : group.files;
            const staticSignature = [
                group.key,
                group.title,
                group.description,
                group.badge,
                group.key === 'chapters' && state.chapterSortDescending ? 'desc' : 'asc',
                group.key === 'sources' ? writeActionAttr : '',
            ].join(':');
            const badgeHtml = renderFileGroupBadge(group, state);
            const filesHtml = renderSectionFiles(group, displayFiles, state);
            const fileModels = displayFiles.map((file) => {
                const active = file.path === state.selectedPath;
                const title = formatFileTitle(file.path);
                const signature = getStudioFileSignature(file);
                return {
                    path: file.path,
                    title,
                    active,
                    signature,
                    html: `
                        <button class="xb-file${active ? ' is-active' : ''}" data-path="${escapeHtml(file.path)}" data-file-signature="${escapeHtml(signature)}">
                            <span class="xb-file-main">${escapeHtml(title)}</span>
                        </button>
                    `,
                };
            });
            return {
                key: group.key,
                title: group.title,
                description: group.description,
                badge: group.badge,
                staticSignature,
                scaffoldHtml: `
                    <div class="xb-file-group" data-file-group-key="${escapeHtml(group.key)}" data-file-static-signature="${escapeHtml(staticSignature)}">
                        <div class="xb-file-group-title">
                            <span>${escapeHtml(group.title)}</span>
                            ${badgeHtml}
                        </div>
                        <div class="xb-file-group-desc">${escapeHtml(group.description)}</div>
                        ${group.key === 'sources' ? renderImportActions(writeActionAttr) : ''}
                        ${group.key === 'sources' ? '<div class="xb-section-subtitle">Импортировано</div>' : ''}
                    </div>
                `,
                emptyHtml: `<div class="xb-section-empty" data-file-group-empty="true">${escapeHtml(group.empty || 'Здесь пока нет файлов.')}</div>`,
                treeHtml: filesHtml,
                files: fileModels,
                html: `
                    <div class="xb-file-group" data-file-group-key="${escapeHtml(group.key)}" data-file-static-signature="${escapeHtml(staticSignature)}">
                        <div class="xb-file-group-title">
                            <span>${escapeHtml(group.title)}</span>
                            ${badgeHtml}
                        </div>
                        <div class="xb-file-group-desc">${escapeHtml(group.description)}</div>
                        ${group.key === 'sources' ? renderImportActions(writeActionAttr) : ''}
                        ${group.key === 'sources' ? '<div class="xb-section-subtitle">Импортировано</div>' : ''}
                        ${filesHtml}
                    </div>
                `,
            };
        }),
    };
}

export function renderStudioFileSections(state = {}, options = {}) {
    const model = collectStudioFileSectionModels(state, options);
    if (model.emptyHtml) return model.emptyHtml;
    return model.groups.map((group) => group.html).join('');
}

function createAgentRenderUnit(key = '', signature = '', buildHtml = undefined) {
    const htmlFallback = String(buildHtml === undefined ? signature : buildHtml || '');
    const build = typeof buildHtml === 'function' ? buildHtml : () => htmlFallback;
    return {
        key: String(key || ''),
        signature: `${String(key || '')}:${String(signature || '')}`,
        buildHtml: build,
        get html() {
            return build();
        },
    };
}

function withAgentRenderUnitKey(html = '', key = '') {
    const safeKey = escapeHtml(key);
    const text = String(html || '');
    if (!safeKey || /^\s*<[a-zA-Z][^>]*\sdata-agent-unit-key=/.test(text)) return text;
    return text.replace(/^(\s*<[a-zA-Z][^>]*?)(\s*\/?>)/, `$1 data-agent-unit-key="${safeKey}"$2`);
}

function getThoughtsSignature(message = {}) {
    const thoughts = Array.isArray(message.thoughts) ? message.thoughts : [];
    if (!thoughts.length) return 'thoughts:0';
    const text = thoughts.map((item) => [
        item?.kind || '',
        item?.summary || '',
        item?.text || '',
        item?.content || '',
    ].join('|')).join('\n');
    return `thoughts:${thoughts.length}:${getCachedTextSignature(message, 'thoughts', text)}`;
}

function getMessageRenderSignature(message = {}, messageIndex = 0, state = {}) {
    const content = String(message.content || '');
    const isEditing = ['user', 'assistant'].includes(message.role) && state.editingMessageIndex === messageIndex;
    const feedback = state.messageActionFeedback || {};
    const feedbackSignature = [
        feedback[`copy:${messageIndex}`] || '',
        feedback[`edit:${messageIndex}`] || '',
        feedback[`reroll:${messageIndex}`] || '',
        feedback[`delete:${messageIndex}`] || '',
    ].join(',');
    return [
        getRenderObjectId(message),
        message.role || '',
        message.streaming ? 'streaming' : 'done',
        message.error ? 'error' : '',
        isEditing ? 'editing' : '',
        getCachedTextSignature(message, 'content', content),
        getThoughtsSignature(message),
        Array.isArray(state.openThoughtKeys) ? state.openThoughtKeys.join('|') : '',
        feedbackSignature,
    ].join(':');
}

function createAgentGroupUnit(key, shellSignature, children, renderShell) {
    return {
        key,
        shellSignature,
        signature: [shellSignature, ...children.map((child) => child.signature)].join('|'),
        children,
        get scaffoldHtml() { return renderShell(''); },
        get html() {
            return renderShell(children.map((child) => withAgentRenderUnitKey(child.html, child.key)).join(''));
        },
    };
}

function collectMessageGroups(messages = []) {
    const groups = [];
    for (let index = 0; index < messages.length; index += 1) {
        const message = messages[index];
        if (!message || !['user', 'assistant'].includes(message.role)) continue;
        if (!(message.role === 'assistant' && message.toolCalls?.length)) {
            groups.push({ message, startIndex: index });
            continue;
        }
        const group = { batches: [], startIndex: index };
        do {
            const assistantMessage = messages[index];
            const toolMessages = [];
            index += 1;
            while (messages[index]?.role === 'tool') toolMessages.push(messages[index++]);
            group.batches.push({ assistantMessage, toolMessages });
        } while (messages[index]?.role === 'assistant' && messages[index]?.toolCalls?.length);
        index -= 1;
        groups.push(group);
    }
    return groups;
}

function renderToolRunUnit({ batches, startIndex }, state) {
    const turnKey = buildToolTurnKey(batches[0].assistantMessage);
    const running = shouldAutoOpenActiveToolTurn(state, startIndex);
    const isOpen = running || (state.openToolTurnKeys || []).includes(turnKey);
    // A closed process is only a summary: don't read or hash any tool payloads.
    const rounds = isOpen ? batches.map((batch, batchIndex) => {
        const { assistantMessage, toolMessages } = batch;
        const batchKey = buildToolTurnKey(assistantMessage);
        const thoughtKey = `${turnKey}:thought:${batchIndex + 1}`;
        const children = [createAgentRenderUnit(`${batchKey}:heading`, `
            <div class="xb-tool-round-title">Раунд ${batchIndex + 1} · инструментов: ${assistantMessage.toolCalls.length}</div>
        `)];
        if (assistantMessage.thoughts?.length) children.push(createAgentRenderUnit(
            `${batchKey}:thoughts`,
            `${getThoughtsSignature(assistantMessage)}:${(state.openThoughtKeys || []).includes(thoughtKey)}`,
            () => renderThoughtDetails(assistantMessage, { key: thoughtKey, openThoughtKeys: state.openThoughtKeys }),
        ));
        if (String(assistantMessage.content || '').trim()) children.push(createAgentRenderUnit(
            `${batchKey}:preface`,
            getCachedTextSignature(assistantMessage, 'content', assistantMessage.content),
            () => `<div class="xb-tool-preface xb-tool-preface-markdown xb-assistant-markdown">${renderMessageMarkdownHtml(assistantMessage.content)}</div>`,
        ));
        const live = state.liveToolTurn && batchKey === buildToolTurnKey(state.liveToolTurn);
        const traces = live ? state.toolTrace || [] : [];
        for (const call of assistantMessage.toolCalls) {
            const message = toolMessages.find((item) => item.toolCallId === call.id);
            const trace = traces.find((item) => item.id === call.id);
            if (message) {
                children.push(createAgentRenderUnit(
                    `${batchKey}:tool:${call.id}`,
                    [message.toolName, getCachedTextSignature(message, 'content', message.content || ''), JSON.stringify(message.toolDisplay || null)].join(':'),
                    () => renderStoredToolMessage(message),
                ));
            } else if (trace) {
                children.push(createAgentRenderUnit(
                    `${batchKey}:tool:${call.id}`, JSON.stringify(trace), () => renderLiveToolTraceItem(trace),
                ));
            }
        }
        return createAgentGroupUnit(batchKey, 'round', children, (body) => (
            `<div class="xb-tool-round" data-agent-unit-children>${body}</div>`
        ));
    }) : [];
    const label = `${running ? 'Идёт создание' : 'Создано'} · раундов: ${batches.length}`;
    const children = [createAgentRenderUnit(`${turnKey}:label`, `${running}:${label}`, () => (
        running
            ? `<div class="xb-tool-run-label">${escapeHtml(label)}</div>`
            : `<summary><span>${escapeHtml(label)}</span><span class="xb-tool-fold-indicator" aria-hidden="true"></span></summary>`
    ))];
    if (isOpen) children.push(createAgentGroupUnit(`${turnKey}:body`, 'body', rounds, (body) => (
        `<div class="xb-tool-trace-body" data-tool-detail-mode="full" data-agent-unit-children>${body}</div>`
    )));
    return createAgentGroupUnit(`tool:${turnKey}`, `${running}:${isOpen}`, children, (body) => {
        const keyAttr = `data-tool-turn-key="${escapeHtml(turnKey)}"`;
        return running
            ? `<section class="xb-tool-trace xb-tool-turn xb-tool-turn-live" ${keyAttr} data-agent-unit-children>
                ${body}
            </section>`
            : `<details class="xb-tool-trace xb-tool-turn" ${keyAttr}${isOpen ? ' open' : ' data-lazy-tool-turn="true"'} data-agent-unit-children>
                ${body}
            </details>`;
    });
}

export function collectAgentRenderUnits(state = {}) {
    const messages = [...(state.messages || [])];
    const live = state.isBusy && state.liveToolTurn;
    // During saving the live batch already exists in history; never render it twice.
    if (live) {
        buildToolTurnKey(live);
        if (!messages.some((message) => message.uiProcessId === live.uiProcessId)) messages.push(live);
    }
    const units = [];

    const renderMessageActions = (message = {}, messageIndex = 0) => {
        const canAct = ['user', 'assistant'].includes(message.role)
            && !message.streaming
            && String(message.content || '').trim()
            && !(Array.isArray(message.toolCalls) && message.toolCalls.length);
        if (!canAct) return '';
        const isEditing = state.editingMessageIndex === messageIndex;
        const actionFeedback = state.messageActionFeedback || {};
        const actionDefs = isEditing
            ? [
                { action: 'save-edit', label: '✓', title: 'Сохранить изменения сообщения' },
                { action: 'cancel-edit', label: '✕', title: 'Отменить изменения' },
            ]
            : [
                {
                    action: 'copy',
                    label: actionFeedback[`copy:${messageIndex}`] === 'success'
                        ? '✓'
                        : actionFeedback[`copy:${messageIndex}`] === 'error'
                            ? '!'
                            : '⧉',
                    title: 'Скопировать сообщение',
                },
                { action: 'edit', label: '✎', title: 'Редактировать сообщение' },
                { action: 'reroll', label: '↻', title: 'Перегенерировать ответы начиная отсюда' },
                { action: 'delete', label: '🗑', title: 'Удалить сообщение' },
            ];
        return `
            <div class="xb-msg-actions">
                ${actionDefs.map((item) => `
                    <button type="button" class="xb-msg-action" data-message-action="${escapeHtml(item.action)}" data-message-index="${messageIndex}" title="${escapeHtml(item.title)}" aria-label="${escapeHtml(item.title)}">${escapeHtml(item.label)}</button>
                `).join('')}
            </div>
        `;
    };

    const renderPlainMessage = (message = {}, messageIndex = 0) => {
        const isEditing = ['user', 'assistant'].includes(message.role) && state.editingMessageIndex === messageIndex;
        const content = String(message.content || '').trim();
        return `
            <div class="xb-msg xb-msg-${escapeHtml(message.role)}${message.error ? ' is-error' : ''}${message.streaming ? ' is-streaming' : ''}${isEditing ? ' is-editing' : ''}" data-message-index="${messageIndex}">
                <div class="xb-msg-head">
                    <div class="xb-msg-role">${message.role === 'user' ? 'Вы' : 'Электронная книга'}</div>
                    ${renderMessageActions(message, messageIndex)}
                </div>
                ${isEditing ? '' : renderThoughtDetails(message, {
                    key: `thought-message:${messageIndex}`,
                    openThoughtKeys: state.openThoughtKeys,
                })}
                ${isEditing ? `
                    <div class="xb-msg-editor-wrap">
                        <textarea class="xb-msg-editor" data-message-editor="${messageIndex}" rows="${Math.min(Math.max(content.split('\n').length, 4), 14)}">${escapeHtml(content)}</textarea>
                    </div>
                ` : (content ? `<div class="xb-msg-content xb-msg-markdown xb-assistant-markdown">${renderMessageMarkdownHtml(content)}</div>` : '')}
            </div>
        `;
    };

    for (const group of collectMessageGroups(messages)) {
        if (group.batches) {
            units.push(renderToolRunUnit(group, state));
        } else {
            units.push(createAgentRenderUnit(
                `message:${group.startIndex}`,
                getMessageRenderSignature(group.message, group.startIndex, state),
                () => renderPlainMessage(group.message, group.startIndex),
            ));
        }
    }

    if (!units.length) {
        return [
            createAgentRenderUnit('empty', '<div class="xb-agent-empty">Здесь история ассистента по письму. Можно сначала импортировать материалы или сразу сказать: „Хочу попробовать написать книгу“.</div>'),
        ];
    }
    const messageWindow = getMessageWindow(state, units.length, {
        preserveStartOnGrow: state.agentAutoScroll === false,
    });
    const historyGate = messageWindow.hiddenBefore
        ? createAgentRenderUnit(
            `history-gate:${messageWindow.hiddenBefore}`,
            `<div class="xb-agent-history-gate">Ранних записей: ${messageWindow.hiddenBefore}</div>`,
        )
        : null;
    return [historyGate, ...units.slice(messageWindow.startIndex)].filter(Boolean);
}

export function renderAgentMessages(state = {}) {
    return collectAgentRenderUnits(state).map((unit) => withAgentRenderUnitKey(unit.html, unit.key)).join('');
}

export function countMessageWindowUnits(messages = []) {
    return collectMessageGroups(messages).length;
}

function renderDraftStats(state = {}) {
    return formatDraftMetrics(state.editorContent || '');
}

export function renderSettingsDialog(state = {}) {
    if (!state.isSettingsOpen) return '';
    return `
        <div class="xb-ebook-settings-overlay" id="xb-agent-settings-overlay">
            <div class="xb-ebook-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="xb-agent-settings-title">
                <div class="xb-ebook-settings-head">
                    <div>
                        <h2 id="xb-agent-settings-title">Настройки API</h2>
                        <p>Здесь укажите API и модель.</p>
                    </div>
                    <button id="xb-agent-settings-close" type="button" title="Закрыть настройки" aria-label="Закрыть настройки">Закрыть</button>
                </div>
                <div class="xb-ebook-settings-body">
                    ${buildAgentSettingsPanelMarkup({
                        configSave: state.configSave,
                        runtimeText: '',
                        showInlineToast: false,
                        showAssistantPermissions: false,
                        activePage: state.configPage,
                        delegatePresetHint: 'Делегат проверки текста электронной книги использует отдельную конфигурацию API; провайдер, Base URL, модель и формат вызова инструментов могут отличаться от основного помощника.',
                        isBusy: state.isBusy,
                        canDeletePreset: (state.config?.presetNames || []).length > 1,
                        configLoadError: state.configLoadError,
                    })}
                </div>
            </div>
        </div>
    `;
}

function renderStudioShell(options = {}) {
    const state = options.state || {};
    const providerConfig = options.providerConfig || {};
    const dirty = !!options.dirty;
    const readiness = renderProviderReadiness(providerConfig);
    const writeActionAttr = state.isBusy ? 'disabled' : '';
    const agentActionAttr = (state.isBusy || !readiness.canRun) ? 'disabled' : '';
    const agentInputAttr = (!state.isBusy && !readiness.canRun) ? 'disabled' : '';
    const sendButtonAttr = state.isCancellingRun || (!state.isBusy && !readiness.canRun) ? 'disabled' : '';
    const agentInputDraft = String(state.agentInputDraft || '');
    const canClearConversation = !!state.messages?.length;
    const layoutClass = ['focus-editor', 'focus-agent'].includes(state.studioLayout)
        ? state.studioLayout
        : 'balanced';
    const themeClass = state.colorTheme === 'light' ? 'theme-light' : 'theme-dark';
    const themeToggleIcon = renderThemeToggleIcon(state.colorTheme);
    const themeToggleTitle = state.colorTheme === 'light' ? 'Переключить на тёмное оформление' : 'Переключить на светлое оформление';
    const drawStatus = state.drawStatus || {};
    const drawIsChapter = isChapterPath(state.selectedPath);
    const drawReady = !!drawStatus.enabled && !!drawStatus.ready;
    const canDrawChapter = !!(state.isDrawingChapter || (
        !state.isBusy
        && drawIsChapter
        && drawReady
        && stripEbookImageMarkers(state.editorContent)
    ));
    const drawDisabledAttr = canDrawChapter ? '' : 'disabled';
    const drawTitle = state.isDrawingChapter
        ? 'Остановить иллюстрации текущей главы'
        : !drawIsChapter
        ? 'Иллюстрации можно создавать только для глав'
        : !drawReady
            ? 'Бэкенд рисования не включён'
            : !stripEbookImageMarkers(state.editorContent)
                ? 'В текущей главе нет текста'
                : 'Создать иллюстрации для текущей главы';
    const drawButtonText = state.isDrawingChapter ? 'Остановить' : 'Иллюстрация';
    const drawProgressText = state.drawProgressText ? ` · ${state.drawProgressText}` : '';

    return `
        <div class="xb-ebook-shell xb-studio-shell ${escapeHtml(layoutClass)} ${escapeHtml(themeClass)}">
            <header class="xb-mobile-studio-topbar">
                <div class="xb-mobile-segment" aria-label="Вид рабочей области">
                    <span class="xb-mobile-segment-slider"></span>
                    <button type="button" class="xb-mobile-segment-button${layoutClass !== 'focus-agent' ? ' is-active' : ''}" data-studio-layout="focus-editor">Изменить</button>
                    <button type="button" class="xb-mobile-segment-button${layoutClass === 'focus-agent' ? ' is-active' : ''}" data-studio-layout="focus-agent">Ассистент</button>
                </div>
                <div class="xb-mobile-agent-actions">
                    <button type="button" class="xb-mobile-agent-action" data-entry-link title="Назад ко входу в книгу" aria-label="Назад ко входу в книгу">↩</button>
                    <button type="button" class="xb-mobile-agent-action" data-theme-toggle title="${escapeHtml(themeToggleTitle)}" aria-label="${escapeHtml(themeToggleTitle)}">${themeToggleIcon}</button>
                    <button type="button" class="xb-mobile-agent-action" id="xb-agent-close-mobile" title="Выйти из электронной книги" aria-label="Выйти из электронной книги">${renderExitIcon()}</button>
                </div>
            </header>
            <button class="xb-mobile-file-drawer-scrim" type="button" data-mobile-file-drawer-close title="Скрыть оглавление" aria-label="Скрыть оглавление"></button>
            <aside class="xb-sidebar">
                <button class="xb-mobile-drawer-handle" type="button" data-mobile-file-drawer-close title="Скрыть оглавление" aria-label="Скрыть оглавление"></button>
                <div class="xb-brand">
                    <div class="xb-title-row">
                        <h1>${escapeHtml(state.book?.title || 'Рукопись без названия')}</h1>
                        <button class="xb-icon-button" data-book-rename title="Изменить название книги" aria-label="Изменить название книги" ${state.isBusy ? 'disabled' : ''}>✎</button>
                    </div>
                    <div class="xb-workspace-controller">
                        <button type="button" class="xb-layout-button${layoutClass === 'focus-editor' ? ' is-active' : ''}" data-studio-layout="focus-editor">Изменить</button>
                        <button type="button" class="xb-layout-button${layoutClass === 'balanced' ? ' is-active' : ''}" data-studio-layout="balanced">Баланс</button>
                        <button type="button" class="xb-layout-button${layoutClass === 'focus-agent' ? ' is-active' : ''}" data-studio-layout="focus-agent">Ассистент</button>
                    </div>
                </div>
                <section class="xb-panel xb-files-panel">
                    <div class="xb-files">${renderStudioFileSections(state, { writeActionAttr })}</div>
                </section>
            </aside>
            <section class="xb-studio-workbench">
                <main class="xb-editor">
                    <header class="xb-editor-head">
                        <button id="xb-mobile-file-picker" class="xb-mobile-file-picker" type="button" title="Открыть панель файлов" aria-label="Открыть панель файлов">
                            <span aria-hidden="true">☰</span>
                            <strong>${escapeHtml(formatFileTitle(state.selectedPath || 'book/chapters/001.md'))}</strong>
                            <em aria-hidden="true">⌄</em>
                        </button>
                        <div class="xb-path">${escapeHtml(formatFileTitle(state.selectedPath || 'book/chapters/001.md'))}</div>
                        <div class="xb-editor-actions">
                            <button id="xb-reader-link">Читалка</button>
                            <button id="xb-library-link">Полка</button>
                            <button id="xb-draw-chapter" title="${escapeHtml(drawTitle)}" ${drawDisabledAttr}>${escapeHtml(drawButtonText)}</button>
                            <button id="xb-save" ${dirty && !state.isBusy ? '' : 'disabled'}>Сохранить</button>
                        </div>
                    </header>
                    <div class="xb-editor-body">
                        <textarea id="xb-editor-text" spellcheck="false" ${state.isBusy ? 'disabled' : ''}>${escapeHtml(state.editorContent)}</textarea>
                    </div>
                    <footer class="xb-editor-foot">
                        <div class="xb-meta" id="xb-editor-meta">${dirty ? 'Есть несохранённые изменения' : 'Сохранено в библиотеке'} · ${renderDraftStats(state)}${escapeHtml(drawProgressText)}</div>
                    </footer>
                </main>
                <aside class="xb-agent">
                    <div class="xb-agent-aurora"></div>
                    <header class="xb-agent-head">
                        <div class="xb-agent-head-main">
                            <div class="xb-agent-global-actions">
                                <button id="xb-theme-toggle" type="button" title="${escapeHtml(themeToggleTitle)}" aria-label="${escapeHtml(themeToggleTitle)}">${themeToggleIcon}</button>
                                <button id="xb-entry-link" type="button" data-entry-link title="Назад ко входу в книгу" aria-label="Назад ко входу в книгу">↩</button>
                                <button id="xb-agent-close" class="xb-exit-button" type="button" title="Выйти из электронной книги" aria-label="Выйти из электронной книги">${renderExitIcon()}</button>
                            </div>
                        </div>
                        <div class="xb-agent-toolbar">
                            <div class="xb-agent-context-meter" title="${escapeHtml(renderConversationContextMeterTitle(state, providerConfig))}">${escapeHtml(renderConversationContextMeterLabel(state, providerConfig))}</div>
                            <button id="xb-agent-clear" type="button" ${state.isBusy || !canClearConversation ? 'disabled' : ''}>Очистить диалог</button>
                            <button id="xb-agent-open-settings" type="button">Настройки API</button>
                        </div>
                    </header>
                    <div class="xb-agent-chat-wrap">
                        <div class="xb-agent-main${state.isBusy ? ' is-busy' : ''}">
                            <details class="xb-actions-panel">
                                <summary>Инструменты создания</summary>
                                <div class="xb-actions">
                                    <button data-action="start-book" ${agentActionAttr}>Обсудить новую книгу</button>
                                    <button data-action="spine" ${agentActionAttr}>Собрать каркас</button>
                                    <button data-action="style-plan" ${agentActionAttr}>Выбрать подход</button>
                                    <button data-action="organize" ${agentActionAttr}>Собрать материалы</button>
                                    <button data-action="outline" ${agentActionAttr}>Составить план</button>
                                    <button data-action="volume-plan" ${agentActionAttr}>Спланировать том</button>
                                    <button data-action="next-chapter" ${agentActionAttr}>Писать по указанию</button>
                                    <button data-action="opening-options" ${agentActionAttr}>Пробное начало</button>
                                </div>
                            </details>
                            <div class="xb-agent-log">${renderAgentMessages(state)}</div>
                        </div>
                        <div class="xb-agent-scroll-helpers" id="xb-agent-scroll-helpers">
                            <button id="xb-agent-scroll-top" type="button" class="xb-agent-scroll-btn" title="Наверх" aria-label="Наверх">▲</button>
                            <button id="xb-agent-scroll-bottom" type="button" class="xb-agent-scroll-btn" title="Вниз" aria-label="Вниз">▼</button>
                        </div>
                        ${renderProtocolNotice(state)}
                        ${renderCompactionOverlay(state)}
                    </div>
                    <form id="xb-agent-form" class="xb-agent-form">
                        <div class="xb-agent-compose-row">
                            <div class="xb-agent-compose-main">
                                <textarea id="xb-agent-input" placeholder="${readiness.canRun ? 'Команда для письма, например: сделать текущий абзац сдержаннее или сначала предложить три варианта начала' : 'Сначала заполните API и модель'}" ${agentInputAttr}>${escapeHtml(agentInputDraft)}</textarea>
                                <div class="xb-compose-hint" id="xb-compose-hint">Enter — отправить · Shift+Enter — новая строка</div>
                            </div>
                            <div class="xb-agent-compose-actions">
                                <button type="submit" class="${state.isBusy ? 'is-busy' : ''}" title="${state.isCancellingRun ? 'Останавливаем' : state.isBusy ? 'Остановить' : 'Отправить'}" aria-label="${state.isCancellingRun ? 'Останавливаем' : state.isBusy ? 'Остановить' : 'Отправить'}" ${sendButtonAttr}>${state.isCancellingRun ? '…' : state.isBusy ? '■' : '➤'}</button>
                            </div>
                        </div>
                    </form>
                </aside>
            </section>
            ${renderSettingsDialog(state)}
            ${state.toast ? `<div class="xb-toast">${escapeHtml(state.toast)}</div>` : ''}
        </div>
    `;
}

function renderReaderChapterButtons(chapters = [], activePath = '') {
    if (!chapters.length) return '<div class="xb-empty">Текста пока нет</div>';
    return chapters.map((chapter, chapterIndex) => `
        <button class="xb-reader-chapter${chapter.path === activePath ? ' is-active' : ''}" data-reader-path="${escapeHtml(chapter.path)}">
            <span>${escapeHtml(formatFileTitle(chapter.path))}</span>
            <small>${chapterIndex + 1}</small>
        </button>
    `).join('');
}

function normalizeReaderHeadingText(text = '') {
    return String(text || '')
        .replace(/[*_`~]/g, '')
        .replace(/[《》「」『』“”"'\s]/g, '')
        .replace(/[。.!！?？：:；;、，,]+$/g, '')
        .replace(/^第0*(\d+)章$/i, '第$1章')
        .trim();
}

function isDuplicateReaderChapterHeading(block = '', chapterTitle = '') {
    const match = String(block || '').match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/);
    if (!match) return false;
    const heading = normalizeReaderHeadingText(match[1]);
    const title = normalizeReaderHeadingText(chapterTitle);
    return !!heading && !!title && heading === title;
}

function renderReaderTextContent(content = '', options = {}) {
    const normalized = String(content || '').trim();
    if (!normalized) return '';
    const markerRegex = /\[ebook-image:([a-z0-9\-_]+)\]/gi;
    const parts = [];
    let lastIndex = 0;
    let paragraphIndex = 0;

    const pushText = (text = '') => {
        String(text || '')
            .split(/\n{2,}/)
            .map((block) => block.trim())
            .filter(Boolean)
            .forEach((block) => {
                if (paragraphIndex === 0 && isDuplicateReaderChapterHeading(block, options.chapterTitle)) return;
                parts.push(renderReaderMarkdownBlock(block, paragraphIndex));
                paragraphIndex += 1;
            });
    };

    let match;
    while ((match = markerRegex.exec(normalized)) !== null) {
        pushText(normalized.slice(lastIndex, match.index));
        const slotId = match[1] || '';
        parts.push(`
            <figure class="xb-reader-image" data-ebook-image-slot="${escapeHtml(slotId)}">
                <div class="xb-reader-image-placeholder">Иллюстрация загружается</div>
            </figure>
        `);
        lastIndex = markerRegex.lastIndex;
    }
    pushText(normalized.slice(lastIndex));
    return parts.join('');
}

function renderReaderShell(options = {}) {
    const state = options.state || {};
    const { chapters, active, activePath, index } = getActiveChapter(state);
    const hasChapters = chapters.length > 0;
    const previous = index > 0 ? chapters[index - 1] : null;
    const next = index < chapters.length - 1 ? chapters[index + 1] : null;
    const progress = hasChapters ? `Глава ${index + 1} / ${chapters.length}` : 'Глав нет';
    const content = active?.content || '';
    const chapterProgress = hasChapters ? Math.round(((index + 1) / chapters.length) * 100) : 0;
    const themeClass = state.colorTheme === 'light' ? 'theme-light' : 'theme-dark';
    const themeToggleIcon = renderThemeToggleIcon(state.colorTheme);
    const themeToggleTitle = state.colorTheme === 'light' ? 'Переключить на тёмное оформление' : 'Переключить на светлое оформление';
    const ttsStatus = state.readerTtsStatus || {};
    const ttsPlayback = state.readerTtsPlayback || {};
    const ttsActive = ['loading', 'playing'].includes(String(ttsPlayback.status || ''));
    const ttsReady = !!ttsStatus.enabled && !!ttsStatus.ready;
    const ttsCanClick = ttsActive || (hasChapters && ttsReady);
    const ttsDisabledAttr = ttsCanClick ? '' : 'disabled';
    const ttsTitle = ttsActive
        ? 'Остановить озвучку'
        : !hasChapters
            ? 'Нет глав для озвучки'
            : !ttsReady
                ? 'Голосовой модуль TTS не включён'
                : 'Прослушать текущую главу';
    const ttsLabel = ttsActive ? '■' : '▶';

    return `
        <div class="xb-ebook-screen xb-reader-screen ${escapeHtml(themeClass)}">
            <div class="xb-reader-backlight"></div>
            <nav class="xb-reader-edge" aria-label="Управление читалкой">
                <div class="xb-reader-edge-actions">
                    <button class="xb-reader-edge-button" id="xb-entry-link" title="Назад ко входу" aria-label="Назад ко входу">←</button>
                    <button class="xb-reader-edge-button xb-reader-index-toggle" id="xb-reader-index-toggle" type="button" title="Оглавление" aria-label="Оглавление">☰</button>
                    <button class="xb-reader-edge-button xb-reader-tts-toggle${ttsActive ? ' is-active' : ''}" id="xb-reader-tts-toggle" type="button" title="${escapeHtml(ttsTitle)}" aria-label="${escapeHtml(ttsTitle)}" ${ttsDisabledAttr}>${escapeHtml(ttsLabel)}</button>
                    <button class="xb-reader-edge-button xb-reader-theme-toggle" id="xb-theme-toggle" type="button" title="${escapeHtml(themeToggleTitle)}" aria-label="${escapeHtml(themeToggleTitle)}">${themeToggleIcon}</button>
                </div>
                <div class="xb-reader-progress" title="${escapeHtml(progress)}" style="--xb-reader-progress:${chapterProgress}%"><span></span></div>
            </nav>
            <main class="xb-reader-main">
                <aside class="xb-reader-nav">
                    <div class="xb-reader-index-title">Оглавление</div>
                    <div class="xb-reader-chapters">
                        ${renderReaderChapterButtons(chapters, activePath)}
                    </div>
                </aside>
                <article class="xb-reader-paper">
                    ${hasChapters ? `
                        <header class="xb-reader-head">
                            <div>
                                <div class="xb-kicker">${escapeHtml(state.book?.title || 'Рукопись без названия')} · ${escapeHtml(progress)}</div>
                                <h2>${escapeHtml(formatFileTitle(activePath))}</h2>
                                <p>${escapeHtml(formatTextMetrics(content))}</p>
                            </div>
                        </header>
                        <div class="xb-reader-content">${renderReaderTextContent(content, { chapterTitle: formatFileTitle(activePath) })}</div>
                        <footer class="xb-reader-foot">
                            <button data-reader-path="${escapeHtml(previous?.path || '')}" ${previous ? '' : 'disabled'}>Предыдущая глава</button>
                            <button data-reader-path="${escapeHtml(next?.path || '')}" ${next ? '' : 'disabled'}>Следующая глава</button>
                        </footer>
                    ` : `
                        <div class="xb-reader-empty">
                            <h2>Текста пока нет</h2>
                            <p>Перейдите в мастерскую, напишите первую главу и возвращайтесь читать.</p>
                            <button id="xb-studio-empty-link">В мастерскую</button>
                        </div>
                    `}
                </article>
            </main>
            <button class="xb-reader-toc-scrim" id="xb-reader-index-scrim" type="button" title="Скрыть оглавление" aria-label="Скрыть оглавление"></button>
            <aside class="xb-reader-toc-sheet" aria-label="Список глав">
                <button class="xb-reader-toc-handle" id="xb-reader-index-close" type="button" title="Скрыть оглавление" aria-label="Скрыть оглавление"></button>
                <div class="xb-reader-index-title">Оглавление</div>
                <div class="xb-reader-chapters">
                    ${renderReaderChapterButtons(chapters, activePath)}
                </div>
            </aside>
            ${state.toast ? `<div class="xb-toast">${escapeHtml(state.toast)}</div>` : ''}
        </div>
    `;
}

export function renderEbookShell(options = {}) {
    const state = options.state || {};
    switch (state.viewMode) {
        case 'book-entry':
            return renderBookEntryShell(options);
        case 'studio':
            return renderStudioShell(options);
        case 'reader':
            return renderReaderShell(options);
        case 'library':
        default:
            return renderLibraryShell(options);
    }
}
