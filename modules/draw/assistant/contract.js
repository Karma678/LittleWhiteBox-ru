import { DRAW_REQUEST_PROPERTIES } from '../shared/request-contract.js';
export const DRAW_IMAGE = 'DrawImage';
export const DRAW_PRESETS = 'DrawPresets';
export const SAVE_DRAW_IMAGES = 'SaveDrawImages';
export const DRAW_SKILL = Object.freeze({ id: 'builtin-drawing', title: 'Рисование и создание картинок',
    summary: 'Write drawing requests for the user\'s NovelAI, SD WebUI, ComfyUI, Gemini or GPT Image service, check the generated workspace images, and use them in any project.',
    path: 'modules/draw/assistant/SKILL.md', tools: [] });
// The model preset decides whether returned images reach the model; the description states that fact.
export function drawTools({ imageInput = true } = {}) {
    return [
    { type: 'function', function: { name: DRAW_IMAGE,
        description: [
            'Generate images with the user\'s configured NovelAI, SD WebUI, ComfyUI, Gemini or GPT Image service and save the original files in the workspace.',
            'Uses the selected connection and parameter presets unless overridden; supplied values affect only this request. Generated images are also added to the user\'s drawing gallery.',
            `Returns {ok, images:[{path,name,kind,mimeType,sizeBytes,blobId}], error?, field?, status?, receiptId?}. ${imageInput
                ? 'The images are shown to you and the user.'
                : 'The images are shown only to the user; image input is off for you, so their contents are known only from your request and what the user reports.'}`,
            'ok:false includes the failure reason. Images returned with a failure have been saved to the workspace.',
            'receiptId appears when images arrived but saving failed; SaveDrawImages saves them without generating again.',
        ].join('\n'),
        parameters: { type: 'object', properties: { ...DRAW_REQUEST_PROPERTIES, outputDir: { type: 'string', description: 'Workspace directory for uniquely named image files. Default local/images. Existing files are never overwritten.' } }, required: ['prompt'], additionalProperties: false } } },
    { type: 'function', function: { name: DRAW_PRESETS,
        description: 'List the drawing connection, parameter and ComfyUI workflow presets with their IDs and current selection. Free; credentials are not included. Returns {ok, provider, api:[{id,name,selected}], params:[{id,name,selected}], workflows:[{id,name,selected}]}.',
        parameters: { type: 'object', properties: { provider: DRAW_REQUEST_PROPERTIES.provider }, additionalProperties: false } } },
    { type: 'function', function: { name: SAVE_DRAW_IMAGES,
        description: [
            'Save images that DrawImage received but could not store. Free; it never generates again.',
            'With receiptId: saves that batch and returns the same result shape as DrawImage.',
            'Without receiptId: returns {ok, pending:[{receiptId,outputDir,prompt,receivedAt,receivedCount,saving}]}, including batches that arrived after the user stopped a run.',
            'Pending batches live in page memory until saved. Reloading the SillyTavern page removes them. The drawing panel\'s image manager contains only images successfully saved there.',
        ].join('\n'),
        parameters: { type: 'object', properties: { receiptId: { type: 'string', description: 'Batch to save. Omit to list pending batches.' }, outputDir: { type: 'string', description: 'Workspace directory under local/. Default: the directory given to DrawImage.' } }, additionalProperties: false } } },
    ];
}
const SAVE_LABEL = 'Сохранить созданные картинки';
export const DRAW_COPY = Object.freeze({ generate: 'Создать картинку', presets: 'Открыть пресеты рисования', save: SAVE_LABEL, pending: 'Открыть картинки для сохранения',
    unavailable: 'Функции рисования ещё не загрузились. Проверьте в настройках 小白X, что плагин включён и выбран сервис рисования; если всё включено, обновите страницу.',
    saved: count => `Сохранено картинок: ${count}`,
    savedAt: images => `Сохранено картинок в рабочую область: ${images.length}\n${images.map(image => image.path).join('\n')}`,
    saveBatch: (count, prompt) => `${SAVE_LABEL} (${count} шт.${prompt ? ` · ${prompt.slice(0, 40)}` : ''})`,
    saveFailed: `Картинки созданы, но ещё не сохранены в рабочую область. Нажмите «${SAVE_LABEL}», чтобы повторить сохранение.`,
    expired: 'Эти временные картинки больше недоступны: возможно, они уже сохранены или страница была перезагружена. Проверьте рабочую область или «Управление картинками» в настройках рисования.',
    noImages: 'Сервис рисования не вернул картинок.', generating: 'Рисование', savingAction: 'Сохранение картинки…', savedAction: 'Сохранено в рабочую область',
    expiredAction: 'Временные картинки больше недоступны',
    refreshFailed: `Результат рисования сохранён, но не удалось обновить список рабочей области. Откройте помощника заново; несохранённые картинки всё ещё можно сохранить кнопкой «${SAVE_LABEL}».`,
    invalidDirectory: 'Выберите допустимую папку внутри local/ для сохранения картинок; путь не должен содержать переходов на уровень выше.',
    saving: 'Эти картинки сохраняются, дождитесь завершения текущего сохранения.',
    cancelled: 'Ожидание рисования остановлено; картинки, которые уже получены или придут позже, всё равно будут сохранены в рабочую область.',
});

// Assistant-facing explanations belong to drawing, not the shared media API.
export const DRAW_ERRORS = Object.freeze({
    drawing_unavailable: DRAW_COPY.unavailable,
    disabled: 'Рисование не включено. Включите плагин в настройках 小白X и выберите сервис рисования: NovelAI, SD WebUI, ComfyUI, Gemini или GPT Image.',
    not_configured: 'Сервис рисования настроен не полностью. Откройте настройки рисования выбранного сервиса → «Настройки API» и проверьте адрес подключения и ключ; для ComfyUI проверьте также настройки воркфлоу.',
    partial_result: 'Получена только часть картинок, остальные получить не удалось.',
    collection_failed: 'Картинки созданы, но их не удалось сохранить в «Управление картинками».',
});
