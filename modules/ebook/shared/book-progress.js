export function isDraftedChapterFile(file = {}) {
    if (!/^book\/chapters\/.+\.md$/.test(String(file.path || ''))) return false;
    const content = String(file.content || '').trim();
    if (!content) return false;
    return content !== 'Начните писать текст здесь.';
}

export function countDraftedChapterFiles(files = []) {
    return (Array.isArray(files) ? files : []).filter((file) => isDraftedChapterFile(file)).length;
}
