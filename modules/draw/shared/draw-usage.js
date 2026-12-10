import { mountMediaApiHint } from '../../../shared/media-api-hint.js';

const DRAW_USAGE = 'Создавайте иллюстрации кнопкой рисования у сообщения или указывайте [img:tags] прямо в тексте.';

for (const root of document.querySelectorAll('[data-draw-usage]')) {
    root.textContent = DRAW_USAGE;
    const hint = document.createElement('div');
    mountMediaApiHint(hint, 'draw');
    root.append(hint);
}
