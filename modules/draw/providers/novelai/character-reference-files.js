import contract from './character-reference-contract.cjs';

const { MAX_BYTES, READ_ERROR, isCharacterReferenceFile, isCharacterReferencePng } = contract;
export const CHARACTER_REFERENCE_FORMATS = 'image/png,image/jpeg,image/webp';
export const CHARACTER_REFERENCE_SAVE_ACK_MS = 30000;

export const CHARACTER_REFERENCE_COPY = Object.freeze({
    label: 'Референс персонажа',
    add: 'Загрузить картинку',
    replace: 'Заменить',
    remove: 'Убрать',
    cost: '+5 Anlas за каждую готовую картинку',
    saving: 'Сохранение…',
    saveFailed: 'Не удалось сохранить референс, повторите попытку',
    priorityFailed: 'Не удалось сохранить приоритет, повторите попытку',
    prepareFailed: 'Не удалось подготовить референс, повторите попытку',
    invalid: 'Выберите картинку PNG, JPEG или WebP, которую удалось бы открыть',
    tooLarge: 'Картинка слишком большая, уменьшите её и повторите попытку',
    priority: 'Если есть обе картинки, предпочитать',
    vibe: 'Картинку Vibe',
    character: 'Картинку персонажа',
    strength: 'Сила',
    strengthHint: 'Сила референса: V5 — от 0 до 5 (1 в середине), V4.5 — от 0 до 1. Выше 3 внешность начинает «залипать» вместе с позой.',
    strengthSaveFailed: 'Не удалось сохранить силу референса, повторите попытку',
});

const CANVASES = [[1024, 1536], [1472, 1472], [1536, 1024]];

export async function prepareCharacterReferenceFile(file) {
    if (!CHARACTER_REFERENCE_FORMATS.split(',').includes(file.type)) throw new Error(CHARACTER_REFERENCE_COPY.invalid);
    if (file.size > MAX_BYTES) throw new Error(CHARACTER_REFERENCE_COPY.tooLarge);
    let image;
    try { image = await createImageBitmap(file); }
    catch (cause) { throw new Error(CHARACTER_REFERENCE_COPY.invalid, { cause }); }
    try {
        const target = Math.log(image.width / image.height);
        const [width, height] = CANVASES.reduce((best, next) => (
            Math.abs(Math.log(next[0] / next[1]) - target) < Math.abs(Math.log(best[0] / best[1]) - target) ? next : best
        ));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', { alpha: false });
        const scale = Math.min(width / image.width, height / image.height);
        const w = Math.round(image.width * scale), h = Math.round(image.height * scale);
        context.fillStyle = 'black';
        context.fillRect(0, 0, width, height);
        context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
        const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!png || png.size > MAX_BYTES) throw new Error(CHARACTER_REFERENCE_COPY.tooLarge);
        return new Uint8Array(await png.arrayBuffer());
    } finally { image.close(); }
}

export function characterReferenceUrl(name) {
    if (!isCharacterReferenceFile(name)) throw new Error(READ_ERROR);
    return `/user/files/${name}`;
}

export function encodeReferenceBytes(bytes) {
    let data = '';
    for (let i = 0; i < bytes.length; i += 0x8000) data += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(data);
}

export async function loadCharacterReference(name, signal) {
    try {
        const response = await fetch(characterReferenceUrl(name), { signal, redirect: 'error' });
        if (!response.ok || Number(response.headers.get('content-length')) > MAX_BYTES) throw new Error('Invalid reference response');
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (!isCharacterReferencePng(bytes)) throw new Error('Invalid reference PNG');
        return encodeReferenceBytes(bytes);
    } catch (cause) {
        if (signal?.aborted) throw cause;
        throw new Error(READ_ERROR, { cause });
    }
}

export async function deleteCharacterReferenceFile(name, headers) {
    const response = await fetch('/api/files/delete', {
        method: 'POST', headers, signal: AbortSignal.timeout(5000),
        body: JSON.stringify({ path: characterReferenceUrl(name).slice(1) }),
    });
    if (!response.ok && response.status !== 404) throw new Error(CHARACTER_REFERENCE_COPY.saveFailed);
}
