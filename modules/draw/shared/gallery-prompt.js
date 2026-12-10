// Read-only projection of the chosen image, never of the current presets.
export function projectGalleryPrompt(record) {
    if (!record) return null;
    const { imgId, tags, vibeNames, positive, characterPrompts, negativePrompt, postPrompt } = record;
    return { imgId, tags, vibeNames, positive, characterPrompts, negativePrompt, postPrompt };
}

export const GALLERY_PROMPT_COPY = Object.freeze({
    title: 'Просмотр промпта',
    loading: 'Чтение промпта…',
    failed: 'Не удалось прочитать промпт. Повторите попытку.',
    empty: 'Для этой картинки промпт не сохранён.',
    character: index => `Персонаж ${index + 1}`,
    negative: value => `Негатив: ${value}`,
});

export function formatCharacterPromptsForModal(prompts) {
    if (!Array.isArray(prompts)) return '';
    return prompts.map((character, index) => {
        const parts = [character.prompt, character.uc ? GALLERY_PROMPT_COPY.negative(character.uc) : ''].filter(Boolean);
        return `${character.name || GALLERY_PROMPT_COPY.character(index)}: ${parts.join('\n')}`;
    }).join('\n\n');
}
