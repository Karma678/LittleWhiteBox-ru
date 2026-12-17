import test from 'node:test';
import assert from 'node:assert/strict';
import { collectPreviousMessagesText, normalizeContextMessages } from '../previous-messages.js';

const chat = [
    { is_user: true, mes: 'Привет, это старое сообщение.' },
    { is_user: false, mes: '<think>скрытое рассуждение</think>Мизунэ вошла в вагон.' },
    { is_user: true, mes: 'Я достал катану.' },
    { is_user: false, mes: 'Впереди мелькнул свет.' },
];

test('context count normalizes to a bounded integer, 1 keeps the old single-message behavior', () => {
    assert.equal(normalizeContextMessages(undefined), 1);
    assert.equal(normalizeContextMessages(0), 1);
    assert.equal(normalizeContextMessages('x'), 1);
    assert.equal(normalizeContextMessages(3), 3);
    assert.equal(normalizeContextMessages(999), 20);
    assert.equal(collectPreviousMessagesText(chat, 3, { count: 1 }), '');
    assert.equal(collectPreviousMessagesText(chat, 0, { count: 5 }), '');
});

test('previous messages are chronological, labelled, filtered and exclude the target message', () => {
    const text = collectPreviousMessagesText(chat, 3, { count: 4 });
    assert.match(text, /^【前文消息/);
    assert.match(text, /\[Игрок\]\nПривет, это старое сообщение\./);
    assert.match(text, /\[ИИ\]\nМизунэ вошла в вагон\./);
    assert.match(text, /\[Игрок\]\nЯ достал катану\./);
    assert.equal(text.includes('Впереди мелькнул свет'), false);
    assert.equal(text.includes('скрытое рассуждение'), false);
    // oldest first, target last
    assert.ok(text.indexOf('Привет') < text.indexOf('Мизунэ вошла') && text.indexOf('Мизунэ вошла') < text.indexOf('Я достал'));
});

test('total length budget trims the oldest text and never exceeds the limit', () => {
    const long = 'a'.repeat(400);
    const lines = [
        { is_user: false, mes: `старое ${long}` },
        { is_user: true, mes: `новое ${long}` },
        { is_user: false, mes: 'цель' },
    ];
    const text = collectPreviousMessagesText(lines, 2, { count: 3, maxChars: 500 });
    assert.ok(text.includes('новое'));
    assert.ok(text.length <= 900, `too long: ${text.length}`);
    assert.equal(text.includes('старое'), false);
});
