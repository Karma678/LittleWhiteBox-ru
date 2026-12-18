import assert from 'node:assert/strict';
import test from 'node:test';
import { formatNovelAccountStatus, normalizeNovelAccount } from '../novel-account-status.js';

test('NovelAI subscription maps to plan, Anlas and reference cost', () => {
    const account = normalizeNovelAccount({
        tier: 2, active: true,
        trainingStepsLeft: { fixedTrainingStepsLeft: 100, purchasedTrainingSteps: 1589 },
    });
    assert.deepEqual(account, { tier: 2, tierName: 'Scroll', active: true, anlas: 1689 });
    assert.match(formatNovelAccountStatus(account), /План: Scroll, Anlas: 1689/);
    assert.match(formatNovelAccountStatus(account), /5 Anlas/);
    assert.equal(normalizeNovelAccount({ error: true }), null);
    assert.equal(normalizeNovelAccount({ active: true }), null);
});
