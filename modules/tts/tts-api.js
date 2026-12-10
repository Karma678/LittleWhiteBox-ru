import { createIdentifier } from '../../shared/common/identifier.js';
import { ttsAudioMime } from './tts-audio-format.js';
import { buildTtsV3Body } from './tts-request-body.js';
import { MediaApiError } from '../../shared/media-api.js';
/**
 * 火山引擎 TTS API 封装
 * V3 单向流式 + V1试用
 */

const V3_URL = 'https://openspeech.bytedance.com/api/v3/tts/unidirectional';
const FREE_V1_URL = 'https://edgetts.velure.codes';

export const FREE_VOICES = [
    { key: 'female_1',    name: '晓晓',   tag: 'Тёплый и многогранный', gender: 'female' },
    { key: 'female_2',    name: '晓伊',   tag: 'Холодная и умная', gender: 'female' },
    { key: 'female_3',    name: '小北',   tag: 'Сладкая северянка', gender: 'female' },
    { key: 'female_4',    name: '小妮',   tag: 'Девушка из Шэньси', gender: 'female' },
    { key: 'hk_female_1', name: '曉佳',   tag: 'Женский голос на кантонском', gender: 'female' },
    { key: 'hk_female_2', name: '曉曼',   tag: 'Нежный кантонский', gender: 'female' },
    { key: 'hk_male_1',   name: '雲龍',   tag: 'Мужской голос на кантонском', gender: 'male' },
    { key: 'tw_female_1', name: '曉臻',   tag: 'Тайваньский женский голос', gender: 'female' },
    { key: 'tw_female_2', name: '曉雨',   tag: 'Нежный тайваньский', gender: 'female' },
    { key: 'tw_male_1',   name: '雲哲',   tag: 'Тайваньский мужской голос', gender: 'male' },
    { key: 'male_1',      name: '云希',   tag: 'Тёплый юношеский', gender: 'male' },
    { key: 'male_2',      name: '云健',   tag: 'Мужественный и сильный', gender: 'male' },
    { key: 'male_3',      name: '云扬',   tag: 'Профессиональный диктор', gender: 'male' },
    { key: 'male_4',      name: '云夏',   tag: 'Юношеская энергия', gender: 'male' },
    { key: 'en_female_1', name: 'Jenny',  tag: 'Американский сладкий', gender: 'female' },
    { key: 'en_female_2', name: 'Aria',   tag: 'Американский умный', gender: 'female' },
    { key: 'en_female_3', name: 'Sonia',  tag: 'Британский элегантный', gender: 'female' },
    { key: 'en_male_1',   name: 'Guy',    tag: 'Американский бархатный', gender: 'male' },
    { key: 'en_male_2',   name: 'Ryan',   tag: 'Британский джентльменский', gender: 'male' },
    { key: 'ja_female_1', name: '七海',   tag: 'Японский нежный', gender: 'female' },
    { key: 'ja_male_1',   name: '圭太',   tag: 'Японский юношеский', gender: 'male' },
];

export const FREE_DEFAULT_VOICE = 'female_1';

// ============ 内部工具 ============

async function proxyFetch(url, options = {}) {
    const proxyUrl = '/proxy/' + encodeURIComponent(url);
    return fetch(proxyUrl, options);
}

function safeTail(value) {
    return value ? String(value).slice(-4) : '';
}

// ============ V3 鉴权模式 ============

/**
 * V3 单向流式合成（完整下载）
 */
