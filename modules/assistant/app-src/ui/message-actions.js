export const MESSAGE_ACTION_COPY = {
    actions: 'Действия с сообщением',
    copy: { label: 'Создать копию', title: 'Скопировать сообщение' },
    edit: { label: 'Изменить', title: 'Редактировать сообщение' },
    reroll: { label: 'Перегенерировать', title: 'Перегенерировать ответы начиная отсюда' },
    delete: { label: 'Удалить', title: 'Удалить сообщение' },
    'save-edit': { label: 'Сохранить', title: 'Сохранить изменения сообщения' },
    'cancel-edit': { label: 'Отмена', title: 'Отменить изменения' },
    success: { label: 'Скопировано', title: 'Скопировано' },
    error: { label: 'Не удалось скопировать', title: 'Не удалось скопировать' },
    editor: 'Редактирование сообщения',
    copied: 'Сообщение скопировано',
    empty: 'Сообщение не может быть пустым',
    updated: 'Сообщение обновлено',
    deleted: 'Сообщение удалено',
    deleteTurn: 'Удалить это сообщение пользователя и последующие ответы этого раунда?',
    noUserInput: 'Перед этим сообщением нет пользовательского ввода для перегенерации',
    saveFailed: error => `Не удалось сохранить сообщение: ${error}`,
};
const COPY = MESSAGE_ACTION_COPY;

export function createMessageActions(state) {
    const expanded = new WeakSet();

    return function appendMessageActions(bubble, message, messageIndex, availableActions, editing) {
        const actions = document.createElement('nav');
        actions.className = 'xb-assistant-message-actions';
        actions.setAttribute('aria-label', COPY.actions);
        const definitions = editing ? ['save-edit', 'cancel-edit'] : availableActions;
        for (const action of definitions) {
            const feedback = state.messageActionFeedback?.[`${action}:${messageIndex}`];
            const copy = COPY[feedback] || COPY[action];
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'xb-assistant-message-action';
            button.dataset.messageAction = action;
            button.dataset.messageIndex = String(messageIndex);
            button.textContent = copy.label;
            button.title = copy.title;
            button.setAttribute('aria-label', copy.title);
            actions.appendChild(button);
        }
        bubble.appendChild(actions);
        if (editing) return;

        bubble.classList.add('has-message-actions');
        bubble.tabIndex = 0;
        bubble.setAttribute('aria-description', COPY.actions);
        const setOpen = open => {
            if (open) expanded.add(message);
            else expanded.delete(message);
            actions.hidden = !open;
            bubble.setAttribute('aria-expanded', String(open));
        };
        setOpen(expanded.has(message));
        bubble.addEventListener('click', event => {
            if (event.target.closest('a, button, input, textarea, select, details, iframe, [contenteditable]')) return;
            if (bubble.ownerDocument.getSelection()?.isCollapsed === false) return;
            setOpen(actions.hidden);
        });
        bubble.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !actions.hidden) {
                event.preventDefault();
                event.stopPropagation();
                setOpen(false);
                bubble.focus({ preventScroll: true });
            } else if (event.target === bubble && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault();
                setOpen(actions.hidden);
            }
        });
    };
}
