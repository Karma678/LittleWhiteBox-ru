export const READ_IMAGE = 'ReadImage';
export const READ_IMAGE_TOOL = { type: 'function', function: { name: READ_IMAGE,
    description: 'Show a workspace image to you and the user. Read and Grep cover text files; this covers PNG, JPEG, WebP and GIF files under local/, whether imported or generated. Returns {ok,images:[{path,name,kind,mimeType,sizeBytes,blobId}]}.',
    parameters: { type: 'object', properties: { path: { type: 'string', description: 'Workspace image path.' } }, required: ['path'], additionalProperties: false },
} };
const unavailable = 'Картинка удалена или недоступна для чтения.';
export const IMAGE_ERRORS = Object.freeze({
    workspace_image_path_invalid: 'Недопустимый путь к картинке. Используйте имя файла PNG, JPEG, WebP или GIF.',
    workspace_image_format_invalid: 'Данные картинки пусты или формат не соответствует имени файла.',
    workspace_image_blob_not_found: unavailable,
    workspace_image_required: 'Этот файл не картинка; его можно открыть в текстовом просмотрщике.',
    workspace_image_blob_required: 'Данные картинки отсутствуют, изменения не сохранены.',
    unsupported_text_file: 'Эта операция предназначена для текстовых файлов; картинки импортируйте в рабочую область или создавайте инструментом рисования.',
});
export const IMAGE_COPY = Object.freeze({ read: 'Открыть картинку', unavailable, open: 'Открыть в рабочей области',
    result: count => `Просмотрено картинок: ${count}`, preview: 'Предпросмотр картинки', download: 'Скачать картинку' });

export function imageResultFiles(result) {
    return (Array.isArray(result?.images) ? result.images : []).filter(file => file?.kind === 'image'
        && typeof file.blobId === 'string' && typeof file.path === 'string' && file.path.startsWith('local/'));
}
export function messageImages(message) {
    if (message?.role !== 'tool') return [];
    try { return imageResultFiles(JSON.parse(message.content)); } catch { return []; }
}