export async function synthesizeV3(params, authHeaders = {}) {
    const {
        appId,
        accessKey,
        resourceId = 'seed-tts-2.0',
        text,
        speaker,
        format = 'mp3',
        emotion,
        contextTexts,
    } = params;

    if (!appId || !accessKey || !text || !speaker) {
        throw new Error('Не хватает параметров: appId/accessKey/text/speaker');
    }

    console.log('[TTS API] V3 request:', {
        appIdTail: safeTail(appId),
        accessKeyTail: safeTail(accessKey),
        resourceId,
        speaker,
        textLength: text.length,
        hasContextTexts: !!contextTexts?.length,
        hasEmotion: !!emotion,
    });

    const body = buildTtsV3Body(params);

    params.onProgress?.({ state: 'generating' });
    const resp = await proxyFetch(V3_URL, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(body),
        signal: params.signal,
    });

    const logid = resp.headers.get('X-Tt-Logid') || '';
    if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`Ошибка запроса V3: ${resp.status} ${errText}${logid ? ` (logid: ${logid})` : ''}`);
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    const audioChunks = [];
    let usage = null;
    let buffer = '';
    let receivedBytes = 0;
    let completed = false;

    const readLine = (line) => {
        if (!line.trim()) return;
        const json = JSON.parse(line);
        if (json.code !== undefined && json.code !== 20000000 && json.code !== 0) throw new MediaApiError('provider_error');
        if (json.data) {
            const binary = atob(json.data);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            audioChunks.push(bytes);
            receivedBytes += bytes.byteLength;
            params.onProgress?.({ state: 'receiving', receivedBytes });
        }
        if (json.code === 20000000) {
            completed = true;
            if (json.usage) usage = json.usage;
        }
    };
    try {
        while (true) {
            params.signal?.throwIfAborted();
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) readLine(line);
        }
        params.signal?.throwIfAborted();
        readLine(buffer + decoder.decode());
    } finally {
        await reader.cancel().catch((caughtError) => { console.debug({ source: import.meta.url, operation: "synthesizeV3" }, caughtError); });
        reader.releaseLock();
    }

    if (!completed) throw new MediaApiError('invalid_result');
    if (audioChunks.length === 0) {
        throw new Error(`Аудиоданные не получены${logid ? ` (logid: ${logid})` : ''}`);
    }

    params.onProgress?.({ state: 'complete', receivedBytes });
    return {
        audioBlob: new Blob(audioChunks, { type: ttsAudioMime(format) }),
        usage,
        logid,
    };
}

/**
 * V3 单向流式合成（边生成边回调）
 */
export async function synthesizeV3Stream(params, authHeaders = {}, options = {}) {
    const {
        appId,
        accessKey,
        text,
        speaker,
    } = params;

    if (!appId || !accessKey || !text || !speaker) {
        throw new Error('Не хватает параметров: appId/accessKey/text/speaker');
    }

    const body = buildTtsV3Body(params);

    const resp = await proxyFetch(V3_URL, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(body),
        signal: options.signal,
    });

    const logid = resp.headers.get('X-Tt-Logid') || '';
    if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`Ошибка запроса V3: ${resp.status} ${errText}${logid ? ` (logid: ${logid})` : ''}`);
    }

    const reader = resp.body?.getReader();
    if (!reader) throw new Error('Поток ответа V3 недоступен');

    const decoder = new TextDecoder();
    let usage = null;
    let buffer = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
            if (!line.trim()) continue;
            try {
                const json = JSON.parse(line);
                if (json.data) {
                    const binary = atob(json.data);
                    const bytes = new Uint8Array(binary.length);
                    for (let i = 0; i < binary.length; i++) {
                        bytes[i] = binary.charCodeAt(i);
                    }
                    options.onChunk?.(bytes);
                }
                if (json.code === 20000000 && json.usage) {
                    usage = json.usage;
                }
            } catch (caughtError) { console.debug({ source: import.meta.url, operation: "synthesizeV3Stream" }, caughtError); }
        }
    }

    return { usage, logid };
}

// ============ 试用模式 ============

export async function synthesizeFreeV1(params, options = {}) {
    const {
        voiceKey = FREE_DEFAULT_VOICE,
        text,
        speed = 1.0,
        emotion = null,
    } = params || {};

    if (!text) {
        throw new Error('Не хватает параметра: text');
    }

    const requestBody = {
        voiceKey,
        text: String(text || ''),
        speed: Number(speed) || 1.0,
        uid: 'xb_' + Date.now(),
        reqid: createIdentifier(),
    };

    if (emotion) {
        requestBody.emotion = emotion;
        requestBody.emotionScale = 5;
    }

    const res = await fetch(FREE_V1_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: options.signal,
    });

    if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);

    const data = await res.json();
    if (data.code !== 3000) throw new Error(data.message || 'Ошибка синтеза TTS');

    return { audioBase64: data.data };
}
