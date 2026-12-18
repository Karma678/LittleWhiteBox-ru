'use strict';

const { webcrypto } = require('node:crypto');
const references = require('../../../providers/novelai/character-reference-contract.cjs');
const { readReferenceFile } = require('./reference-files.cjs');
const {
    generateImageBuffer,
    generateV5ImageBuffer,
} = require('./client.js');

function createUpstreamError(result) {
    const error = new Error(result.error || `NovelAI upstream returned HTTP ${result.status || 502}`);
    error.code = 'upstream_error';
    error.status = result.status;
    return error;
}

async function execute({ owner, context, item, signal }) {
    const { key, insecure } = context;
    const { transport, url, characterReferenceFile, characterReferenceStrength, additionalReferences } = item.request;
    let { payload } = item.request;
    const entries = [];
    if (characterReferenceFile) {
        entries.push({
            file: characterReferenceFile,
            strength: characterReferenceStrength,
            description: 'character',
        });
    }
    for (const reference of Array.isArray(additionalReferences) ? additionalReferences : []) {
        entries.push({ file: reference.file, strength: reference.strength, description: reference.type });
    }
    if (entries.length) {
        const { createIdentifier } = await import('../../../../../shared/common/identifier.js');
        const loaded = [];
        for (const entry of entries) {
            loaded.push({
                data: await readReferenceFile(owner, entry.file, signal),
                cacheKey: createIdentifier(webcrypto),
                strength: entry.strength,
                description: entry.description,
            });
        }
        payload = references.withReferences(payload, loaded);
    }
    const result = transport === 'msgpack-stream'
        ? await generateV5ImageBuffer({ url, key, payload, insecure, signal })
        : await generateImageBuffer({ url, key, payload, insecure, signal });
    if (!result.ok) throw createUpstreamError(result);
    return {
        buffer: result.buffer,
        mime: result.mime,
    };
}

function normalize(context, items, { parseTimeout, parseUrl }) {
    const key = String(context?.key || '').trim();
    if (!key) return { error: 'NovelAI API key is required' };
    const normalized = [];
    for (let index = 0; index < items.length; index++) {
        const source = items[index];
        const request = source?.request;
        if (!source || typeof source !== 'object' || !request || typeof request !== 'object' || Array.isArray(request)) {
            return { error: `items[${index}].request is required` };
        }
        if (request.transport !== 'legacy-image' && request.transport !== 'msgpack-stream') return { error: `items[${index}].request.transport is invalid` };
        const url = parseUrl(request.url);
        if (!url) return { error: `items[${index}].request.url must be a complete HTTP(S) URL` };
        if (!request.payload || typeof request.payload !== 'object' || Array.isArray(request.payload)) return { error: `items[${index}].request.payload is required` };
        const timeout = parseTimeout(source.timeout);
        if (timeout === null) return { error: `items[${index}].timeout must be a positive number` };
        const characterReferenceFile = request.characterReferenceFile;
        if (characterReferenceFile !== undefined && !references.isCharacterReferenceFile(characterReferenceFile)) {
            return { error: `items[${index}].request.characterReferenceFile is invalid` };
        }
        const rawStrength = request.characterReferenceStrength;
        if (rawStrength !== undefined && (typeof rawStrength !== 'number' || !Number.isFinite(rawStrength))) {
            return { error: `items[${index}].request.characterReferenceStrength is invalid` };
        }
        const additionalReferences = [];
        if (request.additionalReferences !== undefined) {
            if (!Array.isArray(request.additionalReferences)) return { error: `items[${index}].request.additionalReferences is invalid` };
            for (const reference of request.additionalReferences) {
                if (!reference || typeof reference !== 'object' || !references.isCharacterReferenceFile(reference.file)
                    || typeof reference.strength !== 'number' || !Number.isFinite(reference.strength)
                    || !['character', 'style', 'costume', 'character&style'].includes(reference.type)) {
                    return { error: `items[${index}].request.additionalReferences is invalid` };
                }
                additionalReferences.push({ file: reference.file, strength: reference.strength, type: reference.type });
            }
        }
        normalized.push({ kind: request.transport, request: { transport: request.transport, url, payload: request.payload,
            ...(characterReferenceFile ? { characterReferenceFile } : {}),
            ...(characterReferenceFile && rawStrength !== undefined ? { characterReferenceStrength: rawStrength } : {}),
            ...(additionalReferences.length ? { additionalReferences } : {}) }, timeout });
    }
    return { context: { key, insecure: context?.insecure === true }, items: normalized };
}

module.exports = {
    execute,
    normalize,
};
