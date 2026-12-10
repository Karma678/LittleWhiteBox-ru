import {
    createBook,
    deleteBook,
    getBook,
    getBookFile,
    getSelectedBookId,
    importBookFromFiles,
    listBookFiles,
    listBooks,
    renameBook,
    setSelectedBookId,
    updateBookFileContentIfMatches,
    upsertBookFile,
} from '../shared/ebook-db.js';
import {
    buildEbookPackage,
    collectEbookImageSlotIds,
    makeEbookPackageFileName,
    parseEbookPackage,
} from '../shared/book-package.js';
import { normalizeBookFilePath } from '../shared/book-paths.js';
import {
    EBOOK_BOOK_TRANSFER_REQUEST_TIMEOUT_MS,
    EBOOK_TTS_REQUEST_TIMEOUT_MS,
} from './constants.js';
import {
    ScenePlacementError,
    insertScenePlacements,
} from '../../draw/shared/scene-placement.js';
import { observeBackgroundTask } from '../../../shared/common/async-errors.js';


const DEFAULT_DRAFT_PATH = 'book/chapters/001.md';
const CHAPTER_PATH_REGEX = /^book\/chapters\/.+\.md$/;
const EBOOK_IMAGE_MARKER_REGEX = /\[ebook-image:([a-z0-9\-_]+)\]/gi;
const MARKDOWN_LINK_REGEX = /!?\[([^\]]*)\]\([^)]+\)/g;
const DRAW_COOLDOWN_TICK_MS = 500;
const DRAW_COMPLETION_NOTICE_MS = 5000;
const DRAW_COMPLETION_NOTICE_TEXT = 'Метка вставлена, посмотрите в читалке';

function isChapterPath(path = '') {
    return CHAPTER_PATH_REGEX.test(String(path || ''));
}

function stripEbookImageMarkers(content = '') {
    return String(content || '').replace(EBOOK_IMAGE_MARKER_REGEX, '').trim();
}

function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error('file_read_failed'));
        reader.readAsText(file);
    });
}

function downloadTextFile(filename = 'ebook.json', content = '') {
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function waitForPaint() {
    return new Promise((resolve) => {
        if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => setTimeout(resolve, 0));
            return;
        }
        setTimeout(resolve, 0);
    });
}

