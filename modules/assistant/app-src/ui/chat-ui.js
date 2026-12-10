import { messageImages } from '../../shared/image-tools.js';
import { createImageResultGallery } from './image-results.js';
import { deliveredText } from '../../plugins/delivery/history.js';
import { isTimelineCompaction } from '../state/compaction-history.js';
import { compactionRow } from './compaction-row.js';
import { buildMarkdownFragment } from '../../../agent-core/ui/message-markdown.js';
import { createToolActivityProjection, isToolProcessStep } from './tool-activity.js';
import { createToolProcess } from './tool-process.js';
import { createMessageActions, MESSAGE_ACTION_COPY } from './message-actions.js';
import { getMessageActions } from '../state/message-actions.js';
import { isAssistantWithoutReply } from '../state/message-history.js';
import { ACTIVITY_COPY } from './activity-copy.js';
import { expandMessageWindow, getMessageWindow } from '../../../agent-core/ui/message-windowing.js';

function isAssistantToolCallMessageForWindow(message) {
    return message?.role === 'assistant'
        && Array.isArray(message.toolCalls)
        && message.toolCalls.length > 0;
}

export function collectAssistantMessageWindowUnits(messages = []) {
    const source = Array.isArray(messages) ? messages : [];
    const units = [];
    for (let index = 0; index < source.length;) {
        const message = source[index];
        const startIndex = index;
        let nextIndex = index + 1;
        while (nextIndex < source.length && source[nextIndex]?.role !== 'user') {
            nextIndex += 1;
        }
        units.push({
            type: message?.role === 'user' ? 'turn' : 'orphan',
            startIndex,
            endIndex: nextIndex,
            hiddenCount: nextIndex - startIndex,
        });
        index = nextIndex;
    }
    return units;
}

export function getAssistantMessageWindow(state = {}) {
    const units = collectAssistantMessageWindowUnits(state.messages || []);
    const window = getMessageWindow(state, units.length);
    return {
        ...window,
        units,
        visibleUnits: units.slice(window.startIndex),
    };
}

export function getAssistantVisibleMessageRange(state = {}) {
    const messageWindow = getAssistantMessageWindow(state);
    return {
        ...messageWindow,
        visibleStartIndex: messageWindow.visibleUnits[0]?.startIndex ?? 0,
        visibleEndIndex: messageWindow.visibleUnits.at(-1)?.endIndex ?? (state.messages || []).length,
    };
}

