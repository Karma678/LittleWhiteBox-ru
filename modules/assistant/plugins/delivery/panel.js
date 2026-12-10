import { DEFAULT_REQUIREMENTS, supportsResponseDelivery } from './protocol.js';
import { SETTINGS_COPY as S } from '../../app-src/ui/settings-menu.js';

const COPY = {
    off: 'Выключено', standard: 'Включено', custom: 'Включено · свои требования',
    unsupported: 'Текущий пресет не поддерживает сдачу ответа',
    unsaved: 'Есть несохранённые изменения', saved: 'Сохранено; применится со следующего раунда', unavailable: 'Настройки недоступны',
    loadError: reason => `Не удалось прочитать настройки: ${reason}. Можно восстановить значения по умолчанию и сохранить.`,
    saveError: reason => `Не удалось сохранить: ${reason}. Изменения сохранены.`,
};

export function deliveryPanelMarkup() {
    return `<div class="xb-assistant-delivery-entry">
        <button id="xb-assistant-delivery-summary" class="xb-assistant-api-summary" type="button" aria-haspopup="dialog" aria-controls="xb-assistant-delivery-popover" aria-expanded="false">
            <span class="xb-assistant-api-summary-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h16v12H9l-5 4z"/><path d="m8 11 3 3 5-6"/></svg></span>
            <span class="xb-assistant-api-summary-text"><strong>Сдача ответа</strong><small data-delivery-status></small></span>
        </button>
        <section id="xb-assistant-delivery-popover" class="xb-assistant-settings-page" aria-labelledby="xb-assistant-delivery-title" hidden>
            <header class="xb-assistant-api-popover-header"><strong id="xb-assistant-delivery-title">Сдача ответа</strong><button data-delivery-close class="xb-assistant-text-button" type="button">${S.back}</button></header>
            <div class="xb-assistant-api-popover-body xb-assistant-delivery-form">
                <label><input type="checkbox" data-delivery-enabled> Включить сдачу ответа</label>
                <p>Экспериментальная функция. Здесь можно добавить помощнику 小白X дополнительные рабочие требования и скорректировать его итоговый ответ.</p>
                <p data-delivery-availability role="status" hidden></p>
                <label for="xb-assistant-delivery-requirements">Требования к работе</label>
                <textarea id="xb-assistant-delivery-requirements" rows="6"></textarea>
                <button data-delivery-default type="button">Вернуть требования по умолчанию</button>
                <p>Включение и выключение этой функции, а также изменение рабочих требований меняют начальную подсказку, отправляемую модели, и мешают переиспользованию кэша. Рекомендуется не менять настройки в рамках одной задачи.</p>
                <div class="xb-assistant-delivery-actions"><button data-delivery-save type="button">Сохранить</button><button data-delivery-discard type="button">Отменить изменения</button></div>
                <small data-delivery-note role="status" aria-live="polite"></small>
            </div>
        </section>
    </div>`;
}

/** The form owns its draft; only a successful save changes future runs. */
export function bindDeliveryPanel(root, { load, save, getProviderConfig, bindPopover, onSaved }) {
    const entry = root.querySelector('.xb-assistant-delivery-entry');
    const summary = entry.querySelector('#xb-assistant-delivery-summary');
    const panel = entry.querySelector('#xb-assistant-delivery-popover');
    const enabled = panel.querySelector('[data-delivery-enabled]');
    const text = panel.querySelector('textarea');
    const status = entry.querySelector('[data-delivery-status]');
    const note = panel.querySelector('[data-delivery-note]');
    const availability = panel.querySelector('[data-delivery-availability]');
    const commit = panel.querySelector('[data-delivery-save]');
    const discard = panel.querySelector('[data-delivery-discard]');
    let saved, recovering = false;
    const draft = () => ({ enabled: enabled.checked, requirements: text.value });
    const dirty = () => recovering || (saved && (enabled.checked !== saved.enabled || text.value !== saved.requirements));
    const refreshStatus = () => {
        const config = getProviderConfig();
        const supported = supportsResponseDelivery(config);
        const label = !saved ? COPY.unavailable : !saved.enabled ? COPY.off : !supported ? COPY.unsupported
            : saved.requirements === DEFAULT_REQUIREMENTS ? COPY.standard : COPY.custom;
        if (status.textContent !== label) status.textContent = label;
        const help = supported ? '' : COPY.unsupported;
        if (availability.textContent !== help) availability.textContent = help;
        availability.hidden = supported;
    };
    const sync = (message = '') => {
        const changed = dirty();
        refreshStatus();
        commit.disabled = !changed;
        discard.disabled = !changed;
        if (changed || message || saved) note.textContent = message || (changed ? COPY.unsaved : '');
    };
    const fill = value => { enabled.checked = value.enabled; text.value = value.requirements; };
    const reload = () => {
        recovering = false;
        try { saved = load(); fill(saved); enabled.disabled = text.disabled = false; sync(); }
        catch (error) {
            saved = null;
            fill({ enabled: false, requirements: DEFAULT_REQUIREMENTS });
            enabled.disabled = text.disabled = true;
            sync(COPY.loadError(error.message || error));
        }
    };
    reload();
    bindPopover({ entry, trigger: summary, panel, closeButton: panel.querySelector('[data-delivery-close]'),
        beforeOpen: () => { if (!dirty()) reload(); },
        focusOnOpen: () => enabled.disabled ? panel.querySelector('[data-delivery-default]') : enabled });
    enabled.addEventListener('change', () => sync());
    text.addEventListener('input', () => sync());
    panel.querySelector('[data-delivery-default]').addEventListener('click', () => {
        if (!saved) { recovering = true; enabled.disabled = text.disabled = false; }
        text.value = DEFAULT_REQUIREMENTS;
        sync();
    });
    discard.addEventListener('click', reload);
    commit.addEventListener('click', () => {
        const value = draft();
        try { save(value); }
        catch (error) { sync(COPY.saveError(error.message || error)); return; }
        saved = value;
        recovering = false;
        sync(COPY.saved);
        onSaved?.();
    });
    return { refreshStatus, get savedSettings() { return saved; } };
}