function cleanReaderTtsText(content = '') {
    return String(content || '')
        .replace(EBOOK_IMAGE_MARKER_REGEX, '\n')
        .replace(/```[\s\S]*?```/g, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(MARKDOWN_LINK_REGEX, '$1')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/^\s{0,3}>\s?/gm, '')
        .replace(/[*_`~]+/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function normalizeReaderTtsHeadingText(text = '') {
    return String(text || '')
        .replace(/[*_`~]/g, '')
        .replace(/[《》「」『』“”"'\s]/g, '')
        .trim();
}

function stripDuplicateReaderTtsHeading(content = '', chapterTitle = '') {
    const normalizedTitle = normalizeReaderTtsHeadingText(chapterTitle);
    const text = String(content || '');
    if (!normalizedTitle) return text;
    return text.replace(/^\s{0,3}(?:\r?\n\s{0,3})*#{1,6}\s+(.+?)\s*#*\s*(?:\r?\n|$)/, (full, heading) => {
        if (normalizeReaderTtsHeadingText(heading) !== normalizedTitle) return full;
        return '';
    });
}

function formatChapterTitle(path = '') {
    const match = String(path || '').match(/^book\/chapters\/(.+)\.md$/);
    if (!match) return String(path || 'Глава');
    const raw = match[1];
    if (/^\d+$/.test(raw)) return `Глава ${Number(raw)}`;
    return raw || 'Глава';
}

function insertEbookImageMarkers(content = '', images = []) {
    const text = String(content || '');
    const insertions = (Array.isArray(images) ? images : [])
        .filter((image) => image?.slotId && image.success !== false)
        .map((image) => ({
            placement: image.placement,
            content: `[ebook-image:${String(image.slotId).trim()}]`,
        }))
        .filter((insertion) => !text.includes(insertion.content));
    if (!insertions.length) return { content: text, inserted: 0 };
    const nextContent = insertScenePlacements(text, insertions, { block: true });
    return {
        content: nextContent,
        inserted: insertions.length,
    };
}

function insertEbookImageMarkersAtTail(content = '', images = []) {
    return insertEbookImageMarkers(content, (Array.isArray(images) ? images : []).map((image) => ({
        ...image,
        placement: { mode: 'tail' },
    })));
}

export function formatDrawProgress(stateName = '', data = {}) {
    const current = Number(data.current) || 0;
    const total = Number(data.total) || 0;
    const countText = total ? ` ${current}/${total}` : '';
    switch (stateName) {
        case 'llm':
            return 'Анализируем сцену главы...';
        case 'gen':
            return total ? `Готовим иллюстрации, всего: ${total}` : 'Готовим иллюстрации...';
        case 'queued':
            return data.ahead > 0 ? `Очередь на рисование, впереди задач: ${data.ahead}` : `Очередь на рисование${countText}`;
        case 'progress':
            return `Идёт генерация иллюстраций${countText}`;
        case 'cooldown': {
            const remainingMs = Number.isFinite(Number(data.remainingMs))
                ? Number(data.remainingMs)
                : Number(data.duration);
            const remainingText = remainingMs > 0 ? `, осталось ${(remainingMs / 1000).toFixed(1)} с` : '';
            return `Ожидание следующей иллюстрации${total ? ` ${data.nextIndex || current}/${total}` : ''}${remainingText}`;
        }
        case 'success':
            return `Иллюстрации готовы: ${Number(data.success) || 0}/${total || Number(data.success) || 0}`;
        default:
            return 'Создаём иллюстрации...';
    }
}

function suggestNextChapterPath(files = []) {
    const usedNumbers = new Set((Array.isArray(files) ? files : [])
        .map((file) => String(file?.path || '').match(/^book\/chapters\/(\d+)\.md$/))
        .filter(Boolean)
        .map((match) => Number(match[1]))
        .filter((number) => Number.isFinite(number) && number > 0));
    let next = 1;
    while (usedNumbers.has(next)) next += 1;
    return `book/chapters/${String(next).padStart(3, '0')}.md`;
}

export function createBookController(deps = {}) {
    const {
        state,
        render,
        renderStudioSurface,
        renderFilesSurface,
        requestHost,
        showToast,
        conversationStore,
    } = deps;
    const renderDrawSurface = typeof renderStudioSurface === 'function'
        ? () => {
            if (!renderStudioSurface()) render();
        }
        : render;
    let drawCooldownTimer = null;
    let drawCompletionNoticeTimer = null;
    let drawAbortController = null;

    function clearDrawCooldownTimer() {
        if (drawCooldownTimer) {
            clearInterval(drawCooldownTimer);
            drawCooldownTimer = null;
        }
    }

    function clearDrawCompletionNoticeTimer() {
        if (drawCompletionNoticeTimer) {
            clearTimeout(drawCompletionNoticeTimer);
            drawCompletionNoticeTimer = null;
        }
    }

    function showTemporaryDrawNotice(message = DRAW_COMPLETION_NOTICE_TEXT) {
        clearDrawCompletionNoticeTimer();
        state.drawProgressText = message;
        drawCompletionNoticeTimer = setTimeout(() => {
            drawCompletionNoticeTimer = null;
            if (!state.isDrawingChapter && state.drawProgressText === message) {
                state.drawProgressText = '';
                renderDrawSurface();
            }
        }, DRAW_COMPLETION_NOTICE_MS);
        drawCompletionNoticeTimer?.unref?.();
        renderDrawSurface();
    }

    function startDrawCooldownCountdown(data = {}) {
        clearDrawCooldownTimer();
        const duration = Math.max(0, Number(data.duration) || 0);
        const endsAt = Date.now() + duration;
        const updateCountdown = () => {
            const remainingMs = Math.max(0, endsAt - Date.now());
            state.drawProgressText = formatDrawProgress('cooldown', {
                ...data,
                remainingMs,
            });
            renderDrawSurface();
            if (remainingMs <= 0) {
                clearDrawCooldownTimer();
            }
        };
        updateCountdown();
        if (duration > 0) {
            drawCooldownTimer = setInterval(updateCountdown, DRAW_COOLDOWN_TICK_MS);
            drawCooldownTimer?.unref?.();
        }
    }

    async function refreshBooksAndFiles() {
        state.books = await listBooks();
        if (!state.books.length) {
            state.book = null;
            state.files = [];
            state.selectedPath = '';
            state.readerPath = '';
            state.editorContent = '';
            state.savedContent = '';
            state.isDeleteBookOpen = false;
            state.viewMode = 'library';
            return;
        }
        const selectedBookId = await getSelectedBookId();
        if (state.book?.id) {
            state.book = state.books.find((book) => book.id === state.book.id) || null;
        }
        if (!state.book) {
            state.book = state.books.find((book) => book.id === selectedBookId) || state.books[0];
        }
        if (state.book?.id && state.book.id !== selectedBookId) {
            await setSelectedBookId(state.book.id);
        }
        state.files = await listBookFiles(state.book.id);
        if (!state.selectedPath || !state.files.some((file) => file.path === state.selectedPath)) {
            state.selectedPath = state.files.find((file) => file.path === DEFAULT_DRAFT_PATH)?.path
                || state.files.find((file) => file.path === 'book/outline.md')?.path
                || state.files[0]?.path
                || '';
        }
        if (!state.readerPath || !state.files.some((file) => file.path === state.readerPath)) {
            state.readerPath = state.files.find((file) => /^book\/chapters\/.+\.md$/.test(file.path))?.path
                || '';
        }
        const selected = state.files.find((file) => file.path === state.selectedPath);
        state.editorContent = selected?.content || '';
        state.savedContent = state.editorContent;
    }

    function isEditorDirty() {
        return state.editorContent !== state.savedContent;
    }

    function getActiveReaderChapter() {
        const chapters = state.files.filter((file) => CHAPTER_PATH_REGEX.test(String(file?.path || '')));
        if (!chapters.length) return null;
        return chapters.find((file) => file.path === state.readerPath) || chapters[0] || null;
    }

    function isReaderTtsActive() {
        return ['loading', 'playing'].includes(String(state.readerTtsPlayback?.status || ''));
    }

    function toggleChapterSortOrder() {
        state.chapterSortDescending = !state.chapterSortDescending;
        if (typeof renderFilesSurface === 'function' && renderFilesSurface()) return;
        render();
    }

    function resetReaderTtsPlayback(status = 'idle') {
        state.readerTtsPlayback = {
            status,
            playbackId: '',
            chapterPath: '',
            error: '',
        };
    }

    function createReaderTtsPlaybackId() {
        return `ebook-tts-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    async function refreshTtsStatus(options = {}) {
        try {
            const result = await requestHost('xb-ebook:tts-status', {});
            state.readerTtsStatus = {
                enabled: !!result?.enabled,
                ready: !!result?.ready,
            };
        } catch {
            state.readerTtsStatus = {
                enabled: false,
                ready: false,
            };
        }
        if (options.renderAfter) render();
        return state.readerTtsStatus;
    }

    async function stopReaderTts(options = {}) {
        const { renderAfter = true, silent = true } = options;
        const playbackId = state.readerTtsPlayback?.playbackId || '';
        if (!playbackId && !isReaderTtsActive()) return false;
        resetReaderTtsPlayback('idle');
        if (renderAfter) render();
        await requestHost('xb-ebook:tts-stop', { playbackId }, {
            timeoutMs: EBOOK_TTS_REQUEST_TIMEOUT_MS,
        }).catch((error) => {
            if (!silent) showToast?.(`Не удалось остановить озвучку: ${error?.message || error}`);
        });
        return true;
    }

    function handleTtsState(payload = {}) {
        const playbackId = String(payload.playbackId || '');
        if (playbackId && state.readerTtsPlayback?.playbackId && playbackId !== state.readerTtsPlayback.playbackId) {
            return;
        }
        const status = String(payload.state || '');
        if (status === 'loading' || status === 'playing') {
            state.readerTtsPlayback = {
                ...state.readerTtsPlayback,
                status,
                error: '',
            };
            render();
            return;
        }
        if (status === 'error') {
            const message = payload.message || payload.info?.message || 'Ошибка озвучки';
            resetReaderTtsPlayback('idle');
            showToast?.(`Ошибка озвучки: ${message}`);
            render();
            return;
        }
        if (['ended', 'stopped', 'blocked'].includes(status)) {
            resetReaderTtsPlayback('idle');
            if (status === 'blocked') showToast?.('Браузер заблокировал озвучку, нажмите воспроизведение ещё раз');
            render();
        }
    }

    async function selectBook(bookId = '') {
        if (state.isShelfLoading || state.shelfLoadError || state.isBusy) return;
        const book = await getBook(bookId);
        if (!book) return;
        if (isEditorDirty() && !confirm('Текущий файл не сохранён. Переключиться на другую книгу?')) return;
        observeBackgroundTask(stopReaderTts({ renderAfter: false }), { source: import.meta.url, operation: "selectBook" });
        await setSelectedBookId(book.id);
        state.book = book;
        state.selectedPath = '';
        state.readerPath = '';
        state.viewMode = 'book-entry';
        await refreshBooksAndFiles();
        await conversationStore?.restoreConversation?.(book.id);
        render();
    }

    async function selectFile(path = '') {
        if (isEditorDirty() && !confirm('Текущий файл не сохранён. Переключиться на другой файл?')) return;
        const file = state.files.find((item) => item.path === path);
        if (!file) return;
        observeBackgroundTask(stopReaderTts({ renderAfter: false }), { source: import.meta.url, operation: "selectFile" });
        const wasStudio = state.viewMode === 'studio';
        state.selectedPath = file.path;
        state.viewMode = 'studio';
        state.editorContent = file.content;
        state.savedContent = file.content;
        if (wasStudio) {
            // Already in studio — only patch the editor surfaces + file selection state. A full
            // render() here would rebuild the whole shell (including the .xb-sidebar/.xb-files
            // scroll container) and snap the sidebar to the top. If either surface can't patch
            // (e.g. the shell node is unexpectedly missing), fall back to a full render.
            const filesOk = typeof renderFilesSurface === 'function' && renderFilesSurface();
            const studioOk = typeof renderStudioSurface === 'function' && renderStudioSurface();
            if (filesOk && studioOk) return;
        }
        render();
    }

    async function showBookEntry() {
        if (!state.book) return;
        if (isEditorDirty() && !confirm('Текущий файл не сохранён. Вернуться ко входу в книгу?')) return;
        observeBackgroundTask(stopReaderTts({ renderAfter: false }), { source: import.meta.url, operation: "showBookEntry" });
        state.viewMode = 'book-entry';
        render();
    }

    async function showStudio() {
        if (!state.book) return;
        if (isEditorDirty() && state.viewMode !== 'studio' && !confirm('Текущий файл не сохранён. Войти в мастерскую?')) return;
        observeBackgroundTask(stopReaderTts({ renderAfter: false }), { source: import.meta.url, operation: "showStudio" });
        state.viewMode = 'studio';
        render();
    }

    async function showReader() {
        if (!state.book) return;
        if (isEditorDirty() && !confirm('Текущий файл не сохранён. Открыть читалку?')) return;
        const chapter = state.files.find((file) => /^book\/chapters\/.+\.md$/.test(file.path));
        if (!state.readerPath && chapter) {
            state.readerPath = chapter.path;
        }
        state.viewMode = 'reader';
        render();
        observeBackgroundTask(refreshTtsStatus({ renderAfter: true }), { source: import.meta.url, operation: "showReader" });
    }

    async function selectReaderChapter(path = '') {
        const chapter = state.files.find((file) => file.path === path && /^book\/chapters\/.+\.md$/.test(file.path));
        if (!chapter) return;
        observeBackgroundTask(stopReaderTts({ renderAfter: false }), { source: import.meta.url, operation: "selectReaderChapter" });
        state.readerPath = chapter.path;
        state.viewMode = 'reader';
        render();
    }

    async function showLibrary() {
        if (isEditorDirty() && !confirm('Текущий файл не сохранён. Вернуться к полке?')) return;
        observeBackgroundTask(stopReaderTts({ renderAfter: false }), { source: import.meta.url, operation: "showLibrary" });
        state.viewMode = 'library';
        render();
    }

    async function saveCurrentFile() {
        if (!state.book || !state.selectedPath || state.isBusy) return;
        await upsertBookFile(state.book.id, state.selectedPath, state.editorContent);
        await refreshBooksAndFiles();
        showToast('Сохранено');
    }

    async function refreshDrawStatus(options = {}) {
        try {
            const result = await requestHost('xb-ebook:draw-status', {});
            state.drawStatus = {
                provider: result?.provider || 'disabled',
                enabled: !!result?.enabled,
                ready: !!result?.ready,
            };
        } catch {
            state.drawStatus = {
                provider: 'disabled',
                enabled: false,
                ready: false,
            };
        }
        if (options.renderAfter) render();
        return state.drawStatus;
    }

    async function toggleReaderTts() {
        if (isReaderTtsActive()) {
            await stopReaderTts({ renderAfter: true, silent: false });
            return;
        }
        if (!state.book) return;
        const chapter = getActiveReaderChapter();
        if (!chapter) {
            showToast?.('Нет глав для озвучки');
            return;
        }
        const status = await refreshTtsStatus();
        if (!status.enabled || !status.ready) {
            showToast?.('Голосовой модуль TTS не включён');
            render();
            return;
        }
        const chapterTitle = formatChapterTitle(chapter.path);
        const text = cleanReaderTtsText(stripDuplicateReaderTtsHeading(chapter.content, chapterTitle));
        if (!text) {
            showToast?.('В текущей главе нет текста для озвучки');
            return;
        }
        const playbackId = createReaderTtsPlaybackId();
        state.readerTtsPlayback = {
            status: 'loading',
            playbackId,
            chapterPath: chapter.path,
            error: '',
        };
        render();
        try {
            const result = await requestHost('xb-ebook:tts-play', {
                playbackId,
                text,
                bookId: state.book.id,
                bookTitle: state.book.title || 'Рукопись без названия',
                chapterPath: chapter.path,
                chapterTitle,
            }, {
                timeoutMs: EBOOK_TTS_REQUEST_TIMEOUT_MS,
            });
            if (result?.ok === false) throw new Error(result?.error || 'tts_failed');
        } catch (error) {
            if (state.readerTtsPlayback?.playbackId === playbackId) {
                resetReaderTtsPlayback('idle');
                showToast?.(`Ошибка озвучки: ${error?.message || error}`);
                render();
            }
        }
    }

    function handleDrawProgress(payload = {}) {
        if (!state.isDrawingChapter) return;
        clearDrawCompletionNoticeTimer();
        if (payload.state === 'cooldown') {
            startDrawCooldownCountdown(payload.data || {});
            return;
        }
        clearDrawCooldownTimer();
        state.drawProgressText = formatDrawProgress(payload.state, payload.data || {});
        renderDrawSurface();
    }

    function cancelCurrentChapterDraw() {
        if (!state.isDrawingChapter || !drawAbortController) return false;
        drawAbortController.abort();
        clearDrawCooldownTimer();
        clearDrawCompletionNoticeTimer();
        state.drawProgressText = 'Останавливаем создание иллюстраций...';
        renderDrawSurface();
        return true;
    }

    async function drawCurrentChapter() {
        if (state.isDrawingChapter) {
            cancelCurrentChapterDraw();
            return;
        }
        if (!state.book || state.isBusy) return;
        if (!isChapterPath(state.selectedPath)) {
            showToast?.('Иллюстрации можно создавать только для глав');
            return;
        }
        if (!stripEbookImageMarkers(state.editorContent)) {
            showToast?.('В текущей главе нет текста');
            return;
        }

        const status = await refreshDrawStatus();
        if (!status.enabled || !status.ready) {
            showToast?.('Бэкенд рисования не включён');
            render();
            return;
        }

        const drawBookId = state.book.id;
        const drawBookTitle = state.book.title || 'Рукопись без названия';
        const drawChapterPath = state.selectedPath;
        const drawChapterTitle = formatChapterTitle(drawChapterPath);
        const drawSourceText = state.editorContent;
        let completionNotice = '';

        clearDrawCooldownTimer();
        clearDrawCompletionNoticeTimer();
        drawAbortController = new AbortController();
        const activeDrawController = drawAbortController;
        state.isDrawingChapter = true;
        state.drawProgressText = 'Готовим иллюстрации для главы...';
        renderDrawSurface();

        try {
            const result = await requestHost('xb-ebook:draw-generate', {
                source: 'ebook',
                text: drawSourceText,
                title: drawChapterTitle,
                bookId: drawBookId,
                bookTitle: drawBookTitle,
                chapterPath: drawChapterPath,
                chapterTitle: drawChapterTitle,
            }, {
                timeoutMs: null,
                signal: activeDrawController.signal,
            });
            if (activeDrawController.signal.aborted || result?.aborted) {
                showToast?.('Создание иллюстраций отменено');
                return;
            }
            const targetBook = await getBook(drawBookId);
            const storedTarget = await getBookFile(drawBookId, drawChapterPath);
            if (!targetBook) {
                showToast?.('Иллюстрации готовы, но исходная книга удалена; картинки остались в галерее');
                return;
            }
            if (!storedTarget) {
                showToast?.('Иллюстрации готовы, но исходная глава удалена; картинки остались в галерее');
                return;
            }
            const isActiveTarget = () => state.book?.id === drawBookId && state.selectedPath === drawChapterPath;
            let targetContent = isActiveTarget() ? state.editorContent : storedTarget.content;
            let expectedStoredContent = storedTarget.content;
            let insertion;
            let tailFallbackAccepted = false;
            const keepInsertionInDirtyEditor = () => {
                if (!isActiveTarget()
                    || state.editorContent !== targetContent
                    || targetContent === expectedStoredContent) {
                    return false;
                }
                state.editorContent = insertion.content;
                state.drawProgressText = '';
                completionNotice = 'Метка для картинки вставлена, сохраните главу';
                showToast?.(completionNotice);
                return true;
            };
            try {
                insertion = insertEbookImageMarkers(targetContent, result?.images || []);
            } catch (error) {
                if (error instanceof ScenePlacementError) {
                    tailFallbackAccepted = confirm('Текст главы изменился во время создания иллюстраций. Картинка уже готова — вставить её в конец текущей главы?\n\nПовторная генерация не запустится, кредиты не спишутся.');
                    if (!tailFallbackAccepted) {
                        showToast?.('Картинка сохранена в галерее и не записана в текст');
                        return;
                    }
                    targetContent = isActiveTarget() ? state.editorContent : storedTarget.content;
                    insertion = insertEbookImageMarkersAtTail(targetContent, result?.images || []);
                } else {
                    throw error;
                }
            }
            if (!insertion.inserted) {
                showToast?.(Number(result?.success) > 0
                    ? 'Картинка уже есть в главе, повторно вставлять не нужно'
                    : `Генерация завершена, но вставить нечего: успешных картинок ${result?.success || 0}/${result?.total || 0}`);
                return;
            }

            if (isActiveTarget() && state.editorContent !== targetContent) {
                if (!tailFallbackAccepted) {
                    tailFallbackAccepted = confirm('Текст главы только что снова изменился. Картинка уже готова — вставить её в конец текущей главы?\n\nПовторная генерация не запустится, кредиты не спишутся.');
                    if (!tailFallbackAccepted) {
                        showToast?.('Картинка сохранена в галерее и не записана в текст');
                        return;
                    }
                }
                targetContent = state.editorContent;
                insertion = insertEbookImageMarkersAtTail(targetContent, result?.images || []);
            }

            if (keepInsertionInDirtyEditor()) return;

            let insertionAlreadyPresent = false;
            let writeResult = await updateBookFileContentIfMatches(
                drawBookId,
                drawChapterPath,
                expectedStoredContent,
                insertion.content,
            );
            if (!writeResult.ok && writeResult.reason === 'conflict' && writeResult.current) {
                if (!tailFallbackAccepted) {
                    tailFallbackAccepted = confirm('Текст главы только что обновился в другом месте. Картинка уже готова — вставить её в конец актуального текста?\n\nПовторная генерация не запустится, кредиты не спишутся.');
                    if (!tailFallbackAccepted) {
                        showToast?.('Картинка сохранена в галерее и не записана в текст');
                        return;
                    }
                }
                expectedStoredContent = writeResult.current.content;
                targetContent = isActiveTarget() ? state.editorContent : writeResult.current.content;
                insertion = insertEbookImageMarkersAtTail(targetContent, result?.images || []);
                insertionAlreadyPresent = insertion.inserted === 0;
                if (keepInsertionInDirtyEditor()) return;
                writeResult = insertion.inserted
                    ? await updateBookFileContentIfMatches(
                        drawBookId,
                        drawChapterPath,
                        expectedStoredContent,
                        insertion.content,
                    )
                    : { ok: true, reason: '', file: writeResult.current };
            }
            if (!writeResult.ok) {
                const message = writeResult.reason === 'missing'
                    ? 'Исходная глава удалена, картинка осталась в галерее'
                    : 'Текст главы всё ещё меняется: картинка сохранена в галерее и не записана в текст';
                showToast?.(message);
                return;
            }

            const refreshedFiles = await listBookFiles(drawBookId);
            if (state.book?.id === drawBookId) {
                state.files = refreshedFiles;
                if (state.selectedPath === drawChapterPath && state.editorContent === targetContent) {
                    state.editorContent = insertion.content;
                    state.savedContent = insertion.content;
                } else if (state.selectedPath === drawChapterPath) {
                    state.savedContent = insertion.content;
                }
            }
            state.drawProgressText = '';
            completionNotice = insertionAlreadyPresent
                ? 'Картинка уже есть в главе, повторно вставлять не нужно'
                : DRAW_COMPLETION_NOTICE_TEXT;
            showToast?.(completionNotice);
        } catch (error) {
            if (activeDrawController.signal.aborted || /已取消|abort/i.test(String(error?.message || error || ''))) {
                showToast?.('Создание иллюстраций отменено');
            } else {
                showToast?.(`Не удалось создать иллюстрацию: ${error?.message || error}`);
            }
        } finally {
            if (drawAbortController === activeDrawController) {
                drawAbortController = null;
            }
            clearDrawCooldownTimer();
            state.isDrawingChapter = false;
            if (completionNotice) {
                showTemporaryDrawNotice(completionNotice);
            } else {
                state.drawProgressText = '';
                renderDrawSurface();
            }
        }
    }

    async function getDrawImage(slotId = '') {
        return requestHost('xb-ebook:draw-image', { slotId });
    }

    async function createNewBook() {
        if (state.isShelfLoading || state.shelfLoadError || state.isBusy) return;
        const title = prompt('Новое название книги', 'Новая рукопись');
        if (title === null) return;
        if (isEditorDirty() && !confirm('Текущий файл не сохранён. Создать новую книгу?')) return;
        observeBackgroundTask(stopReaderTts({ renderAfter: false }), { source: import.meta.url, operation: "createNewBook" });
        state.book = await createBook(title);
        state.selectedPath = DEFAULT_DRAFT_PATH;
        state.readerPath = DEFAULT_DRAFT_PATH;
        state.viewMode = 'book-entry';
        await refreshBooksAndFiles();
        await conversationStore?.restoreConversation?.(state.book.id);
        render();
    }

    async function renameCurrentBook() {
        if (!state.book || state.isBusy) return;
        const title = prompt('Название книги', state.book.title || 'Рукопись без названия');
        if (title === null) return;
        try {
            state.book = await renameBook(state.book.id, title);
            await refreshBooksAndFiles();
            showToast('Название книги обновлено');
            render();
        } catch (error) {
            showToast(`Не удалось переименовать: ${error?.message || error}`);
        }
    }

    function openExportDialog() {
        if (state.isShelfLoading || state.shelfLoadError || state.isBusy || state.bookTransferProgress) return;
        state.isBookTransferMenuOpen = false;
        state.isBookExportOpen = true;
        render();
    }

    function closeExportDialog() {
        if (state.bookTransferProgress) return;
        state.isBookExportOpen = false;
        render();
    }

    async function showBookTransferProgress(mode = 'export', title = '', detail = '') {
        state.bookTransferProgress = {
            mode,
            title: String(title || '').trim(),
            detail: String(detail || '').trim(),
            startedAt: Date.now(),
        };
        state.status = detail || (mode === 'import' ? 'Импортируем пакет произведения...' : 'Экспортируем пакет произведения...');
        render();
        await waitForPaint();
    }

    function clearBookTransferProgress() {
        state.bookTransferProgress = null;
        state.status = 'Готово';
    }

    async function exportBookPackage(bookId = '') {
        if (state.isShelfLoading || state.shelfLoadError || state.isBusy || state.bookTransferProgress) return;
        const id = String(bookId || '').trim();
        if (!id) return;
        const book = state.books.find((item) => item.id === id) || await getBook(id);
        if (!book) {
            showToast?.('Книга не найдена');
            return;
        }
        if (!confirm(`Экспортировать «${book.title || 'Рукопись без названия'}»?`)) return;
        await showBookTransferProgress('export', book.title || 'Рукопись без названия', 'Читаем файлы рукописи...');
        try {
            const files = await listBookFiles(id);
            const slotIds = collectEbookImageSlotIds(files);
            await showBookTransferProgress(
                'export',
                book.title || 'Рукопись без названия',
                slotIds.length ? `Собираем иллюстрации читалки: ${slotIds.length}...` : 'Формируем пакет произведения...',
            );
            const imageResult = slotIds.length
                ? await requestHost('xb-ebook:export-images', { slotIds }, { timeoutMs: EBOOK_BOOK_TRANSFER_REQUEST_TIMEOUT_MS })
                : { images: { slots: [], previews: [], selections: [], skipped: [] } };
            await showBookTransferProgress('export', book.title || 'Рукопись без названия', 'Готовим файл для скачивания...');
            const pkg = buildEbookPackage({
                book,
                files,
                images: imageResult?.images || null,
            });
            downloadTextFile(
                makeEbookPackageFileName(book.title || 'ebook'),
                JSON.stringify(pkg, null, 2),
            );
            const skipped = pkg.images?.skipped?.length || 0;
            state.isBookExportOpen = false;
            showToast?.(skipped ? `Экспортировано; картинок без данных: ${skipped}` : 'Пакет произведения экспортирован');
        } catch (error) {
            showToast?.(`Не удалось экспортировать: ${error?.message || error}`);
        } finally {
            clearBookTransferProgress();
            render();
        }
    }

    async function importBookPackageFile(file) {
        if (state.isShelfLoading || state.shelfLoadError || state.isBusy || state.bookTransferProgress || !file) return;
        await showBookTransferProgress('import', file.name || 'Пакет произведения', 'Читаем пакет произведения...');
        try {
            const text = await readFileAsText(file);
            await showBookTransferProgress('import', file.name || 'Пакет произведения', 'Разбираем пакет произведения...');
            const pkg = parseEbookPackage(JSON.parse(text));
            await showBookTransferProgress('import', pkg.title || file.name || 'Пакет произведения', 'Записываем файлы рукописи...');
            const importedBook = await importBookFromFiles(pkg.title, pkg.files);
            let imageImportWarning = '';
            if (pkg.images?.previews?.length || pkg.images?.selections?.length) {
                try {
                    await showBookTransferProgress(
                        'import',
                        importedBook.title || pkg.title,
                        `Импортируем иллюстрации читалки: ${pkg.images.previews?.length || 0}...`,
                    );
                    await requestHost('xb-ebook:import-images', {
                        images: pkg.images,
                        bookId: importedBook.id,
                        bookTitle: importedBook.title,
                    }, {
                        timeoutMs: EBOOK_BOOK_TRANSFER_REQUEST_TIMEOUT_MS,
                    });
                } catch (error) {
                    imageImportWarning = error?.message || String(error || 'image_import_failed');
                }
            }
            await refreshBooksAndFiles();
            state.isBookExportOpen = false;
            showToast?.(imageImportWarning
                ? `Импортировано: ${importedBook.title || pkg.title}, но не удалось импортировать картинки: ${imageImportWarning}`
                : `Импортировано: ${importedBook.title || pkg.title}`);
        } catch (error) {
            showToast?.(`Не удалось импортировать: ${error?.message || error}`);
        } finally {
            clearBookTransferProgress();
            render();
        }
    }

    async function createNewFile() {
        if (!state.book || state.isBusy) return;
        if (isEditorDirty() && !confirm('Текущий файл не сохранён. Создать новую главу?')) return;
        const path = prompt('Путь новой главы (должен быть в book/chapters/)', suggestNextChapterPath(state.files));
        if (path === null) return;
        try {
            const normalizedPath = normalizeBookFilePath(path);
            if (!normalizedPath || !normalizedPath.startsWith('book/chapters/')) {
                throw new Error('chapter_path_required');
            }
            if (state.files.some((file) => file.path === normalizedPath)) {
                throw new Error('chapter_already_exists');
            }
            await upsertBookFile(state.book.id, normalizedPath, '');
            await refreshBooksAndFiles();
            state.selectedPath = normalizedPath;
            state.viewMode = 'studio';
            await refreshBooksAndFiles();
            render();
        } catch (error) {
            showToast(`Не удалось создать: ${error?.message || error}`);
        }
    }

    async function importMaterial(kind = '') {
        if (!state.book || state.isBusy) return;
        if (isEditorDirty() && !confirm('Текущий файл не сохранён. Импорт материалов переключит на файл материалов и отменит несохранённые правки. Продолжить?')) return;
        state.status = 'Импортируем материалы...';
        render();
        try {
            const result = await requestHost('xb-ebook:import-material', {
                kind,
                bookId: state.book.id,
            });
            if (!result?.ok) throw new Error(result?.error || 'import_failed');
            await upsertBookFile(state.book.id, result.path, result.content || '');
            await refreshBooksAndFiles();
            state.selectedPath = result.path;
            state.viewMode = 'studio';
            await refreshBooksAndFiles();
            showToast(`Импортировано: ${result.label || result.path}`);
        } catch (error) {
            showToast(`Не удалось импортировать: ${error?.message || error}`);
        } finally {
            state.status = 'Готово';
            render();
        }
    }

    async function initializeBook() {
        await refreshBooksAndFiles();
        await conversationStore?.restoreConversation?.(state.book?.id);
    }

    async function removeBook(bookId = '') {
        if (state.isBusy) return;
        const id = String(bookId || '').trim();
        if (!id) return;
        if (!confirm('Удалить эту книгу? Всё содержимое рукописи и история письма будут стёрты без возможности восстановления.')) return;
        const activeBookId = state.book?.id || '';
        const deletingActiveBook = activeBookId === id;
        try {
            if (deletingActiveBook) {
                observeBackgroundTask(stopReaderTts({ renderAfter: false }), { source: import.meta.url, operation: "removeBook" });
            }
            await deleteBook(id);
            if (deletingActiveBook) {
                state.book = null;
                state.selectedPath = '';
                state.readerPath = '';
            }
            await refreshBooksAndFiles();
            state.isDeleteBookOpen = false;
            state.viewMode = 'library';
            const nextActiveBookId = state.book?.id || '';
            if (deletingActiveBook || !activeBookId || nextActiveBookId !== activeBookId) {
                await conversationStore?.restoreConversation?.(nextActiveBookId);
            }
            showToast('Книга удалена');
            render();
        } catch (error) {
            showToast(`Не удалось удалить: ${error?.message || error}`);
        }
    }

    return {
        cancelCurrentChapterDraw,
        createNewBook,
        createNewFile,
        drawCurrentChapter,
        closeExportDialog,
        exportBookPackage,
        getDrawImage,
        handleDrawProgress,
        handleTtsState,
        importBookPackageFile,
        importMaterial,
        initializeBook,
        isEditorDirty,
        refreshBooksAndFiles,
        refreshDrawStatus,
        refreshTtsStatus,
        removeBook,
        renameCurrentBook,
        openExportDialog,
        saveCurrentFile,
        selectBook,
        selectFile,
        selectReaderChapter,
        showBookEntry,
        showLibrary,
        showReader,
        showStudio,
        stopReaderTts,
        toggleChapterSortOrder,
        toggleReaderTts,
    };
}