export function createChatUi(deps) {
    const {
        state,
        getToolActivity,
        getToolActions,
        normalizeAttachments,
        renderAttachmentGallery,
        isImageInputEnabled = () => true,
        onLocalPathClick,
    } = deps;

    let chatScrollTicking = false;
    let bottomFollowPending = false;
    let userScrollDirection = 0;
    let lastChatScrollTop = 0;
    let chatScrollHideTimer = null;
    let renderCache = {
        kind: '',
        units: [],
    };
    const projectTools = createToolActivityProjection(getToolActivity, getToolActions);
    const processViews = new WeakMap();
    const thoughtViews = new WeakMap();
    const appendMessageActions = createMessageActions(state);

    function buildTextSignature(text) {
        const value = String(text || '');
        let hash = 2166136261;
        for (let index = 0; index < value.length; index += 1) {
            hash ^= value.charCodeAt(index);
            hash = Math.imul(hash, 16777619);
        }
        return `${value.length}:${(hash >>> 0).toString(36)}`;
    }

    function getRenderableMessageSignature(message, messageIndex = -1) {
        const feedbackKeyPrefix = Number.isInteger(messageIndex) && messageIndex >= 0
            ? `:${messageIndex}`
            : '';
        const actionFeedback = feedbackKeyPrefix
            ? Object.fromEntries(
                Object.entries(state.messageActionFeedback || {})
                    .filter(([key]) => key.endsWith(feedbackKeyPrefix)),
            )
            : {};
        return JSON.stringify({
            role: message.role,
            content: buildTextSignature(message.content),
            attachments: normalizeAttachments(message.attachments).map((attachment) => ({
                kind: attachment.kind,
                name: attachment.name,
                type: attachment.type,
                size: attachment.size,
            })),
            imageInput: message.attachments?.length ? isImageInputEnabled() : undefined,
            streaming: Boolean(message.streaming),
            ui: Number.isInteger(messageIndex) && messageIndex >= 0
                ? {
                    editing: state.editingMessageIndex === messageIndex,
                    actions: getMessageActions(state.messages, messageIndex),
                    actionFeedback,
                }
                : undefined,
        });
    }

    function renderThoughtDetails(message) {
        if (message.role !== 'assistant' || !Array.isArray(message.thoughts) || !message.thoughts.length) {
            return null;
        }

        // The native disclosure owns its open state, even if this message moves into a tool group.
        let view = thoughtViews.get(message);
        if (!view) {
            const details = document.createElement('details');
            details.className = 'xb-assistant-thought-details';
            const summary = document.createElement('summary');
            const body = document.createElement('div');
            details.append(summary, body);
            view = { details, summary, body };
            thoughtViews.set(message, view);
        }
        const title = message.thoughts.length > 1
            ? `${message.streaming ? 'Думает' : 'Показать блок мыслей'} (фрагментов: ${message.thoughts.length})`
            : (message.streaming ? 'Думает' : 'Показать блок мыслей');
        if (view.summary.textContent !== title) view.summary.textContent = title;
        if (view.thoughts === message.thoughts) return view.details;

        const blocks = message.thoughts.map(item => {
            const block = document.createElement('div');
            block.className = 'xb-assistant-thought-block';

            const label = document.createElement('div');
            label.className = 'xb-assistant-thought-label';
            label.textContent = item.label;

            const pre = document.createElement('pre');
            pre.className = 'xb-assistant-content xb-assistant-thought-content';
            pre.textContent = item.text;

            block.append(label, pre);
            return block;
        });
        view.body.replaceChildren(...blocks);
        view.thoughts = message.thoughts;
        return view.details;
    }

    function buildApprovalPanel(approvalRequest) {
        if (!approvalRequest || !approvalRequest.kind) {
            return null;
        }

        const formatJsApiRequestKind = (value) => {
            if (value === 'inspect') return 'Изучение (только чтение)';
            if (value === 'read') return 'Точное чтение';
            if (value === 'effect') return 'Выполнение действий';
            return 'Неизвестно';
        };

        const panel = document.createElement('div');
        panel.className = 'xb-assistant-approval';
        panel.setAttribute('role', 'alertdialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-labelledby', 'xb-assistant-approval-title');

        const title = document.createElement('div');
        title.id = 'xb-assistant-approval-title';
        title.className = 'xb-assistant-approval-title';
        title.textContent = approvalRequest.kind === 'generate-skill'
            ? 'Навык ждёт подтверждения'
            : approvalRequest.kind === 'jsapi-run'
                ? 'Выполнение JS API ждёт подтверждения'
                : 'Слэш-команда ждёт подтверждения';

        const command = document.createElement('pre');
        command.className = 'xb-assistant-content xb-assistant-approval-command';
        if (approvalRequest.kind === 'generate-skill') {
            command.textContent = [
                approvalRequest.title ? `Заголовок: ${approvalRequest.title}` : '',
                approvalRequest.reason ? `Причина: ${approvalRequest.reason}` : '',
                approvalRequest.sourceSummary ? `Сводка процесса: ${approvalRequest.sourceSummary}` : '',
            ].filter(Boolean).join('\n\n');
        } else if (approvalRequest.kind === 'jsapi-run') {
            const semanticEntries = approvalRequest.calledApiSemantics && typeof approvalRequest.calledApiSemantics === 'object'
                ? Object.entries(approvalRequest.calledApiSemantics)
                    .map(([apiPath, semantic]) => `${apiPath}(${semantic})`)
                    .filter(Boolean)
                : [];
            command.textContent = [
                `Характер запроса: ${formatJsApiRequestKind(approvalRequest.requestKind)}`,
                approvalRequest.purpose ? `Цель: ${approvalRequest.purpose}` : '',
                Array.isArray(approvalRequest.apiPaths) && approvalRequest.apiPaths.length ? `Используемые API: ${approvalRequest.apiPaths.join(', ')}` : '',
                Array.isArray(approvalRequest.calledApis) && approvalRequest.calledApis.length ? `Фактические вызовы: ${approvalRequest.calledApis.join(', ')}` : '',
                semanticEntries.length ? `Основание: ${semanticEntries.join(', ')}` : '',
                approvalRequest.safety ? `Безопасность: ${approvalRequest.safety}` : '',
                approvalRequest.expectedOutput ? `Ожидаемый результат: ${approvalRequest.expectedOutput}` : '',
                approvalRequest.code ? `Код:\n${approvalRequest.code}` : '',
            ].filter(Boolean).join('\n\n');
        } else {
            command.textContent = approvalRequest.command || '';
        }

        const note = document.createElement('div');
        note.className = 'xb-assistant-approval-note';
        note.textContent = approvalRequest.kind === 'generate-skill'
            ? (approvalRequest.status === 'approved'
                ? 'Согласовано: сейчас будет создан черновик навыка и продолжится сохранение.'
                : approvalRequest.status === 'declined'
                    ? 'Отклонено: навык не будет создан.'
                    : approvalRequest.status === 'cancelled'
                        ? 'Запрос раунда прерван; сохранение навыка не продолжено.'
                        : 'Это сохранит завершённый процесс как переиспользуемый навык; создание начнётся после нажатия «Да».')
            : approvalRequest.kind === 'jsapi-run'
                ? (approvalRequest.status === 'approved'
                    ? 'Согласовано: запрос JS API передан на выполнение.'
                    : approvalRequest.status === 'declined'
                        ? 'Отклонено: этот код JS API не будет выполнен.'
                        : approvalRequest.status === 'cancelled'
                            ? 'Запрос раунда прерван; этот код JS API не выполнен.'
                            : approvalRequest.requestKind === 'unknown'
                                ? 'Характер запроса не удалось определить точно, он будет обработан как запрос на выполнение; выполнение начнётся после нажатия «Да».'
                                : 'Это запрос JS API на выполнение; он выполнится только после нажатия «Да».')
                : (approvalRequest.status === 'approved'
                    ? 'Согласовано: команда передана на выполнение.'
                    : approvalRequest.status === 'declined'
                        ? 'Отклонено: эта команда не будет выполнена.'
                        : approvalRequest.status === 'cancelled'
                            ? 'Запрос раунда прерван; эта команда не выполнена.'
                            : 'Текущий режим разрешений требует подтверждения; слэш-команда выполнится только после нажатия «Да».');

        panel.append(title, command, note);

        if (approvalRequest.status === 'pending') {
            const actions = document.createElement('div');
            actions.className = 'xb-assistant-approval-actions';

            const approveButton = document.createElement('button');
            approveButton.type = 'button';
            approveButton.className = 'xb-assistant-approval-button';
            approveButton.dataset.approvalId = approvalRequest.id;
            approveButton.dataset.approvalDecision = 'approve';
            approveButton.textContent = approvalRequest.kind === 'generate-skill'
                ? 'Да, создать'
                : 'Да, выполнить';

            const declineButton = document.createElement('button');
            declineButton.type = 'button';
            declineButton.className = 'xb-assistant-approval-button secondary';
            declineButton.dataset.approvalId = approvalRequest.id;
            declineButton.dataset.approvalDecision = 'decline';
            declineButton.textContent = 'Нет, пропустить';

            actions.append(approveButton, declineButton);
            panel.appendChild(actions);
        }

        return panel;
    }

    function buildMessageBubble(message, messageIndex, thoughtDetails) {
        const bubble = document.createElement('div');
        bubble.className = `xb-assistant-bubble role-${message.role}`;
        bubble.setAttribute('role', 'group');
        bubble.setAttribute('aria-label', ACTIVITY_COPY.author[message.role]);
        if (Number.isInteger(messageIndex) && messageIndex >= 0) {
            bubble.dataset.messageIndex = String(messageIndex);
        }
        const assistantContentText = String(message.content || '').trim();
        const actions = getMessageActions(state.messages, messageIndex);
        const isEditing = state.editingMessageIndex === messageIndex && actions.includes('edit');
        bubble.classList.toggle('is-editing', isEditing);

        const content = document.createElement('div');
        content.className = 'xb-assistant-content xb-assistant-markdown';

        if (isEditing) {
            const editorWrap = document.createElement('div');
            editorWrap.className = 'xb-assistant-message-editor-wrap';
            const textarea = document.createElement('textarea');
            textarea.className = 'xb-assistant-message-editor';
            textarea.value = assistantContentText;
            textarea.setAttribute('aria-label', MESSAGE_ACTION_COPY.editor);
            editorWrap.appendChild(textarea);
            bubble.appendChild(editorWrap);
        } else if (assistantContentText) {
            if (thoughtDetails) {
                bubble.appendChild(thoughtDetails);
            }
            content.appendChild(buildMarkdownFragment(assistantContentText, {
                onPathClick: onLocalPathClick,
                codeBlockClassName: 'xb-assistant-codeblock',
                codeCopyClassName: 'xb-assistant-code-copy',
                linkClassName: 'xb-assistant-local-path-link',
            }));
            bubble.appendChild(content);
        } else if (thoughtDetails) {
            bubble.appendChild(thoughtDetails);
        }

        if (Array.isArray(message.attachments) && message.attachments.length) {
            const gallery = document.createElement('div');
            gallery.className = 'xb-assistant-attachment-gallery';
            renderAttachmentGallery(gallery, message.attachments, { compact: true });
            bubble.appendChild(gallery);
        }

        if (actions.length) {
            appendMessageActions(bubble, message, messageIndex, actions, isEditing);
        }

        return bubble;
    }

    function createMessageRenderUnit(message, messageIndex, deliveryBody) {
        const display = deliveryBody === undefined ? message : { ...message, role: 'assistant', content: deliveryBody };
        const thoughtDetails = renderThoughtDetails(message);
        const signature = JSON.stringify({
            type: 'message',
            messageIndex,
            hasThoughts: Boolean(thoughtDetails),
            message: getRenderableMessageSignature(display, messageIndex),
        });
        return {
            key: message,
            signature,
            build: () => {
                const node = buildMessageBubble(display, messageIndex, thoughtDetails);
                node.dataset.renderSignature = signature;
                return node;
            },
        };
    }

    function createNoticeUnit(message) {
        const disabled = Boolean(state.isBusy || state.isPreparingRun || state.isClearingConversation || state.isClosingAssistant);
        return { key: message, signature: disabled, build() {
            const row = document.createElement('div');
            row.className = 'xb-assistant-run-notice';
            const reason = document.createElement('span');
            reason.textContent = message.content;
            if (message.content.length > 100 || message.content.includes('\n')) {
                const details = document.createElement('details');
                const summary = document.createElement('summary');
                summary.textContent = ACTIVITY_COPY.runInterrupted;
                details.append(summary, reason);
                row.append(details);
            } else {
                reason.setAttribute('role', 'status');
                row.append(reason);
            }
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'xb-assistant-continue';
            button.textContent = ACTIVITY_COPY.continueLabel;
            button.title = ACTIVITY_COPY.continueMessage;
            button.disabled = disabled;
            row.append(button);
            return row;
        } };
    }

    function createProcessUnit(messages, running) {
        const key = messages[0];
        let view = processViews.get(key);
        if (!view) {
            view = createToolProcess({
                project: projectTools,
                renderThoughts: renderThoughtDetails,
                renderText: text => buildMarkdownFragment(text, {
                    onPathClick: onLocalPathClick,
                    codeBlockClassName: 'xb-assistant-codeblock',
                    codeCopyClassName: 'xb-assistant-code-copy',
                    linkClassName: 'xb-assistant-local-path-link',
                }),
            });
            processViews.set(key, view);
        }
        return { key: view, build: () => view.node, update: () => view.update(messages, running) };
    }

    function createImageResultUnit(message, images) {
        const current = new Map((state.localSources || []).flatMap(source => source.files || []).filter(file => file.kind === 'image').map(file => [file.blobId, file]));
        images = images.map(file => current.has(file.blobId) ? { ...file, ...current.get(file.blobId) } : { ...file, unavailable: true });
        const unit = { key: message, signature: JSON.stringify(images), build: () => {
            const view = createImageResultGallery(images, { open: onLocalPathClick });
            unit.dispose = view.dispose;
            return view.node;
        } };
        return unit;
    }

    function collectMessageUnits(startIndex, endIndex) {
        const units = [];
        for (let start = startIndex; start < endIndex;) {
            let end = start + 1;
            while (end < endIndex && state.messages[end].role !== 'user') end++;
            let firstTool = -1, lastTool = -1;
            for (let index = start; index < end; index++) {
                if (isAssistantToolCallMessageForWindow(state.messages[index])) {
                    if (firstTool < 0) firstTool = index;
                    lastTool = index;
                }
            }
            let processEnd = lastTool + 1;
            while (processEnd < end && state.messages[processEnd].role === 'tool') processEnd++;
            for (let index = start; index < end; index++) {
                if (index === firstTool) {
                    units.push(createProcessUnit(state.messages.slice(firstTool, processEnd),
                        !!state.isBusy && end === state.messages.length));
                }
                const message = state.messages[index];
                if (message.role === 'notice') {
                    if (index === state.messages.length - 1) units.push(createNoticeUnit(message));
                    continue;
                }
                const noReply = isAssistantWithoutReply(message);
                if (noReply && !message.thoughts?.length && !message.attachments?.length) continue;
                const images = messageImages(message);
                if (images.length) units.push(createImageResultUnit(message, images));
                const body = deliveredText(state.messages, index);
                if (body !== undefined) {
                    units.push(createMessageRenderUnit(message, index, body));
                } else if (message.role !== 'tool' && !message.approvalRequest
                    && (index < firstTool || index >= processEnd || !isToolProcessStep(message))) {
                    units.push(createMessageRenderUnit(message, index));
                }
            }
            start = end;
        }
        return units;
    }

    function collectRenderUnits(start, end) {
        const records = state.compactions || [];
        if (!records.length && !state.compactionPending) return collectMessageUnits(start, end);
        const units = [];
        // Checkpoints before the first visible message have no position in this slice.
        let epoch = start < end ? (state.messages[start].compactionEpoch || 0) : records.length;
        const emitUntil = limit => {
            while (epoch < limit) {
                const record = records[epoch];
                // Imported old summaries have no recorded event to display.
                if (isTimelineCompaction(record)) units.push(compactionRow(epoch, record));
                epoch++;
            }
        };
        for (let i = start; i < end;) {
            const position = state.messages[i].compactionEpoch || 0;
            emitUntil(position);
            let next = i + 1;
            while (next < end && (state.messages[next].compactionEpoch || 0) === position) next++;
            units.push(...collectMessageUnits(i, next));
            i = next;
        }
        emitUntil(records.length);
        if (state.compactionPending) units.push(compactionRow(records.length, null));
        return units;
    }

    function createHistoryGateRenderUnit(container, hiddenBefore) {
        const signature = `history-gate:${hiddenBefore}`;
        return {
            key: 'history-gate',
            signature,
            build: () => {
                const gate = document.createElement('button');
                gate.type = 'button';
                gate.className = 'xb-assistant-history-gate';
                gate.dataset.renderSignature = signature;
                gate.textContent = `Ранних раундов: ${hiddenBefore}`;
                gate.addEventListener('click', () => {
                    state.autoScroll = false;
                    userScrollDirection = 0;
                    revealOlderMessages(container);
                });
                return gate;
            },
        };
    }

    function applyRenderUnits(container, previousUnits, unitSpecs) {
        const doc = container.ownerDocument;
        const focused = doc.activeElement;
        const focusedThought = focused?.matches('.xb-assistant-thought-details > summary') && container.contains(focused) ? focused : null;
        const previous = new Map(previousUnits.map(unit => [unit.key, unit]));
        const nextUnits = unitSpecs.map((unit, index) => {
            const retained = previous.get(unit.key);
            const reuse = retained?.node.parentNode === container
                && (unit.update || retained.signature === unit.signature);
            const node = reuse ? retained.node : unit.build();
            unit.update?.();
            if (container.children[index] !== node) container.insertBefore(node, container.children[index] || null);
            return { key: unit.key, signature: unit.signature, node, dispose: reuse ? retained.dispose : unit.dispose };
        });
        const nodes = new Set(nextUnits.map(unit => unit.node));
        for (const old of previousUnits) if (!nodes.has(old.node)) old.dispose?.();
        for (const child of Array.from(container.children)) if (!nodes.has(child)) child.remove();
        // Reparenting a disclosure can blur its summary even though the same node survives.
        if (focusedThought && doc.activeElement === doc.body && container.contains(focusedThought)) {
            focusedThought.focus({ preventScroll: true });
        }
        return nextUnits;
    }

    function renderMessages(container) {
        if (!container) return;
        const content = container.firstElementChild;
        container.classList.toggle('is-busy', !!state.isBusy);
        if (!state.messages.length && !state.compactionPending) {
            if (renderCache.kind === 'empty') return;
            for (const unit of renderCache.units || []) unit.dispose?.();
            content.replaceChildren();
            const empty = document.createElement('div');
            empty.className = 'xb-assistant-empty';
            empty.innerHTML = '<h2>Привет! Я — помощник 小白X</h2><p>Я встроенный помощник технической поддержки расширения LittleWhiteBox (小白X) для SillyTavern.</p><p>Я много чем могу помочь, например:</p><ul><li><strong>Отвечаю на вопросы и разбираю ошибки</strong>: отвечаю на вопросы о коде, настройках и поведении модулей SillyTavern и 小白X, помогаю найти причину ошибок.</li><li><strong>Помогаю писать и создавать</strong>: помогаю писать карточки персонажей, плагины и скрипты STscript, упорядочивать настройки или продумывать сюжет.</li><li><strong>Проверяю состояние экземпляра</strong>: могу выполнять слэш-команды и сообщать актуальные сведения об API, моделях и персонажах текущего SillyTavern.</li><li><strong>Ищу в документации и исходниках</strong>: могу читать исходный код фронтенда SillyTavern и расширения, а также справочную документацию, чтобы дать точную техническую поддержку.</li></ul><p>Кроме того, если вы хотите, чтобы я общался с вами с определённым характером и тоном или придерживался особых рабочих привычек, просто скажите мне — я сохраню эти настройки в своём файле настроек личности и запомню их между сессиями.</p><p>Чем я могу помочь сегодня?</p>';
            content.appendChild(empty);
            renderCache = {
                kind: 'empty',
                units: [],
            };
            return;
        }

        const messageWindow = getAssistantVisibleMessageRange(state);
        const visibleUnitSpecs = collectRenderUnits(messageWindow.visibleStartIndex, messageWindow.visibleEndIndex);
        const unitSpecs = messageWindow.hiddenBefore
            ? [
                createHistoryGateRenderUnit(container, messageWindow.hiddenBefore),
                ...visibleUnitSpecs,
            ]
            : visibleUnitSpecs;
        const previousUnits = renderCache.kind === 'messages' ? renderCache.units : [];
        const canReuseAll = previousUnits.length === unitSpecs.length
            && unitSpecs.every((unit, index) => !unit.update && previousUnits[index]?.key === unit.key
                && previousUnits[index]?.signature === unit.signature);
        if (canReuseAll) {
            return;
        }

        const previousScrollTop = container.scrollTop;
        const nextUnits = applyRenderUnits(content, previousUnits, unitSpecs);
        renderCache = {
            kind: 'messages',
            units: nextUnits,
        };

        if (!state.autoScroll) container.scrollTop = previousScrollTop;
    }

    function revealOlderMessages(container) {
        if (!container) return false;
        if (container.scrollTop > 64) return false;
        const messageWindow = getAssistantMessageWindow(state);
        if (!expandMessageWindow(state, messageWindow.total)) return false;

        const previousScrollHeight = container.scrollHeight;
        const previousScrollTop = container.scrollTop;
        renderMessages(container);
        container.scrollTop = Math.max(0, container.scrollHeight - previousScrollHeight + previousScrollTop);
        return true;
    }

    function renderApprovalPanel(container) {
        if (!container) return;
        container.innerHTML = '';
        const nextApproval = buildApprovalPanel(state.pendingApproval);
        if (nextApproval) {
            container.appendChild(nextApproval);
        }
    }

    function atChatBottom(container) {
        return container.scrollHeight - container.clientHeight - container.scrollTop <= 1;
    }

    function resumeChatFollowing() {
        userScrollDirection = 0;
        state.autoScroll = true;
    }

    function noteChatScrollInput(container, direction) {
        userScrollDirection = direction;
        // The compositor may already have moved the chat before the passive input event.
        pauseIfChatMovedUp(container);
        lastChatScrollTop = container.scrollTop;
    }

    function pauseIfChatMovedUp(container) {
        if (userScrollDirection < 0 && container.scrollTop < lastChatScrollTop) state.autoScroll = false;
    }

    function bindChatScrollInput(container) {
        let touch = null;
        let scrollbarTop = null;
        lastChatScrollTop = container.scrollTop;
        container.addEventListener('wheel', event => {
            if (!event.defaultPrevented && !event.ctrlKey && !event.shiftKey && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
                noteChatScrollInput(container, Math.sign(event.deltaY));
            }
        }, { passive: true });
        container.addEventListener('keydown', event => {
            if (event.defaultPrevented || event.altKey || event.metaKey
                || (event.ctrlKey && event.key !== 'Home' && event.key !== 'End')
                || event.target.closest('input, textarea, select, [contenteditable]')
                || (event.key === ' ' && event.target.closest('button, summary'))) return;
            const direction = event.key === ' ' ? (event.shiftKey ? -1 : 1)
                : ['ArrowUp', 'PageUp', 'Home'].includes(event.key) ? -1
                    : ['ArrowDown', 'PageDown', 'End'].includes(event.key) ? 1 : 0;
            if (direction) noteChatScrollInput(container, direction);
        });
        container.addEventListener('touchstart', event => {
            touch = event.touches.length === 1 ? event.touches[0] : null;
        }, { passive: true });
        container.addEventListener('touchmove', event => {
            const point = event.touches.length === 1 ? event.touches[0] : null;
            if (!event.defaultPrevented && point && touch) {
                const dy = touch.clientY - point.clientY;
                if (Math.abs(dy) > Math.abs(touch.clientX - point.clientX)) noteChatScrollInput(container, Math.sign(dy));
            }
            touch = point;
        }, { passive: true });
        container.addEventListener('pointerdown', event => {
            scrollbarTop = null;
            if (event.button !== 0 || event.target !== container || container.offsetWidth <= container.clientWidth) return;
            const gutter = container.getBoundingClientRect().left + container.clientLeft + container.clientWidth;
            if (event.clientX >= gutter) scrollbarTop = container.scrollTop;
        });
        const trackScroll = () => {
            if (scrollbarTop !== null && scrollbarTop !== container.scrollTop) {
                userScrollDirection = Math.sign(container.scrollTop - scrollbarTop);
                lastChatScrollTop = scrollbarTop;
                scrollbarTop = container.scrollTop;
            }
            pauseIfChatMovedUp(container);
            if (userScrollDirection > 0 && atChatBottom(container)) resumeChatFollowing();
            else if (!state.autoScroll && userScrollDirection < 0 && revealOlderMessages(container)) {
                userScrollDirection = 0;
                if (scrollbarTop !== null) scrollbarTop = container.scrollTop;
            }
            lastChatScrollTop = container.scrollTop;
        };
        container.addEventListener('scroll', event => {
            if (event.target === container) trackScroll();
            // A nested code pane consumed the input; later chat layout changes are unrelated.
            else if (container.scrollTop === lastChatScrollTop) userScrollDirection = 0;
        }, true);
        container.addEventListener('pointerup', () => {
            if (scrollbarTop !== null) trackScroll();
            scrollbarTop = null;
        });
        container.addEventListener('pointercancel', () => { scrollbarTop = null; });
        container.addEventListener('scrollend', () => {
            userScrollDirection = 0;
            scrollbarTop = null;
        });
    }

    function followChatToBottom(container) {
        if (!container || !state.autoScroll || bottomFollowPending) return;
        bottomFollowPending = true;
        // Finish the synchronous render (including the composer) before browser scroll events.
        queueMicrotask(() => {
            bottomFollowPending = false;
            // A render can run after the browser moved the chat but before its scroll event.
            pauseIfChatMovedUp(container);
            if (state.autoScroll && container.isConnected) {
                container.scrollTop = container.scrollHeight;
                lastChatScrollTop = container.scrollTop;
            }
        });
    }

    function scrollChatToTop(container) {
        state.autoScroll = false;
        userScrollDirection = -1;
        if (revealOlderMessages(container)) userScrollDirection = 0;
        container.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function updateChatScrollButtonsVisibility(root) {
        const chat = root.querySelector('#xb-assistant-chat');
        const topButton = root.querySelector('#xb-assistant-scroll-top');
        const bottomButton = root.querySelector('#xb-assistant-scroll-bottom');
        if (!chat || !topButton || !bottomButton) return;

        const scrollTop = chat.scrollTop;
        const scrollHeight = chat.scrollHeight;
        const clientHeight = chat.clientHeight;
        const threshold = 80;

        topButton.classList.toggle('visible', scrollTop > threshold);
        bottomButton.classList.toggle('visible', scrollHeight - scrollTop - clientHeight > threshold);
    }

    function showChatScrollHelpers(root) {
        root.querySelector('#xb-assistant-scroll-helpers')?.classList.add('active');
    }

    function hideChatScrollHelpers(root) {
        root.querySelector('#xb-assistant-scroll-helpers')?.classList.remove('active');
    }

    function scheduleHideChatScrollHelpers(root) {
        if (chatScrollHideTimer) {
            clearTimeout(chatScrollHideTimer);
        }
        chatScrollHideTimer = setTimeout(() => {
            hideChatScrollHelpers(root);
            chatScrollHideTimer = null;
        }, 1500);
    }

    function handleAssistantChatScroll(root) {
        if (chatScrollTicking) return;
        chatScrollTicking = true;
        requestAnimationFrame(() => {
            updateChatScrollButtonsVisibility(root);
            showChatScrollHelpers(root);
            scheduleHideChatScrollHelpers(root);
            chatScrollTicking = false;
        });
    }

    return {
        renderMessages,
        renderApprovalPanel,
        followChatToBottom,
        bindChatScrollInput,
        resumeChatFollowing,
        scrollChatToTop,
        updateChatScrollButtonsVisibility,
        handleAssistantChatScroll,
    };
}
