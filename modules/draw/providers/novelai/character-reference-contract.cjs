'use strict';

const FILE_PATTERN = /^lwb-novel-character-ref-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.png$/;
const MAX_BYTES = 10 * 1024 * 1024;
const READ_ERROR = 'Не удалось прочитать референс персонажа, замените картинку';
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const PNG_END = [0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130];
const DEFAULT_STRENGTH = 1;
// V5 takes the Strength slider up to 5 (1 sits in the middle) and also accepts negative values;
// V4.5 keeps the historical 0..1 range.
const V5_STRENGTH_RANGE = Object.freeze({ min: -5, max: 5 });
const LEGACY_STRENGTH_RANGE = Object.freeze({ min: 0, max: 1 });

function isCharacterReferenceFile(name) {
    return typeof name === 'string' && FILE_PATTERN.test(name);
}

function isCharacterReferencePng(bytes) {
    return bytes instanceof Uint8Array && bytes.length <= MAX_BYTES && bytes.length > 24
        && PNG_SIGNATURE.every((byte, index) => bytes[index] === byte)
        && PNG_END.every((byte, index) => bytes[bytes.length - PNG_END.length + index] === byte);
}

function referenceStrengthRange(payload) {
    const model = String(payload?.parameters?.model || payload?.model || '');
    return /(?:^|[^a-z0-9])nai-diffusion-5/i.test(model) ? V5_STRENGTH_RANGE : LEGACY_STRENGTH_RANGE;
}

function normalizeReferenceStrength(value, payload) {
    const number = Number(value);
    const range = referenceStrengthRange(payload);
    const fallback = Math.min(range.max, Math.max(range.min, DEFAULT_STRENGTH));
    if (!Number.isFinite(number)) return fallback;
    return Math.min(range.max, Math.max(range.min, Math.round(number * 100) / 100));
}

// Reference descriptions NovelAI understands; outfit is V5 Precise Reference, the rest are old names.
const REFERENCE_DESCRIPTIONS = new Set(['character', 'style', 'costume', 'character&style', 'character_mainoutfit', 'character&style_anyoutfit']);

function withReferences(payload, entries) {
    const list = Array.isArray(entries) ? entries.filter(entry => entry?.data && entry?.cacheKey) : [];
    if (!list.length) return payload;
    const parameters = { ...payload.parameters };
    // Only one reference type may reach NovelAI. Selection occurs per image.
    if (parameters.reference_image_multiple_cached) throw new Error('NovelAI reference modes are mutually exclusive');
    parameters.director_reference_images_cached = list.map(entry => ({ cache_secret_key: entry.cacheKey, data: entry.data }));
    parameters.director_reference_descriptions = list.map(entry => ({
        caption: { base_caption: REFERENCE_DESCRIPTIONS.has(entry.description) ? entry.description : 'character', char_captions: [] },
        legacy_uc: false,
    }));
    parameters.director_reference_information_extracted = list.map(() => 1);
    parameters.director_reference_strength_values = list.map(entry => normalizeReferenceStrength(entry.strength, payload));
    parameters.director_reference_secondary_strength_values = list.map(() => 0);
    return { ...payload, parameters };
}

function withCharacterReference(payload, data, cacheKey, strength) {
    return withReferences(payload, [{ data, cacheKey, strength, description: 'character' }]);
}

function splitMultipartCharacterReference(payload) {
    const references = payload.parameters?.director_reference_images_cached;
    if (!references?.length) return { payload, parts: [] };
    const parts = [];
    const cached = references.map((reference, index) => {
        if (!reference.data) return reference;
        const name = `director_ref_${index}`;
        parts.push({ name, base64: reference.data });
        return { ...reference, data: name };
    });
    return { payload: { ...payload, parameters: { ...payload.parameters, director_reference_images_cached: cached } }, parts };
}

module.exports = {
    DEFAULT_STRENGTH, LEGACY_STRENGTH_RANGE, MAX_BYTES, READ_ERROR, V5_STRENGTH_RANGE,
    isCharacterReferenceFile, isCharacterReferencePng, normalizeReferenceStrength, referenceStrengthRange,
    splitMultipartCharacterReference, withCharacterReference, withReferences,
};
