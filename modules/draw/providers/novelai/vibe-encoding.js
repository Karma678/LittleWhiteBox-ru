import { clampVibeInfoExtracted, getVibeModelKey, vibeEncodingKey } from './vibe.js';

// One host session owns paid encoding work, not a settings iframe. No running
// flag is persisted; the saved library owns completed encodings.
export function createVibeEncodingService({ readItem, encode, save }) {
    const pending = new Map();
    return {
        activeIds: () => [...pending.keys()],
        async run(input) {
            const item = readItem(input.id);
            const modelKey = getVibeModelKey(input.model);
            if (!item || item.image !== input.image || !modelKey) throw new Error('Референс или модель изменились, обновите страницу и повторите попытку');
            const informationExtracted = clampVibeInfoExtracted(input.informationExtracted);
            const key = vibeEncodingKey(modelKey, informationExtracted);
            const active = pending.get(item.id);
            if (active) {
                if (active.key !== key) throw new Error('Этот референс сейчас кодируется, дождитесь завершения');
                return active.promise;
            }
            if (!input.force && item.encodings?.[key]) return { id: item.id, key, encoding: item.encodings[key], saved: true };
            const snapshot = { ...input, informationExtracted };
            const promise = Promise.resolve().then(async () => {
                const encoding = await encode(snapshot);
                const saved = await save(snapshot, key, encoding);
                return { id: item.id, key, encoding, saved };
            }).finally(() => pending.delete(item.id));
            pending.set(item.id, { key, promise });
            return promise;
        },
    };
}
