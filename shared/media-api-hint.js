import { docsUrl } from './docs-url.js';

const CALLS = Object.freeze({ draw: 'window.parent.xiaobaixDraw.generate(request)', tts: 'window.parent.xiaobaixTts.synthesize(text, options)' });
const ANCHORS = Object.freeze({ draw: 'Рисование', tts: 'Озвучка' });
const COPY = Object.freeze({ before: 'Также можно через ', after: ', ', link: 'подробнее в документации' });

export function mountMediaApiHint(root, kind) {
    const code = root.ownerDocument.createElement('code');
    code.textContent = CALLS[kind];
    code.style.overflowWrap = 'anywhere';
    code.style.whiteSpace = 'normal';
    code.style.fontSize = '1em';
    const link = root.ownerDocument.createElement('a');
    link.textContent = COPY.link;
    link.href = docsUrl('media-api', ANCHORS[kind]);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.color = 'var(--accent, currentColor)';
    root.replaceChildren(COPY.before, code, COPY.after, link);
}
