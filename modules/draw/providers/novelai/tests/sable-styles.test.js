import assert from 'node:assert/strict';
import test from 'node:test';
import { SABLE_STYLE_PRESETS, mergeSableStylePresets } from '../sable-styles.js';

test('Sable styles are appended without replacing or duplicating user presets', () => {
    const existing = [{ id: 'my-style', name: 'Мой стиль', positivePrefix: 'keep me', params: { model: 'nai-diffusion-4-5-full' } }];
    const merged = mergeSableStylePresets(existing, (preset, index) => ({ ...preset, index }));
    assert.equal(merged.length, existing.length + SABLE_STYLE_PRESETS.length);
    assert.deepEqual(merged[0], existing[0]);
    assert.deepEqual(merged.slice(1).map(preset => preset.id), SABLE_STYLE_PRESETS.map(preset => preset.id));
    assert.equal(mergeSableStylePresets(merged).length, merged.length);
});
