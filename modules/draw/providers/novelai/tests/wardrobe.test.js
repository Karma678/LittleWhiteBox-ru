import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from '../compiler.js';
import contract from '../character-reference-contract.cjs';

const outfit = 'lwb-novel-character-ref-0b2cde11-542d-474d-8bea-962ac6745011.png';
const hair = 'lwb-novel-character-ref-0b2cde11-542d-474d-8bea-962ac6745012.png';
const characters = [{ id: 'a', name: 'Alice', aliases: ['Ace'], appearance: 'silver hair' }];
const task = { scene: 'room', chars: [{ name: 'Ace', type: 'girl', costume: 'white blouse', action: 'standing' }] };
const base = {
    knownCharacters: characters,
    seeds: [1], requestDelay: { min: 0, max: 0 }, timeout: 30000,
    autoLearnEnabled: false, autoLearnMode: 'new_only',
};

test('worn wardrobe adds text and a V5 Outfit Reference; unworn and foreign items stay out', () => {
    const batch = compile([task], {
        ...base, params: { model: 'nai-diffusion-5-full' },
        wardrobe: [
            { id: 'w1', ownerId: 'a', ownerName: 'Alice', kind: 'outfit', description: 'red dress', imageFile: outfit, strength: 2.5, worn: true },
            { id: 'w2', ownerId: 'a', ownerName: 'Alice', kind: 'hair', description: 'short hair', imageFile: hair, strength: 0.7, worn: false },
            { id: 'w3', ownerId: 'b', ownerName: 'Bea', kind: 'outfit', description: 'blue coat', imageFile: hair, strength: 1, worn: true },
        ],
    });
    const request = batch.items[0].request;
    assert.match(JSON.stringify(request.payload.parameters.v4_prompt), /red dress/);
    assert.equal(JSON.stringify(request.payload.parameters.v4_prompt).includes('short hair'), false);
    assert.equal(JSON.stringify(request.payload.parameters.v4_prompt).includes('blue coat'), false);
    assert.deepEqual(request.additionalReferences, [{ file: outfit, strength: 2.5, type: 'costume' }]);
});

test('V4.5 uses a character reference and clamps the item strength to its 0..1 range', () => {
    const batch = compile([task], {
        ...base, params: { model: 'nai-diffusion-4-5-full' },
        wardrobe: [
            { id: 'w1', ownerId: 'a', kind: 'outfit', description: 'red dress', imageFile: outfit, strength: 2.5, worn: true },
            { id: 'w2', ownerId: 'a', kind: 'hair', description: 'short hair', imageFile: hair, strength: 1.4, worn: true },
        ],
    });
    assert.deepEqual(batch.items[0].request.additionalReferences, [
        { file: outfit, strength: 1, type: 'character' },
        { file: hair, strength: 1, type: 'character' },
    ]);
});

test('no worn items leaves the request untouched', () => {
    const batch = compile([task], {
        ...base, params: { model: 'nai-diffusion-5-full' },
        wardrobe: [{ id: 'w1', ownerId: 'a', kind: 'outfit', description: 'red dress', imageFile: outfit, strength: 1, worn: false }],
    });
    assert.equal('additionalReferences' in batch.items[0].request, false);
    assert.equal(JSON.stringify(batch.items[0].request.payload.parameters.v4_prompt).includes('red dress'), false);
});

test('a face reference and a worn outfit travel together as separate multipart references', () => {
    const payload = contract.withReferences(
        { parameters: { model: 'nai-diffusion-5-full' } },
        [
            { data: 'FACE', cacheKey: 'key-face', strength: 1, description: 'character' },
            { data: 'OUTFIT', cacheKey: 'key-outfit', strength: 2.5, description: 'costume' },
        ],
    );
    assert.deepEqual(payload.parameters.director_reference_descriptions.map(item => item.caption.base_caption), ['character', 'costume']);
    assert.deepEqual(payload.parameters.director_reference_strength_values, [1, 2.5]);
    const split = contract.splitMultipartCharacterReference(payload);
    assert.deepEqual(split.parts, [{ name: 'director_ref_0', base64: 'FACE' }, { name: 'director_ref_1', base64: 'OUTFIT' }]);
    assert.equal(payload.parameters.director_reference_images_cached.length, 2);
});
