export const QUICK_TEST_SLOT_ID = 'novelai-quick-test';
export const QUICK_TEST_PAGE_SIZE = 24;
export const QUICK_TEST_COPY = Object.freeze({
    generating: 'Генерация…',
    generated: 'Генерация завершена',
    saved: 'Картинка сохранена',
    saving: 'Сохранение картинки…',
    saveFailed: 'Не удалось сохранить в кэш, картинка не потеряна',
    unsaved: 'Картинка сгенерирована, но сохранить её в кэш не удалось. Скачайте её или повторите сохранение: после обновления страницы несохранённые картинки пропадут.',
    retry: 'Повторить сохранение',
    download: 'Скачать картинку',
    previous: 'Назад',
    next: 'Далее',
    historyFailed: 'Не удалось загрузить предыдущие картинки; можно повторить. Картинку из текущей генерации всё ещё можно скачать.',
    reload: 'Загрузить историю заново',
    image: number => `Картинка ${number}`,
});

export class QuickTestSaveError extends Error {
    constructor(cause) {
        super(QUICK_TEST_COPY.saveFailed, { cause });
        this.name = 'QuickTestSaveError';
    }
}

// Provider-session only: retain paid output before any storage await. Closing
// the settings iframe does not own or discard these records. Successful writes
// remove them; browser unload is the only remaining loss boundary.
export function createQuickTestSession({ store, notify, stateChanged }) {
    const pending = new Map();
    const writes = new Map();
    let generation = null;
    const session = {
        get busy() { return Boolean(generation); },
        get records() { return [...pending.values()].reverse(); },
        get hasUnsaved() { return pending.size > 0; },
        save(imgId) {
            if (writes.has(imgId)) return writes.get(imgId);
            const record = pending.get(imgId);
            if (!record) return Promise.resolve();
            record.persistence = 'saving';
            notify({ ...record });
            const operation = Promise.resolve().then(() => store(record)).then(() => {
                pending.delete(imgId);
                notify({ ...record, persistence: 'saved' });
            }, error => {
                record.persistence = 'unsaved';
                notify({ ...record });
                throw new QuickTestSaveError(error);
            }).finally(() => writes.delete(imgId));
            writes.set(imgId, operation);
            return operation;
        },
        generate(produce) {
            if (generation) return generation;
            generation = Promise.resolve().then(produce).then(async record => {
                pending.set(record.imgId, { ...record, persistence: 'saving' });
                await session.save(record.imgId);
                return record.imgId;
            }).finally(() => {
                generation = null;
                stateChanged(false);
            });
            stateChanged(true);
            return generation;
        },
    };
    return session;
}
